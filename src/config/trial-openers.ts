import { twinOpener } from './twin-opener';
import { bossOpener } from './boss-opener';
import type { DifficultyId } from './session-options';
import type { RunConfig } from '../domain/run/run-types';
import type { EncounterDef } from '../domain/types';

// [PROVISIONAL] 1F only. Split the normal 5,000 HP and cap coinciding attacks at 18.
// Same preset, distinct IDs. Neither combatant may introduce board or phase rules.
export const PAIR_OPENER = {
  victory: 'defeat_all',
  enemies: [
    {
      id: 'ember',
      figure: 'gear',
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
      figure: 'keystone',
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
      figure: 'prism',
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

// Independent G and warning clocks. The first cloud outlives its caster.
// Both warnings intentionally use the same local ID. Ownership comes from the spawn.
export const GIMMICK_OPENER: EncounterDef = {
  victory: 'defeat_all',
  enemies: [
    {
      ...ember,
      preset: {
        ...ember.preset,
        maxHp: 1100,
        gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 }],
        initialTelegraphs: [
          {
            id: 'opening',
            turnsUntilApply: 1,
            hazard: { kind: 'cloud', coords: [{ row: 2, col: 5 }], remainingTurns: 4 },
          },
        ],
        hazardScript: [
          { kind: 'poison', coords: [{ row: 3, col: 4 }], remainingTurns: 2, stepDamage: 3 },
        ],
      },
    },
    {
      ...grove,
      preset: {
        ...grove.preset,
        maxHp: 3900,
        gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 300, remainingTurns: 2 }],
        initialTelegraphs: [
          {
            id: 'opening',
            turnsUntilApply: 2,
            hazard: { kind: 'lock', coords: [{ row: 1, col: 0 }], lockHp: 2 },
          },
        ],
        hazardScript: [{ kind: 'dark', coords: [{ row: 2, col: 0 }], durationTurns: 2 }],
        phaseTransition: {
          id: 'tide',
          hpRatioThreshold: 0.65,
          attrChange: 'water',
          nameChange: '물결 파수기',
          gimmicksReplace: [{ kind: 'RESOLVE', minHpRatio: 0.3 }],
        },
      },
    },
  ],
};

const trials = { pair: PAIR_OPENER, trio: TRIO_OPENER, gimmick: GIMMICK_OPENER };
export type TrialVariant = 'standard' | 'boss' | 'twins' | keyof typeof trials;

export function withTrialOpener(
  run: RunConfig,
  variant: TrialVariant,
  difficulty?: DifficultyId,
): RunConfig {
  if (variant === 'standard') return run;
  const [first, ...rest] = run.floors;
  if (!first || first.floorNumber !== 1) throw new Error('Trial requires 1F.');
  if (variant === 'boss' || variant === 'twins') {
    if (!difficulty) throw new Error('Boss trial needs the selected difficulty.');
    const encounter = variant === 'twins' ? twinOpener(difficulty) : bossOpener(difficulty);
    const boss = encounter.enemies[0].preset;
    const floor = {
      id: `${variant}-trial`,
      floorNumber: 1,
      title: variant === 'twins' ? '쌍보스 협력 검증' : '강타 검증',
      badge: 'boss' as const,
      enemyPresetId: boss.id,
      enemyMaxHp: encounter.enemies.reduce((sum, spawn) => sum + spawn.preset.maxHp, 0),
      encounter,
      reward: first.reward,
    };
    return { ...run, floors: [floor, ...rest] };
  }
  const encounter = trials[variant];
  const floor = {
    ...first,
    id: `${variant}-trial`,
    title: variant === 'gimmick' ? '기믹 2체 검증' : `${encounter.enemies.length}체 편대 검증`,
    encounter,
  };
  return { ...run, floors: [floor, ...rest] };
}
