import { getZoneIndex } from '../../domain/run/run-battle-bridge';
import type { RunConfig } from '../../domain/run/run-types';
import type { BalanceThresholds, ExecutionProfile } from '../types';
import type {
  PolicyProfileStats,
  RunDeadUnitDiagnostic,
  RunFloorBattleDiagnostic,
  RunFloorZoneStat,
  RunPolicyId,
  RunRecord,
  RunScenarioBookmark,
  RunUnitSelectionStat,
  RunZoneDifficultySummary,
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
        timeoutRuns: sub.filter((r) => r.outcome === 'TIMEOUT').length,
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

/**
 * Computes offer, pick, and deployment rates across SCOUT_COUNTER_SWAP runs for every unit in the pool
 * so unoffered units can be separated from units that were offered but rejected by policy/balance.
 */
export function computeUnitSelectionStats(
  runs: readonly RunRecord[],
  runConfig: RunConfig,
): RunUnitSelectionStat[] {
  const scoutRuns = runs.filter((r) => r.runPolicyId === 'SCOUT_COUNTER_SWAP');
  const starterIds = new Set(runConfig.startingActiveUnitIds);
  const offered = new Map<string, number>();
  const picked = new Map<string, number>();
  const deployedRuns = new Map<string, number>();
  const deployedFloors = new Map<string, number>();

  for (const r of scoutRuns) {
    for (const id of r.deployedUnitIds) {
      deployedRuns.set(id, (deployedRuns.get(id) ?? 0) + 1);
    }
    for (const fl of r.floors) {
      for (const id of fl.offeredUnitIds) {
        offered.set(id, (offered.get(id) ?? 0) + 1);
      }
      if (fl.draftPickedUnitId) {
        picked.set(fl.draftPickedUnitId, (picked.get(fl.draftPickedUnitId) ?? 0) + 1);
      }
      for (const id of fl.activeUnitIds) {
        deployedFloors.set(id, (deployedFloors.get(id) ?? 0) + 1);
      }
    }
  }

  return runConfig.unitPool.map((unit) => {
    const isStarter = starterIds.has(unit.id);
    const offeredCount = offered.get(unit.id) ?? 0;
    const pickedCount = picked.get(unit.id) ?? 0;
    const deployedRunCount = deployedRuns.get(unit.id) ?? 0;
    const deployedFloorCount = deployedFloors.get(unit.id) ?? 0;
    let status: RunUnitSelectionStat['status'];
    if (isStarter) {
      status = 'starter';
    } else if (deployedRunCount > 0) {
      status = 'active';
    } else if (pickedCount > 0) {
      status = 'picked_not_deployed';
    } else if (offeredCount === 0) {
      status = 'never_offered';
    } else {
      status = 'offered_not_picked';
    }
    return {
      unitId: unit.id,
      name: unit.name,
      roleTag: unit.roleTag,
      isStarter,
      offeredCount,
      pickedCount,
      pickRate: offeredCount > 0 ? round3(pickedCount / offeredCount) : null,
      deployedRunCount,
      deployedFloorCount,
      status,
    };
  });
}

function avgOrNull(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return round2(values.reduce((s, v) => s + v, 0) / values.length);
}

/**
 * Computes per-floor turn/in-battle HP stats and Zone 1 (1-5F) vs Zone 2 (6-10F) vs Zone 3 (11-15F) cliff metrics.
 */
export function computeFloorAndZoneStats(
  runs: readonly RunRecord[],
  runConfig: RunConfig,
): {
  readonly floorStats: RunFloorZoneStat[];
  readonly zoneSummary: RunZoneDifficultySummary;
} {
  const floorStats: RunFloorZoneStat[] = runConfig.floors.map((floor) => {
    const allTurns: number[] = [];
    const scoutTurns: number[] = [];
    const noSwapTurns: number[] = [];
    const worstTurns: number[] = [];
    const minHpRatios: number[] = [];
    let defeatCount = 0;
    let softLockCount = 0;
    let timeoutCount = 0;

    for (const run of runs) {
      const fl = run.floors.find((f) => f.floorNumber === floor.floorNumber);
      if (!fl) continue;
      allTurns.push(fl.turnsPlayed);
      if (run.runPolicyId === 'SCOUT_COUNTER_SWAP') scoutTurns.push(fl.turnsPlayed);
      else if (run.runPolicyId === 'NO_SWAP_PASSIVE') noSwapTurns.push(fl.turnsPlayed);
      else if (run.runPolicyId === 'WORST_DRAFT_NO_COUNTER') worstTurns.push(fl.turnsPlayed);
      const minTurnHp = fl.turns.reduce((m, t) => Math.min(m, t.playerHpAfter), fl.playerHpStart);
      minHpRatios.push(run.maxHp > 0 ? Math.max(0, minTurnHp / run.maxHp) : 0);
      if (fl.outcome === 'DEFEAT') defeatCount += 1;
      if (fl.softLock) softLockCount += 1;
      if (fl.outcome === 'TIMEOUT') timeoutCount += 1;
    }

    return {
      floorNumber: floor.floorNumber,
      zoneIndex: getZoneIndex(floor.floorNumber),
      enemyPresetId: floor.enemyPresetId,
      runCount: allTurns.length,
      avgTurnsAll: avgOrNull(allTurns) ?? 0,
      avgTurnsScout: avgOrNull(scoutTurns),
      avgTurnsNoSwap: avgOrNull(noSwapTurns),
      avgTurnsWorst: avgOrNull(worstTurns),
      avgMinHpRatio:
        minHpRatios.length > 0
          ? round3(minHpRatios.reduce((s, v) => s + v, 0) / minHpRatios.length)
          : 1,
      lowestHpRatio: minHpRatios.length > 0 ? round3(Math.min(...minHpRatios)) : 1,
      defeatCount,
      softLockCount,
      timeoutCount,
    };
  });

  const zoneAvg = (zone: readonly RunFloorZoneStat[]): number =>
    zone.length > 0 ? round2(zone.reduce((s, f) => s + f.avgTurnsAll, 0) / zone.length) : 0;
  const zoneLowestHp = (zone: readonly RunFloorZoneStat[]): number =>
    zone.length > 0 ? round3(Math.min(...zone.map((f) => f.lowestHpRatio))) : 1;

  const zone1 = floorStats.filter((f) => f.zoneIndex === 1 && f.runCount > 0);
  const zone2 = floorStats.filter((f) => f.zoneIndex === 2 && f.runCount > 0);
  const zone3 = floorStats.filter((f) => f.zoneIndex === 3 && f.runCount > 0);
  const z1Avg = zoneAvg(zone1);
  const z2Avg = zoneAvg(zone2);
  const z3Avg = zoneAvg(zone3);
  const floor6 = floorStats.find((f) => f.floorNumber === 6);
  const floor11 = floorStats.find((f) => f.floorNumber === 11);
  const floor15 = floorStats.find((f) => f.floorNumber === 15);
  const floor15Runs = runs.flatMap((r) => r.floors).filter((f) => f.floorNumber === 15);
  const floor15PhaseShiftCount = floor15Runs.filter((f) => f.phaseTransitionTriggered).length;
  const peakFloor = floorStats.reduce<RunFloorZoneStat | undefined>(
    (best, f) => (!best || f.avgTurnsAll > best.avgTurnsAll ? f : best),
    undefined,
  );

  return {
    floorStats,
    zoneSummary: {
      zone1AvgTurnsPerFloor: z1Avg,
      zone2AvgTurnsPerFloor: z2Avg,
      zone3AvgTurnsPerFloor: z3Avg,
      zoneTurnJumpRatio: z1Avg > 0 && zone2.length > 0 ? round2(z2Avg / z1Avg) : null,
      zone3VsZone2TurnJumpRatio: z2Avg > 0 && zone3.length > 0 ? round2(z3Avg / z2Avg) : null,
      zone3VsZone1TurnJumpRatio: z1Avg > 0 && zone3.length > 0 ? round2(z3Avg / z1Avg) : null,
      zone1LowestHpRatio: zoneLowestHp(zone1),
      zone2LowestHpRatio: zoneLowestHp(zone2),
      zone3LowestHpRatio: zoneLowestHp(zone3),
      zone2EntryDeathCount: floor6?.defeatCount ?? 0,
      zone3EntryDeathCount: floor11?.defeatCount ?? 0,
      floor11AvgTurns: floor11 && floor11.runCount > 0 ? floor11.avgTurnsAll : null,
      floor11LowestHpRatio: floor11 && floor11.runCount > 0 ? floor11.lowestHpRatio : null,
      floor15AvgTurns: floor15 && floor15.runCount > 0 ? floor15.avgTurnsAll : null,
      floor15LowestHpRatio: floor15 && floor15.runCount > 0 ? floor15.lowestHpRatio : null,
      floor15DefeatCount: floor15?.defeatCount ?? 0,
      floor15RunCount: floor15Runs.length,
      floor15PhaseShiftCount,
      floor15PhaseShiftRate:
        floor15Runs.length > 0 ? round3(floor15PhaseShiftCount / floor15Runs.length) : null,
      maxFloorAvgTurns: peakFloor?.avgTurnsAll ?? 0,
      maxFloorAvgTurnsNumber: peakFloor?.floorNumber ?? 1,
    },
  };
}

export function rankVulnerableBookmarks(
  runs: readonly RunRecord[],
  limit = 5,
): RunScenarioBookmark[] {
  const severity = (r: RunRecord): number => {
    if (r.softLockCount > 0 || r.outcome === 'TIMEOUT') return 0;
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
    const targetFloor = r.outcome === 'RUN_VICTORY' ? r.lowestHpFloorNumber : r.reachedFloorNumber;
    const snap = r.scoutSnapshots.find((s) => s.floorNumber === targetFloor);
    const entryHp = snap?.playerHp ?? r.finalHp;
    const reason =
      r.outcome === 'TIMEOUT'
        ? `${targetFloor}F 층별 턴 상한 도달(총 ${r.totalTurns}T)`
        : r.outcome === 'SOFT_LOCK'
          ? `${targetFloor}F 턴 상한·정체 의심(총 ${r.totalTurns}T)`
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
    const targetFloor = r.outcome === 'RUN_VICTORY' ? r.lowestHpFloorNumber : r.reachedFloorNumber;
    const key = `${r.runPolicyId}__${r.battleProfile}__F${targetFloor}`;
    if (seenPolicyFloor.has(key)) continue;
    seenPolicyFloor.add(key);
    pushRun(r);
    if (picked.length >= limit) return picked;
  }

  for (const r of sorted) {
    const dup = picked.some(
      (p) =>
        p.seed === r.seed && p.runPolicyId === r.runPolicyId && p.battleProfile === r.battleProfile,
    );
    if (dup) continue;
    pushRun(r);
    if (picked.length >= limit) break;
  }
  return picked;
}
