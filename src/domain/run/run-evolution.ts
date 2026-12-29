import type {
  Attribute,
  LeaderSkillDef,
  LeaderTier,
  PartyUnit,
  SkillEffect,
  UnitRoleTag,
  UnitSkillDef,
} from '../types';
import type { RunConfig, RunState, RunTransitionResult } from './run-types';

/**
 * [PROVISIONAL / Gemini 제안] Slice 3d unit evolution branching contracts.
 * Evolutions are pure data patches layered onto base PartyUnit definitions using
 * existing combat leader tiers and skill primitives only (zero combat core changes).
 */
export type EvolutionBranchId = 'A' | 'B';

export interface LeaderSkillPatch {
  readonly id?: string;
  readonly name?: string;
  readonly summary?: string;
  readonly bonusMoveTimeMs?: number;
  readonly rotateCooldownOverrideMs?: number;
  readonly tiers?: readonly LeaderTier[];
}

export interface UnitSkillPatch {
  readonly name?: string;
  readonly shortLabel?: string;
  readonly description?: string;
  readonly cooldownTurns?: number;
  readonly effect?: SkillEffect;
}

export interface UnitEvolutionBranchDef {
  readonly branch: EvolutionBranchId;
  readonly title: string;
  readonly tagline: string;
  readonly subAttrPatch?: Attribute | null;
  readonly baseAtkDelta?: number;
  readonly baseRcvDelta?: number;
  readonly roleTagPatch?: UnitRoleTag;
  readonly addedRoleTags?: readonly string[];
  readonly leaderPatch?: LeaderSkillPatch;
  readonly skillPatch?: UnitSkillPatch;
}

export interface UnitEvolutionDef {
  readonly unitId: string;
  readonly A: UnitEvolutionBranchDef;
  readonly B: UnitEvolutionBranchDef;
}

export type UnitEvolutionCatalog = Readonly<Record<string, UnitEvolutionDef>>;

export function isEvolutionBranchId(value: unknown): value is EvolutionBranchId {
  return value === 'A' || value === 'B';
}

function hasOwnUnitKey<T>(record: Readonly<Record<string, T>>, unitId: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, unitId);
}

export function getUnitEvolutionDef(
  unitId: string,
  catalog?: UnitEvolutionCatalog,
): UnitEvolutionDef | null {
  if (!catalog || !hasOwnUnitKey(catalog, unitId)) return null;
  return catalog[unitId] ?? null;
}

export function getUnitEvolutionBranch(
  unitId: string,
  branch: EvolutionBranchId,
  catalog?: UnitEvolutionCatalog,
): UnitEvolutionBranchDef | null {
  const def = getUnitEvolutionDef(unitId, catalog);
  if (!def) return null;
  return branch === 'A' ? def.A : def.B;
}

export function getEligibleEvolutionUnitIds(
  state: Pick<RunState, 'roster' | 'evolvedUnits'>,
  catalog?: UnitEvolutionCatalog,
): readonly string[] {
  if (!catalog) return [];
  const eligible: string[] = [];
  const seen = new Set<string>();
  for (const unit of state.roster) {
    if (seen.has(unit.id)) continue;
    seen.add(unit.id);
    if (hasOwnUnitKey(state.evolvedUnits, unit.id)) continue;
    if (!hasOwnUnitKey(catalog, unit.id)) continue;
    eligible.push(unit.id);
  }
  return eligible;
}

function cloneLeaderTier(tier: LeaderTier): LeaderTier {
  return { ...tier };
}

function patchLeaderSkill(
  baseLeader: LeaderSkillDef | undefined,
  patch: LeaderSkillPatch | undefined,
): LeaderSkillDef | undefined {
  if (!patch) return baseLeader;
  if (!baseLeader) {
    if (!patch.id || !patch.name || !patch.summary || !patch.tiers) {
      return undefined;
    }
    const nextCooldown = patch.rotateCooldownOverrideMs;
    return {
      id: patch.id,
      name: patch.name,
      summary: patch.summary,
      bonusMoveTimeMs: patch.bonusMoveTimeMs ?? 0,
      ...(nextCooldown !== undefined ? { rotateCooldownOverrideMs: nextCooldown } : {}),
      tiers: patch.tiers.map(cloneLeaderTier),
    };
  }
  const nextCooldown = patch.rotateCooldownOverrideMs ?? baseLeader.rotateCooldownOverrideMs;
  return {
    id: patch.id ?? baseLeader.id,
    name: patch.name ?? baseLeader.name,
    summary: patch.summary ?? baseLeader.summary,
    bonusMoveTimeMs: patch.bonusMoveTimeMs ?? baseLeader.bonusMoveTimeMs,
    ...(nextCooldown !== undefined ? { rotateCooldownOverrideMs: nextCooldown } : {}),
    tiers: patch.tiers ? patch.tiers.map(cloneLeaderTier) : baseLeader.tiers.map(cloneLeaderTier),
  };
}

function patchUnitSkill(baseSkill: UnitSkillDef, patch: UnitSkillPatch | undefined): UnitSkillDef {
  if (!patch) return { ...baseSkill, effect: { ...baseSkill.effect } };
  return {
    keyLabel: baseSkill.keyLabel,
    name: patch.name ?? baseSkill.name,
    shortLabel: patch.shortLabel ?? baseSkill.shortLabel,
    description: patch.description ?? baseSkill.description,
    cooldownTurns: patch.cooldownTurns ?? baseSkill.cooldownTurns,
    effect: patch.effect ? { ...patch.effect } : { ...baseSkill.effect },
  };
}

/**
 * Purely derives the evolved PartyUnit for a given branch without mutating baseUnit
 * or the catalog entry. Returns baseUnit unchanged if branch/evolution data is absent.
 */
export function resolveEvolvedUnit(
  baseUnit: PartyUnit,
  branch: EvolutionBranchId | null | undefined,
  catalog?: UnitEvolutionCatalog,
): PartyUnit {
  if (!branch || !isEvolutionBranchId(branch)) return baseUnit;
  const branchDef = getUnitEvolutionBranch(baseUnit.id, branch, catalog);
  if (!branchDef) return baseUnit;

  const nextSubAttr =
    branchDef.subAttrPatch !== undefined ? branchDef.subAttrPatch : baseUnit.subAttr;
  const nextAtk = Math.max(1, baseUnit.baseAtk + (branchDef.baseAtkDelta ?? 0));
  const nextRcv = Math.max(0, baseUnit.baseRcv + (branchDef.baseRcvDelta ?? 0));
  const nextRoleTag = branchDef.roleTagPatch ?? baseUnit.roleTag;
  const nextLeader = patchLeaderSkill(baseUnit.leaderSkill, branchDef.leaderPatch);
  const nextSkill = patchUnitSkill(baseUnit.skill, branchDef.skillPatch);

  return {
    id: baseUnit.id,
    slotIndex: baseUnit.slotIndex,
    name: branchDef.title,
    mainAttr: baseUnit.mainAttr,
    subAttr: nextSubAttr,
    baseAtk: nextAtk,
    baseRcv: nextRcv,
    skill: nextSkill,
    ...(nextLeader !== undefined ? { leaderSkill: nextLeader } : {}),
    ...(nextRoleTag !== undefined ? { roleTag: nextRoleTag } : {}),
  };
}

export function resolveEvolvedRoster(
  roster: readonly PartyUnit[],
  evolvedUnits: Readonly<Record<string, EvolutionBranchId>>,
  catalog?: UnitEvolutionCatalog,
): readonly PartyUnit[] {
  return roster.map((unit) => {
    const branch = hasOwnUnitKey(evolvedUnits, unit.id) ? evolvedUnits[unit.id] : undefined;
    return resolveEvolvedUnit(unit, branch, catalog);
  });
}

export function handlePickEvolution(
  state: RunState,
  unitId: string,
  branch: EvolutionBranchId,
  runConfig: RunConfig,
): RunTransitionResult {
  if (state.phase !== 'EVOLVE_REWARD') {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (!isEvolutionBranchId(branch)) {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (!state.roster.some((unit) => unit.id === unitId)) {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (hasOwnUnitKey(state.evolvedUnits, unitId)) {
    return { state, runEvents: [], battleEvents: [] };
  }
  const branchDef = getUnitEvolutionBranch(unitId, branch, runConfig.evolutionCatalog);
  if (!branchDef) {
    return { state, runEvents: [], battleEvents: [] };
  }

  const floorNumber = runConfig.floors[state.floorIndex]?.floorNumber ?? state.floorIndex + 1;
  const isFinalFloor = state.floorIndex >= runConfig.floors.length - 1;
  const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);
  const nextEvolved: Record<string, EvolutionBranchId> = {
    ...state.evolvedUnits,
    [unitId]: branch,
  };
  const evolvedEvent = {
    type: 'UNIT_EVOLVED' as const,
    floorNumber,
    unitId,
    branch,
    evolvedTitle: branchDef.title,
  };

  if (isFinalFloor) {
    return {
      state: {
        ...state,
        phase: 'RUN_VICTORY',
        floorIndex: state.floorIndex,
        evolvedUnits: nextEvolved,
        pendingDraftUnitIds: [],
        pendingBonusOptions: [],
        lastFloorHealAmount: 0,
        battle: null,
      },
      runEvents: [
        evolvedEvent,
        { type: 'RUN_WON', totalTurns: state.totalTurnsPlayed, playerHp: state.playerHp },
      ],
      battleEvents: [],
    };
  }

  return {
    state: {
      ...state,
      phase: 'SCOUT',
      floorIndex: nextFloorIndex,
      evolvedUnits: nextEvolved,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      battle: null,
    },
    runEvents: [evolvedEvent],
    battleEvents: [],
  };
}
