import { expect, it, vi } from 'vitest';
import { browserCheckpoint } from '../src/adapters/browserCheckpoint';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import {
  DEFAULT_PLAYER_SETTINGS as settings,
  gameplayForSettings,
  sessionSettings,
  type PlayerSettings,
} from '../src/config/player-settings';
import {
  buildRunRoute,
  campaignForEdition,
  campaignThroughAlignment,
  campaignThroughEngineRoom,
  campaignThroughFoundry,
  campaignThroughLibrary,
  campaignThroughOrbit,
  campaignThroughSpire,
  campaignThroughWaterway,
  campaignThroughWave,
  DEFAULT_RUN_ROUTE,
} from '../src/config/run-routes';
import { enteredFloorScout } from '../src/domain/run/run-checkpoint';
import { createFloorScoutPreview, reduceRun } from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';
import { beginRun, game, playFloor } from '../src/sim/campaign/campaign';
import spireRecords from '../docs/audit/2027-01-01-p10-v031.jsonl?raw';
import patchRecords from './fixtures/p10c-v0.32.0.jsonl?raw';
import priorUiRecords from './fixtures/p11-v0.32.1.jsonl?raw';
import normalRecords from './fixtures/p10b-v0.31.1.jsonl?raw';
import priorSave from './fixtures/11f-v0.23.0.json?raw';
import spireStart from './fixtures/11f-v0.24.0.json?raw';
import spireSave from './fixtures/21f-v0.24.0.json?raw';
import waterway11 from './fixtures/11f-v0.25.0.json?raw';
import waterway21 from './fixtures/21f-v0.25.0.json?raw';
import waterway31 from './fixtures/31f-v0.25.0.json?raw';
import foundry11 from './fixtures/11f-v0.26.0.json?raw';
import foundry21 from './fixtures/21f-v0.26.0.json?raw';
import foundry31 from './fixtures/31f-v0.26.0.json?raw';
import foundry41 from './fixtures/41f-v0.26.0.json?raw';
import library11 from './fixtures/11f-v0.27.0.json?raw';
import library21 from './fixtures/21f-v0.27.0.json?raw';
import library31 from './fixtures/31f-v0.27.0.json?raw';
import library41 from './fixtures/41f-v0.27.0.json?raw';
import library51 from './fixtures/51f-v0.27.0.json?raw';
import orbit11 from './fixtures/11f-v0.28.0.json?raw';
import orbit21 from './fixtures/21f-v0.28.0.json?raw';
import orbit31 from './fixtures/31f-v0.28.0.json?raw';
import orbit41 from './fixtures/41f-v0.28.0.json?raw';
import orbit51 from './fixtures/51f-v0.28.0.json?raw';
import orbit61 from './fixtures/61f-v0.28.0.json?raw';
import hall11 from './fixtures/11f-v0.29.0.json?raw';
import hall21 from './fixtures/21f-v0.29.0.json?raw';
import hall31 from './fixtures/31f-v0.29.0.json?raw';
import hall41 from './fixtures/41f-v0.29.0.json?raw';
import hall51 from './fixtures/51f-v0.29.0.json?raw';
import hall61 from './fixtures/61f-v0.29.0.json?raw';
import hall71 from './fixtures/71f-v0.29.0.json?raw';
import wave11 from './fixtures/11f-v0.30.0.json?raw';
import wave21 from './fixtures/21f-v0.30.0.json?raw';
import wave31 from './fixtures/31f-v0.30.0.json?raw';
import wave41 from './fixtures/41f-v0.30.0.json?raw';
import wave51 from './fixtures/51f-v0.30.0.json?raw';
import wave61 from './fixtures/61f-v0.30.0.json?raw';
import wave71 from './fixtures/71f-v0.30.0.json?raw';
import wave81 from './fixtures/81f-v0.30.0.json?raw';
import { replay } from './replay-opener';
import { crossWave } from './replay-summit';

// One actual ten-floor input prefix shared by the storage and continuation checks.
const { run, state: initial } = beginRun('hard', 4242);
function boundary() {
  let scout = initial;
  for (let i = 0; i < 9; i++) scout = playFloor(scout, run, 'TACTICAL').next;
  return playFloor(scout, run, 'TACTICAL');
}
const { settled: before, next: after, record } = boundary();
const encoded = encodeCheckpoint(after, settings, run, 'sample');

function expectSavedAtScout(storage: ReturnType<typeof slot>['storage'], state: RunState) {
  if (state.phase !== 'SCOUT') return;
  const saved = decodeCheckpoint(storage.getItem() ?? '');
  expect(saved).toMatchObject({ kind: 'ready', floor: state.floorIndex + 1 });
}

function slot(raw: string | null = null) {
  const storage = {
    getItem: () => raw,
    setItem: vi.fn((_key: string, text: string) => {
      raw = text;
    }),
    removeItem: vi.fn(() => {
      raw = null;
    }),
  };
  return { storage, open: (debug = false) => browserCheckpoint(debug, () => storage) };
}

it('resumes the settled 10F evolution once with the same 11F scout, battle and first turn', () => {
  const { storage, open } = slot();
  const active = open();
  expect(before.phase).toBe('EVOLVE_REWARD');
  expect(active.start(() => false)).toBe('');
  expect(active.transition(before, after, run, settings)).toContain('11층');
  const swap = reduceRun(
    after,
    { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId: after.benchUnitIds[0] ?? '' },
    run,
    game,
  );
  active.transition(after, swap.state, run, settings);
  active.leave();
  const reload = open();
  expect(reload.read()).toMatchObject({ kind: 'ready', floor: 11 });
  const saved = reload.resume();
  if (!saved || !record.pick) throw new Error('Missing checkpoint');
  expect(saved.state).toEqual(after);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect(storage.removeItem).not.toHaveBeenCalled();
  expect(storage.getItem()).not.toMatch(/"muted"|"grabMode"|"inputStability"|"baseAtk"/);
  const title: PlayerSettings = {
    ...settings,
    difficulty: 'easy',
    boardPreset: '6x7',
    moveTimePercent: 200,
    skyfallEnabled: false,
    grabMode: 'hold',
    muted: true,
    inputStability: { ...settings.inputStability, axisStepRatio: 0.25 },
  };
  const live = sessionSettings(title, saved.rules);
  expect(live).toEqual({
    ...settings,
    grabMode: 'hold',
    muted: true,
    inputStability: title.inputStability,
  });
  expect(sessionSettings(title, 'player')).toEqual(title);
  const config = gameplayForSettings(live);
  const route = buildRunRoute(DEFAULT_RUN_ROUTE, live.difficulty, config.enemyPresets);
  expect(reduceRun(saved.state, record.pick, route, config)).toEqual({
    state: after,
    runEvents: [],
    battleEvents: [],
  });
  expect(createFloorScoutPreview(saved.state, route, config)).toEqual(
    createFloorScoutPreview(after, run, game),
  );
  const uninterrupted = replay(run, after);
  const resumed = replay(route, saved.state, config);
  expect(resumed.state).toEqual(uninterrupted.state);
  expect(resumed.turn(19, 25)).toEqual(uninterrupted.turn(19, 25));
  expect(resumed.events).toEqual(uninterrupted.events);
  expect(resumed.events.some((e) => e.type === 'UNIT_EVOLVED' || e.type === 'RUN_WON')).toBe(false);
});

it('saves every settled in-zone floor scout and ignores battle progress', () => {
  const rules = { ...settings, difficulty: 'normal' as const };
  const { run, state } = beginRun('normal', 2424);
  const { storage, open } = slot();
  const app = open();
  app.read();
  app.start(() => true);
  let scout = state;
  for (let floor = 1; floor < 6; floor++) {
    const { settled, next } = playFloor(scout, run, 'ENTRY');
    app.transition(scout, settled, run, rules);
    app.transition(settled, next, run, rules);
    scout = next;
  }
  expect(scout.floorIndex).toBe(5);
  const reload = open();
  expect(reload.read()).toMatchObject({ kind: 'ready', floor: 6, zone: '석조 회랑' });
  const loaded = reload.resume();
  if (!loaded) throw new Error('Missing in-zone 6F scout');
  expect(loaded.state).toEqual(scout);
  const battle = reduceRun(scout, { type: 'START_FLOOR_BATTLE' }, run, game).state;
  expect(battle.phase).toBe('BATTLE');
  const beforeBattle = storage.getItem();
  app.transition(scout, battle, run, rules);
  expect(storage.getItem()).toBe(beforeBattle);
});

// Start the same real save under both route definitions. This also checks the
// initial board, encounter IDs and RNG, even when the swap makes no match.
function expectSameOpener(saved: RunState, prior: RunConfig, current: RunConfig) {
  const prev = replay(prior, saved, game);
  const now = replay(current, saved, game);
  expect(now.state).toEqual(prev.state);
  expect(now.turn(19, 25)).toEqual(prev.turn(19, 25));
  expect(now.events).toEqual(prev.events);
}

it.each([
  {
    version: '0.23.0',
    source: priorSave,
    priorRoute: campaignThroughEngineRoom,
    difficulty: 'easy',
    fingerprint: 1500470170,
  },
  {
    version: '0.24.0',
    source: spireStart,
    priorRoute: campaignThroughSpire,
    difficulty: 'normal',
    fingerprint: 1943692230,
  },
])(
  'reads $version unchanged and replaces it once at the 21F scout',
  ({ source, priorRoute, difficulty, fingerprint }) => {
    const original = source.trimEnd();
    const { storage, open } = slot(original);
    const app = open();
    expect(app.read()).toMatchObject({ kind: 'ready', floor: 11, rules: { difficulty } });
    const saved = app.resume();
    if (!saved) throw new Error('Failed to load published record');
    const current = saved.run;
    const prior = priorRoute(saved.rules.difficulty);
    const old = JSON.parse(original);
    const fresh = JSON.parse(
      encodeCheckpoint(saved.state, saved.rules, current, 'new', saved.edition),
    );
    expect(old.config).toBe(fingerprint);
    expect(fresh.config).not.toBe(old.config);
    expect(createFloorScoutPreview(saved.state, current, game)).toEqual(
      createFloorScoutPreview(saved.state, prior, game),
    );
    expectSameOpener(saved.state, prior, current);
    let scout = saved.state;
    for (let floor = 11; floor <= 20; floor++) {
      const { settled, next, record } = playFloor(scout, current, 'PUZZLE');
      const beforeSettle = storage.getItem();
      app.transition(scout, settled, current, saved.rules);
      if (enteredFloorScout(scout, settled, current)) expectSavedAtScout(storage, settled);
      else expect(storage.getItem()).toBe(beforeSettle);
      const result = app.transition(settled, next, current, saved.rules);
      expectSavedAtScout(storage, next);
      if (floor === 20) {
        expect(settled.phase).toBe('EVOLVE_REWARD');
        expect(result).toContain('21층');
        if (!record.pick) throw new Error('Missing 20F choice');
        const repeated = reduceRun(next, record.pick, current, game);
        expect(repeated.runEvents).toEqual([]);
        app.transition(next, repeated.state, current, saved.rules);
      }
      scout = next;
    }
    expect(storage.setItem).toHaveBeenCalledTimes(10);
    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(JSON.parse(storage.getItem() ?? '')).toMatchObject({
      version: fresh.version,
      config: fresh.config,
    });
    const reload = open();
    expect(reload.read()).toMatchObject({ kind: 'ready', floor: 21, zone: '천칭 첨탑' });
    const loaded = reload.resume();
    if (!loaded) throw new Error('Missing migrated 21F record');
    expect(loaded.state).toEqual(scout);
    expect(loaded.rules).toEqual(saved.rules);
    expect(loaded.edition).toBe('0.31');
    const continued = replay(current, scout);
    const restored = replay(current, loaded.state);
    expect(restored.state).toEqual(continued.state);
    expect(restored.turnAt(750, 5, 4, 10, 16)).toEqual(continued.turnAt(750, 5, 4, 10, 16));
    if (difficulty === 'easy') expect(restored.state.phase).toBe('DRAFT_REWARD');
    else {
      const published = decodeCheckpoint(spireSave);
      if (published.kind !== 'ready') throw new Error('Expected released 21F scout');
      expect(loaded.state).toEqual(published.state);
    }
    expect(restored.state).toEqual(continued.state);
    expect(restored.events).toEqual(continued.events);
    expect(storage.setItem).toHaveBeenCalledTimes(10);
  },
);

it('advances fd17f7a from 21F to 31F once, resumes at 92 HP and keeps the recovered scout', () => {
  const original = spireSave.trimEnd();
  const { storage, open } = slot(original);
  const app = open();
  expect(app.read()).toMatchObject({ kind: 'ready', floor: 21 });
  const saved = app.resume();
  if (!saved) throw new Error('Missing released 21F record');
  const current = saved.run;
  const prior = campaignThroughSpire(saved.rules.difficulty);
  expectSameOpener(saved.state, prior, current);
  expect(createFloorScoutPreview(saved.state, current, game)).toEqual(
    createFloorScoutPreview(saved.state, prior, game),
  );
  let scout = saved.state;
  for (let floor = 21; floor <= 30; floor++) {
    const { settled, next, record } = playFloor(scout, current, 'PUZZLE');
    const beforeSettle = storage.getItem();
    app.transition(scout, settled, current, saved.rules);
    if (enteredFloorScout(scout, settled, current)) expectSavedAtScout(storage, settled);
    else expect(storage.getItem()).toBe(beforeSettle);
    if (floor === 30) {
      const old = playFloor(scout, prior, 'PUZZLE');
      expect(old.record.turns).toEqual(record.turns);
      expect(old.settled).toMatchObject({ playerHp: 62, lastFloorHealAmount: 0 });
      expect(old.next.phase).toBe('RUN_VICTORY');
      expect(settled).toMatchObject({
        phase: 'EVOLVE_REWARD',
        playerHp: 92,
        lastFloorHealAmount: 30,
      });
      expect(next).toMatchObject({
        phase: 'SCOUT',
        floorIndex: 30,
        playerHp: 92,
        evolvedUnits: old.next.evolvedUnits,
      });
      expect(Object.keys(next.evolvedUnits)).toHaveLength(4);
      expect(next.roster).toHaveLength(16);
      if (!record.pick) throw new Error('Missing 30F evolution');
      expect(reduceRun(next, record.pick, current, game).runEvents).toEqual([]);
    }
    app.transition(settled, next, current, saved.rules);
    expectSavedAtScout(storage, next);
    scout = next;
  }
  expect(storage.setItem).toHaveBeenCalledTimes(10);
  const active = open();
  expect(active.read()).toMatchObject({ kind: 'ready', floor: 31, zone: '고요한 수맥' });
  const resumed = active.resume();
  if (!resumed) throw new Error('Missing 31F record');
  expect(resumed.state).toEqual(scout);
  expect(resumed.rules).toEqual(saved.rules);
  const a = replay(current, scout);
  const b = replay(current, resumed.state);
  expect(b.state).toEqual(a.state);
  expect(b.turn(0, 6)).toEqual(a.turn(0, 6));
  expect(b.events).toEqual(a.events);
  expect(storage.setItem).toHaveBeenCalledTimes(10);
});

const history = {
  40: { route: campaignThroughWaterway, hp: 61, heal: 30, zone: '적열 제련실' },
  50: { route: campaignThroughFoundry, hp: 107, heal: 13, zone: '음영 도서관' },
  60: { route: campaignThroughLibrary, hp: 48, heal: 30, zone: '쌍궤 회랑' },
  70: { route: campaignThroughOrbit, hp: 38, heal: 30, zone: '흑백 정렬실' },
  80: { route: campaignThroughAlignment, hp: 85, heal: 30, zone: '파동 관문' },
  90: { route: campaignThroughWave, hp: 66, heal: 30, zone: '근원의 첨탑' },
};

function checkpoints(end: keyof typeof history, ...sources: string[]) {
  return sources.map((source, i) => ({
    end,
    from: 11 + 10 * i,
    source,
    publishedNext: sources[i + 1],
  }));
}

it.each([
  ...checkpoints(40, waterway11, waterway21, waterway31),
  ...checkpoints(50, foundry11, foundry21, foundry31, foundry41),
  ...checkpoints(60, library11, library21, library31, library41, library51),
  ...checkpoints(70, orbit11, orbit21, orbit31, orbit41, orbit51, orbit61),
  ...checkpoints(80, hall11, hall21, hall31, hall41, hall51, hall61, hall71),
  ...checkpoints(90, wave11, wave21, wave31, wave41, wave51, wave61, wave71, wave81),
])(
  'continues the published $end F route from $from F and saves every floor scout',
  ({ end, from, source, publishedNext }) => {
    const original = source.trimEnd();
    const { storage, open } = slot(original);
    const app = open();
    expect(app.read()).toMatchObject({ kind: 'ready', floor: from });
    const saved = app.resume();
    if (!saved) throw new Error('Missing release record');
    expect(storage.getItem()).toBe(original);
    const level = saved.rules.difficulty;
    const { route, hp, heal, zone } = history[end];
    const prior = route(level);
    const current = saved.run;
    expect(saved.edition).toBe('0.31');
    expectSameOpener(saved.state, prior, current);
    let scout = saved.state;
    let saves = 0;
    for (let floor = from; floor < from + 10; floor++) {
      const play =
        floor === 90 ? crossWave : (s: RunState, r: RunConfig) => playFloor(s, r, 'ENTRY');
      const { settled, next, record } = play(scout, current);
      const beforeSettle = storage.getItem();
      app.transition(scout, settled, current, saved.rules);
      if (enteredFloorScout(scout, settled, current)) expectSavedAtScout(storage, settled);
      else expect(storage.getItem()).toBe(beforeSettle);
      if (floor === end) {
        const old = play(scout, prior);
        expect(old.record.turns).toEqual(record.turns);
        expect(old.next).toMatchObject({
          phase: 'RUN_VICTORY',
          playerHp: hp,
          lastFloorHealAmount: 0,
        });
        expect(settled).toMatchObject({
          phase: 'EVOLVE_REWARD',
          playerHp: hp + heal,
          lastFloorHealAmount: heal,
        });
        expect(next).toMatchObject({
          phase: 'SCOUT',
          floorIndex: end,
          playerHp: hp + heal,
          evolvedUnits: old.next.evolvedUnits,
        });
        expect(Object.keys(next.evolvedUnits)).toHaveLength(end / 10 + 1);
        if (!record.pick) throw new Error('Missing boundary evolution');
        expect(reduceRun(next, record.pick, current, game).runEvents).toEqual([]);
      }
      app.transition(settled, next, current, saved.rules);
      if (next.phase === 'SCOUT') {
        saves += 1;
        expectSavedAtScout(storage, next);
      }
      scout = next;
    }
    expect(storage.setItem).toHaveBeenCalledTimes(saves);
    expect(saves).toBe(10);
    expect(storage.removeItem).not.toHaveBeenCalled();
    const active = open();
    expect(active.read()).toMatchObject({ kind: 'ready', floor: from + 10 });
    const loaded = active.resume();
    if (!loaded) throw new Error('Missing new checkpoint');
    expect(loaded.state).toEqual(scout);
    expect(loaded.rules).toEqual(saved.rules);
    expect(loaded.edition).toBe('0.31');
    if (publishedNext) {
      expect(decodeCheckpoint(publishedNext)).toEqual(loaded);
      return;
    }

    expect(loaded.zone).toBe(zone);
    const a = replay(current, scout);
    const b = replay(current, loaded.state);
    expect(b.state).toEqual(a.state);
    for (const flight of [a, b]) {
      if (end === 40) {
        flight.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
        flight.turnAt(1000, 21, 15, 9, 3);
      } else if (end === 50) {
        expect(flight.turnAt(1000, 21, 15).lastDamageDealt).toBe(421);
      } else if (end === 60) {
        flight.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
        expect(flight.turnAt(1000, 0, 1, 2, 3).lastDamageDealt).toBe(2850);
      } else if (end === 70) {
        expect(flight.turnAt(1000, 7, 8, 9).lastDamageDealt).toBe(2190);
      } else if (end === 80) {
        expect(flight.turnAt(1000, 14, 20).lastDamageDealt).toBe(2180);
      } else {
        flight.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
        expect(flight.turnAt(1000, 5, 11, 17).lastDamageDealt).toBe(2100);
      }
    }
    expect(b.state.phase).toBe(end === 80 ? 'SCOUT' : end === 50 ? 'BATTLE' : 'BONUS_REWARD');
    expect(b.state).toEqual(a.state);
    expect(b.events).toEqual(a.events);

    if (end !== 80) return;
    // Retain the alternate 89F service route on the historical v0.30.0 terminal.
    const wave = campaignThroughWave(level);
    scout = loaded.state;
    for (let floor = 81; floor <= 90; floor++) {
      // An actual choice. ENTRY normally takes HP and loses on the joint
      // strike. With service at 89F it uses R at low HP on the second move.
      const { settled, next, record } = playFloor(
        scout,
        wave,
        'ENTRY',
        floor === 89 ? { bonus: 'SERVICE_ACTIVE' } : {},
      );
      if (floor === 90) {
        expect(settled).toMatchObject({ phase: 'EVOLVE_REWARD', lastFloorHealAmount: 0 });
        expect(storage.removeItem).not.toHaveBeenCalled();
        if (!record.pick) throw new Error('Missing 90F evolution');
        const events = reduceRun(settled, record.pick, wave, game).runEvents;
        expect(events.map((e) => e.type)).toEqual(['UNIT_EVOLVED', 'RUN_WON']);
        expect(reduceRun(next, record.pick, wave, game).runEvents).toEqual([]);
        active.transition(settled, next, wave, saved.rules);
      }
      scout = next;
    }
    expect(scout).toMatchObject({
      phase: 'RUN_VICTORY',
      floorIndex: 89,
      totalTurnsPlayed: 289,
      playerHp: 51,
    });
    expect(Object.keys(scout.evolvedUnits)).toHaveLength(10);
    expect(storage.getItem()).toBeNull();
    expect(storage.removeItem).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledTimes(saves);
  },
);

// Published before the patch. Compare each restored scout with a continuous
// run, then play just that zone from the restored state.
const spireScouts = spireRecords.trim().split('\n');
const normalScouts = normalRecords.trim().split('\n');
it('retains the released configs and changes only Normal floor 98 for new challenges', () => {
  const configs = { easy: 77283342, normal: 2940234704, hard: 2840405314 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const sample = beginRun(difficulty, 4242);
    const old = campaignForEdition(difficulty, '0.31');
    const raw = encodeCheckpoint(sample.state, { ...settings, difficulty }, old, 'config', '0.31');
    expect(JSON.parse(raw).config).toBe(configs[difficulty]);
    const floors = sample.run.floors.map((f, i) =>
      difficulty === 'normal' && i === 97 ? old.floors[i] : f,
    );
    expect({ ...sample.run, floors }).toEqual(old);
  }
});

it.each([
  { difficulty: 'easy', records: spireScouts, end: 'RUN_VICTORY' },
  { difficulty: 'normal', records: normalScouts, end: 'RUN_DEFEAT' },
] as const)(
  'resumes all nine v0.31 $difficulty scouts on their own rules until $end',
  ({ difficulty, records, end }) => {
    expect(records).toHaveLength(9);
    const campaign = campaignForEdition(difficulty, '0.31');
    const { state } = beginRun(difficulty, 4242);
    let scout = state;
    for (let i = 0; i < 10; i++) scout = playFloor(scout, campaign, 'ENTRY').next;
    for (const [index, original] of records.entries()) {
      const { storage, open } = slot(original);
      const app = open();
      expect(app.read()).toMatchObject({ kind: 'ready', floor: 11 + index * 10 });
      const saved = app.resume();
      if (!saved) throw new Error('Missing v0.31 scout');
      expect(saved.edition).toBe('0.31');
      expect(saved.state).toEqual(scout);
      expect(saved.rules.difficulty).toBe(difficulty);
      const restored = replay(saved.run, saved.state, game);
      const continuous = replay(campaign, scout, game);
      expect(restored.state).toEqual(continuous.state);
      expect(restored.turn(19, 25)).toEqual(continuous.turn(19, 25));
      expect(restored.events).toEqual(continuous.events);
      scout = saved.state;
      let saves = 0;
      for (let i = 0; i < 10; i++) {
        const { settled, next } =
          difficulty === 'normal' && scout.floorIndex === 89
            ? crossWave(scout, saved.run)
            : playFloor(scout, saved.run, 'ENTRY');
        const beforeSettle = storage.getItem();
        app.transition(scout, settled, saved.run, saved.rules);
        if (enteredFloorScout(scout, settled, saved.run)) {
          saves += 1;
          expectSavedAtScout(storage, settled);
        } else if (settled.phase === 'RUN_VICTORY' || settled.phase === 'RUN_DEFEAT') {
          expect(storage.getItem()).toBeNull();
        } else {
          expect(storage.getItem()).toBe(beforeSettle);
        }
        app.transition(settled, next, saved.run, saved.rules);
        if (enteredFloorScout(settled, next, saved.run)) {
          saves += 1;
          expectSavedAtScout(storage, next);
        } else if (next.phase === 'RUN_VICTORY' || next.phase === 'RUN_DEFEAT') {
          expect(storage.getItem()).toBeNull();
        }
        scout = next;
      }
      const final = index === 8;
      expect(storage.setItem).toHaveBeenCalledTimes(final ? 9 : 10);
      expect(storage.removeItem).toHaveBeenCalledTimes(final ? 1 : 0);
      if (final) {
        expect(scout.phase).toBe(end);
        expect(scout.floorIndex).toBe(99);
        expect(storage.getItem()).toBeNull();
      } else {
        expect(saves).toBe(10);
        const raw = storage.getItem() ?? '';
        expect(JSON.parse(raw)).toMatchObject({ schema: 2, version: '0.34.0', edition: '0.31' });
        expect(decodeCheckpoint(raw)).toEqual(decodeCheckpoint(records[index + 1] ?? ''));
      }
    }
  },
);

it.each(['0.31', '0.32'] as const)(
  'preserves v0.32.0 schema 2 edition %s through 31F',
  (edition) => {
    const original = patchRecords.trim().split('\n')[edition === '0.31' ? 0 : 1] ?? '';
    const { storage, open } = slot(original);
    const app = open();
    expect(app.read()).toMatchObject({ kind: 'ready', floor: 21, edition });
    const saved = app.resume();
    if (!saved) throw new Error('Missing v0.32.0 scout');
    expect(storage.getItem()).toBe(original);
    expectSameOpener(saved.state, campaignForEdition('normal', edition), saved.run);
    let s = saved.state;
    for (let i = 21; i <= 30; i++) {
      const { settled, next } = playFloor(s, saved.run, 'ENTRY');
      const beforeSettle = storage.getItem();
      app.transition(s, settled, saved.run, saved.rules);
      if (enteredFloorScout(s, settled, saved.run)) expectSavedAtScout(storage, settled);
      else expect(storage.getItem()).toBe(beforeSettle);
      app.transition(settled, next, saved.run, saved.rules);
      s = next;
    }
    expect(storage.setItem).toHaveBeenCalledTimes(10);
    expect(open().read()).toMatchObject({ kind: 'ready', floor: 31, edition, state: s });
    const broken = slot(original.replace('"saveId":"', '"saveId":"x'));
    expect(broken.open().read().kind).not.toBe('ready');
    expect(broken.storage.removeItem).not.toHaveBeenCalled();
    expect(broken.storage.setItem).not.toHaveBeenCalled();
  },
);

it('keeps the earlier edition on cancellation and starts the current one only after confirmation', () => {
  const original = normalScouts[0] ?? '';
  const { storage, open } = slot(original);
  const app = open();
  app.read();
  const old = app.resume();
  if (!old) throw new Error('Missing v0.31.1 scout');
  expect(app.start(() => false, true)).toBeNull();
  expect(storage.getItem()).toBe(original);
  expect(app.start(() => true, true)).toBe('');
  const fresh = beginRun('normal', 4242);
  let s = fresh.state;
  for (let floor = 1; floor <= 10; floor++) {
    const { settled, next } = playFloor(s, fresh.run, 'ENTRY');
    app.transition(settled, next, fresh.run, old.rules);
    s = next;
  }
  expect(storage.setItem).toHaveBeenCalledTimes(10);
  const saved = open().read();
  if (saved.kind !== 'ready') throw new Error('Missing new scout');
  expect(saved.edition).toBe('0.32');
  expect(saved.state).toEqual(old.state);
  expectSameOpener(saved.state, fresh.run, saved.run);
  expect(saved.run.floors[97]?.encounter?.enemies[0]?.preset.attackCycle?.chargeTurns).toBe(1);
});

it('preserves failed historical checks, including damage to just the original checksum', () => {
  const original = priorSave.trimEnd();
  const last = spireScouts[8] ?? '';
  const normal = normalScouts[8] ?? '';
  const old = decodeCheckpoint(normal);
  if (old.kind !== 'ready') throw new Error('Missing 91F scout');
  // Valid outer checksum, wrong edition or mismatched full route. Neither can be repaired.
  const current = campaignForEdition('normal', '0.32');
  for (const [text, kind] of [
    [encodeCheckpoint(old.state, old.rules, current, 'mixed', old.edition), 'incompatible'],
    [encodeCheckpoint(old.state, old.rules, old.run, 'mixed', '0.32'), 'incompatible'],
    [normal.replace('"check":', '"check":1'), 'invalid'],
    [normal.replace('"floorIndex":90', '"floorIndex":100'), 'invalid'],
    [last.replace('"config":77283342', '"config":1'), 'incompatible'],
    [last.replace('"check":', '"check":1'), 'invalid'],
    [last.replace('"floorIndex":90', '"floorIndex":100'), 'invalid'],
    [original.replace('"config":1500470170', '"config":1'), 'incompatible'],
    [spireSave.replace('"config":1943692230', '"config":1'), 'incompatible'],
    [spireSave.replace('"check":', '"check":1'), 'invalid'],
    [library51.replace('"config":4122997048', '"config":1'), 'incompatible'],
    [library51.replace('"check":', '"check":1'), 'invalid'],
    [library51.replace('"floorIndex":50', '"floorIndex":60'), 'invalid'],
    [hall71.replace('"config":147618090', '"config":1'), 'incompatible'],
    [hall71.replace('"check":', '"check":1'), 'invalid'],
    [hall71.replace('"floorIndex":70', '"floorIndex":80'), 'invalid'],
    [wave81.replace('"config":3879372977', '"config":1'), 'incompatible'],
    [wave81.replace('"check":', '"check":1'), 'invalid'],
    [wave81.replace('"floorIndex":80', '"floorIndex":90'), 'invalid'],
    [orbit61.replace('"config":3023660416', '"config":1'), 'incompatible'],
    [orbit61.replace('"check":', '"check":1'), 'invalid'],
    [orbit61.replace('"floorIndex":60', '"floorIndex":70'), 'invalid'],
    [foundry41.replace('"config":3178406498', '"config":1'), 'incompatible'],
    [foundry41.replace('"check":', '"check":1'), 'invalid'],
    [foundry41.replace('"floorIndex":40', '"floorIndex":50'), 'invalid'],
    [foundry41.replace('"moveTimePercent":100', '"moveTimePercent":-5'), 'invalid'],
    [waterway31.replace('"config":3732166462', '"config":1'), 'incompatible'],
    [waterway31.replace('"check":', '"check":1'), 'invalid'],
    [waterway31.replace('"floorIndex":30', '"floorIndex":40'), 'invalid'],
    [waterway31.replace('"skyfallEnabled":true', '"skyfallEnabled":"yes"'), 'invalid'],
    [spireSave.replace('"floorIndex":20', '"floorIndex":30'), 'invalid'],
    [original.replace('"check":', '"check":1'), 'invalid'],
    [original.replace('"runSeed":4242', '"runSeed":4243'), 'invalid'],
    [original.replace('"floorIndex":10', '"floorIndex":20'), 'invalid'],
    [original.replace('"version":"0.23.0"', '"version":"0.22.1"'), 'incompatible'],
  ] as const) {
    const { storage, open } = slot(text);
    const app = open();
    expect(app.read().kind).toBe(kind);
    expect(app.resume()).toBeNull();
    expect(app.start(() => true)).toContain('저장 불가');
    app.transition(before, after, run, settings);
    expect(storage.getItem()).toBe(text);
  }
});

it('does not heal again or reset a non-default leader or rules when loading', () => {
  // The real prefix is at full HP. A damaged, already-healed reward exposes a second heal.
  if (!record.pick) throw new Error('Missing evolution');
  const pending = { ...before, playerHp: 83, lastFloorHealAmount: 30, leaderSlotIndex: 2 };
  const scout = reduceRun(pending, record.pick, run, game).state;
  const rules = { ...settings, moveTimePercent: 175, skyfallEnabled: false };
  const loaded = decodeCheckpoint(encodeCheckpoint(scout, rules, run, 'low-hp'));
  if (loaded.kind !== 'ready') throw new Error('Rejected settled reward');
  expect(loaded.state).toEqual(scout);
  expect(loaded.state).toMatchObject({ playerHp: 83, leaderSlotIndex: 2, lastFloorHealAmount: 0 });
  const session = sessionSettings(settings, loaded.rules);
  expect(gameplayForSettings(session)).toMatchObject({ turnDurationMs: 26250, skyfall: false });
});

it('never saves a pending reward, gallery exit or final victory, and clears only the completed run', () => {
  const { storage, open } = slot(encoded);
  const active = open();
  active.read();
  active.resume();
  expect(enteredFloorScout(initial, before, run)).toBe(false);
  if (!record.pick) throw new Error('Missing evolution');
  // Isolate the terminal reward, without a second full run.
  for (const route of [buildRunRoute('gallery', 'hard', game.enemyPresets), run]) {
    const pending = { ...before, floorIndex: route.floors.length - 1 };
    const terminal = reduceRun(pending, record.pick, route, game).state;
    expect(terminal.phase).toBe('RUN_VICTORY');
    expect(enteredFloorScout(pending, terminal, route)).toBe(false);
    if (route !== run) {
      open().transition(pending, terminal, route, settings);
      expect(storage.getItem()).toBe(encoded);
    } else active.transition(pending, terminal, route, settings);
  }
  expect(storage.getItem()).toBeNull();
  expect(storage.removeItem).toHaveBeenCalledTimes(1);
  expect(storage.setItem).not.toHaveBeenCalled();
});

it('protects unsupported, damaged and inconsistent records while still allowing play', () => {
  const old = encoded.replace('"schema":2', '"schema":0');
  const oldVersion = encoded.replace(/"version":"[^"]+"/, '"version":"0.1.0"');
  const otherRoute = encoded.replace('"route":"campaign"', '"route":"gallery"');
  const changedRules = encodeCheckpoint(
    after,
    settings,
    { ...run, interFloorHealRatio: 0.99 },
    'changed',
  );
  const badParty = encodeCheckpoint(
    { ...after, activeUnitIds: after.benchUnitIds },
    settings,
    run,
    'bad',
  );
  const badReward = encodeCheckpoint(
    { ...after, pendingDraftUnitIds: ['x'] },
    settings,
    run,
    'pending',
  );
  for (const text of [
    old,
    oldVersion,
    otherRoute,
    changedRules,
    encodeCheckpoint(after, { ...settings, moveTimePercent: 117 }, run, 'bad-settings'),
    '{',
    badParty,
    badReward,
    encoded.replace('"runSeed":4242', '"runSeed":4243'),
  ]) {
    const { storage, open } = slot(text);
    const app = open();
    expect(app.read().kind).toBe(
      [old, oldVersion, otherRoute, changedRules].includes(text) ? 'incompatible' : 'invalid',
    );
    expect(app.resume()).toBeNull();
    expect(app.start(() => true)).toContain('저장 불가');
    app.transition(before, after, run, settings);
    expect(storage.getItem()).toBe(text);
    expect(storage.removeItem).not.toHaveBeenCalled();
  }
  const { storage, open } = slot(old);
  const app = open();
  app.read();
  app.discardInvalid(() => false);
  expect(storage.getItem()).toBe(old);
  app.discardInvalid(() => true);
  expect(storage.getItem()).toBeNull();
});

it('survives restricted storage, reports write failure and excludes debug runs', () => {
  const denied = () => {
    throw new Error('denied');
  };
  const blocked = browserCheckpoint(false, denied);
  expect(blocked.read().kind).toBe('unavailable');
  expect(blocked.start(() => false)).toContain('저장 불가');
  const { storage, open } = slot();
  const isolated = open(true);
  expect(isolated.read().kind).toBe('debug');
  isolated.start(() => true);
  isolated.transition(before, after, run, settings);
  expect(storage.setItem).not.toHaveBeenCalled();
  const full = open();
  full.start(() => true);
  storage.setItem.mockImplementationOnce(denied);
  expect(full.transition(before, after, run, settings)).toContain('저장 실패');
  expect(storage.getItem()).toBeNull();
});

it('requires confirmation on fresh start or restart and preserves another identically seeded run', () => {
  const { storage, open } = slot(encoded);
  const app = open();
  app.read();
  expect(app.start(() => false)).toBeNull();
  app.resume();
  expect(app.start(() => false, true)).toBeNull();
  expect(storage.getItem()).toBe(encoded);
  const stale = open();
  stale.read();
  stale.resume();
  const other = open();
  other.read();
  other.start(() => true);
  expect(storage.getItem()).toBeNull();
  other.transition(before, after, run, settings);
  const latest = storage.getItem();
  expect(latest).not.toBe(encoded);
  expect(stale.start(() => true, true)).toContain('저장 불가');
  expect(storage.getItem()).toBe(latest);
  expect(decodeCheckpoint(latest ?? '').kind).toBe('ready');
  const defeat = { ...after, phase: 'RUN_DEFEAT' as const, playerHp: 0 };
  expect(app.transition(after, defeat, run, settings)).toContain('지우지 못했습니다');
  expect(storage.getItem()).toBe(latest);
  other.transition(after, defeat, run, settings);
  expect(storage.getItem()).toBeNull();
});

it('v0.34.0 accepts both rule editions serialized by the v0.32.1 writer', () => {
  // Same actual v0.32.0 scout states, re-encoded with the 6faa638 release writer.
  const previous = patchRecords.trim().split('\n');
  const oldUi = priorUiRecords.trim().split('\n');
  expect(oldUi).toHaveLength(2);
  for (const [i, record] of oldUi.entries()) {
    expect(decodeCheckpoint(record)).toEqual(decodeCheckpoint(previous[i] ?? ''));
    expect(decodeCheckpoint(record)).toMatchObject({ kind: 'ready', floor: 21 });
    expect(decodeCheckpoint(record.replace('"check":', '"check":1')).kind).not.toBe('ready');
  }
});
