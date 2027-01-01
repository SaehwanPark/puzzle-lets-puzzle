import { expect, it } from 'vitest';
import { compareDecks } from '../src/adapters/svelte/deck-comparison';
import { liveGuard } from '../src/adapters/three25d/galleryMotion';
import { twinForecast } from '../src/adapters/svelte/twin-intent';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import type { DifficultyId } from '../src/config/session-options';
import { withTrialOpener } from '../src/config/trial-openers';
import { createEncounter } from '../src/domain/encounter';
import { findMatches } from '../src/domain/matching';
import { createFloorScoutPreview } from '../src/domain/run/run-reducer';
import type { GameState } from '../src/domain/types';
import { replay } from './replay-opener';

function trial(level: DifficultyId) {
  const run = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, level, config.enemyPresets);
  return withTrialOpener(run, 'twins', level);
}
const hard = trial('hard');
const read = (b: GameState) => twinForecast(b.encounter, config, b);
const wide = [0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6, 12] as const;

function beforeBlow() {
  const game = replay(hard);
  game.turn(0, 1);
  game.turn(1, 0);
  return game;
}

it.each([
  ['easy', 10, 4, 24, 86],
  ['normal', 16, 3, 42, 62],
  ['hard', 18, 3, 108, 0],
] as const)(
  'P4b %s projects the two strikes from scout through an unopposed heavy',
  (level, first, due, heavy, hpAfter) => {
    const run = trial(level);
    const game = replay(run);
    const preview = createFloorScoutPreview(game.scout, run, config);
    const scout = twinForecast(preview.encounter, config, { scoutHp: game.scout.playerHp });
    expect(scout).toEqual(read(game.battle));
    expect(scout).toMatchObject([
      { turn: 1, raw: first },
      { turn: due, raw: heavy, hpAfter },
    ]);
    game.turn(0, 1);
    game.turn(1, 0);
    if (level === 'easy') {
      expect(game.battle.telegraphedHazards).toEqual([]);
      game.turn(0, 1);
      const low = { ...game.battle, player: { hp: 4, maxHp: 120 } };
      expect(read(low)).toMatchObject([
        {
          raw: 24,
          mitigated: 24,
          damage: 3,
          hpAfter: 1,
          hits: [{ playerHp: 1 }, { attack: { damage: 0 }, playerHp: 1 }],
        },
      ]);
    }
    if (level === 'normal') {
      expect(game.battle.board.cells[2]?.[5]?.lockHp).toBe(1);
      expect(game.battle.encounter.enemies[0]?.allyGuard).toBeNull();
    }
    expect(read(game.battle)[0]).toEqual(scout[1]);
    const hit = due === 3 ? game.turn(0, 1) : game.turn(1, 0);
    expect(hit.player.hp).toBe(hpAfter);
    expect(
      game.events
        .filter((e) => e.type === 'ENEMY_ATTACKED')
        .slice(2)
        .map((e) => [e.enemyId, e.damage, e.playerHp]),
    ).toEqual(
      scout[1]?.hits.map(({ attack, playerHp }) => [attack.enemyId, attack.damage, playerHp]),
    );
    if (level === 'easy') {
      // A direct heart match in the opening, no skill or forced low-HP state.
      game.release(18, 19, 20, 14, 8, 9, 10, 11, 17, 23, 22);
      expect(findMatches(game.battle.board).find((m) => m.color === 'heal')?.cells).toHaveLength(3);
      expect(game.settle().player.hp).toBe(104);
    }
  },
);

it('P4b normal can remove the lock before it lands with a single swap', () => {
  const game = replay(trial('normal'));
  const first = game.turn(7, 8);
  expect(first.encounter.targetId).toBe('pendulum');
  expect(first.telegraphedHazards).toEqual([]);
  expect(first.player.hp).toBe(109);
  expect(read(first)).toMatchObject([{ turn: 3, raw: 32, hpAfter: 77 }]);
  expect(game.turn(14, 20).board.cells[2]?.[5]?.lockHp).toBe(0);
  expect(game.turn(20, 14).player.hp).toBe(77);
});

it('P4b guardian KO cancels its queued lock and heavy, leaves the placed cloud and pays once', () => {
  const game = beforeBlow();
  const link = { from: 'bulwark', to: 'pendulum' };
  expect(liveGuard(game.battle.encounter)).toEqual(link);
  game.release(7, 8);
  // Forecast already excludes the guardian. The ward is still up until commit.
  expect(liveGuard(game.battle.encounter)).toEqual(link);
  expect(read(game.battle)).toMatchObject([{ turn: 3, damage: 92, hpAfter: 10 }]);
  const left = game.settle();
  expect(left.encounter.targetId).toBe('pendulum');
  expect(left.player.hp).toBe(10);
  expect(left.encounter.enemies[0]?.allyGuard).toBeNull();
  expect(liveGuard(left.encounter)).toBeNull();
  expect(left.hazards.cloudByCell['2,5']?.remainingTurns).toBe(1);
  expect(game.events.filter((e) => e.type === 'HAZARD_CANCELLED')).toMatchObject([
    { enemyId: 'bulwark' },
  ]);
  expect(game.state.phase).toBe('BATTLE');
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  game.turn(...wide);
  expect(game.state.phase).toBe('DRAFT_REWARD');
  expect(game.events.filter((e) => e.type === 'BATTLE_WON')).toHaveLength(1);
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toHaveLength(3);
});

it('P4b targets the charging striker through guard with two fire matches, leaving the guardian and its lock', () => {
  const game = beforeBlow();
  game.send({ type: 'SELECT_TARGET', enemyId: 'pendulum' });
  expect(liveGuard(game.battle.encounter)).toEqual({ from: 'bulwark', to: 'pendulum' });
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  game.release(13, 20, 15, 16);
  const direct = findMatches(game.battle.board).filter((m) => m.color === 'fire');
  expect(direct.map((m) => m.cells.length)).toEqual([3, 3]);
  const hit = game.settle();
  expect(hit.encounter.targetId).toBe('bulwark');
  expect(liveGuard(hit.encounter)).toBeNull();
  expect(hit.player.hp).toBe(86);
  expect(hit.board.cells[2]?.[0]?.lockHp).toBe(1);
  expect(hit.encounter.enemies.map((e) => e.hp)).toEqual([2037, 0]);
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED').slice(2)).toMatchObject([
    { enemyId: 'bulwark', damage: 16 },
  ]);
  // Use the same brush's remaining time in the opening. No second skill.
  game.turn(0, 1, 2, 3, 4, 5);
  expect(game.state.phase).toBe('DRAFT_REWARD');
});

it('P4b applies R and match recovery once, forecasts the impact and consumes one shield', () => {
  const game = beforeBlow();
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
  expect(read(game.battle)).toMatchObject([{ raw: 108, damage: 70, hp: 102, hpAfter: 32 }]);
  game.release(0, 1);
  const predicted = read(game.battle);
  expect(predicted).toMatchObject([
    { hp: 120, hpAfter: 50, hits: [{ playerHp: 110 }, { playerHp: 50 }] },
  ]);
  for (let i = 0; i < 12 && game.battle.phase.kind === 'RESOLVING'; i++)
    game.send({ type: 'TICK', dtMs: 250 });
  expect(game.battle.phase.kind).toBe('ENEMY_ACTING');
  expect(read(game.battle)).toEqual(predicted);
  const opening = game.settle();
  expect(opening.player.hp).toBe(50);
  expect(liveGuard(opening.encounter)).toBeNull();
  expect(opening.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(false);
  expect(read(opening)[0]).toMatchObject({ turn: 5, raw: 18, damage: 18 });
});

it('P4b snapshots guard for a simultaneous KO, pierces it with 2Way and shows it on the public example', () => {
  const game = replay(hard);
  const preview = createFloorScoutPreview(game.scout, hard, config);
  const example = compareDecks(
    game.scout,
    hard,
    config,
    preview,
    { kind: 'leader', slot: 2 },
    'four',
    'fire',
  );
  const guard = { ownerId: 'bulwark', defenseBonus: 300 };
  expect(example?.before.plan.packets[1]).toMatchObject({
    guardedBy: guard,
    defensePierceRate: 0.5,
  });
  for (const [path, damage] of [
    [[0, 1, 2, 3, 4], 770],
    [wide, 2102],
  ] as const) {
    const battle = replay(hard);
    battle.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    battle.turn(path[0], ...path.slice(1));
    const packets = battle.events
      .filter((e) => e.type === 'ATTACK_PACKET_RESOLVED')
      .map((e) => e.packet);
    expect(packets[1]).toMatchObject({
      attackIndex: 0,
      targetId: 'pendulum',
      guardedBy: guard,
      finalDamage: damage,
    });
    expect(packets.slice(2).some((p) => p.guardedBy)).toBe(false);
    if (path === wide) expect(packets[0]?.hpDelta).toBe(-2300);
  }
});

it('P4b refuses infinite and self-targeting protection', () => {
  const def = hard.floors[0]?.encounter;
  if (!def || !def.enemies[1]) throw new Error('Missing twin trial');
  const [owner, ally] = def.enemies;
  for (const [targetId, remainingTurns] of [
    [owner.id, 1],
    [ally.id, Infinity],
  ] as const) {
    expect(() =>
      createEncounter({
        ...def,
        enemies: [{ ...owner, allyGuard: { targetId, remainingTurns, defenseBonus: 1 } }, ally],
      }),
    ).toThrow(/guard/);
  }
});
