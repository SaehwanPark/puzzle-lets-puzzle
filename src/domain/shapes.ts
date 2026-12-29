import { coordKey } from './board';
import type {
  BoardDimensions,
  GridCoord,
  MatchCluster,
  MatchedCluster,
  ShapeOverlapMode,
  ShapeTag,
} from './types';

function hasExactLShape(cells: readonly GridCoord[], cellSet: ReadonlySet<string>): boolean {
  if (cells.length !== 5) return false;
  for (const v of cells) {
    const right2 = cellSet.has(`${v.row},${v.col + 1}`) && cellSet.has(`${v.row},${v.col + 2}`);
    const left2 = cellSet.has(`${v.row},${v.col - 1}`) && cellSet.has(`${v.row},${v.col - 2}`);
    const down2 = cellSet.has(`${v.row + 1},${v.col}`) && cellSet.has(`${v.row + 2},${v.col}`);
    const up2 = cellSet.has(`${v.row - 1},${v.col}`) && cellSet.has(`${v.row - 2},${v.col}`);
    if ((right2 || left2) && (down2 || up2)) {
      return true;
    }
  }
  return false;
}

function hasExactCross(cells: readonly GridCoord[], cellSet: ReadonlySet<string>): boolean {
  if (cells.length !== 5) return false;
  for (const v of cells) {
    if (
      cellSet.has(`${v.row - 1},${v.col}`) &&
      cellSet.has(`${v.row + 1},${v.col}`) &&
      cellSet.has(`${v.row},${v.col - 1}`) &&
      cellSet.has(`${v.row},${v.col + 1}`)
    ) {
      return true;
    }
  }
  return false;
}

function containsSquare3x3(
  cells: readonly GridCoord[],
  cellSet: ReadonlySet<string>,
  dims: BoardDimensions,
  strict: boolean,
): boolean {
  if (cells.length < 9) return false;
  if (strict && cells.length !== 9) return false;

  for (let r = 0; r <= dims.rows - 3; r += 1) {
    for (let c = 0; c <= dims.cols - 3; c += 1) {
      let full = true;
      for (let dr = 0; dr < 3 && full; dr += 1) {
        for (let dc = 0; dc < 3; dc += 1) {
          if (!cellSet.has(`${r + dr},${c + dc}`)) {
            full = false;
            break;
          }
        }
      }
      if (full) return true;
    }
  }
  return false;
}

function containsFullRow(
  cells: readonly GridCoord[],
  cellSet: ReadonlySet<string>,
  dims: BoardDimensions,
  strict: boolean,
): boolean {
  if (dims.cols <= 0 || cells.length < dims.cols) return false;
  if (strict && cells.length !== dims.cols) return false;

  for (let r = 0; r < dims.rows; r += 1) {
    let full = true;
    for (let c = 0; c < dims.cols; c += 1) {
      if (!cellSet.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) return true;
  }
  return false;
}

function containsFullCol(
  cells: readonly GridCoord[],
  cellSet: ReadonlySet<string>,
  dims: BoardDimensions,
  strict: boolean,
): boolean {
  if (dims.rows <= 0 || cells.length < dims.rows) return false;
  if (strict && cells.length !== dims.rows) return false;

  for (let c = 0; c < dims.cols; c += 1) {
    let full = true;
    for (let r = 0; r < dims.rows; r += 1) {
      if (!cellSet.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) return true;
  }
  return false;
}

/**
 * Classifies a connected MatchCluster into ShapeTags [PROVISIONAL / Gemini 제안].
 * - Exact topology (disjoint by size/degree): two_way (4, attack), l_shape (5), cross (5).
 * - Containment / Strict (configured by overlapMode): square_3x3, row, vertical_heal.
 */
export function detectShapes(
  cluster: MatchCluster,
  dims: BoardDimensions,
  overlapMode: ShapeOverlapMode,
): readonly ShapeTag[] {
  const { color, cells } = cluster;
  const cellSet = new Set(cells.map(coordKey));
  const strict = overlapMode === 'strict';
  const tags: ShapeTag[] = [];
  const isAttack = color !== 'heal';

  if (isAttack && containsSquare3x3(cells, cellSet, dims, strict)) {
    tags.push('square_3x3');
  }
  if (!isAttack && containsFullCol(cells, cellSet, dims, strict)) {
    tags.push('vertical_heal');
  }
  if (hasExactCross(cells, cellSet)) {
    tags.push('cross');
  }
  if (hasExactLShape(cells, cellSet)) {
    tags.push('l_shape');
  }
  if (isAttack && containsFullRow(cells, cellSet, dims, strict)) {
    tags.push('row');
  }
  if (isAttack && cells.length === 4) {
    tags.push('two_way');
  }

  return tags;
}

export function tagMatchClusters(
  clusters: readonly MatchCluster[],
  dims: BoardDimensions,
  overlapMode: ShapeOverlapMode,
): readonly MatchedCluster[] {
  return clusters.map((cluster) => ({
    ...cluster,
    shapes: detectShapes(cluster, dims, overlapMode),
  }));
}
