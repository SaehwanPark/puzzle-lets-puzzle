import { coordKey, getOrbAt, replaceCellColor } from './board';
import { removePoisonAt } from './hazards';
import { nextInt } from './rng';
import {
  ORB_COLORS,
  type Board,
  type BoardHazards,
  type DomainEvent,
  type GameState,
  type GridCoord,
  type OrbColor,
} from './types';

export function resolveSkillAnchor(state: GameState): GridCoord {
  const { dims } = state.board;
  if (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING') {
    if (state.phase.held) return state.phase.held;
  }
  return {
    row: Math.floor(dims.rows / 2),
    col: Math.floor(dims.cols / 2),
  };
}

export function resolveHeldOrbCoord(state: GameState): GridCoord | null {
  if (state.phase.kind === 'HOLDING') return state.phase.held;
  if (state.phase.kind === 'MOVING') {
    if (state.phase.isHovering && state.phase.hoverAnchor) return state.phase.hoverAnchor;
    return state.phase.held;
  }
  return null;
}

export function convertRandomOrbs(
  board: Board,
  toColor: OrbColor,
  count: number,
  initialRngState: number,
): {
  readonly board: Board;
  readonly rngState: number;
  readonly paintedCoords: readonly GridCoord[];
  readonly blockedCoord: GridCoord | null;
} {
  const candidates: GridCoord[] = [];
  let firstLockedCoord: GridCoord | null = null;
  for (let r = 0; r < board.dims.rows; r += 1) {
    const row = board.cells[r];
    if (!row) continue;
    for (let c = 0; c < board.dims.cols; c += 1) {
      const orb = row[c];
      if (!orb || orb.color === toColor) continue;
      if (orb.lockHp > 0) {
        if (!firstLockedCoord) firstLockedCoord = { row: r, col: c };
        continue;
      }
      candidates.push({ row: r, col: c });
    }
  }

  let rngState = initialRngState;
  let nextBoard = board;
  const paintedCoords: GridCoord[] = [];
  const remaining = [...candidates];
  const pickCount = Math.min(Math.max(0, count), remaining.length);

  for (let i = 0; i < pickCount; i += 1) {
    const step = nextInt(rngState, remaining.length);
    rngState = step.nextState;
    const coord = remaining.splice(step.value, 1)[0];
    if (!coord) continue;
    nextBoard = replaceCellColor(nextBoard, coord, toColor);
    paintedCoords.push(coord);
  }

  return {
    board: nextBoard,
    rngState,
    paintedCoords,
    blockedCoord: paintedCoords.length === 0 ? firstLockedCoord : null,
  };
}

function collectLineTargets(
  board: Board,
  anchor: GridCoord,
  orientation: 'row' | 'col',
  hasSecondary: boolean,
): { readonly primary: readonly GridCoord[]; readonly secondary: readonly GridCoord[] } {
  const primary: GridCoord[] = [];
  const secondary: GridCoord[] = [];
  const { rows, cols } = board.dims;

  if (orientation === 'row') {
    for (let c = 0; c < cols; c += 1) primary.push({ row: anchor.row, col: c });
    if (hasSecondary && rows > 1) {
      const secRow = anchor.row + 1 < rows ? anchor.row + 1 : anchor.row - 1;
      for (let c = 0; c < cols; c += 1) secondary.push({ row: secRow, col: c });
    }
  } else {
    for (let r = 0; r < rows; r += 1) primary.push({ row: r, col: anchor.col });
    if (hasSecondary && cols > 1) {
      const secCol = anchor.col + 1 < cols ? anchor.col + 1 : anchor.col - 1;
      for (let r = 0; r < rows; r += 1) secondary.push({ row: r, col: secCol });
    }
  }

  return { primary, secondary };
}

function collect3x3Targets(board: Board, anchor: GridCoord): readonly GridCoord[] {
  const { rows, cols } = board.dims;
  const coords: GridCoord[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const r = anchor.row + dr;
      const c = anchor.col + dc;
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
        coords.push({ row: r, col: c });
      }
    }
  }
  return coords;
}

export function applyLineOrSquareConvert(
  board: Board,
  anchor: GridCoord,
  options: {
    readonly orientation: 'row' | 'col';
    readonly primaryColor: OrbColor;
    readonly secondaryColor?: OrbColor;
    readonly targetMode?: 'line' | 'square_3x3';
    readonly unlockTarget?: boolean;
  },
): { readonly board: Board; readonly events: readonly DomainEvent[]; readonly mutated: boolean } {
  const targetMode = options.targetMode ?? 'line';
  const primaryCoords =
    targetMode === 'square_3x3'
      ? collect3x3Targets(board, anchor)
      : collectLineTargets(board, anchor, options.orientation, options.secondaryColor !== undefined)
          .primary;
  const secondaryCoords =
    targetMode === 'line' && options.secondaryColor !== undefined
      ? collectLineTargets(board, anchor, options.orientation, true).secondary
      : [];

  const paintMap = new Map<string, OrbColor>();
  for (const c of primaryCoords) paintMap.set(coordKey(c), options.primaryColor);
  if (options.secondaryColor !== undefined) {
    for (const c of secondaryCoords) paintMap.set(coordKey(c), options.secondaryColor);
  }

  const events: DomainEvent[] = [];
  let mutated = false;
  let changed = false;

  const cells = board.cells.map((row, r) =>
    row.map((orb, c) => {
      const desired = paintMap.get(`${r},${c}`);
      if (desired === undefined) return orb;
      let nextLockHp = orb.lockHp;
      if (options.unlockTarget && orb.lockHp > 0) {
        nextLockHp = 0;
        changed = true;
        mutated = true;
        events.push({ type: 'LOCK_BROKEN', at: { row: r, col: c } });
      } else if (orb.lockHp > 0) {
        return orb;
      }
      if (orb.color !== desired) {
        changed = true;
        mutated = true;
        events.push({ type: 'ORB_PAINTED', at: { row: r, col: c }, color: desired });
      }
      if (nextLockHp === orb.lockHp && orb.color === desired) return orb;
      return { ...orb, color: desired, lockHp: nextLockHp };
    }),
  );

  return {
    board: changed ? { dims: board.dims, cells } : board,
    events,
    mutated,
  };
}

/**
 * Pure deterministic 6-color balanced board refresh that keeps the held orb untouched
 * and optionally cleanses all poison cells and/or unlocks all orbs [PROVISIONAL].
 */
export function applyBalancedRefresh6Color(
  board: Board,
  hazards: BoardHazards,
  heldCoord: GridCoord | null,
  initialRngState: number,
  options: { readonly cleansePoison?: boolean; readonly unlockAll?: boolean },
): {
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly rngState: number;
  readonly events: readonly DomainEvent[];
  readonly mutated: boolean;
} {
  let nextHazards = hazards;
  const events: DomainEvent[] = [];
  let mutated = false;

  if (options.cleansePoison) {
    for (const key of Object.keys(hazards.poisonByCell)) {
      const [rStr, cStr] = key.split(',');
      const row = Number(rStr);
      const col = Number(cStr);
      if (!Number.isInteger(row) || !Number.isInteger(col)) continue;
      const res = removePoisonAt(nextHazards, { row, col });
      if (res.removed) {
        nextHazards = res.hazards;
        mutated = true;
        events.push({ type: 'HAZARD_CLEANSED', kind: 'poison', at: { row, col } });
      }
    }
  }

  const heldKey = heldCoord ? coordKey(heldCoord) : null;
  const unlockCoords = new Set<string>();
  const targetCoords: GridCoord[] = [];

  for (let r = 0; r < board.dims.rows; r += 1) {
    for (let c = 0; c < board.dims.cols; c += 1) {
      const key = `${r},${c}`;
      if (key === heldKey) continue;
      const orb = getOrbAt(board, { row: r, col: c });
      if (!orb) continue;
      if (orb.lockHp > 0) {
        if (options.unlockAll) {
          unlockCoords.add(key);
          targetCoords.push({ row: r, col: c });
        }
        continue;
      }
      targetCoords.push({ row: r, col: c });
    }
  }

  // Build balanced 6-color bag (equal counts across ORB_COLORS, remainder cycled).
  const bag: OrbColor[] = [];
  for (let i = 0; i < targetCoords.length; i += 1) {
    const color = ORB_COLORS[i % ORB_COLORS.length] ?? 'fire';
    bag.push(color);
  }

  let rngState = initialRngState;
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const step = nextInt(rngState, i + 1);
    rngState = step.nextState;
    const tmp = bag[i];
    const swap = bag[step.value];
    if (tmp !== undefined && swap !== undefined) {
      bag[i] = swap;
      bag[step.value] = tmp;
    }
  }

  const assignMap = new Map<string, OrbColor>();
  targetCoords.forEach((coord, idx) => {
    const color = bag[idx];
    if (color) assignMap.set(coordKey(coord), color);
  });

  let changed = false;
  const cells = board.cells.map((row, r) =>
    row.map((orb, c) => {
      const key = `${r},${c}`;
      const unlocked = unlockCoords.has(key);
      const nextColor = assignMap.get(key);
      if (!unlocked && nextColor === undefined) return orb;

      const colorToSet = nextColor ?? orb.color;
      const lockHp = unlocked ? 0 : orb.lockHp;
      if (unlocked) {
        changed = true;
        mutated = true;
        events.push({ type: 'LOCK_BROKEN', at: { row: r, col: c } });
      }
      if (colorToSet !== orb.color) {
        changed = true;
        mutated = true;
        events.push({ type: 'ORB_PAINTED', at: { row: r, col: c }, color: colorToSet });
      }
      if (colorToSet === orb.color && lockHp === orb.lockHp) return orb;
      return { ...orb, color: colorToSet, lockHp };
    }),
  );

  return {
    board: changed ? { dims: board.dims, cells } : board,
    hazards: nextHazards,
    rngState,
    events,
    mutated,
  };
}
