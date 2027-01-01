import type { RunConfig } from '../domain/run/run-types';
import type { EncounterDef } from '../domain/types';

// [PROVISIONAL] 1F only. Split the normal 5,000 HP and cap coinciding attacks at 18.
// Same preset, distinct IDs. Neither combatant may introduce board or phase rules.
export const PAIR_OPENER: EncounterDef = {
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
};

export function withPairOpener(run: RunConfig): RunConfig {
  const [first, ...rest] = run.floors;
  if (!first || first.floorNumber !== 1) throw new Error('Pair trial requires 1F.');
  const floor = { ...first, id: 'pair-trial', title: '2체 편대 검증', encounter: PAIR_OPENER };
  return { ...run, floors: [floor, ...rest] };
}
