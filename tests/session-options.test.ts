import { focusEnemy } from '../src/domain/encounter';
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
import {
  DEFAULT_INPUT_STABILITY,
  INPUT_STABILITY_RANGES,
  clampInputStability,
} from '../src/config/input-stability';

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

describe('held move targeting', () => {
  const held = { row: 2, col: 2 };
  const heldCenter = { x: 250, y: 250 };

  it('never selects a diagonal neighbor without Shift even near a cell corner', () => {
    const target = pickHeldMoveTarget(
      held,
      heldCenter.x + 50,
      heldCenter.y - 45,
      BOARD_RECT,
      DIMS_5X6,
      false,
    );
    expect(target).toEqual({ row: 2, col: 3 });

    const rowDominant = pickHeldMoveTarget(
      held,
      heldCenter.x + 45,
      heldCenter.y - 60,
      BOARD_RECT,
      DIMS_5X6,
      false,
    );
    expect(rowDominant).toEqual({ row: 1, col: 2 });
  });

  it('keeps the current axis until the other axis leads by the switch hysteresis', () => {
    const px = heldCenter.x + 45;
    const py = heldCenter.y + 55;
    expect(pickHeldMoveTarget(held, px, py, BOARD_RECT, DIMS_5X6, false, 'col')).toEqual({
      row: 2,
      col: 3,
    });
    expect(pickHeldMoveTarget(held, px, py, BOARD_RECT, DIMS_5X6, false, 'row')).toEqual({
      row: 3,
      col: 2,
    });
  });

  it('ignores small moves below the 0.4-cell threshold', () => {
    expect(
      pickHeldMoveTarget(held, heldCenter.x + 35, heldCenter.y, BOARD_RECT, DIMS_5X6, false),
    ).toEqual(held);
  });

  it('ignores orthogonal travel while Shift diagonal snap is held', () => {
    const target = pickHeldMoveTarget(
      held,
      heldCenter.x + 50,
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
      heldCenter.x + 45,
      heldCenter.y - 45,
      BOARD_RECT,
      DIMS_5X6,
      true,
    );
    expect(target).toEqual({ row: 1, col: 3 });
  });

  it('walks far targets diagonally only with Shift and orthogonally otherwise', () => {
    expect(stepTowardPreferringDiagonal(held, { row: 0, col: 4 }, true)).toEqual([
      { row: 1, col: 3 },
      { row: 0, col: 4 },
    ]);
    expect(stepTowardPreferringDiagonal(held, { row: 0, col: 4 }, false)).toEqual([
      { row: 2, col: 3 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 0, col: 4 },
    ]);
  });

  it('does not flip back while the pointer keeps moving past the early step threshold', () => {
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 45,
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
    expect(guard).not.toBeNull();
  });

  it('allows returning only after retreating 0.25 cells toward the previous cell center', () => {
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 45,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      null,
    );
    expect(first.target).toEqual({ row: 2, col: 3 });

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
      heldCenter.x + 15,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      jitter.guard,
    );
    expect(back.target).toEqual(held);
  });

  it('applies custom slider stability settings to step, axis switch, and reverse guard', () => {
    const tightStep = { ...DEFAULT_INPUT_STABILITY, axisStepRatio: 0.2 };
    expect(
      pickHeldMoveTarget(
        held,
        heldCenter.x + 25,
        heldCenter.y,
        BOARD_RECT,
        DIMS_5X6,
        false,
        null,
        tightStep,
      ),
    ).toEqual({ row: 2, col: 3 });

    const wideStep = { ...DEFAULT_INPUT_STABILITY, axisStepRatio: 0.6 };
    expect(
      pickHeldMoveTarget(
        held,
        heldCenter.x + 45,
        heldCenter.y,
        BOARD_RECT,
        DIMS_5X6,
        false,
        null,
        wideStep,
      ),
    ).toEqual(held);

    const noSwitchLead = { ...DEFAULT_INPUT_STABILITY, axisSwitchHysteresisRatio: 0 };
    expect(
      pickHeldMoveTarget(
        held,
        heldCenter.x + 45,
        heldCenter.y + 46,
        BOARD_RECT,
        DIMS_5X6,
        false,
        'col',
        noSwitchLead,
      ),
    ).toEqual({ row: 3, col: 2 });

    const noReverseGuard = { ...DEFAULT_INPUT_STABILITY, reverseHysteresisRatio: 0 };
    const first = resolveHeldMoveTarget(
      held,
      heldCenter.x + 45,
      heldCenter.y,
      BOARD_RECT,
      DIMS_5X6,
      false,
      null,
      noReverseGuard,
    );
    expect(first.target).toEqual({ row: 2, col: 3 });
    expect(
      resolveHeldMoveTarget(
        first.target,
        heldCenter.x + 45,
        heldCenter.y,
        BOARD_RECT,
        DIMS_5X6,
        false,
        first.guard,
        noReverseGuard,
      ).target,
    ).toEqual(held);
  });

  it('clamps stability slider values into their ranges and rounds to the step', () => {
    const low = clampInputStability({
      axisStepRatio: 0.01,
      reverseHysteresisRatio: -1,
      axisSwitchHysteresisRatio: Number.NaN,
    });
    expect(low).toEqual({
      axisStepRatio: INPUT_STABILITY_RANGES.axisStepRatio.min,
      reverseHysteresisRatio: INPUT_STABILITY_RANGES.reverseHysteresisRatio.min,
      axisSwitchHysteresisRatio: DEFAULT_INPUT_STABILITY.axisSwitchHysteresisRatio,
    });
    expect(clampInputStability({ axisStepRatio: 0.47 }).axisStepRatio).toBe(0.45);
    expect(clampInputStability({ axisStepRatio: 99 }).axisStepRatio).toBe(0.6);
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
      expect(focusEnemy(built.state).gimmicks).toHaveLength(drill.gimmicks.length);
      if (drill.group === 'board') {
        expect(drill.hazards.length).toBeGreaterThan(0);
        expect(focusEnemy(built.state).gimmicks).toHaveLength(0);
      } else {
        expect(drill.hazards).toHaveLength(0);
        expect(focusEnemy(built.state).gimmicks.length).toBeGreaterThan(0);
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
