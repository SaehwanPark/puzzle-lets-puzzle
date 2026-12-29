import type { Attribute, AttributeMultipliers } from './types';

export type AttributeRelation = 'advantage' | 'disadvantage' | 'neutral';

const ADVANTAGE_AGAINST: Readonly<Record<Attribute, Attribute>> = {
  fire: 'wood',
  wood: 'water',
  water: 'fire',
  light: 'dark',
  dark: 'light',
};

const DISADVANTAGE_AGAINST: Readonly<Partial<Record<Attribute, Attribute>>> = {
  fire: 'water',
  water: 'wood',
  wood: 'fire',
};

/**
 * 5-attribute relation:
 * - Triangle: fire -> wood -> water -> fire
 * - Mutual: light <-> dark (advantage both ways, no disadvantage)
 */
export function getAttributeRelation(attacker: Attribute, defender: Attribute): AttributeRelation {
  if (ADVANTAGE_AGAINST[attacker] === defender) return 'advantage';
  if (DISADVANTAGE_AGAINST[attacker] === defender) return 'disadvantage';
  return 'neutral';
}

export function getAttributeMultiplier(
  attacker: Attribute,
  defender: Attribute,
  multipliers: AttributeMultipliers,
): number {
  const relation = getAttributeRelation(attacker, defender);
  switch (relation) {
    case 'advantage':
      return multipliers.advantage;
    case 'disadvantage':
      return multipliers.disadvantage;
    case 'neutral':
      return multipliers.neutral;
  }
}
