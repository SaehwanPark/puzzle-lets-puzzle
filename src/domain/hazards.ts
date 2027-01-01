import { chebyshevDistance, coordKey, inBounds, replaceCellColor, stepKind } from './board';
import {
  ORB_COLORS,
  type Board,
  type BoardHazards,
  type CloudCellHazard,
  type DomainEvent,
  type EnemyState,
  type GameConfig,
  type GridCoord,
  type HazardSpec,
  type PlayerState,
  type PoisonCellHazard,
  type RouletteCellHazard,
  type TapeCellHazard,
  type OwnedTelegraph,
  type WireEdgeHazard,
} from './types';

export function emptyBoardHazards(): BoardHazards {
  return {
    poisonByCell: {},
    cloudByCell: {},
    tapeByCell: {},
    rouletteByCell: {},
    wireByEdge: {},
  };
}

function sortEdgeEndpoints(a: GridCoord, b: GridCoord): readonly [GridCoord, GridCoord] {
  if (a.row < b.row || (a.row === b.row && a.col <= b.col)) {
    return [a, b];
  }
  return [b, a];
}

export function edgeKey(a: GridCoord, b: GridCoord): string {
  const [first, second] = sortEdgeEndpoints(a, b);
  return `${first.row},${first.col}|${second.row},${second.col}`;
}

export function getPoisonAt(hazards: BoardHazards, coord: GridCoord): PoisonCellHazard | null {
  return hazards.poisonByCell[coordKey(coord)] ?? null;
}

export function getCloudAt(hazards: BoardHazards, coord: GridCoord): CloudCellHazard | null {
  return hazards.cloudByCell[coordKey(coord)] ?? null;
}

export function getTapeAt(hazards: BoardHazards, coord: GridCoord): TapeCellHazard | null {
  return hazards.tapeByCell[coordKey(coord)] ?? null;
}

export function getRouletteAt(hazards: BoardHazards, coord: GridCoord): RouletteCellHazard | null {
  return hazards.rouletteByCell[coordKey(coord)] ?? null;
}

export function getWireAt(
  hazards: BoardHazards,
  a: GridCoord,
  b: GridCoord,
): WireEdgeHazard | null {
  return hazards.wireByEdge[edgeKey(a, b)] ?? null;
}

export function hasPoisonAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getPoisonAt(hazards, coord) !== null;
}

export function hasCloudAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getCloudAt(hazards, coord) !== null;
}

export function hasTapeAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getTapeAt(hazards, coord) !== null;
}

export function hasRouletteAt(hazards: BoardHazards, coord: GridCoord): boolean {
  return getRouletteAt(hazards, coord) !== null;
}

export function nextRouletteColor(
  current: (typeof ORB_COLORS)[number],
): (typeof ORB_COLORS)[number] {
  const idx = ORB_COLORS.indexOf(current);
  const nextIdx = (idx + 1) % ORB_COLORS.length;
  return ORB_COLORS[nextIdx] ?? ORB_COLORS[0] ?? 'fire';
}

/**
 * Advances cell-fixed roulette timers by scaledDtMs (already multiplied by TIME_SCALE)
 * and cycles unlocked orbs at each roulette cell through the 6 OrbColors in order.
 */
export function tickRouletteHazards(
  board: Board,
  hazards: BoardHazards,
  scaledDtMs: number,
): { readonly board: Board; readonly hazards: BoardHazards } {
  const entries = Object.entries(hazards.rouletteByCell);
  if (entries.length === 0 || scaledDtMs <= 0) {
    return { board, hazards };
  }

  let nextBoard = board;
  const nextRoulette: Record<string, RouletteCellHazard> = {};
  let hazardChanged = false;

  for (const [key, entry] of entries) {
    const interval = Math.max(100, entry.intervalMs);
    const totalElapsed = entry.elapsedMs + scaledDtMs;
    const steps = Math.floor(totalElapsed / interval);
    const remElapsed = totalElapsed - steps * interval;
    hazardChanged = true;
    nextRoulette[key] = { ...entry, elapsedMs: remElapsed };

    if (steps <= 0) continue;
    const [rStr, cStr] = key.split(',');
    const row = Number(rStr);
    const col = Number(cStr);
    if (!Number.isInteger(row) || !Number.isInteger(col)) continue;
    if (!inBounds(nextBoard.dims, { row, col })) continue;
    const orb = nextBoard.cells[row]?.[col];
    if (!orb || orb.lockHp > 0) continue;

    let nextColor = orb.color;
    const cycleSteps = steps % ORB_COLORS.length;
    for (let i = 0; i < cycleSteps; i += 1) {
      nextColor = nextRouletteColor(nextColor);
    }
    if (nextColor !== orb.color) {
      nextBoard = replaceCellColor(nextBoard, { row, col }, nextColor);
    }
  }

  return {
    board: nextBoard,
    hazards: hazardChanged ? { ...hazards, rouletteByCell: nextRoulette } : hazards,
  };
}

export function hasWireAt(hazards: BoardHazards, a: GridCoord, b: GridCoord): boolean {
  return getWireAt(hazards, a, b) !== null;
}

export function hasTapeIn2x2(hazards: BoardHazards, anchor: GridCoord): boolean {
  return (
    hasTapeAt(hazards, { row: anchor.row, col: anchor.col }) ||
    hasTapeAt(hazards, { row: anchor.row, col: anchor.col + 1 }) ||
    hasTapeAt(hazards, { row: anchor.row + 1, col: anchor.col }) ||
    hasTapeAt(hazards, { row: anchor.row + 1, col: anchor.col + 1 })
  );
}

export function getWiresIn2x2(hazards: BoardHazards, anchor: GridCoord): readonly WireEdgeHazard[] {
  const { row: r, col: c } = anchor;
  const edges: readonly (readonly [GridCoord, GridCoord])[] = [
    [
      { row: r, col: c },
      { row: r, col: c + 1 },
    ],
    [
      { row: r + 1, col: c },
      { row: r + 1, col: c + 1 },
    ],
    [
      { row: r, col: c },
      { row: r + 1, col: c },
    ],
    [
      { row: r, col: c + 1 },
      { row: r + 1, col: c + 1 },
    ],
  ];
  const found: WireEdgeHazard[] = [];
  for (const [a, b] of edges) {
    const wire = getWireAt(hazards, a, b);
    if (wire) found.push(wire);
  }
  return found;
}

export interface WireCrossResult {
  readonly crossed: boolean;
  readonly penaltyMs: number;
}

/**
 * Evaluates whether moving from -> to crosses a high-voltage wire.
 * Orthogonal: triggers if the shared border edge has a wire.
 * Diagonal: triggers if the 2x2 internal edges form a vertical wire wall,
 * horizontal wire wall, exit corner L-block, or entry corner L-block.
 * Grazing a single wire endpoint diagonally passes cleanly without shock.
 */
export function crossesWire(
  hazards: BoardHazards,
  from: GridCoord,
  to: GridCoord,
): WireCrossResult {
  const kind = stepKind(from, to);
  if (kind === 'orthogonal') {
    const wire = getWireAt(hazards, from, to);
    return wire
      ? { crossed: true, penaltyMs: wire.timePenaltyMs }
      : { crossed: false, penaltyMs: 0 };
  }
  if (kind !== 'diagonal') {
    return { crossed: false, penaltyMs: 0 };
  }

  const rMin = Math.min(from.row, to.row);
  const cMin = Math.min(from.col, to.col);
  const top = getWireAt(hazards, { row: rMin, col: cMin }, { row: rMin, col: cMin + 1 });
  const bottom = getWireAt(hazards, { row: rMin + 1, col: cMin }, { row: rMin + 1, col: cMin + 1 });
  const left = getWireAt(hazards, { row: rMin, col: cMin }, { row: rMin + 1, col: cMin });
  const right = getWireAt(hazards, { row: rMin, col: cMin + 1 }, { row: rMin + 1, col: cMin + 1 });

  const side1: GridCoord = { row: from.row, col: to.col };
  const side2: GridCoord = { row: to.row, col: from.col };
  const from1 = getWireAt(hazards, from, side1);
  const from2 = getWireAt(hazards, from, side2);
  const to1 = getWireAt(hazards, to, side1);
  const to2 = getWireAt(hazards, to, side2);

  const triggered: WireEdgeHazard[] = [];
  if (top && bottom) triggered.push(top, bottom);
  if (left && right) triggered.push(left, right);
  if (from1 && from2) triggered.push(from1, from2);
  if (to1 && to2) triggered.push(to1, to2);

  if (triggered.length === 0) {
    return { crossed: false, penaltyMs: 0 };
  }
  let maxPenalty = 0;
  for (const w of triggered) {
    if (w.timePenaltyMs > maxPenalty) maxPenalty = w.timePenaltyMs;
  }
  return { crossed: true, penaltyMs: maxPenalty };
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
      ...hazards,
      poisonByCell: nextPoison,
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

  const nextTape: Record<string, TapeCellHazard> = {};
  for (const [k, v] of Object.entries(hazards.tapeByCell)) {
    const nextTurns = v.remainingTurns - 1;
    changed = true;
    if (nextTurns > 0) {
      nextTape[k] = { ...v, remainingTurns: nextTurns };
    }
  }

  const nextRoulette: Record<string, RouletteCellHazard> = {};
  for (const [k, v] of Object.entries(hazards.rouletteByCell)) {
    const nextTurns = v.remainingTurns - 1;
    changed = true;
    if (nextTurns > 0) {
      nextRoulette[k] = { ...v, remainingTurns: nextTurns, elapsedMs: 0 };
    }
  }

  const nextWire: Record<string, WireEdgeHazard> = {};
  for (const [k, v] of Object.entries(hazards.wireByEdge)) {
    const nextTurns = v.remainingTurns - 1;
    changed = true;
    if (nextTurns > 0) {
      nextWire[k] = { ...v, remainingTurns: nextTurns };
    }
  }

  if (!changed) return hazards;
  return {
    poisonByCell: nextPoison,
    cloudByCell: nextCloud,
    tapeByCell: nextTape,
    rouletteByCell: nextRoulette,
    wireByEdge: nextWire,
  };
}

export function applyHazardSpec(
  board: Board,
  hazards: BoardHazards,
  spec: HazardSpec,
  config: GameConfig,
): { readonly board: Board; readonly hazards: BoardHazards } {
  if (spec.kind === 'wire') {
    if (spec.remainingTurns <= 0 || spec.edges.length === 0) {
      return { board, hazards };
    }
    const nextWire: Record<string, WireEdgeHazard> = { ...hazards.wireByEdge };
    let added = false;
    for (const pair of spec.edges) {
      if (!inBounds(board.dims, pair.a) || !inBounds(board.dims, pair.b)) continue;
      if (stepKind(pair.a, pair.b) !== 'orthogonal') continue;
      const [first, second] = sortEdgeEndpoints(pair.a, pair.b);
      const key = edgeKey(first, second);
      nextWire[key] = {
        kind: 'wire',
        edgeKey: key,
        a: first,
        b: second,
        remainingTurns: spec.remainingTurns,
        timePenaltyMs: Math.max(0, spec.timePenaltyMs ?? config.wireTimePenaltyMs),
      };
      added = true;
    }
    if (!added) return { board, hazards };
    return {
      board,
      hazards: {
        ...hazards,
        wireByEdge: nextWire,
      },
    };
  }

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
          ...hazards,
          poisonByCell: nextPoison,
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
          ...hazards,
          cloudByCell: nextCloud,
        },
      };
    }
    case 'tape': {
      if (spec.remainingTurns <= 0) return { board, hazards };
      const nextTape: Record<string, TapeCellHazard> = { ...hazards.tapeByCell };
      for (const key of validKeys) {
        nextTape[key] = {
          kind: 'tape',
          remainingTurns: spec.remainingTurns,
        };
      }
      return {
        board,
        hazards: {
          ...hazards,
          tapeByCell: nextTape,
        },
      };
    }
    case 'roulette': {
      if (spec.remainingTurns <= 0) return { board, hazards };
      const intervalMs = Math.max(100, spec.intervalMs ?? config.rouletteIntervalMs);
      const nextRoulette: Record<string, RouletteCellHazard> = { ...hazards.rouletteByCell };
      for (const key of validKeys) {
        nextRoulette[key] = {
          kind: 'roulette',
          remainingTurns: spec.remainingTurns,
          intervalMs,
          elapsedMs: 0,
        };
      }
      return {
        board,
        hazards: {
          ...hazards,
          rouletteByCell: nextRoulette,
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
  telegraphs: readonly OwnedTelegraph[],
  config: GameConfig,
  frozenOwners: ReadonlySet<string>,
): {
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly telegraphs: readonly OwnedTelegraph[];
  readonly events: readonly DomainEvent[];
} {
  let nextBoard = board;
  let nextHazards = hazards;
  const remaining: OwnedTelegraph[] = [];
  const events: DomainEvent[] = [];

  for (const entry of telegraphs) {
    if (frozenOwners.has(entry.ownerId)) {
      remaining.push(entry);
      continue;
    }
    const nextTurns = entry.turnsUntilApply - 1;
    if (nextTurns <= 0) {
      const applied = applyHazardSpec(nextBoard, nextHazards, entry.hazard, config);
      nextBoard = applied.board;
      nextHazards = applied.hazards;
      events.push({ type: 'HAZARD_APPLIED', enemyId: entry.ownerId, hazard: entry.hazard });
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
  telegraphs: readonly OwnedTelegraph[],
  nextTelegraphSeq: number,
): {
  readonly enemy: EnemyState;
  readonly telegraphs: readonly OwnedTelegraph[];
  readonly nextTelegraphSeq: number;
  readonly events: readonly DomainEvent[];
} {
  if (
    enemy.hp <= 0 ||
    !enemy.hazardScript.length ||
    telegraphs.some((t) => t.ownerId === enemy.id)
  ) {
    return { enemy, telegraphs, nextTelegraphSeq, events: [] };
  }
  const index = enemy.hazardScriptCursor % enemy.hazardScript.length;
  const hazard = enemy.hazardScript[index];
  if (!hazard) {
    return { enemy, telegraphs, nextTelegraphSeq, events: [] };
  }
  const telegraph: OwnedTelegraph = {
    ownerId: enemy.id,
    id: `tg-${nextTelegraphSeq}`,
    hazard,
    turnsUntilApply: 1,
  };
  return {
    enemy: { ...enemy, hazardScriptCursor: enemy.hazardScriptCursor + 1 },
    telegraphs: [...telegraphs, telegraph],
    nextTelegraphSeq: nextTelegraphSeq + 1,
    events: [{ type: 'HAZARD_TELEGRAPHED', enemyId: enemy.id, telegraph }],
  };
}
