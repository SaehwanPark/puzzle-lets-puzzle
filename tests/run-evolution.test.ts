import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  provisionalUnitEvolutions,
  provisionalUnitPool,
} from '../src/config/provisional';
import { evaluateLeaderTurn } from '../src/domain/leader';
import { computeResolutionPlan } from '../src/domain/resolution';
import { getEligibleEvolutionUnitIds, resolveEvolvedUnit } from '../src/domain/run/run-evolution';
import {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';
import type { MatchedCluster, OrbColor } from '../src/domain/types';
import { runMultiSeedRunSimulation } from '../src/sim/run/run-aggregate';
import { replayBookmarkToScout } from '../src/sim/run/run-runner';

function match3(color: OrbColor, row: number): MatchedCluster {
  return {
    color,
    cells: [
      { row, col: 0 },
      { row, col: 1 },
      { row, col: 2 },
    ],
    shapes: [],
  };
}

/** Exact 4 standard 3-combo inputs reused from tests/run-sim.test.ts. */
const STANDARD_3_COMBO_INPUTS: readonly {
  readonly label: string;
  readonly clusters: readonly MatchedCluster[];
}[] = [
  { label: '3색+회복 3콤보', clusters: [match3('fire', 0), match3('water', 1), match3('heal', 2)] },
  {
    label: '공격 3색 3콤보 (회복 없음)',
    clusters: [match3('fire', 0), match3('water', 1), match3('wood', 2)],
  },
  {
    label: '2색 3콤보 (회복 없음)',
    clusters: [match3('fire', 0), match3('fire', 1), match3('water', 2)],
  },
  {
    label: '단색 3콤보 (회복 없음)',
    clusters: [match3('fire', 0), match3('fire', 1), match3('fire', 2)],
  },
];

function forceWin(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase !== 'BATTLE' || state.battle === null)
    throw new Error(`Bad phase ${state.phase}`);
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

describe('Slice 3d unit evolution branching contracts', () => {
  it('(1) immutability, duplicate/invalid rejection, battle snapshot injection, and RESTART_RUN reset', () => {
    const baseUnit = provisionalUnitPool[0];
    if (!baseUnit) throw new Error('Missing starter unit');
    const baseSnapshot = structuredClone(baseUnit);

    const evolvedB = resolveEvolvedUnit(baseUnit, 'B', provisionalUnitEvolutions);
    expect(evolvedB).not.toBe(baseUnit);
    expect(baseUnit).toEqual(baseSnapshot);
    expect(evolvedB.name).toBe(provisionalUnitEvolutions[baseUnit.id]?.B.title);
    expect(evolvedB.subAttr).toBe('wood');
    expect(evolvedB.leaderSkill?.id).toBe('leader-shape');
    expect(resolveEvolvedUnit(baseUnit, undefined, provisionalUnitEvolutions)).toBe(baseUnit);
    expect(resolveEvolvedUnit(baseUnit, 'A', undefined)).toBe(baseUnit);

    const evolveState: RunState = {
      ...createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242),
      phase: 'EVOLVE_REWARD',
      floorIndex: 4,
      leaderSlotIndex: 0,
    };

    const rejectUnowned = reduceRun(
      evolveState,
      { type: 'PICK_EVOLUTION', unitId: 'proto-void-lancer', branch: 'A' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectUnowned.state).toBe(evolveState);
    expect(rejectUnowned.runEvents).toHaveLength(0);

    const rejectInvalid = reduceRun(
      evolveState,
      { type: 'PICK_EVOLUTION', unitId: baseUnit.id, branch: 'Z' as 'A' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectInvalid.state).toBe(evolveState);

    const picked = reduceRun(
      evolveState,
      { type: 'PICK_EVOLUTION', unitId: baseUnit.id, branch: 'B' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(picked.state.phase).toBe('SCOUT');
    expect(picked.state.floorIndex).toBe(5);
    expect(picked.state.evolvedUnits).toEqual({ [baseUnit.id]: 'B' });
    expect(picked.runEvents).toEqual([
      {
        type: 'UNIT_EVOLVED',
        floorNumber: 5,
        unitId: baseUnit.id,
        branch: 'B',
        evolvedTitle: provisionalUnitEvolutions[baseUnit.id]?.B.title,
      },
    ]);

    const dup = reduceRun(
      { ...picked.state, phase: 'EVOLVE_REWARD', floorIndex: 4 },
      { type: 'PICK_EVOLUTION', unitId: baseUnit.id, branch: 'A' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(dup.state.evolvedUnits).toEqual({ [baseUnit.id]: 'B' });
    expect(dup.runEvents).toHaveLength(0);
    expect(getEligibleEvolutionUnitIds(picked.state, provisionalUnitEvolutions)).not.toContain(
      baseUnit.id,
    );

    const battleCfg = buildFloorBattleConfig(
      picked.state,
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(battleCfg.party[0]?.subAttr).toBe('wood');
    expect(battleCfg.party[0]?.leaderSkill?.id).toBe('leader-shape');
    expect(battleCfg.party[0]?.skill.effect).toEqual({
      kind: 'BRUSH_PAINT',
      targetColor: 'wood',
      durationMs: 6000,
    });
    expect(
      buildFloorBattleState(picked.state, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG).board,
    ).toEqual(
      createFloorScoutPreview(picked.state, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG).board,
    );

    const restarted = reduceRun(
      picked.state,
      { type: 'RESTART_RUN', seed: 1001 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(restarted.evolvedUnits).toEqual({});
    expect(restarted.floorIndex).toBe(0);
  });

  it('(2) all 32 evolved forms (16 units x A/B) maintain leader multiplier >= 1.8x on 4 standard 3-combo inputs', () => {
    expect(provisionalUnitPool).toHaveLength(16);
    let checked = 0;
    for (const unit of provisionalUnitPool) {
      expect(provisionalUnitEvolutions[unit.id]).toBeDefined();
      for (const branch of ['A', 'B'] as const) {
        const evolved = resolveEvolvedUnit(unit, branch, provisionalUnitEvolutions);
        expect(evolved.leaderSkill).not.toBeNull();
        checked += 1;
        for (const input of STANDARD_3_COMBO_INPUTS) {
          const res = evaluateLeaderTurn(evolved, input.clusters, false, PROVISIONAL_CONFIG);
          expect(res.atkMultiplier, `${unit.id}:${branch} ${input.label}`).toBeGreaterThanOrEqual(
            1.8,
          );
          expect(res.triggeredTier).not.toBe('none');
        }
      }
    }
    expect(checked).toBe(32);
  });

  it('(3) bookmark replay to 6F SCOUT restores evolvedUnits matching the original run', () => {
    const report = runMultiSeedRunSimulation(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
      seeds: [4242],
      battleProfiles: ['BASELINE', 'SKILLED'],
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    });
    for (const run of report.runs) {
      const f6 = run.scoutSnapshots.find((s) => s.floorNumber === 6);
      expect(f6).toBeDefined();
      expect(Object.keys(f6?.evolvedUnits ?? {})).toHaveLength(1);
      const replayed = replayBookmarkToScout(
        {
          seed: run.seed,
          runPolicyId: run.runPolicyId,
          battleProfile: run.battleProfile,
          targetFloor: 6,
        },
        PROVISIONAL_RUN_CONFIG,
        PROVISIONAL_CONFIG,
        PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
      );
      expect(replayed.state.phase).toBe('SCOUT');
      expect(replayed.state.evolvedUnits).toEqual(f6?.evolvedUnits);
      expect(replayed.state.activeUnitIds).toEqual(f6?.activeUnitIds);
      expect(replayed.state.playerHp).toBe(f6?.playerHp);
    }
  });

  it('(4) falls back to BONUS_REWARD when clearing a non-final evolve_choice floor with no eligible unevolved units', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 9999);
    const allEvolved = Object.fromEntries(base.roster.map((u) => [u.id, 'A' as const]));
    const f5 = reduceRun(
      { ...base, floorIndex: 4, evolvedUnits: allEvolved },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared = forceWin(f5, PROVISIONAL_RUN_CONFIG);
    expect(cleared.phase).toBe('BONUS_REWARD');
    expect(cleared.pendingBonusOptions.length).toBeGreaterThan(0);
  });
});
