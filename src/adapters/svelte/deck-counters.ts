import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { EnemyGimmick, PartyUnit, SkillEffect } from '../../domain/types';
import { extractFloorThreats } from '../../sim/run/run-counter-eval';

interface Source {
  readonly unit: PartyUnit;
  readonly remainingCooldown: number;
}

interface Answer {
  readonly label: string;
  readonly alternative: string;
  readonly applies: (effect: SkillEffect) => boolean;
}

/** Count only named tools against scouted threats. A tool on CD can't help on turn one. */
export function compareCounters(
  preview: FloorScoutPreview,
  current: readonly Source[],
  proposed: readonly Source[],
  brushCleanses: boolean,
) {
  const t = extractFloorThreats(preview);
  const group = preview.encounter.enemies.length > 1;
  const owners = (...kinds: EnemyGimmick['kind'][]) => {
    if (!group) return '';
    return (
      preview.encounter.enemies
        .filter((enemy) => enemy.gimmicks.some((g) => kinds.includes(g.kind)))
        .map((enemy) => enemy.name)
        .join('·') + ' · '
    );
  };
  const warningSource = (kind: 'lock' | 'poison' | 'dark') => {
    if (!group) return '';
    const warnings = preview.telegraphedHazards.filter((t) => t.hazard.kind === kind);
    const names = preview.encounter.enemies
      .filter((e) => warnings.some((t) => t.ownerId === e.id))
      .map((e) => e.name);
    return names.length ? names.join('·') + ' 예고 · ' : '공용 · ';
  };
  const answers: Answer[] = [];
  function add(label: string, alternative: string, applies: Answer['applies']) {
    answers.push({ label, alternative, applies });
  }
  if (t.hasComboAbsorb || t.absorbedAttrs.length) {
    add(
      owners('ATTRIBUTE_ABSORB', 'COMBO_ABSORB') + '흡수 무효',
      '콤보 조건·흡수색을 확인하세요',
      (e) => e.kind === 'BYPASS_ABSORB',
    );
  }
  if (t.hasVoid) {
    add(
      owners('DAMAGE_VOID') + '3×3 생성',
      '공격색 3×3으로 관통',
      (e) =>
        e.kind === 'LINE_CONVERT' && e.targetMode === 'square_3x3' && e.primaryColor !== 'heal',
    );
  }
  if (t.hasResolve) {
    add(
      owners('RESOLVE') + '회복 세로줄 생성',
      '직접 회복 세로줄로 추가타',
      (e) =>
        (e.kind === 'GRAVITY_DAMAGE' && !!e.verticalHealCol) ||
        (e.kind === 'LINE_CONVERT' && e.orientation === 'col' && e.primaryColor === 'heal'),
    );
  }
  if (t.hasLock) {
    add(
      warningSource('lock') + '잠금 해제',
      'L자 매치로 해제',
      (e) =>
        (e.kind === 'LINE_CONVERT' && !!e.unlockTarget) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.unlockAll),
    );
  }
  if (t.hasPoison) {
    add(
      warningSource('poison') + '독 정화',
      '붓질은 지나간 독 칸만 정화',
      (e) =>
        (e.kind === 'BRUSH_PAINT' && brushCleanses) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.cleansePoison),
    );
  }
  if (t.hasDark) add(warningSource('dark') + '암흑 직접 해제', '십자 매치로 정화', () => false);
  if (t.hasTelegraph && group) {
    add('표적 지연', '선택한 적의 공격·예고만 정지', (e) => e.kind === 'ENEMY_DELAY');
    add(
      '전체 예고 정지',
      '공격과 방해 경과는 계속 · 룰렛 색 정지',
      (e) => e.kind === 'HAZARD_PAUSE',
    );
  } else if (t.hasTelegraph) {
    add(
      '예고 지연',
      '이미 깔린 방해는 남아요',
      (e) => e.kind === 'HAZARD_PAUSE' || e.kind === 'ENEMY_DELAY',
    );
  }
  if (t.hasWire || t.hasTape || t.hasCloud || t.hasRoulette) {
    add(
      '조작 시간 지원',
      t.hasCloud ? '구름은 커서 주변 3×3 투시' : '전선·테이프 등은 직접 피해야 해요',
      (e) => e.kind === 'TIME_SCALE',
    );
  }
  return answers.map(({ label, alternative, applies }) => {
    const sources = (team: readonly Source[]) => team.filter((s) => applies(s.unit.skill.effect));
    const before = sources(current);
    const after = sources(proposed);
    const ready = (team: readonly Source[]) => team.some((s) => s.remainingCooldown === 0);
    const status: '유지' | '상실' | '확보' | '공백' = ready(before)
      ? ready(after)
        ? '유지'
        : '상실'
      : ready(after)
        ? '확보'
        : '공백';
    return { label, alternative, before, after, status };
  });
}
