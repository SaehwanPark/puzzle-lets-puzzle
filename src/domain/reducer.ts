import {
  chebyshevDistance,
  coordsEqual,
  createInitialBoard,
  inBounds,
  replaceCellColor,
  rotate2x2Clockwise,
  rotateCoordIn2x2,
  stepKind,
  swapCells,
} from './board';
import { beginResolving, tickEnemyActing, tickResolving } from './turn';
import type {
  ControlIntent,
  DomainEvent,
  GameConfig,
  GameState,
  GridCoord,
  TransitionResult,
} from './types';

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

function handleGrabOrRelease(
  state: GameState,
  at: GridCoord,
  config: GameConfig,
): TransitionResult<GameState> {
  if (state.phase.kind === 'IDLE') {
    if (!inBounds(state.board.dims, at)) return { state, events: [] };
    return {
      state: {
        ...state,
        phase: { kind: 'HOLDING', held: at, startedTimer: false },
      },
      events: [{ type: 'ORB_GRABBED', at }],
    };
  }

  if (state.phase.kind === 'HOLDING') {
    // Dropped without moving: return to IDLE without ending the turn or starting timer.
    return {
      state: { ...state, phase: { kind: 'IDLE' } },
      events: [],
    };
  }

  if (state.phase.kind === 'MOVING') {
    const preEvents: DomainEvent[] = [];
    let board = state.board;
    if (state.phase.isHovering && state.phase.hoverAnchor) {
      const anchor = state.phase.hoverAnchor;
      if (!coordsEqual(anchor, state.phase.held)) {
        board = swapCells(board, anchor, state.phase.held);
        preEvents.push({ type: 'PHASE_LANDED', from: anchor, to: state.phase.held });
      }
      preEvents.push({ type: 'PHASE_HOVER_CHANGED', active: false, at: state.phase.held });
    }
    return beginResolving(
      { ...state, board },
      config,
      true,
      state.phase.remainingMs,
      preEvents,
    );
  }

  return { state, events: [] };
}

function handleMoveFromHolding(
  state: GameState,
  at: GridCoord,
  diagonalLock: boolean,
  phaseHover: boolean,
  config: GameConfig,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'HOLDING') return { state, events: [] };
  const held = state.phase.held;
  if (!inBounds(state.board.dims, at) || coordsEqual(held, at)) {
    return { state, events: [] };
  }

  const kind = stepKind(held, at);
  if (diagonalLock && kind !== 'diagonal') {
    // Shift diagonal lock ignores orthogonal steps without starting the timer.
    return { state, events: [] };
  }

  if (phaseHover) {
    const dist = chebyshevDistance(held, at);
    if (dist > config.maxHoverGauge) return { state, events: [] };
    const remainingGauge = config.maxHoverGauge - dist;
    const events: DomainEvent[] = [{ type: 'PHASE_HOVER_CHANGED', active: true, at }];
    if (remainingGauge === 0) {
      const board = swapCells(state.board, held, at);
      events.push(
        { type: 'PHASE_LANDED', from: held, to: at },
        { type: 'PHASE_HOVER_CHANGED', active: false, at },
      );
      return {
        state: {
          ...state,
          board,
          phase: {
            kind: 'MOVING',
            held: at,
            remainingMs: config.turnDurationMs,
            maxDurationMs: config.turnDurationMs,
            hoverGauge: 0,
            maxHoverGauge: config.maxHoverGauge,
            isHovering: false,
            hoverAnchor: null,
            swapCount: 1,
          },
        },
        events,
      };
    }

    return {
      state: {
        ...state,
        phase: {
          kind: 'MOVING',
          held: at,
          remainingMs: config.turnDurationMs,
          maxDurationMs: config.turnDurationMs,
          hoverGauge: remainingGauge,
          maxHoverGauge: config.maxHoverGauge,
          isHovering: true,
          hoverAnchor: held,
          swapCount: 0,
        },
      },
      events,
    };
  }

  if (kind === 'far') {
    return { state, events: [] };
  }

  const board = swapCells(state.board, held, at);
  return {
    state: {
      ...state,
      board,
      phase: {
        kind: 'MOVING',
        held: at,
        remainingMs: config.turnDurationMs,
        maxDurationMs: config.turnDurationMs,
        hoverGauge: config.maxHoverGauge,
        maxHoverGauge: config.maxHoverGauge,
        isHovering: false,
        hoverAnchor: null,
        swapCount: 1,
      },
    },
    events: [{ type: 'ORB_SWAPPED', from: held, to: at }],
  };
}

function handleMoveWhileMoving(
  state: GameState,
  at: GridCoord,
  diagonalLock: boolean,
  phaseHover: boolean,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'MOVING') return { state, events: [] };
  const phase = state.phase;
  if (!inBounds(state.board.dims, at)) return { state, events: [] };

  // Handle landing when Space is released.
  if (phase.isHovering && !phaseHover) {
    const anchor = phase.hoverAnchor ?? phase.held;
    const target = coordsEqual(at, phase.held) ? phase.held : at;
    const dist = chebyshevDistance(phase.held, target);
    const landCoord = dist <= phase.hoverGauge ? target : phase.held;
    const nextGauge = Math.max(0, phase.hoverGauge - (landCoord === target ? dist : 0));
    const events: DomainEvent[] = [];
    let board = state.board;
    if (!coordsEqual(anchor, landCoord)) {
      board = swapCells(board, anchor, landCoord);
      events.push({ type: 'PHASE_LANDED', from: anchor, to: landCoord });
    }
    events.push({ type: 'PHASE_HOVER_CHANGED', active: false, at: landCoord });
    return {
      state: {
        ...state,
        board,
        phase: {
          ...phase,
          held: landCoord,
          hoverGauge: nextGauge,
          isHovering: false,
          hoverAnchor: null,
          swapCount: coordsEqual(anchor, landCoord) ? phase.swapCount : phase.swapCount + 1,
        },
      },
      events,
    };
  }

  // Handle entering hover in place.
  if (!phase.isHovering && phaseHover && phase.hoverGauge > 0 && coordsEqual(at, phase.held)) {
    return {
      state: {
        ...state,
        phase: {
          ...phase,
          isHovering: true,
          hoverAnchor: phase.held,
        },
      },
      events: [{ type: 'PHASE_HOVER_CHANGED', active: true, at: phase.held }],
    };
  }

  if (coordsEqual(phase.held, at)) return { state, events: [] };

  const kind = stepKind(phase.held, at);
  if (diagonalLock && kind !== 'diagonal') {
    return { state, events: [] };
  }

  // Handle hovering flight (either already hovering or newly entering hover on move).
  if (phaseHover && (phase.isHovering || phase.hoverGauge > 0)) {
    const anchor = phase.isHovering ? (phase.hoverAnchor ?? phase.held) : phase.held;
    const dist = chebyshevDistance(phase.held, at);
    if (dist <= 0) return { state, events: [] };

    const events: DomainEvent[] = [];
    if (!phase.isHovering) {
      events.push({ type: 'PHASE_HOVER_CHANGED', active: true, at: phase.held });
    }

    if (dist >= phase.hoverGauge) {
      // Exhausted gauge: land on target if exact match, else stay and land.
      const landCoord = dist === phase.hoverGauge ? at : phase.held;
      let board = state.board;
      if (!coordsEqual(anchor, landCoord)) {
        board = swapCells(board, anchor, landCoord);
        events.push({ type: 'PHASE_LANDED', from: anchor, to: landCoord });
      }
      events.push({ type: 'PHASE_HOVER_CHANGED', active: false, at: landCoord });
      return {
        state: {
          ...state,
          board,
          phase: {
            ...phase,
            held: landCoord,
            hoverGauge: 0,
            isHovering: false,
            hoverAnchor: null,
            swapCount: coordsEqual(anchor, landCoord) ? phase.swapCount : phase.swapCount + 1,
          },
        },
        events,
      };
    }

    return {
      state: {
        ...state,
        phase: {
          ...phase,
          held: at,
          hoverGauge: phase.hoverGauge - dist,
          isHovering: true,
          hoverAnchor: anchor,
        },
      },
      events,
    };
  }

  if (kind === 'far') return { state, events: [] };

  const board = swapCells(state.board, phase.held, at);
  return {
    state: {
      ...state,
      board,
      phase: {
        ...phase,
        held: at,
        swapCount: phase.swapCount + 1,
      },
    },
    events: [{ type: 'ORB_SWAPPED', from: phase.held, to: at }],
  };
}

function handleRotate2x2(
  state: GameState,
  anchor: GridCoord,
  config: GameConfig,
): TransitionResult<GameState> {
  if (
    state.phase.kind !== 'IDLE' &&
    state.phase.kind !== 'HOLDING' &&
    state.phase.kind !== 'MOVING'
  ) {
    return { state, events: [] };
  }
  if (state.rotateCooldownMs > 0) return { state, events: [] };

  const rotated = rotate2x2Clockwise(state.board, anchor);
  if (!rotated.rotated) return { state, events: [] };

  let nextPhase = state.phase;
  if (state.phase.kind === 'HOLDING') {
    nextPhase = {
      ...state.phase,
      held: rotateCoordIn2x2(state.phase.held, rotated.anchor),
    };
  } else if (state.phase.kind === 'MOVING' && !state.phase.isHovering) {
    nextPhase = {
      ...state.phase,
      held: rotateCoordIn2x2(state.phase.held, rotated.anchor),
    };
  }

  return {
    state: {
      ...state,
      board: rotated.board,
      phase: nextPhase,
      rotateCooldownMs: config.rotateCooldownMs,
    },
    events: [{ type: 'ORB_ROTATED_2X2', anchor: rotated.anchor }],
  };
}

function handleSkill(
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

  const slotConfig = config.skills.find((s) => s.slotIndex === slotIndex);
  const slotState = state.skills.find((s) => s.slotIndex === slotIndex);
  if (!slotConfig || !slotState || slotState.remainingCooldown > 0) {
    return { state, events: [] };
  }

  let board = state.board;
  let phase = state.phase;
  let turnDamageMultiplier = state.turnDamageMultiplier;

  switch (slotConfig.effect.kind) {
    case 'ADD_TIME_MS': {
      if (phase.kind === 'MOVING') {
        const nextRemaining = phase.remainingMs + slotConfig.effect.amountMs;
        phase = {
          ...phase,
          remainingMs: nextRemaining,
          maxDurationMs: Math.max(phase.maxDurationMs, nextRemaining),
        };
      }
      break;
    }
    case 'REFILL_HOVER': {
      if (phase.kind === 'MOVING') {
        phase = { ...phase, hoverGauge: phase.maxHoverGauge };
      }
      break;
    }
    case 'CONVERT_HELD_COLOR': {
      const target =
        phase.kind === 'HOLDING' || phase.kind === 'MOVING'
          ? phase.held
          : {
              row: Math.floor(board.dims.rows / 2),
              col: Math.floor(board.dims.cols / 2),
            };
      board = replaceCellColor(board, target, slotConfig.effect.color);
      break;
    }
    case 'BOOST_TURN_DAMAGE': {
      turnDamageMultiplier = state.turnDamageMultiplier * slotConfig.effect.multiplier;
      break;
    }
  }

  const nextSkills = state.skills.map((s) =>
    s.slotIndex === slotIndex ? { ...s, remainingCooldown: slotConfig.cooldownTurns } : s,
  );

  return {
    state: {
      ...state,
      board,
      phase,
      turnDamageMultiplier,
      skills: nextSkills,
    },
    events: [
      {
        type: 'SKILL_ACTIVATED',
        slotIndex: slotConfig.slotIndex,
        keyLabel: slotConfig.keyLabel,
        skillName: slotConfig.name,
      },
      {
        type: 'ENEMY_SPEECH',
        tone: 'alert',
        textKey: 'skill',
      },
    ],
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
    // Timer MUST NOT decrement while IDLE or HOLDING (before the first move).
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
    const preEvents: DomainEvent[] = [];
    let board = withCooldown.board;
    if (withCooldown.phase.isHovering && withCooldown.phase.hoverAnchor) {
      const anchor = withCooldown.phase.hoverAnchor;
      if (!coordsEqual(anchor, withCooldown.phase.held)) {
        board = swapCells(board, anchor, withCooldown.phase.held);
        preEvents.push({ type: 'PHASE_LANDED', from: anchor, to: withCooldown.phase.held });
      }
      preEvents.push({
        type: 'PHASE_HOVER_CHANGED',
        active: false,
        at: withCooldown.phase.held,
      });
    }
    return beginResolving({ ...withCooldown, board }, config, false, 0, preEvents);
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
      const nextSeed = intent.seed ?? (state.rngState ^ 0x9e3779b9);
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
