import { expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import { PAIR_OPENER, withTrialOpener } from '../src/config/trial-openers';
import { createEncounter, focusEnemy } from '../src/domain/encounter';
import {
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunEvent } from '../src/domain/run/run-types';
import type { ControlIntent, DomainEvent } from '../src/domain/types';

const easy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, 'easy', config.enemyPresets);

function replay(run: RunConfig) {
  const scout = createInitialRunState(run, config, 4242);
  let state = reduceRun(scout, { type: 'START_FLOOR_BATTLE' }, run, config).state;
  const events: (DomainEvent | RunEvent)[] = [];
  function send(intent: ControlIntent) {
    const result = reduceRun(state, { type: 'BATTLE_INTENT', intent }, run, config);
    state = result.state;
    events.push(...result.battleEvents, ...result.runEvents);
  }
  function turn(first: number, ...path: number[]) {
    const at = (i: number) => ({ row: Math.floor(i / 6), col: i % 6 });
    send({ type: 'GRAB_OR_RELEASE', at: at(first) });
    for (const i of path) {
      send({ type: 'MOVE_CURSOR', at: at(i), diagonalLock: false, phaseHover: false });
      send({ type: 'TICK', dtMs: 120 });
    }
    send({ type: 'GRAB_OR_RELEASE', at: at(path.at(-1) ?? first) });
    for (
      let i = 0;
      i < 60 && state.phase === 'BATTLE' && state.battle?.phase.kind !== 'IDLE';
      i++
    ) {
      send({ type: 'TICK', dtMs: 250 });
    }
    if (!state.battle) throw new Error('Missing 1F battle');
    return state.battle;
  }
  return {
    scout,
    send,
    turn,
    events,
    get state() {
      return state;
    },
  };
}

it('replays the 389f611 single-enemy opener, miss, counterattack and draft', () => {
  const game = replay(easy);
  const turns = [game.turn(7, 8), game.turn(14, 20), game.turn(19, 13, 14, 8, 2, 1, 7, 8, 14, 15)];
  expect(
    turns.map((b) => [
      b.lastComboCount,
      b.lastDamageDealt,
      focusEnemy(b).hp,
      focusEnemy(b).turnCounter,
      b.player.hp,
      b.rngState,
    ]),
  ).toEqual([
    [2, 2430, 2570, 1, 120, -430131691],
    [0, 0, 2570, 2, 102, -430131691],
    [3, 2570, 0, 2, 120, 705657255],
  ]);
  expect(game.state.phase).toBe('DRAFT_REWARD');
  expect(game.state.pendingDraftUnitIds).toEqual([
    'proto-gravity-surveyor',
    'proto-tide-aegis',
    'proto-void-lancer',
  ]);
});

const pair = withTrialOpener(easy, 'pair');

it('focuses a real pair, redirects whole packets, then offers one draft only on the last KO', () => {
  const game = replay(pair);
  const preview = createFloorScoutPreview(game.scout, pair, config);
  expect(game.state.battle?.encounter).toEqual(preview.encounter);
  expect(preview.encounter.targetId).toBe('ember');
  const initial = game.state.battle;
  game.send({ type: 'SELECT_TARGET', enemyId: 'grove' });
  expect(game.state.battle).toEqual({
    ...initial,
    encounter: { ...preview.encounter, targetId: 'grove' },
  });

  const first = game.turn(7, 8);
  expect(
    game.events.filter((e) => e.type === 'ATTACK_PACKET_RESOLVED').map((e) => e.packet.targetId),
  ).toEqual(['grove', 'grove', 'grove', 'ember']);
  expect(game.events.filter((e) => e.type === 'ENEMY_DAMAGED')).toMatchObject([
    { enemyId: 'grove', amount: 2000, remainingHp: 0 },
    { enemyId: 'ember', amount: 56, remainingHp: 2944 },
  ]);
  expect(first.encounter.targetId).toBe('ember');
  expect(first.rngState).toBe(-430131691);
  expect(game.state.phase).toBe('BATTLE');
  expect(game.state.pendingDraftUnitIds).toEqual([]);
  game.send({ type: 'SELECT_TARGET', enemyId: 'grove' });
  expect(game.state.battle?.encounter).toBe(first.encounter);
  game.turn(26, 20);
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const last = game.turn(18, 19, 20, 21, 22, 23, 17);
  expect(last.encounter.targetId).toBeNull();
  expect(last.encounter.enemies.map((e) => e.hp)).toEqual([0, 0]);
  const reward = game.state;
  expect(reward.phase).toBe('DRAFT_REWARD');
  expect(reward.totalTurnsPlayed).toBe(3);
  game.send({ type: 'TICK', dtMs: 250 });
  expect(game.state).toBe(reward);
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toMatchObject([
    { enemyId: 'ember', damage: 6, playerHp: 114 },
    { enemyId: 'ember', damage: 6, playerHp: 108 },
  ]);
  expect(
    game.events
      .map((e) => e.type)
      .filter((t) => ['BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED'].includes(t)),
  ).toEqual(['BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED']);
});

it('clears once without retaliation when both enemies fall during one stroke', () => {
  const game = replay(pair);
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const won = game.turn(0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6, 12);
  expect(won.lastDamageDealt).toBe(5000);
  expect(game.events.filter((e) => e.type === 'ENEMY_DAMAGED')).toMatchObject([
    { enemyId: 'ember', remainingHp: 0 },
    { enemyId: 'grove', remainingHp: 0 },
  ]);
  expect(
    game.events
      .map((e) => e.type)
      .filter((t) =>
        ['ENEMY_ATTACKED', 'BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED'].includes(t),
      ),
  ).toEqual(['BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED']);
});

it('locks selection while holding and settles simultaneous attacks in formation order once per turn', () => {
  const game = replay(pair);
  game.send({ type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } });
  game.send({ type: 'SELECT_TARGET', enemyId: 'grove' });
  expect(game.state.battle?.encounter.targetId).toBe('ember');
  game.send({ type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } });
  game.send({ type: 'SELECT_TARGET', enemyId: 'grove' });
  expect(game.turn(0, 1).encounter.enemies.map((e) => e.turnCounter)).toEqual([1, 1]);
  const second = game.turn(1, 0);
  expect(second.encounter.enemies.map((e) => e.turnCounter)).toEqual([1, 2]);
  expect(second.turnNumber).toBe(3);
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toMatchObject([
    { enemyId: 'ember', playerHp: 114 },
    { enemyId: 'ember', playerHp: 108 },
    { enemyId: 'grove', playerHp: 96 },
  ]);
});

it('fans out per strike, re-aims only after a KO and settles a trio once on the shared board', () => {
  const game = replay(withTrialOpener(easy, 'trio'));
  const strikes = () =>
    game.events.filter((e) => e.type === 'ATTACK_PACKET_RESOLVED').map((e) => e.packet);
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const first = game.turn(0, 1, 2, 3, 4, 5);
  expect(first.encounter.targetId).toBe('ember');
  expect(first.encounter.enemies.map((e) => e.hp)).toEqual([1049, 980, 1249]);
  expect(strikes().slice(0, 4)).toMatchObject([
    { attackIndex: 0, targetMode: 'all', targetId: 'ember', rawDamage: 560, finalDamage: 540 },
    { attackIndex: 0, targetMode: 'all', targetId: 'grove', rawDamage: 279, finalDamage: 528 },
    { attackIndex: 0, targetMode: 'all', targetId: 'tide', rawDamage: 279, finalDamage: 130 },
    { attackIndex: 1, targetMode: 'single', targetId: 'ember', attr: 'wood', finalDamage: 252 },
  ]);
  const split = strikes().length;
  game.send({ type: 'SELECT_TARGET', enemyId: 'grove' });
  const second = game.turn(25, 26, 27, 28, 29);
  expect(strikes().slice(split)).toMatchObject([
    { attackIndex: 0, targetId: 'grove', targetMode: 'two_way', finalDamage: 1849, overkill: 869 },
    { attackIndex: 0, targetId: 'ember', finalDamage: 455 },
    { attackIndex: 1, targetId: 'ember', isSub: true, finalDamage: 194 },
    { attackIndex: 1, targetId: 'tide', isSub: true, finalDamage: 46 },
  ]);
  expect(second.encounter.targetId).toBe('ember');
  expect(second.encounter.enemies.map((e) => e.hp)).toEqual([400, 0, 1203]);
  expect(
    [first, second].map((b) => [b.player.hp, b.skills[0]?.remainingCooldown, b.rngState]),
  ).toEqual([
    [116, 2, -1061967361],
    [116, 1, 1337492925],
  ]);
  expect(game.events.filter((e) => e.type === 'PLAYER_HEALED')).toMatchObject([
    { amount: 24, hp: 120 },
  ]);
  expect(game.state.pendingDraftUnitIds).toEqual([]);
  const last = game.turn(14, 8);
  expect(last.encounter.targetId).toBeNull();
  expect(game.state.phase).toBe('DRAFT_REWARD');
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED').map((e) => e.enemyId)).toEqual([
    'ember',
    'ember',
  ]);
  expect(
    game.events
      .map((e) => e.type)
      .filter((t) => ['BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED'].includes(t)),
  ).toEqual(['BATTLE_WON', 'FLOOR_CLEARED', 'DRAFT_OFFERED']);
});

it('rejects duplicate IDs and unsupported board scripts before either enemy spawns', () => {
  const first = PAIR_OPENER.enemies[0];
  const other = {
    ...first,
    id: 'other',
    preset: {
      ...first.preset,
      hazardScript: [{ kind: 'lock' as const, coords: [{ row: 0, col: 0 }], lockHp: 2 }],
    },
  };
  expect(() => createEncounter({ ...PAIR_OPENER, enemies: [first, first] })).toThrow(/distinct/);
  expect(() => createEncounter({ ...PAIR_OPENER, enemies: [first, other] })).toThrow(/ordinary/);
});
