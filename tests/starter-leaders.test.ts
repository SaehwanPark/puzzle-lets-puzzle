import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_PARTY,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import { findMatches } from '../src/domain/matching';
import { reduce } from '../src/domain/reducer';
import {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createInitialRunState,
} from '../src/domain/run/run-reducer';
import type { ControlIntent, GameConfig, GameState, OrbColor } from '../src/domain/types';

const easy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, 'easy', config.enemyPresets);
const colors: Readonly<Record<string, OrbColor>> = {
  F: 'fire',
  W: 'water',
  G: 'wood',
  L: 'light',
  D: 'dark',
  H: 'heal',
};
const board = ['FFWFFG', 'WHFGWF', 'HGHHLW', 'LHGGFD', 'GDFWHL'];
const scarce = ['DWWLFG', 'WHFGWD', 'HGHHLW', 'LHGGDD', 'GDWWHL'];

// Both parties see the same match-free board, real 2F enemy about to attack and
// refill RNG. Only the starting roster differs. Paths index the 30 cells row-first.
function setup(leaderSlotIndex: number, prior = false, grid = board) {
  const run = prior ? { ...easy, startingRoster: PROVISIONAL_PARTY } : easy;
  const scout = { ...createInitialRunState(run, config, 4242), floorIndex: 1, leaderSlotIndex };
  const rules = buildFloorBattleConfig(scout, run, config);
  const base = buildFloorBattleState(scout, run, config);
  const cells = base.board.cells.map((row, r) =>
    row.map((orb, c) => {
      const color = colors[grid[r]?.[c] ?? ''];
      if (!color) throw new Error('Incomplete starter board');
      return { ...orb, color };
    }),
  );
  const state = {
    ...base,
    board: { ...base.board, cells },
    enemy: { ...base.enemy, turnCounter: 1 },
  };
  expect(findMatches(state.board)).toHaveLength(0);
  return { state, rules };
}

interface Battle {
  readonly state: GameState;
  readonly rules: GameConfig;
}

function cast({ state, rules }: Battle, slotIndex = 0): Battle {
  return { state: reduce(state, { type: 'TRIGGER_SKILL_SLOT', slotIndex }, rules).state, rules };
}

function play({ state, rules }: Battle, path: readonly [number, number, ...number[]], dtMs = 500) {
  const at = (i: number) => ({ row: Math.floor(i / 6), col: i % 6 });
  const send = (intent: ControlIntent) => {
    state = reduce(state, intent, rules).state;
  };
  send({ type: 'GRAB_OR_RELEASE', at: at(path[0]) });
  for (const i of path.slice(1)) {
    send({ type: 'MOVE_CURSOR', at: at(i), diagonalLock: false, phaseHover: false });
    send({ type: 'TICK', dtMs });
  }
  send({ type: 'GRAB_OR_RELEASE', at: at(path.at(-1) ?? path[1]) });
  if (state.phase.kind !== 'RESOLVING') throw new Error('Path did not resolve');
  const plan = state.phase.plan;
  for (let i = 0; i < 100; i++) {
    state = reduce(state, { type: 'TICK', dtMs: 250 }, rules).state;
    if (state.phase.kind === 'IDLE' || state.phase.kind === 'VICTORY') {
      return {
        state,
        rules,
        plan,
        damage: plan.totalNetDamage,
        hit: config.player.maxHp - state.player.hp,
      };
    }
  }
  throw new Error('Turn did not finish');
}

describe('P1 starter attack routes', () => {
  it('distinguishes a six-orb row from two fire matches and pays only for actual attacks', () => {
    const sunset = setup(0);
    const split = [1, 2, 8, 14, 20, 26, 27, 21] as const;
    const line = [2, 8, 9, 10, 11, 5, 4, 10] as const;
    const fire = play(sunset, [1, 2]);
    const pair = play(sunset, split);
    const row = play(sunset, line);
    const wave = play(setup(2), line);
    expect(fire.damage).toBeGreaterThan(play(setup(0, true), [1, 2]).damage);
    expect(play(sunset, [15, 21, 20]).plan.leaderEval.triggeredTier).toBe('floor');
    expect(play(sunset, [6, 7, 8, 2, 3, 9]).plan.leaderEval.triggeredTier).toBe('floor');
    expect(pair.plan.clusters.map((m) => m.color)).toEqual(['fire', 'fire']);
    expect(pair.plan.leaderEval.triggeredTier).toBe('full');
    expect(row.plan.leaderEval.triggeredTier).toBe('floor');
    expect(pair.damage).toBeGreaterThan(row.damage);
    expect(wave.damage).toBeGreaterThan(row.damage);
    expect(wave.plan.leaderEval.bonusCombos).toBe(2);
    // The active preset has no water, even though the default party includes 너울.
    const dry = easy.unitPool
      .filter((unit) => unit.mainAttr !== 'water' && unit.subAttr !== 'water')
      .slice(0, 4)
      .map((unit, slotIndex) => ({ ...unit, slotIndex }));
    const rules = {
      ...sunset.rules,
      partyPresets: [{ id: sunset.state.partyPresetId, label: '물 제외', units: dry }],
    };
    const water = [17, 11, 5, 4, 10, 9, 3] as const;
    expect(play(setup(2), water).damage).toBeGreaterThan(play(sunset, water).damage);
    expect(play({ ...sunset, rules }, water)).toMatchObject({
      damage: 0,
      plan: { leaderEval: { triggeredTier: 'none' } },
    });
    expect(play(sunset, [0, 1])).toMatchObject({
      damage: 0,
      hit: 18,
      plan: { leaderEval: { triggeredTier: 'none' } },
    });
    expect(play(sunset, [13, 14]).damage).toBe(0);
  });

  it('pays the cross with attack and mitigation, but a heal-only cross cannot attack', () => {
    const guard = setup(3);
    const regular = play(guard, [2, 1, 7, 13, 12]);
    const path = [13, 14, 15, 9, 8, 2, 3] as const;
    const cross = play(guard, path);
    expect(cross.damage).toBeGreaterThan(regular.damage);
    expect(cross.hit).toBeLessThan(regular.hit);
    // On this seed, R joins extra hearts to the cross. It shields but loses the full tier.
    const conversion = play(cast(guard, 3), path);
    expect(conversion.damage).toBeLessThan(cross.damage);
    expect(conversion.hit).toBeLessThan(cross.hit);
    expect(play(guard, [13, 14, 15, 16]).damage).toBe(0);
    expect(play(guard, [1, 2])).toMatchObject({
      hit: 18,
      plan: { leaderEval: { triggeredTier: 'floor' } },
    });
  });

  it('lets two short strokes finish on a scarce board without refreshing the leader skill', () => {
    const stroke = [0, 1, 2, 3] as const;
    const first = play(cast(setup(0, false, scarce)), stroke, 1000);
    const next = play(first, stroke, 1000);
    const old = play(cast(setup(0, true, scarce)), stroke, 1000);
    expect(play(old, stroke, 1000).damage).toBe(0);
    expect(next.damage).toBeGreaterThan(0);
    expect([first, next].map((t) => t.state.skills[0]?.remainingCooldown)).toEqual([2, 1]);
    expect(cast(next).state).toBe(next.state);
  });

  it('charges only a brush sub once on damage, never on absorption or inside the same turn', () => {
    const stroke = [0, 1, 2, 3, 4, 5, 11] as const;
    const base = setup(2, false, scarce);
    const active = cast(cast(base, 2));
    expect(cast(active).state).toBe(active.state);
    const row = play(active, stroke);
    const prior = play(cast(setup(2, true, scarce)), stroke);
    expect(row.damage).toBe(prior.damage);
    expect(prior.state.skills[0]?.remainingCooldown).toBe(2);
    expect(row.state.skills.map((s) => s.remainingCooldown)).toEqual([1, 0, 3, 0]);
    expect(cast(row).state).toBe(row.state);
    const withTwoLeft = {
      ...active.state,
      skills: active.state.skills.map((s) =>
        s.slotIndex === 0 ? { ...s, remainingCooldown: 2 } : s,
      ),
    };
    expect(play({ ...active, state: withTwoLeft }, stroke).state.skills[0]?.remainingCooldown).toBe(
      1,
    );
    const absorbed = play(
      cast({
        ...base,
        state: {
          ...base.state,
          enemy: {
            ...base.state.enemy,
            gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 3 }],
          },
        },
      }),
      stroke,
    );
    expect(absorbed.damage).toBe(0);
    expect(absorbed.state.skills[0]?.remainingCooldown).toBe(2);
    const kill = play(
      cast({ ...base, state: { ...base.state, enemy: { ...base.state.enemy, hp: 1 } } }),
      stroke,
    );
    expect(kill.state.phase.kind).toBe('VICTORY');
    expect(kill.state.skills[0]?.remainingCooldown).toBe(2);
  });
});
