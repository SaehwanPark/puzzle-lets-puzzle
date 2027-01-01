import { expect, it } from 'vitest';
import { guardRows, twinForecast } from '../src/adapters/svelte/twin-intent';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughAlignment, campaignThroughWave } from '../src/config/run-routes';
import { hasTapeAt } from '../src/domain/hazards';
import { buildFloorBattleConfig } from '../src/domain/run/run-reducer';
import { beginRun, game, playFloor } from '../src/sim/campaign/campaign';
import { chooseDrag } from '../src/sim/campaign/moves';
import hall71 from './fixtures/71f-v0.29.0.json?raw';
import { replay } from './replay-opener';

it('P9d only moves the released exit, invests on 85F and keeps Easy free of mandatory counters', () => {
  const released = { easy: 671433050, normal: 147618090, hard: 3633506659 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { state } = beginRun(difficulty, 4242);
    const run = campaignThroughWave(difficulty);
    const old = campaignThroughAlignment(difficulty);
    expect(
      JSON.parse(encodeCheckpoint(state, { ...settings, difficulty }, old, 'layout')).config,
    ).toBe(released[difficulty]);
    expect(
      run.floors.slice(0, 80).map((f, i) => (i === 79 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(old.floors);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([90]);
    const gate = run.floors.slice(80);
    expect(gate.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([85]);
    expect(gate[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(gate[9]?.encounter?.enemies).toHaveLength(2);
    for (const floor of gate) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 9, backdrop: 'wave' });
      if (difficulty !== 'easy') continue;
      for (const { preset } of floor.encounter?.enemies ?? []) {
        expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
        expect(preset.phaseTransition?.gimmicksReplace ?? []).toEqual([]);
        if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
      }
    }
  }
});

// Share real Normal ENTRY scouts. No synthetic HP, loadouts, drops or cooldowns.
const saved = decodeCheckpoint(hall71);
if (saved.kind !== 'ready') throw new Error('Missing 71F release');
const { run } = beginRun('normal', saved.state.runSeed);
const scouts = [saved.state];
for (let i = 71; i < 90; i++) {
  const last = scouts.at(-1);
  if (last?.phase !== 'SCOUT') throw new Error('Missing scout ' + i);
  scouts.push(playFloor(last, run, 'ENTRY').next);
}
function enter(floor: number) {
  const scout = scouts[floor - 71];
  if (scout?.floorIndex !== floor - 1) throw new Error('Missing floor ' + floor);
  return replay(run, scout, game);
}

it('P9d stopping one step earlier on 84F earns the switch, never two absorption gates at once', () => {
  const overshoot = enter(84);
  const a = overshoot.turnAt(1000, 2, 8, 7);
  expect(a.lastDamageDealt).toBe(0);
  expect(a.encounter.enemies[0]?.gimmicks).toEqual([
    { kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 1 },
  ]);
  const b = enter(84).turnAt(1000, 2, 8);
  expect(b.lastDamageDealt).toBe(6583);
  expect(b.encounter.enemies[0]).toMatchObject({
    attr: 'fire',
    hp: 1197,
    phaseTransitionTriggered: true,
    gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
  });
});

it('P9d 87F releases the outgoing link on a surviving owner, before the next targeted attack', () => {
  const f = enter(87);
  f.release(28, 22, 16);
  expect(guardRows(f.battle.encounter, f.battle.phase)).toMatchObject([{ releasing: true }]);
  const next = f.settle();
  expect(next.encounter.enemies[0]).toMatchObject({
    hp: 2104,
    attr: 'dark',
    allyGuard: null,
    gimmicks: [],
  });
  f.send({ type: 'SELECT_TARGET', enemyId: 'screen-b' });
  const out = f.turnAt(1000, 2, 1, 7);
  expect(out.encounter.enemies.map((e) => e.hp)).toEqual([2104, 2308]);
  expect(out.player.hp).toBe(86);
});

it('P9d the public 88F path avoids tape, while a real hover can cross it without moving its drop', () => {
  const f = enter(88);
  const config = buildFloorBattleConfig(f.scout, run, game);
  const visible = {
    ...f.battle,
    get rngState(): never {
      throw new Error('Future roll');
    },
  };
  const { intents } = chooseDrag(visible, config, 'ENTRY');
  for (const input of intents) {
    if (input.type === 'GRAB_OR_RELEASE' || input.type === 'MOVE_CURSOR') {
      expect(hasTapeAt(visible.hazards, input.at)).toBe(false);
    }
    f.send(input);
  }
  expect(f.settle().hazards.tapeByCell).toEqual({});
  expect(f.events.some((e) => e.type === 'ACTION_BLOCKED')).toBe(false);
  const blocked = enter(88);
  blocked.release(6, 7, 8);
  expect(blocked.events).toContainEqual({
    type: 'ACTION_BLOCKED',
    reason: 'tape',
    at: { row: 1, col: 1 },
  });
  expect(blocked.battle.turnNumber).toBe(1);
  const crossing = enter(88);
  const taped = crossing.battle.board.cells[1]?.[1];
  crossing.send({ type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } });
  for (const col of [1, 2]) {
    crossing.send({
      type: 'MOVE_CURSOR',
      at: { row: 1, col },
      diagonalLock: false,
      phaseHover: true,
    });
    crossing.send({ type: 'TICK', dtMs: 500 });
  }
  const end = { row: 1, col: 2 };
  crossing.send({ type: 'MOVE_CURSOR', at: end, diagonalLock: false, phaseHover: false });
  expect(crossing.battle.board.cells[1]?.[1]).toEqual(taped);
  crossing.send({ type: 'GRAB_OR_RELEASE', at: end });
  expect(crossing.settle().lastDamageDealt).toBe(1556);
  expect(crossing.events.some((e) => e.type === 'ACTION_BLOCKED')).toBe(false);
  const shock = enter(88);
  shock.turn(22, 23);
  expect(shock.events.find((e) => e.type === 'WIRE_ZAPPED')).toMatchObject({ penaltyMs: 1500 });
});

it('P9d 90F a single heart swap survives the advertised joint strike and opens three turns without a skill', () => {
  for (const dest of [7, 12]) {
    const f = enter(90);
    const cfg = buildFloorBattleConfig(f.scout, run, game);
    const start = f.battle;
    expect(
      twinForecast(start.encounter, cfg, start).map((t) => [t.turn, t.raw, t.hpAfter]),
    ).toEqual([
      [1, 16, 80],
      [2, 80, 0],
    ]);
    const charge = f.turnAt(1000, 8, 9);
    expect(charge.encounter.enemies[0]).toMatchObject({
      hp: 2751,
      gimmicks: [],
      allyGuard: null,
      attr: 'dark',
    });
    expect(charge.encounter.enemies.map((e) => e.attackCycle?.stage)).toEqual(['charge', 'charge']);
    const after = f.turnAt(1000, 13, dest);
    if (dest === 7) {
      expect(f.state.phase).toBe('RUN_DEFEAT');
      continue;
    }
    expect(after.player.hp).toBe(18);
    expect(after.encounter.enemies.map((e) => [e.attackCycle?.stage, e.turnCounter])).toEqual([
      ['opening', 3],
      ['opening', 3],
    ]);
    expect(twinForecast(after.encounter, cfg, after)[0]?.turn).toBe(6);
  }
});
