import { reduceRun } from '../../domain/run/run-reducer';
import type { RunConfig, RunState } from '../../domain/run/run-types';
import type { GameConfig } from '../../domain/types';

/** Both sides face the same floor. Discard all events and never dispatch from a preview. */
export function previewRosterSwap(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  unitId: string,
  activeSlotIndex: number,
) {
  const current =
    state.phase === 'DRAFT_REWARD'
      ? reduceRun(state, { type: 'PICK_DRAFT_UNIT', unitId }, runConfig, gameConfig).state
      : state;
  if (current.phase !== 'SCOUT') return null;

  const proposed = reduceRun(
    current,
    { type: 'SWAP_ROSTER_UNIT', activeSlotIndex, benchUnitId: unitId },
    runConfig,
    gameConfig,
  ).state;
  return proposed === current ? null : { current, proposed };
}
