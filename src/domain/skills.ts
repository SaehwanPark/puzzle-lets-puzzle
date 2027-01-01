import { focusEnemy, updateTarget } from './encounter';
import { getOrbAt } from './board';
import { getLeaderBonusMoveTimeMs, resolveActiveLeader, resolveActiveParty } from './leader';
import { startMovingPhase } from './movement';
import {
  applyBalancedRefresh6Color,
  applyLineOrSquareConvert,
  convertRandomOrbs,
  resolveHeldOrbCoord,
  resolveSkillAnchor,
} from './skill-primitives';
import type {
  ActiveBuff,
  DomainEvent,
  GameConfig,
  GameState,
  OrbColor,
  TransitionResult,
} from './types';

function upsertBuff(buffs: readonly ActiveBuff[], incoming: ActiveBuff): ActiveBuff[] {
  const filtered = buffs.filter(
    (b) => !(b.kind === incoming.kind && b.sourceSlot === incoming.sourceSlot),
  );
  filtered.push(incoming);
  return filtered;
}

function resolveDynamicColor(
  spec: OrbColor | 'leader_main' | 'held',
  state: GameState,
  config: GameConfig,
  anchor: { readonly row: number; readonly col: number },
): OrbColor {
  if (spec === 'leader_main') {
    const activeParty = resolveActiveParty(config, state.partyPresetId);
    const leader = resolveActiveLeader(activeParty, state.leaderSlotIndex, config.leaderPolicy);
    return leader?.mainAttr ?? 'fire';
  }
  if (spec === 'held') {
    const orb = getOrbAt(state.board, anchor);
    if (orb) return orb.color;
    const activeParty = resolveActiveParty(config, state.partyPresetId);
    const leader = resolveActiveLeader(activeParty, state.leaderSlotIndex, config.leaderPolicy);
    return leader?.mainAttr ?? 'dark';
  }
  return spec;
}

export function handleSkill(
  state: GameState,
  slotIndex: number,
  config: GameConfig,
): TransitionResult<GameState> {
  if (
    state.phase.kind !== 'IDLE' &&
    state.phase.kind !== 'HOLDING' &&
    state.phase.kind !== 'MOVING'
  ) {
    return { state, events: [] };
  }

  const activeParty = resolveActiveParty(config, state.partyPresetId);
  const unit = activeParty.find((u) => u.slotIndex === slotIndex);
  const slotState = state.skills.find((s) => s.slotIndex === slotIndex);
  if (!unit || !slotState || slotState.remainingCooldown > 0) {
    return { state, events: [] };
  }

  const { skill } = unit;
  let board = state.board;
  let hazards = state.hazards;
  let phase = state.phase;
  let rngState = state.rngState;
  let pendingBonusTimeMs = state.pendingBonusTimeMs;
  let rotateCooldownMs = state.rotateCooldownMs;
  let activeBuffs: readonly ActiveBuff[] = state.activeBuffs;
  const target = focusEnemy(state);
  let enemy = target;
  const extraEvents: DomainEvent[] = [];

  const maybeStartTimerOnMutation = (mutated: boolean): void => {
    if (
      config.startTimerOnBoardMutation &&
      mutated &&
      (phase.kind === 'HOLDING' || (config.idleSkillStartsTimer && phase.kind === 'IDLE'))
    ) {
      const leaderBonusMs = getLeaderBonusMoveTimeMs(
        config,
        state.partyPresetId,
        state.leaderSlotIndex,
      );
      const held = phase.kind === 'HOLDING' ? phase.held : null;
      phase = startMovingPhase(held, config, pendingBonusTimeMs, leaderBonusMs);
      pendingBonusTimeMs = 0;
    }
  };

  switch (skill.effect.kind) {
    case 'BRUSH_PAINT': {
      if (skill.effect.durationMs <= 0) return { state, events: [] };
      activeBuffs = upsertBuff(activeBuffs, {
        kind: 'BRUSH_PAINT',
        sourceSlot: slotIndex,
        targetColor: skill.effect.targetColor,
        remainingMs: skill.effect.durationMs,
        maxDurationMs: skill.effect.durationMs,
      });
      break;
    }
    case 'TIME_SCALE': {
      const hasHealGen = (skill.effect.healCount ?? 0) > 0;
      if (skill.effect.durationMs <= 0 && skill.effect.bonusTimeMs <= 0 && !hasHealGen) {
        return { state, events: [] };
      }
      if (skill.effect.durationMs > 0) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'TIME_SCALE',
          sourceSlot: slotIndex,
          factor: Math.max(0.05, Math.min(1, skill.effect.factor)),
          remainingMs: skill.effect.durationMs,
          maxDurationMs: skill.effect.durationMs,
        });
      }
      if (skill.effect.bonusTimeMs > 0) {
        if (phase.kind === 'MOVING') {
          const nextRemaining = phase.remainingMs + skill.effect.bonusTimeMs;
          phase = {
            ...phase,
            remainingMs: nextRemaining,
            maxDurationMs: Math.max(phase.maxDurationMs, nextRemaining),
          };
        } else {
          pendingBonusTimeMs += skill.effect.bonusTimeMs;
        }
      }
      if (hasHealGen) {
        const converted = convertRandomOrbs(board, 'heal', skill.effect.healCount ?? 0, rngState);
        board = converted.board;
        rngState = converted.rngState;
        for (const coord of converted.paintedCoords) {
          extraEvents.push({ type: 'ORB_PAINTED', at: coord, color: 'heal' });
        }
        maybeStartTimerOnMutation(converted.paintedCoords.length > 0);
      }
      break;
    }
    case 'BYPASS_ABSORB': {
      if (skill.effect.durationTurns <= 0) return { state, events: [] };
      activeBuffs = upsertBuff(activeBuffs, {
        kind: 'BYPASS_ABSORB',
        sourceSlot: slotIndex,
        remainingTurns: skill.effect.durationTurns,
      });
      break;
    }
    case 'CONVERT_AND_SHIELD': {
      const converted = convertRandomOrbs(
        board,
        skill.effect.toColor,
        skill.effect.count,
        rngState,
      );
      const hasShield = skill.effect.reductionRate > 0 && skill.effect.durationTurns > 0;
      if (converted.paintedCoords.length === 0 && !hasShield) {
        return {
          state,
          events: converted.blockedCoord
            ? [{ type: 'ACTION_BLOCKED', reason: 'locked', at: converted.blockedCoord }]
            : [],
        };
      }
      board = converted.board;
      rngState = converted.rngState;
      for (const coord of converted.paintedCoords) {
        extraEvents.push({ type: 'ORB_PAINTED', at: coord, color: skill.effect.toColor });
      }
      if (converted.blockedCoord) {
        extraEvents.push({
          type: 'ACTION_BLOCKED',
          reason: 'locked',
          at: converted.blockedCoord,
        });
      }
      if (hasShield) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'SHIELD',
          sourceSlot: slotIndex,
          reductionRate: skill.effect.reductionRate,
          remainingTurns: skill.effect.durationTurns,
        });
        extraEvents.push({
          type: 'SHIELD_GAINED',
          reductionRate: skill.effect.reductionRate,
          source: 'skill',
        });
      }
      if (
        config.startTimerOnBoardMutation &&
        converted.paintedCoords.length > 0 &&
        (phase.kind === 'HOLDING' || (config.idleSkillStartsTimer && phase.kind === 'IDLE'))
      ) {
        const leaderBonusMs = getLeaderBonusMoveTimeMs(
          config,
          state.partyPresetId,
          state.leaderSlotIndex,
        );
        const held = phase.kind === 'HOLDING' ? phase.held : null;
        phase = startMovingPhase(held, config, pendingBonusTimeMs, leaderBonusMs);
        pendingBonusTimeMs = 0;
      }
      break;
    }
    case 'ENEMY_DELAY': {
      const turns = Math.max(0, Math.floor(skill.effect.turns));
      if (turns <= 0) return { state, events: [] };
      const totalDelayTurns = enemy.delayTurns + turns;
      enemy = { ...enemy, delayTurns: totalDelayTurns };
      extraEvents.push({
        type: 'ENEMY_DELAYED',
        enemyId: enemy.id,
        addedTurns: turns,
        totalDelayTurns,
      });
      break;
    }
    case 'HAZARD_PAUSE': {
      const durationTurns = Math.max(0, Math.floor(skill.effect.durationTurns));
      if (durationTurns <= 0) return { state, events: [] };
      activeBuffs = upsertBuff(activeBuffs, {
        kind: 'HAZARD_PAUSE',
        sourceSlot: slotIndex,
        remainingTurns: durationTurns,
      });
      extraEvents.push({
        type: 'HAZARD_PAUSED',
        durationTurns,
      });
      break;
    }
    case 'LINE_CONVERT': {
      const anchor = resolveSkillAnchor(state);
      const primaryColor = resolveDynamicColor(skill.effect.primaryColor, state, config, anchor);
      const converted = applyLineOrSquareConvert(board, anchor, {
        orientation: skill.effect.orientation,
        primaryColor,
        ...(skill.effect.secondaryColor !== undefined
          ? { secondaryColor: skill.effect.secondaryColor }
          : {}),
        ...(skill.effect.targetMode !== undefined ? { targetMode: skill.effect.targetMode } : {}),
        ...(skill.effect.unlockTarget !== undefined
          ? { unlockTarget: skill.effect.unlockTarget }
          : {}),
      });
      board = converted.board;
      extraEvents.push(...converted.events);
      const shieldRate = skill.effect.shieldReductionRate ?? 0;
      const shieldTurns = skill.effect.shieldDurationTurns ?? 0;
      if (shieldRate > 0 && shieldTurns > 0) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'SHIELD',
          sourceSlot: slotIndex,
          reductionRate: shieldRate,
          remainingTurns: shieldTurns,
        });
        extraEvents.push({
          type: 'SHIELD_GAINED',
          reductionRate: shieldRate,
          source: 'skill',
        });
      }
      maybeStartTimerOnMutation(converted.mutated);
      break;
    }
    case 'BOARD_REFRESH_6COLOR': {
      const heldCoord = resolveHeldOrbCoord(state);
      const refreshed = applyBalancedRefresh6Color(board, hazards, heldCoord, rngState, {
        ...(skill.effect.cleansePoison !== undefined
          ? { cleansePoison: skill.effect.cleansePoison }
          : {}),
        ...(skill.effect.unlockAll !== undefined ? { unlockAll: skill.effect.unlockAll } : {}),
      });
      board = refreshed.board;
      hazards = refreshed.hazards;
      rngState = refreshed.rngState;
      extraEvents.push(...refreshed.events);
      maybeStartTimerOnMutation(refreshed.mutated);
      break;
    }
    case 'GRAVITY_DAMAGE': {
      const ratio = Math.max(0, Math.min(0.95, skill.effect.currentHpRatio));
      if (ratio <= 0 && !skill.effect.freeHoverDurationMs && !skill.effect.verticalHealCol) {
        return { state, events: [] };
      }
      if (ratio > 0 && enemy.hp > 1) {
        const rawCut = Math.max(1, Math.floor(enemy.hp * ratio));
        const nextHp = Math.max(1, enemy.hp - rawCut);
        const dealt = enemy.hp - nextHp;
        if (dealt > 0) {
          enemy = { ...enemy, hp: nextHp };
          extraEvents.push({
            type: 'ENEMY_DAMAGED',
            enemyId: enemy.id,
            amount: dealt,
            totalCombos: 0,
            remainingHp: nextHp,
          });
        }
      }
      const hoverMs = skill.effect.freeHoverDurationMs ?? 0;
      if (hoverMs > 0) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'FREE_HOVER',
          sourceSlot: slotIndex,
          remainingMs: hoverMs,
          maxDurationMs: hoverMs,
        });
      }
      if (skill.effect.verticalHealCol) {
        const anchor = resolveSkillAnchor(state);
        const converted = applyLineOrSquareConvert(board, anchor, {
          orientation: 'col',
          primaryColor: 'heal',
        });
        board = converted.board;
        extraEvents.push(...converted.events);
        maybeStartTimerOnMutation(converted.mutated);
      }
      break;
    }
    case 'ROTATE_RESET_OR_FREE_HOVER': {
      const convMs = skill.effect.rotateConvertDurationMs ?? 0;
      const hoverMs = skill.effect.freeHoverDurationMs ?? 0;
      if (!skill.effect.resetRotateCooldown && convMs <= 0 && hoverMs <= 0) {
        return { state, events: [] };
      }
      if (skill.effect.resetRotateCooldown) {
        rotateCooldownMs = 0;
      }
      if (skill.effect.rotateConvertColor !== undefined && convMs > 0) {
        const targetColor = resolveDynamicColor(
          skill.effect.rotateConvertColor,
          state,
          config,
          resolveSkillAnchor(state),
        );
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'ROTATE_CONVERT',
          sourceSlot: slotIndex,
          targetColor,
          remainingMs: convMs,
          maxDurationMs: convMs,
        });
      }
      if (hoverMs > 0) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'FREE_HOVER',
          sourceSlot: slotIndex,
          remainingMs: hoverMs,
          maxDurationMs: hoverMs,
        });
      }
      break;
    }
  }

  const nextSkills = state.skills.map((s) =>
    s.slotIndex === slotIndex ? { ...s, remainingCooldown: skill.cooldownTurns } : s,
  );

  const speechKey =
    skill.effect.kind === 'ENEMY_DELAY'
      ? 'enemyDelayed'
      : skill.effect.kind === 'HAZARD_PAUSE'
        ? 'hazardPaused'
        : 'skill';

  return {
    state: {
      ...state,
      rngState,
      board,
      hazards,
      phase,
      rotateCooldownMs,
      pendingBonusTimeMs,
      activeBuffs,
      encounter: enemy === target ? state.encounter : updateTarget(state, enemy),
      usedSkillThisTurn: true,
      skills: nextSkills,
    },
    events: [
      {
        type: 'SKILL_ACTIVATED',
        slotIndex,
        keyLabel: skill.keyLabel,
        skillName: skill.name,
      },
      ...extraEvents,
      {
        type: 'ENEMY_SPEECH',
        tone: 'alert',
        textKey: speechKey,
      },
    ],
  };
}
