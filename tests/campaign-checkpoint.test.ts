import { expect, it, vi } from 'vitest';
import { browserCheckpoint } from '../src/adapters/browserCheckpoint';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import {
  DEFAULT_PLAYER_SETTINGS as settings,
  gameplayForSettings,
  sessionSettings,
  type PlayerSettings,
} from '../src/config/player-settings';
import { buildRunRoute, DEFAULT_RUN_ROUTE } from '../src/config/run-routes';
import { enteredZone } from '../src/domain/run/run-checkpoint';
import { createFloorScoutPreview, reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game, playFloor } from '../src/sim/campaign/campaign';
import { replay } from './replay-opener';

// One actual ten-floor input prefix shared by the storage and continuation checks.
const { run, state: initial } = beginRun('hard', 4242);
function boundary() {
  let scout = initial;
  for (let i = 0; i < 9; i++) scout = playFloor(scout, run, 'TACTICAL').next;
  return playFloor(scout, run, 'TACTICAL');
}
const { settled: before, next: after, record } = boundary();
const encoded = encodeCheckpoint(after, settings, run, 'sample');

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
  expect(enteredZone(initial, before, run)).toBe(false);
  if (!record.pick) throw new Error('Missing evolution');
  // Isolate the terminal reward, without a second full run.
  for (const route of [buildRunRoute('gallery', 'hard', game.enemyPresets), run]) {
    const pending = { ...before, floorIndex: route.floors.length - 1 };
    const terminal = reduceRun(pending, record.pick, route, game).state;
    expect(terminal.phase).toBe('RUN_VICTORY');
    expect(enteredZone(pending, terminal, route)).toBe(false);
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
  const old = encoded.replace('"schema":1', '"schema":0');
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
