import type { GameConfig, GrabMode } from '../domain/types';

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
 * [PROVISIONAL] Slice 1 실험용 임시 설정값.
 * 보드 크기, 타이머, 키 바인딩, 더미 적 수치, Q/W/E/R 스킬은 모두 미정 항목이며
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
  turnDurationMs: 8000, // [PROVISIONAL] 보드를 바꾸는 첫 행동(이동/회전/든 드롭 색 변환)에서 타이머 시작
  maxHoverGauge: 4, // [PROVISIONAL] Space 홀드 부유 이동 칸 수
  rotateCooldownMs: 1500, // [PROVISIONAL] 우클릭 2×2 회전 쿨타임
  cleanFinishStepMs: 500, // [PROVISIONAL] 클린 피니시 보너스 단위 시간
  cleanFinishBonusPerStep: 0.015, // [PROVISIONAL] 단위 시간당 +1.5%
  cleanFinishMaxBonusRatio: 0.15, // [PROVISIONAL] 최대 +15%
  startTimerOnBoardMutation: true, // [PROVISIONAL] 첫 이동 전이라도 회전/든 드롭 색 변환으로 보드가 바뀌면 타이머 시작 (Turn 3 제안은 첫 이동 시작)
  baseComboDamage: 85, // [PROVISIONAL] Slice 1 더미 전투용
  comboScalingPerCombo: 0.28, // [PROVISIONAL]
  orbBonusPerExtra: 0.25, // [PROVISIONAL] 3개 초과 드롭당 가산
  healPerOrb: 6, // [PROVISIONAL]
  skyfall: false, // [PROVISIONAL] 낙차 없는 순수 보드 판정 기준 (해당 턴 콤보·점수는 직접 짠 판만 반영)
  skyfallOffGravityMatchPolicy: 'clear-without-score', // [PROVISIONAL] 낙차 OFF 시 중력 후 남은 매칭은 색을 바꾸지 않고 점수·콤보 없이 제거·재보충 ('keep'이면 보드에 유지)
  resolveStepMs: 360, // [PROVISIONAL] 콤보별 멜로디 간격
  enemyActionDurationMs: 560, // [PROVISIONAL]
  dummyEnemy: {
    name: '스톤 가디언 (더미)',
    maxHp: 1200,
    attackIntervalTurns: 2,
    attackDamage: 18,
  },
  player: {
    maxHp: 100,
  },
  keyBindings: {
    diagonalLock: 'Shift',
    phaseHover: 'Space',
    rotate: 'RightClick',
    skills: ['KeyQ', 'KeyW', 'KeyE', 'KeyR'],
  },
  skills: [
    {
      slotIndex: 0,
      keyLabel: 'Q',
      name: '시간 연장 (임시)',
      shortLabel: '+2.0초',
      cooldownTurns: 3,
      color: 'water',
      effect: { kind: 'ADD_TIME_MS', amountMs: 2000 },
    },
    {
      slotIndex: 1,
      keyLabel: 'W',
      name: '부유 충전 (임시)',
      shortLabel: '부유 가득',
      cooldownTurns: 2,
      color: 'wood',
      effect: { kind: 'REFILL_HOVER' },
    },
    {
      slotIndex: 2,
      keyLabel: 'E',
      name: '드롭 변환 (임시)',
      shortLabel: '불 변환',
      cooldownTurns: 2,
      color: 'fire',
      effect: { kind: 'CONVERT_HELD_COLOR', color: 'fire' },
    },
    {
      slotIndex: 3,
      keyLabel: 'R',
      name: '화력 강화 (임시)',
      shortLabel: '×1.5',
      cooldownTurns: 4,
      color: 'light',
      effect: { kind: 'BOOST_TURN_DAMAGE', multiplier: 1.5 },
    },
  ],
};
