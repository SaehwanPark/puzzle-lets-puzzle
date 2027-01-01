import type { RunConfig } from '../../domain/run/run-types';
import type { GameConfig } from '../../domain/types';
import type { BalanceThresholds, ExecutionProfile } from '../types';
import {
  computeBattleFloorDiagnostic,
  computeDeadUnitDiagnostic,
  computeFloorAndZoneStats,
  computePolicyProfileStats,
  computeUnitSelectionStats,
  rankVulnerableBookmarks,
  round2,
} from './run-diagnostics';
import { getRunPolicy } from './run-policies';
import {
  RUN_BATTLE_PROFILES,
  RUN_POLICY_IDS,
  type RunDiagnosticItem,
  type RunGateCheck,
  type RunPolicyId,
  type RunRecord,
  type RunSimReport,
} from './run-policy-types';
import { executeSingleRun } from './run-runner';

export interface RunSimOptions {
  readonly seeds: readonly number[];
  readonly policyIds?: readonly RunPolicyId[];
  readonly battleProfiles?: readonly ExecutionProfile[];
  readonly thresholds: BalanceThresholds;
}

function meanTurnsCleared(runs: readonly RunRecord[], policyId: RunPolicyId): number | null {
  const cleared = runs.filter((r) => r.runPolicyId === policyId && r.outcome === 'RUN_VICTORY');
  if (cleared.length === 0) return null;
  return round2(cleared.reduce((s, r) => s + r.totalTurns, 0) / cleared.length);
}

export function evaluateRunSimReport(
  seeds: readonly number[],
  policyIds: readonly RunPolicyId[],
  battleProfiles: readonly ExecutionProfile[],
  runs: readonly RunRecord[],
  runConfig: RunConfig,
  thresholds: BalanceThresholds,
  elapsedMs: number,
): RunSimReport {
  const stats = computePolicyProfileStats(runs, policyIds, battleProfiles);
  const softLockCount = runs.reduce((s, r) => s + r.softLockCount, 0);
  const timeoutCount = runs.filter((r) => r.outcome === 'TIMEOUT').length;
  const earlyDeathCount = runs.reduce((s, r) => s + r.earlyDeathCount, 0);
  const clearedRuns = runs.filter((r) => r.outcome === 'RUN_VICTORY').length;
  const defeatRuns = runs.filter((r) => r.outcome === 'RUN_DEFEAT').length;

  const worstSkilled = stats.find(
    (s) => s.runPolicyId === 'WORST_DRAFT_NO_COUNTER' && s.battleProfile === 'SKILLED',
  );
  const worstDraftSkilledClearRate = worstSkilled?.clearRate ?? 0;

  // Comparison basis: cleared runs only (defeats excluded and tracked separately in Gate 2 / Gate 5).
  const scoutMean = meanTurnsCleared(runs, 'SCOUT_COUNTER_SWAP');
  const passiveMean = meanTurnsCleared(runs, 'NO_SWAP_PASSIVE');
  const worstMean = meanTurnsCleared(runs, 'WORST_DRAFT_NO_COUNTER');
  const swapMonotonicOk =
    scoutMean !== null &&
    passiveMean !== null &&
    worstMean !== null &&
    scoutMean <= passiveMean &&
    scoutMean <= worstMean;

  const skillViolations: string[] = [];
  for (const policyId of policyIds) {
    const base = stats.find((s) => s.runPolicyId === policyId && s.battleProfile === 'BASELINE');
    const skilled = stats.find((s) => s.runPolicyId === policyId && s.battleProfile === 'SKILLED');
    if (!base || !skilled) continue;
    const baseTurns = base.avgTotalTurnsCleared ?? base.avgTotalTurnsAll;
    const skilledTurns = skilled.avgTotalTurnsCleared ?? skilled.avgTotalTurnsAll;
    if (skilled.clearRate < base.clearRate) {
      skillViolations.push(`${policyId}: 클리어율 ${skilled.clearRate} < ${base.clearRate}`);
    }
    if (skilledTurns > baseTurns) {
      skillViolations.push(`${policyId}: 평균턴 ${skilledTurns}T > ${baseTurns}T`);
    }
  }

  const hardGates: RunGateCheck[] = [
    {
      id: 'no-soft-lock',
      label: '1. 정체 의심 및 층별 턴 상한 0건',
      passed: softLockCount === 0 && timeoutCount === 0,
      detail: `정체 의심 ${softLockCount}건, 그 외 상한 ${timeoutCount}건 (층별 maxTurns=${thresholds.maxTurns})`,
    },
    {
      id: 'worst-draft-clearable',
      label: `2. 최악 드래프트×SKILLED ${runConfig.floors.length}F 클리어율 100%`,
      passed: worstSkilled !== undefined && worstDraftSkilledClearRate === 1,
      detail: worstSkilled
        ? `${worstSkilled.clearedRuns}/${worstSkilled.totalRuns} (${round2(worstDraftSkilledClearRate * 100)}%)`
        : '데이터 없음',
    },
    {
      id: 'swap-monotonicity',
      label: '3. PvZ 덱 스왑 보상 단조성 (클리어 런 평균 기준)',
      passed: swapMonotonicOk,
      detail: `SCOUT ${scoutMean ?? '-'}T <= NO_SWAP ${passiveMean ?? '-'}T & WORST ${worstMean ?? '-'}T`,
    },
    {
      id: 'skill-monotonicity',
      label: '4. 실력 단조성 (전 정책 SKILLED ≥ BASELINE)',
      passed: skillViolations.length === 0,
      detail:
        skillViolations.length === 0
          ? '모든 정책 충족 (클리어율·클리어 평균 턴)'
          : skillViolations.join(' / '),
    },
    {
      id: 'no-early-death',
      label: '5. 초반 억까 즉사 0건 (1F~2F)',
      passed: earlyDeathCount === 0,
      detail: `${earlyDeathCount}건 (기준: 0건)`,
    },
  ];

  const ttkSpreadRatio =
    scoutMean !== null && worstMean !== null && scoutMean > 0
      ? round2(worstMean / scoutMean)
      : null;
  const battleFloorDiagnostic = computeBattleFloorDiagnostic(runs, thresholds);
  const deadUnitDiagnostic = computeDeadUnitDiagnostic(runs, runConfig);
  const unitSelectionStats = computeUnitSelectionStats(runs, runConfig);
  const { floorStats, zoneSummary } = computeFloorAndZoneStats(runs, runConfig);
  const topVulnerableBookmarks = rankVulnerableBookmarks(runs, 5);
  const zone2EntryDeathCount = zoneSummary.zone2EntryDeathCount;
  const zone3EntryDeathCount = zoneSummary.zone3EntryDeathCount;
  const floor3PlusOk =
    battleFloorDiagnostic.floor3PlusCollapseRate <= thresholds.maxFloor3PlusCollapseRate;

  hardGates.push(
    {
      id: 'no-zone2-entry-death',
      label: '6. 6F 진입 즉사 0건 (2구역 진입 안정성)',
      passed: zone2EntryDeathCount === 0,
      detail: `${zone2EntryDeathCount}건 (기준: 0건)`,
    },
    {
      id: 'floor-3plus-collapse',
      label: `7. 런 내 3콤보+ 1.0x 추락률 ≤ ${round2(thresholds.maxFloor3PlusCollapseRate * 100)}%`,
      passed: floor3PlusOk,
      detail: `${battleFloorDiagnostic.floor3PlusCollapseTurns}/${battleFloorDiagnostic.floor3PlusTotalTurns}턴 (${round2(battleFloorDiagnostic.floor3PlusCollapseRate * 100)}%, 기준: ≤ ${round2(thresholds.maxFloor3PlusCollapseRate * 100)}%)`,
    },
    {
      id: 'no-zone3-entry-death',
      label: '8. 11F 진입 즉사 0건 (3구역 진입 안정성)',
      passed: zone3EntryDeathCount === 0,
      detail: `${zone3EntryDeathCount}건 (기준: 0건)`,
    },
  );

  const zoneCliffWarned =
    (zoneSummary.zoneTurnJumpRatio !== null && zoneSummary.zoneTurnJumpRatio > 2.0) ||
    (zoneSummary.zone3VsZone2TurnJumpRatio !== null &&
      zoneSummary.zone3VsZone2TurnJumpRatio > 2.0) ||
    zoneSummary.maxFloorAvgTurns > 10;

  const zone3Detail =
    zoneSummary.floor11AvgTurns !== null
      ? ` → 3구역 ${zoneSummary.zone3AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zoneSummary.zone3LowestHpRatio * 100)}%, Z3/Z2 ${zoneSummary.zone3VsZone2TurnJumpRatio !== null ? `${zoneSummary.zone3VsZone2TurnJumpRatio.toFixed(2)}x` : '-'}, Z3/Z1 ${zoneSummary.zone3VsZone1TurnJumpRatio !== null ? `${zoneSummary.zone3VsZone1TurnJumpRatio.toFixed(2)}x` : '-'}) | 11F 진입 ${zoneSummary.floor11AvgTurns.toFixed(2)}T(최저HP ${Math.round((zoneSummary.floor11LowestHpRatio ?? 1) * 100)}%, 즉사 ${zone3EntryDeathCount}건)`
      : '';

  const diagnostics: RunDiagnosticItem[] = [
    {
      id: 'run-ttk-spread',
      label: '1. 정책 간 런 총 턴 격차 (WORST vs SCOUT)',
      warned: ttkSpreadRatio === null || ttkSpreadRatio > thresholds.maxTtkSpreadRatio,
      detail: `${ttkSpreadRatio !== null ? `${ttkSpreadRatio.toFixed(2)}x` : '-'} (기준: ≤ ${thresholds.maxTtkSpreadRatio}x, 클리어 런 평균)`,
    },
    {
      id: 'battle-floor-tracking',
      label: '2. 런 내 층별 전투 리더 배수 저점 추적',
      warned:
        !battleFloorDiagnostic.floorMultPassed || battleFloorDiagnostic.floorCollapseTurns > 0,
      detail: `최소 ×${battleFloorDiagnostic.minLeaderMultiplier ?? '-'} (기준 ≥×${thresholds.minFloorMultiplier}) | 전체 1.0x ${battleFloorDiagnostic.floorCollapseTurns}/${battleFloorDiagnostic.totalTurns}턴 (${round2(battleFloorDiagnostic.floorCollapseRate * 100)}%) | 3콤+ 1.0x ${battleFloorDiagnostic.floor3PlusCollapseTurns}/${battleFloorDiagnostic.floor3PlusTotalTurns}턴 (${round2(battleFloorDiagnostic.floor3PlusCollapseRate * 100)}%)`,
    },
    {
      id: 'dead-units',
      label: `3. 죽은 유닛 검출 (SCOUT_COUNTER_SWAP, ${seeds.length}시드)`,
      warned: deadUnitDiagnostic.neverDeployedUnitIds.length > 0,
      detail:
        deadUnitDiagnostic.neverDeployedUnitIds.length === 0
          ? `${deadUnitDiagnostic.poolUnitIds.length}기 전원 1회 이상 출전`
          : `미출전: [${deadUnitDiagnostic.neverDeployedUnitIds.join(', ')}] / 미영입: [${deadUnitDiagnostic.neverDraftedUnitIds.join(', ')}]`,
    },
    {
      id: 'lowest-hp-ranking',
      label: '4. 최저 잔여 HP 및 취약 층 랭킹',
      warned: false,
      detail: `${topVulnerableBookmarks.length}건 추출 완료`,
    },
    {
      id: 'zone-difficulty-cliff',
      label: '5. 구역 난이도 절벽 (Z1 vs Z2 vs Z3)',
      warned: zoneCliffWarned,
      detail: `1구역 ${zoneSummary.zone1AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zoneSummary.zone1LowestHpRatio * 100)}%) → 2구역 ${zoneSummary.zone2AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zoneSummary.zone2LowestHpRatio * 100)}%, Z2/Z1 ${zoneSummary.zoneTurnJumpRatio !== null ? `${zoneSummary.zoneTurnJumpRatio.toFixed(2)}x` : '-'})${zone3Detail} | 기준 ≤ 2.0x | 최장 ${zoneSummary.maxFloorAvgTurnsNumber}F ${zoneSummary.maxFloorAvgTurns.toFixed(2)}T`,
    },
    {
      id: 'zone3-15f-progress',
      label: '6. 15F 최종 보스 진행 및 페이즈 전환',
      warned: false,
      detail:
        zoneSummary.floor15AvgTurns !== null
          ? `도달 ${zoneSummary.floor15RunCount}런 | 패배 ${zoneSummary.floor15DefeatCount}건 | 평균 ${zoneSummary.floor15AvgTurns.toFixed(2)}T(최저HP ${Math.round((zoneSummary.floor15LowestHpRatio ?? 1) * 100)}%) | 2페이즈 전환 ${zoneSummary.floor15PhaseShiftCount}/${zoneSummary.floor15RunCount}런 (${round2((zoneSummary.floor15PhaseShiftRate ?? 0) * 100)}%)`
          : '15F 미도달',
    },
  ];

  return {
    seeds,
    policyIds,
    battleProfiles,
    elapsedMs,
    runs,
    summary: {
      totalRuns: runs.length,
      clearedRuns,
      defeatRuns,
      softLockCount,
      timeoutCount,
      earlyDeathCount,
      zone2EntryDeathCount,
      zone3EntryDeathCount,
      worstDraftSkilledClearRate,
      runTtkSpreadRatio: ttkSpreadRatio,
      runTtkSpreadBasis: 'cleared-runs-only (defeats reported separately in Gate 2 & Gate 5)',
      hardGatesPassed: hardGates.every((g) => g.passed),
      diagnosticsPassed: diagnostics.every((d) => !d.warned),
      hardGates,
      diagnostics,
      policyProfileStats: stats,
      battleFloorDiagnostic,
      deadUnitDiagnostic,
      unitSelectionStats,
      floorStats,
      zoneSummary,
    },
    topVulnerableBookmarks,
  };
}

export function runMultiSeedRunSimulation(
  runConfig: RunConfig,
  gameConfig: GameConfig,
  options: RunSimOptions,
): RunSimReport {
  const startedAt = Date.now();
  const policyIds = options.policyIds ?? RUN_POLICY_IDS;
  const battleProfiles = options.battleProfiles ?? RUN_BATTLE_PROFILES;
  const runs: RunRecord[] = [];

  for (const seed of options.seeds) {
    for (const policyId of policyIds) {
      const policy = getRunPolicy(policyId);
      for (const battleProfile of battleProfiles) {
        runs.push(
          executeSingleRun(runConfig, gameConfig, {
            seed,
            policy,
            battleProfile,
            maxTurnsPerFloor: options.thresholds.maxTurns,
          }).record,
        );
      }
    }
  }

  return evaluateRunSimReport(
    options.seeds,
    policyIds,
    battleProfiles,
    runs,
    runConfig,
    options.thresholds,
    Date.now() - startedAt,
  );
}
