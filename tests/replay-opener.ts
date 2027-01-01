import { PROVISIONAL_CONFIG as config } from '../src/config';
import { createInitialRunState, reduceRun } from '../src/domain/run/run-reducer';
import type { RunConfig, RunEvent, RunIntent, RunState } from '../src/domain/run/run-types';
import type { ControlIntent, DomainEvent } from '../src/domain/types';

// Default 5×6 board, cell IDs 0–29, real run intents and fixed pointer cadence.
export function replay(
  run: RunConfig,
  scout = createInitialRunState(run, config, 4242),
  rules = config,
) {
  let state = reduceRun(scout, { type: 'START_FLOOR_BATTLE' }, run, rules).state;
  const events: (DomainEvent | RunEvent)[] = [];
  // A single eligible service option is paid immediately and advances to SCOUT.
  let cleared: RunState['battle'];
  function dispatch(intent: RunIntent) {
    const result = reduceRun(state, intent, run, rules);
    state = result.state;
    cleared = result.clearedBattle ?? null;
    events.push(...result.battleEvents, ...result.runEvents);
  }
  function send(intent: ControlIntent) {
    dispatch({ type: 'BATTLE_INTENT', intent });
  }
  function releaseAt(stepMs: number, first: number, ...path: number[]) {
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
      send({ type: 'TICK', dtMs: stepMs });
    }
    send({ type: 'GRAB_OR_RELEASE', at: at(path.at(-1) ?? first) });
  }
  function release(first: number, ...path: number[]) {
    releaseAt(120, first, ...path);
  }
  function settle() {
    for (
      let i = 0;
      i < 60 && state.phase === 'BATTLE' && state.battle?.phase.kind !== 'IDLE';
      i++
    ) {
      send({ type: 'TICK', dtMs: 250 });
    }
    const battle = state.battle ?? cleared;
    if (!battle) throw new Error('Missing battle');
    if (state.phase === 'BATTLE' && battle.phase.kind !== 'IDLE') {
      throw new Error('Opener did not settle within the replay budget.');
    }
    return battle;
  }
  return {
    scout,
    dispatch,
    send,
    release,
    releaseAt,
    settle,
    turnAt(stepMs: number, first: number, ...path: number[]) {
      releaseAt(stepMs, first, ...path);
      return settle();
    },
    turn(first: number, ...path: number[]) {
      release(first, ...path);
      return settle();
    },
    get battle() {
      if (!state.battle) throw new Error('Missing battle');
      return state.battle;
    },
    events,
    get state() {
      return state;
    },
  };
}
