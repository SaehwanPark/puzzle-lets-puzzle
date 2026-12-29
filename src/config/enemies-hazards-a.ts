import type { EnemyPresetConfig } from '../domain/types';

export const PROVISIONAL_HAZARD_ENEMY_PRESETS_A: readonly EnemyPresetConfig[] = [
  {
    id: 'lock_dark',
    label: '잠금+초암흑',
    name: '봉인 기체 (암)',
    attr: 'dark',
    maxHp: 14000, // [PROVISIONAL] Slice 2e: 2400 → 14000
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'lock',
        coords: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 2, col: 1 },
          { row: 2, col: 2 },
        ],
        lockHp: 2,
      },
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
          { row: 1, col: 4 },
          { row: 2, col: 4 },
          { row: 2, col: 5 },
        ],
        durationTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-lock',
        turnsUntilApply: 1,
        hazard: {
          kind: 'lock',
          coords: [
            { row: 3, col: 3 },
            { row: 3, col: 4 },
            { row: 4, col: 3 },
            { row: 4, col: 4 },
          ],
          lockHp: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 1 },
          { row: 0, col: 2 },
          { row: 1, col: 0 },
          { row: 1, col: 3 },
        ],
        durationTurns: 3,
      },
      {
        kind: 'lock',
        coords: [
          { row: 2, col: 0 },
          { row: 2, col: 1 },
          { row: 3, col: 0 },
          { row: 3, col: 1 },
        ],
        lockHp: 2,
      },
    ],
  },
  {
    id: 'cloud_poison',
    label: '구름+독',
    name: '독무 핵 (목)',
    attr: 'wood',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2400 → 12000
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'poison',
        coords: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 3, col: 1 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-poison',
        turnsUntilApply: 1,
        hazard: {
          kind: 'poison',
          coords: [
            { row: 3, col: 4 },
            { row: 3, col: 5 },
            { row: 4, col: 4 },
          ],
          remainingTurns: 2,
          stepDamage: 1,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'cloud',
        coords: [
          { row: 2, col: 3 },
          { row: 2, col: 4 },
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'poison',
        coords: [
          { row: 0, col: 2 },
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
    ],
  },
];
