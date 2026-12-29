import type { UnitEvolutionCatalog } from '../domain/run/run-evolution';
import type { FloorDef, RunBonusOption, RunConfig } from '../domain/run/run-types';
import type {
  EnemyPresetConfig,
  GameConfig,
  GrabMode,
  LeaderSkillDef,
  PartyPresetConfig,
  PartyUnit,
} from '../domain/types';
import type { RunScenarioBookmark } from '../sim/run/run-policy-types';
import type { BalanceThresholds, VulnerableScenarioEntry } from '../sim/types';

export interface KeyBindings {
  readonly diagonalLock: string;
  readonly phaseHover: string;
  readonly rotate: string;
  readonly skills: readonly [string, string, string, string];
}

export interface ProvisionalConfig extends GameConfig {
  readonly defaultSeed: number;
  readonly balanceSeeds: readonly number[];
  readonly defaultGrabMode: GrabMode;
  readonly keyBindings: KeyBindings;
  readonly balanceThresholds: BalanceThresholds;
}

/**
 * [PROVISIONAL / Gemini 제안] Slice 2c-1 실험용 임시 리더 아키타입 4종.
 * 모든 아키타입은 full 아래 완충 floor 티어를 둔다.
 */
export const PROVISIONAL_LEADERS: Readonly<{
  readonly multicolor: LeaderSkillDef;
  readonly combo: LeaderSkillDef;
  readonly shape: LeaderSkillDef;
  readonly healCross: LeaderSkillDef;
}> = {
  multicolor: {
    id: 'leader-multicolor',
    name: '다속성 공명',
    summary: '4색+ ×3.5 / 3색+ ×2.2 (스킬턴 ×1.2) / 3콤+ ×1.8', // [PROVISIONAL] 3콤보 저점 1.8x 보장
    bonusMoveTimeMs: 0,
    tiers: [
      {
        tier: 'full',
        condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
        atkMultiplier: 3.5,
        damageReductionRate: 0,
        bonusCombos: 0,
        skillUsedBonusMultiplier: 1.2,
      },
      {
        tier: 'floor',
        condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
        atkMultiplier: 2.2,
        damageReductionRate: 0,
        bonusCombos: 0,
        skillUsedBonusMultiplier: 1.2,
      },
      {
        tier: 'floor',
        condition: { kind: 'MIN_COMBOS', count: 3 }, // [PROVISIONAL] 3콤보 이상 1.0x 추락 방지 저점
        atkMultiplier: 1.8,
        damageReductionRate: 0,
        bonusCombos: 0,
      },
    ],
  },
  combo: {
    id: 'leader-combo',
    name: '연쇄 감각',
    summary: '+1.5s · 7콤+ ×4.0/20% 경감 / 3콤+ ×2.2', // [PROVISIONAL] 3콤보 저점 진입선 대칭화
    bonusMoveTimeMs: 1500,
    tiers: [
      {
        tier: 'full',
        condition: { kind: 'MIN_COMBOS', count: 7 },
        atkMultiplier: 4.0,
        damageReductionRate: 0.2,
        bonusCombos: 0,
      },
      {
        tier: 'floor',
        condition: { kind: 'MIN_COMBOS', count: 3 }, // [PROVISIONAL] 다속성 3색·회복 3개와 동일 진입선
        atkMultiplier: 2.2,
        damageReductionRate: 0,
        bonusCombos: 0,
      },
    ],
  },
  shape: {
    id: 'leader-shape',
    name: '도형 파쇄',
    summary: '횡강·3×3 ×4.0/+2C / 4개+·3콤+ ×2.2', // [PROVISIONAL] 3콤보 저점 진입선 대칭화
    bonusMoveTimeMs: 0,
    tiers: [
      {
        tier: 'full',
        condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
        atkMultiplier: 4.0,
        damageReductionRate: 0,
        bonusCombos: 2,
      },
      {
        tier: 'floor',
        condition: {
          kind: 'ANY_OF',
          conditions: [
            { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 4 },
            { kind: 'MIN_COMBOS', count: 3 }, // [PROVISIONAL] 다속성 3색·회복 3개와 동일 진입선
          ],
        },
        atkMultiplier: 2.2,
        damageReductionRate: 0,
        bonusCombos: 0,
      },
    ],
  },
  healCross: {
    id: 'leader-heal-cross',
    name: '성광 결계',
    summary: '회복 십자 ×4.5/40% / 회복 3+ ×2.2/20% / 3콤+ ×1.8', // [PROVISIONAL] 3콤보 저점 1.8x 보장
    bonusMoveTimeMs: 0,
    tiers: [
      {
        tier: 'full',
        condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
        atkMultiplier: 4.5,
        damageReductionRate: 0.4,
        bonusCombos: 0,
      },
      {
        tier: 'floor',
        condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
        atkMultiplier: 2.2,
        damageReductionRate: 0.2,
        bonusCombos: 0,
      },
      {
        tier: 'floor',
        condition: { kind: 'MIN_COMBOS', count: 3 }, // [PROVISIONAL] 3콤보 이상 1.0x 추락 방지 저점 (경감은 회복 조건 유지)
        atkMultiplier: 1.8,
        damageReductionRate: 0,
        bonusCombos: 0,
      },
    ],
  },
};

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
    name: '흡수 무효 (임시)',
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
  name: '성광 수호자',
  mainAttr: 'light',
  subAttr: 'wood',
  baseAtk: 130,
  baseRcv: 45,
  skill: {
    keyLabel: 'R',
    name: '회복+방어 (임시)',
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
    name: '불꽃 화가',
    mainAttr: 'fire',
    subAttr: 'light',
    baseAtk: 160,
    baseRcv: 20,
    skill: {
      keyLabel: 'Q',
      name: '불 붓질 (임시)',
      shortLabel: '불 붓질 5s',
      description: '5초 동안 지나간 자리를 불 드롭으로 칠함',
      cooldownTurns: 3,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 5000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
  {
    id: 'proto-chrono-walker',
    slotIndex: 1,
    name: '크로노 워커',
    mainAttr: 'wood',
    subAttr: 'fire',
    baseAtk: 140,
    baseRcv: 30,
    skill: {
      keyLabel: 'W',
      name: '시간 감속 (임시)',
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
    name: '시간 봉인사',
    mainAttr: 'water',
    subAttr: 'light',
    baseAtk: 150,
    baseRcv: 30,
    skill: {
      keyLabel: 'Q',
      name: '적 지연 (임시)',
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
    name: '결계 수호자',
    mainAttr: 'wood',
    subAttr: 'light',
    baseAtk: 140,
    baseRcv: 35,
    skill: {
      keyLabel: 'W',
      name: '방해 정지 (임시)',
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
    name: '견습 빛술사',
    mainAttr: 'light',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'Q',
      name: '짧은 감속 (임시)',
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
    name: '견습 화염병 A',
    mainAttr: 'fire',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'W',
      name: '짧은 붓질 (임시)',
      shortLabel: '불 붓질 4s',
      description: '4초 동안 지나간 자리를 불 드롭으로 칠함',
      cooldownTurns: 4,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 4000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  {
    id: 'proto-weak-fire-b',
    slotIndex: 2,
    name: '견습 화염병 B',
    mainAttr: 'fire',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'E',
      name: '짧은 붓질 (임시)',
      shortLabel: '불 붓질 4s',
      description: '4초 동안 지나간 자리를 불 드롭으로 칠함',
      cooldownTurns: 4,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 4000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.shape,
  },
  {
    id: 'proto-weak-dark',
    slotIndex: 3,
    name: '견습 암술사',
    mainAttr: 'dark',
    subAttr: null,
    baseAtk: 110,
    baseRcv: 15,
    skill: {
      keyLabel: 'R',
      name: '짧은 감속 (임시)',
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

/**
 * [PROVISIONAL / Gemini 제안] Slice 2e 다중 고정 시드 평균 집계용 시드 세트.
 * 단일 시드의 1턴 vs 6턴 정수 양자화 튐을 완화하되 단일 시드 최악값은 진단으로 병기한다.
 */
export const PROVISIONAL_BALANCE_SEEDS: readonly number[] = [1001, 2025, 4242, 7777, 9999];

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

/**
 * [PROVISIONAL] Slice 2a/2b/2e 전투형 적 기믹 검증용 프리셋.
 * Slice 2e: 기존 HP(1800~3000)에서 BASELINE/SKILLED 1턴 킬이 57~64% 발생해 측정이 왜곡되므로,
 * 비절단 5턴 DPS 기준 약 3~5턴 전투가 되도록 임시 maxHp만 조정했다(방어·기믹·배치·패널티 미변경).
 */
export const PROVISIONAL_ENEMY_PRESETS: readonly EnemyPresetConfig[] = [
  {
    id: 'basic',
    label: '기본',
    name: '스톤 가디언 (목)',
    attr: 'wood',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 1800 → 12000 (1턴 킬 방지, 3~5턴 전투 기준)
    defense: 20,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
  },
  {
    id: 'combo_absorb',
    label: '콤보 흡수',
    name: '콤보 파수꾼 (빛)',
    attr: 'light',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2200 → 12000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 3 }],
  },
  {
    id: 'damage_void',
    label: '대미지 무효',
    name: '철벽 골렘 (암)',
    attr: 'dark',
    maxHp: 8000, // [PROVISIONAL] Slice 2e: 2600 → 8000
    defense: 40,
    attackIntervalTurns: 2,
    attackDamage: 22,
    gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 450, remainingTurns: 3 }],
  },
  {
    id: 'absorb_resolve',
    label: '속성 흡수+근성',
    name: '심연의 거상 (물)',
    attr: 'water',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2400 → 12000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [
      { kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 },
      { kind: 'RESOLVE', minHpRatio: 0.5 },
    ],
  },
  {
    id: 'lock_dark',
    label: '잠금+초암흑',
    name: '봉인 파수꾼 (암)',
    attr: 'dark',
    maxHp: 14000, // [PROVISIONAL] Slice 2e: 2400 → 14000
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'lock',
        coords: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 2, col: 1 },
          { row: 2, col: 2 },
        ],
        lockHp: 2,
      },
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
          { row: 1, col: 4 },
          { row: 2, col: 4 },
          { row: 2, col: 5 },
        ],
        durationTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-lock',
        turnsUntilApply: 1,
        hazard: {
          kind: 'lock',
          coords: [
            { row: 3, col: 3 },
            { row: 3, col: 4 },
            { row: 4, col: 3 },
            { row: 4, col: 4 },
          ],
          lockHp: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 1 },
          { row: 0, col: 2 },
          { row: 1, col: 0 },
          { row: 1, col: 3 },
        ],
        durationTurns: 3,
      },
      {
        kind: 'lock',
        coords: [
          { row: 2, col: 0 },
          { row: 2, col: 1 },
          { row: 3, col: 0 },
          { row: 3, col: 1 },
        ],
        lockHp: 2,
      },
    ],
  },
  {
    id: 'cloud_poison',
    label: '구름+독',
    name: '독무 정령 (목)',
    attr: 'wood',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2400 → 12000
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'poison',
        coords: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 3, col: 1 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-poison',
        turnsUntilApply: 1,
        hazard: {
          kind: 'poison',
          coords: [
            { row: 3, col: 4 },
            { row: 3, col: 5 },
            { row: 4, col: 4 },
          ],
          remainingTurns: 2,
          stepDamage: 1,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'cloud',
        coords: [
          { row: 2, col: 3 },
          { row: 2, col: 4 },
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'poison',
        coords: [
          { row: 0, col: 2 },
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
    ],
  },
  {
    id: 'tape_wire',
    label: '테이프+전선',
    name: '고압 파수꾼 (빛)',
    attr: 'light',
    maxHp: 8000, // [PROVISIONAL] Slice 2e: 2600 → 8000 (배치·감전 패널티는 브라우저 미확인으로 미변경)
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'tape',
        coords: [
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 1 }, b: { row: 0, col: 2 } },
          { a: { row: 1, col: 1 }, b: { row: 1, col: 2 } },
          { a: { row: 3, col: 4 }, b: { row: 4, col: 4 } },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-wire',
        turnsUntilApply: 1,
        hazard: {
          kind: 'wire',
          edges: [
            { a: { row: 3, col: 1 }, b: { row: 3, col: 2 } },
            { a: { row: 4, col: 1 }, b: { row: 4, col: 2 } },
          ],
          remainingTurns: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 4 },
          { row: 2, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 2 }, b: { row: 2, col: 2 } },
          { a: { row: 1, col: 3 }, b: { row: 2, col: 3 } },
        ],
        remainingTurns: 2,
      },
    ],
  },
  {
    id: 'combo_hazards',
    label: '복합 기믹',
    name: '폭주 관제탑 (암)',
    attr: 'dark',
    maxHp: 10000, // [PROVISIONAL] Slice 2e: 3000 → 10000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 3 }, b: { row: 1, col: 4 } },
          { a: { row: 2, col: 3 }, b: { row: 2, col: 4 } },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'poison',
        coords: [
          { row: 3, col: 2 },
          { row: 3, col: 3 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        lockHp: 2,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'dark',
        coords: [{ row: 4, col: 4 }],
        durationTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-combo-tape',
        turnsUntilApply: 1,
        hazard: {
          kind: 'tape',
          coords: [
            { row: 0, col: 4 },
            { row: 0, col: 5 },
          ],
          remainingTurns: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'wire',
        edges: [
          { a: { row: 2, col: 0 }, b: { row: 3, col: 0 } },
          { a: { row: 2, col: 1 }, b: { row: 3, col: 1 } },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'poison',
        coords: [
          { row: 2, col: 4 },
          { row: 2, col: 5 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
      {
        kind: 'tape',
        coords: [
          { row: 3, col: 0 },
          { row: 4, col: 0 },
        ],
        remainingTurns: 2,
      },
    ],
  },
];

/**
 * [PROVISIONAL] Slice 2c-1 실험용 임시 설정값.
 * 보드 크기, 타이머, 속성 상성, 모양 규칙, 방해 수치·정책, 리더 슬롯/티어/경감 정책, 키 바인딩, 파티·적 프리셋은
 * 모두 미정 항목이며 사용자 확정 밸런스나 최종 로스터가 아니다.
 * 추후 이 파일만 교체해 다른 조작/수치를 실험할 수 있도록 격리한다.
 */
export const PROVISIONAL_CONFIG: ProvisionalConfig = {
  defaultSeed: 4242,
  balanceSeeds: PROVISIONAL_BALANCE_SEEDS,
  defaultGrabMode: 'toggle',
  board: {
    rows: 5, // [PROVISIONAL] 기본 6×5 제안값 (코어는 임의 rows/cols 지원)
    cols: 6,
  },
  turnDurationMs: 8000, // [PROVISIONAL] 보드를 바꾸는 첫 행동에서 타이머 시작
  maxHoverGauge: 4, // [PROVISIONAL] Space 홀드 부유 이동 칸 수
  rotateCooldownMs: 1500, // [PROVISIONAL] 우클릭 2×2 회전 쿨타임
  cleanFinishStepMs: 500, // [PROVISIONAL] 클린 피니시 보너스 단위 시간
  cleanFinishBonusPerStep: 0.015, // [PROVISIONAL] 단위 시간당 +1.5%
  cleanFinishMaxBonusRatio: 0.15, // [PROVISIONAL] 최대 +15%
  startTimerOnBoardMutation: true, // [PROVISIONAL] 첫 이동 전이라도 회전/변환으로 보드가 바뀌면 타이머 시작 (Turn 3 제안은 첫 이동 시작)
  idleSkillStartsTimer: false, // [PROVISIONAL / Gemini 제안] IDLE에서 R 회복 변환 사용 시 타이머 미시작 (현행 유지)
  comboScalingPerCombo: 0.25, // [PROVISIONAL] 콤보당 +25%
  orbBonusPerExtra: 0.25, // [PROVISIONAL] 3개 초과 드롭당 +25%
  healPerOrb: 6, // [PROVISIONAL] 회복 드롭당 회복량
  skyfall: false, // [PROVISIONAL] 낙차 없는 순수 보드 판정 기준 (해당 턴 콤보·점수는 직접 짠 판만 반영)
  skyfallOffGravityMatchPolicy: 'clear-without-score', // [PROVISIONAL] 낙차 OFF 시 중력 후 남은 매칭은 색을 바꾸지 않고 점수·콤보 없이 제거·재보충 ('keep'이면 보드에 유지)
  minHealOrbsAfterRefill: 3, // [PROVISIONAL] 리필 시 새 드롭이 최소 회복 드롭 기준을 완화 보정 (기존 생존 드롭 색은 불변)
  resolveStepMs: 360, // [PROVISIONAL] 콤보별 멜로디 간격
  enemyActionDurationMs: 620, // [PROVISIONAL]
  attrMultipliers: {
    advantage: 2.0, // [PROVISIONAL]
    disadvantage: 0.5, // [PROVISIONAL]
    neutral: 1.0, // [PROVISIONAL]
  },
  subAttrRate: {
    differentAttr: 0.3, // [PROVISIONAL] 주/부 이속성
    sameAttr: 0.1, // [PROVISIONAL] 주/부 동속성
  },
  shapeMultipliers: {
    two_way: 1.5, // [PROVISIONAL]
    rowPerLine: 0.25, // [PROVISIONAL] 횡강 줄당 +25% (해당 속성 파티)
    l_shape: 1.5, // [PROVISIONAL]
    cross: 2.5, // [PROVISIONAL]
    square_3x3: 2.5, // [PROVISIONAL]
  },
  shapeOverlapMode: 'containment', // [PROVISIONAL] 큰 덩어리에서 3×3·횡강·세로회복은 포함 판정 ('strict'로 전환 가능)
  voidPierceScope: 'attribute', // [PROVISIONAL] 파티 공용 모양 규칙: 해당 속성 전원 관통 ('party'로 전환 가능)
  brushPaintTarget: 'previous', // [PROVISIONAL] BRUSH_PAINT가 지나간 직전 칸(교환되어 밀려난 드롭)을 덧칠
  twoWayDefensePierceRate: 0.5, // [PROVISIONAL] 2Way 방어 관통률
  lShapeShieldRate: 0.25, // [PROVISIONAL] L자당 1턴 방어막
  maxShieldReduction: 0.65, // [PROVISIONAL] 방어막 중첩 상한
  shieldStackMode: 'multiplicative', // [PROVISIONAL / Gemini 제안] 리더 경감 × 기존 방어막 합산 ('multiplicative' | 'max')
  shieldExpiryPolicy: 'until_enemy_attack', // [PROVISIONAL / Gemini 제안] 남은 턴 1 방어막은 적 실제 공격 시 차감 ('until_enemy_attack' | 'per_turn')
  verticalHealFixedDamage: 180, // [PROVISIONAL] 세로 회복 추가타 고정 피해
  followUpIgnoresAbsorb: true, // [PROVISIONAL] 무속성 고정 추가타는 흡수/무효/근성 무시
  lockMaxHp: 2, // [PROVISIONAL] 우클릭 2×2 회전 2회로 잠금 파쇄 (잠긴 드롭 이동 가능, 색 변환만 차단)
  crossDarkCleanseTurns: 3, // [PROVISIONAL] 십자 1개당 보드 전체 초암흑 3턴 정화
  cloudPeekRadius: 1, // [PROVISIONAL] 체비쇼프 거리 1 (커서 주변 3×3 구름 투시)
  poisonStepDamage: 1, // [PROVISIONAL] 독 칸 진입·착지 1회 피해
  poisonLethal: false, // [PROVISIONAL] 독 걸음은 최소 HP 1 보전 (비치사)
  brushCleansesEnteredPoison: true, // [PROVISIONAL] 붓질 활성 중 밟은 독 칸도 정화하며 피해 면제
  wireTimePenaltyMs: 1500, // [PROVISIONAL] 고압 전선 횡단 시 남은 시간 감점
  wireRotationPolicy: 'allow', // [PROVISIONAL] 우클릭 2×2 회전 시 전선 허용 ('allow' | 'zap' | 'block')
  hazardDefaultDurations: {
    dark: 3, // [PROVISIONAL]
    cloud: 2, // [PROVISIONAL]
    poison: 2, // [PROVISIONAL]
    tape: 2, // [PROVISIONAL]
    wire: 2, // [PROVISIONAL]
  },
  leaderPolicy: { kind: 'SELECTABLE_SLOT' }, // [PROVISIONAL / Gemini 제안] 리더 슬롯 미정: IDLE에서 자유 지정
  initialLeaderSlotIndex: 0, // [PROVISIONAL / Gemini 제안]
  leaderMatchingAttrBonusRate: 0.2, // [PROVISIONAL / Gemini 제안] 리더 주속성 일치 유닛 추가 보너스 (+20%)
  party: PROVISIONAL_PARTY,
  partyPresets: PROVISIONAL_PARTY_PRESETS,
  defaultPartyPresetId: 'default',
  enemyPresets: PROVISIONAL_ENEMY_PRESETS,
  defaultEnemyPresetId: 'basic',
  player: {
    maxHp: 120,
  },
  keyBindings: {
    diagonalLock: 'Shift',
    phaseHover: 'Space',
    rotate: 'RightClick',
    skills: ['KeyQ', 'KeyW', 'KeyE', 'KeyR'],
  },
  balanceThresholds: PROVISIONAL_BALANCE_THRESHOLDS,
};

/**
 * [PROVISIONAL / Gemini 제안] Slice 3d 5층 미니 타워 구성.
 * 1F(드래프트) → 2F(보너스 2택) → 3F(중간보스·드래프트) → 4F(진화 A/B 분기) → 5F(보스·RUN_VICTORY).
 * 기존 샌드박스용 PROVISIONAL_ENEMY_PRESETS를 수정하지 않고 층별 override로 HP/기믹을 스케일한다.
 */
export const provisionalFloors: readonly FloorDef[] = [
  {
    id: 'floor-1-basic',
    floorNumber: 1,
    title: '기본 전투',
    enemyPresetId: 'basic',
    enemyMaxHp: 5000,
    reward: { kind: 'draft_3' },
  },
  {
    id: 'floor-2-lock-dark',
    floorNumber: 2,
    title: '잠금과 초암흑',
    enemyPresetId: 'lock_dark',
    enemyMaxHp: 6500,
    reward: { kind: 'bonus_choice' },
  },
  {
    id: 'floor-3-combo-hazards',
    floorNumber: 3,
    title: '콤보+방해 중간보스',
    badge: 'mid_boss',
    enemyPresetId: 'combo_hazards',
    enemyMaxHp: 8500,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '콤보 방해 수호자 (암)',
    enemyGimmicksOverride: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 3 }],
  },
  {
    id: 'floor-4-tape-wire',
    floorNumber: 4,
    title: '테이프와 고압 전선',
    enemyPresetId: 'tape_wire',
    enemyMaxHp: 10000,
    reward: { kind: 'evolve_choice' }, // [PROVISIONAL] Slice 3d: 4F 진화 분기 ('bonus_choice'로 1줄 원복 가능)
  },
  {
    id: 'floor-5-absorb-resolve',
    floorNumber: 5,
    title: '흡수+근성 보스',
    badge: 'boss',
    enemyPresetId: 'absorb_resolve',
    enemyMaxHp: 12000,
    reward: { kind: 'none' },
  },
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 비드래프트 층 2택 보상 풀.
 * 회복은 maxPlayerHp 상한 내 적용, 공격력 +15%는 런 동안 누적된다.
 */
export const provisionalBonusPool: readonly RunBonusOption[] = [
  {
    id: 'bonus-heal-40',
    label: '긴급 회복 +40%',
    description: '최대 HP의 40%를 회복합니다 (최대 HP 초과 불가)',
    effect: { kind: 'HEAL_RATIO', ratio: 0.4 },
  },
  {
    id: 'bonus-atk-15',
    label: '전투 각성 ATK +15%',
    description: '이번 런 동안 출전 파티 공격력이 +15% 누적 상승합니다',
    effect: { kind: 'RUN_ATK_BOOST', rate: 0.15 },
  },
];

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
  ...PROVISIONAL_PARTY,
  ...PROVISIONAL_CONTROL_PARTY.filter(
    (unit) => !PROVISIONAL_PARTY.some((starter) => starter.id === unit.id),
  ),
].map((unit) => ({
  ...unit,
  roleTag: PROVISIONAL_DRAFT_ROLE_BY_ID[unit.id] ?? 'offense_engine',
}));

const PROVISIONAL_EXTRA_FOUR: readonly PartyUnit[] = [
  {
    id: 'proto-tide-aegis',
    slotIndex: 0,
    name: '조수 방패수',
    mainAttr: 'water',
    subAttr: 'wood', // [PROVISIONAL] Slice 3c 후속: water/light 중복(시간 봉인사) 해소 및 5F 물 보스 부속성 대응
    baseAtk: 145,
    baseRcv: 45,
    roleTag: 'counter_survival', // [PROVISIONAL] Slice 3c 후속: 유일한 다중턴 방어막(2T) + 세로 회복 5개 근성 특화
    skill: {
      keyLabel: 'Q',
      name: '조수 성광막 (임시)',
      shortLabel: '회복5 + 방어45% 2T',
      description:
        '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 45% 감소 (세로 회복 추가타·근성 대응)',
      cooldownTurns: 4,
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
    name: '이끼 서기관',
    mainAttr: 'wood',
    subAttr: 'dark',
    baseAtk: 175,
    baseRcv: 20,
    roleTag: 'offense_engine', // [PROVISIONAL] Slice 3c: 3F 독 정화 + 5F 물 보스 역상성 목 붓질 6s
    skill: {
      keyLabel: 'Q',
      name: '숲 붓질 (임시)',
      shortLabel: '목 붓질 6s',
      description: '6초 동안 지나간 자리를 목 드롭으로 칠함 (독 칸 정화)',
      cooldownTurns: 3,
      effect: { kind: 'BRUSH_PAINT', targetColor: 'wood', durationMs: 6000 },
    },
    leaderSkill: PROVISIONAL_LEADERS.combo,
  },
  {
    id: 'proto-dawn-chime',
    slotIndex: 0,
    name: '여명 종소리',
    mainAttr: 'light',
    subAttr: 'wood', // [PROVISIONAL] Slice 3c: 5F 불 흡수 함정 제거 + 2F/3F 암 상성·5F 물 상성
    baseAtk: 155,
    baseRcv: 45,
    roleTag: 'offense_engine', // [PROVISIONAL] Slice 3c: 테이프·전선·콤보 흡수 돌파용 장시간 감속(+2.5s)
    skill: {
      keyLabel: 'Q',
      name: '여명 연장 (임시)',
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
    name: '심연 창술사',
    mainAttr: 'dark',
    subAttr: 'water',
    baseAtk: 185,
    baseRcv: 15,
    roleTag: 'offense_engine', // [PROVISIONAL]
    skill: {
      keyLabel: 'Q',
      name: '흡수 파쇄 (임시)',
      shortLabel: '흡수 무효 1T',
      description: '1턴 동안 콤보·속성 흡수 기믹 무시',
      cooldownTurns: 4,
      effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
    },
    leaderSkill: PROVISIONAL_LEADERS.multicolor,
  },
];

export const provisionalUnitPool: readonly PartyUnit[] = [
  ...PROVISIONAL_EXISTING_SIX,
  ...PROVISIONAL_EXTRA_FOUR,
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 3d 임시 10기 A/B 진화 분기 데이터(총 20종).
 * A분기 = 고점 특화(배수·연장·쿨다운 강화), B분기 = 약점 보완·역할 전환(속성/스킬/리더 피벗).
 * 20종 전부 표준 3콤보 이상 입력 4종에서 리더 배수 ≥ 1.8x를 유지한다.
 */
export const provisionalUnitEvolutions: UnitEvolutionCatalog = {
  'proto-fire-painter': {
    unitId: 'proto-fire-painter',
    A: {
      branch: 'A',
      title: '염화 대화가',
      tagline: '다속성 고점 극대화 · 불 붓질 고속 회전',
      baseAtkDelta: 30,
      addedRoleTags: ['고점 화력', '장시간 붓질'],
      leaderPatch: {
        name: '다속성 대화',
        summary: '4색+ ×4.2 / 3색+ ×2.4 (스킬턴 ×1.25) / 3콤+ ×1.8',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 4.2,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.4,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.8,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '대염 붓질 (진화A)',
        shortLabel: '불 붓질 6.5s',
        description: '6.5초 동안 지나간 자리를 불 드롭으로 칠함',
        cooldownTurns: 2,
        effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 6500 },
      },
    },
    B: {
      branch: 'B',
      title: '연성 화공',
      tagline: '목 부속성·붓질 전환으로 불 흡수 회피 & 도형 리더 승격',
      subAttrPatch: 'wood',
      baseRcvDelta: 20,
      roleTagPatch: 'counter_survival',
      addedRoleTags: ['속성 전환', '흡수 회피'],
      leaderPatch: {
        id: 'leader-shape',
        name: '파쇄 연성',
        summary: '횡강·3×3 ×4.0/+2C / 4개+·3콤+ ×2.3',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
            atkMultiplier: 4.0,
            damageReductionRate: 0,
            bonusCombos: 2,
          },
          {
            tier: 'floor',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 4 },
                { kind: 'MIN_COMBOS', count: 3 },
              ],
            },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '취록 붓질 (진화B)',
        shortLabel: '목 붓질 6s',
        description: '6초 동안 지나간 자리를 목 드롭으로 칠함 (불 흡수 회피·독 정화)',
        cooldownTurns: 3,
        effect: { kind: 'BRUSH_PAINT', targetColor: 'wood', durationMs: 6000 },
      },
    },
  },
  'proto-chrono-walker': {
    unitId: 'proto-chrono-walker',
    A: {
      branch: 'A',
      title: '시공 질주자',
      tagline: '조작 시간·연쇄 배수 극대화',
      baseAtkDelta: 25,
      addedRoleTags: ['고콤보 고점', '시간 연장'],
      leaderPatch: {
        name: '초연쇄 감각',
        summary: '+2.0s · 7콤+ ×4.6/25% 경감 / 3콤+ ×2.3',
        bonusMoveTimeMs: 2000,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 7 },
            atkMultiplier: 4.6,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '시간 정지선 (진화A)',
        shortLabel: '슬로우 +2.5s',
        description: '5.5초간 타이머 속도 0.4배 + 2.5초 연장',
        cooldownTurns: 2,
        effect: { kind: 'TIME_SCALE', factor: 0.4, durationMs: 5500, bonusTimeMs: 2500 },
      },
    },
    B: {
      branch: 'B',
      title: '정지 관찰자',
      tagline: '적 2턴 지연 전환 · 성광 결계 안정형',
      subAttrPatch: 'light',
      baseRcvDelta: 20,
      roleTagPatch: 'counter_survival',
      addedRoleTags: ['역할 전환', '적 지연'],
      leaderPatch: {
        id: 'leader-heal-cross',
        name: '시간 결계',
        summary: '회복 십자 ×4.2/40% / 회복 3+ ×2.2/20% / 3콤+ ×1.9',
        bonusMoveTimeMs: 500,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 4.2,
            damageReductionRate: 0.4,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.2,
            damageReductionRate: 0.2,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '시계 봉인 (진화B)',
        shortLabel: '적 지연 2T',
        description: '적 공격 카운터와 방해 예고 카운트다운을 2턴 정지',
        cooldownTurns: 3,
        effect: { kind: 'ENEMY_DELAY', turns: 2 },
      },
    },
  },
  'proto-abyss-breaker': {
    unitId: 'proto-abyss-breaker',
    A: {
      branch: 'A',
      title: '심연 분쇄자',
      tagline: '도형 파쇄 +3C 고점 & 2턴 흡수 무효',
      baseAtkDelta: 35,
      addedRoleTags: ['무효 관통 고점', '2T 흡수 무효'],
      leaderPatch: {
        name: '심연 파쇄',
        summary: '횡강·3×3 ×4.7/+3C / 4개+·3콤+ ×2.3',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
            atkMultiplier: 4.7,
            damageReductionRate: 0,
            bonusCombos: 3,
          },
          {
            tier: 'floor',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 4 },
                { kind: 'MIN_COMBOS', count: 3 },
              ],
            },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '완전 흡수 무효 (진화A)',
        shortLabel: '흡수 무효 2T',
        description: '2턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 4,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 2 },
      },
    },
    B: {
      branch: 'B',
      title: '성해 파수병',
      tagline: '목 부속성·회복5 장기방어막으로 근성 구원',
      subAttrPatch: 'wood',
      baseRcvDelta: 25,
      addedRoleTags: ['근성 구원', '장기 방어'],
      leaderPatch: {
        id: 'leader-combo',
        name: '심해 안정 연쇄',
        summary: '+1.5s · 6콤+ ×3.8/25% 경감 / 3콤+ ×2.2',
        bonusMoveTimeMs: 1500,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 6 },
            atkMultiplier: 3.8,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.2,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '심해 방벽 (진화B)',
        shortLabel: '회복5 + 방어45% 2T',
        description: '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 45% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 5,
          reductionRate: 0.45,
          durationTurns: 2,
        },
      },
    },
  },
  'proto-radiant-guard': {
    unitId: 'proto-radiant-guard',
    A: {
      branch: 'A',
      title: '찬란한 방벽',
      tagline: '성광 결계 고점 강화 & 회복5 2턴 방벽',
      baseRcvDelta: 20,
      addedRoleTags: ['결계 고점', '근성 완파'],
      leaderPatch: {
        name: '찬란한 성광 결계',
        summary: '회복 십자 ×5.0/45% / 회복 3+ ×2.4/25% / 3콤+ ×1.9',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 5.0,
            damageReductionRate: 0.45,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.4,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '성광 대방벽 (진화A)',
        shortLabel: '회복5 + 방어45% 2T',
        description: '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 45% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 5,
          reductionRate: 0.45,
          durationTurns: 2,
        },
      },
    },
    B: {
      branch: 'B',
      title: '성광 선봉대',
      tagline: '다속성 리더 승격 & 흡수 무효 카운터 전환',
      baseAtkDelta: 45,
      roleTagPatch: 'offense_engine',
      addedRoleTags: ['리더 승격', '흡수 카운터'],
      leaderPatch: {
        id: 'leader-multicolor',
        name: '성광 다속성',
        summary: '4색+ ×3.9 / 3색+ ×2.3 (스킬턴 ×1.25) / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 3.9,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '성광 파쇄 (진화B)',
        shortLabel: '흡수 무효 1T',
        description: '1턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 3,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
      },
    },
  },
  'proto-time-stopper': {
    unitId: 'proto-time-stopper',
    A: {
      branch: 'A',
      title: '영겁의 봉인자',
      tagline: '다속성 고점 & 적 3턴 지연',
      baseAtkDelta: 25,
      addedRoleTags: ['3T 지연', '다속성 고점'],
      leaderPatch: {
        name: '영겁의 공명',
        summary: '4색+ ×4.1 / 3색+ ×2.4 (스킬턴 ×1.25) / 3콤+ ×1.9',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 4.1,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.4,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '영겁 봉인 (진화A)',
        shortLabel: '적 지연 3T',
        description: '적 공격 카운터와 방해 예고 카운트다운을 3턴 정지',
        cooldownTurns: 4,
        effect: { kind: 'ENEMY_DELAY', turns: 3 },
      },
    },
    B: {
      branch: 'B',
      title: '해일 결계사',
      tagline: '목 부속성·회복5 장기방어막 전환',
      subAttrPatch: 'wood',
      baseRcvDelta: 20,
      addedRoleTags: ['근성 보완', '속성 전환'],
      leaderPatch: {
        id: 'leader-heal-cross',
        name: '해일 결계',
        summary: '회복 십자 ×4.4/40% / 회복 3+ ×2.3/25% / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 4.4,
            damageReductionRate: 0.4,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.3,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '해일 성광막 (진화B)',
        shortLabel: '회복5 + 방어40% 2T',
        description: '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 40% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 5,
          reductionRate: 0.4,
          durationTurns: 2,
        },
      },
    },
  },
  'proto-ward-keeper': {
    unitId: 'proto-ward-keeper',
    A: {
      branch: 'A',
      title: '철옹 결계장',
      tagline: '콤보 고점 강화 & 방해 정지 2턴',
      baseAtkDelta: 25,
      addedRoleTags: ['2T 방해 정지', '콤보 고점'],
      leaderPatch: {
        name: '철옹 연쇄',
        summary: '+2.0s · 7콤+ ×4.5/25% 경감 / 3콤+ ×2.3',
        bonusMoveTimeMs: 2000,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 7 },
            atkMultiplier: 4.5,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '이중 방해 동결 (진화A)',
        shortLabel: '방해정지 2T',
        description: '보드 방해 실체화와 신규 예고를 2턴 동결',
        cooldownTurns: 3,
        effect: { kind: 'HAZARD_PAUSE', durationTurns: 2 },
      },
    },
    B: {
      branch: 'B',
      title: '비취 돌파수',
      tagline: '흡수 무효 전환 & 다속성 리더 승격',
      baseAtkDelta: 35,
      roleTagPatch: 'offense_engine',
      addedRoleTags: ['흡수 카운터', '역할 전환'],
      leaderPatch: {
        id: 'leader-multicolor',
        name: '비취 공명',
        summary: '4색+ ×3.8 / 3색+ ×2.3 (스킬턴 ×1.2) / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 3.8,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.2,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.2,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '비취 파쇄 (진화B)',
        shortLabel: '흡수 무효 1T',
        description: '1턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 3,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
      },
    },
  },
  'proto-tide-aegis': {
    unitId: 'proto-tide-aegis',
    A: {
      branch: 'A',
      title: '심해 성채',
      tagline: '도형 파쇄 고점 & 회복6 50% 방벽',
      baseAtkDelta: 20,
      baseRcvDelta: 15,
      addedRoleTags: ['방벽 고점', '대량 회복'],
      leaderPatch: {
        name: '성채 파쇄',
        summary: '횡강·3×3 ×4.6/+2C / 4개+·3콤+ ×2.3',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
            atkMultiplier: 4.6,
            damageReductionRate: 0,
            bonusCombos: 2,
          },
          {
            tier: 'floor',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 4 },
                { kind: 'MIN_COMBOS', count: 3 },
              ],
            },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '심해 대성광막 (진화A)',
        shortLabel: '회복6 + 방어50% 2T',
        description: '무작위 드롭 6개를 회복으로 변환 + 2턴 피해 50% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 6,
          reductionRate: 0.5,
          durationTurns: 2,
        },
      },
    },
    B: {
      branch: 'B',
      title: '격류 파쇄자',
      tagline: '딜러 전환 · 다속성 리더 & 2턴 흡수 무효',
      baseAtkDelta: 35,
      roleTagPatch: 'offense_engine',
      addedRoleTags: ['딜러 전환', '흡수 무효'],
      leaderPatch: {
        id: 'leader-multicolor',
        name: '격류 공명',
        summary: '4색+ ×3.9 / 3색+ ×2.3 (스킬턴 ×1.2) / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 3.9,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.2,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.2,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '격류 흡수 파쇄 (진화B)',
        shortLabel: '흡수 무효 2T',
        description: '2턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 4,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 2 },
      },
    },
  },
  'proto-moss-scribe': {
    unitId: 'proto-moss-scribe',
    A: {
      branch: 'A',
      title: '고목 대서기관',
      tagline: '목 극딜 고점 & 7초 초장시간 붓질',
      baseAtkDelta: 35,
      addedRoleTags: ['목 극딜', '초장시간 붓질'],
      leaderPatch: {
        name: '고목 연쇄',
        summary: '+2.0s · 7콤+ ×4.7/20% 경감 / 3콤+ ×2.3',
        bonusMoveTimeMs: 2000,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 7 },
            atkMultiplier: 4.7,
            damageReductionRate: 0.2,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '대수림 붓질 (진화A)',
        shortLabel: '목 붓질 7s',
        description: '7초 동안 지나간 자리를 목 드롭으로 칠함 (독 칸 정화)',
        cooldownTurns: 2,
        effect: { kind: 'BRUSH_PAINT', targetColor: 'wood', durationMs: 7000 },
      },
    },
    B: {
      branch: 'B',
      title: '약초 치유사',
      tagline: '생존·근성 전환 · 회복5 장기방어막',
      baseRcvDelta: 30,
      roleTagPatch: 'counter_survival',
      addedRoleTags: ['생존 전환', '근성 대응'],
      leaderPatch: {
        id: 'leader-heal-cross',
        name: '약초 결계',
        summary: '회복 십자 ×4.3/40% / 회복 3+ ×2.3/20% / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 4.3,
            damageReductionRate: 0.4,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.3,
            damageReductionRate: 0.2,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '약초 치유막 (진화B)',
        shortLabel: '회복5 + 방어40% 2T',
        description: '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 40% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 5,
          reductionRate: 0.4,
          durationTurns: 2,
        },
      },
    },
  },
  'proto-dawn-chime': {
    unitId: 'proto-dawn-chime',
    A: {
      branch: 'A',
      title: '백광의 종지기',
      tagline: '시간 극대화 & 성광 결계 고점',
      baseAtkDelta: 25,
      addedRoleTags: ['시간 극대화', '고점 결계'],
      leaderPatch: {
        name: '백광 결계',
        summary: '회복 십자 ×4.9/40% / 회복 3+ ×2.4/25% / 3콤+ ×1.9',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 4.9,
            damageReductionRate: 0.4,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.4,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '백광 종소리 (진화A)',
        shortLabel: '슬로우 +3.0s',
        description: '6초간 타이머 속도 0.35배 + 3초 연장',
        cooldownTurns: 2,
        effect: { kind: 'TIME_SCALE', factor: 0.35, durationMs: 6000, bonusTimeMs: 3000 },
      },
    },
    B: {
      branch: 'B',
      title: '여명 심판관',
      tagline: '흡수 무효 전환 & 다속성 리더 승격',
      baseAtkDelta: 25,
      roleTagPatch: 'counter_survival',
      addedRoleTags: ['흡수 카운터', '리더 승격'],
      leaderPatch: {
        id: 'leader-multicolor',
        name: '여명 공명',
        summary: '4색+ ×3.9 / 3색+ ×2.3 (스킬턴 ×1.25) / 3콤+ ×1.9',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 3.9,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '여명 심판 (진화B)',
        shortLabel: '흡수 무효 1T',
        description: '1턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 3,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
      },
    },
  },
  'proto-void-lancer': {
    unitId: 'proto-void-lancer',
    A: {
      branch: 'A',
      title: '허공의 관통창',
      tagline: '극딜 다속성 고점 & 2턴 흡수 무효 단축',
      baseAtkDelta: 40,
      addedRoleTags: ['극딜 고점', '2T 흡수 무효'],
      leaderPatch: {
        name: '허공의 공명',
        summary: '4색+ ×4.3 / 3색+ ×2.4 (스킬턴 ×1.25) / 3콤+ ×1.9',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 4.3,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.4,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillUsedBonusMultiplier: 1.25,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 1.9,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '관통 파쇄 (진화A)',
        shortLabel: '흡수 무효 2T',
        description: '2턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 3,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 2 },
      },
    },
    B: {
      branch: 'B',
      title: '창천 수호창',
      tagline: '목 부속성·회복5 장기방어막으로 근성 구원',
      subAttrPatch: 'wood',
      baseRcvDelta: 30,
      roleTagPatch: 'counter_survival',
      addedRoleTags: ['역할 전환', '근성 보완'],
      leaderPatch: {
        id: 'leader-shape',
        name: '창천 파쇄',
        summary: '횡강·3×3 ×4.1/+2C / 4개+·3콤+ ×2.3',
        bonusMoveTimeMs: 0,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
            atkMultiplier: 4.1,
            damageReductionRate: 0,
            bonusCombos: 2,
          },
          {
            tier: 'floor',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 4 },
                { kind: 'MIN_COMBOS', count: 3 },
              ],
            },
            atkMultiplier: 2.3,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '수호창 결계 (진화B)',
        shortLabel: '회복5 + 방어40% 2T',
        description: '무작위 드롭 5개를 회복으로 변환 + 2턴 피해 40% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'CONVERT_AND_SHIELD',
          toColor: 'heal',
          count: 5,
          reductionRate: 0.4,
          durationTurns: 2,
        },
      },
    },
  },
};

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 시작 로스터: 출전 4기 + 보관함 0기.
 * 1F 클리어 직후 첫 3중 택1로 5기째를 영입하며 2F 정찰부터 스왑이 열린다.
 * startingBenchIds 배열을 수정해 기존 4+2 시작으로 즉시 되돌릴 수 있다.
 */
export const PROVISIONAL_RUN_CONFIG: RunConfig = {
  floors: provisionalFloors,
  unitPool: provisionalUnitPool,
  bonusPool: provisionalBonusPool,
  startingRoster: PROVISIONAL_PARTY,
  startingActiveUnitIds: PROVISIONAL_PARTY.map((unit) => unit.id),
  startingBenchIds: [],
  maxActiveUnits: 4,
  maxBenchSize: null,
  interFloorHealRatio: 0.25,
  benchRestPrecharge: true,
  draftChoiceCount: 3,
  allowDraftSkip: false,
  skillKeyLabels: ['Q', 'W', 'E', 'R'],
  evolutionCatalog: provisionalUnitEvolutions,
};

/**
 * [PROVISIONAL / Gemini 제안] Slice 3c npm run sim:run(기본 5시드 × 4정책 × BASELINE/SKILLED = 40런)
 * 상위 취약 런 북마크 5건. 브라우저에서 JSON 강제 주입 없이 결정론적 의도 리플레이로 해당 층 SCOUT까지 복원한다.
 */
export const PROVISIONAL_WEAK_RUN_BOOKMARKS: readonly RunScenarioBookmark[] = [
  {
    bookmarkId: 's4242__NO_SWAP_PASSIVE__BASELINE__F3',
    label: 'NO_SWAP_PASSIVE · BASELINE · 3F (seed 4242)',
    seed: 4242,
    runPolicyId: 'NO_SWAP_PASSIVE',
    battleProfile: 'BASELINE',
    targetFloor: 3,
    outcome: 'RUN_VICTORY',
    reason: '3F 전투 중 최저 HP 34% (진입 120/120, 총 14T)',
    reachedFloorNumber: 5,
    targetFloorHp: 120,
    maxHp: 120,
    totalTurns: 14,
  },
  {
    bookmarkId: 's4242__RANDOM_DRAFT_GREEDY__BASELINE__F3',
    label: 'RANDOM_DRAFT_GREEDY · BASELINE · 3F (seed 4242)',
    seed: 4242,
    runPolicyId: 'RANDOM_DRAFT_GREEDY',
    battleProfile: 'BASELINE',
    targetFloor: 3,
    outcome: 'RUN_VICTORY',
    reason: '3F 전투 중 최저 HP 34% (진입 120/120, 총 14T)',
    reachedFloorNumber: 5,
    targetFloorHp: 120,
    maxHp: 120,
    totalTurns: 14,
  },
  {
    bookmarkId: 's4242__SCOUT_COUNTER_SWAP__BASELINE__F3',
    label: 'SCOUT_COUNTER_SWAP · BASELINE · 3F (seed 4242)',
    seed: 4242,
    runPolicyId: 'SCOUT_COUNTER_SWAP',
    battleProfile: 'BASELINE',
    targetFloor: 3,
    outcome: 'RUN_VICTORY',
    reason: '3F 전투 중 최저 HP 34% (진입 120/120, 총 14T)',
    reachedFloorNumber: 5,
    targetFloorHp: 120,
    maxHp: 120,
    totalTurns: 14,
  },
  {
    bookmarkId: 's2025__WORST_DRAFT_NO_COUNTER__BASELINE__F3',
    label: 'WORST_DRAFT_NO_COUNTER · BASELINE · 3F (seed 2025)',
    seed: 2025,
    runPolicyId: 'WORST_DRAFT_NO_COUNTER',
    battleProfile: 'BASELINE',
    targetFloor: 3,
    outcome: 'RUN_VICTORY',
    reason: '3F 전투 중 최저 HP 70% (진입 120/120, 총 16T)',
    reachedFloorNumber: 5,
    targetFloorHp: 120,
    maxHp: 120,
    totalTurns: 16,
  },
  {
    bookmarkId: 's4242__WORST_DRAFT_NO_COUNTER__SKILLED__F5',
    label: 'WORST_DRAFT_NO_COUNTER · SKILLED · 5F (seed 4242)',
    seed: 4242,
    runPolicyId: 'WORST_DRAFT_NO_COUNTER',
    battleProfile: 'SKILLED',
    targetFloor: 5,
    outcome: 'RUN_VICTORY',
    reason: '5F 전투 중 최저 HP 89% (진입 120/120, 총 17T)',
    reachedFloorNumber: 5,
    targetFloorHp: 120,
    maxHp: 120,
    totalTurns: 17,
  },
];
