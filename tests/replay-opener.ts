import { PROVISIONAL_CONFIG as config } from '../src/config';
import { createInitialRunState, reduceRun } from '../src/domain/run/run-reducer';
import type { RunConfig, RunEvent } from '../src/domain/run/run-types';
import type { ControlIntent, DomainEvent } from '../src/domain/types';

// Default 5×6 board, cell IDs 0–29, real run intents and fixed pointer cadence.
export function replay(run: RunConfig) {
  const scout = createInitialRunState(run, config, 4242);
  let state = reduceRun(scout, { type: 'START_FLOOR_BATTLE' }, run, config).state;
  const events: (DomainEvent | RunEvent)[] = [];
  function send(intent: ControlIntent) {
    const result = reduceRun(state, { type: 'BATTLE_INTENT', intent }, run, config);
    state = result.state;
    events.push(...result.battleEvents, ...result.runEvents);
  }
  function release(first: number, ...path: number[]) {
    const at = (i: number) => ({ row: Math.floor(i / 6), col: i % 6 });
    send({ type: 'GRAB_OR_RELEASE', at: at(first) });
    let previous = at(first);
    for (const i of path) {
      const next = at(i);
      // Hold Shift only for an explicitly requested one-cell diagonal.
      const diagonalLock =
        Math.abs(previous.row - next.row) === 1 && Math.abs(previous.col - next.col) === 1;
      send({ type: 'MOVE_CURSOR', at: next, diagonalLock, phaseHover: false });
      previous = next;
      send({ type: 'TICK', dtMs: 120 });
    }
    send({ type: 'GRAB_OR_RELEASE', at: at(path.at(-1) ?? first) });
  }
  function settle() {
    for (
      let i = 0;
      i < 60 && state.phase === 'BATTLE' && state.battle?.phase.kind !== 'IDLE';
      i++
    ) {
      send({ type: 'TICK', dtMs: 250 });
    }
    if (!state.battle) throw new Error('Missing 1F battle');
    if (state.phase === 'BATTLE' && state.battle.phase.kind !== 'IDLE') {
      throw new Error('Opener did not settle within the replay budget.');
    }
    return state.battle;
  }
  return {
    scout,
    send,
    release,
    settle,
    turn(first: number, ...path: number[]) {
      release(first, ...path);
      return settle();
    },
    get battle() {
      if (!state.battle) throw new Error('Missing 1F battle');
      return state.battle;
    },
    events,
    get state() {
      return state;
    },
  };
}
