import { reduceRun } from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';
import { game } from '../src/sim/campaign/campaign';
import { replay } from './replay-opener';

// Normal 4242 ENTRY loses on 90F. Keep the real heart recovery and later R/Q
// inputs separate from that policy, on the released and extended routes alike.
export function crossWave(scout: RunState, run: RunConfig) {
  const fight = replay(run, scout, game);
  const turns = [];
  for (const [slot, first, ...path] of [
    [null, 8, 9],
    [null, 13, 12],
    [3, 17, 16, 15],
    [0, 16, 15, 14, 13],
    [null, 1, 0],
    [null, 7, 13, 19],
    [null, 13, 19, 25],
  ] as const) {
    if (slot !== null) fight.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: slot });
    const turn = fight.turnAt(1000, first, ...path);
    turns.push([turn.player.hp, ...turn.encounter.enemies.map((e) => e.hp)]);
  }
  const pick = { type: 'PICK_EVOLUTION', unitId: 'proto-time-stopper', branch: 'A' } as const;
  const settled = fight.state;
  const { state: next } = reduceRun(settled, pick, run, game);
  return { record: { turns, pick }, settled, next };
}
