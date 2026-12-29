import type { UnitEvolutionCatalog } from '../domain/run/run-evolution';

/**
 * [PROVISIONAL / Gemini 제안] Slice 5b 신규 유닛 진화 A/B (11~13번).
 * A분기 = 고점 특화, B분기 = 약점 보완·역할 전환.
 */
export const PROVISIONAL_NEW_EVOLUTIONS_A: UnitEvolutionCatalog = {
  'proto-crimson-smelter': {
    unitId: 'proto-crimson-smelter',
    A: {
      branch: 'A',
      title: '겹벼림',
      tagline: '가로 1줄 고점 특화 & 불·암 2줄 동시 변환',
      baseAtkDelta: 30,
      addedRoleTags: ['횡강 고점', '2줄 변환'],
      leaderPatch: {
        name: '주조 공진',
        summary: '가로 1줄 ×4.8/+2C / 5개+ ×3.0 / 3콤+ ×2.3', // [PROVISIONAL] Slice 5e: 기본 벼림 상향에 맞춘 계단 유지
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row'] },
            atkMultiplier: 4.8,
            damageReductionRate: 0,
            bonusCombos: 2,
          },
          {
            tier: 'floor',
            condition: { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 5 },
            atkMultiplier: 3.0,
            damageReductionRate: 0,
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
        name: '이중 주조 · A',
        shortLabel: '잠금 해제 + 불·암 2줄',
        description: '커서 행과 아래 행 잠금 해제 후 불·어둠으로 변환',
        cooldownTurns: 3,
        effect: {
          kind: 'LINE_CONVERT',
          orientation: 'row',
          primaryColor: 'fire',
          secondaryColor: 'dark',
          unlockTarget: true,
        },
      },
    },
    B: {
      branch: 'B',
      title: '고른벼림',
      tagline: '5개+·4콤보 완화 & 리더 주속성+회복 2줄 지원',
      subAttrPatch: 'light',
      baseRcvDelta: 20,
      roleTagPatch: 'control_utility',
      addedRoleTags: ['리더 연동', '회복 지원'],
      leaderPatch: {
        name: '배색 공진',
        summary: '5개+·4콤+ ×4.0 / 3콤+ ×2.1',
        tiers: [
          {
            tier: 'full',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'ANY_SHAPE', shapes: [], minClusterSize: 5 },
                { kind: 'MIN_COMBOS', count: 4 },
              ],
            },
            atkMultiplier: 4.0,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.1,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '배색 압연 · B',
        shortLabel: '리더색·회복 2줄',
        description: '커서 행을 현재 리더 주속성, 아래 행을 회복으로 변환',
        cooldownTurns: 3,
        effect: {
          kind: 'LINE_CONVERT',
          orientation: 'row',
          primaryColor: 'leader_main',
          secondaryColor: 'heal',
        },
      },
    },
  },
  'proto-cryo-calibrator': {
    unitId: 'proto-cryo-calibrator',
    A: {
      branch: 'A',
      title: '된서리',
      tagline: '회복 십자 고점 & 초저속 정지급 제동·회복 4개',
      baseRcvDelta: 20,
      addedRoleTags: ['십자 고점', '정지급 감속'],
      leaderPatch: {
        name: '영점 결계',
        summary: '회복 십자 ×5.2/50% / 회복 3+ ×2.5/25% / 3콤+ ×2.0',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 5, requireCross: true },
            atkMultiplier: 5.2,
            damageReductionRate: 0.5,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'HEAL_MATCH', minHealCount: 3, requireCross: false },
            atkMultiplier: 2.5,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.0,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '된서리 정지 · A',
        shortLabel: '0.05배 정지 + 회복4',
        description: '2.5초간 타이머 0.05배(정지급) + 1초 연장 + 무작위 드롭 4개 회복 변환',
        cooldownTurns: 4,
        effect: {
          kind: 'TIME_SCALE',
          factor: 0.05,
          durationMs: 2500,
          bonusTimeMs: 1000,
          healCount: 4,
        },
      },
    },
    B: {
      branch: 'B',
      title: '찬이슬',
      tagline: '회복 4개 연결 완화 & 제동 쿨타임 2턴 단축',
      baseAtkDelta: 20,
      addedRoleTags: ['조건 완화', '단축 쿨'],
      leaderPatch: {
        name: '유동 균형',
        summary: '회복 4개+ ×3.9/35% / 회복 3+ ×2.3/20% / 3콤+ ×1.9',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'HEAL_MATCH', minHealCount: 4, requireCross: false },
            atkMultiplier: 3.9,
            damageReductionRate: 0.35,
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
        name: '찬이슬 제동 · B',
        shortLabel: '감속 + 회복2 (2T)',
        description: '3초간 타이머 0.45배 감속 + 1.5초 연장 + 무작위 드롭 2개 회복 변환',
        cooldownTurns: 2,
        effect: {
          kind: 'TIME_SCALE',
          factor: 0.45,
          durationMs: 3000,
          bonusTimeMs: 1500,
          healCount: 2,
        },
      },
    },
  },
  'proto-gale-cutter': {
    unitId: 'proto-gale-cutter',
    A: {
      branch: 'A',
      title: '칼돌개',
      tagline: '2Way 다중 세트 고점 & 회전 변환 지속 강화',
      baseAtkDelta: 30,
      addedRoleTags: ['2Way 고점', '관통 특화'],
      leaderPatch: {
        name: '열풍 연격',
        summary: '2Way 2세트+ ×5.2/+1C / 2Way 1세트+ ×3.4 / 3콤+ ×2.0',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'SHAPE_SETS', shape: 'two_way', minSets: 2 },
            atkMultiplier: 5.2,
            damageReductionRate: 0,
            bonusCombos: 1,
          },
          {
            tier: 'floor',
            condition: { kind: 'SHAPE_SETS', shape: 'two_way', minSets: 1 },
            atkMultiplier: 3.4,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.0,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '칼돌개 선회 · A',
        shortLabel: '회전 초기화 + 목 4s',
        description: '우클릭 2×2 회전 쿨타임 초기화 + 4초간 회전 시 1칸 목 변환',
        cooldownTurns: 2,
        effect: {
          kind: 'ROTATE_RESET_OR_FREE_HOVER',
          resetRotateCooldown: true,
          rotateConvertColor: 'wood',
          rotateConvertDurationMs: 4000,
        },
      },
    },
    B: {
      branch: 'B',
      title: '감돌개',
      tagline: '우클릭 회전 쿨 상시 단축(0.8s) & 리더 주속성 변환',
      baseRcvDelta: 15,
      addedRoleTags: ['회전 쿨 단축', '리더 연동'],
      leaderPatch: {
        name: '순환 연격',
        summary: '회전 쿨 0.8s · 2Way 1세트+ ×3.8 / 3콤+ ×2.1',
        rotateCooldownOverrideMs: 800,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'SHAPE_SETS', shape: 'two_way', minSets: 1 },
            atkMultiplier: 3.8,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 3 },
            atkMultiplier: 2.1,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
        ],
      },
      skillPatch: {
        name: '감돌개 조율 · B',
        shortLabel: '회전 초기화 + 리더색',
        description: '우클릭 2×2 회전 쿨타임 초기화 + 3.5초간 회전 시 1칸 리더 주속성 변환',
        cooldownTurns: 2,
        effect: {
          kind: 'ROTATE_RESET_OR_FREE_HOVER',
          resetRotateCooldown: true,
          rotateConvertColor: 'leader_main',
          rotateConvertDurationMs: 3500,
        },
      },
    },
  },
};
