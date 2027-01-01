import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  PROVISIONAL_RUN_SEEDS,
} from '../../config/provisional';
import type { ExecutionProfile } from '../types';
import { formatLowComboAudit } from './cli-audit';
import { runMultiSeedRunSimulation } from './run-aggregate';
import { AUDIT_SEEDS, runLowComboAudit } from './run-audit';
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
  return args.includes('--audit') ? AUDIT_SEEDS : PROVISIONAL_RUN_SEEDS;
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
    `전체 결과: 클리어 ${summary.clearedRuns}/${summary.totalRuns} | 패배 ${summary.defeatRuns} | 정체 의심 ${summary.softLockCount} | 그 외 턴 상한 ${summary.timeoutCount} | 1F~2F 즉사 ${summary.earlyDeathCount} | 6F 진입 즉사 ${summary.zone2EntryDeathCount} | 11F 진입 즉사 ${summary.zone3EntryDeathCount}`,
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
    'policy                 | profile  | clear | def | sLk | cap | eDth | avgT(all/clr) | avgSwap | avgHP(clr)',
  );
  lines.push(
    '-----------------------+----------+-------+-----+-----+-----+------+---------------+---------+-----------',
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
      `${policyCol} | ${profCol} | ${clearCol} | ${defCol} | ${slkCol} | ${String(row.timeoutRuns).padEnd(3)} | ${edCol} | ${turnsCol} | ${swapCol} | ${hpCol}`,
    );
  }
  lines.push('');

  lines.push('[16기 유닛 제시·선택·출전 (SCOUT_COUNTER_SWAP)]');
  lines.push(
    'unitId                  | 이름  | 역할             | 제시 | 선택 | 선택률 | 출전런 | 출전층 | 상태',
  );
  lines.push(
    '------------------------+-------+------------------+------+------+--------+--------+--------+----------------',
  );
  const statusLabel: Readonly<Record<string, string>> = {
    starter: '스타터',
    active: '활성',
    never_offered: '미출현',
    offered_not_picked: '제시 후 미선택',
    picked_not_deployed: '영입 후 미출전',
  };
  for (const u of summary.unitSelectionStats) {
    const rate = u.pickRate !== null ? `${Math.round(u.pickRate * 100)}%` : '-';
    lines.push(
      `${u.unitId.padEnd(23)} | ${u.name.padEnd(5)} | ${(u.roleTag ?? '-').padEnd(16)} | ${String(u.offeredCount).padStart(4)} | ${String(u.pickedCount).padStart(4)} | ${rate.padStart(6)} | ${String(u.deployedRunCount).padStart(6)} | ${String(u.deployedFloorCount).padStart(6)} | ${statusLabel[u.status] ?? u.status}`,
    );
  }
  lines.push('');

  lines.push('[구역별·층별 난이도 지표 (전투 중 최저 HP 기준)]');
  lines.push(
    '층  | 구역 | 적 프리셋     | 전체평균 | SCOUT | NO_SWAP | WORST | 평균최저HP | 최저HP | 패배 | 정체의심 | 그 외 상한',
  );
  lines.push(
    '----+------+---------------+----------+-------+---------+-------+------------+--------+------+----------+-----------',
  );
  for (const fl of summary.floorStats) {
    lines.push(
      `${`${fl.floorNumber}F`.padStart(3)} | ${`Z${fl.zoneIndex}`.padEnd(4)} | ${fl.enemyPresetId.padEnd(13)} | ${`${fl.avgTurnsAll.toFixed(2)}T`.padStart(8)} | ${(fl.avgTurnsScout !== null ? `${fl.avgTurnsScout.toFixed(2)}T` : '-').padStart(5)} | ${(fl.avgTurnsNoSwap !== null ? `${fl.avgTurnsNoSwap.toFixed(2)}T` : '-').padStart(7)} | ${(fl.avgTurnsWorst !== null ? `${fl.avgTurnsWorst.toFixed(2)}T` : '-').padStart(5)} | ${`${Math.round(fl.avgMinHpRatio * 100)}%`.padStart(10)} | ${`${Math.round(fl.lowestHpRatio * 100)}%`.padStart(6)} | ${String(fl.defeatCount).padStart(4)} | ${String(fl.softLockCount).padStart(8)} | ${String(fl.timeoutCount).padStart(9)}`,
    );
  }
  const zs = summary.zoneSummary;
  const z3Part =
    zs.floor11AvgTurns !== null
      ? ` vs Z3 ${zs.zone3AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zs.zone3LowestHpRatio * 100)}%) | Z2/Z1 ${zs.zoneTurnJumpRatio !== null ? `${zs.zoneTurnJumpRatio.toFixed(2)}x` : '-'} | Z3/Z2 ${zs.zone3VsZone2TurnJumpRatio !== null ? `${zs.zone3VsZone2TurnJumpRatio.toFixed(2)}x` : '-'} | Z3/Z1 ${zs.zone3VsZone1TurnJumpRatio !== null ? `${zs.zone3VsZone1TurnJumpRatio.toFixed(2)}x` : '-'}`
      : ` | Z2/Z1 ${zs.zoneTurnJumpRatio !== null ? `${zs.zoneTurnJumpRatio.toFixed(2)}x` : '-'}`;
  lines.push(
    `구역 요약: Z1 ${zs.zone1AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zs.zone1LowestHpRatio * 100)}%) vs Z2 ${zs.zone2AvgTurnsPerFloor.toFixed(2)}T/F(최저HP ${Math.round(zs.zone2LowestHpRatio * 100)}%)${z3Part} | 6F 진입 즉사 ${zs.zone2EntryDeathCount}건 | 11F 진입 즉사 ${zs.zone3EntryDeathCount}건`,
  );
  if (zs.floor11AvgTurns !== null || zs.floor15AvgTurns !== null) {
    lines.push(
      `15층 핵심: 11F 진입 평균 ${zs.floor11AvgTurns !== null ? `${zs.floor11AvgTurns.toFixed(2)}T` : '-'}(최저HP ${Math.round((zs.floor11LowestHpRatio ?? 1) * 100)}%, 즉사 ${zs.zone3EntryDeathCount}건) | 15F 최종 보스 평균 ${zs.floor15AvgTurns !== null ? `${zs.floor15AvgTurns.toFixed(2)}T` : '-'}(최저HP ${Math.round((zs.floor15LowestHpRatio ?? 1) * 100)}%, 패배 ${zs.floor15DefeatCount}/${zs.floor15RunCount}건, 2페이즈 전환 ${zs.floor15PhaseShiftCount}/${zs.floor15RunCount}런=${((zs.floor15PhaseShiftRate ?? 0) * 100).toFixed(1)}%)`,
    );
  }
  lines.push('');

  lines.push('[정책별 A/B 진화 선택 요약 (전체 / 5F·10F 분리)]');
  for (const policyId of report.policyIds) {
    const policyRuns = report.runs.filter((r) => r.runPolicyId === policyId);
    const picks = policyRuns.flatMap((r) => r.evolutionHistory);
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
    const f5Picks = policyRuns
      .flatMap((r) => r.floors)
      .filter((f) => f.floorNumber === 5)
      .map((f) => f.evolutionPicked)
      .filter((p): p is NonNullable<typeof p> => p !== null);
    const f10Picks = policyRuns
      .flatMap((r) => r.floors)
      .filter((f) => f.floorNumber === 10)
      .map((f) => f.evolutionPicked)
      .filter((p): p is NonNullable<typeof p> => p !== null);
    const f5A = f5Picks.filter((p) => p.branch === 'A').length;
    const f5B = f5Picks.filter((p) => p.branch === 'B').length;
    const f10A = f10Picks.filter((p) => p.branch === 'A').length;
    const f10B = f10Picks.filter((p) => p.branch === 'B').length;
    const f10Counts = new Map<string, number>();
    for (const p of f10Picks) {
      const key = `${p.unitId}:${p.branch}`;
      f10Counts.set(key, (f10Counts.get(key) ?? 0) + 1);
    }
    const f10Summary = [...f10Counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([k, n]) => `${k}(${n})`)
      .join(', ');
    const breakdown = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([k, n]) => `${k}(${n})`)
      .join(', ');
    lines.push(
      `  ${policyId.padEnd(22)} | A=${branchA} B=${branchB} (5F: A=${f5A}/B=${f5B}, 10F: A=${f10A}/B=${f10B}) | ${breakdown}`,
    );
    if (f10Summary) {
      lines.push(`    └ 10F 2차 진화 상위: ${f10Summary}`);
    }
  }
  lines.push('');

  lines.push('[상위 취약 런 북마크 (브라우저 취약 런 로더 JSON)]');
  lines.push(JSON.stringify(report.topVulnerableBookmarks, null, 2));
  return lines.join('\n');
}

export function runSimCli(args: readonly string[] = []): RunCliResult {
  const seeds = parseSeeds(args);
  if (args.includes('--audit')) {
    const audit = runLowComboAudit(seeds);
    return {
      exitCode: audit.difficulties.every((d) => d.baseline.hardGatesPassed) ? 0 : 1,
      output: args.includes('--json') ? JSON.stringify(audit) : formatLowComboAudit(audit),
    };
  }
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
