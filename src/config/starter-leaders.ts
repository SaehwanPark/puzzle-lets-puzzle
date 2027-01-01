import type { Attribute, LeaderSkillDef, LeaderTier, PartyUnit } from '../domain/types';
import { PROVISIONAL_LEADERS } from './leaders';
import { PROVISIONAL_PARTY } from './parties';

// [PROVISIONAL / P1] Run starters only. Keep the historical sandbox and other
// units that share its archetypes unchanged. The first matching tier wins.
export const attackFloor: LeaderTier = {
  tier: 'floor',
  condition: { kind: 'PARTY_ATTACK' },
  atkMultiplier: 1.8,
  damageReductionRate: 0,
  bonusCombos: 0,
};

export function colorFloor(attribute: Attribute, atkMultiplier: number): LeaderTier {
  return {
    ...attackFloor,
    condition: { kind: 'ATTRIBUTE_MATCHES', attribute, count: 1 },
    atkMultiplier,
  };
}

export const pairedFire: LeaderTier = {
  ...attackFloor,
  tier: 'full',
  condition: { kind: 'ATTRIBUTE_MATCHES', attribute: 'fire', count: 2 },
  atkMultiplier: 4.2,
};

const { multicolor, shape, healCross } = PROVISIONAL_LEADERS;
const sunset: LeaderSkillDef = {
  ...multicolor,
  name: '불꽃 공명',
  summary: '불 한 묶음 ×2.7 · 두 묶음 ×4.2 / 공격색 ×1.8 / 3·4색 ×2.2·3.5(스킬 ×1.2)',
  tiers: [
    pairedFire,
    ...multicolor.tiers.filter((t) => t.tier === 'full'),
    colorFloor('fire', 2.7),
    ...multicolor.tiers.filter((t) => t.tier === 'floor'),
    attackFloor,
  ],
};

const wave: LeaderSkillDef = {
  ...shape,
  summary: '가로줄·3×3 ×4/+2콤, 서브 붓질 CD−1 / 물 ×2.4 / 4개·3콤 ×2.2 / 공격색 ×1.8',
  tiers: [
    ...shape.tiers.filter((t) => t.tier === 'full').map((t) => ({ ...t, chargeBrushSubs: true })),
    colorFloor('water', 2.4),
    ...shape.tiers.filter((t) => t.tier === 'floor'),
    attackFloor,
  ],
};

const sunlight: LeaderSkillDef = {
  ...healCross,
  summary: '회복 십자 ×4.8·40% 경감 / 회복 3개 ×2.4·20% 경감 / 공격색·3콤 ×1.8',
  tiers: [
    ...healCross.tiers.map((tier) =>
      tier.condition.kind === 'HEAL_MATCH'
        ? { ...tier, atkMultiplier: tier.condition.requireCross ? 4.8 : 2.4 }
        : tier,
    ),
    attackFloor,
  ],
};

export const runStarters: readonly PartyUnit[] = PROVISIONAL_PARTY.map((unit) => {
  switch (unit.id) {
    case 'proto-fire-painter':
      return {
        ...unit,
        leaderSkill: sunset,
        skill: {
          ...unit.skill,
          shortLabel: '불 붓질 6초',
          description:
            '6초 동안 지나간 칸을 불로 변환. 노을이 리더일 때 불 두 묶음을 따로 맞추면 ×4.2',
          effect: { kind: 'BRUSH_PAINT', targetColor: 'fire', durationMs: 6000 },
        },
      };
    case 'proto-abyss-breaker':
      return { ...unit, leaderSkill: wave };
    case 'proto-radiant-guard':
      return { ...unit, leaderSkill: sunlight };
    default:
      return unit;
  }
});
