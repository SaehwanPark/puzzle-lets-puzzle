import {
  chebyshevDistance,
  clamp2x2Anchor,
  coordsEqual,
  getOrbAt,
  inBounds,
  replaceCellColor,
  rotate2x2Clockwise,
  rotateCoordIn2x2,
  stepKind,
  swapCells,
} from './board';
import {
  applyPoisonStepDamage,
  crackLocksIn2x2,
  crossesWire,
  getWiresIn2x2,
  hasTapeAt,
  hasTapeIn2x2,
  removePoisonAt,
} from './hazards';
import { getLeaderBonusMoveTimeMs, getLeaderRotateCooldownMs } from './leader';
import { activeBrushPaint, activeRotateConvert, hasFreeHover } from './resolution';
import { nextInt } from './rng';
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
  leaderBonusMoveTimeMs = 0,
): Extract<TurnPhase, { kind: 'MOVING' }> {
  const totalMs =
    config.turnDurationMs + Math.max(0, pendingBonusTimeMs) + Math.max(0, leaderBonusMoveTimeMs);
  return {
    kind: 'MOVING',
    held,
    remainingMs: totalMs,
    maxDurationMs: totalMs,
    hoverGauge: config.maxHoverGauge,
    maxHoverGauge: config.maxHoverGauge,
    isHovering: false,
    hoverAnchor: null,
    lastValidHoverCell: null,
    swapCount: 0,
  };
}

function resolveHoverLandingCoord(
  hazards: BoardHazards,
  anchor: GridCoord,
  desiredCoord: GridCoord,
  lastValidHoverCell: GridCoord | null,
): { readonly landCoord: GridCoord; readonly blockedAt: GridCoord | null } {
  if (!hasTapeAt(hazards, desiredCoord)) {
    return { landCoord: desiredCoord, blockedAt: null };
  }
  const fallback =
    lastValidHoverCell && !hasTapeAt(hazards, lastValidHoverCell) ? lastValidHoverCell : anchor;
  return { landCoord: fallback, blockedAt: desiredCoord };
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
  const resolved = resolveHoverLandingCoord(
    state.hazards,
    anchor,
    held,
    state.phase.lastValidHoverCell,
  );
  const landing = commitHoverLandingSwap(
    state.board,
    state.hazards,
    state.player,
    anchor,
    resolved.landCoord,
    state.activeBuffs,
    config,
  );
  const blockedEvents: DomainEvent[] = resolved.blockedAt
    ? [{ type: 'ACTION_BLOCKED', reason: 'tape', at: resolved.blockedAt }]
    : [];
  const events: DomainEvent[] = [
    ...blockedEvents,
    ...landing.events,
    { type: 'PHASE_HOVER_CHANGED', active: false, at: resolved.landCoord },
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
    if (hasTapeAt(state.hazards, at)) {
      return {
        state,
        events: [
          { type: 'ACTION_BLOCKED', reason: 'tape', at },
          { type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'tapeBlocked' },
        ],
      };
    }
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
      if (hasTapeAt(state.hazards, at)) {
        return {
          state,
          events: [{ type: 'ACTION_BLOCKED', reason: 'tape', at }],
        };
      }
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
    // Diagonal snap ignores orthogonal steps without starting the timer.
    return { state, events: [] };
  }
  if (!diagonalLock && kind === 'diagonal') {
    // Corner-to-corner movement is only available while Shift diagonal snap is held.
    return { state, events: [] };
  }

  if (phaseHover) {
    const freeHover = hasFreeHover(state.activeBuffs);
    const dist = chebyshevDistance(held, at);
    if (!freeHover && dist > config.maxHoverGauge) return { state, events: [] };
    const remainingGauge = freeHover ? config.maxHoverGauge : config.maxHoverGauge - dist;
    const leaderBonusMs = getLeaderBonusMoveTimeMs(
      config,
      state.partyPresetId,
      state.leaderSlotIndex,
    );
    const baseMoving = startMovingPhase(at, config, state.pendingBonusTimeMs, leaderBonusMs);
    const events: DomainEvent[] = [{ type: 'PHASE_HOVER_CHANGED', active: true, at }];
    const lastValidHoverCell = hasTapeAt(state.hazards, at) ? held : at;
    if (remainingGauge === 0) {
      const resolved = resolveHoverLandingCoord(state.hazards, held, at, lastValidHoverCell);
      const landing = commitHoverLandingSwap(
        state.board,
        state.hazards,
        state.player,
        held,
        resolved.landCoord,
        state.activeBuffs,
        config,
      );
      if (resolved.blockedAt) {
        events.push({ type: 'ACTION_BLOCKED', reason: 'tape', at: resolved.blockedAt });
      }
      events.push(...landing.events, {
        type: 'PHASE_HOVER_CHANGED',
        active: false,
        at: resolved.landCoord,
      });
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
                held: resolved.landCoord,
                hoverGauge: 0,
                isHovering: false,
                hoverAnchor: null,
                lastValidHoverCell: null,
                swapCount: landing.swapped ? 1 : 0,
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
          lastValidHoverCell,
          swapCount: 0,
        },
      },
      events,
    };
  }

  if (kind === 'far') {
    return { state, events: [] };
  }

  if (hasTapeAt(state.hazards, at)) {
    return {
      state,
      events: [{ type: 'ACTION_BLOCKED', reason: 'tape', at }],
    };
  }

  const wire = crossesWire(state.hazards, held, at);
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
  const leaderBonusMs = getLeaderBonusMoveTimeMs(
    config,
    state.partyPresetId,
    state.leaderSlotIndex,
  );
  const baseMoving = startMovingPhase(at, config, state.pendingBonusTimeMs, leaderBonusMs);
  const moveEvents: DomainEvent[] = [
    { type: 'ORB_SWAPPED', from: held, to: at },
    ...painted.events,
    ...poison.events,
  ];
  const nextRemainingMs = wire.crossed
    ? baseMoving.remainingMs - wire.penaltyMs
    : baseMoving.remainingMs;

  if (wire.crossed && !poison.defeated) {
    moveEvents.push({
      type: 'WIRE_ZAPPED',
      from: held,
      to: at,
      penaltyMs: wire.penaltyMs,
      remainingMs: Math.max(0, nextRemainingMs),
    });
  }

  const nextState: GameState = {
    ...state,
    board: painted.board,
    hazards: poison.hazards,
    player: poison.player,
    pendingBonusTimeMs: 0,
    phase: poison.defeated
      ? { kind: 'DEFEAT' }
      : { ...baseMoving, remainingMs: Math.max(0, nextRemainingMs), swapCount: 1 },
  };

  if (!poison.defeated && wire.crossed && nextRemainingMs <= 0) {
    return beginResolving(nextState, config, false, 0, moveEvents);
  }

  return {
    state: nextState,
    events: moveEvents,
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
    const freeHover = hasFreeHover(state.activeBuffs);
    const anchor = phase.hoverAnchor ?? held;
    const prevLastValid = phase.lastValidHoverCell ?? anchor;
    const target = coordsEqual(at, held) ? held : at;
    const dist = chebyshevDistance(held, target);
    const reachCoord = freeHover || dist <= phase.hoverGauge ? target : held;
    const nextGauge = freeHover
      ? phase.hoverGauge
      : Math.max(0, phase.hoverGauge - (reachCoord === target ? dist : 0));
    const resolved = resolveHoverLandingCoord(state.hazards, anchor, reachCoord, prevLastValid);
    const landing = commitHoverLandingSwap(
      state.board,
      state.hazards,
      state.player,
      anchor,
      resolved.landCoord,
      state.activeBuffs,
      config,
    );
    const events: DomainEvent[] = [];
    if (resolved.blockedAt) {
      events.push({ type: 'ACTION_BLOCKED', reason: 'tape', at: resolved.blockedAt });
    }
    events.push(...landing.events, {
      type: 'PHASE_HOVER_CHANGED',
      active: false,
      at: resolved.landCoord,
    });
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
              held: resolved.landCoord,
              hoverGauge: nextGauge,
              isHovering: false,
              hoverAnchor: null,
              lastValidHoverCell: null,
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
          lastValidHoverCell: hasTapeAt(state.hazards, held) ? null : held,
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
  if (!diagonalLock && kind === 'diagonal') {
    return { state, events: [] };
  }

  // Handle hovering flight (either already hovering or newly entering hover on move).
  const freeHover = hasFreeHover(state.activeBuffs);
  if (phaseHover && (phase.isHovering || phase.hoverGauge > 0 || freeHover)) {
    const anchor = phase.isHovering ? (phase.hoverAnchor ?? held) : held;
    const prevLastValid = phase.isHovering ? (phase.lastValidHoverCell ?? anchor) : held;
    const dist = chebyshevDistance(held, at);
    if (dist <= 0) return { state, events: [] };

    const events: DomainEvent[] = [];
    if (!phase.isHovering) {
      events.push({ type: 'PHASE_HOVER_CHANGED', active: true, at: held });
    }

    if (!freeHover && dist >= phase.hoverGauge) {
      const reachCoord = dist === phase.hoverGauge ? at : held;
      const resolved = resolveHoverLandingCoord(state.hazards, anchor, reachCoord, prevLastValid);
      const landing = commitHoverLandingSwap(
        state.board,
        state.hazards,
        state.player,
        anchor,
        resolved.landCoord,
        state.activeBuffs,
        config,
      );
      if (resolved.blockedAt) {
        events.push({ type: 'ACTION_BLOCKED', reason: 'tape', at: resolved.blockedAt });
      }
      events.push(...landing.events, {
        type: 'PHASE_HOVER_CHANGED',
        active: false,
        at: resolved.landCoord,
      });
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
                held: resolved.landCoord,
                hoverGauge: 0,
                isHovering: false,
                hoverAnchor: null,
                lastValidHoverCell: null,
                swapCount: landing.swapped ? phase.swapCount + 1 : phase.swapCount,
              },
        },
        events,
      };
    }

    const nextLastValid = hasTapeAt(state.hazards, at) ? prevLastValid : at;
    return {
      state: {
        ...state,
        phase: {
          ...phase,
          held: at,
          hoverGauge: freeHover ? phase.hoverGauge : phase.hoverGauge - dist,
          isHovering: true,
          hoverAnchor: anchor,
          lastValidHoverCell: nextLastValid,
        },
      },
      events,
    };
  }

  if (kind === 'far') return { state, events: [] };

  if (hasTapeAt(state.hazards, at)) {
    return {
      state,
      events: [{ type: 'ACTION_BLOCKED', reason: 'tape', at }],
    };
  }

  const wire = crossesWire(state.hazards, held, at);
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
  const moveEvents: DomainEvent[] = [
    { type: 'ORB_SWAPPED', from: held, to: at },
    ...painted.events,
    ...poison.events,
  ];
  const nextRemainingMs = wire.crossed ? phase.remainingMs - wire.penaltyMs : phase.remainingMs;

  if (wire.crossed && !poison.defeated) {
    moveEvents.push({
      type: 'WIRE_ZAPPED',
      from: held,
      to: at,
      penaltyMs: wire.penaltyMs,
      remainingMs: Math.max(0, nextRemainingMs),
    });
  }

  const nextState: GameState = {
    ...state,
    board: painted.board,
    hazards: poison.hazards,
    player: poison.player,
    phase: poison.defeated
      ? { kind: 'DEFEAT' }
      : {
          ...phase,
          held: at,
          remainingMs: Math.max(0, nextRemainingMs),
          swapCount: phase.swapCount + 1,
        },
  };

  if (!poison.defeated && wire.crossed && nextRemainingMs <= 0) {
    return beginResolving(nextState, config, false, 0, moveEvents);
  }

  return {
    state: nextState,
    events: moveEvents,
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
  if (state.board.dims.rows < 2 || state.board.dims.cols < 2) {
    return { state, events: [] };
  }

  const clampedAnchor = clamp2x2Anchor(state.board.dims, anchor);
  if (hasTapeIn2x2(state.hazards, clampedAnchor)) {
    return {
      state,
      events: [{ type: 'ACTION_BLOCKED', reason: 'tape', at: clampedAnchor }],
    };
  }

  const wiresInBlock = getWiresIn2x2(state.hazards, clampedAnchor);
  if (wiresInBlock.length > 0 && config.wireRotationPolicy === 'block') {
    return {
      state,
      events: [{ type: 'ACTION_BLOCKED', reason: 'wire', at: clampedAnchor }],
    };
  }

  const rotated = rotate2x2Clockwise(state.board, clampedAnchor);
  if (!rotated.rotated) return { state, events: [] };
  const cracked = crackLocksIn2x2(rotated.board, rotated.anchor);

  let nextBoard = cracked.board;
  let nextRngState = state.rngState;
  const rotateConvertEvents: DomainEvent[] = [];
  const rotConvert = activeRotateConvert(state.activeBuffs);
  if (rotConvert) {
    const { row: ar, col: ac } = rotated.anchor;
    const cells2x2: GridCoord[] = [
      { row: ar, col: ac },
      { row: ar, col: ac + 1 },
      { row: ar + 1, col: ac },
      { row: ar + 1, col: ac + 1 },
    ];
    const diffUnlocked = cells2x2.filter((coord) => {
      const orb = getOrbAt(nextBoard, coord);
      return orb !== null && orb.lockHp <= 0 && orb.color !== rotConvert.targetColor;
    });
    if (diffUnlocked.length > 0) {
      const step = nextInt(nextRngState, diffUnlocked.length);
      nextRngState = step.nextState;
      const target = diffUnlocked[step.value];
      if (target) {
        nextBoard = replaceCellColor(nextBoard, target, rotConvert.targetColor);
        rotateConvertEvents.push({
          type: 'ORB_PAINTED',
          at: target,
          color: rotConvert.targetColor,
        });
      }
    }
  }

  let nextPhase: TurnPhase = state.phase;
  let pendingBonusTimeMs = state.pendingBonusTimeMs;
  const leaderBonusMs = getLeaderBonusMoveTimeMs(
    config,
    state.partyPresetId,
    state.leaderSlotIndex,
  );
  if (state.phase.kind === 'IDLE') {
    if (config.startTimerOnBoardMutation) {
      nextPhase = startMovingPhase(null, config, pendingBonusTimeMs, leaderBonusMs);
      pendingBonusTimeMs = 0;
    }
  } else if (state.phase.kind === 'HOLDING') {
    const nextHeld = rotateCoordIn2x2(state.phase.held, rotated.anchor);
    if (config.startTimerOnBoardMutation) {
      nextPhase = startMovingPhase(nextHeld, config, pendingBonusTimeMs, leaderBonusMs);
      pendingBonusTimeMs = 0;
    } else {
      nextPhase = { ...state.phase, held: nextHeld };
    }
  } else if (state.phase.isHovering && state.phase.hoverAnchor) {
    // Keep cursor landing destination (held) and lastValidHoverCell unchanged; track lifted orb anchor.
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
    ...rotateConvertEvents,
  ];
  if (brokeAnyLock) {
    rotateEvents.push({ type: 'ENEMY_SPEECH', tone: 'alert', textKey: 'lockBroken' });
  }

  let zapPenaltyMs = 0;
  if (wiresInBlock.length > 0 && config.wireRotationPolicy === 'zap') {
    for (const w of wiresInBlock) {
      if (w.timePenaltyMs > zapPenaltyMs) zapPenaltyMs = w.timePenaltyMs;
    }
  }

  let resolveImmediately = false;
  if (zapPenaltyMs > 0 && nextPhase.kind === 'MOVING') {
    const nextRemainingMs = nextPhase.remainingMs - zapPenaltyMs;
    nextPhase = { ...nextPhase, remainingMs: Math.max(0, nextRemainingMs) };
    rotateEvents.push({
      type: 'WIRE_ZAPPED',
      from: rotated.anchor,
      to: { row: rotated.anchor.row + 1, col: rotated.anchor.col + 1 },
      penaltyMs: zapPenaltyMs,
      remainingMs: Math.max(0, nextRemainingMs),
    });
    if (nextRemainingMs <= 0) {
      resolveImmediately = true;
    }
  }

  const nextState: GameState = {
    ...state,
    rngState: nextRngState,
    board: nextBoard,
    phase: nextPhase,
    pendingBonusTimeMs,
    rotateCooldownMs: getLeaderRotateCooldownMs(config, state.partyPresetId, state.leaderSlotIndex),
  };

  if (resolveImmediately) {
    return beginResolving(nextState, config, false, 0, rotateEvents);
  }

  return {
    state: nextState,
    events: rotateEvents,
  };
}
