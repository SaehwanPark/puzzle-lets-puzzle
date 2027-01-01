import type {
  FloorDef,
  FloorScoutPreview,
  HazardSummaryKind,
  RunEvent,
  UpcomingBossPreview,
} from '../../domain/run/run-types';
import type {
  AttackPacket,
  Attribute,
  EnemyGimmick,
  EnemyPhaseTransition,
  LeaderEvaluation,
  UnitRoleTag,
} from '../../domain/types';

export function fallbackReason(kind: FloorDef['reward']['kind'] | undefined) {
  if (kind === 'draft_3') return '영입 후보 없음 · ';
  if (kind === 'evolve_choice') return '진화 후보 없음 · ';
  return '';
}

export function formatAutoService(
  clear: Extract<RunEvent, { type: 'FLOOR_CLEARED' }>,
  kind: FloorDef['reward']['kind'] | undefined,
) {
  const count = clear.autoService?.reducedSkills;
  const effects = [
    clear.healAmount ? 'HP +' + clear.healAmount : '',
    count ? '출전 스킬 ' + count + '개 대기 1턴 단축' : '',
  ].filter(Boolean);
  return (
    fallbackReason(kind) +
    '자동 정비 · ' +
    (effects.length ? effects.join(' · ') : '추가 회복·단축 대상 없음')
  );
}

export const ATTR_LABEL: Readonly<Record<Attribute, string>> = {
  fire: '불',
  water: '물',
  wood: '목',
  light: '빛',
  dark: '암',
};

export const STRIKE_LABEL: Readonly<Record<AttackPacket['targetMode'], string>> = {
  single: '집중',
  two_way: '2Way',
  all: '광역',
};

export function formationStrikes(packets: readonly AttackPacket[]): string {
  const labels = packets.map(({ attr, targetMode, targetCount }) => {
    const count = targetMode === 'single' ? '' : ` ${targetCount}체`;
    return `${ATTR_LABEL[attr]} ${STRIKE_LABEL[targetMode]}${count}`;
  });
  return [...new Set(labels)].join(' · ');
}

const ENEMY_ATTR_SUFFIX = /\s*\((불|물|목|빛|암)\)$/u;

/** Strip the trailing attribute parenthesis when the HUD already shows an attr badge. */
export function formatEnemyDisplayName(name: string): string {
  return name.replace(ENEMY_ATTR_SUFFIX, '');
}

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
  intro: () => '',
  hit: () => '',
  bigCombo: () => '',
  miss: () => '',
  skill: () => '',
  voidPierced: () => '틈이 뚫렸군.',
  voided: () => '과하면 튕긴다.',
  absorbed: () => '오히려 양분이지.',
  resolve: () => '한 번에 꺾이진 않는다.',
  telegraph: () => '다가온다.',
  hazardTelegraph: () => '판이 곧 흔들린다.',
  lockBroken: () => '금이 갔다.',
  locksClearedByL: () => '모서리에 풀리는군.',
  darkCleansedByCross: () => '사방이 트였다.',
  tapeBlocked: () => '바닥에선 못 지나.',
  wireZapped: () => '닿으면 깎인다.',
  enemyDelayed: () => '늦춰졌군.',
  hazardPaused: () => '멈춰 선 건가.',
  phaseShift: () => '결이 바뀐다.',
  attack: () => '',
  victory: () => '',
};

export type GimmickIconKind =
  | 'absorb'
  | 'void'
  | 'resolve'
  | 'lock'
  | 'wire'
  | 'tape'
  | 'roulette'
  | 'cloud'
  | 'poison'
  | 'dark';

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
    icon: 'dark',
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
        tip: `${g.threshold + 1}콤보 이상 달성 또는 흡수 무효 스킬로 돌파`,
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
        tip: `${ATTR_LABEL[g.attr]} 속성 회피, 턴 대기, 또는 흡수 무효로 돌파`,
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

export function phaseWarning(phase: EnemyPhaseTransition) {
  const pct = Math.round(phase.hpRatioThreshold * 100);
  const attr = phase.attrChange ? ' ' + ATTR_LABEL[phase.attrChange] : '';
  const changes = phase.gimmicksReplace?.map((g) => formatEnemyGimmickChip(g).label) ?? [];
  if (phase.releaseGuard) changes.push('장벽 해제');
  if (phase.voidAfterTurn) {
    changes.push('한 턴 뒤 ' + formatEnemyGimmickChip(phase.voidAfterTurn).label);
  }
  return [`HP ${pct}%${attr} 전환`, ...changes].join(' · ');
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
    chips.push({
      label: `초암흑 ${darkCount}칸`,
      className: 'hz-dark',
      tip: '십자 매칭으로 정화',
      icon: 'dark',
    });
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
      tip: '이동 중 6색 순환 · 감속/정지 연동, 클릭 토글로 원하는 색 포착',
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
  for (const tg of preview.telegraphedHazards) {
    const count = tg.hazard.kind === 'wire' ? tg.hazard.edges.length : tg.hazard.coords.length;
    const unit = tg.hazard.kind === 'wire' ? '선' : '칸';
    const { label, icon } = HAZARD_SUMMARY_META[tg.hazard.kind];
    const owner =
      preview.encounter.enemies.length > 1
        ? preview.encounter.enemies.find((e) => e.id === tg.ownerId)
        : undefined;
    const interval =
      tg.hazard.kind === 'roulette' && tg.hazard.intervalMs
        ? ` · ${tg.hazard.intervalMs / 1000}초 간격`
        : '';
    chips.push({
      label: `${owner ? owner.name + ' · ' : ''}${label} ${count}${unit} · ${tg.turnsUntilApply}턴 후${interval}`,
      className: 'hz-telegraph',
      tip: '점선 칸이나 경계에 생성됩니다. 예고한 적을 격파하면 취소됩니다.',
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

/** Announce the linked pair together. The individual forecasts use current HP in scout. */
function bossPairTags(floor: FloorDef): NextFloorTag[] {
  const actors = floor.encounter?.enemies;
  if (!actors || actors.length < 2) return [];
  const tags: NextFloorTag[] = [];
  const byTurn = new Map<number, { name: string; damage: number }[]>();
  for (const { preset, allyGuard } of actors) {
    if (allyGuard) {
      const target = actors.find((a) => a.id === allyGuard.targetId);
      if (target) {
        const { name, attackDamage, attackIntervalTurns, attackCycle } = target.preset;
        tags.push({
          label: `${preset.name} → ${name} 방어 +${allyGuard.defenseBonus} · ${allyGuard.remainingTurns}턴`,
        });
        if (!attackCycle) {
          tags.push({ label: `${name} ${attackIntervalTurns}턴째 ${attackDamage} 피해 (경감 전)` });
        }
      }
    }
    const cycle = preset.attackCycle;
    if (!cycle) continue;
    const due = preset.attackIntervalTurns + cycle.chargeTurns;
    byTurn.set(due, [...(byTurn.get(due) ?? []), { name: preset.name, damage: cycle.heavyDamage }]);
  }
  for (const [turn, group] of byTurn) {
    const hits = group.map((g) => g.damage);
    const prefix = group.length === 1 ? group[0]?.name + ' ' : '';
    const sum = hits.reduce((total, hit) => total + hit, 0);
    tags.push({
      label: `${prefix}${turn}턴째 강타 ${hits.length > 1 ? hits.join(' + ') + ' = ' : ''}${sum} (경감 전)`,
    });
  }
  return tags;
}

export function buildNextFloorPreviewData(preview: FloorScoutPreview): NextFloorPreviewData {
  const { floor, encounter } = preview;
  const badge = floor.badge
    ? ' [' + { boss: 'BOSS', mid_boss: 'MID BOSS', elite: '정예', rest: '정비' }[floor.badge] + ']'
    : '';
  const tags = bossPairTags(floor);
  for (const warning of preview.telegraphedHazards) {
    const owner = encounter.enemies.find((e) => e.id === warning.ownerId);
    const prefix = owner && encounter.enemies.length > 1 ? owner.name + ' ' : '';
    const { label, icon } = HAZARD_SUMMARY_META[warning.hazard.kind];
    tags.push({
      label: `${prefix}${label} 예고 · ${warning.turnsUntilApply}턴 후`,
      ...(icon ? { icon } : {}),
    });
  }
  const party = encounter.enemies
    .map((enemy) => {
      const prefix = encounter.enemies.length > 1 ? enemy.name + ' ' : '';
      for (const g of enemy.gimmicks) {
        const chip = formatEnemyGimmickChip(g);
        tags.push({
          label:
            prefix + chip.label + (g.kind === 'ATTRIBUTE_ABSORB' ? ' · 해당 색은 적 HP 회복' : ''),
          ...(chip.icon ? { icon: chip.icon } : {}),
        });
      }
      if (enemy.attackCycle && encounter.enemies.length === 1) {
        const due = enemy.attackIntervalTurns + enemy.attackCycle.chargeTurns;
        tags.push({ label: `${prefix}${due}턴째 강타 ${enemy.attackCycle.heavyDamage} (경감 전)` });
      }
      if (enemy.phaseTransition) {
        tags.push({ label: prefix + phaseWarning(enemy.phaseTransition) });
      }
      return `${ATTR_LABEL[enemy.attr]} ${enemy.maxHp.toLocaleString()} HP`;
    })
    .join(' · ');
  const hasLock = preview.board.cells.some((row) => row.some((o) => o.lockHp > 0));
  const hasDark = preview.board.cells.some((row) => row.some((o) => o.blindTurns > 0));
  if (hasLock) tags.push({ label: '잠금', icon: 'lock' });
  if (hasDark) tags.push({ label: '초암흑', icon: 'dark' });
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
    headline: `다음 ${floor.floorNumber}F${badge} · ${floor.title} (${party})`,
    tags,
  };
}

export interface UpcomingBossSummary {
  readonly headline: string;
  readonly subline: string;
  readonly chips: readonly NextFloorTag[];
}

export const HAZARD_SUMMARY_META: Readonly<
  Record<HazardSummaryKind, { readonly label: string; readonly icon?: GimmickIconKind }>
> = {
  lock: { label: '잠금', icon: 'lock' },
  dark: { label: '초암흑', icon: 'dark' },
  cloud: { label: '구름', icon: 'cloud' },
  poison: { label: '독', icon: 'poison' },
  tape: { label: '테이프', icon: 'tape' },
  roulette: { label: '룰렛', icon: 'roulette' },
  wire: { label: '전선', icon: 'wire' },
};

export function buildUpcomingBossSummary(preview: UpcomingBossPreview): UpcomingBossSummary {
  const { floor, enemyPreset, floorsRemaining, hazardKinds } = preview;
  const chips = bossPairTags(floor);
  const pair =
    floor.encounter && floor.encounter.enemies.length > 1 ? floor.encounter.enemies : undefined;
  for (const { preset } of pair ?? [{ preset: enemyPreset }]) {
    for (const g of preset.gimmicks) {
      const chip = formatEnemyGimmickChip(g);
      const label = pair ? `${preset.name} ${chip.label}` : chip.label;
      chips.push(chip.icon ? { label, icon: chip.icon } : { label });
    }
  }
  const cycle = enemyPreset.attackCycle;
  if (cycle && !pair)
    chips.push({
      label: `${enemyPreset.attackIntervalTurns + cycle.chargeTurns}턴째 강타 ${cycle.heavyDamage} (경감 전)`,
    });
  for (const kind of hazardKinds) {
    const meta = HAZARD_SUMMARY_META[kind];
    chips.push(meta.icon ? { label: meta.label, icon: meta.icon } : { label: meta.label });
  }
  if (enemyPreset.phaseTransition) chips.push({ label: phaseWarning(enemyPreset.phaseTransition) });
  const distanceLabel = floorsRemaining === 1 ? '다음 층' : '2층 후';
  return {
    headline: `${floor.floorNumber}F 보스 예고 · ${distanceLabel}`,
    subline: pair
      ? pair
          .map(
            ({ preset }) =>
              `${preset.name} · ${ATTR_LABEL[preset.attr]} ${preset.maxHp.toLocaleString()} HP`,
          )
          .join(' / ')
      : `${formatEnemyDisplayName(enemyPreset.name)} · ${ATTR_LABEL[enemyPreset.attr]} · HP ${enemyPreset.maxHp.toLocaleString()}`,
    chips,
  };
}

export function formatNextFloorPreviewLine(preview: FloorScoutPreview): string {
  const { headline, tags } = buildNextFloorPreviewData(preview);
  return `${headline} — ${tags.map((t) => t.label).join(' · ') || '초기 방해 없음'}`;
}
