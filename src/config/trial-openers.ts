import type { RunConfig } from '../domain/run/run-types';
import type { EncounterDef } from '../domain/types';

// [PROVISIONAL] 1F only. Split the normal 5,000 HP and cap coinciding attacks at 18.
// Same preset, distinct IDs. Neither combatant may introduce board or phase rules.
export const PAIR_OPENER = {
  victory: 'defeat_all',
  enemies: [
    {
      id: 'ember',
      preset: {
        id: 'basic',
        label: '전열',
        name: '불꽃 초계기',
        attr: 'fire',
        maxHp: 3000,
        defense: 20,
        attackIntervalTurns: 1,
        attackDamage: 6,
        gimmicks: [],
      },
    },
    {
      id: 'grove',
      preset: {
        id: 'basic',
        label: '후열',
        name: '숲 파수기',
        attr: 'wood',
        maxHp: 2000,
        defense: 20,
        attackIntervalTurns: 2,
        attackDamage: 12,
        gimmicks: [],
      },
    },
  ],
} as const satisfies EncounterDef;

// Same 5,000 HP and 18 maximum simultaneous damage, with clocks of 1, 2 and 3 turns.
const [ember, grove] = PAIR_OPENER.enemies;
export const TRIO_OPENER: EncounterDef = {
  victory: 'defeat_all',
  enemies: [
    { ...ember, preset: { ...ember.preset, maxHp: 2000, attackDamage: 4 } },
    { ...grove, preset: { ...grove.preset, maxHp: 1600, defense: 30, attackDamage: 6 } },
    {
      id: 'tide',
      preset: {
        id: 'basic',
        label: '우측',
        name: '파도 정찰기',
        attr: 'water',
        maxHp: 1400,
        defense: 10,
        attackIntervalTurns: 3,
        attackDamage: 8,
        gimmicks: [],
      },
    },
  ],
};

export type RunVariant = 'standard' | 'pair' | 'trio';

export function withTrialOpener(run: RunConfig, variant: RunVariant): RunConfig {
  if (variant === 'standard') return run;
  const [first, ...rest] = run.floors;
  if (!first || first.floorNumber !== 1) throw new Error('Formation trial requires 1F.');
  const encounter = variant === 'pair' ? PAIR_OPENER : TRIO_OPENER;
  const floor = {
    ...first,
    id: `${variant}-trial`,
    title: `${encounter.enemies.length}체 편대 검증`,
    encounter,
  };
  return { ...run, floors: [floor, ...rest] };
}
