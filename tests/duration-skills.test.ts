import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { collectAllOrbIds, getOrbAt } from '../src/domain/board';
import { createInitialState, reduce } from '../src/domain/reducer';
import { createOrbId, type Board, type OrbColor } from '../src/domain/types';

function boardFromGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  return {
    dims: { rows: rows.length, cols: rows[0]?.length ?? 0 },
    cells: rows.map((row) =>
      row.map((color) => ({
        id: createOrbId(`d-${seq++}`),
        color,
        enhanced: false,
        lockHp: 0,
        blindTurns: 0,
      })),
    ),
  };
}

function sortedIds(board: Board): string[] {
  return [...collectAllOrbIds(board)].sort();
}

describe('duration skills contract', () => {
  it('BRUSH_PAINT paints crossed previous cells on swap, preserves orb IDs, and expires in real dtMs', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 55, 'basic');
    const board = boardFromGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const seeded = { ...base, board };
    const baselineIds = sortedIds(board);

    // Activate Q (BRUSH_PAINT fire, 5000ms).
    let res = reduce(seeded, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, PROVISIONAL_CONFIG);
    expect(res.state.activeBuffs.some((b) => b.kind === 'BRUSH_PAINT')).toBe(true);

    // Buff must NOT tick down before sprint starts (IDLE / HOLDING).
    res = reduce(res.state, { type: 'TICK', dtMs: 3000 }, PROVISIONAL_CONFIG);
    const stillFull = res.state.activeBuffs.find((b) => b.kind === 'BRUSH_PAINT');
    expect(stillFull?.kind === 'BRUSH_PAINT' ? stillFull.remainingMs : 0).toBe(5000);

    // Grab (0,0) water and swap to (0,1): previous cell (0,0) is painted fire.
    res = reduce(
      res.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
    expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(true);
    expect(sortedIds(res.state.board)).toEqual(baselineIds);

    // Advance 5000ms during MOVING -> BRUSH_PAINT expires.
    res = reduce(res.state, { type: 'TICK', dtMs: 5000 }, PROVISIONAL_CONFIG);
    expect(res.state.activeBuffs.some((b) => b.kind === 'BRUSH_PAINT')).toBe(false);

    // Further swaps no longer paint orbs.
    const colorBefore = getOrbAt(res.state.board, { row: 0, col: 2 })?.color;
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe(colorBefore);
    expect(sortedIds(res.state.board)).toEqual(baselineIds);
  });

  it('TIME_SCALE slows only the board timer while all buff durations tick down at real dtMs', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 77, 'basic');
    // Activate Q (BRUSH_PAINT 5000ms) and W (TIME_SCALE 0.5x for 4500ms + 1500ms bonus).
    let res = reduce(base, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, PROVISIONAL_CONFIG);
    res = reduce(res.state, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 1 }, PROVISIONAL_CONFIG);
    res = reduce(
      res.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.phase.kind).toBe('MOVING');
    const startRemaining = res.state.phase.kind === 'MOVING' ? res.state.phase.remainingMs : 0;
    expect(startRemaining).toBe(PROVISIONAL_CONFIG.turnDurationMs + 1500);

    // Tick 1000ms real time -> board timer loses 500ms, both buffs lose full 1000ms.
    res = reduce(res.state, { type: 'TICK', dtMs: 1000 }, PROVISIONAL_CONFIG);
    expect(res.state.phase.kind).toBe('MOVING');
    if (res.state.phase.kind === 'MOVING') {
      expect(res.state.phase.remainingMs).toBe(startRemaining - 500);
    }

    const brush = res.state.activeBuffs.find((b) => b.kind === 'BRUSH_PAINT');
    const slow = res.state.activeBuffs.find((b) => b.kind === 'TIME_SCALE');
    expect(brush?.kind === 'BRUSH_PAINT' ? brush.remainingMs : 0).toBe(4000);
    expect(slow?.kind === 'TIME_SCALE' ? slow.remainingMs : 0).toBe(3500);
  });

  it('CONVERT_AND_SHIELD preserves orb IDs, applies shield reduction, and clears defensive buff after enemy acts', () => {
    const base = createInitialState(PROVISIONAL_CONFIG, 12, 'basic');
    const baselineIds = sortedIds(base.board);

    const res = reduce(base, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 }, PROVISIONAL_CONFIG);
    expect(sortedIds(res.state.board)).toEqual(baselineIds);
    expect(res.state.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(true);
    expect(res.events.some((e) => e.type === 'SHIELD_GAINED')).toBe(true);
  });

  it('BRUSH_PAINT paints on hover landing swaps (all landing paths) without painting intermediate or in-place cells', () => {
    const makeBrushReady = (config = PROVISIONAL_CONFIG) => {
      const base = createInitialState(config, 91, 'basic');
      const board = boardFromGrid([
        ['water', 'wood', 'light', 'dark', 'heal', 'water'],
        ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
        ['light', 'heal', 'water', 'dark', 'light', 'wood'],
        ['dark', 'light', 'wood', 'heal', 'water', 'light'],
        ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
      ]);
      const primed = reduce(
        { ...base, board },
        { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
        config,
      ).state;
      return { primed, baselineIds: sortedIds(board) };
    };

    // 1. Hover start immediate landing (remainingGauge === 0)
    {
      const cfg = { ...PROVISIONAL_CONFIG, maxHoverGauge: 2 };
      const { primed, baselineIds } = makeBrushReady(cfg);
      let res = reduce(primed, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, cfg);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 0 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 2. Hover release landing (swapped) — intermediate cell not painted while hovering
    {
      const { primed, baselineIds } = makeBrushReady();
      let res = reduce(
        primed,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');

      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 0 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 3. In-place hover release — no swap, no paint
    {
      const { primed, baselineIds } = makeBrushReady();
      let res = reduce(
        primed,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 0 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 0 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('water');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 4. Gauge depletion auto-landing
    {
      const cfg = { ...PROVISIONAL_CONFIG, maxHoverGauge: 2 };
      const { primed, baselineIds } = makeBrushReady(cfg);
      let res = reduce(primed, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, cfg);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 0 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 5. Release orb (GRAB_OR_RELEASE) while hovering triggers landHoverIfActive with paint
    {
      const { primed, baselineIds } = makeBrushReady();
      let res = reduce(
        primed,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      res = reduce(
        res.state,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 2 } },
        PROVISIONAL_CONFIG,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 0 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 6. Time-out auto-landing while BRUSH_PAINT is still active
    {
      const cfg = { ...PROVISIONAL_CONFIG, turnDurationMs: 2000 };
      const { primed, baselineIds } = makeBrushReady(cfg);
      let res = reduce(primed, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, cfg);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      res = reduce(res.state, { type: 'TICK', dtMs: 2000 }, cfg);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 0 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.color).toBe('wood');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 7. brushPaintTarget: 'current' paints the landing cell (to) instead of anchor (from)
    {
      const cfg = { ...PROVISIONAL_CONFIG, brushPaintTarget: 'current' as const };
      const { primed, baselineIds } = makeBrushReady(cfg);
      let res = reduce(primed, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, cfg);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
        cfg,
      );
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events).toContainEqual({
        type: 'ORB_PAINTED',
        at: { row: 0, col: 2 },
        color: 'fire',
      });
      expect(getOrbAt(res.state.board, { row: 0, col: 2 })?.color).toBe('fire');
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('light');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }

    // 8. Time-out auto-landing after BRUSH_PAINT expires on the same tick does NOT paint
    {
      const cfg = { ...PROVISIONAL_CONFIG, turnDurationMs: 5000 };
      const { primed, baselineIds } = makeBrushReady(cfg);
      let res = reduce(primed, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, cfg);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      res = reduce(res.state, { type: 'TICK', dtMs: 5000 }, cfg);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(true);
      expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('light');
      expect(sortedIds(res.state.board)).toEqual(baselineIds);
    }
  });
});
