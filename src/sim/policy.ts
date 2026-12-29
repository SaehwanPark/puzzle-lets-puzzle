import { coordKey, coordsEqual, getOrbAt, inBounds, stepKind, swapCells } from '../domain/board';
import { crossesWire, hasPoisonAt, hasTapeAt, hasTapeIn2x2 } from '../domain/hazards';
import { resolveActiveLeader, resolveActiveParty } from '../domain/leader';
import { activeBrushPaint, computeResolutionPlan } from '../domain/resolution';
import {
  ORB_COLORS,
  type Attribute,
  type Board,
  type BoardHazards,
  type ControlIntent,
  type GameConfig,
  type GameState,
  type GridCoord,
  type OrbColor,
  type SkillEffect,
} from '../domain/types';
import type { ExecutionProfile } from './types';

interface GoalSlot {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
}

interface SimCursorState {
  board: Board;
  cursor: GridCoord | null;
  hoverGauge: number;
  remainingMs: number;
  readonly locked: Set<string>;
  readonly intents: ControlIntent[];
}

const ORTHO_DIRS: readonly GridCoord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

const ATTACK_COLORS: readonly Attribute[] = ['fire', 'water', 'wood', 'light', 'dark'];

function countFreeColors(board: Board, hazards: BoardHazards): Record<OrbColor, number> {
  const counts: Record<OrbColor, number> = {
    fire: 0,
    water: 0,
    wood: 0,
    light: 0,
    dark: 0,
    heal: 0,
  };
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const coord = { row: r, col: c };
      if (hasTapeAt(hazards, coord)) continue;
      const orb = getOrbAt(board, coord);
      if (orb) counts[orb.color] += 1;
    }
  }
  return counts;
}

function cellsAreUsable(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
  cells: readonly GridCoord[],
): boolean {
  for (const cell of cells) {
    if (!inBounds(board.dims, cell)) return false;
    if (hasTapeAt(hazards, cell)) return false;
    if (reserved.has(coordKey(cell))) return false;
  }
  return true;
}

function touchesSameColorReserved(
  reservedColors: ReadonlyMap<string, OrbColor>,
  cells: readonly GridCoord[],
  color: OrbColor,
): boolean {
  for (const cell of cells) {
    for (const d of ORTHO_DIRS) {
      const nk = `${cell.row + d.row},${cell.col + d.col}`;
      if (reservedColors.get(nk) === color) return true;
    }
  }
  return false;
}

function bfsShortestPath(
  board: Board,
  hazards: BoardHazards,
  blocked: ReadonlySet<string>,
  start: GridCoord,
  goal: GridCoord,
  avoidHazards: boolean,
): GridCoord[] | null {
  if (coordsEqual(start, goal)) return [start];
  const startKey = coordKey(start);
  const goalKey = coordKey(goal);
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, GridCoord>();

  // Lightweight 0-1 priority queue via two arrays when avoiding poison/wire.
  const front: GridCoord[] = [start];
  const back: GridCoord[] = [];

  while (front.length > 0 || back.length > 0) {
    const cur = front.length > 0 ? front.shift() : back.shift();
    if (!cur) break;
    const ck = coordKey(cur);
    if (ck === goalKey) {
      const path: GridCoord[] = [cur];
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
      const next = { row: cur.row + d.row, col: cur.col + d.col };
      if (!inBounds(board.dims, next)) continue;
      const nk = coordKey(next);
      if (visited.has(nk)) continue;
      if (nk !== goalKey && blocked.has(nk)) continue;
      if (hasTapeAt(hazards, next)) continue;
      visited.add(nk);
      parent.set(nk, cur);

      if (avoidHazards) {
        const wireRisk = crossesWire(hazards, cur, next).crossed;
        const poisonRisk = hasPoisonAt(hazards, next);
        if (wireRisk || poisonRisk) {
          back.push(next);
          continue;
        }
      }
      front.push(next);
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

    const wireCross = crossesWire(state.hazards, from, next);
    const stepIntoPoison = hasPoisonAt(state.hazards, next);

    // If avoiding hazards and we have hover gauge, try leaping cleanly over wire/tape/poison.
    if (useHover && (wireCross.crossed || stepIntoPoison) && sim.hoverGauge >= 2) {
      const jumpIdx = Math.min(path.length - 1, i + 1);
      const land = path[jumpIdx];
      if (
        land &&
        !coordsEqual(from, land) &&
        !hasTapeAt(state.hazards, land) &&
        !hasPoisonAt(state.hazards, land)
      ) {
        const dist = Math.max(Math.abs(from.row - land.row), Math.abs(from.col - land.col));
        if (dist <= sim.hoverGauge && dist > 0) {
          sim.intents.push({
            type: 'MOVE_CURSOR',
            at: land,
            diagonalLock: false,
            phaseHover: true,
          });
          sim.intents.push({
            type: 'MOVE_CURSOR',
            at: land,
            diagonalLock: false,
            phaseHover: false,
          });
          applyPlannedSwap(sim, from, land, state, config);
          sim.cursor = land;
          sim.hoverGauge -= dist;
          i = jumpIdx + 1;
          continue;
        }
      }
    }

    if (hasTapeAt(state.hazards, next)) return false;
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

function findNearestFreeOrb(
  board: Board,
  hazards: BoardHazards,
  locked: ReadonlySet<string>,
  color: OrbColor,
  dst: GridCoord,
): GridCoord | null {
  let best: GridCoord | null = null;
  let bestDist = Infinity;
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const coord = { row: r, col: c };
      const k = coordKey(coord);
      if (locked.has(k) || hasTapeAt(hazards, coord)) continue;
      const orb = getOrbAt(board, coord);
      if (!orb || orb.color !== color) continue;
      const d = Math.abs(r - dst.row) + Math.abs(c - dst.col);
      if (d < bestDist) {
        bestDist = d;
        best = coord;
      }
    }
  }
  return best;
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
  const existing = getOrbAt(sim.board, dst);
  if (existing?.color === color) {
    sim.locked.add(dstKey);
    return true;
  }
  if (hasTapeAt(state.hazards, dst)) return false;

  // In a dead-end corner, placing (r, c+2) and (r, c+1) first still leaves a 2-step slide.
  // For now, keep a single-pass helper: when the board has a cluster of color >= 3 near the target,
  // also check that locked cells don't block the orb from reaching dst.
  // Prefer the src orb with shortest real BFS distance (not Manhattan distance).
  const src = findNearestFreeOrb(sim.board, state.hazards, sim.locked, color, dst);
  if (!src) return false;

  // Also allow stepping into an already-matched SAME-color goal only if needed,
  // and if the remaining board has no path because of a 1-cell bottleneck behind u,
  // fall back to direct BFS through unlocked cells only.
  const orbPath = bfsShortestPath(sim.board, state.hazards, sim.locked, src, dst, useHover);
  if (!orbPath || orbPath.length < 2) return false;

  if (sim.cursor === null) {
    // Pick a nearby unlocked non-taped starting orb (preferring the first step ahead of src).
    const firstNext = orbPath[1];
    const start: GridCoord | null =
      firstNext && !sim.locked.has(coordKey(firstNext)) && !hasTapeAt(state.hazards, firstNext)
        ? firstNext
        : findNearestFreeOrb(
            sim.board,
            state.hazards,
            new Set([...sim.locked, coordKey(src)]),
            getOrbAt(sim.board, firstNext ?? dst)?.color ?? color,
            dst,
          );
    if (!start) return false;
    sim.intents.push({ type: 'GRAB_OR_RELEASE', at: start });
    sim.cursor = start;
  }

  // Fast path: cursor is holding the target orb itself.
  if (coordsEqual(sim.cursor, src)) {
    const ok = moveCursorAlongPath(sim, orbPath, state, config, useHover, maxSteps);
    if (!ok) return false;
    if (getOrbAt(sim.board, dst)?.color === color) {
      sim.locked.add(dstKey);
      return true;
    }
    return false;
  }

  // Route the target orb step-by-step from src -> dst using adjacent cursor pulls.
  for (let i = 0; i < orbPath.length - 1; i += 1) {
    const u = orbPath[i];
    const v = orbPath[i + 1];
    if (!u || !v) return false;

    const curOrb = getOrbAt(sim.board, u);
    if (!curOrb || curOrb.color !== color) return false;

    // Move cursor to v avoiding locked cells and the target orb at u.
    const blocked = new Set<string>(sim.locked);
    blocked.add(coordKey(u));
    const walkToV = bfsShortestPath(sim.board, state.hazards, blocked, sim.cursor, v, useHover);
    if (!walkToV) return false;
    if (!moveCursorAlongPath(sim, walkToV, state, config, useHover, maxSteps)) return false;

    // Pull target orb from u to v with one orthogonal step v -> u.
    if (stepKind(sim.cursor, u) !== 'orthogonal') return false;
    if (!moveCursorAlongPath(sim, [sim.cursor, u], state, config, false, maxSteps)) return false;
  }

  if (getOrbAt(sim.board, dst)?.color === color) {
    sim.locked.add(dstKey);
    return true;
  }
  return false;
}

/**
 * Standard 15-puzzle 3-step tuck for the last two cells of a horizontal run touching the right wall
 * (e.g., (r, cols-2) and (r, cols-1)) so corner cells never dead-end behind locked neighbors.
 */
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

  // Already solved?
  if (
    getOrbAt(sim.board, leftCell)?.color === color &&
    getOrbAt(sim.board, rightCell)?.color === color
  ) {
    sim.locked.add(coordKey(leftCell));
    sim.locked.add(coordKey(rightCell));
    return true;
  }

  // Stage first color at leftCell, second color at belowLeft.
  if (!placeGoalCell(sim, leftCell, color, state, config, useHover, maxSteps)) return false;
  if (!placeGoalCell(sim, belowLeft, color, state, config, useHover, maxSteps)) return false;
  if (!sim.cursor) return false;

  // Walk cursor to belowRight avoiding locked cells (including leftCell and belowLeft).
  const walk = bfsShortestPath(
    sim.board,
    state.hazards,
    sim.locked,
    sim.cursor,
    belowRight,
    useHover,
  );
  if (!walk) return false;
  if (!moveCursorAlongPath(sim, walk, state, config, useHover, maxSteps)) return false;

  // 3-step tuck: UP (rightCell) -> LEFT (leftCell) -> DOWN (belowLeft).
  const tuckPath = [belowRight, rightCell, leftCell, belowLeft];
  if (!moveCursorAlongPath(sim, tuckPath, state, config, false, maxSteps)) return false;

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

function executeGoalPlan(
  state: GameState,
  config: GameConfig,
  goals: readonly GoalSlot[],
  useHover: boolean,
  maxSteps: number,
  allowImperfectHazardBump: boolean,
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

  for (const goal of goals) {
    if (sim.intents.length >= maxSteps || sim.remainingMs <= 0) break;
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
        if (!cell || !placeGoalCell(sim, cell, goal.color, state, config, useHover, maxSteps)) {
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
            useHover,
            maxSteps,
          )
        ) {
          ok = false;
        }
      }
    } else {
      for (const cell of goal.cells) {
        if (!placeGoalCell(sim, cell, goal.color, state, config, useHover, maxSteps)) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) {
      // Roll back partial placement of this goal so unlocked board stays tidy.
      sim.intents.length = savedIntentsLen;
      sim.board = savedBoard;
      sim.cursor = savedCursor;
      sim.hoverGauge = savedGauge;
      sim.remainingMs = savedRemaining;
      sim.locked.clear();
      for (const k of savedLocked) sim.locked.add(k);
    }
  }

  // FLOOR hazard realism: if adjacent to tape/wire/poison and not yet crossed, touch once when safe.
  if (allowImperfectHazardBump && sim.cursor && sim.remainingMs > config.wireTimePenaltyMs + 500) {
    const cur = sim.cursor;
    for (const d of ORTHO_DIRS) {
      const adj = { row: cur.row + d.row, col: cur.col + d.col };
      if (!inBounds(sim.board.dims, adj)) continue;
      if (hasTapeAt(state.hazards, adj)) {
        sim.intents.push({
          type: 'MOVE_CURSOR',
          at: adj,
          diagonalLock: false,
          phaseHover: false,
        });
        break;
      }
    }
  }

  // If FLOOR is on a board with wires or tape and hasn't crossed any yet, probe one
  // while keeping the combo build intact.
  if (allowImperfectHazardBump && sim.remainingMs > config.wireTimePenaltyMs + 500) {
    const hasWireProbe = sim.intents.some((i, idx) => {
      if (i.type !== 'MOVE_CURSOR' || i.phaseHover) return false;
      const prev = sim.intents[idx - 1];
      if (!prev || (prev.type !== 'GRAB_OR_RELEASE' && prev.type !== 'MOVE_CURSOR')) return false;
      return crossesWire(state.hazards, prev.at, i.at).crossed;
    });
    const hasTapeProbe = sim.intents.some(
      (i) => i.type === 'MOVE_CURSOR' && hasTapeAt(state.hazards, i.at),
    );
    if (!hasWireProbe && sim.cursor) {
      const wirePair = findFirstWirePair(state.board, state.hazards);
      if (wirePair) {
        const [wa, wb] = wirePair;
        const walk = bfsShortestPath(sim.board, state.hazards, sim.locked, sim.cursor, wa, false);
        if (walk && !sim.locked.has(coordKey(wb))) {
          moveCursorAlongPath(sim, walk, state, config, false, maxSteps + 24);
          if (sim.cursor && coordsEqual(sim.cursor, wa) && stepKind(wa, wb) === 'orthogonal') {
            moveCursorAlongPath(sim, [wa, wb], state, config, false, maxSteps + 24);
          }
        }
      }
    }
    if (!hasTapeProbe && sim.cursor) {
      const tapeAdj = findFirstTapeAdjacentSwap(state.board, state.hazards);
      if (tapeAdj) {
        const walk = bfsShortestPath(
          sim.board,
          state.hazards,
          sim.locked,
          sim.cursor,
          tapeAdj.start,
          false,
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

  // If no valid goal could be placed, fall back to a simple adjacent swap so the turn progresses.
  if (sim.intents.length === 0) {
    const fallback = findFallbackSwap(state.board, state.hazards, allowImperfectHazardBump);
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

function findFallbackSwap(
  board: Board,
  hazards: BoardHazards,
  preferWireOrPoison: boolean,
): readonly [GridCoord, GridCoord] | null {
  let firstSafe: readonly [GridCoord, GridCoord] | null = null;
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const a = { row: r, col: c };
      if (hasTapeAt(hazards, a)) continue;
      for (const d of [
        { row: 0, col: 1 },
        { row: 1, col: 0 },
      ]) {
        const b = { row: r + d.row, col: c + d.col };
        if (!inBounds(board.dims, b) || hasTapeAt(hazards, b)) continue;
        if (!firstSafe) firstSafe = [a, b];
        if (preferWireOrPoison && (crossesWire(hazards, a, b).crossed || hasPoisonAt(hazards, b))) {
          return [a, b];
        }
      }
    }
  }
  return firstSafe;
}

function findFirstTapeAdjacentSwap(
  board: Board,
  hazards: BoardHazards,
): { readonly start: GridCoord; readonly tape: GridCoord } | null {
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const start = { row: r, col: c };
      if (hasTapeAt(hazards, start)) continue;
      for (const d of ORTHO_DIRS) {
        const adj = { row: r + d.row, col: c + d.col };
        if (inBounds(board.dims, adj) && hasTapeAt(hazards, adj)) {
          return { start, tape: adj };
        }
      }
    }
  }
  return null;
}

function findFirstWirePair(
  board: Board,
  hazards: BoardHazards,
): readonly [GridCoord, GridCoord] | null {
  for (const w of Object.values(hazards.wireByEdge)) {
    if (
      inBounds(board.dims, w.a) &&
      inBounds(board.dims, w.b) &&
      !hasTapeAt(hazards, w.a) &&
      !hasTapeAt(hazards, w.b)
    ) {
      return [w.a, w.b];
    }
  }
  return null;
}

function findSquare3x3Coords(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly GridCoord[] | null {
  for (let r = 0; r <= board.dims.rows - 3; r += 1) {
    for (let c = 0; c <= board.dims.cols - 3; c += 1) {
      const cells: GridCoord[] = [];
      for (let dr = 0; dr < 3; dr += 1) {
        for (let dc = 0; dc < 3; dc += 1) {
          cells.push({ row: r + dr, col: c + dc });
        }
      }
      if (cellsAreUsable(board, hazards, reserved, cells)) return cells;
    }
  }
  return null;
}

function findFullColCoords(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly GridCoord[] | null {
  for (let c = 0; c < board.dims.cols; c += 1) {
    const cells: GridCoord[] = [];
    for (let r = 0; r < board.dims.rows; r += 1) {
      cells.push({ row: r, col: c });
    }
    if (cellsAreUsable(board, hazards, reserved, cells)) return cells;
  }
  return null;
}

function findFullRowCoords(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly GridCoord[] | null {
  for (let r = 0; r < board.dims.rows; r += 1) {
    const cells: GridCoord[] = [];
    for (let c = 0; c < board.dims.cols; c += 1) {
      cells.push({ row: r, col: c });
    }
    if (cellsAreUsable(board, hazards, reserved, cells)) return cells;
  }
  return null;
}

function findCrossCoords(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly GridCoord[] | null {
  for (let r = 1; r < board.dims.rows - 1; r += 1) {
    for (let c = 1; c < board.dims.cols - 1; c += 1) {
      const cells: GridCoord[] = [
        { row: r, col: c },
        { row: r - 1, col: c },
        { row: r + 1, col: c },
        { row: r, col: c - 1 },
        { row: r, col: c + 1 },
      ];
      if (cellsAreUsable(board, hazards, reserved, cells)) return cells;
    }
  }
  return null;
}

function findLShapeCoords(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly GridCoord[] | null {
  for (let r = 0; r <= board.dims.rows - 3; r += 1) {
    for (let c = 0; c <= board.dims.cols - 3; c += 1) {
      const cells: GridCoord[] = [
        { row: r, col: c },
        { row: r, col: c + 1 },
        { row: r, col: c + 2 },
        { row: r + 1, col: c },
        { row: r + 2, col: c },
      ];
      if (cellsAreUsable(board, hazards, reserved, cells)) return cells;
    }
  }
  return null;
}

function findMatch3Slots(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly (readonly GridCoord[])[] {
  const slots: GridCoord[][] = [];
  const temp = new Set(reserved);
  // Horizontal 3-matches packed top-down left-to-right (right-wall pairs use the 3-step tuck).
  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c <= board.dims.cols - 3; c += 1) {
      const cells = [
        { row: r, col: c },
        { row: r, col: c + 1 },
        { row: r, col: c + 2 },
      ];
      if (cellsAreUsable(board, hazards, temp, cells)) {
        slots.push(cells);
        for (const cell of cells) temp.add(coordKey(cell));
      }
    }
  }
  // Vertical 3-matches in leftover cells.
  for (let c = 0; c < board.dims.cols; c += 1) {
    for (let r = 0; r <= board.dims.rows - 3; r += 1) {
      const cells = [
        { row: r, col: c },
        { row: r + 1, col: c },
        { row: r + 2, col: c },
      ];
      if (cellsAreUsable(board, hazards, temp, cells)) {
        slots.push(cells);
        for (const cell of cells) temp.add(coordKey(cell));
      }
    }
  }
  return slots;
}

function pickBestColorForGoal(
  counts: Record<OrbColor, number>,
  needed: number,
  preferred: readonly OrbColor[],
  reservedColors: ReadonlyMap<string, OrbColor>,
  cells: readonly GridCoord[],
  allowColors?: readonly OrbColor[],
): OrbColor | null {
  const pool = allowColors ?? ORB_COLORS;
  const ordered = [
    ...preferred.filter((c) => pool.includes(c)),
    ...pool.filter((c) => !preferred.includes(c)).sort((a, b) => counts[b] - counts[a]),
  ];
  for (const color of ordered) {
    if (counts[color] < needed) continue;
    if (touchesSameColorReserved(reservedColors, cells, color)) continue;
    return color;
  }
  return null;
}

function buildGoalsForProfile(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
  comboLimit: number,
  preferVoidPierceShape: boolean,
): readonly GoalSlot[] {
  const party = resolveActiveParty(config, state.partyPresetId);
  const leader = resolveActiveLeader(party, state.leaderSlotIndex, config.leaderPolicy);
  const counts = countFreeColors(state.board, state.hazards);
  const absorbedAttrs = new Set<Attribute>(
    state.enemy.gimmicks
      .filter(
        (g): g is Extract<typeof g, { readonly kind: 'ATTRIBUTE_ABSORB' }> =>
          g.kind === 'ATTRIBUTE_ABSORB' && g.remainingTurns > 0,
      )
      .map((g) => g.attr),
  );
  const partyMainAttrs = [...new Set(party.map((u) => u.mainAttr))];
  const nonAbsorbedPartyAttrs = partyMainAttrs.filter((a) => !absorbedAttrs.has(a));
  const preferredAttack = [
    ...nonAbsorbedPartyAttrs,
    ...ATTACK_COLORS.filter((a) => !absorbedAttrs.has(a) && !nonAbsorbedPartyAttrs.includes(a)),
    ...partyMainAttrs.filter((a) => absorbedAttrs.has(a)),
  ];
  const needHeal =
    state.player.hp < Math.round(state.player.maxHp * 0.7) ||
    leader?.leaderSkill?.id === 'leader-heal-cross';
  const preferredColors: OrbColor[] = needHeal
    ? ['heal', ...preferredAttack]
    : [...preferredAttack, 'heal'];

  const goals: GoalSlot[] = [];
  const reserved = new Set<string>();
  const reservedColors = new Map<string, OrbColor>();

  const reserveGoal = (color: OrbColor, cells: readonly GridCoord[]): void => {
    goals.push({ color, cells });
    counts[color] -= cells.length;
    for (const cell of cells) {
      const k = coordKey(cell);
      reserved.add(k);
      reservedColors.set(k, color);
    }
  };

  // Counter shapes for BASELINE (void pierce only) and SKILLED.
  if (preferVoidPierceShape) {
    const voidColor = pickBestColorForGoal(
      counts,
      9,
      preferredAttack,
      reservedColors,
      [],
      ATTACK_COLORS,
    );
    if (voidColor) {
      const sq = findSquare3x3Coords(state.board, state.hazards, reserved);
      if (sq) reserveGoal(voidColor, sq);
    }
  }

  if (profile === 'SKILLED') {
    const resolveGimmick = state.enemy.gimmicks.find((g) => g.kind === 'RESOLVE');
    const resolveArmed =
      resolveGimmick !== undefined &&
      state.enemy.hp >= Math.ceil(state.enemy.maxHp * resolveGimmick.minHpRatio);

    if (resolveArmed && counts.heal >= state.board.dims.rows) {
      const col = findFullColCoords(state.board, state.hazards, reserved);
      if (col && !touchesSameColorReserved(reservedColors, col, 'heal')) {
        reserveGoal('heal', col);
      }
    }

    let hasDark = false;
    let hasLock = false;
    for (const row of state.board.cells) {
      for (const orb of row) {
        if (orb.blindTurns > 0) hasDark = true;
        if (orb.lockHp > 0) hasLock = true;
      }
    }

    if (leader?.leaderSkill?.id === 'leader-heal-cross' && counts.heal >= 5) {
      const cross = findCrossCoords(state.board, state.hazards, reserved);
      if (cross && !touchesSameColorReserved(reservedColors, cross, 'heal')) {
        reserveGoal('heal', cross);
      }
    } else if (hasDark) {
      const cross = findCrossCoords(state.board, state.hazards, reserved);
      if (cross) {
        const c = pickBestColorForGoal(counts, 5, preferredColors, reservedColors, cross);
        if (c) reserveGoal(c, cross);
      }
    }

    if (hasLock && goals.length === 0) {
      const lCells = findLShapeCoords(state.board, state.hazards, reserved);
      if (lCells) {
        const c = pickBestColorForGoal(counts, 5, preferredAttack, reservedColors, lCells);
        if (c) reserveGoal(c, lCells);
      }
    }

    if (goals.length === 0 && leader?.leaderSkill?.id === 'leader-shape') {
      const rowCells = findFullRowCoords(state.board, state.hazards, reserved);
      if (rowCells) {
        const c = pickBestColorForGoal(
          counts,
          state.board.dims.cols,
          preferredAttack,
          reservedColors,
          rowCells,
          ATTACK_COLORS,
        );
        if (c) reserveGoal(c, rowCells);
      }
    }
  }

  // Fill remaining combos with match-3 slots (distinct colors prioritized for multicolor leader).
  const candidateSlots = findMatch3Slots(state.board, state.hazards, reserved);
  const usedColors = new Set<OrbColor>(goals.map((g) => g.color));
  for (const cells of candidateSlots) {
    if (goals.length >= comboLimit) break;
    const distinctPreferred = preferredColors.filter((c) => !usedColors.has(c));
    const orderedPreferred = [...distinctPreferred, ...preferredColors];
    const color = pickBestColorForGoal(counts, 3, orderedPreferred, reservedColors, cells);
    if (!color) continue;
    reserveGoal(color, cells);
    usedColors.add(color);
  }

  return goals;
}

/**
 * Picks an active skill slot for SKILLED profile before board-move planning
 * so converted/painted boards are visible to the subsequent move planner.
 */
export function pickSkilledSkillSlot(state: GameState, config: GameConfig): number | null {
  const party = resolveActiveParty(config, state.partyPresetId);
  const ready = party.filter((u) => {
    const s = state.skills.find((st) => st.slotIndex === u.slotIndex);
    return s !== undefined && s.remainingCooldown === 0;
  });
  if (ready.length === 0) return null;

  const hasActiveAbsorb = state.enemy.gimmicks.some(
    (g) => (g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB') && g.remainingTurns > 0,
  );
  const hasActiveVoid = state.enemy.gimmicks.some(
    (g) => g.kind === 'DAMAGE_VOID' && (g.remainingTurns === null || g.remainingTurns > 0),
  );
  const hasHazardsOrTelegraph =
    state.telegraphedHazards.length > 0 ||
    Object.keys(state.hazards.poisonByCell).length > 0 ||
    Object.keys(state.hazards.tapeByCell).length > 0 ||
    Object.keys(state.hazards.wireByEdge).length > 0;
  const enemyAboutToAttack = state.enemy.delayTurns === 0 && state.enemy.turnCounter <= 1;
  const playerLowHp = state.player.hp <= Math.round(state.player.maxHp * 0.65);

  const byKind = (kind: SkillEffect['kind']) =>
    ready.find((u) => u.skill.effect.kind === kind)?.slotIndex ?? null;

  if (hasActiveAbsorb && !state.activeBuffs.some((b) => b.kind === 'BYPASS_ABSORB')) {
    const slot = byKind('BYPASS_ABSORB');
    if (slot !== null) return slot;
  }
  if (enemyAboutToAttack && state.enemy.delayTurns === 0) {
    const delaySlot = byKind('ENEMY_DELAY');
    if (delaySlot !== null) return delaySlot;
  }
  if ((enemyAboutToAttack || playerLowHp) && byKind('CONVERT_AND_SHIELD') !== null) {
    return byKind('CONVERT_AND_SHIELD');
  }
  if (hasHazardsOrTelegraph && !state.activeBuffs.some((b) => b.kind === 'HAZARD_PAUSE')) {
    const pauseSlot = byKind('HAZARD_PAUSE');
    if (pauseSlot !== null) return pauseSlot;
  }
  // Avoid triggering BRUSH_PAINT blindly during multi-combo routing because painting
  // non-fire orbs mid-drag disrupts planned matches; prefer TIME_SCALE when ready.
  void hasActiveVoid;
  return byKind('TIME_SCALE');
}

/**
 * Picks a 2x2 rotation anchor for SKILLED profile when locked orbs exist and rotation is off cooldown.
 */
export function pickSkilledRotateAnchor(state: GameState, config: GameConfig): GridCoord | null {
  if (state.rotateCooldownMs > 0) return null;
  void config;
  for (let r = 0; r < state.board.dims.rows - 1; r += 1) {
    for (let c = 0; c < state.board.dims.cols - 1; c += 1) {
      const anchor = { row: r, col: c };
      if (hasTapeIn2x2(state.hazards, anchor)) continue;
      const hasLock =
        (getOrbAt(state.board, { row: r, col: c })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r, col: c + 1 })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r + 1, col: c })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r + 1, col: c + 1 })?.lockHp ?? 0) > 0;
      if (hasLock) return anchor;
    }
  }
  return null;
}

/**
 * Lightweight deterministic turn policy operating strictly on the live seeded board.
 * Emits genuine ControlIntent[] to execute through src/domain reduce() without mutating boards.
 */
export function planTurnMoves(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
): readonly ControlIntent[] {
  const hasActiveVoid = state.enemy.gimmicks.some(
    (g) => g.kind === 'DAMAGE_VOID' && (g.remainingTurns === null || g.remainingTurns > 0),
  );

  if (profile === 'FLOOR') {
    const goals = buildGoalsForProfile(state, config, 'FLOOR', 4, false);
    return executeGoalPlan(state, config, goals, false, 240, true).intents;
  }

  if (profile === 'BASELINE') {
    if (hasActiveVoid) {
      // Void-aware BASELINE: try 3x3 if >=9 attack orbs exist, otherwise throttle combos to deal under void threshold.
      const voidGoals = buildGoalsForProfile(state, config, 'BASELINE', 6, true);
      const candidates: { readonly intents: readonly ControlIntent[]; readonly dmg: number }[] = [];
      const voidRun = executeGoalPlan(state, config, voidGoals, true, 360, false);
      const voidPlan = computeResolutionPlan({ ...state, board: voidRun.board }, config, true, 0);
      candidates.push({ intents: voidRun.intents, dmg: voidPlan.totalNetDamage });

      for (const limit of [1, 2, 3, 4, 5, 6]) {
        const g = buildGoalsForProfile(state, config, 'BASELINE', limit, false);
        const run = executeGoalPlan(state, config, g, true, 360, false);
        const plan = computeResolutionPlan({ ...state, board: run.board }, config, true, 0);
        candidates.push({ intents: run.intents, dmg: plan.totalNetDamage });
      }
      candidates.sort((a, b) => b.dmg - a.dmg);
      return candidates[0]?.intents ?? voidRun.intents;
    }

    const goals = buildGoalsForProfile(state, config, 'BASELINE', 6, false);
    return executeGoalPlan(state, config, goals, true, 360, false).intents;
  }

  // SKILLED: counter shapes + up to 8 combos + hover avoidance.
  const goals = buildGoalsForProfile(state, config, 'SKILLED', 8, hasActiveVoid);
  return executeGoalPlan(state, config, goals, true, 480, false).intents;
}
