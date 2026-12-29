import { nextInt } from './rng';
import {
  ORB_COLORS,
  createOrbId,
  type Board,
  type BoardDimensions,
  type GridCoord,
  type MatchCluster,
  type Orb,
  type OrbColor,
  type OrbId,
} from './types';

export type StepKind = 'same' | 'orthogonal' | 'diagonal' | 'far';

export interface BoardGenResult {
  readonly board: Board;
  readonly rngState: number;
  readonly nextOrbSeq: number;
}

export interface RotateResult {
  readonly board: Board;
  readonly anchor: GridCoord;
  readonly rotated: boolean;
}

export function inBounds(dims: BoardDimensions, coord: GridCoord): boolean {
  return coord.row >= 0 && coord.row < dims.rows && coord.col >= 0 && coord.col < dims.cols;
}

export function coordsEqual(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function coordKey(coord: GridCoord): string {
  return `${coord.row},${coord.col}`;
}

export function stepKind(from: GridCoord, to: GridCoord): StepKind {
  const dr = Math.abs(from.row - to.row);
  const dc = Math.abs(from.col - to.col);
  if (dr === 0 && dc === 0) return 'same';
  if (dr + dc === 1) return 'orthogonal';
  if (dr === 1 && dc === 1) return 'diagonal';
  return 'far';
}

export function chebyshevDistance(a: GridCoord, b: GridCoord): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col));
}

export function getOrbAt(board: Board, coord: GridCoord): Orb | null {
  const row = board.cells[coord.row];
  if (!row) return null;
  return row[coord.col] ?? null;
}

export function collectAllOrbIds(board: Board): readonly OrbId[] {
  const ids: OrbId[] = [];
  for (const row of board.cells) {
    for (const orb of row) {
      ids.push(orb.id);
    }
  }
  return ids;
}

function makeOrb(seq: number, color: OrbColor): Orb {
  return {
    id: createOrbId(`orb-${seq}`),
    color,
    enhanced: false,
  };
}

function wouldCreateMatchAt(
  grid: readonly (readonly (Orb | null)[])[],
  row: number,
  col: number,
  color: OrbColor,
): boolean {
  const left1 = grid[row]?.[col - 1]?.color;
  const left2 = grid[row]?.[col - 2]?.color;
  if (left1 === color && left2 === color) return true;

  const right1 = grid[row]?.[col + 1]?.color;
  const right2 = grid[row]?.[col + 2]?.color;
  if (right1 === color && right2 === color) return true;
  if (left1 === color && right1 === color) return true;

  const up1 = grid[row - 1]?.[col]?.color;
  const up2 = grid[row - 2]?.[col]?.color;
  if (up1 === color && up2 === color) return true;

  const down1 = grid[row + 1]?.[col]?.color;
  const down2 = grid[row + 2]?.[col]?.color;
  if (down1 === color && down2 === color) return true;
  if (up1 === color && down1 === color) return true;

  return false;
}

function pickSafeColor(
  grid: readonly (readonly (Orb | null)[])[],
  row: number,
  col: number,
  rngState: number,
): { readonly color: OrbColor; readonly rngState: number } {
  const candidates = ORB_COLORS.filter((c) => !wouldCreateMatchAt(grid, row, col, c));
  const pool = candidates.length > 0 ? candidates : ORB_COLORS;
  const pick = nextInt(rngState, pool.length);
  const chosen = pool[pick.value] ?? ORB_COLORS[0] ?? 'fire';
  return { color: chosen, rngState: pick.nextState };
}

/**
 * Creates a deterministic board with zero pre-existing 3-matches.
 */
export function createInitialBoard(
  dims: BoardDimensions,
  initialRngState: number,
  initialSeq = 1,
): BoardGenResult {
  let rngState = initialRngState;
  let nextOrbSeq = initialSeq;
  const grid: (Orb | null)[][] = Array.from({ length: dims.rows }, () =>
    Array.from({ length: dims.cols }, () => null),
  );

  for (let r = 0; r < dims.rows; r += 1) {
    const row = grid[r];
    if (!row) continue;
    for (let c = 0; c < dims.cols; c += 1) {
      const choice = pickSafeColor(grid, r, c, rngState);
      rngState = choice.rngState;
      row[c] = makeOrb(nextOrbSeq, choice.color);
      nextOrbSeq += 1;
    }
  }

  const cells: Orb[][] = grid.map((row) =>
    row.map((cell) => cell ?? makeOrb(nextOrbSeq++, 'fire')),
  );
  return {
    board: { dims, cells },
    rngState,
    nextOrbSeq,
  };
}

export function swapCells(board: Board, a: GridCoord, b: GridCoord): Board {
  if (coordsEqual(a, b)) return board;
  if (!inBounds(board.dims, a) || !inBounds(board.dims, b)) return board;

  const orbA = getOrbAt(board, a);
  const orbB = getOrbAt(board, b);
  if (!orbA || !orbB) return board;

  const cells = board.cells.map((row, r) =>
    row.map((orb, c) => {
      if (r === a.row && c === a.col) return orbB;
      if (r === b.row && c === b.col) return orbA;
      return orb;
    }),
  );

  return { dims: board.dims, cells };
}

export function clamp2x2Anchor(dims: BoardDimensions, anchor: GridCoord): GridCoord {
  return {
    row: Math.min(Math.max(0, anchor.row), Math.max(0, dims.rows - 2)),
    col: Math.min(Math.max(0, anchor.col), Math.max(0, dims.cols - 2)),
  };
}

/**
 * Rotates a 2x2 subgrid clockwise:
 * (r,c) -> (r,c+1) -> (r+1,c+1) -> (r+1,c) -> (r,c)
 */
export function rotate2x2Clockwise(board: Board, rawAnchor: GridCoord): RotateResult {
  if (board.dims.rows < 2 || board.dims.cols < 2) {
    return { board, anchor: rawAnchor, rotated: false };
  }

  const anchor = clamp2x2Anchor(board.dims, rawAnchor);
  const { row: r, col: c } = anchor;

  const tl = getOrbAt(board, { row: r, col: c });
  const tr = getOrbAt(board, { row: r, col: c + 1 });
  const br = getOrbAt(board, { row: r + 1, col: c + 1 });
  const bl = getOrbAt(board, { row: r + 1, col: c });
  if (!tl || !tr || !br || !bl) {
    return { board, anchor, rotated: false };
  }

  const cells = board.cells.map((row, ri) =>
    row.map((orb, ci) => {
      if (ri === r && ci === c) return bl;
      if (ri === r && ci === c + 1) return tl;
      if (ri === r + 1 && ci === c + 1) return tr;
      if (ri === r + 1 && ci === c) return br;
      return orb;
    }),
  );

  return {
    board: { dims: board.dims, cells },
    anchor,
    rotated: true,
  };
}

export function rotateCoordIn2x2(coord: GridCoord, anchor: GridCoord): GridCoord {
  const { row: r, col: c } = anchor;
  if (coord.row === r && coord.col === c) return { row: r, col: c + 1 };
  if (coord.row === r && coord.col === c + 1) return { row: r + 1, col: c + 1 };
  if (coord.row === r + 1 && coord.col === c + 1) return { row: r + 1, col: c };
  if (coord.row === r + 1 && coord.col === c) return { row: r, col: c };
  return coord;
}

export function replaceCellColor(board: Board, coord: GridCoord, color: OrbColor): Board {
  if (!inBounds(board.dims, coord)) return board;
  const cells = board.cells.map((row, r) =>
    row.map((orb, c) => (r === coord.row && c === coord.col ? { ...orb, color } : orb)),
  );
  return { dims: board.dims, cells };
}

function collectMatchedCellMap(
  board: Board,
): Map<string, { readonly coord: GridCoord; readonly color: OrbColor }> {
  const matched = new Map<string, { readonly coord: GridCoord; readonly color: OrbColor }>();
  const { rows, cols } = board.dims;

  const markRun = (run: readonly GridCoord[], color: OrbColor): void => {
    if (run.length < 3) return;
    for (const coord of run) {
      matched.set(coordKey(coord), { coord, color });
    }
  };

  for (let r = 0; r < rows; r += 1) {
    let run: GridCoord[] = [];
    let runColor: OrbColor | null = null;
    for (let c = 0; c < cols; c += 1) {
      const orb = getOrbAt(board, { row: r, col: c });
      if (orb && orb.color === runColor) {
        run.push({ row: r, col: c });
      } else {
        if (runColor) markRun(run, runColor);
        run = orb ? [{ row: r, col: c }] : [];
        runColor = orb?.color ?? null;
      }
    }
    if (runColor) markRun(run, runColor);
  }

  for (let c = 0; c < cols; c += 1) {
    let run: GridCoord[] = [];
    let runColor: OrbColor | null = null;
    for (let r = 0; r < rows; r += 1) {
      const orb = getOrbAt(board, { row: r, col: c });
      if (orb && orb.color === runColor) {
        run.push({ row: r, col: c });
      } else {
        if (runColor) markRun(run, runColor);
        run = orb ? [{ row: r, col: c }] : [];
        runColor = orb?.color ?? null;
      }
    }
    if (runColor) markRun(run, runColor);
  }

  return matched;
}

const ORTHOGONAL_DIRS: readonly GridCoord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

/**
 * Finds all 3+ horizontal/vertical matches and merges orthogonally connected
 * same-color matched cells into single MatchClusters (handles L/T/Cross/etc.).
 */
export function findMatches(board: Board): readonly MatchCluster[] {
  const matched = collectMatchedCellMap(board);
  const visited = new Set<string>();
  const clusters: MatchCluster[] = [];

  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const startKey = `${r},${c}`;
      if (visited.has(startKey)) continue;
      const entry = matched.get(startKey);
      if (!entry) continue;

      const queue: GridCoord[] = [entry.coord];
      const cells: GridCoord[] = [];
      visited.add(startKey);

      while (queue.length > 0) {
        const current = queue.shift();
        if (!current) continue;
        cells.push(current);

        for (const d of ORTHOGONAL_DIRS) {
          const nextCoord = { row: current.row + d.row, col: current.col + d.col };
          const nk = coordKey(nextCoord);
          if (visited.has(nk)) continue;
          const neighbor = matched.get(nk);
          if (!neighbor || neighbor.color !== entry.color) continue;
          visited.add(nk);
          queue.push(nextCoord);
        }
      }

      clusters.push({ color: entry.color, cells });
    }
  }

  return clusters;
}

/**
 * Removes matched cells, applies column gravity, and refills empty top slots
 * deterministically. When preventMatches is true (skyfall off), newly generated
 * cells avoid creating immediate free 3-matches.
 */
export function refillClearedCells(
  board: Board,
  clusters: readonly MatchCluster[],
  initialRngState: number,
  initialSeq: number,
  preventMatches: boolean,
): BoardGenResult {
  if (clusters.length === 0) {
    return { board, rngState: initialRngState, nextOrbSeq: initialSeq };
  }

  const cleared = new Set<string>();
  for (const cluster of clusters) {
    for (const cell of cluster.cells) {
      cleared.add(coordKey(cell));
    }
  }

  const { rows, cols } = board.dims;
  const grid: (Orb | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null),
  );

  for (let c = 0; c < cols; c += 1) {
    let writeRow = rows - 1;
    for (let r = rows - 1; r >= 0; r -= 1) {
      if (cleared.has(`${r},${c}`)) continue;
      const orb = getOrbAt(board, { row: r, col: c });
      if (!orb) continue;
      const targetRow = grid[writeRow];
      if (targetRow) {
        targetRow[c] = orb;
      }
      writeRow -= 1;
    }
  }

  let rngState = initialRngState;
  let nextOrbSeq = initialSeq;

  for (let r = rows - 1; r >= 0; r -= 1) {
    const row = grid[r];
    if (!row) continue;
    for (let c = 0; c < cols; c += 1) {
      if (row[c] !== null) continue;
      let color: OrbColor;
      if (preventMatches) {
        const choice = pickSafeColor(grid, r, c, rngState);
        rngState = choice.rngState;
        color = choice.color;
      } else {
        const pick = nextInt(rngState, ORB_COLORS.length);
        rngState = pick.nextState;
        color = ORB_COLORS[pick.value] ?? 'fire';
      }
      row[c] = makeOrb(nextOrbSeq, color);
      nextOrbSeq += 1;
    }
  }

  const cells: Orb[][] = grid.map((row) =>
    row.map((cell) => cell ?? makeOrb(nextOrbSeq++, 'fire')),
  );

  return {
    board: { dims: board.dims, cells },
    rngState,
    nextOrbSeq,
  };
}
