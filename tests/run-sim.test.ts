import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  provisionalUnitPool,
} from '../src/config/provisional';
import { evaluateLeaderTurn } from '../src/domain/leader';
import type { RunConfig } from '../src/domain/run/run-types';
import type { MatchedCluster, OrbColor } from '../src/domain/types';
import { runMultiSeedRunSimulation } from '../src/sim/run/run-aggregate';
import { getRunPolicy } from '../src/sim/run/run-policies';
import { executeSingleRun, replayBookmarkToScout } from '../src/sim/run/run-runner';

function makeMatch3Cluster(color: OrbColor, index: number): MatchedCluster {
  return {
    color,
    cells: [
      { row: index, col: 0 },
      { row: index, col: 1 },
      { row: index, col: 2 },
    ],
    shapes: [],
  };
}

describe('Slice 3b-2 run simulation contracts', () => {
  it('(1) determinism: identical seed and policy produce identical run outcome, turns, HP, and draft history', () => {
    const policy = getRunPolicy('SCOUT_COUNTER_SWAP');
    const first = executeSingleRun(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
      seed: 4242,
      policy,
      battleProfile: 'SKILLED',
      maxTurnsPerFloor: PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
    }).record;
    const second = executeSingleRun(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
      seed: 4242,
      policy,
      battleProfile: 'SKILLED',
      maxTurnsPerFloor: PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
    }).record;

    expect(second.outcome).toBe(first.outcome);
    expect(second.floors.map((f) => f.turnsPlayed)).toEqual(first.floors.map((f) => f.turnsPlayed));
    expect(second.finalHp).toBe(first.finalHp);
    expect(second.draftHistory).toEqual(first.draftHistory);
    expect(second.bonusHistory).toEqual(first.bonusHistory);
    expect(second.intents).toEqual(first.intents);
  });

  it('(2) negative contract: impossible 5F boss HP and permanent void force hard gate FAIL', () => {
    const brokenFloors = PROVISIONAL_RUN_CONFIG.floors.map((floor, idx, arr) =>
      idx === arr.length - 1
        ? {
            ...floor,
            enemyMaxHp: 999_999_999,
            enemyGimmicksOverride: [
              { kind: 'DAMAGE_VOID' as const, threshold: 1, remainingTurns: null },
            ],
          }
        : floor,
    );
    const brokenRunConfig: RunConfig = {
      ...PROVISIONAL_RUN_CONFIG,
      floors: brokenFloors,
    };

    const report = runMultiSeedRunSimulation(brokenRunConfig, PROVISIONAL_CONFIG, {
      seeds: [4242],
      policyIds: ['WORST_DRAFT_NO_COUNTER', 'SCOUT_COUNTER_SWAP'],
      battleProfiles: ['SKILLED'],
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    });

    expect(report.summary.hardGatesPassed).toBe(false);
    expect(report.summary.softLockCount > 0 || report.summary.worstDraftSkilledClearRate < 1).toBe(
      true,
    );
    const worstGate = report.summary.hardGates.find((g) => g.id === 'worst-draft-clearable');
    const softLockGate = report.summary.hardGates.find((g) => g.id === 'no-soft-lock');
    expect(worstGate?.passed).toBe(false);
    expect(softLockGate?.passed).toBe(false);
  });

  it('(3) bookmark replay match: replaying to targetFloor SCOUT matches original snapshot exactly', () => {
    const report = runMultiSeedRunSimulation(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
      seeds: [4242, 7777],
      battleProfiles: ['BASELINE', 'SKILLED'],
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    });

    expect(report.topVulnerableBookmarks.length).toBeGreaterThanOrEqual(3);
    for (const bookmark of report.topVulnerableBookmarks) {
      const originalRun = report.runs.find(
        (r) =>
          r.seed === bookmark.seed &&
          r.runPolicyId === bookmark.runPolicyId &&
          r.battleProfile === bookmark.battleProfile,
      );
      expect(originalRun).toBeDefined();
      const expectedSnap = originalRun?.scoutSnapshots.find(
        (s) => s.floorNumber === bookmark.targetFloor,
      );
      expect(expectedSnap).toBeDefined();

      const replayed = replayBookmarkToScout(
        bookmark,
        PROVISIONAL_RUN_CONFIG,
        PROVISIONAL_CONFIG,
        PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
      );
      expect(replayed.state.phase).toBe('SCOUT');
      expect(replayed.state.floorIndex).toBe(expectedSnap?.floorIndex);
      expect(replayed.state.playerHp).toBe(expectedSnap?.playerHp);
      expect(replayed.state.roster.map((u) => u.id)).toEqual(expectedSnap?.rosterIds);
      expect(replayed.state.activeUnitIds).toEqual(expectedSnap?.activeUnitIds);
      expect(replayed.state.benchUnitIds).toEqual(expectedSnap?.benchUnitIds);
      expect(replayed.state.runModifiers).toEqual(expectedSnap?.runModifiers);
      expect(replayed.state.restedUnitIds).toEqual(expectedSnap?.restedUnitIds);
      expect(replayed.state.unitCooldowns).toEqual(expectedSnap?.unitCooldowns);
    }
  });

  it('(4) Slice 5b invariant: all 16 units guarantee leader multiplier >= 1.8x on 3+ combo standard inputs', () => {
    /**
     * Standard 3-combo input matrix (no special shapes, no active skill):
     * - 3-color + heal: fire×3, water×3, heal×3
     * - 3-color attack only: fire×3, water×3, wood×3
     * - 2-color attack only: fire×3, fire×3, water×3
     * - 1-color (mono, no heal): fire×3, fire×3, fire×3
     */
    const standardInputs: readonly {
      readonly label: string;
      readonly clusters: readonly MatchedCluster[];
    }[] = [
      {
        label: '3색+회복 3콤보',
        clusters: [
          makeMatch3Cluster('fire', 0),
          makeMatch3Cluster('water', 1),
          makeMatch3Cluster('heal', 2),
        ],
      },
      {
        label: '공격 3색 3콤보 (회복 없음)',
        clusters: [
          makeMatch3Cluster('fire', 0),
          makeMatch3Cluster('water', 1),
          makeMatch3Cluster('wood', 2),
        ],
      },
      {
        label: '2색 3콤보 (회복 없음)',
        clusters: [
          makeMatch3Cluster('fire', 0),
          makeMatch3Cluster('fire', 1),
          makeMatch3Cluster('water', 2),
        ],
      },
      {
        label: '단색 3콤보 (회복 없음)',
        clusters: [
          makeMatch3Cluster('fire', 0),
          makeMatch3Cluster('fire', 1),
          makeMatch3Cluster('fire', 2),
        ],
      },
    ];

    expect(provisionalUnitPool).toHaveLength(16);
    for (const unit of provisionalUnitPool) {
      expect(unit.leaderSkill).not.toBeNull();
      for (const input of standardInputs) {
        const res = evaluateLeaderTurn(unit, input.clusters, false, PROVISIONAL_CONFIG);
        expect(
          res.atkMultiplier,
          `${unit.id} failed >= 1.8x on ${input.label} (got ${res.atkMultiplier}x)`,
        ).toBeGreaterThanOrEqual(1.8);
        expect(res.triggeredTier).not.toBe('none');
      }
    }
  });
});
