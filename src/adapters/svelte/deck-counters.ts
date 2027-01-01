import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { PartyUnit, SkillEffect } from '../../domain/types';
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
  const answers: Answer[] = [];
  function add(label: string, alternative: string, applies: Answer['applies']) {
    answers.push({ label, alternative, applies });
  }
  if (t.hasComboAbsorb || t.absorbedAttrs.length) {
    add('흡수 무효', '콤보 조건·흡수색을 확인하세요', (e) => e.kind === 'BYPASS_ABSORB');
  }
  if (t.hasVoid) {
    add(
      '3×3 생성',
      '공격색 3×3으로 관통',
      (e) =>
        e.kind === 'LINE_CONVERT' && e.targetMode === 'square_3x3' && e.primaryColor !== 'heal',
    );
  }
  if (t.hasResolve) {
    add(
      '회복 세로줄 생성',
      '직접 회복 세로줄로 추가타',
      (e) =>
        (e.kind === 'GRAVITY_DAMAGE' && !!e.verticalHealCol) ||
        (e.kind === 'LINE_CONVERT' && e.orientation === 'col' && e.primaryColor === 'heal'),
    );
  }
  if (t.hasLock) {
    add(
      '잠금 해제',
      'L자 매치로 해제',
      (e) =>
        (e.kind === 'LINE_CONVERT' && !!e.unlockTarget) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.unlockAll),
    );
  }
  if (t.hasPoison) {
    add(
      '독 정화',
      '붓질은 지나간 독 칸만 정화',
      (e) =>
        (e.kind === 'BRUSH_PAINT' && brushCleanses) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.cleansePoison),
    );
  }
  if (t.hasDark) add('암흑 직접 해제', '십자 매치로 정화', () => false);
  if (t.hasTelegraph) {
    add(
      '예고 지연',
      '이미 깔린 방해는 남아요',
      (e) => e.kind === 'HAZARD_PAUSE' || e.kind === 'ENEMY_DELAY',
    );
  }
  if (t.hasWire || t.hasTape || t.hasCloud || t.hasRoulette) {
    add('조작 시간 지원', '전선·테이프 등은 직접 피해야 해요', (e) => e.kind === 'TIME_SCALE');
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
