import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { EnemyGimmick, PartyUnit, SkillEffect } from '../../domain/types';
import { extractFloorThreats } from '../../sim/run/run-counter-eval';
import { formatEnemyGimmickChip } from './formatters';

export interface CounterSource {
  readonly unit: PartyUnit;
  readonly remainingCooldown: number;
}

interface Answer {
  readonly label: string;
  readonly alternative: string;
  readonly applies: (effect: SkillEffect) => boolean;
  /** A setup or time aid is not guaranteed to remove the underlying hazard. */
  readonly kind: 'direct' | 'support';
  readonly threat?: string;
}

function tools(brushCleanses: boolean) {
  return {
    absorb: {
      label: '흡수 무효',
      kind: 'direct',
      alternative: '흡수색을 피하거나 요구 콤보를 넘기기 · 지속 종료까지 버티기',
      applies: (e) => e.kind === 'BYPASS_ABSORB',
    },
    void: {
      label: '3×3 생성',
      kind: 'support',
      alternative: '해당 공격색 3×3 관통 또는 타격당 기준 미만으로 공격',
      applies: (e) =>
        e.kind === 'LINE_CONVERT' && e.targetMode === 'square_3x3' && e.primaryColor !== 'heal',
    },
    resolve: {
      label: '회복 세로줄 생성',
      kind: 'support',
      alternative: '회복 세로줄 추가타 또는 HP를 깎은 뒤 후속 공격',
      applies: (e) =>
        (e.kind === 'GRAVITY_DAMAGE' && !!e.verticalHealCol) ||
        (e.kind === 'LINE_CONVERT' && e.orientation === 'col' && e.primaryColor === 'heal'),
    },
    lock: {
      label: '잠금 해제',
      kind: 'direct',
      alternative: 'L자 매치로 잠금 해제 · 부분 해제는 영역 내만 적용',
      applies: (e) =>
        (e.kind === 'LINE_CONVERT' && !!e.unlockTarget) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.unlockAll),
    },
    poison: {
      label: '독 정화',
      kind: 'direct',
      alternative: '독 칸 피하기 · 붓질은 지나간 독 칸만 정화',
      applies: (e) =>
        (e.kind === 'BRUSH_PAINT' && brushCleanses) ||
        (e.kind === 'BOARD_REFRESH_6COLOR' && !!e.cleansePoison),
    },
    dark: {
      label: '암흑 해제',
      kind: 'direct',
      alternative: '십자 매치로 정화',
      applies: () => false,
    },
    delay: {
      label: '표적 지연',
      kind: 'direct',
      alternative: '선택한 적 격파로 공격·예고 취소 · 이미 생긴 방해는 남음',
      applies: (e) => e.kind === 'ENEMY_DELAY',
    },
    pause: {
      label: '전체 예고 정지',
      kind: 'direct',
      alternative: '예고 전 격파 · 공격과 기존 방해 경과는 계속',
      applies: (e) => e.kind === 'HAZARD_PAUSE',
    },
    time: {
      label: '조작 시간 지원',
      kind: 'support',
      alternative: '전선·테이프 우회 · 구름은 커서 주변 투시 · 룰렛 색 타이밍 맞추기',
      applies: (e) =>
        e.kind === 'TIME_SCALE' ||
        (e.kind === 'ROTATE_RESET_OR_FREE_HOVER' && !!e.freeHoverDurationMs) ||
        (e.kind === 'GRAVITY_DAMAGE' && !!e.freeHoverDurationMs),
    },
    shield: {
      label: '강타 경감·지연',
      kind: 'support',
      alternative: '차지 중 격파 · 회복 매치·L자·리더 경감으로 생존',
      applies: (e) =>
        e.kind === 'CONVERT_AND_SHIELD' ||
        (e.kind === 'LINE_CONVERT' && (e.shieldReductionRate ?? 0) > 0) ||
        e.kind === 'ENEMY_DELAY',
    },
  } satisfies Record<string, Answer>;
}

/** All owned tools, even if the next enemy doesn't need one. */
export function poolCounterTools(pool: readonly CounterSource[], brushCleanses: boolean) {
  return Object.values(tools(brushCleanses)).flatMap((tool) => {
    const sources = pool.filter((s) => tool.applies(s.unit.skill.effect));
    return sources.length ? [{ label: tool.label, kind: tool.kind, sources }] : [];
  });
}

/** Only public current-floor mechanics and announced hazards; never assume skills guarantee a clear. */
export function compareCounters(
  preview: FloorScoutPreview,
  current: readonly CounterSource[],
  proposed: readonly CounterSource[],
  brushCleanses: boolean,
  includePublicPhase = true,
) {
  const t = extractFloorThreats(preview);
  const catalog = tools(brushCleanses);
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
  const gimmicks = (...kinds: EnemyGimmick['kind'][]) =>
    preview.encounter.enemies
      .flatMap((enemy) =>
        enemy.gimmicks
          .filter((g) => kinds.includes(g.kind))
          .map((g) => formatEnemyGimmickChip(g).label),
      )
      .join(' · ');
  const warningSource = (kind: 'lock' | 'poison' | 'dark') => {
    if (!group) return '';
    const warnings = preview.telegraphedHazards.filter((t) => t.hazard.kind === kind);
    const names = preview.encounter.enemies
      .filter((e) => warnings.some((t) => t.ownerId === e.id))
      .map((e) => e.name);
    return names.length ? names.join('·') + ' 예고 · ' : '공용 · ';
  };
  const answers: Answer[] = [];
  function add(answer: Answer, prefix = '', threat?: string) {
    answers.push({ ...answer, label: prefix + answer.label, ...(threat ? { threat } : {}) });
  }
  if (t.hasComboAbsorb || t.absorbedAttrs.length) {
    add(
      {
        ...catalog.absorb,
        alternative: [
          t.absorbedAttrs.length > 0 && '흡수색 피하기',
          t.hasComboAbsorb && '요구 콤보를 넘기기',
          '지속 종료까지 버티기',
        ]
          .filter(Boolean)
          .join(' · '),
      },
      owners('ATTRIBUTE_ABSORB', 'COMBO_ABSORB'),
      gimmicks('ATTRIBUTE_ABSORB', 'COMBO_ABSORB'),
    );
  }
  if (t.hasVoid) add(catalog.void, owners('DAMAGE_VOID'), gimmicks('DAMAGE_VOID'));
  if (t.hasResolve) add(catalog.resolve, owners('RESOLVE'), gimmicks('RESOLVE'));
  if (t.hasLock) add(catalog.lock, warningSource('lock'), '잠금');
  if (t.hasPoison) add(catalog.poison, warningSource('poison'), '독');
  if (t.hasDark) add({ ...catalog.dark, label: '암흑 직접 해제' }, warningSource('dark'), '암흑');
  if (t.hasTelegraph && group) {
    add(catalog.delay, '', '적별 예고');
    add(catalog.pause, '', '보드 방해 예고');
  } else if (t.hasTelegraph) {
    add(
      {
        ...catalog.delay,
        label: '예고 지연',
        alternative: '이미 깔린 방해는 남음 · 적 지연과 보드 예고 정지는 다름',
        applies: (e) => catalog.delay.applies(e) || catalog.pause.applies(e),
      },
      '',
      '예고',
    );
  }
  if (t.hasWire || t.hasTape || t.hasCloud || t.hasRoulette) {
    add(
      {
        ...catalog.time,
        alternative: [
          (t.hasWire || t.hasTape) && '전선·테이프 우회',
          t.hasCloud && '구름은 커서 주변 투시',
          t.hasRoulette && '룰렛 색 타이밍 맞추기',
        ]
          .filter(Boolean)
          .join(' · '),
      },
      '',
      [t.hasWire && '전선', t.hasTape && '테이프', t.hasCloud && '구름', t.hasRoulette && '룰렛']
        .filter(Boolean)
        .join(' · '),
    );
  }
  if (preview.encounter.enemies.some((e) => e.attackCycle)) add(catalog.shield, '', '예고된 강타');
  if (preview.encounter.enemies.some((e) => e.allyGuard)) {
    add(
      {
        label: '장벽 공략',
        kind: 'support',
        alternative: '장벽 제공자 먼저 격파 또는 유지 시간·4개 직선 방어 관통 활용',
        applies: () => false,
      },
      '',
      '동료 보호',
    );
  }
  // The scout only discloses replacement details for solo enemies (and a guard release).
  // Do not expose a multi-enemy hidden phase script or reward-screen forecast.
  if (includePublicPhase) {
    for (const enemy of preview.encounter.enemies) {
      const phase = enemy.phaseTransition;
      if (!phase || (group && !(enemy.allyGuard && phase.releaseGuard))) continue;
      const prefix = (group ? enemy.name + ' · ' : '') + '전환 후 · ';
      const future = [
        ...(phase.gimmicksReplace ?? []),
        ...(phase.voidAfterTurn ? [phase.voidAfterTurn] : []),
      ];
      const groups = [
        {
          tool: catalog.absorb,
          list: future.filter((g) => g.kind === 'ATTRIBUTE_ABSORB' || g.kind === 'COMBO_ABSORB'),
        },
        { tool: catalog.void, list: future.filter((g) => g.kind === 'DAMAGE_VOID') },
        { tool: catalog.resolve, list: future.filter((g) => g.kind === 'RESOLVE') },
      ];
      for (const { tool, list } of groups) {
        if (list.length)
          add(
            tool,
            prefix,
            '전환 후 ' + list.map((g) => formatEnemyGimmickChip(g).label).join(' · '),
          );
      }
    }
  }
  return answers.map(({ label, alternative, applies, kind, threat }) => {
    const sources = (team: readonly CounterSource[]) =>
      team.filter((s) => applies(s.unit.skill.effect));
    const before = sources(current);
    const after = sources(proposed);
    const ready = (team: readonly CounterSource[]) => team.some((s) => s.remainingCooldown === 0);
    const status: '유지' | '상실' | '확보' | '공백' = ready(before)
      ? ready(after)
        ? '유지'
        : '상실'
      : ready(after)
        ? '확보'
        : '공백';
    return { label, alternative, before, after, status, kind, threat };
  });
}

export function counterSourceText(s: CounterSource): string {
  return s.unit.name + (s.remainingCooldown ? ` ${s.remainingCooldown}T 대기` : ' 준비');
}

export function counterReadiness(sources: readonly CounterSource[], kind: Answer['kind']) {
  if (sources.some((s) => s.remainingCooldown === 0))
    return kind === 'direct' ? '스킬 준비' : '보조 스킬 준비';
  if (sources.length) return '스킬 대기';
  return '직접 대응 스킬 없음';
}
