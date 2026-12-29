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
import { applyPoisonStepDamage, crackLocksIn2x2, removePoisonAt } from './hazards';
import { activeBrushPaint } from './resolution';
import { beginResolving } from './turn';
import type {
  ActiveBuff,
  Board,
  BoardHazards,
  DomainEvent,
  GameConfig,
  GameState,
  GridCoord,
  PlayerState,
  TransitionResult,
  TurnPhase,
} from './types';

function applyBrushPaintOnSwap(
  board: Board,
  hazards: BoardHazards,
  from: GridCoord,
  to: GridCoord,
  activeBuffs: readonly ActiveBuff[],
  config: GameConfig,
): {
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly events: readonly DomainEvent[];
} {
  const brush = activeBrushPaint(activeBuffs);
  if (!brush) return { board, hazards, events: [] };
  const targetCoord = config.brushPaintTarget === 'previous' ? from : to;
  const targetOrb = getOrbAt(board, targetCoord);
  if (!targetOrb) return { board, hazards, events: [] };

  // Locked orbs reject color conversion (BRUSH_PAINT) while remaining movable/matchable.
  if (targetOrb.lockHp > 0) {
    return {
      board,
      hazards,
      events: [{ type: 'ACTION_BLOCKED', reason: 'locked', at: targetCoord }],
    };
  }

  let nextBoard = board;
  let nextHazards = hazards;
  const events: DomainEvent[] = [];

  if (targetOrb.color !== brush.targetColor) {
    nextBoard = replaceCellColor(board, targetCoord, brush.targetColor);
    events.push({ type: 'ORB_PAINTED', at: targetCoord, color: brush.targetColor });
  }

  const cleansed = removePoisonAt(nextHazards, targetCoord);
  if (cleansed.removed) {
    nextHazards = cleansed.hazards;
    events.push({ type: 'HAZARD_CLEANSED', kind: 'poison', at: targetCoord });
  }

  return { board: nextBoard, hazards: nextHazards, events };
}

function applyPoisonOnEnterOrLand(
  hazards: BoardHazards,
  player: PlayerState,
  at: GridCoord,
  activeBuffs: readonly ActiveBuff[],
  config: GameConfig,
  landedFromHover: boolean,
): {
  readonly hazards: BoardHazards;
  readonly player: PlayerState;
  readonly events: readonly DomainEvent[];
  readonly defeated: boolean;
} {
  const brush = activeBrushPaint(activeBuffs);
  if (brush && config.brushCleansesEnteredPoison) {
    const cleansed = removePoisonAt(hazards, at);
    if (cleansed.removed) {
      return {
        hazards: cleansed.hazards,
        player,
        events: [{ type: 'HAZARD_CLEANSED', kind: 'poison', at }],
        defeated: false,
      };
    }
  }

  const stepped = applyPoisonStepDamage(player, hazards, at, config.poisonLethal);
  if (!stepped.stepped) {
    return { hazards, player, events: [], defeated: false };
  }

  const events: DomainEvent[] = [
    {
      type: 'POISON_STEPPED',
      at,
      damage: stepped.damage,
      playerHp: stepped.player.hp,
      landedFromHover,
    },
  ];
  const defeated = stepped.player.hp <= 0;
  if (defeated) {
    events.push({ type: 'BATTLE_LOST' });
  }
  return {
    hazards,
    player: stepped.player,
    events,
    defeated,
  };
}

function commitHoverLandingSwap(
  board: Board,
  hazards: BoardHazards,
  player: PlayerState,
  from: GridCoord,
  to: GridCoord,
  activeBuffs: readonly ActiveBuff[],
  config: GameConfig,
): {
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly player: PlayerState;
  readonly events: readonly DomainEvent[];
  readonly swapped: boolean;
  readonly defeated: boolean;
} {
  if (coordsEqual(from, to)) {
    const poison = applyPoisonOnEnterOrLand(hazards, player, to, activeBuffs, config, true);
    return {
      board,
      hazards: poison.hazards,
      player: poison.player,
      events: poison.events,
      swapped: false,
      defeated: poison.defeated,
    };
  }
  const nextBoard = swapCells(board, from, to);
  const painted = applyBrushPaintOnSwap(nextBoard, hazards, from, to, activeBuffs, config);
  const poison = applyPoisonOnEnterOrLand(painted.hazards, player, to, activeBuffs, config, true);
  return {
    board: painted.board,
    hazards: poison.hazards,
    player: poison.player,
    events: [{ type: 'PHASE_LANDED', from, to }, ...painted.events, ...poison.events],
    swapped: true,
    defeated: poison.defeated,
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
  readonly hazards: GameState['hazards'];
  readonly player: GameState['player'];
  readonly events: readonly DomainEvent[];
  readonly defeated: boolean;
} {
  if (
    state.phase.kind !== 'MOVING' ||
    !state.phase.isHovering ||
    !state.phase.hoverAnchor ||
    !state.phase.held
  ) {
    return {
      board: state.board,
      hazards: state.hazards,
      player: state.player,
      events: [],
      defeated: false,
    };
  }

  const anchor = state.phase.hoverAnchor;
  const held = state.phase.held;
  const landing = commitHoverLandingSwap(
    state.board,
    state.hazards,
    state.player,
    anchor,
    held,
    state.activeBuffs,
    config,
  );
  const events: DomainEvent[] = [
    ...landing.events,
    { type: 'PHASE_HOVER_CHANGED', active: false, at: held },
  ];
  return {
    board: landing.board,
    hazards: landing.hazards,
    player: landing.player,
    events,
    defeated: landing.defeated,
  };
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
    if (landed.defeated) {
      return {
        state: {
          ...state,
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
        ...state,
        board: landed.board,
        hazards: landed.hazards,
        player: landed.player,
      },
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
      const landing = commitHoverLandingSwap(
        state.board,
        state.hazards,
        state.player,
        held,
        at,
        state.activeBuffs,
        config,
      );
      events.push(...landing.events, { type: 'PHASE_HOVER_CHANGED', active: false, at });
      return {
        state: {
          ...state,
          board: landing.board,
          hazards: landing.hazards,
          player: landing.player,
          pendingBonusTimeMs: 0,
          phase: landing.defeated
            ? { kind: 'DEFEAT' }
            : {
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
  const painted = applyBrushPaintOnSwap(
    swapped,
    state.hazards,
    held,
    at,
    state.activeBuffs,
    config,
  );
  const poison = applyPoisonOnEnterOrLand(
    painted.hazards,
    state.player,
    at,
    state.activeBuffs,
    config,
    false,
  );
  const baseMoving = startMovingPhase(at, config, state.pendingBonusTimeMs);
  return {
    state: {
      ...state,
      board: painted.board,
      hazards: poison.hazards,
      player: poison.player,
      pendingBonusTimeMs: 0,
      phase: poison.defeated ? { kind: 'DEFEAT' } : { ...baseMoving, swapCount: 1 },
    },
    events: [{ type: 'ORB_SWAPPED', from: held, to: at }, ...painted.events, ...poison.events],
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
      state.hazards,
      state.player,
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
        hazards: landing.hazards,
        player: landing.player,
        phase: landing.defeated
          ? { kind: 'DEFEAT' }
          : {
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
        state.hazards,
        state.player,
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
          hazards: landing.hazards,
          player: landing.player,
          phase: landing.defeated
            ? { kind: 'DEFEAT' }
            : {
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
  const painted = applyBrushPaintOnSwap(
    swapped,
    state.hazards,
    held,
    at,
    state.activeBuffs,
    config,
  );
  const poison = applyPoisonOnEnterOrLand(
    painted.hazards,
    state.player,
    at,
    state.activeBuffs,
    config,
    false,
  );
  return {
    state: {
      ...state,
      board: painted.board,
      hazards: poison.hazards,
      player: poison.player,
      phase: poison.defeated
        ? { kind: 'DEFEAT' }
        : {
            ...phase,
            held: at,
            swapCount: phase.swapCount + 1,
          },
    },
    events: [{ type: 'ORB_SWAPPED', from: held, to: at }, ...painted.events, ...poison.events],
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
  const cracked = crackLocksIn2x2(rotated.board, rotated.anchor);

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

  const brokeAnyLock = cracked.events.some((e) => e.type === 'LOCK_BROKEN');
  const rotateEvents: DomainEvent[] = [
    { type: 'ORB_ROTATED_2X2', anchor: rotated.anchor },
    ...cracked.events,
  ];
  if (brokeAnyLock) {
    rotateEvents.push({ type: 'ENEMY_SPEECH', tone: 'alert', textKey: 'lockBroken' });
  }

  return {
    state: {
      ...state,
      board: cracked.board,
      phase: nextPhase,
      pendingBonusTimeMs,
      rotateCooldownMs: config.rotateCooldownMs,
    },
    events: rotateEvents,
  };
}
