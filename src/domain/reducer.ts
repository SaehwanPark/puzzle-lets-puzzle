import { createInitialBoard } from './board';
import { applyHazardSpecs, emptyBoardHazards } from './hazards';
import {
  handleSelectLeaderSlot,
  resolveActiveParty,
  resolveEffectiveLeaderSlotIndex,
} from './leader';
import {
  handleGrabOrRelease,
  handleMoveFromHolding,
  handleMoveWhileMoving,
  handleRotate2x2,
  landHoverIfActive,
} from './movement';
import { activeTimeScaleFactor, decrementTimedBuffs, hasHazardPause } from './resolution';
import { tickRouletteHazards } from './hazards';
import { handleSkill } from './skills';
import { beginResolving, tickEnemyActing, tickResolving } from './turn';
import type {
  ControlIntent,
  EnemyPresetConfig,
  GameConfig,
  GameState,
  TransitionResult,
} from './types';

function resolveEnemyPreset(config: GameConfig, presetId?: string): EnemyPresetConfig {
  const targetId = presetId ?? config.defaultEnemyPresetId;
  const found = config.enemyPresets.find((p) => p.id === targetId);
  if (found) return found;
  const fallback = config.enemyPresets[0];
  if (fallback) return fallback;
  return {
    id: 'fallback',
    label: '기본',
    name: '더미 적',
    attr: 'wood',
    maxHp: 1200,
    defense: 0,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
  };
}

function resolvePartyPresetId(config: GameConfig, requestedId?: string): string {
  const presets = config.partyPresets;
  if (!presets || presets.length === 0) return 'default';
  if (requestedId && presets.some((p) => p.id === requestedId)) return requestedId;
  if (config.defaultPartyPresetId && presets.some((p) => p.id === config.defaultPartyPresetId)) {
    return config.defaultPartyPresetId;
  }
  return presets[0]?.id ?? 'default';
}

export function createInitialState(
  config: GameConfig,
  seed: number,
  presetId?: string,
  partyPresetId?: string,
  leaderSlotIndex?: number,
): GameState {
  const generated = createInitialBoard(config.board, seed, 1);
  const preset = resolveEnemyPreset(config, presetId);
  const resolvedPartyPresetId = resolvePartyPresetId(config, partyPresetId);
  const activeParty = resolveActiveParty(config, resolvedPartyPresetId);
  const resolvedLeaderSlot = resolveEffectiveLeaderSlotIndex(
    activeParty,
    leaderSlotIndex ?? config.initialLeaderSlotIndex,
    config.initialLeaderSlotIndex,
  );
  const applied = preset.initialHazards
    ? applyHazardSpecs(generated.board, emptyBoardHazards(), preset.initialHazards, config)
    : { board: generated.board, hazards: emptyBoardHazards() };
  const initialTelegraphs = preset.initialTelegraphs
    ? preset.initialTelegraphs.map((t) => ({ ...t }))
    : [];
  const hazardScript = preset.hazardScript ? preset.hazardScript.map((s) => ({ ...s })) : [];

  return {
    rngState: generated.rngState,
    nextOrbSeq: generated.nextOrbSeq,
    turnNumber: 1,
    board: applied.board,
    hazards: applied.hazards,
    telegraphedHazards: initialTelegraphs,
    nextTelegraphSeq: initialTelegraphs.length + 1,
    phase: { kind: 'IDLE' },
    rotateCooldownMs: 0,
    pendingBonusTimeMs: 0,
    activeBuffs: [],
    enemy: {
      presetId: preset.id,
      name: preset.name,
      attr: preset.attr,
      hp: preset.maxHp,
      maxHp: preset.maxHp,
      defense: preset.defense,
      turnCounter: preset.attackIntervalTurns,
      delayTurns: 0,
      attackIntervalTurns: preset.attackIntervalTurns,
      attackDamage: preset.attackDamage,
      gimmicks: preset.gimmicks.map((g) => ({ ...g })),
      hazardScript,
      hazardScriptCursor: 0,
      ...(preset.phaseTransition !== undefined
        ? {
            phaseTransition: preset.phaseTransition,
            phaseTransitionTriggered: false,
          }
        : {}),
    },
    player: {
      hp: config.player.maxHp,
      maxHp: config.player.maxHp,
    },
    partyPresetId: resolvedPartyPresetId,
    leaderSlotIndex: resolvedLeaderSlot,
    usedSkillThisTurn: false,
    lastLeaderEval: null,
    skills: activeParty.map((unit) => ({
      slotIndex: unit.slotIndex,
      remainingCooldown: 0,
    })),
    lastComboCount: 0,
    lastDamageDealt: 0,
    lastCleanFinishBonusRatio: 0,
  };
}

function handleTick(
  state: GameState,
  dtMs: number,
  config: GameConfig,
): TransitionResult<GameState> {
  const safeDt = Math.max(0, dtMs);
  const nextRotateCooldown = Math.max(0, state.rotateCooldownMs - safeDt);
  const withCooldown: GameState = { ...state, rotateCooldownMs: nextRotateCooldown };

  if (withCooldown.phase.kind === 'IDLE' || withCooldown.phase.kind === 'HOLDING') {
    // Timer and duration buffs MUST NOT decrement before the sprint starts.
    return { state: withCooldown, events: [] };
  }

  if (withCooldown.phase.kind === 'MOVING') {
    // Real dtMs ticks duration buffs; only the board timer (and roulette) are scaled by TIME_SCALE.
    const timeScale = activeTimeScaleFactor(withCooldown.activeBuffs);
    const scaledDtMs = safeDt * timeScale;
    const nextBuffs = decrementTimedBuffs(withCooldown.activeBuffs, safeDt);
    const rouletteResult = hasHazardPause(withCooldown.activeBuffs)
      ? { board: withCooldown.board, hazards: withCooldown.hazards }
      : tickRouletteHazards(withCooldown.board, withCooldown.hazards, scaledDtMs);
    const remainingMs = withCooldown.phase.remainingMs - scaledDtMs;

    if (remainingMs > 0) {
      return {
        state: {
          ...withCooldown,
          board: rouletteResult.board,
          hazards: rouletteResult.hazards,
          activeBuffs: nextBuffs,
          phase: { ...withCooldown.phase, remainingMs },
        },
        events: [],
      };
    }

    // Time ran out: auto-land if hovering, then resolve (not a clean finish).
    const landed = landHoverIfActive(
      {
        ...withCooldown,
        board: rouletteResult.board,
        hazards: rouletteResult.hazards,
        activeBuffs: nextBuffs,
      },
      config,
    );
    if (landed.defeated) {
      return {
        state: {
          ...withCooldown,
          activeBuffs: nextBuffs,
          board: landed.board,
          hazards: landed.hazards,
          player: landed.player,
          phase: { kind: 'DEFEAT' },
        },
        events: landed.events,
      };
    }
    return beginResolving(
      {
        ...withCooldown,
        activeBuffs: nextBuffs,
        board: landed.board,
        hazards: landed.hazards,
        player: landed.player,
      },
      config,
      false,
      0,
      landed.events,
    );
  }

  if (withCooldown.phase.kind === 'RESOLVING') {
    return tickResolving(withCooldown, config, safeDt);
  }

  if (withCooldown.phase.kind === 'ENEMY_ACTING') {
    return tickEnemyActing(withCooldown, config, safeDt);
  }

  return { state: withCooldown, events: [] };
}

/**
 * Single pure state transition entrypoint for Slice 2a.
 */
export function reduce(
  state: GameState,
  intent: ControlIntent,
  config: GameConfig,
): TransitionResult<GameState> {
  switch (intent.type) {
    case 'GRAB_OR_RELEASE':
      return handleGrabOrRelease(state, intent.at, config);
    case 'MOVE_CURSOR':
      if (state.phase.kind === 'HOLDING') {
        return handleMoveFromHolding(
          state,
          intent.at,
          intent.diagonalLock,
          intent.phaseHover,
          config,
        );
      }
      if (state.phase.kind === 'MOVING') {
        return handleMoveWhileMoving(
          state,
          intent.at,
          intent.diagonalLock,
          intent.phaseHover,
          config,
        );
      }
      return { state, events: [] };
    case 'AUX_ROTATE_2X2':
      return handleRotate2x2(state, intent.anchor, config);
    case 'TRIGGER_SKILL_SLOT':
      return handleSkill(state, intent.slotIndex, config);
    case 'SELECT_LEADER_SLOT':
      return handleSelectLeaderSlot(state, intent.slotIndex, config);
    case 'SWITCH_ENEMY_PRESET': {
      const nextSeed = intent.seed ?? state.rngState ^ 0x5f3759df;
      return {
        state: createInitialState(
          config,
          nextSeed,
          intent.presetId,
          state.partyPresetId,
          state.leaderSlotIndex,
        ),
        events: [
          { type: 'ENEMY_PRESET_CHANGED', presetId: intent.presetId },
          { type: 'TURN_STARTED', turnNumber: 1 },
          { type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' },
        ],
      };
    }
    case 'SWITCH_PARTY_PRESET': {
      const nextSeed = intent.seed ?? state.rngState ^ 0x2c1b3c6d;
      return {
        state: createInitialState(
          config,
          nextSeed,
          state.enemy.presetId,
          intent.presetId,
          state.leaderSlotIndex,
        ),
        events: [
          { type: 'PARTY_PRESET_CHANGED', presetId: intent.presetId },
          { type: 'TURN_STARTED', turnNumber: 1 },
          { type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' },
        ],
      };
    }
    case 'RESET_RUN': {
      const nextSeed = intent.seed ?? state.rngState ^ 0x9e3779b9;
      return {
        state: createInitialState(
          config,
          nextSeed,
          state.enemy.presetId,
          state.partyPresetId,
          state.leaderSlotIndex,
        ),
        events: [
          { type: 'TURN_STARTED', turnNumber: 1 },
          { type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' },
        ],
      };
    }
    case 'TICK':
      return handleTick(state, intent.dtMs, config);
  }
}
