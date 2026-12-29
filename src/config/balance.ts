import type { BalanceThresholds, VulnerableScenarioEntry } from '../sim/types';

/**
 * [PROVISIONAL / Gemini 제안] Slice 2e 다중 고정 시드 평균 집계용 시드 세트.
 * 단일 시드의 1턴 vs 6턴 정수 양자화 튐을 완화하되 단일 시드 최악값은 진단으로 병기한다.
 */
export const PROVISIONAL_BALANCE_SEEDS: readonly number[] = [1001, 2025, 4242, 7777, 9999];

/**
 * [PROVISIONAL / Slice 5d] sim:run 10층 런 밸런스·죽은 유닛·진화 분포 검증용 10시드 세트.
 * 기존 5시드(1001, 2025, 4242, 7777, 9999) + 신규 5시드로 표본을 확장해 단순 미출현과 정책 편향을 구분한다.
 */
export const PROVISIONAL_RUN_SEEDS: readonly number[] = [
  1001, 2025, 4242, 7777, 9999, 1337, 3141, 5555, 6868, 8642,
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 2c-2 밸런스 기준값.
 * Slice 3a 준비 정리에서 하드 게이트와 진단 경고를 분리했을 뿐 기존 수치 기준은 완화/삭제하지 않았다.
 * maxFloor3PlusCollapseRate(0.03)는 3콤보 이상 FLOOR 턴 1.0x 추락률 상한(하드 게이트용 [PROVISIONAL]).
 * 실측(d87836d, 5시드) 45/2491턴(1.81%): leader-combo/shape 0건, heal-cross 37건 + multicolor 8건.
 */
export const PROVISIONAL_BALANCE_THRESHOLDS: BalanceThresholds = {
  maxTurns: 15,
  maxTtkSpreadRatio: 2.0,
  maxDpsSpreadRatio: 2.5,
  minFloorMultiplier: 1.8,
  maxFloor3PlusCollapseRate: 0.03,
};

/**
 * [PROVISIONAL] Slice 2d/2e 브라우저 수동 검증용 취약/회귀 시나리오 목록.
 * 대미지 무효+약한 파티, 도형 리더 저점, 흡수+근성, tape_wire, combo_hazards 확인용 5종을 유지한다.
 */
export const PROVISIONAL_VULNERABLE_SCENARIOS: readonly VulnerableScenarioEntry[] = [
  {
    scenarioId: 'damage_void__weak__L0__BASELINE',
    label: 'damage_void · weak · 다속성 공명 (BASELINE)',
    seed: 4242,
    leaderSlotIndex: 0,
    leaderPolicyKind: 'SELECTABLE_SLOT',
    partyPresetId: 'weak',
    enemyPresetId: 'damage_void',
    profile: 'BASELINE',
    reason: '대미지 무효+약한 파티 회귀 확인(유한 3T + 딜 조절)',
    outcome: 'VICTORY',
    turnsPlayed: 4,
    avgDps: 650,
    minFloorMult: 1,
  },
  {
    scenarioId: 'damage_void__default__L2__FLOOR',
    label: 'damage_void · default · 도형 파쇄 (FLOOR)',
    seed: 4242,
    leaderSlotIndex: 2,
    leaderPolicyKind: 'SELECTABLE_SLOT',
    partyPresetId: 'default',
    enemyPresetId: 'damage_void',
    profile: 'FLOOR',
    reason: '저점 배수 미달(×1 < ×1.8)',
    outcome: 'VICTORY',
    turnsPlayed: 5,
    avgDps: 520,
    minFloorMult: 1,
  },
  {
    scenarioId: 'absorb_resolve__weak__L2__FLOOR',
    label: 'absorb_resolve · weak · 도형 파쇄 (FLOOR)',
    seed: 4242,
    leaderSlotIndex: 2,
    leaderPolicyKind: 'SELECTABLE_SLOT',
    partyPresetId: 'weak',
    enemyPresetId: 'absorb_resolve',
    profile: 'FLOOR',
    reason: '흡수+근성 회귀 확인(흡수 2T 완화)',
    outcome: 'VICTORY',
    turnsPlayed: 5,
    avgDps: 649.6,
    minFloorMult: 2.2,
  },
  {
    scenarioId: 'tape_wire__weak__L2__FLOOR',
    label: 'tape_wire · weak · 도형 파쇄 (FLOOR)',
    seed: 4242,
    leaderSlotIndex: 2,
    leaderPolicyKind: 'SELECTABLE_SLOT',
    partyPresetId: 'weak',
    enemyPresetId: 'tape_wire',
    profile: 'FLOOR',
    reason: '저점 배수 미달(×1 < ×1.8)',
    outcome: 'VICTORY',
    turnsPlayed: 10,
    avgDps: 260,
    minFloorMult: 1,
  },
  {
    scenarioId: 'combo_hazards__control__L0__FLOOR',
    label: 'combo_hazards · control · 다속성 공명 (FLOOR)',
    seed: 4242,
    leaderSlotIndex: 0,
    leaderPolicyKind: 'SELECTABLE_SLOT',
    partyPresetId: 'control',
    enemyPresetId: 'combo_hazards',
    profile: 'FLOOR',
    reason: '저점 배수 미달(×1 < ×1.8)',
    outcome: 'VICTORY',
    turnsPlayed: 4,
    avgDps: 750,
    minFloorMult: 1,
  },
];
