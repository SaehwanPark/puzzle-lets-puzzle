import { createInitialBoard } from './board';
import {
  handleGrabOrRelease,
  handleMoveFromHolding,
  handleMoveWhileMoving,
  handleRotate2x2,
  landHoverIfActive,
} from './movement';
import { handleSkill } from './skills';
import { beginResolving, tickEnemyActing, tickResolving } from './turn';
import type { ControlIntent, GameConfig, GameState, TransitionResult } from './types';

export function createInitialState(config: GameConfig, seed: number): GameState {
  const generated = createInitialBoard(config.board, seed, 1);
  return {
    rngState: generated.rngState,
    nextOrbSeq: generated.nextOrbSeq,
    turnNumber: 1,
    board: generated.board,
    phase: { kind: 'IDLE' },
    rotateCooldownMs: 0,
    turnDamageMultiplier: 1,
    enemy: {
      name: config.dummyEnemy.name,
      hp: config.dummyEnemy.maxHp,
      maxHp: config.dummyEnemy.maxHp,
      turnCounter: config.dummyEnemy.attackIntervalTurns,
      attackIntervalTurns: config.dummyEnemy.attackIntervalTurns,
      attackDamage: config.dummyEnemy.attackDamage,
    },
    player: {
      hp: config.player.maxHp,
      maxHp: config.player.maxHp,
    },
    skills: config.skills.map((s) => ({
      slotIndex: s.slotIndex,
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
    // Timer MUST NOT decrement while IDLE or HOLDING (before the first board-changing action).
    return { state: withCooldown, events: [] };
  }

  if (withCooldown.phase.kind === 'MOVING') {
    const remainingMs = withCooldown.phase.remainingMs - safeDt;
    if (remainingMs > 0) {
      return {
        state: {
          ...withCooldown,
          phase: { ...withCooldown.phase, remainingMs },
        },
        events: [],
      };
    }

    // Time ran out: auto-land if hovering, then resolve (not a clean finish).
    const landed = landHoverIfActive(withCooldown);
    return beginResolving(
      { ...withCooldown, board: landed.board },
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
 * Single pure state transition entrypoint for Slice 1.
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
        return handleMoveWhileMoving(state, intent.at, intent.diagonalLock, intent.phaseHover);
      }
      return { state, events: [] };
    case 'AUX_ROTATE_2X2':
      return handleRotate2x2(state, intent.anchor, config);
    case 'TRIGGER_SKILL_SLOT':
      return handleSkill(state, intent.slotIndex, config);
    case 'RESET_RUN': {
      const nextSeed = intent.seed ?? state.rngState ^ 0x9e3779b9;
      return {
        state: createInitialState(config, nextSeed),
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
