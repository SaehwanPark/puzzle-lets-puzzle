import type {
  FloorScoutPreview,
  HazardSummaryKind,
  UpcomingBossPreview,
} from '../../domain/run/run-types';
import type {
  Attribute,
  EnemyGimmick,
  LeaderEvaluation,
  OrbColor,
  UnitRoleTag,
} from '../../domain/types';

export const ATTR_LABEL: Readonly<Record<Attribute, string>> = {
  fire: '불',
  water: '물',
  wood: '목',
  light: '빛',
  dark: '암',
};

export const ORB_SYMBOL: Readonly<Record<OrbColor, string>> = {
  fire: '▲',
  water: '●',
  wood: '◆',
  light: '★',
  dark: '▼',
  heal: '♥',
};

export const ROLE_TAG_META: Readonly<
  Record<UnitRoleTag, { readonly label: string; readonly className: string }>
> = {
  offense_engine: { label: '공격 / 엔진', className: 'role-offense' },
  counter_survival: { label: '기믹 / 생존', className: 'role-counter' },
  control_utility: { label: '조작 / 유틸', className: 'role-control' },
};

export const SPEECH_LINES: Readonly<
  Record<string, (e?: { comboCount?: number; amount?: number }) => string>
> = {
  intro: () => '전투 개시. 보드를 조작하라.',
  hit: (e) => `${e?.comboCount ?? 1}콤보. 유효타.`,
  bigCombo: (e) => `${e?.comboCount ?? 4}콤보. 출력 초과.`,
  miss: () => '매칭 없음. 낭비된 턴이다.',
  skill: () => '외부 개입 감지.',
  voidPierced: () => '무효 방벽 관통 확인.',
  voided: () => '기준치 초과. 피해 무효.',
  absorbed: (e) => `흡수 완료. +${e?.amount ?? 0}`,
  resolve: () => '치명상 저지. 잔여 HP 1.',
  telegraph: () => '공격 준비. 다음 턴 타격.',
  hazardTelegraph: () => '방해 구역 전개 예정.',
  lockBroken: () => '잠금 해제 확인.',
  locksClearedByL: () => 'L자 매칭. 잠금 일괄 해제.',
  darkCleansedByCross: () => '십자 매칭. 암흑 정화.',
  tapeBlocked: () => '봉인된 칸. 조작 불가.',
  wireZapped: () => '고압 접촉. 시간 손실.',
  enemyDelayed: () => '행동 주기 지연됨.',
  hazardPaused: () => '방해 장치 일시 정지.',
  attack: (e) => `타격 -${e?.amount ?? 0}`,
  victory: () => '기능 정지…',
};

export type GimmickIconKind =
  'absorb' | 'void' | 'resolve' | 'lock' | 'wire' | 'tape' | 'roulette' | 'cloud' | 'poison';

export const TELEGRAPH_CHIP_META: Readonly<
  Record<
    'lock' | 'dark' | 'cloud' | 'poison' | 'tape' | 'roulette' | 'wire',
    {
      readonly label: string;
      readonly tooltip: string;
      readonly className: string;
      readonly icon?: GimmickIconKind;
    }
  >
> = {
  lock: {
    label: '다음: 잠금',
    tooltip: '다음 턴에 점선 칸 드롭 잠금 · 우클릭 2×2 회전 2회 또는 L자로 해제',
    className: 'gimmick-telegraph-lock',
    icon: 'lock',
  },
  dark: {
    label: '다음: 초암흑',
    tooltip: '다음 턴에 점선 칸 드롭 암흑 · 십자 매칭으로 정화',
    className: 'gimmick-telegraph-dark',
  },
  cloud: {
    label: '다음: 구름',
    tooltip: '다음 턴에 점선 구역 구름 생성 · 커서 주변 3×3으로 투시',
    className: 'gimmick-telegraph-cloud',
    icon: 'cloud',
  },
  poison: {
    label: '다음: 독',
    tooltip: '다음 턴에 점선 칸 독 바닥 생성 · Space 부유 회피 또는 붓질 정화',
    className: 'gimmick-telegraph-poison',
    icon: 'poison',
  },
  tape: {
    label: '다음: 테이프',
    tooltip: '다음 턴에 점선 칸 조작불가 테이프 · Space 홀드 부유로 통과',
    className: 'gimmick-telegraph-tape',
    icon: 'tape',
  },
  roulette: {
    label: '다음: 룰렛',
    tooltip: '다음 턴에 점선 칸 룰렛 생성 · 이동 중 일정 주기로 6색 순환',
    className: 'gimmick-telegraph-roulette',
    icon: 'roulette',
  },
  wire: {
    label: '다음: 전선',
    tooltip: '다음 턴에 점선 경계 고압 전선 · Space 부유 통과 또는 대각선 끝점 스침',
    className: 'gimmick-telegraph-wire',
    icon: 'wire',
  },
};

export interface BadgeChip {
  readonly className: string;
  readonly label: string;
  readonly tip: string;
  readonly icon?: GimmickIconKind;
}

export function formatAttrPair(mainAttr: Attribute, subAttr: Attribute | null): string {
  return `${ATTR_LABEL[mainAttr]}${subAttr ? `/${ATTR_LABEL[subAttr]}` : ''}`;
}

export function formatEnemyGimmickChip(g: EnemyGimmick): BadgeChip {
  switch (g.kind) {
    case 'COMBO_ABSORB':
      return {
        className: 'gimmick-combo',
        label: `${g.threshold}C↓ 흡수 ${g.remainingTurns}T`,
        tip: `${g.threshold + 1}콤보 이상 달성 또는 [E] 흡수 무효 스킬로 돌파`,
        icon: 'absorb',
      };
    case 'DAMAGE_VOID':
      return {
        className: 'gimmick-void',
        label: `${g.threshold}↑ 무효${g.remainingTurns !== null ? ` ${g.remainingTurns}T` : ''}`,
        tip: `3×3 정사각형으로 해당 속성 관통 또는 ${g.threshold} 미만으로 타격`,
        icon: 'void',
      };
    case 'ATTRIBUTE_ABSORB':
      return {
        className: `gimmick-attr attr-${g.attr}`,
        label: `${ATTR_LABEL[g.attr]} 흡수 ${g.remainingTurns}T`,
        tip: `${ATTR_LABEL[g.attr]} 속성 회피, 턴 대기, 또는 [E] 흡수 무효로 돌파`,
        icon: 'absorb',
      };
    case 'RESOLVE': {
      const pct = Math.round(g.minHpRatio * 100);
      return {
        className: 'gimmick-resolve',
        label: `근성 ${pct}%`,
        tip: `HP ${pct}% 이상에서 1로 버팀 · 세로 회복 1줄(추가타)로 마무리`,
        icon: 'resolve',
      };
    }
  }
}

export function formatLeaderTriggerBadge(ev: LeaderEvaluation): {
  readonly className: string;
  readonly label: string;
} | null {
  if (ev.triggeredTier === 'none') return null;
  const prefix = ev.triggeredTier === 'full' ? '리더' : '저점';
  const parts = [`${prefix} ×${ev.atkMultiplier}`];
  if (ev.bonusCombos > 0) parts.push(`+${ev.bonusCombos}C`);
  if (ev.damageReductionRate > 0) parts.push(`-${Math.round(ev.damageReductionRate * 100)}%`);
  return {
    className: ev.triggeredTier === 'full' ? 'leader-badge-full' : 'leader-badge-floor',
    label: parts.join(' '),
  };
}

export function summarizeBoardHazards(preview: FloorScoutPreview): readonly BadgeChip[] {
  const chips: BadgeChip[] = [];
  let lockCount = 0;
  let darkCount = 0;
  for (const row of preview.board.cells) {
    for (const orb of row) {
      if (orb.lockHp > 0) lockCount += 1;
      if (orb.blindTurns > 0) darkCount += 1;
    }
  }
  const poisonCount = Object.keys(preview.hazards.poisonByCell).length;
  const cloudCount = Object.keys(preview.hazards.cloudByCell).length;
  const tapeCount = Object.keys(preview.hazards.tapeByCell).length;
  const rouletteCount = Object.keys(preview.hazards.rouletteByCell).length;
  const wireCount = Object.keys(preview.hazards.wireByEdge).length;

  if (lockCount > 0) {
    chips.push({
      label: `잠금 ${lockCount}칸`,
      className: 'hz-lock',
      tip: '우클릭 2×2 회전 2회 또는 L자로 해제',
      icon: 'lock',
    });
  }
  if (darkCount > 0) {
    chips.push({ label: `초암흑 ${darkCount}칸`, className: 'hz-dark', tip: '십자 매칭으로 정화' });
  }
  if (cloudCount > 0) {
    chips.push({
      label: `구름 ${cloudCount}칸`,
      className: 'hz-cloud',
      tip: '커서 주변 3×3 투시',
      icon: 'cloud',
    });
  }
  if (poisonCount > 0) {
    chips.push({
      label: `독 ${poisonCount}칸`,
      className: 'hz-poison',
      tip: 'Space 부유 회피 또는 붓질 정화',
      icon: 'poison',
    });
  }
  if (tapeCount > 0) {
    chips.push({
      label: `테이프 ${tapeCount}칸`,
      className: 'hz-tape',
      tip: 'Space 홀드 부유로 통과',
      icon: 'tape',
    });
  }
  if (rouletteCount > 0) {
    chips.push({
      label: `룰렛 ${rouletteCount}칸`,
      className: 'hz-roulette',
      tip: '이동 중 1.2초마다 6색 순환 · 감속/정지 연동, 클릭 토글로 원하는 색 포착',
      icon: 'roulette',
    });
  }
  if (wireCount > 0) {
    chips.push({
      label: `고압 전선 ${wireCount}선`,
      className: 'hz-wire',
      tip: 'Space 부유 통과(무감전) 또는 대각선 끝점 스침',
      icon: 'wire',
    });
  }
  const nameMap: Readonly<Record<string, string>> = {
    lock: '잠금',
    dark: '초암흑',
    cloud: '구름',
    poison: '독',
    tape: '테이프',
    roulette: '룰렛',
    wire: '전선',
  };
  const iconMap: Readonly<Record<string, GimmickIconKind | undefined>> = {
    lock: 'lock',
    cloud: 'cloud',
    poison: 'poison',
    tape: 'tape',
    roulette: 'roulette',
    wire: 'wire',
  };
  for (const tg of preview.telegraphedHazards) {
    const count = tg.hazard.kind === 'wire' ? tg.hazard.edges.length : tg.hazard.coords.length;
    const unit = tg.hazard.kind === 'wire' ? '선' : '칸';
    const icon = iconMap[tg.hazard.kind];
    chips.push({
      label: `예고(${tg.turnsUntilApply}T): ${nameMap[tg.hazard.kind] ?? tg.hazard.kind} ${count}${unit}`,
      className: 'hz-telegraph',
      tip: '점선 칸/경계로 다음 적 행동 후 생성',
      ...(icon ? { icon } : {}),
    });
  }
  return chips;
}

export interface NextFloorTag {
  readonly label: string;
  readonly icon?: GimmickIconKind;
}

export interface NextFloorPreviewData {
  readonly headline: string;
  readonly tags: readonly NextFloorTag[];
}

export function buildNextFloorPreviewData(preview: FloorScoutPreview): NextFloorPreviewData {
  const { floor, enemyPreset } = preview;
  const badge =
    floor.badge === 'boss' ? ' [BOSS]' : floor.badge === 'mid_boss' ? ' [MID BOSS]' : '';
  const tags: NextFloorTag[] = [];
  for (const g of enemyPreset.gimmicks) {
    const chip = formatEnemyGimmickChip(g);
    tags.push(chip.icon ? { label: chip.label, icon: chip.icon } : { label: chip.label });
  }
  const hasLock = preview.board.cells.some((row) => row.some((o) => o.lockHp > 0));
  const hasDark = preview.board.cells.some((row) => row.some((o) => o.blindTurns > 0));
  if (hasLock) tags.push({ label: '잠금', icon: 'lock' });
  if (hasDark) tags.push({ label: '초암흑' });
  if (Object.keys(preview.hazards.cloudByCell).length > 0) {
    tags.push({ label: '구름', icon: 'cloud' });
  }
  if (Object.keys(preview.hazards.poisonByCell).length > 0) {
    tags.push({ label: '독', icon: 'poison' });
  }
  if (Object.keys(preview.hazards.tapeByCell).length > 0) {
    tags.push({ label: '테이프', icon: 'tape' });
  }
  if (Object.keys(preview.hazards.rouletteByCell).length > 0) {
    tags.push({ label: '룰렛', icon: 'roulette' });
  }
  if (Object.keys(preview.hazards.wireByEdge).length > 0) {
    tags.push({ label: '전선', icon: 'wire' });
  }
  return {
    headline: `다음 ${floor.floorNumber}F${badge} · ${floor.title} (${ATTR_LABEL[enemyPreset.attr]} ${enemyPreset.maxHp.toLocaleString()} HP)`,
    tags,
  };
}

export interface UpcomingBossSummary {
  readonly headline: string;
  readonly subline: string;
  readonly chips: readonly NextFloorTag[];
}

const HAZARD_SUMMARY_META: Readonly<
  Record<HazardSummaryKind, { readonly label: string; readonly icon?: GimmickIconKind }>
> = {
  lock: { label: '잠금', icon: 'lock' },
  dark: { label: '초암흑' },
  cloud: { label: '구름', icon: 'cloud' },
  poison: { label: '독', icon: 'poison' },
  tape: { label: '테이프', icon: 'tape' },
  roulette: { label: '룰렛', icon: 'roulette' },
  wire: { label: '전선', icon: 'wire' },
};

export function buildUpcomingBossSummary(preview: UpcomingBossPreview): UpcomingBossSummary {
  const { floor, enemyPreset, floorsRemaining, hazardKinds } = preview;
  const chips: NextFloorTag[] = [];
  for (const g of enemyPreset.gimmicks) {
    const chip = formatEnemyGimmickChip(g);
    chips.push(chip.icon ? { label: chip.label, icon: chip.icon } : { label: chip.label });
  }
  for (const kind of hazardKinds) {
    const meta = HAZARD_SUMMARY_META[kind];
    chips.push(meta.icon ? { label: meta.label, icon: meta.icon } : { label: meta.label });
  }
  const distanceLabel = floorsRemaining === 1 ? '다음 층' : '2층 후';
  return {
    headline: `${floor.floorNumber}F 보스 예고 · ${distanceLabel}`,
    subline: `${enemyPreset.name} · ${ATTR_LABEL[enemyPreset.attr]} · HP ${enemyPreset.maxHp.toLocaleString()}`,
    chips,
  };
}

export function formatNextFloorPreviewLine(preview: FloorScoutPreview): string {
  const { floor, enemyPreset } = preview;
  const badge =
    floor.badge === 'boss' ? ' [BOSS]' : floor.badge === 'mid_boss' ? ' [MID BOSS]' : '';
  const tags: string[] = [];
  for (const g of enemyPreset.gimmicks) {
    tags.push(formatEnemyGimmickChip(g).label);
  }
  const hasLock = preview.board.cells.some((row) => row.some((o) => o.lockHp > 0));
  const hasDark = preview.board.cells.some((row) => row.some((o) => o.blindTurns > 0));
  if (hasLock) tags.push('잠금');
  if (hasDark) tags.push('초암흑');
  if (Object.keys(preview.hazards.cloudByCell).length > 0) tags.push('구름');
  if (Object.keys(preview.hazards.poisonByCell).length > 0) tags.push('독');
  if (Object.keys(preview.hazards.tapeByCell).length > 0) tags.push('테이프');
  if (Object.keys(preview.hazards.rouletteByCell).length > 0) tags.push('룰렛');
  if (Object.keys(preview.hazards.wireByEdge).length > 0) tags.push('전선');
  const detail = tags.length > 0 ? tags.join(' · ') : '초기 방해 없음';
  return `다음 ${floor.floorNumber}F${badge} · ${floor.title} (${ATTR_LABEL[enemyPreset.attr]} ${enemyPreset.maxHp.toLocaleString()} HP) — ${detail}`;
}
