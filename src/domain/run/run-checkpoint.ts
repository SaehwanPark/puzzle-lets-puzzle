import type { GameConfig, PartyUnit } from '../types';
import { getUnitEvolutionBranch, isEvolutionBranchId } from './run-evolution';
import { roundRate } from './run-rewards';
import type { RunConfig, RunState } from './run-types';

/** A route exit ends the run. Only an actual transition into a new zone can be saved. */
function isZoneStart(run: RunConfig, index: number) {
  const from = run.floors[index - 1];
  const to = run.floors[index];
  return !!from?.zone && !!to?.zone && !from.exit && from.zone.index !== to.zone.index;
}

export function enteredZone(before: RunState, after: RunState, run: RunConfig) {
  return (
    after.phase === 'SCOUT' &&
    after.floorIndex === before.floorIndex + 1 &&
    isZoneStart(run, after.floorIndex) &&
    after.battle === null &&
    after.pendingDraftUnitIds.length === 0 &&
    after.pendingBonusOptions.length === 0
  );
}

function integer(n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
}

function record(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function ids(x: unknown): x is string[] {
  return (
    Array.isArray(x) && x.every((id) => typeof id === 'string') && new Set(x).size === x.length
  );
}

/** Accept only a settled SCOUT. Rebind IDs to the catalog without replaying any rewards. */
export function readZoneScout(raw: unknown, run: RunConfig, game: GameConfig): RunState | null {
  if (!record(raw)) return null;
  const {
    phase,
    battle,
    pendingDraftUnitIds,
    pendingBonusOptions,
    floorIndex,
    runSeed,
    draftRngState,
    playerHp,
    maxPlayerHp,
    lastBattleTurns,
    totalTurnsPlayed,
    lastFloorHealAmount,
    runModifiers,
    roster: rosterIds,
    activeUnitIds,
    benchUnitIds,
    leaderSlotIndex,
    restedUnitIds,
    unitCooldowns,
    evolvedUnits,
  } = raw;
  if (
    phase !== 'SCOUT' ||
    battle !== null ||
    !Array.isArray(pendingDraftUnitIds) ||
    pendingDraftUnitIds.length ||
    !Array.isArray(pendingBonusOptions) ||
    pendingBonusOptions.length ||
    !integer(floorIndex, 1, run.floors.length - 1) ||
    !isZoneStart(run, floorIndex) ||
    !integer(runSeed, 0, 0xffffffff) ||
    // Mulberry32 returns signed states. The initial draft seed is unsigned.
    !integer(draftRngState, -0x80000000, 0xffffffff) ||
    maxPlayerHp !== game.player.maxHp ||
    !integer(playerHp, 1, maxPlayerHp) ||
    !integer(lastBattleTurns, 1) ||
    !integer(totalTurnsPlayed, lastBattleTurns + floorIndex - 1) ||
    !integer(lastFloorHealAmount, 0, playerHp) ||
    !record(runModifiers)
  )
    return null;

  const past = run.floors.slice(0, floorIndex);
  const { atkBonusRate, bonusMaxHp } = runModifiers;
  const boost = run.bonusPool.find((o) => o.effect.kind === 'RUN_ATK_BOOST')?.effect;
  const slots = past.filter((f) => f.reward.kind === 'bonus_choice' && !f.serviceOffer).length;
  if (
    bonusMaxHp !== 0 ||
    typeof atkBonusRate !== 'number' ||
    boost?.kind !== 'RUN_ATK_BOOST' ||
    !Array.from({ length: slots + 1 }, (_, i) => roundRate(i * boost.rate)).includes(atkBonusRate)
  )
    return null;

  const pool = new Map([...run.unitPool, ...run.startingRoster].map((u) => [u.id, u]));
  const drafts = past.filter((f) => f.reward.kind === 'draft_3').length;
  if (
    !ids(rosterIds) ||
    !ids(activeUnitIds) ||
    !ids(benchUnitIds) ||
    !ids(restedUnitIds) ||
    rosterIds.length !== Math.min(run.startingRoster.length + drafts, pool.size) ||
    !run.startingRoster.every((unit, i) => unit.id === rosterIds[i]) ||
    activeUnitIds.length !== run.maxActiveUnits ||
    !integer(leaderSlotIndex, 0, activeUnitIds.length - 1) ||
    !record(unitCooldowns) ||
    !record(evolvedUnits)
  )
    return null;

  const lineup = [...activeUnitIds, ...benchUnitIds];
  const previousWasDraft =
    past.at(-1)?.reward.kind === 'draft_3' && run.startingRoster.length + drafts <= pool.size;
  const rested = previousWasDraft ? benchUnitIds.slice(0, -1) : benchUnitIds;
  if (
    lineup.length !== rosterIds.length ||
    !rosterIds.every((id) => lineup.includes(id)) ||
    rested.length !== restedUnitIds.length ||
    !rested.every((id, i) => restedUnitIds[i] === id) ||
    Object.keys(unitCooldowns).length !== rosterIds.length
  )
    return null;

  const evolutions = Object.entries(evolvedUnits);
  const choices = past.filter((f) => f.reward.kind === 'evolve_choice').length;
  if (evolutions.length !== Math.min(choices, rosterIds.length)) return null;
  const branches: Record<string, 'A' | 'B'> = {};
  for (const [id, branch] of evolutions) {
    if (
      !rosterIds.includes(id) ||
      !isEvolutionBranchId(branch) ||
      !getUnitEvolutionBranch(id, branch, run.evolutionCatalog)
    )
      return null;
    branches[id] = branch;
  }
  const roster: PartyUnit[] = [];
  const cooldowns: Record<string, number> = {};
  for (const id of rosterIds) {
    const unit = pool.get(id);
    if (!unit) return null;
    const cd = unitCooldowns[id];
    // The last battle may immediately precede a cooldown-changing evolution.
    const branch = branches[id];
    const patch = branch && getUnitEvolutionBranch(id, branch, run.evolutionCatalog)?.skillPatch;
    const max = Math.max(unit.skill.cooldownTurns, patch?.cooldownTurns ?? 0);
    if (!integer(cd, 0, max) || (run.benchRestPrecharge && benchUnitIds.includes(id) && cd !== 0))
      return null;
    cooldowns[id] = cd;
    roster.push(unit);
  }
  return {
    phase,
    battle,
    runSeed,
    draftRngState,
    floorIndex,
    roster,
    activeUnitIds,
    benchUnitIds,
    leaderSlotIndex,
    playerHp,
    maxPlayerHp,
    runModifiers: { atkBonusRate, bonusMaxHp },
    restedUnitIds,
    unitCooldowns: cooldowns,
    evolvedUnits: branches,
    pendingDraftUnitIds: [],
    pendingBonusOptions: [],
    lastFloorHealAmount,
    lastBattleTurns,
    totalTurnsPlayed,
  };
}
