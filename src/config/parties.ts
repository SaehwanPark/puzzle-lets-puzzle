import type { PartyPresetConfig, PartyUnit } from '../domain/types';
import { PROVISIONAL_LEADERS } from './leaders';

const SLOT_ABYSS_BREAKER: PartyUnit = {
  id: 'proto-abyss-breaker',
  slotIndex: 2,
  name: '심해 해체사',
  mainAttr: 'water',
  subAttr: 'dark',
  baseAtk: 150,
  baseRcv: 25,
  skill: {
    keyLabel: 'E',
    name: '흡수 차단',
    shortLabel: '흡수 무효 1T',
    description: '1턴 동안 콤보·속성 흡수 기믹 무시',
    cooldownTurns: 4,
    effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
  },
  leaderSkill: PROVISIONAL_LEADERS.shape,
};

const SLOT_RADIANT_GUARD: PartyUnit = {
  id: 'proto-radiant-guard',
  slotIndex: 3,
  name: '백광 수호자',
  mainAttr: 'light',
  subAttr: 'wood',
  baseAtk: 130,
  baseRcv: 45,
  skill: {
    keyLabel: 'R',
    name: '회복·방호',
    shortLabel: '회복3 + 방어',
    description: '무작위 드롭 3개를 회복으로 변환 + 1턴 피해 35% 감소',
    cooldownTurns: 3,
    effect: {
      kind: 'CONVERT_AND_SHIELD',
      toColor: 'heal',
      count: 3,
      reductionRate: 0.35,
      durationTurns: 1,
    },
  },
  leaderSkill: PROVISIONAL_LEADERS.healCross,
};

/**
 * [PROVISIONAL] Slice 2a/2c-1 실험용 임시 파티 4기.
 * 최종 16기 유닛풀·A/B 진화가 아닌 전투 규칙/기믹/리더 아키타입 검증용 데이터다.
 */
export const PROVISIONAL_PARTY: readonly PartyUnit[] = [
  {
    id: 'proto-fire-painter',
    slotIndex: 0,
    name: '열선 설계사',
    mainAttr: 'fire',
    subAttr: 'light',
    baseAtk: 160,
    baseRcv: 20,
    skill: {
      keyLabel: 'Q',
      name: '화염 도색',
      shortLabel: '화염 변환 5s',
      description: '5초 동안 지나간 칸을 불 드롭으로 변환',
      cooldownTurns: 3,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 5000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
  {
    id: 'proto-chrono-walker',
    slotIndex: 1,
    name: '시차 조율사',
    mainAttr: 'wood',
    subAttr: 'fire',
    baseAtk: 140,
    baseRcv: 30,
    skill: {
      keyLabel: 'W',
      name: '시간 감속',
      shortLabel: '슬로우 +1.5s',
      description: '4.5초간 타이머 속도 0.5배 + 1.5초 연장',
      cooldownTurns: 3,
      effect: { kind: 'TIME_SCALE', factor: 0.5, durationMs: 4500, bonusTimeMs: 1500 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  SLOT_ABYSS_BREAKER,
  SLOT_RADIANT_GUARD,
];

/**
 * [PROVISIONAL] Slice 2b-2 지연·방해정지 테스트용 파티 프리셋.
 * 기존 4슬롯 기본 파티(PROVISIONAL_PARTY)는 유지하고 상단 프리셋 전환으로 체험한다.
 */
export const PROVISIONAL_CONTROL_PARTY: readonly PartyUnit[] = [
  {
    id: 'proto-time-stopper',
    slotIndex: 0,
    name: '정지 통제관',
    mainAttr: 'water',
    subAttr: 'light',
    baseAtk: 150,
    baseRcv: 30,
    skill: {
      keyLabel: 'Q',
      name: '행동 지연',
      shortLabel: '적 지연 2T',
      description: '적 공격 카운터와 보드 방해 예고 카운트다운을 2턴 정지',
      cooldownTurns: 4,
      effect: { kind: 'ENEMY_DELAY', turns: 2 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
  {
    id: 'proto-ward-keeper',
    slotIndex: 1,
    name: '차단 통제관',
    mainAttr: 'wood',
    subAttr: 'light',
    baseAtk: 140,
    baseRcv: 35,
    skill: {
      keyLabel: 'W',
      name: '방해 동결',
      shortLabel: '방해정지 1T',
      description: '적 공격은 진행하되 보드 방해 실체화와 신규 예고를 1턴 동결',
      cooldownTurns: 4,
      effect: { kind: 'HAZARD_PAUSE', durationTurns: 1 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  SLOT_ABYSS_BREAKER,
  SLOT_RADIANT_GUARD,
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 2c-2 밸런스 하네스용 의도적 비시너지·비카운터 최악 편성.
 * 흡수무효·지연·방해정지·방어막 없음 + 부속성 없음 + 불 2기 중복으로 속성 불일치/흡수 취약.
 */
export const PROVISIONAL_WEAK_PARTY: readonly PartyUnit[] = [
  {
    id: 'proto-weak-light',
    slotIndex: 0,
    name: '섬광 관측병',
    mainAttr: 'light',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'Q',
      name: '단기 감속',
      shortLabel: '슬로우 +1s',
      description: '3초간 타이머 속도 0.6배 + 1초 연장',
      cooldownTurns: 4,
      effect: { kind: 'TIME_SCALE', factor: 0.6, durationMs: 3000, bonusTimeMs: 1000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
  {
    id: 'proto-weak-fire-a',
    slotIndex: 1,
    name: '화력 보조 A',
    mainAttr: 'fire',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'W',
      name: '단기 화염 도색',
      shortLabel: '화염 변환 4s',
      description: '4초 동안 지나간 칸을 불 드롭으로 변환',
      cooldownTurns: 4,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 4000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  {
    id: 'proto-weak-fire-b',
    slotIndex: 2,
    name: '화력 보조 B',
    mainAttr: 'fire',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'E',
      name: '단기 화염 도색',
      shortLabel: '화염 변환 4s',
      description: '4초 동안 지나간 칸을 불 드롭으로 변환',
      cooldownTurns: 4,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 4000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.shape,
  },
  {
    id: 'proto-weak-dark',
    slotIndex: 3,
    name: '암영 관측병',
    mainAttr: 'dark',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'R',
      name: '단기 감속',
      shortLabel: '슬로우 +1s',
      description: '3초간 타이머 속도 0.6배 + 1초 연장',
      cooldownTurns: 4,
      effect: { kind: 'TIME_SCALE', factor: 0.6, durationMs: 3000, bonusTimeMs: 1000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.healCross,
  },
];

export const PROVISIONAL_PARTY_PRESETS: readonly PartyPresetConfig[] = [
  {
    id: 'default',
    label: '기본',
    units: PROVISIONAL_PARTY,
  },
  {
    id: 'control',
    label: '지연+방해정지',
    units: PROVISIONAL_CONTROL_PARTY,
  },
  {
    id: 'weak',
    label: '비시너지',
    units: PROVISIONAL_WEAK_PARTY,
  },
];
