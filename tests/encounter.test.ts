import { expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import { createInitialRunState, reduceRun } from '../src/domain/run/run-reducer';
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
      b.enemy.hp,
      b.enemy.turnCounter,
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
