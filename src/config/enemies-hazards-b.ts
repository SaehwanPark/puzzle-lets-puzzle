import type { EnemyPresetConfig } from '../domain/types';

export const PROVISIONAL_HAZARD_ENEMY_PRESETS_B: readonly EnemyPresetConfig[] = [
  {
    id: 'tape_wire',
    label: '테이프+전선',
    name: '고압 톱니기 (빛)',
    attr: 'light',
    maxHp: 8000, // [PROVISIONAL] Slice 2e: 2600 → 8000 (배치·감전 패널티는 브라우저 미확인으로 미변경)
    defense: 25,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'tape',
        coords: [
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 1 }, b: { row: 0, col: 2 } },
          { a: { row: 1, col: 1 }, b: { row: 1, col: 2 } },
          { a: { row: 3, col: 4 }, b: { row: 4, col: 4 } },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-wire',
        turnsUntilApply: 1,
        hazard: {
          kind: 'wire',
          edges: [
            { a: { row: 3, col: 1 }, b: { row: 3, col: 2 } },
            { a: { row: 4, col: 1 }, b: { row: 4, col: 2 } },
          ],
          remainingTurns: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 4 },
          { row: 2, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 2 }, b: { row: 2, col: 2 } },
          { a: { row: 1, col: 3 }, b: { row: 2, col: 3 } },
        ],
        remainingTurns: 2,
      },
    ],
  },
  {
    id: 'combo_hazards',
    label: '복합 기믹',
    name: '과부하 관제기 (암)',
    attr: 'dark',
    maxHp: 10000, // [PROVISIONAL] Slice 2e: 3000 → 10000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [],
    initialHazards: [
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 3 }, b: { row: 1, col: 4 } },
          { a: { row: 2, col: 3 }, b: { row: 2, col: 4 } },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'poison',
        coords: [
          { row: 3, col: 2 },
          { row: 3, col: 3 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        lockHp: 2,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'dark',
        coords: [{ row: 4, col: 4 }],
        durationTurns: 3,
      },
    ],
    initialTelegraphs: [
      {
        id: 'init-tg-combo-tape',
        turnsUntilApply: 1,
        hazard: {
          kind: 'tape',
          coords: [
            { row: 0, col: 4 },
            { row: 0, col: 5 },
          ],
          remainingTurns: 2,
        },
      },
    ],
    hazardScript: [
      {
        kind: 'wire',
        edges: [
          { a: { row: 2, col: 0 }, b: { row: 3, col: 0 } },
          { a: { row: 2, col: 1 }, b: { row: 3, col: 1 } },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'poison',
        coords: [
          { row: 2, col: 4 },
          { row: 2, col: 5 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
      {
        kind: 'tape',
        coords: [
          { row: 3, col: 0 },
          { row: 4, col: 0 },
        ],
        remainingTurns: 2,
      },
    ],
  },
];
