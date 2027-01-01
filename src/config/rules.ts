import { PROVISIONAL_BALANCE_SEEDS, PROVISIONAL_BALANCE_THRESHOLDS } from './balance';
import { PROVISIONAL_ENEMY_PRESETS } from './enemies';
import { PROVISIONAL_PARTY, PROVISIONAL_PARTY_PRESETS } from './parties';
import { BOARD_PRESETS, DEFAULT_BOARD_PRESET } from './session-options';
import { SKYFALL_DEFAULT_ENABLED } from './skyfall';
import type { ProvisionalConfig } from './types';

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
  board: BOARD_PRESETS[DEFAULT_BOARD_PRESET],
  turnDurationMs: 15000, // [사용자 결정] 100% 기준 15초, 보드를 바꾸는 첫 행동에서 타이머 시작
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
  skyfall: SKYFALL_DEFAULT_ENABLED, // [사용자 결정] 낙차 콤보 기본 ON (플레이어가 옵션으로 OFF 전환 가능)
  skyfallOffGravityMatchPolicy: 'clear-without-score', // [PROVISIONAL] 낙차 OFF 시 중력 후 남은 매칭은 색을 바꾸지 않고 점수·콤보 없이 제거·재보충 ('keep'이면 보드에 유지)
  minHealOrbsAfterRefill: 3, // [PROVISIONAL] 리필 시 새 드롭이 최소 회복 드롭 기준을 완화 보정 (기존 생존 드롭 색은 불변)
  resolveStepMs: 360, // [PROVISIONAL] 콤보별 멜로디 간격
  resolveFinaleMs: 420, // [PROVISIONAL] 마지막 콤보 누적 팝·리더스킬 연출 뒤 투사체 발사까지의 간격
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
  formationFocusWeight: 2, // [PROVISIONAL] 분산 전 원피해를 표적 2몫, 그 외 각 1몫으로 배분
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
  rouletteIntervalMs: 1200, // [PROVISIONAL] Slice 5b 룰렛 색 순환 기본 주기(ms)
  hazardDefaultDurations: {
    dark: 3, // [PROVISIONAL]
    cloud: 2, // [PROVISIONAL]
    poison: 2, // [PROVISIONAL]
    tape: 2, // [PROVISIONAL]
    roulette: 3, // [PROVISIONAL]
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
