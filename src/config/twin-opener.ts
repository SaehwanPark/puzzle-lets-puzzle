import type { AllyGuard, AttackCycle, EncounterDef, TelegraphedBoardHazard } from '../domain/types';
import type { DifficultyId } from './session-options';

// [PROVISIONAL] Split the solo trial's pressure. A is independent of G and O.
type Rhythm = Omit<AttackCycle, 'heavyDamage'> & {
  readonly guardian: readonly [normal: number, heavy: number];
  readonly striker: readonly [normal: number, heavy: number];
};
const attacks: Record<DifficultyId, Rhythm> = {
  easy: {
    guardian: [3, 6],
    striker: [7, 18],
    chargeTurns: 3,
    openingTurns: 3,
    heavyLeavesOneHp: true,
  },
  normal: {
    guardian: [5, 10],
    striker: [11, 32],
    chargeTurns: 2,
    openingTurns: 2,
    heavyLeavesOneHp: false,
  },
  hard: {
    guardian: [6, 16],
    striker: [12, 92],
    chargeTurns: 2,
    openingTurns: 1,
    heavyLeavesOneHp: false,
  },
};

const guards: Record<DifficultyId, Omit<AllyGuard, 'targetId'>> = {
  easy: { defenseBonus: 40, remainingTurns: 1 },
  normal: { defenseBonus: 150, remainingTurns: 2 },
  hard: { defenseBonus: 300, remainingTurns: 3 },
};

const warnings: Record<
  DifficultyId,
  { guardian?: TelegraphedBoardHazard; striker?: TelegraphedBoardHazard }
> = {
  easy: {},
  normal: {
    guardian: {
      id: 'latch',
      turnsUntilApply: 2,
      hazard: { kind: 'lock', coords: [{ row: 2, col: 5 }], lockHp: 1 },
    },
  },
  hard: {
    guardian: {
      id: 'latch',
      turnsUntilApply: 3,
      hazard: {
        kind: 'lock',
        coords: [
          { row: 2, col: 0 },
          { row: 4, col: 3 },
        ],
        lockHp: 1,
      },
    },
    striker: {
      id: 'mist',
      turnsUntilApply: 1,
      hazard: { kind: 'cloud', coords: [{ row: 2, col: 5 }], remainingTurns: 3 },
    },
  },
};

export function twinOpener(difficulty: DifficultyId): EncounterDef {
  const { guardian, striker, ...cycle } = attacks[difficulty];
  const warning = warnings[difficulty];
  const base = {
    label: '보스',
    attr: 'wood',
    defense: 20,
    attackIntervalTurns: 1,
    gimmicks: [],
  } as const;
  return {
    victory: 'defeat_all',
    enemies: [
      {
        id: 'bulwark',
        figure: 'gate',
        allyGuard: { targetId: 'pendulum', ...guards[difficulty] },
        preset: {
          ...base,
          id: 'gate-guardian',
          name: '장벽 수호자',
          maxHp: 2300,
          attackDamage: guardian[0],
          attackCycle: { ...cycle, heavyDamage: guardian[1] },
          initialTelegraphs: warning.guardian ? [warning.guardian] : [],
        },
      },
      {
        id: 'pendulum',
        figure: 'pendulum',
        preset: {
          ...base,
          id: 'brass-pendulum',
          name: '황동 진자',
          maxHp: 6700,
          attackDamage: striker[0],
          attackCycle: { ...cycle, heavyDamage: striker[1] },
          initialTelegraphs: warning.striker ? [warning.striker] : [],
        },
      },
    ],
  };
}
