import { coordKey, coordsEqual, getOrbAt, inBounds, stepKind, swapCells } from '../domain/board';
import { crossesWire, hasPoisonAt, hasTapeAt } from '../domain/hazards';
import { resolveActiveLeader, resolveActiveParty } from '../domain/leader';
import { activeBrushPaint } from '../domain/resolution';
import type {
  Board,
  BoardHazards,
  ControlIntent,
  GameConfig,
  GameState,
  GridCoord,
  OrbColor,
} from '../domain/types';
import {
  ORTHO_DIRS,
  findFallbackSwap,
  findFirstTapeAdjacentSwap,
  findFirstWirePair,
} from './board-scan';

export interface GoalSlot {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
}

export interface ExecutePlanOptions {
  readonly useHover: boolean;
  readonly maxSteps: number;
  readonly targetGoals: number;
  readonly allowImperfectHazardBump: boolean;
}

interface SimCursorState {
  board: Board;
  cursor: GridCoord | null;
  hoverGauge: number;
  remainingMs: number;
  readonly locked: Set<string>;
  readonly intents: ControlIntent[];
}

interface WeightedNode {
  readonly coord: GridCoord;
  readonly cost: number;
}

const POISON_STEP_COST = 1;
const WIRE_STEP_COST = 10;

/**
 * Shortest path avoiding tape cells and strongly preferring wire-free routes over poison/wire.
 * Costs are discrete (0 normal, 1 poison, 10 wire) so wire detours are always preferred.
 */
function findLowestCostPath(
  board: Board,
  hazards: BoardHazards,
  blocked: ReadonlySet<string>,
  start: GridCoord,
  goal: GridCoord,
): GridCoord[] | null {
  if (coordsEqual(start, goal)) return [start];
  const startKey = coordKey(start);
  const goalKey = coordKey(goal);
  const dist = new Map<string, number>([[startKey, 0]]);
  const parent = new Map<string, GridCoord>();
  const queue: WeightedNode[] = [{ coord: start, cost: 0 }];

  while (queue.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < queue.length; i += 1) {
      if ((queue[i]?.cost ?? Infinity) < (queue[bestIdx]?.cost ?? Infinity)) {
        bestIdx = i;
      }
    }
    const current = queue.splice(bestIdx, 1)[0];
    if (!current) break;
    const ck = coordKey(current.coord);
    if (current.cost > (dist.get(ck) ?? Infinity)) continue;
    if (ck === goalKey) {
      const path: GridCoord[] = [current.coord];
      let walkKey = ck;
      while (walkKey !== startKey) {
        const p = parent.get(walkKey);
        if (!p) break;
        path.push(p);
        walkKey = coordKey(p);
      }
      path.reverse();
      return path;
    }

    for (const d of ORTHO_DIRS) {
      const next = { row: current.coord.row + d.row, col: current.coord.col + d.col };
      if (!inBounds(board.dims, next)) continue;
      const nk = coordKey(next);
      if (nk !== goalKey && blocked.has(nk)) continue;
      if (hasTapeAt(hazards, next)) continue;

      const edgeCost =
        (crossesWire(hazards, current.coord, next).crossed ? WIRE_STEP_COST : 0) +
        (hasPoisonAt(hazards, next) ? POISON_STEP_COST : 0);
      const nextCost = current.cost + edgeCost;
      if (nextCost < (dist.get(nk) ?? Infinity)) {
        dist.set(nk, nextCost);
        parent.set(nk, current.coord);
        queue.push({ coord: next, cost: nextCost });
      }
    }
  }
  return null;
}

function applyPlannedSwap(
  sim: SimCursorState,
  from: GridCoord,
  to: GridCoord,
  state: GameState,
  config: GameConfig,
): void {
  sim.board = swapCells(sim.board, from, to);
  const brush = activeBrushPaint(state.activeBuffs);
  if (brush) {
    const paintAt = config.brushPaintTarget === 'previous' ? from : to;
    const targetOrb = getOrbAt(sim.board, paintAt);
    if (targetOrb && targetOrb.lockHp <= 0 && targetOrb.color !== brush.targetColor) {
      const cells = sim.board.cells.map((row, r) =>
        row.map((orb, c) =>
          r === paintAt.row && c === paintAt.col ? { ...orb, color: brush.targetColor } : orb,
        ),
      );
      sim.board = { dims: sim.board.dims, cells };
    }
  }
}

/**
 * Moves cursor along an orthogonal path.
 * Whenever a step crosses a WIRE and hover gauge remains (>= 1), uses Space-hold hover
 * to cross with zero time penalty. Does not waste hover gauge on non-lethal poison cells.
 */
function moveCursorAlongPath(
  sim: SimCursorState,
  path: readonly GridCoord[],
  state: GameState,
  config: GameConfig,
  useHover: boolean,
  maxSteps: number,
): boolean {
  let i = 1;
  while (i < path.length) {
    if (sim.intents.length >= maxSteps) return false;
    const from = sim.cursor;
    const next = path[i];
    if (!from || !next) return false;
    if (hasTapeAt(state.hazards, next)) return false;

    const wireCross = crossesWire(state.hazards, from, next);
    if (useHover && wireCross.crossed && sim.hoverGauge >= 1) {
      const prevGauge = sim.hoverGauge;
      sim.intents.push({
        type: 'MOVE_CURSOR',
        at: next,
        diagonalLock: false,
        phaseHover: true,
      });
      // When prevGauge === 1, domain auto-lands immediately on entering the 1-cell hover.
      if (prevGauge >= 2) {
        sim.intents.push({
          type: 'MOVE_CURSOR',
          at: next,
          diagonalLock: false,
          phaseHover: false,
        });
      }
      applyPlannedSwap(sim, from, next, state, config);
      sim.cursor = next;
      sim.hoverGauge = Math.max(0, prevGauge - 1);
      i += 1;
      continue;
    }

    sim.intents.push({
      type: 'MOVE_CURSOR',
      at: next,
      diagonalLock: false,
      phaseHover: false,
    });
    applyPlannedSwap(sim, from, next, state, config);
    if (wireCross.crossed) {
      sim.remainingMs = Math.max(0, sim.remainingMs - wireCross.penaltyMs);
    }
    sim.cursor = next;
    i += 1;
    if (sim.remainingMs <= 0) return false;
  }
  return true;
}

function listCandidateOrbs(
  board: Board,
  hazards: BoardHazards,
  locked: ReadonlySet<string>,
  color: OrbColor,
  dst: GridCoord,
  limit = 4,
): GridCoord[] {
  const candidates: { readonly coord: GridCoord; readonly dist: number }[] = [];
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const coord = { row: r, col: c };
      if (locked.has(coordKey(coord)) || hasTapeAt(hazards, coord)) continue;
      const orb = getOrbAt(board, coord);
      if (!orb || orb.color !== color) continue;
      candidates.push({ coord, dist: Math.abs(r - dst.row) + Math.abs(c - dst.col) });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates.slice(0, limit).map((c) => c.coord);
}

function findNearestUnlockedOrb(
  board: Board,
  hazards: BoardHazards,
  excluded: ReadonlySet<string>,
  dst: GridCoord,
): GridCoord | null {
  let best: GridCoord | null = null;
  let bestDist = Infinity;
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const coord = { row: r, col: c };
      if (excluded.has(coordKey(coord)) || hasTapeAt(hazards, coord)) continue;
      const d = Math.abs(r - dst.row) + Math.abs(c - dst.col);
      if (d < bestDist) {
        bestDist = d;
        best = coord;
      }
    }
  }
  return best;
}

function routeOrbToGoal(
  sim: SimCursorState,
  src: GridCoord,
  dst: GridCoord,
  color: OrbColor,
  state: GameState,
  config: GameConfig,
  useHover: boolean,
  maxSteps: number,
): boolean {
  const orbPath = findLowestCostPath(sim.board, state.hazards, sim.locked, src, dst);
  if (!orbPath || orbPath.length < 2) return false;

  if (sim.cursor === null) {
    const firstNext = orbPath[1];
    const start: GridCoord | null =
      firstNext && !sim.locked.has(coordKey(firstNext)) && !hasTapeAt(state.hazards, firstNext)
        ? firstNext
        : findNearestUnlockedOrb(
            sim.board,
            state.hazards,
            new Set([...sim.locked, coordKey(src)]),
            dst,
          );
    if (!start) return false;
    sim.intents.push({ type: 'GRAB_OR_RELEASE', at: start });
    sim.cursor = start;
  }

  if (coordsEqual(sim.cursor, src)) {
    if (!moveCursorAlongPath(sim, orbPath, state, config, useHover, maxSteps)) return false;
    if (getOrbAt(sim.board, dst)?.color === color) {
      sim.locked.add(coordKey(dst));
      return true;
    }
    return false;
  }

  for (let i = 0; i < orbPath.length - 1; i += 1) {
    const u = orbPath[i];
    const v = orbPath[i + 1];
    if (!u || !v) return false;
    if (getOrbAt(sim.board, u)?.color !== color) return false;

    const blocked = new Set<string>(sim.locked);
    blocked.add(coordKey(u));
    const walkToV = findLowestCostPath(sim.board, state.hazards, blocked, sim.cursor, v);
    if (!walkToV) return false;
    if (!moveCursorAlongPath(sim, walkToV, state, config, useHover, maxSteps)) return false;
    if (stepKind(sim.cursor, u) !== 'orthogonal') return false;
    // Allow hover on the pull step too so pulling across a wire never takes an unnecessary zap.
    if (!moveCursorAlongPath(sim, [sim.cursor, u], state, config, useHover, maxSteps)) return false;
  }

  if (getOrbAt(sim.board, dst)?.color === color) {
    sim.locked.add(coordKey(dst));
    return true;
  }
  return false;
}

function placeGoalCell(
  sim: SimCursorState,
  dst: GridCoord,
  color: OrbColor,
  state: GameState,
  config: GameConfig,
  useHover: boolean,
  maxSteps: number,
): boolean {
  const dstKey = coordKey(dst);
  if (getOrbAt(sim.board, dst)?.color === color) {
    sim.locked.add(dstKey);
    return true;
  }
  if (hasTapeAt(state.hazards, dst)) return false;

  const candidates = listCandidateOrbs(sim.board, state.hazards, sim.locked, color, dst, 4);
  for (const src of candidates) {
    const savedIntentsLen = sim.intents.length;
    const savedBoard = sim.board;
    const savedCursor = sim.cursor;
    const savedGauge = sim.hoverGauge;
    const savedRemaining = sim.remainingMs;

    if (routeOrbToGoal(sim, src, dst, color, state, config, useHover, maxSteps)) {
      return true;
    }

    sim.intents.length = savedIntentsLen;
    sim.board = savedBoard;
    sim.cursor = savedCursor;
    sim.hoverGauge = savedGauge;
    sim.remainingMs = savedRemaining;
  }
  return false;
}

function placeRightCornerTuck(
  sim: SimCursorState,
  leftCell: GridCoord,
  rightCell: GridCoord,
  color: OrbColor,
  state: GameState,
  config: GameConfig,
  useHover: boolean,
  maxSteps: number,
): boolean {
  const belowLeft = { row: leftCell.row + 1, col: leftCell.col };
  const belowRight = { row: rightCell.row + 1, col: rightCell.col };
  if (
    !inBounds(sim.board.dims, belowLeft) ||
    !inBounds(sim.board.dims, belowRight) ||
    hasTapeAt(state.hazards, leftCell) ||
    hasTapeAt(state.hazards, rightCell) ||
    hasTapeAt(state.hazards, belowLeft) ||
    hasTapeAt(state.hazards, belowRight) ||
    sim.locked.has(coordKey(belowLeft)) ||
    sim.locked.has(coordKey(belowRight))
  ) {
    return false;
  }

  if (
    getOrbAt(sim.board, leftCell)?.color === color &&
    getOrbAt(sim.board, rightCell)?.color === color
  ) {
    sim.locked.add(coordKey(leftCell));
    sim.locked.add(coordKey(rightCell));
    return true;
  }

  if (!placeGoalCell(sim, leftCell, color, state, config, useHover, maxSteps)) return false;
  if (!placeGoalCell(sim, belowLeft, color, state, config, useHover, maxSteps)) return false;
  if (!sim.cursor) return false;

  const walk = findLowestCostPath(sim.board, state.hazards, sim.locked, sim.cursor, belowRight);
  if (!walk) return false;
  if (!moveCursorAlongPath(sim, walk, state, config, useHover, maxSteps)) return false;

  const tuckPath = [belowRight, rightCell, leftCell, belowLeft];
  if (!moveCursorAlongPath(sim, tuckPath, state, config, useHover, maxSteps)) return false;

  if (
    getOrbAt(sim.board, leftCell)?.color === color &&
    getOrbAt(sim.board, rightCell)?.color === color
  ) {
    sim.locked.delete(coordKey(belowLeft));
    sim.locked.add(coordKey(leftCell));
    sim.locked.add(coordKey(rightCell));
    return true;
  }
  return false;
}

function appendFloorHazardProbe(
  sim: SimCursorState,
  state: GameState,
  config: GameConfig,
  maxSteps: number,
): void {
  if (!sim.cursor || sim.remainingMs <= config.wireTimePenaltyMs + 500) return;

  const hasWireProbe = sim.intents.some((intent, idx) => {
    if (intent.type !== 'MOVE_CURSOR' || intent.phaseHover) return false;
    const prev = sim.intents[idx - 1];
    if (!prev || (prev.type !== 'GRAB_OR_RELEASE' && prev.type !== 'MOVE_CURSOR')) return false;
    return crossesWire(state.hazards, prev.at, intent.at).crossed;
  });
  const hasTapeProbe = sim.intents.some(
    (intent) => intent.type === 'MOVE_CURSOR' && hasTapeAt(state.hazards, intent.at),
  );

  // Save combo build intact: probe at most 1 wire and 1 adjacent tape after goals finish.
  if (!hasWireProbe) {
    const wirePair = findFirstWirePair(state.board, state.hazards);
    if (wirePair) {
      const [wa, wb] = wirePair;
      if (!sim.locked.has(coordKey(wb))) {
        const walk = findLowestCostPath(sim.board, state.hazards, sim.locked, sim.cursor, wa);
        if (walk) {
          moveCursorAlongPath(sim, walk, state, config, false, maxSteps + 24);
          if (sim.cursor && coordsEqual(sim.cursor, wa) && stepKind(wa, wb) === 'orthogonal') {
            moveCursorAlongPath(sim, [wa, wb], state, config, false, maxSteps + 24);
          }
        }
      }
    }
  }

  if (!hasTapeProbe && sim.cursor) {
    const cur = sim.cursor;
    const adjacentTape = ORTHO_DIRS.map((d) => ({
      row: cur.row + d.row,
      col: cur.col + d.col,
    })).find((adj) => inBounds(sim.board.dims, adj) && hasTapeAt(state.hazards, adj));
    if (adjacentTape) {
      sim.intents.push({
        type: 'MOVE_CURSOR',
        at: adjacentTape,
        diagonalLock: false,
        phaseHover: false,
      });
      return;
    }
    const tapeAdj = findFirstTapeAdjacentSwap(state.board, state.hazards);
    if (tapeAdj) {
      const walk = findLowestCostPath(
        sim.board,
        state.hazards,
        sim.locked,
        sim.cursor,
        tapeAdj.start,
      );
      if (walk) {
        moveCursorAlongPath(sim, walk, state, config, false, maxSteps + 24);
        if (sim.cursor && coordsEqual(sim.cursor, tapeAdj.start)) {
          sim.intents.push({
            type: 'MOVE_CURSOR',
            at: tapeAdj.tape,
            diagonalLock: false,
            phaseHover: false,
          });
        }
      }
    }
  }
}

export function executeGoalPlan(
  state: GameState,
  config: GameConfig,
  goals: readonly GoalSlot[],
  options: ExecutePlanOptions,
): { readonly intents: readonly ControlIntent[]; readonly board: Board } {
  const leaderBonusMs =
    resolveActiveLeader(
      resolveActiveParty(config, state.partyPresetId),
      state.leaderSlotIndex,
      config.leaderPolicy,
    )?.leaderSkill?.bonusMoveTimeMs ?? 0;

  const sim: SimCursorState = {
    board: state.board,
    cursor: null,
    hoverGauge: config.maxHoverGauge,
    remainingMs: config.turnDurationMs + state.pendingBonusTimeMs + leaderBonusMs,
    locked: new Set<string>(),
    intents: [],
  };

  let achieved = 0;
  for (const goal of goals) {
    if (achieved >= options.targetGoals) break;
    if (sim.intents.length >= options.maxSteps || sim.remainingMs <= 0) break;

    const savedIntentsLen = sim.intents.length;
    const savedBoard = sim.board;
    const savedCursor = sim.cursor;
    const savedGauge = sim.hoverGauge;
    const savedRemaining = sim.remainingMs;
    const savedLocked = new Set(sim.locked);

    let ok = true;
    const isHorizontalRightWall =
      goal.cells.length >= 2 &&
      goal.cells.every((c) => c.row === goal.cells[0]?.row) &&
      (goal.cells[goal.cells.length - 1]?.col ?? -1) === sim.board.dims.cols - 1 &&
      (goal.cells[0]?.row ?? sim.board.dims.rows) < sim.board.dims.rows - 1;

    if (isHorizontalRightWall) {
      for (let idx = 0; idx < goal.cells.length - 2; idx += 1) {
        const cell = goal.cells[idx];
        if (
          !cell ||
          !placeGoalCell(sim, cell, goal.color, state, config, options.useHover, options.maxSteps)
        ) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const leftCell = goal.cells[goal.cells.length - 2];
        const rightCell = goal.cells[goal.cells.length - 1];
        if (
          !leftCell ||
          !rightCell ||
          !placeRightCornerTuck(
            sim,
            leftCell,
            rightCell,
            goal.color,
            state,
            config,
            options.useHover,
            options.maxSteps,
          )
        ) {
          ok = false;
        }
      }
    } else {
      for (const cell of goal.cells) {
        if (
          !placeGoalCell(sim, cell, goal.color, state, config, options.useHover, options.maxSteps)
        ) {
          ok = false;
          break;
        }
      }
    }

    if (ok) {
      achieved += 1;
    } else {
      sim.intents.length = savedIntentsLen;
      sim.board = savedBoard;
      sim.cursor = savedCursor;
      sim.hoverGauge = savedGauge;
      sim.remainingMs = savedRemaining;
      sim.locked.clear();
      for (const k of savedLocked) sim.locked.add(k);
    }
  }

  if (options.allowImperfectHazardBump) {
    appendFloorHazardProbe(sim, state, config, options.maxSteps);
  }

  if (sim.intents.length === 0) {
    const fallback = findFallbackSwap(state.board, state.hazards, options.allowImperfectHazardBump);
    if (fallback) {
      const [a, b] = fallback;
      sim.intents.push({ type: 'GRAB_OR_RELEASE', at: a });
      sim.intents.push({
        type: 'MOVE_CURSOR',
        at: b,
        diagonalLock: false,
        phaseHover: false,
      });
      applyPlannedSwap(sim, a, b, state, config);
      sim.cursor = b;
    }
  }

  if (sim.cursor && sim.remainingMs > 0) {
    sim.intents.push({ type: 'GRAB_OR_RELEASE', at: sim.cursor });
  }

  return { intents: sim.intents, board: sim.board };
}
