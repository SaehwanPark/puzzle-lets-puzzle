import type { EvolutionBranchId } from '../../domain/run/run-evolution';
import { reduceRun } from '../../domain/run/run-reducer';
import type { RunConfig, RunState } from '../../domain/run/run-types';
import type { GameConfig } from '../../domain/types';

export type DeckChoice =
  | { kind: 'roster'; unitId: string; slot: number }
  | { kind: 'leader'; slot: number }
  | { kind: 'evolution'; unitId: string; trialSlot?: number };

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

/** A crown moves within the same party. Evolution alternatives both start AFTER floor healing. */
export function projectDeckChoice(
  state: RunState,
  run: RunConfig,
  config: GameConfig,
  choice: DeckChoice,
) {
  switch (choice.kind) {
    case 'roster': {
      const pair = previewRosterSwap(state, run, config, choice.unitId, choice.slot);
      if (!pair) return null;
      return { ...pair, leftId: pair.current.activeUnitIds[choice.slot], rightId: choice.unitId };
    }
    case 'leader': {
      const intent = { type: 'SELECT_RUN_LEADER', slotIndex: choice.slot } as const;
      const proposed = reduceRun(state, intent, run, config).state;
      if (proposed === state) return null;
      return {
        current: state,
        proposed,
        leftId: state.activeUnitIds[state.leaderSlotIndex],
        rightId: proposed.activeUnitIds[proposed.leaderSlotIndex],
      };
    }
    case 'evolution': {
      const { unitId, trialSlot } = choice;
      const evolve = (branch: EvolutionBranchId) => {
        const next = reduceRun(
          state,
          { type: 'PICK_EVOLUTION', unitId, branch },
          run,
          config,
        ).state;
        if (next === state || next.phase !== 'SCOUT') return null;
        // For a benched unit, trying a slot on both sides is a separate, uncommitted action.
        if (trialSlot === undefined) return next;
        return previewRosterSwap(next, run, config, unitId, trialSlot)?.proposed ?? null;
      };
      const current = evolve('A');
      const proposed = evolve('B');
      if (!current || !proposed) return null;
      return { current, proposed, leftId: unitId, rightId: unitId };
    }
  }
}
