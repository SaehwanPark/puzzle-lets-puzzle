import { DIFFICULTY_LABELS } from '../../config';
import type { runLowComboAudit } from './run-audit';

export function formatLowComboAudit(report: ReturnType<typeof runLowComboAudit>): string {
  const { board, turnDurationMs, skyfall, maxTurns, seeds } = report;
  const lines = [
    `P0 · ${board.rows}×${board.cols} · ${turnDurationMs}ms · 낙차 ${skyfall ? 'ON' : 'OFF'} · 층당 ${maxTurns}턴 · 시드 ${seeds.join(', ')}`,
    '기존 세 프로파일만 하드 게이트 적용. NOVICE는 별도 진단이며 사람의 성공률을 뜻하지 않음.',
    '종료 순서 = 완주/패배/상한(진행)/상한(끝 3턴 무진전). 직접 = 첫 웨이브(스킬 포함).',
    '피해 = 직접 1~2콤보 턴의 평균 적 HP 감소량(0 포함). 리더 = 완충+최대 발동 턴.',
  ];
  for (const { difficulty, baseline, profiles, runs, afterCap } of report.difficulties) {
    const gates = baseline.hardGates.filter((g) => g.passed).length;
    lines.push(
      '',
      `[${DIFFICULTY_LABELS[difficulty]}] 기존 완주 ${baseline.clearedRuns}/${baseline.totalRuns} · 게이트 ${gates}/${baseline.hardGates.length}`,
    );
    for (const gate of baseline.hardGates.filter((g) => !g.passed)) {
      lines.push(`  미달 ${gate.label} · ${gate.detail}`);
    }
    for (const item of baseline.diagnostics.filter((d) => d.warned)) {
      lines.push(`  경고 ${item.label} · ${item.detail}`);
    }
    lines.push(
      '프로파일 | 종료 | 15F | 턴(미판정) | 직접 0/1/2/3+ | 평균 직접+낙차+보너스 | 피해 | 양수/저점 | 리더/저점',
    );
    for (const row of profiles) {
      const { direct, low, supply, lowWithoutSkyfall: plain } = row;
      lines.push(
        [
          row.profile.padEnd(8),
          [row.cleared, row.defeated, row.timeout, row.stalledAtCap].join('/'),
          row.reached15,
          `${row.attempts}(${row.unresolved})`,
          [direct.zero, direct.one, direct.two, direct.threePlus].join('/'),
          [direct.mean, row.skyfall.mean, row.bonus.mean].join('+'),
          low.meanDamage ?? '—',
          low.turns ? `${low.positive}/${low.turns}` : '—',
          low.turns ? `${low.floor + low.full}/${low.turns}` : '—',
        ].join(' | '),
      );
      if (row.profile !== 'NOVICE') continue;
      const attack = row.lowAttackWithoutSkyfall;
      lines.push(
        `  낙차 없는 직접 1~2 · 평균 피해 ${plain.meanDamage ?? '—'} · 양수 ${plain.positive}/${plain.turns} · 리더 ${plain.floor + plain.full}/${plain.turns}`,
        `  그중 출전 공격색 매치 · 평균 피해 ${attack.meanDamage ?? '—'} · 양수 ${attack.positive}/${attack.turns} · 리더 ${attack.floor + attack.full}/${attack.turns}`,
        `  주속성 3개 미만 · 전체판 ${supply.boardShort} · 보이는 이동 가능 칸 ${supply.visibleShort} (붓질 중 ${supply.brushActive}, 미편성 ${supply.unequipped}, CD 공백 ${supply.cooldownGap}, 준비 ${supply.ready})`,
        `  부족 시 재사용 대기 ${supply.cooling}턴 · 주속성 직접 매치 · 공급 사용 턴 ${supply.matchedAfterCast}/${supply.casts} · 잔여 붓질 턴 ${supply.matchedWithCarry}/${supply.brushActive}`,
        `  영입/강화·회복/진화 ${row.drafts}/${row.bonuses}/${row.evolutions} · 흡수/무효/근성 ${row.absorbed}/${row.voided}/${row.resolve}턴`,
      );
    }
    for (const seed of seeds) {
      const outcomes = runs
        .filter((r) => r.battleProfile === 'NOVICE' && r.seed === seed)
        .map((r) => `${r.runPolicyId} ${r.reachedFloorNumber}F ${r.outcome}`);
      lines.push(`  NOVICE ${seed} · ${outcomes.join(' / ')}`);
    }
    if (afterCap.length > 0) {
      const defeats = afterCap.filter((entry) => entry.phase === 'RUN_DEFEAT').length;
      lines.push(
        `  별도 관찰(위 집계 제외) · 상한 직후 한 턴에 패배 ${defeats}/${afterCap.length}`,
      );
    }
  }
  return lines.join('\n');
}
