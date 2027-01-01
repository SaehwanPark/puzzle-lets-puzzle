import type { UnitEvolutionCatalog } from '../domain/run/run-evolution';
import { attackFloor, colorFloor } from './starter-leaders';

export const PROVISIONAL_CORE_EVOLUTIONS: UnitEvolutionCatalog = {
  'proto-abyss-breaker': {
    unitId: 'proto-abyss-breaker',
    A: {
      branch: 'A',
      title: '거센너울',
      tagline: '도형 파쇄 +3C 고점 & 2턴 흡수 무효',
      baseAtkDelta: 35,
      addedRoleTags: ['무효 관통 고점', '2T 흡수 무효'],
      leaderPatch: {
        name: '심연 파쇄',
        summary:
          '가로줄·3×3 ×4.7/+3콤, 타격 시 서브 붓질 3T→2T / 물 ×2.5 / 4개·3콤 ×2.3 / 공격색 ×1.8',
        tiers: [
          {
            tier: 'full',
            condition: { kind: 'ANY_SHAPE', shapes: ['row', 'square_3x3'] },
            atkMultiplier: 4.7,
            damageReductionRate: 0,
            bonusCombos: 3,
            chargeBrushSubs: true,
          },
          colorFloor('water', 2.5),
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
          attackFloor,
        ],
      },
      skillPatch: {
        name: '완전 흡수 무효 · A',
        shortLabel: '흡수 무효 2T',
        description: '2턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 4,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 2 },
      },
    },
    B: {
      branch: 'B',
      title: '고요너울',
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
        name: '너울 방벽 · B',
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
      title: '겹볕담',
      tagline: '백광 결계 고점 강화 & 회복5 2턴 방벽',
      baseRcvDelta: 20,
      addedRoleTags: ['결계 고점', '근성 완파'],
      leaderPatch: {
        name: '고밀도 백광 결계',
        summary: '회복 십자 ×5·45% 경감 / 회복 3개 ×2.4·25% 경감 / 공격색·3콤 ×1.9',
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
          { ...attackFloor, atkMultiplier: 1.9 },
        ],
      },
      skillPatch: {
        name: '볕담 방호 · A',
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
      title: '흰볕살',
      tagline: '다속성 리더 승격 & 흡수 무효 카운터 전환',
      baseAtkDelta: 45,
      roleTagPatch: 'offense_engine',
      addedRoleTags: ['리더 승격', '흡수 카운터'],
      leaderPatch: {
        id: 'leader-multicolor',
        name: '백광 다속성',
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
        name: '볕살 차단 · B',
        shortLabel: '흡수 무효 1T',
        description: '1턴 동안 콤보·속성 흡수 기믹 무시',
        cooldownTurns: 3,
        effect: { kind: 'BYPASS_ABSORB', durationTurns: 1 },
      },
    },
  },
};
