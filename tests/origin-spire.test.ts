import { expect, it, vi } from 'vitest';
import { browserCheckpoint } from '../src/adapters/browserCheckpoint';
import { twinForecast } from '../src/adapters/svelte/twin-intent';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughWave } from '../src/config/run-routes';
import { nextAttack } from '../src/domain/encounter';
import { buildFloorBattleConfig } from '../src/domain/run/run-reducer';
import { beginRun, game, playFloor } from '../src/sim/campaign/campaign';
import wave81 from './fixtures/81f-v0.30.0.json?raw';
import { replay } from './replay-opener';
import { crossWave } from './replay-summit';

it('P9e preserves the three released configurations except for the exit and ends immediately at 100F', () => {
  const checks = { easy: 843048575, normal: 3879372977, hard: 190526948 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { run, state } = beginRun(difficulty, 4242);
    const old = campaignThroughWave(difficulty);
    expect(
      JSON.parse(encodeCheckpoint(state, { ...settings, difficulty }, old, 'layout')).config,
    ).toBe(checks[difficulty]);
    expect(
      run.floors.slice(0, 90).map((f) => (f.floorNumber === 90 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(old.floors);
    expect(run.floors).toHaveLength(100);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([100]);
    const end = run.floors.slice(90);
    expect(end.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([95, 100]);
    expect(end[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(end[9]?.reward).toEqual({ kind: 'none' });
    for (const floor of end) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 10, backdrop: 'origin' });
      if (difficulty !== 'easy') continue;
      for (const { preset } of floor.encounter?.enemies ?? []) {
        expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
        expect(preset.phaseTransition?.gimmicksReplace ?? []).toEqual([]);
        if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
      }
    }
  }
});

// Shared real scouts. Use the heart branch only on 90F. ENTRY chooses every
// reward up to the summit, including the last investment on 95F.
const saved = decodeCheckpoint(wave81);
if (saved.kind !== 'ready') throw new Error('Missing published 81F scout');
const run = saved.run;
const scouts = [saved.state];
for (let floor = 81; floor < 100; floor++) {
  const s = scouts.at(-1);
  if (s?.phase !== 'SCOUT' || s.floorIndex !== floor - 1) throw new Error('Missing scout ' + floor);
  scouts.push(floor === 90 ? crossWave(s, run).next : playFloor(s, run, 'ENTRY').next);
}
function scout(floor: number) {
  const s = scouts[floor - 81];
  if (s?.floorIndex !== floor - 1) throw new Error('Missing scout ' + floor);
  return s;
}
function summit() {
  const f = replay(run, scout(100), game);
  f.send({ type: 'SELECT_TARGET', enemyId: 'first-light-b' });
  return f;
}
type Fight = ReturnType<typeof replay>;
function plan(f: Fight) {
  const { phase } = f.battle;
  if (phase.kind !== 'RESOLVING') throw new Error('Expected resolution');
  return phase.plan;
}

it('P9e retains the 90F ENTRY defeat and presents only one 93F gate at a time on the recovery branch', () => {
  expect(playFloor(scout(90), run, 'ENTRY').next).toMatchObject({
    phase: 'RUN_DEFEAT',
    totalTurnsPlayed: 283,
  });
  const f = replay(run, scout(93), game);
  expect(f.battle.encounter.enemies[0]?.gimmicks).toEqual([
    { kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 },
  ]);
  f.turnAt(1000, 7, 1);
  f.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const shifted = f.turnAt(1000, 4, 10, 16, 22);
  expect(shifted.encounter.enemies[0]).toMatchObject({
    hp: 3527,
    attr: 'wood',
    gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'wood', remainingTurns: 1 }],
  });
  expect(f.turnAt(1000, 3, 9, 15, 21).lastDamageDealt).toBe(3527);
});

function openWindow(f = summit()) {
  f.turnAt(1000, 18, 12, 6, 7, 13);
  f.turnAt(1000, 27, 26, 20);
  return f;
}
it('P9e one extra step breaks the live ward, then a heart turn buys the three-turn opening without a skill', () => {
  const short = summit();
  short.releaseAt(1000, 18, 12, 6, 7);
  expect(plan(short)).toMatchObject({ baseCombos: 1, absorbedAny: true, totalNetDamage: 0 });
  expect(short.settle().encounter.enemies[1]?.allyGuard?.defenseBonus).toBe(420);
  for (const endpoint of [25, 20]) {
    const f = summit();
    const config = buildFloorBattleConfig(f.scout, run, game);
    const start = f.battle;
    expect(
      twinForecast(start.encounter, config, start).map((t) => [t.turn, t.raw, t.hpAfter]),
    ).toEqual([
      [1, 20, 100],
      [2, 104, 0],
    ]);
    f.releaseAt(1000, 18, 12, 6, 7, 13);
    const hit = plan(f);
    expect(hit.clusters.map((c) => c.color)).toEqual(['water', 'dark']);
    expect(hit.skyfallWaveReveals?.[0]?.lastClusterIndex).toBe(1);
    expect(hit.totalNetDamage).toBe(1035);
    const charged = f.settle();
    expect(charged.encounter.enemies[1]).toMatchObject({ hp: 2265, allyGuard: null, attr: 'fire' });
    f.releaseAt(1000, 27, 26, endpoint);
    expect(plan(f).totalHeal).toBe(endpoint === 25 ? 0 : 18);
    const after = f.settle();
    if (endpoint === 25) {
      expect(f.state.phase).toBe('RUN_DEFEAT');
    } else {
      expect(after.player.hp).toBe(14);
      expect(after.encounter.enemies.map((e) => [e.attackCycle?.stage, e.turnCounter])).toEqual([
        ['opening', 3],
        ['opening', 3],
      ]);
      expect(twinForecast(after.encounter, config, after)[0]?.turn).toBe(6);
    }
  }
});

it('P9e alternatively changes only the target of ENTRY’s second attack to cancel one heavy', () => {
  for (const right of [false, true]) {
    const f = replay(run, scout(100), game);
    f.turnAt(1000, 0, 6);
    if (right) f.send({ type: 'SELECT_TARGET', enemyId: 'first-light-b' });
    f.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    const result = f.turnAt(1000, 4, 3, 2, 1);
    expect(result.encounter.enemies[1]?.hp).toBe(right ? 0 : 3300);
    expect(result.player.hp).toBe(right ? 24 : 0);
  }
});

it('P10b gives one clear warning on Normal 98F and keeps both a kill and a shielded counter', () => {
  // The identical scout is reachable on both routes. The first 97 floors did not change.
  const current = beginRun('normal', 4242).run;
  function second(route: typeof run) {
    const f = replay(route, scout(98), game);
    const hit = f.turnAt(1000, 21, 15);
    expect(hit.player.hp).toBe(109);
    const actor = hit.encounter.enemies[0];
    if (!actor) throw new Error('Missing vault');
    expect(nextAttack(actor)).toMatchObject({ turns: route === run ? 2 : 1, rawDamage: 53 });
    return f;
  }
  const prior = second(run);
  const now = second(current);
  expect(now.battle.board).toEqual(prior.battle.board);
  expect(prior.turnAt(1000, 13, 14, 15, 16).player.hp).toBe(109);
  expect(now.turnAt(1000, 13, 14, 15, 16).player.hp).toBe(56);

  const shield = second(current);
  shield.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
  const heavy = shield.turnAt(1000, 13, 14, 15, 16);
  expect(heavy.player.hp).toBe(91);
  expect(heavy.encounter.enemies[0]).toMatchObject({
    attackCycle: { stage: 'opening' },
    turnCounter: 2,
  });
  // Same counter, service and 99F inputs. The saved HP decides which summit opener is safe.
  function counterToSummit(f: Fight) {
    f.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    expect(f.turnAt(1000, 6, 7, 8, 9, 10, 11).phase.kind).toBe('VICTORY');
    f.dispatch({ type: 'PICK_RUN_BONUS', bonusId: 'service' });
    const rest = replay(current, f.state, game);
    rest.turnAt(1000, 0, 6);
    rest.turnAt(1000, 4, 10, 16);
    if (rest.state.phase === 'BONUS_REWARD')
      rest.dispatch({ type: 'PICK_RUN_BONUS', bonusId: 'recover' });
    const boss = replay(current, rest.state, game);
    boss.send({ type: 'SELECT_TARGET', enemyId: 'first-light-b' });
    expect(boss.battle.skills[0]?.remainingCooldown).toBe(0);
    return boss;
  }
  const high = counterToSummit(shield);
  const low = counterToSummit(now);
  expect(high.battle.board).toEqual(low.battle.board);
  expect([high.battle.player.hp, low.battle.player.hp]).toEqual([120, 86]);
  expect(openWindow(high).state.playerHp).toBe(14);
  const sameInputs = replay(current, low.scout, game);
  sameInputs.send({ type: 'SELECT_TARGET', enemyId: 'first-light-b' });
  expect(openWindow(sameInputs).state.phase).toBe('RUN_DEFEAT');
  // The low-HP route can preempt one heavy and pair the remaining brush with hearts.
  low.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  expect(low.turnAt(1000, 4, 3, 2, 1).player.hp).toBe(73);
  expect(low.turnAt(1000, 0, 1, 2, 8, 14, 15).player.hp).toBe(21);
  low.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  low.turnAt(1000, 3, 9, 8, 7, 6);
  expect(low.state.phase).toBe('RUN_VICTORY');

  const early = second(current);
  early.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const kill = early.turnAt(1000, 13, 14, 15, 16);
  expect(kill.phase.kind).toBe('VICTORY');
  expect(kill.player.hp).toBe(109);
  expect(early.state.pendingBonusOptions.map((o) => o.id)).toEqual(['recover', 'service']);
});

it('P9e service at 98F brings Q forward on the same final board if 99F is cleared without spending it', () => {
  const recovered = summit();
  const serviced = playFloor(scout(98), run, 'ENTRY', { bonus: 'SERVICE_ACTIVE' });
  expect(serviced.next.playerHp).toBe(109);
  const rest = replay(run, serviced.next, game);
  rest.turnAt(1000, 0, 6);
  rest.turnAt(1000, 4, 10, 16);
  const ready = replay(run, rest.state, game);
  ready.send({ type: 'SELECT_TARGET', enemyId: 'first-light-b' });
  expect(ready.battle.board).toEqual(recovered.battle.board);
  expect(ready.battle.player.hp).toBe(120);
  expect(recovered.battle.player.hp).toBe(120);
  expect(ready.battle.skills[0]?.remainingCooldown).toBe(0);
  expect(recovered.battle.skills[0]?.remainingCooldown).toBe(1);
  ready.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const charged = ready.turnAt(1000, 4, 3, 2, 1);
  const waiting = recovered.turnAt(1000, 4, 3, 2, 1);
  expect(charged.encounter.enemies[1]?.hp).toBe(0);
  expect(waiting.encounter.enemies[1]?.hp).toBe(3300);
  expect([charged.player.hp, waiting.player.hp]).toEqual([107, 100]);
});

function brush(f: Fight, hover: boolean) {
  f.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  f.send({ type: 'GRAB_OR_RELEASE', at: { row: 1, col: 5 } });
  for (const col of [4, 3, 2, 1, 0]) {
    const at = { row: 1, col };
    f.send({ type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: hover && col >= 3 });
    f.send({ type: 'TICK', dtMs: 500 });
    if (hover && col === 3)
      f.send({ type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: false });
  }
  f.send({ type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } });
  return plan(f);
}
it('P9e separates painted matches from skyfall and wins once with no further reward, heal or save', () => {
  const ordinary = brush(openWindow(), false);
  expect(ordinary.clusters.map((c) => [c.color, c.cells.length])).toEqual([['fire', 7]]);
  expect(ordinary.totalNetDamage).toBe(4604);
  const f = openWindow();
  const split = brush(f, true);
  expect(split.clusters.map((c) => [c.color, c.cells.length])).toEqual([
    ['fire', 3],
    ['fire', 3],
    ['water', 3],
  ]);
  expect(split.skyfallWaveReveals?.[0]?.lastClusterIndex).toBe(1);
  expect(split.totalNetDamage).toBe(7826);
  expect(f.settle().encounter.enemies[0]).toMatchObject({ hp: 4739, attr: 'dark', gimmicks: [] });
  f.turnAt(1000, 0, 6, 12, 18);
  const before = f.state;
  f.turnAt(1000, 14, 20);
  expect(f.state).toMatchObject({
    phase: 'RUN_VICTORY',
    floorIndex: 99,
    lastBattleTurns: 5,
    lastFloorHealAmount: 0,
    totalTurnsPlayed: 318,
    playerHp: 14,
    evolvedUnits: scout(100).evolvedUnits,
    pendingBonusOptions: [],
  });
  expect(f.events.filter((e) => e.type === 'RUN_WON')).toHaveLength(1);
  expect(f.events.some((e) => e.type === 'EVOLVE_OFFERED')).toBe(false);
  let raw: string | null = encodeCheckpoint(scout(91), saved.rules, run, 'summit', saved.edition);
  const storage = {
    getItem: () => raw,
    setItem: vi.fn(),
    removeItem: vi.fn(() => {
      raw = null;
    }),
  };
  const app = browserCheckpoint(false, () => storage);
  app.read();
  expect(app.resume()?.state).toEqual(scout(91));
  app.transition(before, f.state, run, saved.rules);
  app.transition(before, f.state, run, saved.rules);
  expect(raw).toBeNull();
  expect(storage.removeItem).toHaveBeenCalledTimes(1);
  expect(storage.setItem).not.toHaveBeenCalled();
});
