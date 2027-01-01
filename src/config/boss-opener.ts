import type {
  AttackCycle,
  EncounterDef,
  EnemyGimmick,
  TelegraphedBoardHazard,
} from '../domain/types';
import type { DifficultyId } from './session-options';

// [PROVISIONAL] One opponent, three independently replaceable axes. A normal
// hit opens the charge. The charge includes the turn of the heavy hit.
type Pressure = AttackCycle & { readonly normalDamage: number };
const attacks: Record<DifficultyId, Pressure> = {
  easy: {
    normalDamage: 10,
    chargeTurns: 3,
    heavyDamage: 24,
    openingTurns: 3,
    heavyLeavesOneHp: true,
  },
  normal: {
    normalDamage: 16,
    chargeTurns: 2,
    heavyDamage: 42,
    openingTurns: 2,
    heavyLeavesOneHp: false,
  },
  hard: {
    normalDamage: 18,
    chargeTurns: 2,
    heavyDamage: 108,
    openingTurns: 1,
    heavyLeavesOneHp: false,
  },
};

const defenses: Record<DifficultyId, readonly EnemyGimmick[]> = {
  easy: [],
  normal: [],
  hard: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 1 }],
};

const warnings: Record<DifficultyId, readonly TelegraphedBoardHazard[]> = {
  easy: [],
  normal: [
    {
      id: 'latch',
      turnsUntilApply: 1,
      hazard: { kind: 'lock', coords: [{ row: 2, col: 5 }], lockHp: 1 },
    },
  ],
  hard: [
    {
      id: 'mist',
      turnsUntilApply: 1,
      hazard: { kind: 'cloud', coords: [{ row: 2, col: 5 }], remainingTurns: 2 },
    },
  ],
};

export function bossOpener(difficulty: DifficultyId): EncounterDef {
  const { normalDamage, ...attackCycle } = attacks[difficulty];
  return {
    victory: 'defeat_all',
    enemies: [
      {
        id: 'pendulum',
        figure: 'pendulum',
        preset: {
          id: 'brass-pendulum',
          label: '보스',
          name: '황동 진자',
          attr: 'wood',
          maxHp: 9000,
          defense: 20,
          attackIntervalTurns: 1,
          attackDamage: normalDamage,
          attackCycle,
          gimmicks: defenses[difficulty],
          initialTelegraphs: warnings[difficulty],
        },
      },
    ],
  };
}
