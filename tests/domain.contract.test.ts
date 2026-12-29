import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import {
  collectAllOrbIds,
  createInitialBoard,
  findMatches,
} from '../src/domain/board';
import { createInitialState, reduce } from '../src/domain/reducer';
import {
  createOrbId,
  type Board,
  type DomainEvent,
  type OrbColor,
} from '../src/domain/types';

function boardFromColorGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  const cells = rows.map((row) =>
    row.map((color) => ({
      id: createOrbId(`t-${seq++}`),
      color,
      enhanced: false,
    })),
  );
  return {
    dims: { rows: rows.length, cols: rows[0]?.length ?? 0 },
    cells,
  };
}

function sortedIds(board: Board): string[] {
  return [...collectAllOrbIds(board)].sort();
}

describe('Slice 1 domain contracts', () => {
  it('1. initial board respects dimensions, has no instant 3-matches, and is seed-deterministic', () => {
    const dims = PROVISIONAL_CONFIG.board;
    const first = createInitialBoard(dims, 123456);
    const second = createInitialBoard(dims, 123456);

    expect(first.board.cells).toHaveLength(dims.rows);
    expect(first.board.cells.every((row) => row.length === dims.cols)).toBe(true);
    expect(findMatches(first.board)).toHaveLength(0);
    expect(first.board).toEqual(second.board);
  });

  it('2. orb IDs are strictly preserved across swaps, phase hover landing, and 2x2 rotation', () => {
    const initial = createInitialState(PROVISIONAL_CONFIG, 42);
    const baselineIds = sortedIds(initial.board);

    let result = reduce(
      initial,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    result = reduce(
      result.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 2 },
        diagonalLock: false,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(sortedIds(result.state.board)).toEqual(baselineIds);

    // Phase hover over two columns then land.
    result = reduce(
      result.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 4 },
        diagonalLock: false,
        phaseHover: true,
      },
      PROVISIONAL_CONFIG,
    );
    expect(sortedIds(result.state.board)).toEqual(baselineIds);
    result = reduce(
      result.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 4 },
        diagonalLock: false,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(sortedIds(result.state.board)).toEqual(baselineIds);

    // 2x2 clockwise rotation.
    result = reduce(
      result.state,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    expect(sortedIds(result.state.board)).toEqual(baselineIds);
  });

  it('3. diagonalLock ignores orthogonal steps and only allows diagonal swaps', () => {
    const initial = createInitialState(PROVISIONAL_CONFIG, 99);
    const grabbed = reduce(
      initial,
      { type: 'GRAB_OR_RELEASE', at: { row: 2, col: 2 } },
      PROVISIONAL_CONFIG,
    ).state;

    const orthoAttempt = reduce(
      grabbed,
      {
        type: 'MOVE_CURSOR',
        at: { row: 2, col: 3 },
        diagonalLock: true,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(orthoAttempt.state.phase.kind).toBe('HOLDING');
    expect(orthoAttempt.state.board).toEqual(grabbed.board);
    expect(orthoAttempt.events).toHaveLength(0);

    const diagAttempt = reduce(
      grabbed,
      {
        type: 'MOVE_CURSOR',
        at: { row: 3, col: 3 },
        diagonalLock: true,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(diagAttempt.state.phase.kind).toBe('MOVING');
    expect(diagAttempt.events).toEqual([
      { type: 'ORB_SWAPPED', from: { row: 2, col: 2 }, to: { row: 3, col: 3 } },
    ]);
  });

  it('4. findMatches merges connected L/T/cross runs into one cluster and ignores pairs', () => {
    const board = boardFromColorGrid([
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['fire', 'heal', 'wood', 'wood', 'dark', 'light'],
      ['fire', 'fire', 'fire', 'light', 'water', 'heal'],
      ['water', 'dark', 'heal', 'heal', 'water', 'light'],
    ]);

    const clusters = findMatches(board);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.color).toBe('fire');
    expect(clusters[0]?.cells).toHaveLength(5);
  });

  it('5. timer stays paused while HOLDING, resolves on expiry/release, and emits sequential 1-based combos', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 7);
    const scriptedBoard = boardFromColorGrid([
      ['fire', 'fire', 'fire', 'water', 'water', 'water'],
      ['wood', 'light', 'dark', 'heal', 'wood', 'light'],
      ['dark', 'heal', 'wood', 'light', 'dark', 'heal'],
      ['light', 'wood', 'heal', 'dark', 'light', 'wood'],
      ['heal', 'dark', 'light', 'wood', 'heal', 'dark'],
    ]);
    const seeded = { ...base, board: scriptedBoard };

    const holding = reduce(
      seeded,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } },
      PROVISIONAL_CONFIG,
    ).state;
    expect(holding.phase.kind).toBe('HOLDING');

    const tickedWhileHolding = reduce(
      holding,
      { type: 'TICK', dtMs: 5000 },
      PROVISIONAL_CONFIG,
    );
    expect(tickedWhileHolding.state.phase.kind).toBe('HOLDING');

    // First swap starts the timer.
    const moved = reduce(
      tickedWhileHolding.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 1 },
        diagonalLock: false,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    ).state;
    expect(moved.phase.kind).toBe('MOVING');

    // Let timer expire -> transitions to RESOLVING.
    let current = reduce(
      moved,
      { type: 'TICK', dtMs: PROVISIONAL_CONFIG.turnDurationMs + 10 },
      PROVISIONAL_CONFIG,
    );
    expect(current.state.phase.kind).toBe('RESOLVING');

    const comboIndices: number[] = [];
    const collect = (events: readonly DomainEvent[]): void => {
      for (const e of events) {
        if (e.type === 'COMBO_RESOLVED') {
          comboIndices.push(e.comboIndex);
        }
      }
    };
    collect(current.events);

    for (let i = 0; i < 6 && current.state.phase.kind === 'RESOLVING'; i += 1) {
      current = reduce(
        current.state,
        { type: 'TICK', dtMs: PROVISIONAL_CONFIG.resolveStepMs },
        PROVISIONAL_CONFIG,
      );
      collect(current.events);
    }

    expect(comboIndices).toEqual([1, 2]);
    expect(current.state.enemy.hp).toBeLessThan(seeded.enemy.hp);
  });
});
