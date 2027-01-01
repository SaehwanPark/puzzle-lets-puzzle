import {
  coordKey,
  getOrbAt,
  makeOrb,
  pickSafeColor,
  wouldCreateMatchAt,
  type BoardGenResult,
} from './board';
import { nextInt } from './rng';
import {
  ORB_COLORS,
  type Board,
  type GridCoord,
  type MatchCluster,
  type Orb,
  type OrbColor,
} from './types';

type Visibility = 'all' | 'visible' | ((orb: Orb, at: GridCoord) => boolean);

function collectMatchedCellMap(
  board: Board,
  visibility: Visibility,
): Map<string, { readonly coord: GridCoord; readonly color: OrbColor }> {
  const matched = new Map<string, { readonly coord: GridCoord; readonly color: OrbColor }>();
  const { rows, cols } = board.dims;
  function cell(row: number, col: number) {
    const at = { row, col };
    const orb = getOrbAt(board, at);
    if (!orb || visibility === 'all') return orb;
    if (orb.blindTurns) return null;
    return visibility === 'visible' || visibility(orb, at) ? orb : null;
  }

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
      const orb = cell(r, c);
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
      const orb = cell(r, c);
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
export function findMatches(board: Board, visibility: Visibility = 'all'): readonly MatchCluster[] {
  const matched = collectMatchedCellMap(board, visibility);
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

export type GravityMatchPolicy = 'allow' | 'clear-without-score' | 'keep';

export interface SkyfallChainResult {
  readonly waves: readonly (readonly MatchCluster[])[];
  readonly boardsAfterWave: readonly Board[];
  readonly board: Board;
  readonly rngState: number;
  readonly nextOrbSeq: number;
}

/**
 * Resolves the full skyfall cascade chain deterministically before the turn is revealed:
 * wave 1 is the player's direct match, then each gravity/refill may form wave 2, 3, ...
 * until the board settles or the safety cap is reached.
 */
export function resolveSkyfallChain(
  board: Board,
  initialClusters: readonly MatchCluster[],
  initialRngState: number,
  initialSeq: number,
  minHealOrbs = 0,
): SkyfallChainResult {
  if (initialClusters.length === 0) {
    return {
      waves: [],
      boardsAfterWave: [],
      board,
      rngState: initialRngState,
      nextOrbSeq: initialSeq,
    };
  }

  const maxWaves = Math.max(1, board.dims.rows * board.dims.cols);
  const waves: (readonly MatchCluster[])[] = [];
  const boardsAfterWave: Board[] = [];
  let currentBoard = board;
  let rngState = initialRngState;
  let nextOrbSeq = initialSeq;
  let clusters: readonly MatchCluster[] = initialClusters;

  for (let wave = 0; wave < maxWaves; wave += 1) {
    if (clusters.length === 0) break;
    waves.push(clusters);
    const refilled = refillClearedCells(
      currentBoard,
      clusters,
      rngState,
      nextOrbSeq,
      'allow',
      minHealOrbs,
    );
    currentBoard = refilled.board;
    boardsAfterWave.push(currentBoard);
    rngState = refilled.rngState;
    nextOrbSeq = refilled.nextOrbSeq;
    clusters = findMatches(currentBoard);
  }

  return { waves, boardsAfterWave, board: currentBoard, rngState, nextOrbSeq };
}

function collectClearedKeys(clusters: readonly MatchCluster[]): ReadonlySet<string> {
  const cleared = new Set<string>();
  for (const cluster of clusters) {
    for (const cell of cluster.cells) {
      cleared.add(coordKey(cell));
    }
  }
  return cleared;
}

function applyGravityAndRefill(
  board: Board,
  cleared: ReadonlySet<string>,
  initialRngState: number,
  initialSeq: number,
  preventNewSpawnMatches: boolean,
  minHealOrbs: number,
): BoardGenResult {
  const { rows, cols } = board.dims;
  const grid: (Orb | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null),
  );
  let healCount = 0;

  for (let c = 0; c < cols; c += 1) {
    let writeRow = rows - 1;
    for (let r = rows - 1; r >= 0; r -= 1) {
      if (cleared.has(`${r},${c}`)) continue;
      const orb = getOrbAt(board, { row: r, col: c });
      if (!orb) continue;
      const targetRow = grid[writeRow];
      if (targetRow) {
        targetRow[c] = orb;
        if (orb.color === 'heal') healCount += 1;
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
      // A guaranteed heart must not complete its own match. On an unsafe slot,
      // use the normal draw and try any remaining shortfall at the next vacancy.
      if (healCount < minHealOrbs && !wouldCreateMatchAt(grid, r, c, 'heal')) {
        color = 'heal';
      } else if (preventNewSpawnMatches) {
        const choice = pickSafeColor(grid, r, c, rngState);
        rngState = choice.rngState;
        color = choice.color;
      } else {
        const pick = nextInt(rngState, ORB_COLORS.length);
        rngState = pick.nextState;
        color = ORB_COLORS[pick.value] ?? 'fire';
      }
      if (color === 'heal') healCount += 1;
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

/**
 * Removes matched cells, applies column gravity, and refills empty top slots
 * deterministically without ever recoloring surviving orbs.
 * - 'allow': skyfall on (ordinary random draws may form matches, including hearts).
 * - 'keep': skyfall off (safe colors for newly spawned orbs only; gravity
 *   matches among surviving orbs stay on the board untouched).
 * - 'clear-without-score': skyfall off (safe colors for newly spawned orbs;
 *   leftover matches formed after gravity are removed and refilled without
 *   scoring or combo credit so they do not leak into the next turn).
 */
export function refillClearedCells(
  board: Board,
  clusters: readonly MatchCluster[],
  initialRngState: number,
  initialSeq: number,
  policy: GravityMatchPolicy,
  minHealOrbs = 0,
): BoardGenResult {
  if (clusters.length === 0) {
    return { board, rngState: initialRngState, nextOrbSeq: initialSeq };
  }

  const preventNewSpawnMatches = policy !== 'allow';
  let result = applyGravityAndRefill(
    board,
    collectClearedKeys(clusters),
    initialRngState,
    initialSeq,
    preventNewSpawnMatches,
    minHealOrbs,
  );

  if (policy === 'clear-without-score') {
    const maxPasses = board.dims.rows * board.dims.cols;
    for (let pass = 0; pass < maxPasses; pass += 1) {
      const leftover = findMatches(result.board);
      if (leftover.length === 0) break;
      result = applyGravityAndRefill(
        result.board,
        collectClearedKeys(leftover),
        result.rngState,
        result.nextOrbSeq,
        true,
        minHealOrbs,
      );
    }
  }

  return result;
}
