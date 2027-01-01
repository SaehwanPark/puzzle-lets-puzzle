import { makeOrb } from '../../domain/board';
import { evaluateLeaderTurn } from '../../domain/leader';
import { findMatches } from '../../domain/matching';
import { tagMatchClusters } from '../../domain/shapes';
import {
  ATTRIBUTES,
  ORB_COLORS,
  type Board,
  type BoardDimensions,
  type GameConfig,
  type GridCoord,
  type OrbColor,
  type PartyUnit,
} from '../../domain/types';
import { exampleBoard } from './deck-examples';

type Group = { readonly color: OrbColor; readonly cells: readonly GridCoord[] };

function horizontal(row: number, col: number, count: number): GridCoord[] {
  return Array.from({ length: count }, (_, i) => ({ row, col: col + i }));
}

/** Fill only outside the example matches. Avoid touching a matched group of the same color. */
function groupBoard(dims: BoardDimensions, groups: readonly Group[]): Board {
  const colors = Array.from({ length: dims.rows }, () =>
    Array<OrbColor | undefined>(dims.cols).fill(undefined),
  );
  for (const group of groups) {
    for (const { row, col } of group.cells) {
      const line = colors[row];
      if (line) line[col] = group.color;
    }
  }
  const cells = colors.map((line, row) =>
    line.map((assigned, col) => {
      const neighbors = [
        colors[row - 1]?.[col],
        colors[row + 1]?.[col],
        line[col - 1],
        line[col + 1],
      ];
      const color = assigned ?? ORB_COLORS.find((c) => !neighbors.includes(c)) ?? 'heal';
      line[col] = color;
      return makeOrb(row * dims.cols + col, color);
    }),
  );
  return { dims, cells };
}

/** Public, fixed layouts: no hidden run board, RNG, search score, or skill usage. */
function candidates(dims: BoardDimensions, leader: PartyUnit): Board[] {
  const main = leader.mainAttr;
  const palette = [main, ...ATTRIBUTES.filter((c) => c !== main), 'heal'] satisfies OrbColor[];
  const boards = [
    ...(['single', 'double', 'four', 'line5', 'row', 'square', 'heal', 'cross'] as const).map(
      (shape) => exampleBoard(dims, main, shape),
    ),
    groupBoard(dims, [
      { color: main, cells: horizontal(0, 0, 4) },
      { color: main, cells: horizontal(2, 0, 4) },
    ]),
    groupBoard(dims, [
      { color: main, cells: horizontal(0, 0, 3) },
      { color: 'heal', cells: horizontal(2, 0, 4) },
    ]),
  ];
  for (let n = 1; n <= Math.min(8, dims.rows * 2); n++) {
    const groups = Array.from({ length: n }, (_, i): Group => ({
      color: palette[i % palette.length] ?? main,
      cells: horizontal(Math.floor(i / 2), (i % 2) * 3, 3),
    }));
    boards.push(groupBoard(dims, groups));
  }
  // Explicitly offer a heal + attack layout with the smallest available heal threshold.
  boards.push(
    groupBoard(dims, [
      { color: main, cells: horizontal(0, 0, 3) },
      { color: 'heal', cells: horizontal(2, 0, 5) },
    ]),
  );
  return boards;
}

/** Choose a real attack-producing layout, not a theoretical multiplier or an optimal-board claim. */
export function leaderExamples(config: GameConfig, leader: PartyUnit | null, hpRatio: number) {
  const source = leader ?? config.party[0];
  if (!source) return { minimum: null, full: null };
  const prepared = candidates(config.board, source)
    .map((board) => {
      const clusters = tagMatchClusters(findMatches(board), board.dims, config.shapeOverlapMode);
      return {
        board,
        clusters,
        orbs: clusters.reduce((total, group) => total + group.cells.length, 0),
        evaluation: evaluateLeaderTurn(leader, clusters, false, config, hpRatio),
      };
    })
    .filter(({ clusters }) =>
      clusters.some((group) =>
        config.party.some((unit) => unit.mainAttr === group.color || unit.subAttr === group.color),
      ),
    )
    .sort((a, b) => a.orbs - b.orbs || a.clusters.length - b.clusters.length);
  const minimum = prepared.find((c) => c.evaluation.triggeredTier !== 'none') ?? null;
  const full = prepared.find((c) => c.evaluation.triggeredTier === 'full') ?? null;
  return { minimum, full };
}
