import { PROVISIONAL_CONFIG, PROVISIONAL_RUN_CONFIG } from '../../config/provisional';
import type { ExecutionProfile } from '../types';
import { runMultiSeedRunSimulation } from './run-aggregate';
import type { RunSimReport } from './run-policy-types';

export interface RunCliResult {
  readonly exitCode: number;
  readonly output: string;
}

function parseSeeds(args: readonly string[]): readonly number[] {
  const multiIdx = args.indexOf('--seeds');
  if (multiIdx !== -1 && args[multiIdx + 1]) {
    const parsed = (args[multiIdx + 1] ?? '')
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n));
    if (parsed.length > 0) return parsed;
  }
  const singleIdx = args.indexOf('--seed');
  if (singleIdx !== -1 && args[singleIdx + 1]) {
    const parsed = Number.parseInt(args[singleIdx + 1] ?? '', 10);
    if (Number.isFinite(parsed)) return [parsed];
  }
  return PROVISIONAL_CONFIG.balanceSeeds;
}

function parseProfiles(args: readonly string[]): readonly ExecutionProfile[] {
  if (args.includes('--with-floor')) {
    return ['FLOOR', 'BASELINE', 'SKILLED'];
  }
  return ['BASELINE', 'SKILLED'];
}

export function formatRunSimReport(report: RunSimReport): string {
  const { summary } = report;
  const lines: string[] = [];

  lines.push('=== 퍼즐좋아퍼즐 런 단위 헤드리스 시뮬레이션 [PROVISIONAL / Gemini 제안] ===');
  lines.push(
    `Seeds(${report.seeds.length}): [${report.seeds.join(', ')}] | 정책: ${report.policyIds.length}종 | 프로파일: [${report.battleProfiles.join(', ')}] | 총 ${summary.totalRuns}런 | 실행 시간: ${report.elapsedMs}ms`,
  );
  lines.push(
    `전체 결과: 클리어 ${summary.clearedRuns}/${summary.totalRuns} | 패배 ${summary.defeatRuns} | 소프트락 ${summary.softLockCount} | 1F~2F 즉사 ${summary.earlyDeathCount}`,
  );
  lines.push(`총 턴 비교 기준: ${summary.runTtkSpreadBasis}`);
  lines.push('');

  lines.push('[하드 게이트 (실패 시 Exit Code 1)]');
  for (const gate of summary.hardGates) {
    lines.push(`  ${gate.passed ? '✓ PASS' : '✗ FAIL'} | ${gate.label}: ${gate.detail}`);
  }
  lines.push('');

  lines.push('[진단 경고 (하드 게이트 별도, 기존 수치 기준 유지)]');
  for (const diag of summary.diagnostics) {
    lines.push(`  ${diag.warned ? '! WARN' : '✓ OK  '} | ${diag.label}: ${diag.detail}`);
  }
  lines.push('');

  lines.push('[정책 × 전투 프로파일 집계]');
  lines.push(
    'policy                 | profile  | clear | def | sLk | eDth | avgT(all/clr) | avgSwap | avgHP(clr)',
  );
  lines.push(
    '-----------------------+----------+-------+-----+-----+------+---------------+---------+-----------',
  );
  for (const row of summary.policyProfileStats) {
    const policyCol = row.runPolicyId.padEnd(22);
    const profCol = row.battleProfile.padEnd(8);
    const clearCol = `${row.clearedRuns}/${row.totalRuns}`.padEnd(5);
    const defCol = String(row.defeatRuns).padEnd(3);
    const slkCol = String(row.softLockRuns).padEnd(3);
    const edCol = String(row.earlyDeathRuns).padEnd(4);
    const turnsCol =
      `${row.avgTotalTurnsAll.toFixed(2)}/${row.avgTotalTurnsCleared?.toFixed(2) ?? '-'}`.padEnd(
        13,
      );
    const swapCol = row.avgSwaps.toFixed(2).padEnd(7);
    const hpCol = row.avgFinalHpCleared?.toFixed(1) ?? '-';
    lines.push(
      `${policyCol} | ${profCol} | ${clearCol} | ${defCol} | ${slkCol} | ${edCol} | ${turnsCol} | ${swapCol} | ${hpCol}`,
    );
  }
  lines.push('');

  lines.push('[정책별 A/B 진화 선택 요약]');
  for (const policyId of report.policyIds) {
    const picks = report.runs
      .filter((r) => r.runPolicyId === policyId)
      .flatMap((r) => r.evolutionHistory);
    if (picks.length === 0) {
      lines.push(`  ${policyId.padEnd(22)} | 진화 없음`);
      continue;
    }
    const counts = new Map<string, number>();
    for (const p of picks) {
      const key = `${p.unitId}:${p.branch}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const branchA = picks.filter((p) => p.branch === 'A').length;
    const branchB = picks.filter((p) => p.branch === 'B').length;
    const breakdown = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([k, n]) => `${k}(${n})`)
      .join(', ');
    lines.push(`  ${policyId.padEnd(22)} | A=${branchA} B=${branchB} | ${breakdown}`);
  }
  lines.push('');

  lines.push('[상위 취약 런 북마크 (브라우저 취약 런 로더 JSON)]');
  lines.push(JSON.stringify(report.topVulnerableBookmarks, null, 2));
  return lines.join('\n');
}

export function runSimCli(args: readonly string[] = []): RunCliResult {
  const seeds = parseSeeds(args);
  const battleProfiles = parseProfiles(args);
  const report = runMultiSeedRunSimulation(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
    seeds,
    battleProfiles,
    thresholds: PROVISIONAL_CONFIG.balanceThresholds,
  });

  const output = args.includes('--json')
    ? JSON.stringify(report, null, 2)
    : formatRunSimReport(report);
  return {
    exitCode: report.summary.hardGatesPassed ? 0 : 1,
    output,
  };
}
