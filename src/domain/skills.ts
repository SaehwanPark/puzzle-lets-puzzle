import { replaceCellColor } from './board';
import { getLeaderBonusMoveTimeMs, resolveActiveParty } from './leader';
import { startMovingPhase } from './movement';
import { nextInt } from './rng';
import type {
  ActiveBuff,
  Board,
  DomainEvent,
  GameConfig,
  GameState,
  GridCoord,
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

function convertRandomOrbs(
  board: Board,
  toColor: OrbColor,
  count: number,
  initialRngState: number,
): {
  readonly board: Board;
  readonly rngState: number;
  readonly paintedCoords: readonly GridCoord[];
  readonly blockedCoord: GridCoord | null;
} {
  const candidates: GridCoord[] = [];
  let firstLockedCoord: GridCoord | null = null;
  for (let r = 0; r < board.dims.rows; r += 1) {
    const row = board.cells[r];
    if (!row) continue;
    for (let c = 0; c < board.dims.cols; c += 1) {
      const orb = row[c];
      if (!orb || orb.color === toColor) continue;
      if (orb.lockHp > 0) {
        if (!firstLockedCoord) firstLockedCoord = { row: r, col: c };
        continue;
      }
      candidates.push({ row: r, col: c });
    }
  }

  let rngState = initialRngState;
  let nextBoard = board;
  const paintedCoords: GridCoord[] = [];
  const remaining = [...candidates];
  const pickCount = Math.min(Math.max(0, count), remaining.length);

  for (let i = 0; i < pickCount; i += 1) {
    const step = nextInt(rngState, remaining.length);
    rngState = step.nextState;
    const coord = remaining.splice(step.value, 1)[0];
    if (!coord) continue;
    nextBoard = replaceCellColor(nextBoard, coord, toColor);
    paintedCoords.push(coord);
  }

  return {
    board: nextBoard,
    rngState,
    paintedCoords,
    blockedCoord: paintedCoords.length === 0 ? firstLockedCoord : null,
  };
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
  let phase = state.phase;
  let rngState = state.rngState;
  let pendingBonusTimeMs = state.pendingBonusTimeMs;
  let activeBuffs: readonly ActiveBuff[] = state.activeBuffs;
  let enemy = state.enemy;
  const extraEvents: DomainEvent[] = [];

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
      if (skill.effect.durationMs <= 0 && skill.effect.bonusTimeMs <= 0) {
        return { state, events: [] };
      }
      if (skill.effect.durationMs > 0) {
        activeBuffs = upsertBuff(activeBuffs, {
          kind: 'TIME_SCALE',
          sourceSlot: slotIndex,
          factor: Math.max(0.1, Math.min(1, skill.effect.factor)),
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
      phase,
      pendingBonusTimeMs,
      activeBuffs,
      enemy,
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
