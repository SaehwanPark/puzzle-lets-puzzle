import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  provisionalFloors,
} from '../src/config/provisional';
import { computeResolutionPlan } from '../src/domain/resolution';
import {
  createInitialRunState,
  getUpcomingBossPreview,
  getZoneIndex,
  reduceRun,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';

function forceWinFloor(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase !== 'BATTLE' || state.battle === null) {
    throw new Error(`Expected BATTLE phase, got ${state.phase}`);
  }
  const plan = {
    ...computeResolutionPlan(state.battle, PROVISIONAL_CONFIG, false, 0),
    enemyHpAfter: 0,
    enemyResults: [{ enemyId: focusEnemy(state.battle).id, hpAfter: 0 }],
  };
  const resolving: RunState = {
    ...state,
    battle: {
      ...state.battle,
      encounter: updateTarget(state.battle, { hp: 1 }),
      phase: {
        kind: 'RESOLVING',
        plan,
        revealedCount: 0,
        stepTimerMs: 0,
        cleanFinish: false,
        remainingMsAtEnd: 0,
      },
    },
  };
  return reduceRun(
    resolving,
    { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 100 } },
    runConfig,
    PROVISIONAL_CONFIG,
  ).state;
}

describe('Slice 5a / 6a 15-floor structure & boss evolution contracts', () => {
  it('(1) defines exact 15-floor reward schedule and zone indices', () => {
    expect(provisionalFloors).toHaveLength(15);
    expect(provisionalFloors.map((f) => [f.floorNumber, f.reward.kind, f.badge ?? null])).toEqual([
      [1, 'draft_3', null],
      [2, 'bonus_choice', null],
      [3, 'draft_3', 'mid_boss'],
      [4, 'bonus_choice', null],
      [5, 'evolve_choice', 'boss'],
      [6, 'draft_3', null],
      [7, 'bonus_choice', null],
      [8, 'draft_3', 'mid_boss'],
      [9, 'bonus_choice', null],
      [10, 'evolve_choice', 'boss'],
      [11, 'draft_3', null],
      [12, 'bonus_choice', null],
      [13, 'draft_3', 'mid_boss'],
      [14, 'bonus_choice', null],
      [15, 'none', 'boss'],
    ]);

    expect([1, 2, 3, 4, 5].map((n) => getZoneIndex(n))).toEqual([1, 1, 1, 1, 1]);
    expect([6, 7, 8, 9, 10].map((n) => getZoneIndex(n))).toEqual([2, 2, 2, 2, 2]);
    expect([11, 15].map((n) => getZoneIndex(n))).toEqual([3, 3]);
  });

  it('(2) clears 5F boss into EVOLVE_REWARD and advances to 6F SCOUT after evolution', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    const f5Battle = reduceRun(
      { ...base, floorIndex: 4 },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared5 = forceWinFloor(f5Battle, PROVISIONAL_RUN_CONFIG);
    expect(cleared5.phase).toBe('EVOLVE_REWARD');
    expect(cleared5.floorIndex).toBe(4);

    const targetUnitId = cleared5.roster[0]?.id;
    expect(targetUnitId).toBeDefined();
    if (!targetUnitId) return;

    const evolved = reduceRun(
      cleared5,
      { type: 'PICK_EVOLUTION', unitId: targetUnitId, branch: 'A' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(evolved.state.phase).toBe('SCOUT');
    expect(evolved.state.floorIndex).toBe(5);
    expect(evolved.state.evolvedUnits[targetUnitId]).toBe('A');
    expect(evolved.runEvents.some((e) => e.type === 'UNIT_EVOLVED' && e.floorNumber === 5)).toBe(
      true,
    );
  });

  it('(3) clears 10F boss into EVOLVE_REWARD and advances to 11F SCOUT after evolution', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    const f10Battle = reduceRun(
      { ...base, floorIndex: 9 },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared10 = forceWinFloor(f10Battle, PROVISIONAL_RUN_CONFIG);
    expect(cleared10.phase).toBe('EVOLVE_REWARD');
    expect(cleared10.floorIndex).toBe(9);

    const targetUnitId = cleared10.roster[1]?.id;
    expect(targetUnitId).toBeDefined();
    if (!targetUnitId) return;

    const next = reduceRun(
      cleared10,
      { type: 'PICK_EVOLUTION', unitId: targetUnitId, branch: 'B' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(next.state.phase).toBe('SCOUT');
    expect(next.state.floorIndex).toBe(10);
    expect(next.state.evolvedUnits[targetUnitId]).toBe('B');
    expect(next.runEvents.some((e) => e.type === 'UNIT_EVOLVED' && e.floorNumber === 10)).toBe(
      true,
    );
    expect(next.runEvents.some((e) => e.type === 'RUN_WON')).toBe(false);
  });

  it('(4) finishes synthetic final evolve_choice floor directly in RUN_VICTORY when no unevolved unit remains', () => {
    const tenFloorConfig: RunConfig = {
      ...PROVISIONAL_RUN_CONFIG,
      floors: PROVISIONAL_RUN_CONFIG.floors.slice(0, 10),
    };
    const base = createInitialRunState(tenFloorConfig, PROVISIONAL_CONFIG, 4242);
    const allEvolved = Object.fromEntries(base.roster.map((u) => [u.id, 'A' as const]));
    const f10Battle = reduceRun(
      { ...base, floorIndex: 9, evolvedUnits: allEvolved },
      { type: 'START_FLOOR_BATTLE' },
      tenFloorConfig,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared10 = forceWinFloor(f10Battle, tenFloorConfig);
    expect(cleared10.phase).toBe('RUN_VICTORY');
  });

  it('(5) returns upcoming boss previews exclusively at 3F/4F (5F), 8F/9F (10F), and 13F/14F (15F)', () => {
    const results = provisionalFloors.map((_, idx) => {
      const p = getUpcomingBossPreview(idx, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
      return p ? { bossFloor: p.floor.floorNumber, remaining: p.floorsRemaining } : null;
    });
    expect(results).toEqual([
      null,
      null,
      { bossFloor: 5, remaining: 2 },
      { bossFloor: 5, remaining: 1 },
      null,
      null,
      null,
      { bossFloor: 10, remaining: 2 },
      { bossFloor: 10, remaining: 1 },
      null,
      null,
      null,
      { bossFloor: 15, remaining: 2 },
      { bossFloor: 15, remaining: 1 },
      null,
    ]);
  });
});
