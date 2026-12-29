import { coordKey, getOrbAt, inBounds } from '../domain/board';
import { crossesWire, hasPoisonAt, hasTapeAt } from '../domain/hazards';
import {
  ORB_COLORS,
  type Attribute,
  type Board,
  type BoardHazards,
  type GridCoord,
  type OrbColor,
} from '../domain/types';

export const ORTHO_DIRS: readonly GridCoord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

export const ATTACK_COLORS: readonly Attribute[] = ['fire', 'water', 'wood', 'light', 'dark'];

export function countFreeColors(board: Board, hazards: BoardHazards): Record<OrbColor, number> {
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

export function cellsAreUsable(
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

export function touchesSameColorReserved(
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

export function scanBoardFlags(board: Board): {
  readonly hasDark: boolean;
  readonly hasLock: boolean;
} {
  let hasDark = false;
  let hasLock = false;
  for (const row of board.cells) {
    for (const orb of row) {
      if (orb.blindTurns > 0) hasDark = true;
      if (orb.lockHp > 0) hasLock = true;
      if (hasDark && hasLock) return { hasDark, hasLock };
    }
  }
  return { hasDark, hasLock };
}

export function findSquare3x3Coords(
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

export function findFullColCoords(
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

export function findFullRowCoords(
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

export function findCrossCoords(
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

export function findLShapeCoords(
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

export function findMatch3Slots(
  board: Board,
  hazards: BoardHazards,
  reserved: ReadonlySet<string>,
): readonly (readonly GridCoord[])[] {
  const slots: GridCoord[][] = [];
  const temp = new Set(reserved);
  // Horizontal 3-matches packed top-down left-to-right (right-wall pairs use 3-step tuck).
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

export function pickBestColorForGoal(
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

export function findFallbackSwap(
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

export function findFirstTapeAdjacentSwap(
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

export function findFirstWirePair(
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
