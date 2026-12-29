import type {
  BalanceReport,
  MultiSeedBalanceReport,
  ProfileHazardStats,
  ScenarioResult,
} from './types';

function formatRatio(val: number | null): string {
  if (val === null) return '-';
  if (!Number.isFinite(val)) return 'Infinity';
  return `${val.toFixed(2)}x`;
}

function pushProfileHazardLines(lines: string[], stats: readonly ProfileHazardStats[]): void {
  lines.push('[프로파일별 조작·피격 분리 (활성 리더 기준: SKILLED 불필요 감전 vs FLOOR 피격)]');
  for (const s of stats) {
    lines.push(
      `- ${s.profile.padEnd(8)} | avgDPS ${s.avgDps.toFixed(0).padStart(4)} | 1T킬 ${String(s.oneTurnKills).padStart(3)}/${s.totalRuns} | 전선감전 ${String(s.wireZaps).padStart(4)}회 | 테이프차단 ${String(s.tapeBlocks).padStart(3)}회 | 독피격 ${String(s.poisonHits).padStart(4)}회 | 부유 ${String(s.hoverUses).padStart(4)}턴 | 회전 ${String(s.rotateUses).padStart(3)}턴 | 스킬 ${String(s.skillUses).padStart(4)}턴`,
    );
  }
}

function pushLeaderSummaryLines(lines: string[], results: readonly ScenarioResult[]): void {
  lines.push('[리더별 요약 (활성 리더 기준)]');
  const leaderIds = [
    ...new Set(results.filter((r) => r.leaderPolicyKind !== 'NONE').map((r) => r.leaderId)),
  ];
  for (const lid of leaderIds) {
    const lRuns = results.filter((r) => r.leaderId === lid);
    const name = lRuns[0]?.leaderName ?? lid;
    const floorRuns = lRuns.filter((r) => r.profile === 'FLOOR');
    const floorMin =
      floorRuns.length > 0 ? Math.min(...floorRuns.map((r) => r.minLeaderMultiplier)) : 1;
    const floorCollapse = floorRuns.reduce((s, r) => s + r.floorCollapseTurns, 0);
    const skilledAll = lRuns.filter((r) => r.profile === 'SKILLED');
    const skilledWins = skilledAll.filter((r) => r.outcome === 'VICTORY');
    const avgSkilledTtk =
      skilledWins.length > 0
        ? (skilledWins.reduce((s, r) => s + r.turnsPlayed, 0) / skilledWins.length).toFixed(2)
        : '-';
    const avgSkilledDps =
      skilledAll.length > 0
        ? (skilledAll.reduce((s, r) => s + r.avgDps, 0) / skilledAll.length).toFixed(0)
        : '-';
    lines.push(
      `- ${name} (${lid}): FLOOR 최소 ×${floorMin} (1.0x 추락 ${floorCollapse}턴) | SKILLED 평균 ${avgSkilledTtk}T / ${avgSkilledDps} DPS`,
    );
  }
}

export function formatBalanceReport(report: BalanceReport): string {
  const { summary, thresholds, groups, topVulnerable } = report;
  const lines: string[] = [];

  lines.push('=== 퍼즐좋아퍼즐 밸런스 하네스 [PROVISIONAL / Gemini 제안] ===');
  lines.push(
    `Seed: ${report.seed} | 총 시나리오: ${summary.totalScenarios} (활성 리더 ${summary.activeLeaderScenarios} + NONE 기준선 ${summary.noneBaselineScenarios})`,
  );
  lines.push(
    `하드 게이트(Exit Code): 소프트락=0, 2턴즉사=0, SKILLED≥BASELINE≥FLOOR(DPS), FLOOR 3콤보+ 1.0x 추락률≤${(thresholds.maxFloor3PlusCollapseRate * 100).toFixed(1)}% [PROVISIONAL]`,
  );
  lines.push(
    `진단 경고(기존 수치 기준, 삭제/완화 아님): maxTurns=${thresholds.maxTurns}, TTK≤${thresholds.maxTtkSpreadRatio}x, DPS≤${thresholds.maxDpsSpreadRatio}x, 저점≥×${thresholds.minFloorMultiplier}, FLOOR 1.0x 추락=0%`,
  );
  lines.push('');

  lines.push('[요약 지표]');
  lines.push(`- 하드 게이트(Exit Code): ${summary.hardGatesPassed ? 'PASS' : 'FAIL'}`);
  lines.push(
    `- 진단 경고(기존 수치 기준): ${summary.diagnosticsPassed ? 'PASS' : `WARN (${summary.diagnosticWarnings.length}건 미달 — 통과 완화 아님)`}`,
  );
  lines.push(`- 소프트락(BASELINE/SKILLED): ${summary.softLockCount}건`);
  lines.push(`- 무한대 DPS 격차 그룹(minDPS=0, 소프트락 별도): ${summary.infiniteDpsGroupCount}개`);
  lines.push(`- 2턴 내 즉사: ${summary.earlyDeathCount}건`);
  lines.push(
    `- 평균 DPS 서열(SKILLED ≥ BASELINE ≥ FLOOR): ${summary.dpsOrderingOk ? 'OK' : 'FAIL'}`,
  );
  lines.push(
    `- 패배(전체 활성 리더): ${summary.defeatCount}건 | 시간초과: ${summary.timeoutCount}건`,
  );
  lines.push(
    `- FLOOR 3콤보+ 1.0x 추락(하드 게이트): ${summary.floor3PlusCollapseTurns}/${summary.floor3PlusTotalTurns}턴 (${(summary.floor3PlusCollapseRate * 100).toFixed(2)}%, 상한 ≤ ${(thresholds.maxFloor3PlusCollapseRate * 100).toFixed(1)}%)`,
  );
  lines.push(
    `- FLOOR 전체 1.0x 추락(진단): ${summary.floorCollapseTurns}/${summary.floorTotalTurns}턴 (${(summary.floorCollapseRate * 100).toFixed(1)}%) | 최소 저점 배수: ×${summary.minFloorMultiplier ?? '-'}`,
  );
  lines.push(
    `- 최대 TTK 격차(BASELINE/SKILLED): ${formatRatio(summary.maxTtkSpreadRatio)} | 최대 DPS 격차: ${formatRatio(summary.maxDpsSpreadRatio)}`,
  );
  lines.push(
    `- 조작·방해 합계(활성 리더): 전선감전 ${summary.totalWireZaps}회 | 테이프차단 ${summary.totalTapeBlocks}회 | 독피격 ${summary.totalPoisonHits}회 | 부유사용 ${summary.totalHoverUses}턴 | 회전사용 ${summary.totalRotateUses}턴 | 스킬사용 ${summary.totalSkillUses}턴`,
  );
  lines.push(`- 단일 리더 독주 경고: ${summary.dominanceWarnings.length}건`);
  lines.push('');
  pushProfileHazardLines(lines, summary.profileHazardStats);

  lines.push('');
  lines.push('[하드 게이트 결과]');
  if (summary.hardGateFailures.length === 0) {
    lines.push('  ✓ 모든 하드 게이트 통과');
  } else {
    for (const reason of summary.hardGateFailures) {
      lines.push(`  ✗ ${reason}`);
    }
  }

  lines.push('');
  lines.push('[진단 경고 (기존 수치 기준 — 미달 사실 유지)]');
  if (summary.diagnosticWarnings.length === 0) {
    lines.push('  ✓ 기존 수치 기준 모두 충족');
  } else {
    for (const reason of summary.diagnosticWarnings) {
      lines.push(`  ! ${reason}`);
    }
  }

  if (summary.dominanceWarnings.length > 0) {
    lines.push('');
    lines.push('[단일 리더 독주 경고 상세]');
    for (const w of summary.dominanceWarnings) {
      lines.push(
        `  ! ${w.profile}: ${w.leaderName}(${w.leaderId}) 평균 ${w.avgTtk}T vs 2위 ${w.runnerUpLeaderId} 평균 ${w.runnerUpAvgTtk}T (${w.speedupRatio}x)`,
      );
    }
  }

  lines.push('');
  lines.push('[적 × 수행 프로파일 격차 (활성 리더 조합 기준, NONE 별도 표기)]');
  lines.push(
    'enemy            | profile  | clear  | softLk | defeat | TTK (min-max / ratio) | DPS (min-max / ratio)     | NONE avgTTK/DPS',
  );
  lines.push(
    '-----------------+----------+--------+--------+--------+-----------------------+---------------------------+----------------',
  );
  for (const g of groups) {
    const enemyCol = g.enemyPresetId.padEnd(16);
    const profCol = g.profile.padEnd(8);
    const clearCol = `${g.clearedRuns}/${g.totalRuns}`.padEnd(6);
    const softCol = String(g.softLockRuns).padEnd(6);
    const defCol = String(g.defeatRuns).padEnd(6);
    const ttkRange =
      g.minTtk !== null && g.maxTtk !== null
        ? `${g.minTtk}-${g.maxTtk}T / ${formatRatio(g.ttkSpreadRatio)}`
        : '-';
    const ttkCol = `${ttkRange}${g.ttkPassed ? '' : ' !'}`.padEnd(21);
    const dpsRange = `${g.minDps.toFixed(0)}-${g.maxDps.toFixed(0)} / ${formatRatio(g.dpsSpreadRatio)}`;
    const dpsCol = `${dpsRange}${g.dpsPassed ? '' : ' !'}`.padEnd(25);
    const noneCol = `${g.noneBaselineAvgTtk ?? '-'}T / ${g.noneBaselineAvgDps.toFixed(0)}`;
    lines.push(
      `${enemyCol} | ${profCol} | ${clearCol} | ${softCol} | ${defCol} | ${ttkCol} | ${dpsCol} | ${noneCol}`,
    );
  }

  lines.push('');
  pushLeaderSummaryLines(lines, report.results);
  lines.push('');
  lines.push('[상위 취약 시나리오 (브라우저 로더 JSON)]');
  lines.push(JSON.stringify(topVulnerable, null, 2));

  return lines.join('\n');
}

export function formatMultiSeedBalanceReport(report: MultiSeedBalanceReport): string {
  const { summary, thresholds, groups, topVulnerable } = report;
  const lines: string[] = [];

  lines.push('=== 퍼즐좋아퍼즐 다중 시드 밸런스 하네스 [PROVISIONAL / Gemini 제안] ===');
  lines.push(
    `Seeds(${summary.seedCount}): [${report.seeds.join(', ')}] | 총 시나리오: ${summary.totalScenarios} (활성 리더 ${summary.activeLeaderScenarios} + NONE 기준선 ${summary.noneBaselineScenarios})`,
  );
  lines.push(
    `하드 게이트(Exit Code): 소프트락=0, 2턴즉사=0, 전 시드 SKILLED≥BASELINE≥FLOOR(DPS), FLOOR 3콤보+ 1.0x 추락률≤${(thresholds.maxFloor3PlusCollapseRate * 100).toFixed(1)}% [PROVISIONAL]`,
  );
  lines.push(
    `진단 경고(기존 수치 기준, 삭제/완화 아님): maxTurns=${thresholds.maxTurns}, TTK≤${thresholds.maxTtkSpreadRatio}x, DPS≤${thresholds.maxDpsSpreadRatio}x, 저점≥×${thresholds.minFloorMultiplier}, FLOOR 1.0x 추락=0%`,
  );
  lines.push('');

  lines.push('[요약 지표 (조합별 다중 시드 평균 기준 + 단일 시드 최악값 진단)]');
  lines.push(`- 하드 게이트(Exit Code): ${summary.hardGatesPassed ? 'PASS' : 'FAIL'}`);
  lines.push(
    `- 진단 경고(기존 수치 기준): ${summary.diagnosticsPassed ? 'PASS' : `WARN (${summary.diagnosticWarnings.length}건 미달 — 통과 완화 아님)`}`,
  );
  lines.push(`- 소프트락(BASELINE/SKILLED): ${summary.softLockCount}건`);
  lines.push(`- 무한대 DPS 격차 그룹(minDPS=0, 소프트락 별도): ${summary.infiniteDpsGroupCount}개`);
  lines.push(`- 2턴 내 즉사: ${summary.earlyDeathCount}건`);
  lines.push(
    `- 패배(전체 활성 리더): ${summary.defeatCount}건 | 시간초과: ${summary.timeoutCount}건`,
  );
  lines.push(
    `- FLOOR 3콤보+ 1.0x 추락(하드 게이트): ${summary.floor3PlusCollapseTurns}/${summary.floor3PlusTotalTurns}턴 (${(summary.floor3PlusCollapseRate * 100).toFixed(2)}%, 상한 ≤ ${(thresholds.maxFloor3PlusCollapseRate * 100).toFixed(1)}%)`,
  );
  lines.push(
    `- FLOOR 전체 1.0x 추락(진단): ${summary.floorCollapseTurns}/${summary.floorTotalTurns}턴 (${(summary.floorCollapseRate * 100).toFixed(1)}%) | 최소 저점 배수: ×${summary.minFloorMultiplier ?? '-'}`,
  );
  lines.push(
    `- 최대 평균 TTK 격차(BASELINE/SKILLED): ${formatRatio(summary.maxTtkSpreadRatio)} | 최대 평균 DPS 격차: ${formatRatio(summary.maxDpsSpreadRatio)}`,
  );
  lines.push(
    `- [진단] 단일 시드 최악 TTK 격차: ${formatRatio(summary.worstSingleSeedTtkSpreadRatio)} | 단일 시드 최악 DPS 격차: ${formatRatio(summary.worstSingleSeedDpsSpreadRatio)}`,
  );
  lines.push(
    `- 전 시드 SKILLED ≥ BASELINE ≥ FLOOR DPS: ${summary.dpsOrderingAllSeedsOk ? 'YES' : 'NO'}`,
  );
  lines.push(`- 단일 리더 독주 경고: ${summary.dominanceWarnings.length}건`);
  lines.push('');
  pushProfileHazardLines(lines, summary.profileHazardStats);
  lines.push('');

  lines.push('[시드별 프로파일 평균 DPS 및 감전 진단]');
  for (const row of summary.seedRows) {
    lines.push(
      `- seed ${String(row.seed).padEnd(5)} | FLOOR ${row.floorAvgDps.toFixed(0).padStart(4)} (감전 ${String(row.floorWireZaps).padStart(3)}) | BASE ${row.baselineAvgDps.toFixed(0).padStart(4)} | SKIL ${row.skilledAvgDps.toFixed(0).padStart(4)} (감전 ${String(row.skilledWireZaps).padStart(3)}) | SKIL≥BASE≥FLR ${row.hasAllProfiles ? (row.dpsOrderingOk ? 'OK' : 'FAIL') : 'N/A'}`,
    );
  }

  lines.push('');
  lines.push('[하드 게이트 결과]');
  if (summary.hardGateFailures.length === 0) {
    lines.push('  ✓ 모든 하드 게이트 통과');
  } else {
    for (const reason of summary.hardGateFailures) {
      lines.push(`  ✗ ${reason}`);
    }
  }

  lines.push('');
  lines.push('[진단 경고 (기존 수치 기준 — 미달 사실 유지)]');
  if (summary.diagnosticWarnings.length === 0) {
    lines.push('  ✓ 기존 수치 기준 모두 충족');
  } else {
    for (const reason of summary.diagnosticWarnings) {
      lines.push(`  ! ${reason}`);
    }
  }

  if (summary.dominanceWarnings.length > 0) {
    lines.push('');
    lines.push('[단일 리더 독주 경고 상세]');
    for (const w of summary.dominanceWarnings) {
      lines.push(
        `  ! ${w.profile}: ${w.leaderName}(${w.leaderId}) 평균 ${w.avgTtk}T vs 2위 ${w.runnerUpLeaderId} 평균 ${w.runnerUpAvgTtk}T (${w.speedupRatio}x)`,
      );
    }
  }

  lines.push('');
  lines.push('[적 × 수행 프로파일 격차 (조합별 평균 TTK/DPS + 단일 시드 최악 진단)]');
  lines.push(
    'enemy            | profile  | clear   | 1T킬 | 평균 TTK (min-max / ratio) | 평균 DPS (min-max / ratio) | 최악단일(TTK/DPS, seed)',
  );
  lines.push(
    '-----------------+----------+---------+------+----------------------------+----------------------------+------------------------',
  );
  for (const g of groups) {
    const enemyCol = g.enemyPresetId.padEnd(16);
    const profCol = g.profile.padEnd(8);
    const clearCol = `${g.clearedRuns}/${g.totalRuns}`.padEnd(7);
    const oneTCol = String(g.oneTurnKills).padEnd(4);
    const ttkRange =
      g.minMeanTtk !== null && g.maxMeanTtk !== null
        ? `${g.minMeanTtk.toFixed(1)}-${g.maxMeanTtk.toFixed(1)}T / ${formatRatio(g.ttkSpreadRatio)}`
        : '-';
    const ttkCol = `${ttkRange}${g.ttkPassed ? '' : ' !'}`.padEnd(26);
    const dpsRange = `${g.minMeanDps.toFixed(0)}-${g.maxMeanDps.toFixed(0)} / ${formatRatio(g.dpsSpreadRatio)}`;
    const dpsCol = `${dpsRange}${g.dpsPassed ? '' : ' !'}`.padEnd(26);
    const worstCol = `${formatRatio(g.worstSingleSeedTtkSpreadRatio)}/${formatRatio(g.worstSingleSeedDpsSpreadRatio)} (${g.worstSingleSeed ?? '-'})`;
    lines.push(
      `${enemyCol} | ${profCol} | ${clearCol} | ${oneTCol} | ${ttkCol} | ${dpsCol} | ${worstCol}`,
    );
  }

  lines.push('');
  pushLeaderSummaryLines(lines, report.results);
  lines.push('');
  lines.push('[상위 취약 시나리오 (브라우저 로더 JSON)]');
  lines.push(JSON.stringify(topVulnerable, null, 2));

  return lines.join('\n');
}
