import type { PartyUnit } from '../domain/types';
import { PROVISIONAL_LEADERS } from './leaders';
import { PROVISIONAL_CONTROL_PARTY, PROVISIONAL_PARTY } from './parties';
import { runStarters } from './starter-leaders';
import { PROVISIONAL_NEW_SIX_UNITS } from './units-new';

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 임시 10기 유닛풀.
 * 기존 6기(기본 4 + 지연·방해정지 2)를 유지하고 기존 전투 스킬 프리미티브·리더 아키타입 조합으로 4기를 추가했다.
 * 기존 샌드박스용 PROVISIONAL_PARTY / PROVISIONAL_CONTROL_PARTY / PROVISIONAL_WEAK_PARTY는 변경하지 않는다.
 */
const PROVISIONAL_DRAFT_ROLE_BY_ID: Readonly<
  Record<string, 'offense_engine' | 'counter_survival'>
> = {
  'proto-fire-painter': 'offense_engine',
  'proto-chrono-walker': 'offense_engine',
  'proto-abyss-breaker': 'counter_survival',
  'proto-radiant-guard': 'counter_survival',
  'proto-time-stopper': 'counter_survival',
  'proto-ward-keeper': 'counter_survival',
};

const PROVISIONAL_EXISTING_SIX: readonly PartyUnit[] = [
  ...runStarters,
  ...PROVISIONAL_CONTROL_PARTY.filter(
    (unit) => !PROVISIONAL_PARTY.some((starter) => starter.id === unit.id),
  ),
].map((unit) => {
  const withRole = {
    ...unit,
    roleTag: PROVISIONAL_DRAFT_ROLE_BY_ID[unit.id] ?? 'offense_engine',
  };
  // [PROVISIONAL / Slice 6c] 런 풀 매듭(1T 방해정지) 쿨타임 4→3 (굳은매듭 A 2T cd=3 아래 유지, 샌드박스 control 프리셋 무수정)
  if (unit.id === 'proto-ward-keeper') {
    return {
      ...withRole,
      skill: {
        ...withRole.skill,
        cooldownTurns: 3,
      },
    };
  }
  return withRole;
});

const PROVISIONAL_EXTRA_FOUR: readonly PartyUnit[] = [
  {
    id: 'proto-tide-aegis',
    slotIndex: 0,
    name: '밀물',
    mainAttr: 'water',
    subAttr: 'wood', // [PROVISIONAL] Slice 3c 후속: water/light 중복(시간 봉인사) 해소 및 5F 물 보스 부속성 대응
    baseAtk: 165, // [PROVISIONAL] Slice 5e: 145 → 165 (볕담과 역할 중복 구간 화력 보정)
    baseRcv: 45,
    roleTag: 'counter_survival', // [PROVISIONAL] Slice 3c 후속: 유일한 다중턴 방어막(2T) + 세로 회복 5개 근성 특화
    skill: {
      keyLabel: 'Q',
      name: '밀물 방호막',
      shortLabel: '회복5 + 방어45% 2T',
      description:
        '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 45% 감소 (세로 회복 추가타·근성 대응)',
      cooldownTurns: 3, // [PROVISIONAL] Slice 6c: 4 → 3 (큰밀물 A 회복6+50% 2T cd=3 아래 유지)
      effect: {
        kind: 'CONVERT_AND_SHIELD',
        toColor: 'heal',
        count: 5,
        reductionRate: 0.45,
        durationTurns: 2,
      },
    },
    leaderSkill: PROVISIONAL_LEADERS.shape,
  },
  {
    id: 'proto-moss-scribe',
    slotIndex: 0,
    name: '그늘숲',
    mainAttr: 'wood',
    subAttr: 'dark',
    baseAtk: 190, // [PROVISIONAL] Slice 6c: 175 → 190 (깊은숲 A 225 아래 유지)
    baseRcv: 20,
    roleTag: 'offense_engine', // [PROVISIONAL] Slice 3c: 3F 독 정화 + 5F 물 보스 역상성 목 붓질 6.5s
    skill: {
      keyLabel: 'Q',
      name: '그늘숲 도색',
      shortLabel: '목 변환 6.5s',
      description: '6.5초 동안 지나간 칸을 목 드롭으로 변환 (독 정화)',
      cooldownTurns: 2, // [PROVISIONAL] Slice 5e: 3 → 2 (노을 cd=3 대비 고속 독 정화 붓질 차별화)
      effect: { kind: 'BRUSH_PAINT', targetColor: 'wood', durationMs: 6500 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  {
    id: 'proto-dawn-chime',
    slotIndex: 0,
    name: '새벽',
    mainAttr: 'light',
    subAttr: 'wood', // [PROVISIONAL] Slice 3c: 5F 불 흡수 함정 제거 + 2F/3F 암 상성·5F 물 상성
    baseAtk: 155,
    baseRcv: 45,
    roleTag: 'offense_engine', // [PROVISIONAL] Slice 3c: 테이프·전선·콤보 흡수 돌파용 장시간 감속(+2.5s)
    skill: {
      keyLabel: 'Q',
      name: '새벽 감속',
      shortLabel: '슬로우 +2.5s',
      description: '5초간 타이머 속도 0.45배 + 2.5초 연장',
      cooldownTurns: 3,
      effect: { kind: 'TIME_SCALE', factor: 0.45, durationMs: 5000, bonusTimeMs: 2500 },
    },
    leaderSkill: PROVISIONAL_LEADERS.healCross,
  },
  {
    id: 'proto-void-lancer',
    slotIndex: 0,
    name: '검은창',
    mainAttr: 'dark',
    subAttr: 'water',
    baseAtk: 185,
    baseRcv: 15,
    roleTag: 'offense_engine', // [PROVISIONAL]
    skill: {
      keyLabel: 'Q',
      name: '흡수 차단',
      shortLabel: '흡수 무효 1T',
      description: '1턴 동안 콤보·속성 흡수 기믹 무시',
      cooldownTurns: 3, // [PROVISIONAL] Slice 5e: 4 → 3 (스타터 너울 cd=4 대비 고속 흡수 차단 차별화)
      effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
];

export const provisionalUnitPool: readonly PartyUnit[] = [
  ...PROVISIONAL_EXISTING_SIX,
  ...PROVISIONAL_EXTRA_FOUR,
  ...PROVISIONAL_NEW_SIX_UNITS,
];
