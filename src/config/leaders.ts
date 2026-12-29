import type { LeaderSkillDef } from '../domain/types';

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
    name: '백광 결계',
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
