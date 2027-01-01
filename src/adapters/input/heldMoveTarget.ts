import { coordsEqual, inBounds } from '../../domain/board';
import type { BoardDimensions, GridCoord } from '../../domain/types';
import type { BoardRect } from '../../ports/renderer';

/** Fraction of a cell the pointer must travel on the dominant axis before that axis counts as a step. */
const AXIS_STEP_RATIO = 0.4;

/** Pointer must retreat this fraction of a cell toward the previous cell to undo a swap. */
const REVERSE_HYSTERESIS_RATIO = 0.25;

/** Another axis must lead the current axis by this much before the step direction switches. */
const AXIS_SWITCH_HYSTERESIS_RATIO = 0.15;

export type MoveAxis = 'row' | 'col';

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

function pickDominantOrthogonalAxis(
  absColDelta: number,
  absRowDelta: number,
  stepCol: -1 | 0 | 1,
  stepRow: -1 | 0 | 1,
  lastAxis: MoveAxis | null,
  switchHysteresis: number,
): MoveAxis | null {
  const colActive = stepCol !== 0;
  const rowActive = stepRow !== 0;
  if (colActive && !rowActive) return 'col';
  if (rowActive && !colActive) return 'row';
  if (!colActive && !rowActive) return null;

  if (lastAxis === 'col' && absRowDelta <= absColDelta + switchHysteresis) return 'col';
  if (lastAxis === 'row' && absColDelta <= absRowDelta + switchHysteresis) return 'row';
  return absColDelta >= absRowDelta ? 'col' : 'row';
}

function pickAdjacentByDirection(
  held: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
  diagonalLock: boolean,
  lastAxis: MoveAxis | null,
): { readonly target: GridCoord; readonly axis: MoveAxis | null } {
  const heldCenter = cellCenter(boardRect, held);
  const threshold = boardRect.cellSize * AXIS_STEP_RATIO;
  const dx = px - heldCenter.x;
  const dy = py - heldCenter.y;
  const stepCol = axisStep(dx, threshold);
  const stepRow = axisStep(dy, threshold);
  if (stepCol === 0 && stepRow === 0) return { target: held, axis: lastAxis };
  if (diagonalLock && (stepCol === 0 || stepRow === 0)) return { target: held, axis: null };

  let next: GridCoord;
  let axis: MoveAxis | null = null;
  if (diagonalLock) {
    next = { row: held.row + stepRow, col: held.col + stepCol };
  } else {
    const chosen = pickDominantOrthogonalAxis(
      Math.abs(dx),
      Math.abs(dy),
      stepCol,
      stepRow,
      lastAxis,
      boardRect.cellSize * AXIS_SWITCH_HYSTERESIS_RATIO,
    );
    axis = chosen;
    next =
      chosen === 'col'
        ? { row: held.row, col: held.col + stepCol }
        : { row: held.row + stepRow, col: held.col };
  }
  return { target: inBounds(dims, next) ? next : held, axis };
}

/**
 * While an orb is held, pick the next cell from pointer direction.
 * Without Shift only the dominant orthogonal axis moves. With Shift, orthogonal
 * travel is ignored and a corner-ward move selects the diagonal neighbor.
 * Far flicks still return the nearest cell so the stepper can walk the path.
 */
export function pickHeldMoveTarget(
  held: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
  diagonalLock: boolean,
  lastAxis: MoveAxis | null = null,
): GridCoord | null {
  const nearest = nearestBoardCell(px, py, boardRect, dims);
  if (!nearest) return null;

  const span = Math.max(Math.abs(nearest.row - held.row), Math.abs(nearest.col - held.col));
  if (span > 1) return nearest;
  return pickAdjacentByDirection(held, px, py, boardRect, dims, diagonalLock, lastAxis).target;
}

export type HeldMoveGuard = {
  readonly from: GridCoord;
  readonly fromDistance: number;
  readonly lastAxis: MoveAxis | null;
};

export function createHeldMoveGuard(
  from: GridCoord,
  px: number,
  py: number,
  boardRect: BoardRect,
  lastAxis: MoveAxis | null,
): HeldMoveGuard {
  const center = cellCenter(boardRect, from);
  return {
    from,
    fromDistance: Math.hypot(px - center.x, py - center.y),
    lastAxis,
  };
}

/**
 * Prevent the early step threshold from immediately swapping back to the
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
  const nearest = nearestBoardCell(px, py, boardRect, dims);
  if (nearest === null) {
    return { target: held, guard: null };
  }

  const span = Math.max(Math.abs(nearest.row - held.row), Math.abs(nearest.col - held.col));
  if (span > 1) {
    return { target: nearest, guard: createHeldMoveGuard(held, px, py, boardRect, null) };
  }

  const picked = pickAdjacentByDirection(
    held,
    px,
    py,
    boardRect,
    dims,
    diagonalLock,
    guard?.lastAxis ?? null,
  );
  const raw = picked.target;
  if (coordsEqual(raw, held)) {
    return { target: held, guard };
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
    guard: createHeldMoveGuard(held, px, py, boardRect, diagonalLock ? null : picked.axis),
  };
}

/**
 * Walk intermediate cells for a fast flick.
 * With Shift only diagonal steps are emitted; without Shift the path is orthogonal only.
 */
export function stepTowardPreferringDiagonal(
  from: GridCoord,
  to: GridCoord,
  diagonalLock: boolean,
): readonly GridCoord[] {
  const steps: GridCoord[] = [];
  let row = from.row;
  let col = from.col;
  if (diagonalLock) {
    while (row !== to.row && col !== to.col) {
      row += to.row > row ? 1 : -1;
      col += to.col > col ? 1 : -1;
      steps.push({ row, col });
    }
    return steps;
  }

  while (row !== to.row || col !== to.col) {
    const remainingRow = Math.abs(to.row - row);
    const remainingCol = Math.abs(to.col - col);
    if (remainingCol >= remainingRow && col !== to.col) {
      col += to.col > col ? 1 : -1;
    } else if (row !== to.row) {
      row += to.row > row ? 1 : -1;
    } else if (col !== to.col) {
      col += to.col > col ? 1 : -1;
    }
    steps.push({ row, col });
  }
  return steps;
}
