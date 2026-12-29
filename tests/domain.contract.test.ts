import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { collectAllOrbIds, createInitialBoard, getOrbAt } from '../src/domain/board';
import { findMatches, refillClearedCells } from '../src/domain/matching';
import { createInitialState, reduce } from '../src/domain/reducer';
import { createOrbId, type Board, type DomainEvent, type OrbColor } from '../src/domain/types';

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

    const tickedWhileHolding = reduce(holding, { type: 'TICK', dtMs: 5000 }, PROVISIONAL_CONFIG);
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

  it('6. phase hover tracks hoverAnchor across color conversion and 2x2 rotation', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 17);
    const scriptedBoard = boardFromColorGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const seeded = { ...base, board: scriptedBoard };

    // Grab (0,0) water -> swap to (0,1) -> hover to (0,3) (hoverAnchor=(0,1), held=(0,3)).
    let res = reduce(
      seeded,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 3 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.phase.kind).toBe('MOVING');
    if (res.state.phase.kind !== 'MOVING') return;
    expect(res.state.phase.isHovering).toBe(true);
    expect(res.state.phase.hoverAnchor).toEqual({ row: 0, col: 1 });

    // E convert modifies the lifted orb at hoverAnchor (0,1), NOT destination held (0,3).
    const destBefore = getOrbAt(res.state.board, { row: 0, col: 3 })?.color;
    res = reduce(res.state, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 2 }, PROVISIONAL_CONFIG);
    expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('fire');
    expect(getOrbAt(res.state.board, { row: 0, col: 3 })?.color).toBe(destBefore);

    // Rotate 2x2 anchored at (0,1): lifted orb moves from (0,1) to (0,2).
    const liftedId = getOrbAt(res.state.board, { row: 0, col: 1 })?.id;
    res = reduce(
      res.state,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.phase.kind).toBe('MOVING');
    if (res.state.phase.kind !== 'MOVING') return;
    expect(res.state.phase.hoverAnchor).toEqual({ row: 0, col: 2 });
    expect(getOrbAt(res.state.board, { row: 0, col: 2 })?.id).toBe(liftedId);

    // Land at (0,3): the original lifted orb ends up at (0,3).
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 3 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(res.state.board, { row: 0, col: 3 })?.id).toBe(liftedId);
  });

  it('7. board mutations start the timer from IDLE/HOLDING and no-effect skills keep cooldowns', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 31);

    // Q (add time) and W (refill hover) before timer starts have no effect -> no cooldown spent.
    const afterQ = reduce(base, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, PROVISIONAL_CONFIG);
    expect(afterQ.events).toHaveLength(0);
    expect(afterQ.state.skills.find((s) => s.slotIndex === 0)?.remainingCooldown).toBe(0);

    const afterW = reduce(base, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 1 }, PROVISIONAL_CONFIG);
    expect(afterW.events).toHaveLength(0);
    expect(afterW.state.skills.find((s) => s.slotIndex === 1)?.remainingCooldown).toBe(0);

    // Right-click rotate in IDLE starts the timer without sticking an orb to the cursor.
    const rotated = reduce(
      base,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    expect(rotated.state.phase.kind).toBe('MOVING');
    if (rotated.state.phase.kind === 'MOVING') {
      expect(rotated.state.phase.held).toBeNull();
    }

    // Grabbing after timer already started keeps remaining time instead of resetting.
    const ticked = reduce(rotated.state, { type: 'TICK', dtMs: 1200 }, PROVISIONAL_CONFIG).state;
    const grabbed = reduce(
      ticked,
      { type: 'GRAB_OR_RELEASE', at: { row: 2, col: 2 } },
      PROVISIONAL_CONFIG,
    ).state;
    expect(grabbed.phase.kind).toBe('MOVING');
    if (grabbed.phase.kind === 'MOVING') {
      expect(grabbed.phase.held).toEqual({ row: 2, col: 2 });
      expect(grabbed.phase.remainingMs).toBe(PROVISIONAL_CONFIG.turnDurationMs - 1200);
    }

    // E convert on a non-fire cell in IDLE starts the timer; on an already-fire cell it is a no-op.
    const center = {
      row: Math.floor(base.board.dims.rows / 2),
      col: Math.floor(base.board.dims.cols / 2),
    };
    const nonFireBoard = boardFromColorGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const converted = reduce(
      { ...base, board: nonFireBoard },
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 2 },
      PROVISIONAL_CONFIG,
    );
    expect(converted.state.phase.kind).toBe('MOVING');
    expect(getOrbAt(converted.state.board, center)?.color).toBe('fire');

    const fireCenterBoard = boardFromColorGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'fire', 'fire', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const noopConvert = reduce(
      { ...base, board: fireCenterBoard },
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 2 },
      PROVISIONAL_CONFIG,
    );
    expect(noopConvert.state.phase.kind).toBe('IDLE');
    expect(noopConvert.events).toHaveLength(0);
    expect(noopConvert.state.skills.find((s) => s.slotIndex === 2)?.remainingCooldown).toBe(0);
  });

  it('8. refillClearedCells with preventMatches prevents gravity-induced matches among surviving orbs', () => {
    // Clearing the merged water cluster drops (3,0) fire, (3,1) fire, and (2,2) fire
    // into a horizontal 3-match at row 4 cols 0..2 under column gravity.
    const gravityBoard = boardFromColorGrid([
      ['wood', 'light', 'dark', 'heal', 'wood', 'light'],
      ['dark', 'heal', 'wood', 'light', 'dark', 'heal'],
      ['light', 'dark', 'fire', 'wood', 'light', 'dark'],
      ['fire', 'fire', 'water', 'water', 'water', 'light'],
      ['water', 'water', 'water', 'heal', 'wood', 'dark'],
    ]);
    const clusters = findMatches(gravityBoard);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.color).toBe('water');

    const withSkyfall = refillClearedCells(gravityBoard, clusters, 98765, 100, false);
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 0 })?.color).toBe('fire');
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 1 })?.color).toBe('fire');
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 2 })?.color).toBe('fire');

    const withoutSkyfall = refillClearedCells(gravityBoard, clusters, 98765, 100, true);
    expect(findMatches(withoutSkyfall.board)).toHaveLength(0);
  });
});
