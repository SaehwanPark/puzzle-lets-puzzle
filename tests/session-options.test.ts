import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BOARD_PRESET,
  DEFAULT_DIFFICULTY,
  PROVISIONAL_CONFIG,
  PROVISIONAL_ENEMY_PRESETS,
  PROVISIONAL_RUN_CONFIG,
  createTutorialBattleState,
  projectFloorForDifficulty,
  projectRunConfigForDifficulty,
  tutorialCounterSucceeded,
  withBoardPreset,
} from '../src/config/provisional';
import { TUTORIAL_DRILLS } from '../src/config/tutorial';
import { detectShapes } from '../src/domain/shapes';
import { createInitialState } from '../src/domain/reducer';
import type { HazardSpec } from '../src/domain/types';
import {
  pickHeldMoveTarget,
  resolveHeldMoveTarget,
  stepTowardPreferringDiagonal,
} from '../src/adapters/input/heldMoveTarget';

const BOARD_RECT = { x: 0, y: 0, width: 600, height: 500, cellSize: 100 };
const DIMS_5X6 = { rows: 5, cols: 6 };

function hazardKinds(specs: readonly HazardSpec[] | undefined): readonly string[] {
  return [...new Set((specs ?? []).map((spec) => spec.kind))].sort();
}

describe('session difficulty and board presets', () => {
  it('defaults to hard and 5x6, and can project a 6x7 board without changing sim config', () => {
    expect(DEFAULT_DIFFICULTY).toBe('hard');
    expect(DEFAULT_BOARD_PRESET).toBe('5x6');
    expect(PROVISIONAL_CONFIG.board).toEqual({ rows: 5, cols: 6 });
    expect(withBoardPreset(PROVISIONAL_CONFIG, '5x6')).toBe(PROVISIONAL_CONFIG);
    expect(withBoardPreset(PROVISIONAL_CONFIG, '6x7').board).toEqual({ rows: 6, cols: 7 });
    expect(createInitialState(withBoardPreset(PROVISIONAL_CONFIG, '6x7'), 4242).board.dims).toEqual(
      {
        rows: 6,
        cols: 7,
      },
    );
  });

  it('strips gimmicks on easy and keeps 15F attribute/name phase change', () => {
    const projected = projectRunConfigForDifficulty(
      PROVISIONAL_RUN_CONFIG,
      'easy',
      PROVISIONAL_ENEMY_PRESETS,
    );
    for (const floor of projected.floors) {
      expect(floor.enemyGimmicksOverride).toEqual([]);
      expect(floor.initialHazardsOverride).toEqual([]);
      expect(floor.hazardScriptOverride).toEqual([]);
    }
    const floor15 = projected.floors.find((floor) => floor.floorNumber === 15);
    expect(floor15?.phaseTransitionOverride?.attrChange).toBe('dark');
    expect(floor15?.phaseTransitionOverride?.nameChange).toBe('천칭 최종체 (암)');
    expect(floor15?.phaseTransitionOverride?.gimmicksReplace).toEqual([]);
    expect(floor15?.phaseTransitionOverride?.hazardSpecs).toEqual([]);
  });

  it('keeps one normal gimmick on 6-10F and leaves 11-15F unchanged', () => {
    const floor6Source = PROVISIONAL_RUN_CONFIG.floors[5];
    const floor7Source = PROVISIONAL_RUN_CONFIG.floors[6];
    const floor9Source = PROVISIONAL_RUN_CONFIG.floors[8];
    const floor10Source = PROVISIONAL_RUN_CONFIG.floors[9];
    const floor12 = PROVISIONAL_RUN_CONFIG.floors[11];
    if (!floor6Source || !floor7Source || !floor9Source || !floor10Source || !floor12) {
      throw new Error('Expected provisional floors 6, 7, 9, 10, and 12.');
    }
    const floor6 = projectFloorForDifficulty(floor6Source, 'normal', PROVISIONAL_ENEMY_PRESETS);
    expect(hazardKinds(floor6.initialHazardsOverride)).toEqual(['lock']);
    expect(floor6.enemyGimmicksOverride).toEqual([]);

    const floor7 = projectFloorForDifficulty(floor7Source, 'normal', PROVISIONAL_ENEMY_PRESETS);
    expect(floor7.enemyGimmicksOverride?.map((gimmick) => gimmick.kind)).toEqual(['DAMAGE_VOID']);
    expect(floor7.initialHazardsOverride).toEqual([]);

    const floor9 = projectFloorForDifficulty(floor9Source, 'normal', PROVISIONAL_ENEMY_PRESETS);
    expect(hazardKinds(floor9.initialHazardsOverride)).toEqual(['tape']);
    expect(floor9.enemyGimmicksOverride).toEqual([]);

    const floor10 = projectFloorForDifficulty(floor10Source, 'normal', PROVISIONAL_ENEMY_PRESETS);
    expect(floor10.enemyGimmicksOverride?.map((gimmick) => gimmick.kind)).toEqual(['RESOLVE']);

    expect(projectFloorForDifficulty(floor12, 'normal', PROVISIONAL_ENEMY_PRESETS)).toBe(floor12);
    expect(projectFloorForDifficulty(floor12, 'hard', PROVISIONAL_ENEMY_PRESETS)).toBe(floor12);
  });

  it('requires a full current column for vertical heal on 6x7', () => {
    const cells = [
      { row: 0, col: 0 },
      { row: 1, col: 0 },
      { row: 2, col: 0 },
      { row: 3, col: 0 },
      { row: 4, col: 0 },
    ];
    expect(detectShapes({ color: 'heal', cells }, { rows: 5, cols: 6 }, 'containment')).toContain(
      'vertical_heal',
    );
    expect(
      detectShapes({ color: 'heal', cells }, { rows: 6, cols: 7 }, 'containment'),
    ).not.toContain('vertical_heal');
    expect(
      detectShapes(
        { color: 'heal', cells: [...cells, { row: 5, col: 0 }] },
        { rows: 6, cols: 7 },
        'containment',
      ),
    ).toContain('vertical_heal');
  });
});

describe('held diagonal targeting', () => {
  const held = { row: 2, col: 2 };
  const heldCenter = { x: 250, y: 250 };

  it('selects a diagonal neighbor from a corner-ward move inside the held cell', () => {
    const target = pickHeldMoveTarget(
      held,
      heldCenter.x + 40,
      heldCenter.y - 40,
      BOARD_RECT,
      DIMS_5X6,
      false,
    );
    expect(target).toEqual({ row: 1, col: 3 });
  });

  it('ignores orthogonal travel while Shift diagonal lock is held', () => {
    const target = pickHeldMoveTarget(
      held,
      heldCenter.x + 40,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      true,
    );
    expect(target).toEqual(held);
  });

  it('accepts a corner-ward Shift move as a diagonal step', () => {
    const target = pickHeldMoveTarget(
      held,
      heldCenter.x + 40,
      heldCenter.y - 40,
      BOARD_RECT,
      DIMS_5X6,
      true,
    );
    expect(target).toEqual({ row: 1, col: 3 });
  });

  it('walks a far target with diagonal steps instead of forcing an orthogonal detour', () => {
    expect(stepTowardPreferringDiagonal(held, { row: 0, col: 4 }, false)).toEqual([
      { row: 1, col: 3 },
      { row: 0, col: 4 },
    ]);
  });

  it('does not flip back while the pointer keeps moving past the early step threshold', () => {
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 30,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      null,
    );
    expect(first.target).toEqual({ row: 2, col: 3 });

    let guard = first.guard;
    let currentHeld = first.target;
    for (const x of [282, 285, 290, 300, 310]) {
      const next = resolveHeldMoveTarget(
        currentHeld,
        x,
        heldCenter.y,
        BOARD_RECT,
        DIMS_5X6,
        false,
        guard,
      );
      expect(next.target).toEqual(currentHeld);
      guard = next.guard;
      currentHeld = next.target;
    }

    const settled = resolveHeldMoveTarget(
      currentHeld,
      heldCenter.x + 75,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      guard,
    );
    expect(settled.guard).toBeNull();
  });

  it('allows returning only after retreating toward the previous cell center', () => {
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 30,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      null,
    );
    const jitter = resolveHeldMoveTarget(
      first.target,
      heldCenter.x + 25,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      first.guard,
    );
    expect(jitter.target).toEqual(first.target);

    const back = resolveHeldMoveTarget(
      first.target,
      heldCenter.x + 10,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      jitter.guard,
    );
    expect(back.target).toEqual(held);
  });

  it('applies the same reverse hysteresis to diagonal corner moves', () => {
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 40,
      heldCenter.y - 40,
      BOARD_RECT,
      DIMS_5X6,
      false,
      null,
    );
    expect(first.target).toEqual({ row: 1, col: 3 });
    const samePointer = resolveHeldMoveTarget(
      first.target,
      heldCenter.x + 40,
      heldCenter.y - 40,
      BOARD_RECT,
      DIMS_5X6,
      false,
      first.guard,
    );
    expect(samePointer.target).toEqual(first.target);
  });
});

describe('tutorial drills', () => {
  it('builds eleven single-gimmick practice boards on the selected dims', () => {
    expect(TUTORIAL_DRILLS).toHaveLength(11);
    const config6x7 = withBoardPreset(PROVISIONAL_CONFIG, '6x7');
    for (const drill of TUTORIAL_DRILLS) {
      const built = createTutorialBattleState(config6x7, drill.id, 4242);
      expect(built.state.board.dims).toEqual({ rows: 6, cols: 7 });
      expect(built.config.turnDurationMs).toBe(PROVISIONAL_CONFIG.turnDurationMs * 2);
      expect(built.state.enemy.gimmicks).toHaveLength(drill.gimmicks.length);
      if (drill.group === 'board') {
        expect(drill.hazards.length).toBeGreaterThan(0);
        expect(built.state.enemy.gimmicks).toHaveLength(0);
      } else {
        expect(drill.hazards).toHaveLength(0);
        expect(built.state.enemy.gimmicks.length).toBeGreaterThan(0);
      }
    }
  });

  it('marks a lock drill clear when a lock breaks', () => {
    const built = createTutorialBattleState(PROVISIONAL_CONFIG, 'lock', 4242);
    expect(
      tutorialCounterSucceeded(
        'lock',
        [{ type: 'LOCK_BROKEN', at: { row: 1, col: 1 } }],
        built.state,
      ),
    ).toBe(true);
    expect(tutorialCounterSucceeded('lock', [], built.state)).toBe(false);
  });
});
