import type { EnemyPresetConfig, GameConfig, GrabMode, PartyUnit } from '../domain/types';

export interface KeyBindings {
  readonly diagonalLock: string;
  readonly phaseHover: string;
  readonly rotate: string;
  readonly skills: readonly [string, string, string, string];
}

export interface ProvisionalConfig extends GameConfig {
  readonly defaultSeed: number;
  readonly defaultGrabMode: GrabMode;
  readonly keyBindings: KeyBindings;
}

/**
 * [PROVISIONAL] Slice 2a 실험용 임시 파티 4기.
 * 최종 16기 유닛풀·A/B 진화·리더 스킬이 아닌 전투 규칙/기믹 검증용 데이터다.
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
  },
  {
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
  },
  {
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
  },
];

/**
 * [PROVISIONAL] Slice 2a 전투형 적 기믹 4종 검증용 프리셋.
 */
export const PROVISIONAL_ENEMY_PRESETS: readonly EnemyPresetConfig[] = [
  {
    id: 'basic',
    label: '기본',
    name: '스톤 가디언 (목)',
    attr: 'wood',
    maxHp: 1800,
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
    maxHp: 2200,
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
    maxHp: 2600,
    defense: 40,
    attackIntervalTurns: 2,
    attackDamage: 22,
    gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 450, remainingTurns: null }],
  },
  {
    id: 'absorb_resolve',
    label: '속성 흡수+근성',
    name: '심연의 거상 (물)',
    attr: 'water',
    maxHp: 2400,
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [
      { kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 3 },
      { kind: 'RESOLVE', minHpRatio: 0.5 },
    ],
  },
];

/**
 * [PROVISIONAL] Slice 2a 실험용 임시 설정값.
 * 보드 크기, 타이머, 속성 상성, 모양 규칙, 키 바인딩, 파티·적 프리셋은 모두 미정 항목이며
 * 사용자 확정 밸런스나 최종 로스터가 아니다.
 * 추후 이 파일만 교체해 다른 조작/수치를 실험할 수 있도록 격리한다.
 */
export const PROVISIONAL_CONFIG: ProvisionalConfig = {
  defaultSeed: 4242,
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
  verticalHealFixedDamage: 180, // [PROVISIONAL] 세로 회복 추가타 고정 피해
  followUpIgnoresAbsorb: true, // [PROVISIONAL] 무속성 고정 추가타는 흡수/무효/근성 무시
  party: PROVISIONAL_PARTY,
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
};
