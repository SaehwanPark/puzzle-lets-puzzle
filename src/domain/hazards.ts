import { chebyshevDistance, coordKey, inBounds } from './board';
import type {
  Board,
  BoardHazards,
  CloudCellHazard,
  DomainEvent,
  EnemyState,
  GameConfig,
  GridCoord,
  HazardSpec,
  PlayerState,
  PoisonCellHazard,
  TelegraphedBoardHazard,
} from './types';

export function emptyBoardHazards(): BoardHazards {
  return {
    poisonByCell: {},
    cloudByCell: {},
  };
}

export function getPoisonAt(hazards: BoardHazards, coord: GridCoord): PoisonCellHazard | null {
  return hazards.poisonByCell[coordKey(coord)] ?? null;
}

export function getCloudAt(hazards: BoardHazards, coord: GridCoord): CloudCellHazard | null {
  return hazards.cloudByCell[coordKey(coord)] ?? null;
}

export function hasPoisonAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getPoisonAt(hazards, coord) !== null;
}

export function hasCloudAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getCloudAt(hazards, coord) !== null;
}

export function isCellPeekedByCursor(
  cell: GridCoord,
  cursor: GridCoord | null,
  radius: number,
): boolean {
  if (!cursor || radius < 0) return false;
  return chebyshevDistance(cell, cursor) <= radius;
}

export function removePoisonAt(
  hazards: BoardHazards,
  coord: GridCoord,
): { readonly hazards: BoardHazards; readonly removed: boolean } {
  const key = coordKey(coord);
  if (hazards.poisonByCell[key] === undefined) {
    return { hazards, removed: false };
  }
  const nextPoison: Record<string, PoisonCellHazard> = {};
  for (const [k, v] of Object.entries(hazards.poisonByCell)) {
    if (k !== key) {
      nextPoison[k] = v;
    }
  }
  return {
    hazards: {
      poisonByCell: nextPoison,
      cloudByCell: hazards.cloudByCell,
    },
    removed: true,
  };
}

export function applyPoisonStepDamage(
  player: PlayerState,
  hazards: BoardHazards,
  coord: GridCoord,
  poisonLethal: boolean,
): { readonly player: PlayerState; readonly damage: number; readonly stepped: boolean } {
  const poison = getPoisonAt(hazards, coord);
  if (!poison) {
    return { player, damage: 0, stepped: false };
  }
  const minHp = poisonLethal ? 0 : 1;
  const rawDamage = Math.max(0, poison.stepDamage);
  const nextHp = Math.min(player.hp, Math.max(minHp, player.hp - rawDamage));
  const actualDamage = player.hp - nextHp;
  return {
    player: actualDamage > 0 ? { ...player, hp: nextHp } : player,
    damage: actualDamage,
    stepped: true,
  };
}

/**
 * Decrements lockHp by 1 for every locked orb inside the rotated 2x2 subgrid.
 * Should be called right after rotate2x2Clockwise so emitted coordinates reflect post-spin cells.
 */
export function crackLocksIn2x2(
  board: Board,
  anchor: GridCoord,
): { readonly board: Board; readonly events: readonly DomainEvent[] } {
  const events: DomainEvent[] = [];
  let changed = false;

  const cells = board.cells.map((row, r) =>
    row.map((orb, c) => {
      const inside =
        r >= anchor.row && r <= anchor.row + 1 && c >= anchor.col && c <= anchor.col + 1;
      if (!inside || orb.lockHp <= 0) return orb;

      changed = true;
      const nextLockHp = orb.lockHp - 1;
      if (nextLockHp > 0) {
        events.push({ type: 'LOCK_CRACKED', at: { row: r, col: c }, remainingHp: nextLockHp });
      } else {
        events.push({ type: 'LOCK_BROKEN', at: { row: r, col: c } });
      }
      return { ...orb, lockHp: nextLockHp };
    }),
  );

  return {
    board: changed ? { dims: board.dims, cells } : board,
    events,
  };
}

export function clearAllLocksOnBoard(board: Board): {
  readonly board: Board;
  readonly clearedCount: number;
} {
  let clearedCount = 0;
  const cells = board.cells.map((row) =>
    row.map((orb) => {
      if (orb.lockHp <= 0) return orb;
      clearedCount += 1;
      return { ...orb, lockHp: 0 };
    }),
  );
  return {
    board: clearedCount > 0 ? { dims: board.dims, cells } : board,
    clearedCount,
  };
}

export function cleanseAllDarkOnBoard(
  board: Board,
  reduceTurns: number,
): { readonly board: Board; readonly cleansedOrbCount: number } {
  if (reduceTurns <= 0) return { board, cleansedOrbCount: 0 };
  let cleansedOrbCount = 0;
  const cells = board.cells.map((row) =>
    row.map((orb) => {
      if (orb.blindTurns <= 0) return orb;
      cleansedOrbCount += 1;
      return { ...orb, blindTurns: Math.max(0, orb.blindTurns - reduceTurns) };
    }),
  );
  return {
    board: cleansedOrbCount > 0 ? { dims: board.dims, cells } : board,
    cleansedOrbCount,
  };
}

export function countLockedOrbs(board: Board): number {
  let count = 0;
  for (const row of board.cells) {
    for (const orb of row) {
      if (orb.lockHp > 0) count += 1;
    }
  }
  return count;
}

export function countDarkOrbs(board: Board): number {
  let count = 0;
  for (const row of board.cells) {
    for (const orb of row) {
      if (orb.blindTurns > 0) count += 1;
    }
  }
  return count;
}

export function decrementOrbBlindTurns(board: Board): Board {
  let changed = false;
  const cells = board.cells.map((row) =>
    row.map((orb) => {
      if (orb.blindTurns <= 0) return orb;
      changed = true;
      return { ...orb, blindTurns: orb.blindTurns - 1 };
    }),
  );
  return changed ? { dims: board.dims, cells } : board;
}

export function decrementCellHazards(hazards: BoardHazards): BoardHazards {
  let changed = false;
  const nextPoison: Record<string, PoisonCellHazard> = {};
  for (const [k, v] of Object.entries(hazards.poisonByCell)) {
    const nextTurns = v.remainingTurns - 1;
    changed = true;
    if (nextTurns > 0) {
      nextPoison[k] = { ...v, remainingTurns: nextTurns };
    }
  }

  const nextCloud: Record<string, CloudCellHazard> = {};
  for (const [k, v] of Object.entries(hazards.cloudByCell)) {
    const nextTurns = v.remainingTurns - 1;
    changed = true;
    if (nextTurns > 0) {
      nextCloud[k] = { ...v, remainingTurns: nextTurns };
    }
  }

  if (!changed) return hazards;
  return {
    poisonByCell: nextPoison,
    cloudByCell: nextCloud,
  };
}

export function applyHazardSpec(
  board: Board,
  hazards: BoardHazards,
  spec: HazardSpec,
  config: GameConfig,
): { readonly board: Board; readonly hazards: BoardHazards } {
  const validKeys = new Set<string>();
  for (const coord of spec.coords) {
    if (inBounds(board.dims, coord)) {
      validKeys.add(coordKey(coord));
    }
  }
  if (validKeys.size === 0) {
    return { board, hazards };
  }

  switch (spec.kind) {
    case 'lock': {
      const targetHp = Math.max(1, spec.lockHp ?? config.lockMaxHp);
      const cells = board.cells.map((row, r) =>
        row.map((orb, c) =>
          validKeys.has(`${r},${c}`) ? { ...orb, lockHp: Math.max(orb.lockHp, targetHp) } : orb,
        ),
      );
      return { board: { dims: board.dims, cells }, hazards };
    }
    case 'dark': {
      if (spec.durationTurns <= 0) return { board, hazards };
      const cells = board.cells.map((row, r) =>
        row.map((orb, c) =>
          validKeys.has(`${r},${c}`)
            ? { ...orb, blindTurns: Math.max(orb.blindTurns, spec.durationTurns) }
            : orb,
        ),
      );
      return { board: { dims: board.dims, cells }, hazards };
    }
    case 'poison': {
      if (spec.remainingTurns <= 0) return { board, hazards };
      const nextPoison: Record<string, PoisonCellHazard> = { ...hazards.poisonByCell };
      for (const key of validKeys) {
        nextPoison[key] = {
          kind: 'poison',
          remainingTurns: spec.remainingTurns,
          stepDamage: Math.max(0, spec.stepDamage),
        };
      }
      return {
        board,
        hazards: {
          poisonByCell: nextPoison,
          cloudByCell: hazards.cloudByCell,
        },
      };
    }
    case 'cloud': {
      if (spec.remainingTurns <= 0) return { board, hazards };
      const nextCloud: Record<string, CloudCellHazard> = { ...hazards.cloudByCell };
      for (const key of validKeys) {
        nextCloud[key] = {
          kind: 'cloud',
          remainingTurns: spec.remainingTurns,
        };
      }
      return {
        board,
        hazards: {
          poisonByCell: hazards.poisonByCell,
          cloudByCell: nextCloud,
        },
      };
    }
  }
}

export function applyHazardSpecs(
  board: Board,
  hazards: BoardHazards,
  specs: readonly HazardSpec[],
  config: GameConfig,
): { readonly board: Board; readonly hazards: BoardHazards } {
  let nextBoard = board;
  let nextHazards = hazards;
  for (const spec of specs) {
    const applied = applyHazardSpec(nextBoard, nextHazards, spec, config);
    nextBoard = applied.board;
    nextHazards = applied.hazards;
  }
  return { board: nextBoard, hazards: nextHazards };
}

export function advanceTelegraphedHazards(
  board: Board,
  hazards: BoardHazards,
  telegraphs: readonly TelegraphedBoardHazard[],
  config: GameConfig,
): {
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly telegraphs: readonly TelegraphedBoardHazard[];
  readonly events: readonly DomainEvent[];
} {
  let nextBoard = board;
  let nextHazards = hazards;
  const remaining: TelegraphedBoardHazard[] = [];
  const events: DomainEvent[] = [];

  for (const entry of telegraphs) {
    const nextTurns = entry.turnsUntilApply - 1;
    if (nextTurns <= 0) {
      const applied = applyHazardSpec(nextBoard, nextHazards, entry.hazard, config);
      nextBoard = applied.board;
      nextHazards = applied.hazards;
      events.push({ type: 'HAZARD_APPLIED', hazard: entry.hazard });
    } else {
      remaining.push({ ...entry, turnsUntilApply: nextTurns });
    }
  }

  return {
    board: nextBoard,
    hazards: nextHazards,
    telegraphs: remaining,
    events,
  };
}

export function enqueueNextScriptedTelegraph(
  enemy: EnemyState,
  telegraphs: readonly TelegraphedBoardHazard[],
  nextTelegraphSeq: number,
): {
  readonly enemy: EnemyState;
  readonly telegraphs: readonly TelegraphedBoardHazard[];
  readonly nextTelegraphSeq: number;
  readonly events: readonly DomainEvent[];
} {
  if (enemy.hazardScript.length === 0 || telegraphs.length > 0) {
    return { enemy, telegraphs, nextTelegraphSeq, events: [] };
  }
  const index = enemy.hazardScriptCursor % enemy.hazardScript.length;
  const hazard = enemy.hazardScript[index];
  if (!hazard) {
    return { enemy, telegraphs, nextTelegraphSeq, events: [] };
  }
  const telegraph: TelegraphedBoardHazard = {
    id: `tg-${nextTelegraphSeq}`,
    hazard,
    turnsUntilApply: 1,
  };
  return {
    enemy: { ...enemy, hazardScriptCursor: enemy.hazardScriptCursor + 1 },
    telegraphs: [...telegraphs, telegraph],
    nextTelegraphSeq: nextTelegraphSeq + 1,
    events: [{ type: 'HAZARD_TELEGRAPHED', telegraph }],
  };
}
