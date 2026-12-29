import type { BalanceReport } from './types';

function formatRatio(val: number | null): string {
  if (val === null) return '-';
  if (!Number.isFinite(val)) return 'Infinity';
  return `${val.toFixed(2)}x`;
}

export function formatBalanceReport(report: BalanceReport): string {
  const { summary, thresholds, groups, topVulnerable } = report;
  const lines: string[] = [];

  lines.push('=== 퍼즐좋아퍼즐 밸런스 하네스 [PROVISIONAL / Gemini 제안] ===');
  lines.push(
    `Seed: ${report.seed} | 총 시나리오: ${summary.totalScenarios} (활성 리더 ${summary.activeLeaderScenarios} + NONE 기준선 ${summary.noneBaselineScenarios})`,
  );
  lines.push(
    `기준(balanceThresholds): maxTurns=${thresholds.maxTurns}, TTK≤${thresholds.maxTtkSpreadRatio}x, DPS≤${thresholds.maxDpsSpreadRatio}x, 저점≥×${thresholds.minFloorMultiplier}, 소프트락=0, 2턴즉사=0`,
  );
  lines.push('');

  lines.push('[요약 지표]');
  lines.push(`- 결과: ${summary.passed ? 'PASS' : 'FAIL'}`);
  lines.push(`- 소프트락(BASELINE/SKILLED): ${summary.softLockCount}건`);
  lines.push(`- 무한대 DPS 격차 그룹(minDPS=0, 소프트락 별도): ${summary.infiniteDpsGroupCount}개`);
  lines.push(`- 2턴 내 즉사: ${summary.earlyDeathCount}건`);
  lines.push(
    `- 패배(전체 활성 리더): ${summary.defeatCount}건 | 시간초과: ${summary.timeoutCount}건`,
  );
  lines.push(
    `- FLOOR 1.0x 추락: ${summary.floorCollapseTurns}/${summary.floorTotalTurns}턴 (${(summary.floorCollapseRate * 100).toFixed(1)}%) | 최소 저점 배수: ×${summary.minFloorMultiplier ?? '-'}`,
  );
  lines.push(
    `- 최대 TTK 격차(BASELINE/SKILLED): ${formatRatio(summary.maxTtkSpreadRatio)} | 최대 DPS 격차: ${formatRatio(summary.maxDpsSpreadRatio)}`,
  );
  lines.push(
    `- 조작·방해 집계(활성 리더): 전선감전 ${summary.totalWireZaps}회 | 테이프차단 ${summary.totalTapeBlocks}회 | 독피격 ${summary.totalPoisonHits}회 | 부유사용 ${summary.totalHoverUses}턴 | 회전사용 ${summary.totalRotateUses}턴 | 스킬사용 ${summary.totalSkillUses}턴`,
  );
  lines.push(`- 단일 리더 독주 경고: ${summary.dominanceWarnings.length}건`);

  if (summary.failedChecks.length > 0) {
    lines.push('');
    lines.push('[미달 항목]');
    for (const reason of summary.failedChecks) {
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
  lines.push('[리더별 요약 (활성 리더 기준)]');
  const leaderIds = [
    ...new Set(report.results.filter((r) => r.leaderPolicyKind !== 'NONE').map((r) => r.leaderId)),
  ];
  for (const lid of leaderIds) {
    const lRuns = report.results.filter((r) => r.leaderId === lid);
    const name = lRuns[0]?.leaderName ?? lid;
    const floorRuns = lRuns.filter((r) => r.profile === 'FLOOR');
    const floorMin =
      floorRuns.length > 0 ? Math.min(...floorRuns.map((r) => r.minLeaderMultiplier)) : 1;
    const floorCollapse = floorRuns.reduce((s, r) => s + r.floorCollapseTurns, 0);
    const skilledRuns = lRuns.filter((r) => r.profile === 'SKILLED' && r.outcome === 'VICTORY');
    const avgSkilledTtk =
      skilledRuns.length > 0
        ? (skilledRuns.reduce((s, r) => s + r.turnsPlayed, 0) / skilledRuns.length).toFixed(2)
        : '-';
    const avgSkilledDps =
      lRuns.filter((r) => r.profile === 'SKILLED').length > 0
        ? (
            lRuns.filter((r) => r.profile === 'SKILLED').reduce((s, r) => s + r.avgDps, 0) /
            lRuns.filter((r) => r.profile === 'SKILLED').length
          ).toFixed(0)
        : '-';
    lines.push(
      `- ${name} (${lid}): FLOOR 최소 ×${floorMin} (1.0x 추락 ${floorCollapse}턴) | SKILLED 평균 ${avgSkilledTtk}T / ${avgSkilledDps} DPS`,
    );
  }

  lines.push('');
  lines.push('[상위 취약 시나리오 (브라우저 로더 JSON)]');
  lines.push(JSON.stringify(topVulnerable, null, 2));

  return lines.join('\n');
}
