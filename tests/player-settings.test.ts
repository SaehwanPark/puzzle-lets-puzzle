import { expect, it, vi } from 'vitest';
import { browserSettings } from '../src/adapters/browserSettings';
import {
  DEFAULT_PLAYER_SETTINGS as defaults,
  gameplayForSettings,
  sessionSettings,
} from '../src/config/player-settings';
import { withTutorialMoveTime } from '../src/config/session-options';

function saved(text: string | null = null) {
  const storage = {
    getItem: () => text,
    setItem: vi.fn((_key: string, value: string) => {
      text = value;
    }),
  };
  return { storage, open: () => browserSettings(() => storage) };
}

it('offers Easy only on a successful empty read and persists an explicit Hard choice', () => {
  const { storage, open } = saved();
  const fresh = open();
  expect(fresh.value).toEqual({ ...defaults, difficulty: 'easy' });
  fresh.select('difficulty', 'easy');
  expect(storage.setItem).not.toHaveBeenCalled();
  fresh.select('difficulty', 'hard');
  expect(open().value).toEqual(defaults);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
});

it('keeps existing defaults without writing for damaged, incomplete or unknown preferences', () => {
  expect(defaults).toEqual({
    difficulty: 'hard',
    boardPreset: '5x6',
    grabMode: 'toggle',
    moveTimePercent: 100,
    skyfallEnabled: true,
    muted: false,
    inputStability: {
      axisStepRatio: 0.4,
      reverseHysteresisRatio: 0.25,
      axisSwitchHysteresisRatio: 0.15,
    },
  });
  for (const raw of [
    '',
    '{',
    'null',
    '[]',
    '{"muted":true}',
    '{"version":1}',
    '{"version":1,"difficulty":"?"}',
    '{"version":2,"muted":true}',
  ]) {
    const { storage, open } = saved(raw);
    const player = open();
    expect(player.value).toEqual(defaults);
    player.select('difficulty', 'hard');
    player.select('inputStability', { ...defaults.inputStability });
    expect(storage.setItem).not.toHaveBeenCalled();
  }
});

it('recovers individual choices, rejects bad types, invalid steps and out-of-range sliders, and drops unrelated fields', () => {
  const { storage, open } = saved(
    JSON.stringify({
      version: 1,
      difficulty: 'normal',
      boardPreset: 'other',
      muted: 'false',
      skyfallEnabled: false,
      moveTimePercent: 405,
      runSeed: 19,
      inputStability: {
        axisStepRatio: 0.7,
        reverseHysteresisRatio: 0,
        axisSwitchHysteresisRatio: 0.12,
      },
    }),
  );
  const player = open();
  expect(player.value).toEqual({
    ...defaults,
    difficulty: 'normal',
    skyfallEnabled: false,
    inputStability: { ...defaults.inputStability, reverseHysteresisRatio: 0 },
  });
  expect(storage.setItem).not.toHaveBeenCalled();
  player.select('muted', true);
  expect(storage.setItem).toHaveBeenCalledWith('puzzle-lets-puzzle.settings', storage.getItem());
  expect(JSON.parse(storage.getItem() ?? '{}')).toEqual({ version: 1, ...player.value });
});

it('preserves selected difficulty and board when another setting changes during a legacy replay', () => {
  const expected = {
    difficulty: 'normal',
    boardPreset: '6x7',
    grabMode: 'hold',
    moveTimePercent: 125,
    muted: true,
    skyfallEnabled: false,
    inputStability: {
      axisStepRatio: 0.55,
      reverseHysteresisRatio: 0.35,
      axisSwitchHysteresisRatio: 0.25,
    },
  } as const;
  const { storage, open } = saved(JSON.stringify({ version: 1, ...expected }));
  const player = open();
  const replay = sessionSettings(player.value, 'bookmark');
  expect(replay.difficulty).toBe('hard');
  expect(gameplayForSettings(replay).board).toEqual({ rows: 5, cols: 6 });
  player.select('moveTimePercent', 150);
  player.select('moveTimePercent', 150);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  const title = sessionSettings(player.value, 'player');
  const fresh = open().value;
  expect(fresh).toEqual({ ...expected, moveTimePercent: 150 });
  expect(title).toEqual(fresh);
  const normal = gameplayForSettings(fresh);
  expect(normal).toMatchObject({
    board: { rows: 6, cols: 7 },
    defaultGrabMode: 'hold',
    turnDurationMs: 22500,
    skyfall: false,
  });
  expect(withTutorialMoveTime(normal).turnDurationMs).toBe(45000);
  expect(open().value.moveTimePercent).toBe(150);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
});

it('remains usable when the storage getter, read or write fails', () => {
  const fail = (): never => {
    throw new Error('storage unavailable');
  };
  const setItem = vi.fn();
  for (const access of [fail, () => ({ getItem: fail, setItem })]) {
    const player = browserSettings(access);
    expect(player.value).toEqual(defaults);
    expect(player.temporary).toBe(true);
    player.select('muted', true);
    expect(player.value.muted).toBe(true);
  }
  expect(setItem).not.toHaveBeenCalled();
  const limited = browserSettings(() => ({
    getItem: () => '{"version":1,"muted":true}',
    setItem: fail,
  }));
  limited.select('difficulty', 'easy');
  expect(limited.temporary).toBe(true);
  expect(limited.value).toMatchObject({ muted: true, difficulty: 'easy' });
});
