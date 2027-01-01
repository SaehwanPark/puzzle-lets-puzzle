import { expect, it } from 'vitest';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughAlignment, campaignThroughOrbit } from '../src/config/run-routes';
import { reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import orbit61 from './fixtures/61f-v0.28.0.json?raw';
import { replay } from './replay-opener';

it('P9c preserves all three released routes except the 70F exit, with one 75F growth choice', () => {
  const published = { easy: 996071715, normal: 3023660416, hard: 1283393881 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { state } = beginRun(difficulty, 4242);
    const run = campaignThroughAlignment(difficulty);
    const prior = campaignThroughOrbit(difficulty);
    expect(
      JSON.parse(encodeCheckpoint(state, { ...settings, difficulty }, prior, 'layout')).config,
    ).toBe(published[difficulty]);
    expect(
      run.floors.slice(0, 70).map((f, i) => (i === 69 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(prior.floors);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([80]);
    const chapter = run.floors.slice(70);
    expect(chapter.map((f) => f.encounter?.enemies.length)).toEqual([1, 2, 1, 1, 1, 1, 2, 1, 1, 1]);
    expect(chapter.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([75]);
    expect(chapter[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(chapter[9]?.reward.kind).toBe('evolve_choice');
    for (const floor of chapter) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 8, backdrop: 'alignment' });
      if (difficulty !== 'easy') continue;
      for (const { preset } of floor.encounter?.enemies ?? []) {
        expect(preset).toMatchObject({ initialHazards: [], initialTelegraphs: [], gimmicks: [] });
        if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
        expect(preset.phaseTransition?.gimmicksReplace ?? []).toEqual([]);
        expect(preset.phaseTransition?.voidAfterTurn).toBeUndefined();
      }
    }
  }
});

// These are local forks of normal ENTRY 4242. The uninterrupted progression,
// actual picks, boundary recovery and storage are covered in campaign-checkpoint.
const saved = decodeCheckpoint(orbit61);
if (saved.kind !== 'ready') throw new Error('Missing orbit save');
const base = saved.state;
const { run } = beginRun('normal', base.runSeed);
const brush = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } as const;
const recovery = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 } as const;
function enter(floor: number, playerHp = 120, q = 1, r = 0) {
  return replay(
    run,
    {
      ...base,
      floorIndex: floor - 1,
      playerHp,
      unitCooldowns: { ...base.unitCooldowns, 'proto-fire-painter': q, 'proto-radiant-guard': r },
      runModifiers: { ...base.runModifiers, atkBonusRate: floor < 76 ? 1.4 : 1.5 },
      evolvedUnits: { ...base.evolvedUnits, 'proto-ward-keeper': 'A' },
    },
    game,
  );
}

it('P9c rewards aiming light at dark on 72F and reverses that decision under the 77F escort', () => {
  const left = enter(72, 98, 2, 1);
  const right = enter(72, 98, 2, 1);
  right.send({ type: 'SELECT_TARGET', enemyId: 'contrast-b' });
  const a = left.turnAt(1000, 11, 17, 16);
  const b = right.turnAt(1000, 11, 17, 16);
  expect(a.board).toEqual(b.board);
  expect(a.encounter.enemies.map((e) => e.hp)).toEqual([2358, 1420]);
  expect(b.encounter.enemies.map((e) => e.hp)).toEqual([3165, 0]);
  expect([a.player.hp, b.player.hp]).toEqual([110, 116]);
  const absorb = enter(77, 118, 0, 3);
  const aim = enter(77, 118, 0, 3);
  const bypass = enter(77, 118, 0, 3);
  aim.send({ type: 'SELECT_TARGET', enemyId: 'escort-b' });
  bypass.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 2 });
  const results = [absorb, aim, bypass].map((f) => f.turnAt(1000, 1, 7));
  expect(results.map((t) => t.encounter.enemies.map((e) => e.hp))).toEqual([
    [4790, 2130],
    [4790, 1103],
    [3216, 2130],
  ]);
  for (const t of results) expect(t.board).toEqual(results[0]?.board);
});

it('P9c switches the absorbed colour on 73F and replaces void with a combo check on 74F', () => {
  const a = enter(73);
  expect(a.battle.encounter.enemies[0]?.gimmicks).toEqual([
    { kind: 'ATTRIBUTE_ABSORB', attr: 'dark', remainingTurns: 1 },
  ]);
  a.turnAt(1000, 21, 27);
  a.send(brush);
  expect(a.turnAt(1000, 13, 19).encounter.enemies[0]).toMatchObject({
    attr: 'dark',
    hp: 2214,
    gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 1 }],
  });
  const b = enter(74);
  expect(b.battle.encounter.enemies[0]?.gimmicks).toEqual([
    { kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 },
  ]);
  expect(b.turnAt(1000, 0, 6, 12, 13, 19, 18, 24).encounter.enemies[0]).toMatchObject({
    hp: 5582,
    attr: 'dark',
    gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 }],
  });
});

it('P9c trades 30 HP on 76F for recovery before the third move of 77F', () => {
  const rest = enter(76, 70, 0, 3);
  rest.turnAt(1000, 14, 15, 16);
  expect(rest.state.playerHp).toBe(88);
  for (const bonusId of ['recover', 'service']) {
    const service = bonusId === 'service';
    const scout = reduceRun(rest.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
    expect(scout.playerHp).toBe(service ? 88 : 118);
    const b = replay(run, scout, game);
    b.send(brush);
    b.turnAt(1000, 0, 6);
    expect(b.turnAt(1000, 27, 21, 15).skills[3]?.remainingCooldown).toBe(service ? 0 : 1);
    b.send(recovery);
    const end = b.turnAt(1000, 3, 9, 15, 21);
    expect(end.player.hp).toBe(service ? 69 : 79);
    expect(end.encounter.enemies.map((e) => e.hp)).toEqual([0, service ? 51 : 1703]);
  }
});

function opening() {
  const b = enter(80);
  const charge = b.turnAt(1000, 14, 13, 12);
  expect(charge.encounter.enemies[0]).toMatchObject({
    attr: 'light',
    turnCounter: 1,
    attackCycle: { stage: 'charge', heavyDamage: 74 },
  });
  const window = b.turnAt(1000, 6, 7, 8);
  expect(window.player.hp).toBe(31);
  expect(window.encounter.enemies[0]).toMatchObject({
    attr: 'dark',
    hp: 8793,
    turnCounter: 3,
    attackCycle: { stage: 'opening' },
    gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 1 }],
    pendingVoid: { kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 },
  });
  return b;
}

it('P9c separates the first opening move from void on 80F and rewards holding the brush', () => {
  const single = opening();
  expect(single.turnAt(1000, 10, 9).encounter.enemies[0]?.hp).toBe(9081);
  const ready = () => {
    const b = opening();
    b.send(recovery);
    const t = b.turnAt(1000, 10, 9);
    expect(t.player.hp).toBe(85);
    expect(t.encounter.enemies[0]).toMatchObject({
      hp: 8254,
      turnCounter: 2,
      gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 }],
    });
    expect(t.encounter.enemies[0]?.pendingVoid).toBeUndefined();
    return b;
  };
  const hold = ready();
  const paint = ready();
  expect(hold.battle.board).toEqual(paint.battle.board);
  for (const b of [hold, paint]) {
    const start = b.events.length;
    if (b === paint) b.send(brush);
    const end = b.turnAt(1000, 2, 8, 14);
    expect(end.lastDamageDealt).toBe(b === paint ? 641 : 2393);
    const events = b.events.slice(start);
    const matches = events.filter((e) => e.type === 'COMBO_RESOLVED');
    expect(matches).toHaveLength(1);
    expect(matches[0]?.cluster.cells).toHaveLength(b === paint ? 5 : 3);
    expect(
      events
        .filter((e) => e.type === 'ATTACK_PACKET_RESOLVED')
        .map((e) => [e.packet.rawDamage, e.packet.finalDamage]),
    ).toEqual(
      b === paint
        ? [
            [2950, 0],
            [641, 641],
          ]
        : [
            [1966, 1966],
            [427, 427],
          ],
    );
    expect(end.encounter.enemies[0]?.gimmicks).toEqual([]);
  }
});
