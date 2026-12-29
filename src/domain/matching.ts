import { coordKey, getOrbAt, makeOrb, pickSafeColor, type BoardGenResult } from './board';
import { nextInt } from './rng';
import {
  ORB_COLORS,
  type Board,
  type GridCoord,
  type MatchCluster,
  type Orb,
  type OrbColor,
} from './types';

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
 * Deterministically breaks any surviving-orb matches caused by gravity when
 * skyfall is disabled. Prefers recoloring a cell that actually dropped so
 * stationary orbs stay intact whenever possible.
 * With 6 orb colors and at most 4 blocked neighbors per cell, pickSafeColor
 * always guarantees the replaced cell leaves all matches, so termination is
 * strictly bounded by cell count.
 */
function breakGravityMatches(
  cells: Orb[][],
  board: Board,
  droppedKeys: ReadonlySet<string>,
  initialRngState: number,
): number {
  let rngState = initialRngState;
  const maxSteps = board.dims.rows * board.dims.cols;

  for (let step = 0; step < maxSteps; step += 1) {
    const clusters = findMatches({ dims: board.dims, cells });
    const first = clusters[0];
    if (!first) break;

    const target = first.cells.find((coord) => droppedKeys.has(coordKey(coord))) ?? first.cells[0];
    if (!target) break;

    const targetRow = cells[target.row];
    const currentOrb = targetRow?.[target.col];
    if (!targetRow || !currentOrb) break;

    const choice = pickSafeColor(cells, target.row, target.col, rngState);
    rngState = choice.rngState;
    targetRow[target.col] = { ...currentOrb, color: choice.color };
  }

  return rngState;
}

/**
 * Removes matched cells, applies column gravity, and refills empty top slots
 * deterministically. When preventMatches is true (skyfall off), both newly
 * generated cells and gravity-settled surviving orbs are guaranteed to contain
 * zero immediate 3-matches.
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
  const droppedKeys = new Set<string>();

  for (let c = 0; c < cols; c += 1) {
    let writeRow = rows - 1;
    for (let r = rows - 1; r >= 0; r -= 1) {
      if (cleared.has(`${r},${c}`)) continue;
      const orb = getOrbAt(board, { row: r, col: c });
      if (!orb) continue;
      const targetRow = grid[writeRow];
      if (targetRow) {
        targetRow[c] = orb;
        if (writeRow !== r) {
          droppedKeys.add(`${writeRow},${c}`);
        }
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

  if (preventMatches) {
    rngState = breakGravityMatches(cells, board, droppedKeys, rngState);
  }

  return {
    board: { dims: board.dims, cells },
    rngState,
    nextOrbSeq,
  };
}
