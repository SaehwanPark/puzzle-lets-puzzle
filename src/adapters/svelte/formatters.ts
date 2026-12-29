import type { FloorScoutPreview } from '../../domain/run/run-types';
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
  dark: '☾',
  heal: '♥',
};

export const ROLE_TAG_META: Readonly<
  Record<UnitRoleTag, { readonly label: string; readonly className: string }>
> = {
  offense_engine: { label: '공격 / 엔진', className: 'role-offense' },
  counter_survival: { label: '기믹 / 생존', className: 'role-counter' },
};

export const SPEECH_LINES: Readonly<
  Record<string, (e?: { comboCount?: number; amount?: number }) => string>
> = {
  intro: () => '어서 와! 오른쪽 보드를 굴려 날 쳐보라고!',
  hit: (e) => `${e?.comboCount ?? 1}콤보? 꽤 따끔한데!`,
  bigCombo: (e) => `으악! ${e?.comboCount ?? 4}콤보 멜로디는 반칙이야!`,
  miss: () => '어라? 매칭이 하나도 없네!',
  skill: () => '잠깐, 그 키보드 스킬은 뭐야?!',
  voidPierced: () => '내 무효 방벽이 뚫렸어?!',
  voided: () => '흠, 무효 기준을 넘겨봤자 소용없지!',
  absorbed: (e) => `맛있군! +${e?.amount ?? 0} 흡수했다!`,
  resolve: () => '아직 안 쓰러진다! 근성으로 버텼다!',
  telegraph: () => '다음 턴에 강하게 칠 거다! 준비해!',
  hazardTelegraph: () => '다음 턴에 보드를 어지럽혀 주마!',
  lockBroken: () => '잠금을 힘으로 비틀어 깨다니?!',
  locksClearedByL: () => 'L자로 봉인이 전부 풀렸어?!',
  darkCleansedByCross: () => '십자 빛에 어둠이 걷히다니!',
  tapeBlocked: () => '테이프로 막힌 칸은 잡을 수 없어!',
  wireZapped: () => '찌릿! 전선엔 조심하라고!',
  enemyDelayed: () => '으윽… 시간이 멈춰버렸어!',
  hazardPaused: () => '방해 장치가 얼어붙었어?!',
  attack: (e) => `받아라! -${e?.amount ?? 0}!`,
  victory: () => '완패다… 손맛 좀 봤어?',
};

export type GimmickIconKind =
  'absorb' | 'void' | 'resolve' | 'lock' | 'wire' | 'tape' | 'cloud' | 'poison';

export const TELEGRAPH_CHIP_META: Readonly<
  Record<
    'lock' | 'dark' | 'cloud' | 'poison' | 'tape' | 'wire',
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
    wire: '전선',
  };
  const iconMap: Readonly<Record<string, GimmickIconKind | undefined>> = {
    lock: 'lock',
    cloud: 'cloud',
    poison: 'poison',
    tape: 'tape',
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
  if (Object.keys(preview.hazards.wireByEdge).length > 0) {
    tags.push({ label: '전선', icon: 'wire' });
  }
  return {
    headline: `다음 ${floor.floorNumber}F${badge} · ${floor.title} (${ATTR_LABEL[enemyPreset.attr]} ${enemyPreset.maxHp.toLocaleString()} HP)`,
    tags,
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
  if (Object.keys(preview.hazards.wireByEdge).length > 0) tags.push('전선');
  const detail = tags.length > 0 ? tags.join(' · ') : '초기 방해 없음';
  return `다음 ${floor.floorNumber}F${badge} · ${floor.title} (${ATTR_LABEL[enemyPreset.attr]} ${enemyPreset.maxHp.toLocaleString()} HP) — ${detail}`;
}
