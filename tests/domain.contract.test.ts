import { focusEnemy } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { collectAllOrbIds, createInitialBoard, getOrbAt, makeOrb } from '../src/domain/board';
import { findMatches, refillClearedCells, resolveSkyfallChain } from '../src/domain/matching';
import { nextRandom } from '../src/domain/rng';
import { computeResolutionPlan } from '../src/domain/resolution';
import { beginResolving } from '../src/domain/turn';
import { createInitialState, reduce } from '../src/domain/reducer';
import { createOrbId, type Board, type DomainEvent, type OrbColor } from '../src/domain/types';

function boardFromColorGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  const cells = rows.map((row) =>
    row.map((color) => ({
      id: createOrbId(`t-${seq++}`),
      color,
      enhanced: false,
      lockHp: 0,
      blindTurns: 0,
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

describe('core board, movement, timer, and skyfall contracts', () => {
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

  it('5. timer stays paused while HOLDING, resolves on expiry/release, and emits sequential 1-based combos with countup snapshots', () => {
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

    let current = reduce(
      moved,
      { type: 'TICK', dtMs: PROVISIONAL_CONFIG.turnDurationMs + 10 },
      PROVISIONAL_CONFIG,
    );
    expect(current.state.phase.kind).toBe('RESOLVING');

    const comboIndices: number[] = [];
    let countupCount = 0;
    const collect = (events: readonly DomainEvent[]): void => {
      for (const e of events) {
        if (e.type === 'COMBO_RESOLVED') comboIndices.push(e.comboIndex);
        if (e.type === 'UNIT_COUNTUP_STEP') countupCount += 1;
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
    expect(countupCount).toBe(2);
    expect(focusEnemy(current.state).hp).toBeLessThan(focusEnemy(seeded).hp);
  });

  it('6. phase hover tracks hoverAnchor across 2x2 rotation and rotate starts timer from IDLE with null held', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 17);
    const scriptedBoard = boardFromColorGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const seeded = { ...base, board: scriptedBoard };

    // Rotate from IDLE starts timer without sticking an orb to the cursor.
    const rotatedFromIdle = reduce(
      seeded,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    expect(rotatedFromIdle.state.phase.kind).toBe('MOVING');
    if (rotatedFromIdle.state.phase.kind === 'MOVING') {
      expect(rotatedFromIdle.state.phase.held).toBeNull();
    }

    // Grabbing after timer already started keeps remaining time instead of resetting.
    const ticked = reduce(
      rotatedFromIdle.state,
      { type: 'TICK', dtMs: 1200 },
      PROVISIONAL_CONFIG,
    ).state;
    const grabbedAfterRotate = reduce(
      ticked,
      { type: 'GRAB_OR_RELEASE', at: { row: 2, col: 2 } },
      PROVISIONAL_CONFIG,
    ).state;
    expect(grabbedAfterRotate.phase.kind).toBe('MOVING');
    if (grabbedAfterRotate.phase.kind === 'MOVING') {
      expect(grabbedAfterRotate.phase.remainingMs).toBe(PROVISIONAL_CONFIG.turnDurationMs - 1200);
    }

    // Hover tracks hoverAnchor across 2x2 rotation.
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

    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 3 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(res.state.board, { row: 0, col: 3 })?.id).toBe(liftedId);
  });

  it('7. skyfall-off clears gravity-induced matches without recoloring or scoring them', () => {
    const gravityBoard = boardFromColorGrid([
      ['wood', 'light', 'dark', 'heal', 'wood', 'light'],
      ['dark', 'heal', 'wood', 'light', 'dark', 'heal'],
      ['light', 'dark', 'fire', 'wood', 'light', 'dark'],
      ['fire', 'fire', 'water', 'water', 'water', 'light'],
      ['water', 'water', 'water', 'heal', 'wood', 'dark'],
    ]);
    const originalColorsById = new Map(
      gravityBoard.cells.flat().map((orb) => [orb.id, orb.color] as const),
    );
    const clusters = findMatches(gravityBoard);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.color).toBe('water');

    const withSkyfall = refillClearedCells(gravityBoard, clusters, 98765, 100, 'allow');
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 0 })?.color).toBe('fire');
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 1 })?.color).toBe('fire');
    expect(getOrbAt(withSkyfall.board, { row: 4, col: 2 })?.color).toBe('fire');

    const withoutSkyfall = refillClearedCells(
      gravityBoard,
      clusters,
      98765,
      100,
      'clear-without-score',
    );
    for (const orb of withoutSkyfall.board.cells.flat()) {
      const originalColor = originalColorsById.get(orb.id);
      if (originalColor !== undefined) {
        expect(orb.color).toBe(originalColor);
      }
    }
    expect(findMatches(withoutSkyfall.board)).toHaveLength(0);

    const skyfallOffConfig = { ...PROVISIONAL_CONFIG, skyfall: false };
    const base = { ...createInitialState(skyfallOffConfig, 98765), board: gravityBoard };
    const holding = reduce(
      base,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      skyfallOffConfig,
    ).state;
    const moving = reduce(
      holding,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      skyfallOffConfig,
    ).state;
    let current = reduce(
      moving,
      { type: 'TICK', dtMs: skyfallOffConfig.turnDurationMs + 10 },
      skyfallOffConfig,
    );
    let comboEvents = 0;
    const countCombos = (events: readonly DomainEvent[]): void => {
      for (const e of events) {
        if (e.type === 'COMBO_RESOLVED') comboEvents += 1;
      }
    };
    countCombos(current.events);

    for (let i = 0; i < 6 && current.state.phase.kind === 'RESOLVING'; i += 1) {
      current = reduce(
        current.state,
        { type: 'TICK', dtMs: skyfallOffConfig.resolveStepMs },
        skyfallOffConfig,
      );
      countCombos(current.events);
    }

    expect(comboEvents).toBe(1);
    expect(current.state.lastComboCount).toBe(1);
    expect(findMatches(current.state.board)).toHaveLength(0);
  });

  it('P6c1 resumes heart supply after an unsafe slot and still allows a random heart cascade', () => {
    const survivors = [
      makeOrb(1, 'wood'),
      makeOrb(2, 'water', { lockHp: 2, blindTurns: 3 }),
      makeOrb(3, 'light'),
      makeOrb(4, 'dark'),
    ];
    const board: Board = {
      dims: { rows: 2, cols: 4 },
      cells: [survivors, [5, 6, 7, 8].map((id) => makeOrb(id, 'fire'))],
    };
    const clear = findMatches(board);
    // Only the third slot needs a draw. The fourth can safely supply the shortfall.
    const filled = refillClearedCells(board, clear, 42, 9, 'allow', 3);
    expect(filled.board.cells[0]?.map((o) => o.color)).toEqual(['heal', 'heal', 'light', 'heal']);
    expect(filled.rngState).toBe(nextRandom(42).nextState);
    expect(filled.nextOrbSeq).toBe(13);
    expect(filled.board.cells[1]).toEqual(survivors);

    // With seed 4 that draw rolls a heart. Keep the earned cascade and settle it.
    const chain = resolveSkyfallChain(board, clear, 4, 9, 3);
    expect(chain.waves.map((wave) => wave.map((m) => m.color))).toEqual([['fire'], ['heal']]);
    expect(findMatches(chain.board)).toHaveLength(0);
    expect(chain.board.cells[1]).toEqual(survivors);
  });

  it('9. skyfall cascades add combos, settle the board, and reveal each wave board', () => {
    const cascadeBoard = boardFromColorGrid([
      ['fire', 'fire', 'fire', 'water', 'water', 'water'],
      ['wood', 'light', 'dark', 'heal', 'wood', 'light'],
      ['dark', 'heal', 'wood', 'light', 'dark', 'heal'],
      ['light', 'wood', 'heal', 'dark', 'light', 'wood'],
      ['heal', 'dark', 'light', 'wood', 'heal', 'dark'],
    ]);
    const base = createInitialState(PROVISIONAL_CONFIG, 6);
    const state = { ...base, board: cascadeBoard };
    const skyfallOn = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);
    expect(skyfallOn.baseCombos).toBe(3);
    expect(skyfallOn.skyfallWaveReveals?.map((r) => r.lastClusterIndex)).toEqual([1, 2]);
    expect(skyfallOn.skyfallFinalBoard).toBeDefined();
    expect(findMatches(skyfallOn.skyfallFinalBoard ?? state.board)).toHaveLength(0);

    const skyfallOff = computeResolutionPlan(
      state,
      { ...PROVISIONAL_CONFIG, skyfall: false },
      false,
      0,
    );
    expect(skyfallOff.baseCombos).toBe(2);
    expect(skyfallOff.skyfallFinalBoard).toBeUndefined();

    // Tick reveal updates the board after the last cluster of each cascade wave.
    const begun = beginResolving(state, PROVISIONAL_CONFIG, false, 0);
    expect(begun.state.phase.kind).toBe('RESOLVING');
    const begunPlan = begun.state.phase.kind === 'RESOLVING' ? begun.state.phase.plan : null;
    let current = { state: begun.state, events: begun.events };
    let sawWaveBoard = false;
    for (let i = 0; i < 12 && current.state.phase.kind === 'RESOLVING'; i += 1) {
      current = reduce(
        current.state,
        { type: 'TICK', dtMs: PROVISIONAL_CONFIG.resolveStepMs },
        PROVISIONAL_CONFIG,
      );
      if (current.state.board === begunPlan?.skyfallFinalBoard) sawWaveBoard = true;
    }
    expect(sawWaveBoard).toBe(true);
  });

  it('10. emits COUNTUP_FINALE after the last countup step and before packets and damage', () => {
    const noSkyfallConfig = { ...PROVISIONAL_CONFIG, skyfall: false };
    const base = createInitialState(noSkyfallConfig, 7);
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
      noSkyfallConfig,
    ).state;
    const moving = reduce(
      holding,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: false },
      noSkyfallConfig,
    ).state;
    let current = reduce(
      moving,
      { type: 'TICK', dtMs: noSkyfallConfig.turnDurationMs + 10 },
      noSkyfallConfig,
    );
    const types: string[] = current.events.map((e) => e.type);
    for (let i = 0; i < 20 && current.state.phase.kind === 'RESOLVING'; i += 1) {
      current = reduce(
        current.state,
        { type: 'TICK', dtMs: noSkyfallConfig.resolveStepMs },
        noSkyfallConfig,
      );
      types.push(...current.events.map((e) => e.type));
    }
    const finaleIdx = types.indexOf('COUNTUP_FINALE');
    expect(finaleIdx).toBeGreaterThan(0);
    expect(types.slice(0, finaleIdx)).toContain('UNIT_COUNTUP_STEP');
    expect(types.slice(finaleIdx + 1)).toContain('ATTACK_PACKET_RESOLVED');
    expect(types.slice(finaleIdx + 1)).toContain('ENEMY_DAMAGED');
  });

  it('8. finite absorb gimmicks expire across player turns (no permanent softlock)', () => {
    const start = createInitialState(PROVISIONAL_CONFIG, 21, 'combo_absorb');
    expect(focusEnemy(start).gimmicks[0]?.kind).toBe('COMBO_ABSORB');

    let state = start;
    // Complete 3 turns without triggering any combos (grab & release immediately).
    for (let t = 0; t < 3; t += 1) {
      const grabbed = reduce(
        state,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
        PROVISIONAL_CONFIG,
      ).state;
      const moved = reduce(
        grabbed,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      ).state;
      // Release early to resolve with whatever is on board (usually 0 combos).
      let cur = reduce(
        moved,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
        PROVISIONAL_CONFIG,
      );
      for (let i = 0; i < 20 && cur.state.phase.kind !== 'IDLE'; i += 1) {
        if (cur.state.phase.kind === 'VICTORY' || cur.state.phase.kind === 'DEFEAT') break;
        cur = reduce(cur.state, { type: 'TICK', dtMs: 500 }, PROVISIONAL_CONFIG);
      }
      state = cur.state;
    }

    expect(focusEnemy(state).gimmicks.some((g) => g.kind === 'COMBO_ABSORB')).toBe(false);
  });
});
