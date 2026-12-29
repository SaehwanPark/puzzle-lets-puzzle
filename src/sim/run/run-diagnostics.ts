import type { RunConfig } from '../../domain/run/run-types';
import type { BalanceThresholds, ExecutionProfile } from '../types';
import type {
  PolicyProfileStats,
  RunDeadUnitDiagnostic,
  RunFloorBattleDiagnostic,
  RunPolicyId,
  RunRecord,
  RunScenarioBookmark,
} from './run-policy-types';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function computePolicyProfileStats(
  runs: readonly RunRecord[],
  policyIds: readonly RunPolicyId[],
  profiles: readonly ExecutionProfile[],
): PolicyProfileStats[] {
  const rows: PolicyProfileStats[] = [];
  for (const runPolicyId of policyIds) {
    for (const battleProfile of profiles) {
      const sub = runs.filter(
        (r) => r.runPolicyId === runPolicyId && r.battleProfile === battleProfile,
      );
      if (sub.length === 0) continue;
      const cleared = sub.filter((r) => r.outcome === 'RUN_VICTORY');
      const defeats = sub.filter((r) => r.outcome === 'RUN_DEFEAT');
      const softLocks = sub.filter((r) => r.softLockCount > 0);
      const earlyDeaths = sub.filter((r) => r.earlyDeathCount > 0);
      rows.push({
        runPolicyId,
        battleProfile,
        totalRuns: sub.length,
        clearedRuns: cleared.length,
        clearRate: round3(cleared.length / sub.length),
        defeatRuns: defeats.length,
        softLockRuns: softLocks.length,
        earlyDeathRuns: earlyDeaths.length,
        avgTotalTurnsAll: round2(sub.reduce((s, r) => s + r.totalTurns, 0) / sub.length),
        avgTotalTurnsCleared:
          cleared.length > 0
            ? round2(cleared.reduce((s, r) => s + r.totalTurns, 0) / cleared.length)
            : null,
        avgSwaps: round2(sub.reduce((s, r) => s + r.totalSwaps, 0) / sub.length),
        avgFinalHpCleared:
          cleared.length > 0
            ? round2(cleared.reduce((s, r) => s + r.finalHp, 0) / cleared.length)
            : null,
      });
    }
  }
  return rows;
}

export function computeBattleFloorDiagnostic(
  runs: readonly RunRecord[],
  thresholds: BalanceThresholds,
): RunFloorBattleDiagnostic {
  let totalTurns = 0;
  let floorCollapseTurns = 0;
  let floor3PlusTotalTurns = 0;
  let floor3PlusCollapseTurns = 0;
  let minLeaderMultiplier = Infinity;

  for (const run of runs) {
    for (const floor of run.floors) {
      for (const turn of floor.turns) {
        totalTurns += 1;
        if (turn.leaderMultiplier < minLeaderMultiplier) {
          minLeaderMultiplier = turn.leaderMultiplier;
        }
        if (turn.leaderMultiplier <= 1.0) {
          floorCollapseTurns += 1;
        }
        if (turn.baseCombos >= 3) {
          floor3PlusTotalTurns += 1;
          if (turn.leaderMultiplier <= 1.0) {
            floor3PlusCollapseTurns += 1;
          }
        }
      }
    }
  }

  const minMult = Number.isFinite(minLeaderMultiplier) ? round3(minLeaderMultiplier) : null;
  return {
    totalTurns,
    minLeaderMultiplier: minMult,
    floorCollapseTurns,
    floorCollapseRate: totalTurns > 0 ? round3(floorCollapseTurns / totalTurns) : 0,
    floor3PlusTotalTurns,
    floor3PlusCollapseTurns,
    floor3PlusCollapseRate:
      floor3PlusTotalTurns > 0 ? round3(floor3PlusCollapseTurns / floor3PlusTotalTurns) : 0,
    minFloorMultThreshold: thresholds.minFloorMultiplier,
    floorMultPassed: minMult !== null ? minMult >= thresholds.minFloorMultiplier : true,
  };
}

export function computeDeadUnitDiagnostic(
  runs: readonly RunRecord[],
  runConfig: RunConfig,
): RunDeadUnitDiagnostic {
  const poolUnitIds = runConfig.unitPool.map((u) => u.id);
  const scoutRuns = runs.filter((r) => r.runPolicyId === 'SCOUT_COUNTER_SWAP');
  const drafted = new Set<string>();
  const deployed = new Set<string>();

  for (const r of scoutRuns) {
    for (const id of r.draftHistory) drafted.add(id);
    for (const id of r.deployedUnitIds) deployed.add(id);
  }

  const starterIds = new Set(runConfig.startingActiveUnitIds);
  const draftablePool = poolUnitIds.filter((id) => !starterIds.has(id));
  return {
    poolUnitIds,
    scoutDraftedUnitIds: [...drafted],
    scoutDeployedUnitIds: [...deployed],
    neverDraftedUnitIds: draftablePool.filter((id) => !drafted.has(id)),
    neverDeployedUnitIds: poolUnitIds.filter((id) => !deployed.has(id)),
  };
}

export function rankVulnerableBookmarks(
  runs: readonly RunRecord[],
  limit = 5,
): RunScenarioBookmark[] {
  const severity = (r: RunRecord): number => {
    if (r.softLockCount > 0) return 0;
    if (r.earlyDeathCount > 0) return 1;
    if (r.outcome === 'RUN_DEFEAT') return 2;
    return 3;
  };

  const sorted = [...runs].sort((a, b) => {
    const sa = severity(a);
    const sb = severity(b);
    if (sa !== sb) return sa - sb;
    if (a.minHpRatio !== b.minHpRatio) return a.minHpRatio - b.minHpRatio;
    if (a.totalTurns !== b.totalTurns) return b.totalTurns - a.totalTurns;
    return a.runId.localeCompare(b.runId);
  });

  const picked: RunScenarioBookmark[] = [];
  const seenPolicyFloor = new Set<string>();

  const pushRun = (r: RunRecord): void => {
    const targetFloor =
      r.outcome === 'RUN_DEFEAT' || r.outcome === 'SOFT_LOCK'
        ? r.reachedFloorNumber
        : r.lowestHpFloorNumber;
    const snap = r.scoutSnapshots.find((s) => s.floorNumber === targetFloor);
    const entryHp = snap?.playerHp ?? r.finalHp;
    const reason =
      r.softLockCount > 0
        ? `${r.reachedFloorNumber}F 소프트락(${r.totalTurns}T)`
        : r.outcome === 'RUN_DEFEAT'
          ? `${r.reachedFloorNumber}F 패배(${r.totalTurns}T)`
          : `${targetFloor}F 전투 중 최저 HP ${Math.round(r.minHpRatio * 100)}% (진입 ${entryHp}/${r.maxHp}, 총 ${r.totalTurns}T)`;
    picked.push({
      bookmarkId: `${r.runId}__F${targetFloor}`,
      label: `${r.runPolicyId} · ${r.battleProfile} · ${targetFloor}F (seed ${r.seed})`,
      seed: r.seed,
      runPolicyId: r.runPolicyId,
      battleProfile: r.battleProfile,
      targetFloor,
      outcome: r.outcome,
      reason,
      reachedFloorNumber: r.reachedFloorNumber,
      targetFloorHp: snap?.playerHp ?? r.finalHp,
      maxHp: r.maxHp,
      totalTurns: r.totalTurns,
    });
  };

  for (const r of sorted) {
    const targetFloor =
      r.outcome === 'RUN_DEFEAT' || r.outcome === 'SOFT_LOCK'
        ? r.reachedFloorNumber
        : r.lowestHpFloorNumber;
    const key = `${r.runPolicyId}__${r.battleProfile}__F${targetFloor}`;
    if (seenPolicyFloor.has(key)) continue;
    seenPolicyFloor.add(key);
    pushRun(r);
    if (picked.length >= limit) return picked;
  }

  for (const r of sorted) {
    const dup = picked.some(
      (p) =>
        p.seed === r.seed &&
        p.runPolicyId === r.runPolicyId &&
        p.battleProfile === r.battleProfile,
    );
    if (dup) continue;
    pushRun(r);
    if (picked.length >= limit) break;
  }
  return picked;
}
