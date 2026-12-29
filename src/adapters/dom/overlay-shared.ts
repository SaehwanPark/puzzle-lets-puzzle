import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { Attribute, EnemyGimmick, OrbColor, UnitRoleTag } from '../../domain/types';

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

export interface BadgeChip {
  readonly className: string;
  readonly label: string;
  readonly tip: string;
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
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
        tip: `${g.threshold + 1}콤보 이상 또는 흡수 무효 스킬로 돌파`,
      };
    case 'DAMAGE_VOID':
      return {
        className: 'gimmick-void',
        label: `${g.threshold}↑ 무효${g.remainingTurns !== null ? ` ${g.remainingTurns}T` : ''}`,
        tip: `3×3 정사각형 관통 또는 ${g.threshold} 미만으로 타격`,
      };
    case 'ATTRIBUTE_ABSORB':
      return {
        className: `gimmick-attr attr-${g.attr}`,
        label: `${ATTR_LABEL[g.attr]} 흡수 ${g.remainingTurns}T`,
        tip: `${ATTR_LABEL[g.attr]} 속성 회피, 턴 대기, 또는 흡수 무효 스킬`,
      };
    case 'RESOLVE': {
      const pct = Math.round(g.minHpRatio * 100);
      return {
        className: 'gimmick-resolve',
        label: `근성 ${pct}%`,
        tip: `HP ${pct}% 이상에서 1로 생존 · 세로 회복 1줄(추가타)로 마무리`,
      };
    }
  }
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
    });
  }
  if (poisonCount > 0) {
    chips.push({
      label: `독 ${poisonCount}칸`,
      className: 'hz-poison',
      tip: 'Space 부유 회피 또는 붓질 정화',
    });
  }
  if (tapeCount > 0) {
    chips.push({
      label: `테이프 ${tapeCount}칸`,
      className: 'hz-tape',
      tip: 'Space 홀드 부유로 통과',
    });
  }
  if (wireCount > 0) {
    chips.push({
      label: `고압 전선 ${wireCount}선`,
      className: 'hz-wire',
      tip: 'Space 부유 통과(무감전) 또는 대각선 끝점 스침',
    });
  }
  for (const tg of preview.telegraphedHazards) {
    const count = tg.hazard.kind === 'wire' ? tg.hazard.edges.length : tg.hazard.coords.length;
    const unit = tg.hazard.kind === 'wire' ? '선' : '칸';
    const nameMap: Readonly<Record<string, string>> = {
      lock: '잠금',
      dark: '초암흑',
      cloud: '구름',
      poison: '독',
      tape: '테이프',
      wire: '전선',
    };
    chips.push({
      label: `예고(${tg.turnsUntilApply}T): ${nameMap[tg.hazard.kind] ?? tg.hazard.kind} ${count}${unit}`,
      className: 'hz-telegraph',
      tip: '점선 칸/경계로 다음 적 행동 후 생성',
    });
  }
  return chips;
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
