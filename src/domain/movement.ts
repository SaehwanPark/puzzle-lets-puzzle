import {
  chebyshevDistance,
  coordsEqual,
  getOrbAt,
  inBounds,
  replaceCellColor,
  rotate2x2Clockwise,
  rotateCoordIn2x2,
  stepKind,
  swapCells,
} from './board';
import { activeBrushPaint } from './resolution';
import { beginResolving } from './turn';
import type {
  ActiveBuff,
  Board,
  DomainEvent,
  GameConfig,
  GameState,
  GridCoord,
  TransitionResult,
  TurnPhase,
} from './types';

function applyBrushPaintOnSwap(
  board: Board,
  from: GridCoord,
  to: GridCoord,
  activeBuffs: readonly ActiveBuff[],
  config: GameConfig,
): { readonly board: Board; readonly events: readonly DomainEvent[] } {
  const brush = activeBrushPaint(activeBuffs);
  if (!brush) return { board, events: [] };
  const targetCoord = config.brushPaintTarget === 'previous' ? from : to;
  const targetOrb = getOrbAt(board, targetCoord);
  if (!targetOrb || targetOrb.color === brush.targetColor) {
    return { board, events: [] };
  }
  return {
    board: replaceCellColor(board, targetCoord, brush.targetColor),
    events: [{ type: 'ORB_PAINTED', at: targetCoord, color: brush.targetColor }],
  };
}

function commitHoverLandingSwap(
  board: Board,
  from: GridCoord,
  to: GridCoord,
  activeBuffs: readonly ActiveBuff[],
  config: GameConfig,
): { readonly board: Board; readonly events: readonly DomainEvent[]; readonly swapped: boolean } {
  if (coordsEqual(from, to)) {
    return { board, events: [], swapped: false };
  }
  const nextBoard = swapCells(board, from, to);
  const painted = applyBrushPaintOnSwap(nextBoard, from, to, activeBuffs, config);
  return {
    board: painted.board,
    events: [{ type: 'PHASE_LANDED', from, to }, ...painted.events],
    swapped: true,
  };
}

export function startMovingPhase(
  held: GridCoord | null,
  config: GameConfig,
  pendingBonusTimeMs = 0,
): Extract<TurnPhase, { kind: 'MOVING' }> {
  const totalMs = config.turnDurationMs + Math.max(0, pendingBonusTimeMs);
  return {
    kind: 'MOVING',
    held,
    remainingMs: totalMs,
    maxDurationMs: totalMs,
    hoverGauge: config.maxHoverGauge,
    maxHoverGauge: config.maxHoverGauge,
    isHovering: false,
    hoverAnchor: null,
    swapCount: 0,
  };
}

export function landHoverIfActive(
  state: GameState,
  config: GameConfig,
): {
  readonly board: GameState['board'];
  readonly events: readonly DomainEvent[];
} {
  if (
    state.phase.kind !== 'MOVING' ||
    !state.phase.isHovering ||
    !state.phase.hoverAnchor ||
    !state.phase.held
  ) {
    return { board: state.board, events: [] };
  }

  const anchor = state.phase.hoverAnchor;
  const held = state.phase.held;
  const landing = commitHoverLandingSwap(state.board, anchor, held, state.activeBuffs, config);
  const events: DomainEvent[] = [
    ...landing.events,
    { type: 'PHASE_HOVER_CHANGED', active: false, at: held },
  ];
  return { board: landing.board, events };
}

export function handleGrabOrRelease(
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
    if (!state.phase.held) {
      // Timer already running (e.g. started by rotate): grab an orb without resetting time.
      if (!inBounds(state.board.dims, at)) return { state, events: [] };
      return {
        state: {
          ...state,
          phase: { ...state.phase, held: at },
        },
        events: [{ type: 'ORB_GRABBED', at }],
      };
    }

    const landed = landHoverIfActive(state, config);
    return beginResolving(
      { ...state, board: landed.board },
      config,
      true,
      state.phase.remainingMs,
      landed.events,
    );
  }

  return { state, events: [] };
}

export function handleMoveFromHolding(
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
    // Diagonal lock ignores orthogonal steps without starting the timer.
    return { state, events: [] };
  }

  if (phaseHover) {
    const dist = chebyshevDistance(held, at);
    if (dist > config.maxHoverGauge) return { state, events: [] };
    const remainingGauge = config.maxHoverGauge - dist;
    const baseMoving = startMovingPhase(at, config, state.pendingBonusTimeMs);
    const events: DomainEvent[] = [{ type: 'PHASE_HOVER_CHANGED', active: true, at }];
    if (remainingGauge === 0) {
      const landing = commitHoverLandingSwap(state.board, held, at, state.activeBuffs, config);
      events.push(...landing.events, { type: 'PHASE_HOVER_CHANGED', active: false, at });
      return {
        state: {
          ...state,
          board: landing.board,
          pendingBonusTimeMs: 0,
          phase: {
            ...baseMoving,
            hoverGauge: 0,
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
        pendingBonusTimeMs: 0,
        phase: {
          ...baseMoving,
          hoverGauge: remainingGauge,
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

  const swapped = swapCells(state.board, held, at);
  const painted = applyBrushPaintOnSwap(swapped, held, at, state.activeBuffs, config);
  const baseMoving = startMovingPhase(at, config, state.pendingBonusTimeMs);
  return {
    state: {
      ...state,
      board: painted.board,
      pendingBonusTimeMs: 0,
      phase: { ...baseMoving, swapCount: 1 },
    },
    events: [{ type: 'ORB_SWAPPED', from: held, to: at }, ...painted.events],
  };
}

export function handleMoveWhileMoving(
  state: GameState,
  at: GridCoord,
  diagonalLock: boolean,
  phaseHover: boolean,
  config: GameConfig,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'MOVING') return { state, events: [] };
  const phase = state.phase;
  const held = phase.held;
  if (!held) return { state, events: [] };
  if (!inBounds(state.board.dims, at)) return { state, events: [] };

  // Handle landing when hover key is released.
  if (phase.isHovering && !phaseHover) {
    const anchor = phase.hoverAnchor ?? held;
    const target = coordsEqual(at, held) ? held : at;
    const dist = chebyshevDistance(held, target);
    const landCoord = dist <= phase.hoverGauge ? target : held;
    const nextGauge = Math.max(0, phase.hoverGauge - (landCoord === target ? dist : 0));
    const landing = commitHoverLandingSwap(
      state.board,
      anchor,
      landCoord,
      state.activeBuffs,
      config,
    );
    const events: DomainEvent[] = [
      ...landing.events,
      { type: 'PHASE_HOVER_CHANGED', active: false, at: landCoord },
    ];
    return {
      state: {
        ...state,
        board: landing.board,
        phase: {
          ...phase,
          held: landCoord,
          hoverGauge: nextGauge,
          isHovering: false,
          hoverAnchor: null,
          swapCount: landing.swapped ? phase.swapCount + 1 : phase.swapCount,
        },
      },
      events,
    };
  }

  // Handle entering hover in place.
  if (!phase.isHovering && phaseHover && phase.hoverGauge > 0 && coordsEqual(at, held)) {
    return {
      state: {
        ...state,
        phase: {
          ...phase,
          isHovering: true,
          hoverAnchor: held,
        },
      },
      events: [{ type: 'PHASE_HOVER_CHANGED', active: true, at: held }],
    };
  }

  if (coordsEqual(held, at)) return { state, events: [] };

  const kind = stepKind(held, at);
  if (diagonalLock && kind !== 'diagonal') {
    return { state, events: [] };
  }

  // Handle hovering flight (either already hovering or newly entering hover on move).
  if (phaseHover && (phase.isHovering || phase.hoverGauge > 0)) {
    const anchor = phase.isHovering ? (phase.hoverAnchor ?? held) : held;
    const dist = chebyshevDistance(held, at);
    if (dist <= 0) return { state, events: [] };

    const events: DomainEvent[] = [];
    if (!phase.isHovering) {
      events.push({ type: 'PHASE_HOVER_CHANGED', active: true, at: held });
    }

    if (dist >= phase.hoverGauge) {
      const landCoord = dist === phase.hoverGauge ? at : held;
      const landing = commitHoverLandingSwap(
        state.board,
        anchor,
        landCoord,
        state.activeBuffs,
        config,
      );
      events.push(...landing.events, { type: 'PHASE_HOVER_CHANGED', active: false, at: landCoord });
      return {
        state: {
          ...state,
          board: landing.board,
          phase: {
            ...phase,
            held: landCoord,
            hoverGauge: 0,
            isHovering: false,
            hoverAnchor: null,
            swapCount: landing.swapped ? phase.swapCount + 1 : phase.swapCount,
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

  const swapped = swapCells(state.board, held, at);
  const painted = applyBrushPaintOnSwap(swapped, held, at, state.activeBuffs, config);
  return {
    state: {
      ...state,
      board: painted.board,
      phase: {
        ...phase,
        held: at,
        swapCount: phase.swapCount + 1,
      },
    },
    events: [{ type: 'ORB_SWAPPED', from: held, to: at }, ...painted.events],
  };
}

export function handleRotate2x2(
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

  let nextPhase: TurnPhase = state.phase;
  let pendingBonusTimeMs = state.pendingBonusTimeMs;
  if (state.phase.kind === 'IDLE') {
    if (config.startTimerOnBoardMutation) {
      nextPhase = startMovingPhase(null, config, pendingBonusTimeMs);
      pendingBonusTimeMs = 0;
    }
  } else if (state.phase.kind === 'HOLDING') {
    const nextHeld = rotateCoordIn2x2(state.phase.held, rotated.anchor);
    if (config.startTimerOnBoardMutation) {
      nextPhase = startMovingPhase(nextHeld, config, pendingBonusTimeMs);
      pendingBonusTimeMs = 0;
    } else {
      nextPhase = { ...state.phase, held: nextHeld };
    }
  } else if (state.phase.isHovering && state.phase.hoverAnchor) {
    // Keep cursor landing destination (held) unchanged; track the physical lifted orb anchor.
    nextPhase = {
      ...state.phase,
      hoverAnchor: rotateCoordIn2x2(state.phase.hoverAnchor, rotated.anchor),
    };
  } else if (state.phase.held) {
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
      pendingBonusTimeMs,
      rotateCooldownMs: config.rotateCooldownMs,
    },
    events: [{ type: 'ORB_ROTATED_2X2', anchor: rotated.anchor }],
  };
}
