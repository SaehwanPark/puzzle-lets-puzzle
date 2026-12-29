import type {
  BalanceReport,
  BalanceSummary,
  BalanceThresholds,
  DominanceWarning,
  ExecutionProfile,
  GroupSpreadStats,
  MultiSeedBalanceReport,
  MultiSeedBalanceSummary,
  MultiSeedGroupSpreadStats,
  ProfileHazardStats,
  ScenarioResult,
  SeedProfileDpsRow,
  VulnerableScenarioEntry,
} from './types';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function computeProfileHazardStats(
  results: readonly ScenarioResult[],
  profiles: readonly ExecutionProfile[],
): ProfileHazardStats[] {
  const active = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  return profiles.map((profile) => {
    const sub = active.filter((r) => r.profile === profile);
    const totalRuns = sub.length;
    return {
      profile,
      wireZaps: sub.reduce((s, r) => s + r.wireZaps, 0),
      tapeBlocks: sub.reduce((s, r) => s + r.tapeBlocks, 0),
      poisonHits: sub.reduce((s, r) => s + r.poisonHits, 0),
      hoverUses: sub.reduce((s, r) => s + r.hoverUses, 0),
      rotateUses: sub.reduce((s, r) => s + r.rotateUses, 0),
      skillUses: sub.reduce((s, r) => s + r.skillUses, 0),
      avgDps: totalRuns > 0 ? round2(sub.reduce((s, r) => s + r.avgDps, 0) / totalRuns) : 0,
      oneTurnKills: sub.filter((r) => r.outcome === 'VICTORY' && r.turnsPlayed === 1).length,
      totalRuns,
    };
  });
}

export function computeDominanceWarnings(
  results: readonly ScenarioResult[],
  profiles: readonly ExecutionProfile[],
): DominanceWarning[] {
  const warnings: DominanceWarning[] = [];
  for (const profile of profiles) {
    if (profile === 'FLOOR') continue;
    const active = results.filter(
      (r) => r.profile === profile && r.leaderPolicyKind !== 'NONE' && r.outcome === 'VICTORY',
    );
    const enemyIds = [...new Set(active.map((r) => r.enemyPresetId))];
    const leaderIds = [...new Set(active.map((r) => r.leaderId))];
    if (enemyIds.length < 2 || leaderIds.length < 2) continue;

    const avgByLeader = new Map<string, { name: string; totalTtk: number; count: number }>();
    const winsByLeader = new Map<string, number>();

    for (const enemyId of enemyIds) {
      const enemyRuns = active.filter((r) => r.enemyPresetId === enemyId);
      let bestLeaderId = '';
      let bestEnemyAvg = Infinity;
      for (const lid of leaderIds) {
        const subset = enemyRuns.filter((r) => r.leaderId === lid);
        if (subset.length === 0) continue;
        const avgTtk = subset.reduce((s, r) => s + r.turnsPlayed, 0) / subset.length;
        if (avgTtk < bestEnemyAvg) {
          bestEnemyAvg = avgTtk;
          bestLeaderId = lid;
        }
      }
      if (bestLeaderId) {
        winsByLeader.set(bestLeaderId, (winsByLeader.get(bestLeaderId) ?? 0) + 1);
      }
    }

    for (const r of active) {
      const cur = avgByLeader.get(r.leaderId) ?? {
        name: r.leaderName,
        totalTtk: 0,
        count: 0,
      };
      cur.totalTtk += r.turnsPlayed;
      cur.count += 1;
      avgByLeader.set(r.leaderId, cur);
    }

    const sorted = [...avgByLeader.entries()]
      .map(([id, v]) => ({ id, name: v.name, avgTtk: v.totalTtk / v.count }))
      .sort((a, b) => a.avgTtk - b.avgTtk);

    const first = sorted[0];
    const second = sorted[1];
    if (!first || !second) continue;

    const wonAll = (winsByLeader.get(first.id) ?? 0) === enemyIds.length;
    const speedupRatio = first.avgTtk > 0 ? second.avgTtk / first.avgTtk : Infinity;
    if (wonAll && first.avgTtk <= second.avgTtk * 0.65) {
      warnings.push({
        profile,
        leaderId: first.id,
        leaderName: first.name,
        avgTtk: round2(first.avgTtk),
        runnerUpLeaderId: second.id,
        runnerUpAvgTtk: round2(second.avgTtk),
        speedupRatio: round2(speedupRatio),
      });
    }
  }
  return warnings;
}

export function rankVulnerableScenarios(
  results: readonly ScenarioResult[],
  limit = 5,
): VulnerableScenarioEntry[] {
  const severity = (r: ScenarioResult): number => {
    if (r.softLock) return 0;
    if (r.earlyDeath) return 1;
    if (r.outcome === 'DEFEAT') return 2;
    if (r.outcome === 'SOFT_LOCK' || r.outcome === 'TIMEOUT') return 3;
    if (r.profile === 'FLOOR' && r.leaderPolicyKind !== 'NONE' && r.minLeaderMultiplier <= 1.0) {
      return 4;
    }
    return 5;
  };

  const activeOnly = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  const pool = activeOnly.length > 0 ? activeOnly : results;

  const sorted = [...pool].sort((a, b) => {
    const sa = severity(a);
    const sb = severity(b);
    if (sa !== sb) return sa - sb;
    if (a.turnsPlayed !== b.turnsPlayed) return b.turnsPlayed - a.turnsPlayed;
    if (a.avgDps !== b.avgDps) return a.avgDps - b.avgDps;
    return a.scenarioId.localeCompare(b.scenarioId);
  });

  const seenEnemyParty = new Set<string>();
  const seenCombo = new Set<string>();
  const picked: VulnerableScenarioEntry[] = [];
  const pushEntry = (r: ScenarioResult): void => {
    const primaryReason =
      r.failureReasons[0] ??
      (r.outcome === 'SOFT_LOCK'
        ? `소프트락(${r.turnsPlayed}턴, DPS ${r.avgDps})`
        : r.outcome === 'DEFEAT'
          ? `패배(${r.turnsPlayed}턴)`
          : r.outcome === 'TIMEOUT'
            ? `시간초과(${r.turnsPlayed}턴)`
            : `느린 처치(${r.turnsPlayed}턴, DPS ${r.avgDps})`);

    picked.push({
      scenarioId: r.scenarioId,
      label: `${r.enemyPresetId} · ${r.partyPresetId} · ${r.leaderName} (${r.profile})`,
      seed: r.seed,
      leaderSlotIndex: r.leaderSlotIndex,
      leaderPolicyKind: r.leaderPolicyKind,
      partyPresetId: r.partyPresetId,
      enemyPresetId: r.enemyPresetId,
      profile: r.profile,
      reason: primaryReason,
      outcome: r.outcome,
      turnsPlayed: r.turnsPlayed,
      avgDps: r.avgDps,
      minFloorMult: r.minLeaderMultiplier,
    });
  };

  for (const r of sorted) {
    const epKey = `${r.enemyPresetId}__${r.partyPresetId}`;
    const comboKey = `${epKey}__${r.leaderSlotIndex}`;
    if (seenEnemyParty.has(epKey)) continue;
    seenEnemyParty.add(epKey);
    seenCombo.add(comboKey);
    pushEntry(r);
    if (picked.length >= limit) return picked;
  }

  for (const r of sorted) {
    const comboKey = `${r.enemyPresetId}__${r.partyPresetId}__${r.leaderSlotIndex}`;
    if (seenCombo.has(comboKey)) continue;
    seenCombo.add(comboKey);
    pushEntry(r);
    if (picked.length >= limit) break;
  }
  return picked;
}

function buildFailedChecks(params: {
  readonly softLockCount: number;
  readonly earlyDeathCount: number;
  readonly floorCollapseTurns: number;
  readonly floorTotalTurns: number;
  readonly floorCollapseRate: number;
  readonly minFloorMultiplier: number | null;
  readonly worstTtkSpread: number | null;
  readonly worstDpsSpread: number | null;
  readonly infiniteDpsGroupCount: number;
  readonly dominanceWarnings: readonly DominanceWarning[];
  readonly thresholds: BalanceThresholds;
}): string[] {
  const { thresholds } = params;
  const failedChecks: string[] = [];
  if (params.softLockCount > 0) {
    failedChecks.push(`소프트락 ${params.softLockCount}건 (기준: 0건)`);
  }
  if (params.earlyDeathCount > 0) {
    failedChecks.push(`2턴 내 즉사 ${params.earlyDeathCount}건 (기준: 0건)`);
  }
  if (params.floorCollapseTurns > 0) {
    failedChecks.push(
      `FLOOR 리더 배수 1.0x 추락 ${params.floorCollapseTurns}/${params.floorTotalTurns}턴 (${round2(params.floorCollapseRate * 100)}%, 기준: 0%)`,
    );
  }
  if (
    params.minFloorMultiplier !== null &&
    params.minFloorMultiplier < thresholds.minFloorMultiplier
  ) {
    failedChecks.push(
      `최소 저점 배수 ×${params.minFloorMultiplier} (기준: ≥ ×${thresholds.minFloorMultiplier})`,
    );
  }
  if (params.worstTtkSpread !== null && params.worstTtkSpread > thresholds.maxTtkSpreadRatio) {
    failedChecks.push(
      `최대 TTK 격차 ${params.worstTtkSpread}x (기준: ≤ ${thresholds.maxTtkSpreadRatio}x)`,
    );
  }
  if (params.worstDpsSpread !== null && params.worstDpsSpread > thresholds.maxDpsSpreadRatio) {
    const worstLabel = Number.isFinite(params.worstDpsSpread)
      ? `${params.worstDpsSpread}x`
      : 'Infinity';
    const infDetail =
      params.infiniteDpsGroupCount > 0
        ? ` (minDPS=0 무한대 그룹 ${params.infiniteDpsGroupCount}개)`
        : '';
    failedChecks.push(
      `최대 DPS 격차 ${worstLabel}${infDetail} (기준: ≤ ${thresholds.maxDpsSpreadRatio}x)`,
    );
  }
  if (params.dominanceWarnings.length > 0) {
    failedChecks.push(`단일 리더 독주 경고 ${params.dominanceWarnings.length}건`);
  }
  return failedChecks;
}

export function evaluateBalanceReport(
  seed: number,
  results: readonly ScenarioResult[],
  thresholds: BalanceThresholds,
): BalanceReport {
  const enemyIds = [...new Set(results.map((r) => r.enemyPresetId))];
  const profiles = [...new Set(results.map((r) => r.profile))];
  const groups: GroupSpreadStats[] = [];

  let worstTtkSpread: number | null = null;
  let worstDpsSpread: number | null = null;
  let infiniteDpsGroupCount = 0;

  for (const enemyPresetId of enemyIds) {
    for (const profile of profiles) {
      const groupAll = results.filter(
        (r) => r.enemyPresetId === enemyPresetId && r.profile === profile,
      );
      const activeRuns = groupAll.filter((r) => r.leaderPolicyKind !== 'NONE');
      const noneRuns = groupAll.filter((r) => r.leaderPolicyKind === 'NONE');
      const cleared = activeRuns.filter((r) => r.outcome === 'VICTORY');
      const softLockRuns = activeRuns.filter((r) => r.softLock).length;
      const defeatRuns = activeRuns.filter((r) => r.outcome === 'DEFEAT').length;

      const minTtk = cleared.length > 0 ? Math.min(...cleared.map((r) => r.turnsPlayed)) : null;
      const maxTtk = cleared.length > 0 ? Math.max(...cleared.map((r) => r.turnsPlayed)) : null;
      const ttkSpreadRatio =
        minTtk !== null && maxTtk !== null && minTtk > 0 ? round2(maxTtk / minTtk) : null;

      const dpsValues = activeRuns.map((r) => r.avgDps);
      const minDps = dpsValues.length > 0 ? Math.min(...dpsValues) : 0;
      const maxDps = dpsValues.length > 0 ? Math.max(...dpsValues) : 0;
      const dpsSpreadRatio = minDps > 0 ? round2(maxDps / minDps) : maxDps > 0 ? Infinity : 1;

      const noneCleared = noneRuns.filter((r) => r.outcome === 'VICTORY');
      const noneBaselineAvgTtk =
        noneCleared.length > 0
          ? round2(noneCleared.reduce((s, r) => s + r.turnsPlayed, 0) / noneCleared.length)
          : null;
      const noneBaselineAvgDps =
        noneRuns.length > 0
          ? round2(noneRuns.reduce((s, r) => s + r.avgDps, 0) / noneRuns.length)
          : 0;

      const ttkPassed =
        ttkSpreadRatio === null
          ? cleared.length === 0
          : ttkSpreadRatio <= thresholds.maxTtkSpreadRatio;
      const dpsPassed = dpsSpreadRatio <= thresholds.maxDpsSpreadRatio;

      if (profile === 'BASELINE' || profile === 'SKILLED') {
        if (ttkSpreadRatio !== null) {
          worstTtkSpread =
            worstTtkSpread === null ? ttkSpreadRatio : Math.max(worstTtkSpread, ttkSpreadRatio);
        }
        if (minDps === 0 && maxDps > 0) {
          infiniteDpsGroupCount += 1;
        }
        worstDpsSpread =
          worstDpsSpread === null ? dpsSpreadRatio : Math.max(worstDpsSpread, dpsSpreadRatio);
      }

      groups.push({
        enemyPresetId,
        profile,
        totalRuns: activeRuns.length,
        clearedRuns: cleared.length,
        softLockRuns,
        defeatRuns,
        minTtk,
        maxTtk,
        ttkSpreadRatio,
        minDps,
        maxDps,
        dpsSpreadRatio,
        noneBaselineAvgTtk,
        noneBaselineAvgDps,
        ttkPassed,
        dpsPassed,
      });
    }
  }

  const activeLeaderScenarios = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  const noneBaselineScenarios = results.filter((r) => r.leaderPolicyKind === 'NONE');
  const softLockCount = activeLeaderScenarios.filter((r) => r.softLock).length;
  const earlyDeathCount = activeLeaderScenarios.filter((r) => r.earlyDeath).length;
  const defeatCount = activeLeaderScenarios.filter((r) => r.outcome === 'DEFEAT').length;
  const timeoutCount = activeLeaderScenarios.filter(
    (r) => r.outcome === 'TIMEOUT' || r.outcome === 'SOFT_LOCK',
  ).length;

  const floorActive = activeLeaderScenarios.filter((r) => r.profile === 'FLOOR');
  const floorTotalTurns = floorActive.reduce((s, r) => s + r.activeLeaderTurns, 0);
  const floorCollapseTurns = floorActive.reduce((s, r) => s + r.floorCollapseTurns, 0);
  const floorCollapseRate = floorTotalTurns > 0 ? round3(floorCollapseTurns / floorTotalTurns) : 0;
  const minFloorMultiplier =
    floorActive.length > 0
      ? round3(Math.min(...floorActive.map((r) => r.minLeaderMultiplier)))
      : null;

  const dominanceWarnings = computeDominanceWarnings(results, profiles);
  const failedChecks = buildFailedChecks({
    softLockCount,
    earlyDeathCount,
    floorCollapseTurns,
    floorTotalTurns,
    floorCollapseRate,
    minFloorMultiplier,
    worstTtkSpread,
    worstDpsSpread,
    infiniteDpsGroupCount,
    dominanceWarnings,
    thresholds,
  });

  const summary: BalanceSummary = {
    totalScenarios: results.length,
    activeLeaderScenarios: activeLeaderScenarios.length,
    noneBaselineScenarios: noneBaselineScenarios.length,
    softLockCount,
    earlyDeathCount,
    defeatCount,
    timeoutCount,
    floorTotalTurns,
    floorCollapseTurns,
    floorCollapseRate,
    minFloorMultiplier,
    maxTtkSpreadRatio: worstTtkSpread,
    maxDpsSpreadRatio: worstDpsSpread,
    infiniteDpsGroupCount,
    totalWireZaps: activeLeaderScenarios.reduce((s, r) => s + r.wireZaps, 0),
    totalTapeBlocks: activeLeaderScenarios.reduce((s, r) => s + r.tapeBlocks, 0),
    totalPoisonHits: activeLeaderScenarios.reduce((s, r) => s + r.poisonHits, 0),
    totalHoverUses: activeLeaderScenarios.reduce((s, r) => s + r.hoverUses, 0),
    totalRotateUses: activeLeaderScenarios.reduce((s, r) => s + r.rotateUses, 0),
    totalSkillUses: activeLeaderScenarios.reduce((s, r) => s + r.skillUses, 0),
    profileHazardStats: computeProfileHazardStats(results, profiles),
    dominanceWarnings,
    passed: failedChecks.length === 0,
    failedChecks,
  };

  return {
    seed,
    thresholds,
    results,
    groups,
    summary,
    topVulnerable: rankVulnerableScenarios(results, 5),
  };
}

export function evaluateMultiSeedBalanceReport(
  perSeedReports: readonly BalanceReport[],
  thresholds: BalanceThresholds,
): MultiSeedBalanceReport {
  const seeds = perSeedReports.map((r) => r.seed);
  const results = perSeedReports.flatMap((r) => r.results);
  const enemyIds = [...new Set(results.map((r) => r.enemyPresetId))];
  const profiles = [...new Set(results.map((r) => r.profile))];
  const groups: MultiSeedGroupSpreadStats[] = [];

  let worstMeanTtkSpread: number | null = null;
  let worstMeanDpsSpread: number | null = null;
  let worstSingleSeedTtkSpread: number | null = null;
  let worstSingleSeedDpsSpread: number | null = null;
  let infiniteDpsGroupCount = 0;

  for (const enemyPresetId of enemyIds) {
    for (const profile of profiles) {
      const groupAll = results.filter(
        (r) => r.enemyPresetId === enemyPresetId && r.profile === profile,
      );
      const activeRuns = groupAll.filter((r) => r.leaderPolicyKind !== 'NONE');
      const noneRuns = groupAll.filter((r) => r.leaderPolicyKind === 'NONE');
      const cleared = activeRuns.filter((r) => r.outcome === 'VICTORY');
      const softLockRuns = activeRuns.filter((r) => r.softLock).length;
      const defeatRuns = activeRuns.filter((r) => r.outcome === 'DEFEAT').length;

      // Aggregate per (partyPresetId, leaderSlotIndex) combination across seeds to eliminate
      // single-seed integer TTK spikes (e.g., 1T vs 6T).
      const comboKeys = [
        ...new Set(activeRuns.map((r) => `${r.partyPresetId}__L${r.leaderSlotIndex}`)),
      ];
      const meanTtks: number[] = [];
      const meanDpss: number[] = [];
      for (const ck of comboKeys) {
        const comboRuns = activeRuns.filter(
          (r) => `${r.partyPresetId}__L${r.leaderSlotIndex}` === ck,
        );
        const comboCleared = comboRuns.filter((r) => r.outcome === 'VICTORY');
        if (comboCleared.length > 0) {
          meanTtks.push(comboCleared.reduce((s, r) => s + r.turnsPlayed, 0) / comboCleared.length);
        }
        if (comboRuns.length > 0) {
          meanDpss.push(comboRuns.reduce((s, r) => s + r.avgDps, 0) / comboRuns.length);
        }
      }

      const minMeanTtk = meanTtks.length > 0 ? round2(Math.min(...meanTtks)) : null;
      const maxMeanTtk = meanTtks.length > 0 ? round2(Math.max(...meanTtks)) : null;
      const ttkSpreadRatio =
        minMeanTtk !== null && maxMeanTtk !== null && minMeanTtk > 0
          ? round2(maxMeanTtk / minMeanTtk)
          : null;

      const minMeanDps = meanDpss.length > 0 ? round2(Math.min(...meanDpss)) : 0;
      const maxMeanDps = meanDpss.length > 0 ? round2(Math.max(...meanDpss)) : 0;
      const dpsSpreadRatio =
        minMeanDps > 0 ? round2(maxMeanDps / minMeanDps) : maxMeanDps > 0 ? Infinity : 1;

      let groupWorstTtk: number | null = null;
      let groupWorstDps: number | null = null;
      let groupWorstSeed: number | null = null;
      for (const sr of perSeedReports) {
        const sg = sr.groups.find(
          (g) => g.enemyPresetId === enemyPresetId && g.profile === profile,
        );
        if (!sg) continue;
        if (
          sg.ttkSpreadRatio !== null &&
          (groupWorstTtk === null || sg.ttkSpreadRatio > groupWorstTtk)
        ) {
          groupWorstTtk = sg.ttkSpreadRatio;
          groupWorstSeed = sr.seed;
        }
        if (groupWorstDps === null || sg.dpsSpreadRatio > groupWorstDps) {
          groupWorstDps = sg.dpsSpreadRatio;
        }
      }

      const noneCleared = noneRuns.filter((r) => r.outcome === 'VICTORY');
      const noneBaselineAvgTtk =
        noneCleared.length > 0
          ? round2(noneCleared.reduce((s, r) => s + r.turnsPlayed, 0) / noneCleared.length)
          : null;
      const noneBaselineAvgDps =
        noneRuns.length > 0
          ? round2(noneRuns.reduce((s, r) => s + r.avgDps, 0) / noneRuns.length)
          : 0;

      const ttkPassed =
        ttkSpreadRatio === null
          ? cleared.length === 0
          : ttkSpreadRatio <= thresholds.maxTtkSpreadRatio;
      const dpsPassed = dpsSpreadRatio <= thresholds.maxDpsSpreadRatio;

      if (profile === 'BASELINE' || profile === 'SKILLED') {
        if (ttkSpreadRatio !== null) {
          worstMeanTtkSpread =
            worstMeanTtkSpread === null
              ? ttkSpreadRatio
              : Math.max(worstMeanTtkSpread, ttkSpreadRatio);
        }
        if (minMeanDps === 0 && maxMeanDps > 0) {
          infiniteDpsGroupCount += 1;
        }
        worstMeanDpsSpread =
          worstMeanDpsSpread === null
            ? dpsSpreadRatio
            : Math.max(worstMeanDpsSpread, dpsSpreadRatio);
        if (groupWorstTtk !== null) {
          worstSingleSeedTtkSpread =
            worstSingleSeedTtkSpread === null
              ? groupWorstTtk
              : Math.max(worstSingleSeedTtkSpread, groupWorstTtk);
        }
        if (groupWorstDps !== null) {
          worstSingleSeedDpsSpread =
            worstSingleSeedDpsSpread === null
              ? groupWorstDps
              : Math.max(worstSingleSeedDpsSpread, groupWorstDps);
        }
      }

      groups.push({
        enemyPresetId,
        profile,
        comboCount: comboKeys.length,
        totalRuns: activeRuns.length,
        clearedRuns: cleared.length,
        softLockRuns,
        defeatRuns,
        minMeanTtk,
        maxMeanTtk,
        ttkSpreadRatio,
        minMeanDps,
        maxMeanDps,
        dpsSpreadRatio,
        worstSingleSeedTtkSpreadRatio: groupWorstTtk,
        worstSingleSeedDpsSpreadRatio: groupWorstDps,
        worstSingleSeed: groupWorstSeed,
        oneTurnKills: cleared.filter((r) => r.turnsPlayed === 1).length,
        noneBaselineAvgTtk,
        noneBaselineAvgDps,
        ttkPassed,
        dpsPassed,
      });
    }
  }

  const activeLeaderScenarios = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  const noneBaselineScenarios = results.filter((r) => r.leaderPolicyKind === 'NONE');
  const softLockCount = activeLeaderScenarios.filter((r) => r.softLock).length;
  const earlyDeathCount = activeLeaderScenarios.filter((r) => r.earlyDeath).length;
  const defeatCount = activeLeaderScenarios.filter((r) => r.outcome === 'DEFEAT').length;
  const timeoutCount = activeLeaderScenarios.filter(
    (r) => r.outcome === 'TIMEOUT' || r.outcome === 'SOFT_LOCK',
  ).length;

  const floorActive = activeLeaderScenarios.filter((r) => r.profile === 'FLOOR');
  const floorTotalTurns = floorActive.reduce((s, r) => s + r.activeLeaderTurns, 0);
  const floorCollapseTurns = floorActive.reduce((s, r) => s + r.floorCollapseTurns, 0);
  const floorCollapseRate = floorTotalTurns > 0 ? round3(floorCollapseTurns / floorTotalTurns) : 0;
  const minFloorMultiplier =
    floorActive.length > 0
      ? round3(Math.min(...floorActive.map((r) => r.minLeaderMultiplier)))
      : null;

  const dominanceWarnings = computeDominanceWarnings(results, profiles);
  const failedChecks = buildFailedChecks({
    softLockCount,
    earlyDeathCount,
    floorCollapseTurns,
    floorTotalTurns,
    floorCollapseRate,
    minFloorMultiplier,
    worstTtkSpread: worstMeanTtkSpread,
    worstDpsSpread: worstMeanDpsSpread,
    infiniteDpsGroupCount,
    dominanceWarnings,
    thresholds,
  });

  const seedRows: SeedProfileDpsRow[] = perSeedReports.map((sr) => {
    const byProf = (p: ExecutionProfile) =>
      sr.summary.profileHazardStats.find((h) => h.profile === p);
    const floorStats = byProf('FLOOR');
    const baseStats = byProf('BASELINE');
    const skilledStats = byProf('SKILLED');
    const skilledAvgDps = skilledStats?.avgDps ?? 0;
    const baselineAvgDps = baseStats?.avgDps ?? 0;
    return {
      seed: sr.seed,
      floorAvgDps: floorStats?.avgDps ?? 0,
      baselineAvgDps,
      skilledAvgDps,
      skilledWireZaps: skilledStats?.wireZaps ?? 0,
      floorWireZaps: floorStats?.wireZaps ?? 0,
      skilledBeatsBaseline: skilledAvgDps >= baselineAvgDps,
    };
  });

  const summary: MultiSeedBalanceSummary = {
    seedCount: perSeedReports.length,
    totalScenarios: results.length,
    activeLeaderScenarios: activeLeaderScenarios.length,
    noneBaselineScenarios: noneBaselineScenarios.length,
    softLockCount,
    earlyDeathCount,
    defeatCount,
    timeoutCount,
    floorTotalTurns,
    floorCollapseTurns,
    floorCollapseRate,
    minFloorMultiplier,
    maxTtkSpreadRatio: worstMeanTtkSpread,
    maxDpsSpreadRatio: worstMeanDpsSpread,
    worstSingleSeedTtkSpreadRatio: worstSingleSeedTtkSpread,
    worstSingleSeedDpsSpreadRatio: worstSingleSeedDpsSpread,
    infiniteDpsGroupCount,
    totalWireZaps: activeLeaderScenarios.reduce((s, r) => s + r.wireZaps, 0),
    totalTapeBlocks: activeLeaderScenarios.reduce((s, r) => s + r.tapeBlocks, 0),
    totalPoisonHits: activeLeaderScenarios.reduce((s, r) => s + r.poisonHits, 0),
    totalHoverUses: activeLeaderScenarios.reduce((s, r) => s + r.hoverUses, 0),
    totalRotateUses: activeLeaderScenarios.reduce((s, r) => s + r.rotateUses, 0),
    totalSkillUses: activeLeaderScenarios.reduce((s, r) => s + r.skillUses, 0),
    profileHazardStats: computeProfileHazardStats(results, profiles),
    seedRows,
    skilledBeatsBaselineAllSeeds: seedRows.every((row) => row.skilledBeatsBaseline),
    dominanceWarnings,
    passed: failedChecks.length === 0,
    failedChecks,
  };

  return {
    seeds,
    thresholds,
    perSeedReports,
    results,
    groups,
    summary,
    topVulnerable: rankVulnerableScenarios(results, 5),
  };
}
