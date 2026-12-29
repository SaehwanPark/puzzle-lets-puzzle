import type { UnitEvolutionCatalog } from '../domain/run/run-evolution';

/**
 * [PROVISIONAL / Gemini 제안] Slice 5b 신규 유닛 진화 A/B (14~16번).
 * A분기 = 고점 특화, B분기 = 약점 보완·역할 전환.
 */
export const PROVISIONAL_NEW_EVOLUTIONS_B: UnitEvolutionCatalog = {
  'proto-prism-coordinator': {
    unitId: 'proto-prism-coordinator',
    A: {
      branch: 'A',
      title: '전위 편성관',
      tagline: '독 정화+잠금 해제+6색 재배치, 쿨타임 2턴 단축',
      baseAtkDelta: 20,
      addedRoleTags: ['잠금 해제', '단축 재배치'],
      leaderPatch: {
        name: '전위 정렬',
        summary: '4색+ ×4.1 / 3색+ ×2.5 / 3콤+ ×2.0',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 4.1,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.5,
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
        name: '전위 정화 · A',
        shortLabel: '정화·해제·재배치 (2T)',
        description: '독 정화 + 전체 잠금 해제 + 6색 균등 재배치 (든 드롭 유지)',
        cooldownTurns: 2,
        effect: {
          kind: 'BOARD_REFRESH_6COLOR',
          cleansePoison: true,
          unlockAll: true,
        },
      },
    },
    B: {
      branch: 'B',
      title: '광역 편성관',
      tagline: '리더 승격형 4색+ 고점 배수 & 상시 경감',
      baseRcvDelta: 20,
      addedRoleTags: ['리더 승격', '경감 확보'],
      leaderPatch: {
        name: '광역 정렬',
        summary: '4색+ ×4.6/25% / 3색+ ×2.6/15% / 3콤+ ×2.0',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COLORS', count: 4, includeHeal: true },
            atkMultiplier: 4.6,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COLORS', count: 3, includeHeal: true },
            atkMultiplier: 2.6,
            damageReductionRate: 0.15,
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
        name: '광역 정렬 · B',
        shortLabel: '독 정화 + 6색 재배치',
        description: '독 바닥 전체 정화 후 6색 균등 재배치 (든 드롭 유지)',
        cooldownTurns: 3,
        effect: {
          kind: 'BOARD_REFRESH_6COLOR',
          cleansePoison: true,
        },
      },
    },
  },
  'proto-obsidian-enforcer': {
    unitId: 'proto-obsidian-enforcer',
    A: {
      branch: 'A',
      title: '심연 집행관',
      tagline: '3×3 관통 고점 & 방어막 동시 전개',
      baseAtkDelta: 30,
      addedRoleTags: ['무효 관통', '보호막'],
      leaderPatch: {
        name: '심연 규율',
        summary: 'HP 80%↓·3×3 ×5.2/30% / 3콤+ ×2.0',
        tiers: [
          {
            tier: 'full',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'HP_BELOW_RATIO', maxRatio: 0.8 },
                { kind: 'ANY_SHAPE', shapes: ['square_3x3'] },
              ],
            },
            atkMultiplier: 5.2,
            damageReductionRate: 0.3,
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
        name: '심연 방벽 · A',
        shortLabel: '3×3 암 + 방어35%',
        description: '커서 주변 3×3 잠금 해제·어둠 변환 + 1턴 피해 35% 감소',
        cooldownTurns: 3,
        effect: {
          kind: 'LINE_CONVERT',
          orientation: 'row',
          primaryColor: 'dark',
          targetMode: 'square_3x3',
          unlockTarget: true,
          shieldReductionRate: 0.35,
          shieldDurationTurns: 1,
        },
      },
    },
    B: {
      branch: 'B',
      title: '범용 집행관',
      tagline: 'HP 조건 완화 & 든 드롭 색으로 3×3 덧칠',
      subAttrPatch: 'water',
      baseRcvDelta: 25,
      roleTagPatch: 'control_utility',
      addedRoleTags: ['조건 완화', '자유 색 변환'],
      leaderPatch: {
        name: '범용 규율',
        summary: 'HP 90%↓·5콤+ ×4.1 / 3콤+ ×2.1',
        tiers: [
          {
            tier: 'full',
            condition: {
              kind: 'ANY_OF',
              conditions: [
                { kind: 'HP_BELOW_RATIO', maxRatio: 0.9 },
                { kind: 'MIN_COMBOS', count: 5 },
              ],
            },
            atkMultiplier: 4.1,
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
        name: '범용 각인 · B',
        shortLabel: '3×3 든 드롭 색 (2T)',
        description: '커서 주변 3×3 잠금 해제 후 현재 든 드롭 색으로 변환',
        cooldownTurns: 2,
        effect: {
          kind: 'LINE_CONVERT',
          orientation: 'row',
          primaryColor: 'held',
          targetMode: 'square_3x3',
          unlockTarget: true,
        },
      },
    },
  },
  'proto-gravity-surveyor': {
    unitId: 'proto-gravity-surveyor',
    A: {
      branch: 'A',
      title: '궤도 측량관',
      tagline: '20% 그라비티 + 세로 회복 1줄 추가타 + 8콤보 고점',
      baseAtkDelta: 25,
      addedRoleTags: ['20% 삭감', '세로 회복'],
      leaderPatch: {
        name: '궤도 계측',
        summary: '+1.5s · 8콤+ ×5.4 / 6콤+ ×3.4 / 3콤+ ×2.0',
        bonusMoveTimeMs: 1500,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 8 },
            atkMultiplier: 5.4,
            damageReductionRate: 0,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 6 },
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
        name: '궤도 절단 · A',
        shortLabel: '20% 삭감 + 세로 회복',
        description: '적 현재 HP 20% 삭감 + 커서 열 세로 회복 1줄 + 2초 무료 부유',
        cooldownTurns: 4,
        effect: {
          kind: 'GRAVITY_DAMAGE',
          currentHpRatio: 0.2,
          freeHoverDurationMs: 2000,
          verticalHealCol: true,
        },
      },
    },
    B: {
      branch: 'B',
      title: '무중력 측량관',
      tagline: '6콤보+ 완화 + 경감 확보 & 3.5초 무료 부유',
      baseRcvDelta: 25,
      addedRoleTags: ['6콤 완화', '부유 보강'],
      leaderPatch: {
        name: '무중력 계측',
        summary: '+1.5s · 6콤+ ×4.2/25% / 4콤+ ×2.8/15% / 3콤+ ×2.0',
        bonusMoveTimeMs: 1500,
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'MIN_COMBOS', count: 6 },
            atkMultiplier: 4.2,
            damageReductionRate: 0.25,
            bonusCombos: 0,
          },
          {
            tier: 'floor',
            condition: { kind: 'MIN_COMBOS', count: 4 },
            atkMultiplier: 2.8,
            damageReductionRate: 0.15,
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
        name: '무중력 부유 · B',
        shortLabel: '15% 삭감 + 부유 3.5s',
        description: '적 현재 HP 15% 삭감 + 3.5초간 Space 부유 소모 없음',
        cooldownTurns: 3,
        effect: {
          kind: 'GRAVITY_DAMAGE',
          currentHpRatio: 0.15,
          freeHoverDurationMs: 3500,
        },
      },
    },
  },
};
