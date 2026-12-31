import { coordsEqual, inBounds } from '../../domain/board';
import type { BoardDimensions, GridCoord } from '../../domain/types';
import type { BoardRect } from '../../ports/renderer';

/** Fraction of a cell the pointer must travel on an axis before that axis counts as a step. */
const AXIS_STEP_RATIO = 0.3;

/** Pointer must retreat this fraction of a cell toward the previous cell to undo a swap. */
const REVERSE_HYSTERESIS_RATIO = 0.15;

function cellCenter(
  boardRect: BoardRect,
  coord: GridCoord,
): { readonly x: number; readonly y: number } {
  return {
    x: boardRect.x + (coord.col + 0.5) * boardRect.cellSize,
    y: boardRect.y + (coord.row + 0.5) * boardRect.cellSize,
  };
}

function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function axisStep(delta: number, threshold: number): -1 | 0 | 1 {
  if (delta >= threshold) return 1;
  if (delta <= -threshold) return -1;
  return 0;
}

export function nearestBoardCell(
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
): GridCoord | null {
  const { x, y, width, height } = boardRect;
  if (px < x || px >= x + width || py < y || py >= y + height) {
    return null;
  }

  let best: GridCoord | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let row = 0; row < dims.rows; row += 1) {
    for (let col = 0; col < dims.cols; col += 1) {
      const coord = { row, col };
      const center = cellCenter(boardRect, coord);
      const d = dist2(px, py, center.x, center.y);
      if (d < bestDist) {
        bestDist = d;
        best = coord;
      }
    }
  }
  return best;
}

function pickAdjacentByDirection(
  held: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
  diagonalLock: boolean,
): GridCoord {
  const heldCenter = cellCenter(boardRect, held);
  const threshold = boardRect.cellSize * AXIS_STEP_RATIO;
  const stepCol = axisStep(px - heldCenter.x, threshold);
  const stepRow = axisStep(py - heldCenter.y, threshold);
  if (stepCol === 0 && stepRow === 0) return held;
  if (diagonalLock && (stepCol === 0 || stepRow === 0)) return held;

  const next = { row: held.row + stepRow, col: held.col + stepCol };
  return inBounds(dims, next) ? next : held;
}

/**
 * While an orb is held, pick the next cell from pointer direction.
 * A modest move toward a cell corner is enough to choose the diagonal neighbor,
 * without requiring the pointer to enter that neighbor's rectangle first.
 * Far flicks still return the nearest cell so the stepper can walk the path.
 */
export function pickHeldMoveTarget(
  held: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
  diagonalLock: boolean,
): GridCoord | null {
  const nearest = nearestBoardCell(px, py, boardRect, dims);
  if (!nearest) return null;

  const span = Math.max(Math.abs(nearest.row - held.row), Math.abs(nearest.col - held.col));
  if (span > 1) return nearest;
  return pickAdjacentByDirection(held, px, py, boardRect, dims, diagonalLock);
}

export type HeldMoveGuard = {
  readonly from: GridCoord;
  readonly fromDistance: number;
};

function createGuard(from: GridCoord, px: number, py: number, boardRect: BoardRect): HeldMoveGuard {
  const center = cellCenter(boardRect, from);
  return {
    from,
    fromDistance: Math.hypot(px - center.x, py - center.y),
  };
}

/**
 * Prevent the early 0.3-cell step threshold from immediately swapping back to the
 * cell just left. Without this guard a pointer near a cell center triggers A->B,
 * then the same pointer position is already past B's reverse threshold and triggers
 * B->A, producing a rapid flip-flop and a continuous move sound while dragging.
 */
export function resolveHeldMoveTarget(
  held: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
  diagonalLock: boolean,
  guard: HeldMoveGuard | null,
): { readonly target: GridCoord; readonly guard: HeldMoveGuard | null } {
  const raw = pickHeldMoveTarget(held, px, py, boardRect, dims, diagonalLock);
  if (raw === null || coordsEqual(raw, held)) {
    return { target: held, guard: null };
  }

  if (guard !== null && coordsEqual(raw, guard.from)) {
    const fromCenter = cellCenter(boardRect, raw);
    const distance = Math.hypot(px - fromCenter.x, py - fromCenter.y);
    const hysteresis = boardRect.cellSize * REVERSE_HYSTERESIS_RATIO;
    if (distance > guard.fromDistance - hysteresis) {
      return { target: held, guard };
    }
  }

  return {
    target: raw,
    guard: createGuard(held, px, py, boardRect),
  };
}

export function stepTowardPreferringDiagonal(
  from: GridCoord,
  to: GridCoord,
  diagonalLock: boolean,
): readonly GridCoord[] {
  const steps: GridCoord[] = [];
  let row = from.row;
  let col = from.col;
  while (row !== to.row || col !== to.col) {
    const dRow = to.row === row ? 0 : to.row > row ? 1 : -1;
    const dCol = to.col === col ? 0 : to.col > col ? 1 : -1;
    if (diagonalLock && (dRow === 0 || dCol === 0)) {
      break;
    }
    row += dRow;
    col += dCol;
    steps.push({ row, col });
  }
  return steps;
}
