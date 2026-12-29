import { nextInt } from '../rng';
import type { PartyUnit } from '../types';
import type { RunConfig, RunState, RunTransitionResult } from './run-types';

/**
 * Mixes run seed and floor index with a distinct salt from floor battle seeds
 * so draft RNG and board generation never correlate.
 */
export function deriveDraftSeed(runSeed: number, floorIndex: number): number {
  const mixed = Math.imul(runSeed ^ Math.imul(floorIndex + 1, 0x7f4a7c15), 0xc2b2ae35);
  return mixed >>> 0;
}

function drawOne(
  pool: PartyUnit[],
  rngState: number,
): { readonly unit: PartyUnit | undefined; readonly nextRngState: number } {
  if (pool.length === 0) return { unit: undefined, nextRngState: rngState };
  const step = nextInt(rngState, pool.length);
  const picked = pool.splice(step.value, 1)[0];
  return { unit: picked, nextRngState: step.nextState };
}

function shuffleIds(
  ids: readonly string[],
  initialRngState: number,
): { readonly unitIds: readonly string[]; readonly nextRngState: number } {
  const out = [...ids];
  let rngState = initialRngState;
  for (let i = out.length - 1; i > 0; i -= 1) {
    const step = nextInt(rngState, i + 1);
    rngState = step.nextState;
    const tmp = out[i];
    const swap = out[step.value];
    if (tmp !== undefined && swap !== undefined) {
      out[i] = swap;
      out[step.value] = tmp;
    }
  }
  return { unitIds: out, nextRngState: rngState };
}

/**
 * Deterministically picks up to draftChoiceCount unique unowned units from unitPool.
 * Guarantees up to 1 unit from each available role axis ('offense_engine', 'counter_survival',
 * 'control_utility') so drafts remain balanced across roles [PROVISIONAL].
 */
export function rollDraftCandidates(
  state: Pick<RunState, 'runSeed' | 'floorIndex' | 'roster'>,
  runConfig: Pick<RunConfig, 'unitPool' | 'draftChoiceCount'>,
): { readonly unitIds: readonly string[]; readonly nextRngState: number } {
  const ownedIds = new Set(state.roster.map((u) => u.id));
  const seenPoolIds = new Set<string>();
  const offensePool: PartyUnit[] = [];
  const counterPool: PartyUnit[] = [];
  const controlPool: PartyUnit[] = [];
  const untaggedPool: PartyUnit[] = [];

  for (const unit of runConfig.unitPool) {
    if (ownedIds.has(unit.id) || seenPoolIds.has(unit.id)) continue;
    seenPoolIds.add(unit.id);
    if (unit.roleTag === 'offense_engine') {
      offensePool.push(unit);
    } else if (unit.roleTag === 'counter_survival') {
      counterPool.push(unit);
    } else if (unit.roleTag === 'control_utility') {
      controlPool.push(unit);
    } else {
      untaggedPool.push(unit);
    }
  }

  const targetCount = Math.max(0, Math.floor(runConfig.draftChoiceCount));
  let rngState = deriveDraftSeed(state.runSeed, state.floorIndex);
  const pickedIds: string[] = [];

  const rolePools = [offensePool, counterPool, controlPool];
  for (const pool of rolePools) {
    if (pickedIds.length >= targetCount) break;
    if (pool.length === 0) continue;
    const pick = drawOne(pool, rngState);
    rngState = pick.nextRngState;
    if (pick.unit) pickedIds.push(pick.unit.id);
  }

  const remaining = [...offensePool, ...counterPool, ...controlPool, ...untaggedPool];
  while (pickedIds.length < targetCount && remaining.length > 0) {
    const extra = drawOne(remaining, rngState);
    rngState = extra.nextRngState;
    if (extra.unit) pickedIds.push(extra.unit.id);
  }

  return shuffleIds(pickedIds, rngState);
}

export function resolveDraftCandidateUnits(
  candidateIds: readonly string[],
  unitPool: readonly PartyUnit[],
): readonly PartyUnit[] {
  const byId = new Map(unitPool.map((u) => [u.id, u]));
  const result: PartyUnit[] = [];
  for (const id of candidateIds) {
    const unit = byId.get(id);
    if (unit) result.push(unit);
  }
  return result;
}

export function handlePickDraftUnit(
  state: RunState,
  unitId: string,
  runConfig: RunConfig,
): RunTransitionResult {
  if (state.phase !== 'DRAFT_REWARD') {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (!state.pendingDraftUnitIds.includes(unitId)) {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (state.roster.some((u) => u.id === unitId)) {
    return { state, runEvents: [], battleEvents: [] };
  }
  const pickedUnit = runConfig.unitPool.find((u) => u.id === unitId);
  if (!pickedUnit) {
    return { state, runEvents: [], battleEvents: [] };
  }

  const floorNumber = runConfig.floors[state.floorIndex]?.floorNumber ?? state.floorIndex + 1;
  const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);
  const nextCooldowns: Record<string, number> = {
    ...state.unitCooldowns,
    [pickedUnit.id]: 0,
  };

  return {
    state: {
      ...state,
      phase: 'SCOUT',
      floorIndex: nextFloorIndex,
      roster: [...state.roster, pickedUnit],
      benchUnitIds: [...state.benchUnitIds, pickedUnit.id],
      unitCooldowns: nextCooldowns,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      battle: null,
    },
    runEvents: [{ type: 'DRAFT_UNIT_PICKED', floorNumber, unitId: pickedUnit.id }],
    battleEvents: [],
  };
}

export function handleSkipDraft(state: RunState, runConfig: RunConfig): RunTransitionResult {
  if (state.phase !== 'DRAFT_REWARD' || !runConfig.allowDraftSkip) {
    return { state, runEvents: [], battleEvents: [] };
  }
  const floorNumber = runConfig.floors[state.floorIndex]?.floorNumber ?? state.floorIndex + 1;
  const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);

  return {
    state: {
      ...state,
      phase: 'SCOUT',
      floorIndex: nextFloorIndex,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      battle: null,
    },
    runEvents: [{ type: 'DRAFT_SKIPPED', floorNumber }],
    battleEvents: [],
  };
}
