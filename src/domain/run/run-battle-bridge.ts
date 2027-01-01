import { createInitialState } from '../reducer';
import type { EnemyPresetConfig, GameConfig, GameState, PartyUnit } from '../types';
import { resolveEvolvedUnit } from './run-evolution';
import type {
  FloorDef,
  FloorScoutPreview,
  HazardSummaryKind,
  RunConfig,
  RunState,
  UpcomingBossPreview,
} from './run-types';

export const RUN_PARTY_PRESET_ID = 'run-active';

export function deriveFloorSeed(runSeed: number, floorIndex: number): number {
  const mixed = Math.imul(runSeed ^ Math.imul(floorIndex + 1, 0x9e3779b1), 0x85ebca6b);
  return mixed >>> 0;
}

export function resolveRunActiveUnits(
  state: Pick<RunState, 'roster' | 'activeUnitIds'> &
    Partial<Pick<RunState, 'runModifiers' | 'evolvedUnits'>>,
  runConfig: Pick<RunConfig, 'skillKeyLabels'> & Partial<Pick<RunConfig, 'evolutionCatalog'>>,
): readonly PartyUnit[] {
  const rosterById = new Map(state.roster.map((unit) => [unit.id, unit]));
  const atkBonusRate = Math.max(0, state.runModifiers?.atkBonusRate ?? 0);
  const result: PartyUnit[] = [];

  for (let i = 0; i < state.activeUnitIds.length; i += 1) {
    const id = state.activeUnitIds[i];
    if (id === undefined) continue;
    const baseUnit = rosterById.get(id);
    if (!baseUnit) continue;
    const branch =
      state.evolvedUnits && Object.prototype.hasOwnProperty.call(state.evolvedUnits, id)
        ? state.evolvedUnits[id]
        : undefined;
    const unit = resolveEvolvedUnit(baseUnit, branch, runConfig.evolutionCatalog);
    const keyLabel = runConfig.skillKeyLabels[i] ?? unit.skill.keyLabel;
    const boostedAtk =
      atkBonusRate > 0 ? Math.round(unit.baseAtk * (1 + atkBonusRate)) : unit.baseAtk;
    result.push({
      ...unit,
      slotIndex: i,
      baseAtk: boostedAtk,
      skill: {
        ...unit.skill,
        keyLabel,
      },
    });
  }
  return result;
}

export function resolveRunBenchUnits(
  state: Pick<RunState, 'roster' | 'benchUnitIds'> & Partial<Pick<RunState, 'evolvedUnits'>>,
  runConfig?: Partial<Pick<RunConfig, 'evolutionCatalog'>>,
): readonly PartyUnit[] {
  const rosterById = new Map(state.roster.map((unit) => [unit.id, unit]));
  const result: PartyUnit[] = [];
  for (const id of state.benchUnitIds) {
    const baseUnit = rosterById.get(id);
    if (!baseUnit) continue;
    const branch =
      state.evolvedUnits && Object.prototype.hasOwnProperty.call(state.evolvedUnits, id)
        ? state.evolvedUnits[id]
        : undefined;
    result.push(resolveEvolvedUnit(baseUnit, branch, runConfig?.evolutionCatalog));
  }
  return result;
}

export function resolveFloorEnemyPreset(
  floor: FloorDef,
  gameConfig: GameConfig,
): EnemyPresetConfig {
  if (floor.encounter) return floor.encounter.enemies[0].preset;
  const base =
    gameConfig.enemyPresets.find((p) => p.id === floor.enemyPresetId) ?? gameConfig.enemyPresets[0];
  if (!base) {
    return {
      id: floor.id,
      label: floor.title,
      name: floor.enemyNameOverride ?? floor.title,
      attr: floor.enemyAttrOverride ?? 'wood',
      maxHp: floor.enemyMaxHp,
      defense: 20,
      attackIntervalTurns: 2,
      attackDamage: 18,
      gimmicks: floor.enemyGimmicksOverride
        ? floor.enemyGimmicksOverride.map((g) => ({ ...g }))
        : [],
    };
  }
  return {
    ...base,
    name: floor.enemyNameOverride ?? base.name,
    attr: floor.enemyAttrOverride ?? base.attr,
    maxHp: floor.enemyMaxHp,
    gimmicks: floor.enemyGimmicksOverride
      ? floor.enemyGimmicksOverride.map((g) => ({ ...g }))
      : base.gimmicks.map((g) => ({ ...g })),
    ...(floor.initialHazardsOverride !== undefined
      ? { initialHazards: floor.initialHazardsOverride.map((h) => ({ ...h })) }
      : {}),
    ...(floor.initialTelegraphsOverride !== undefined
      ? { initialTelegraphs: floor.initialTelegraphsOverride.map((t) => ({ ...t })) }
      : {}),
    ...(floor.hazardScriptOverride !== undefined
      ? { hazardScript: floor.hazardScriptOverride.map((s) => ({ ...s })) }
      : {}),
    ...(floor.phaseTransitionOverride !== undefined
      ? { phaseTransition: floor.phaseTransitionOverride }
      : {}),
  };
}

export function getCurrentFloor(
  runState: Pick<RunState, 'floorIndex'>,
  runConfig: RunConfig,
): FloorDef {
  const floor = runConfig.floors[runState.floorIndex] ?? runConfig.floors[0];
  if (!floor) {
    throw new Error('RunConfig must define at least one floor.');
  }
  return floor;
}

/**
 * Builds a scoped GameConfig for the current run floor with runModifiers injected
 * into unit stats without touching combat domain reducers.
 */
export function buildFloorBattleConfig(
  state: Pick<RunState, 'roster' | 'activeUnitIds' | 'floorIndex' | 'runModifiers'> &
    Partial<Pick<RunState, 'evolvedUnits'>>,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): GameConfig {
  const activeUnits = resolveRunActiveUnits(state, runConfig);
  const floor = getCurrentFloor(state, runConfig);
  const floorEnemy = resolveFloorEnemyPreset(floor, gameConfig);

  return {
    ...gameConfig,
    party: activeUnits,
    partyPresets: [{ id: RUN_PARTY_PRESET_ID, label: '출전', units: activeUnits }],
    defaultPartyPresetId: RUN_PARTY_PRESET_ID,
    enemyPresets: [floorEnemy],
    defaultEnemyPresetId: floorEnemy.id,
    player: {
      maxHp: Math.max(1, gameConfig.player.maxHp + state.runModifiers.bonusMaxHp),
    },
  };
}

export function runSkillStatus(
  state: Pick<RunState, 'restedUnitIds' | 'unitCooldowns'>,
  benchRestPrecharge: boolean,
  unitId: string,
) {
  const rested = benchRestPrecharge && state.restedUnitIds.includes(unitId);
  const remainingCooldown = rested ? 0 : Math.max(0, state.unitCooldowns[unitId] ?? 0);
  return { rested, remainingCooldown };
}

export function buildFloorBattleState(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): GameState {
  const floor = getCurrentFloor(state, runConfig);
  const floorSeed = deriveFloorSeed(state.runSeed, state.floorIndex);
  const battleConfig = buildFloorBattleConfig(state, runConfig, gameConfig);
  const activeUnits = resolveRunActiveUnits(state, runConfig);
  const clampedLeaderSlot =
    state.leaderSlotIndex >= 0 && state.leaderSlotIndex < activeUnits.length
      ? state.leaderSlotIndex
      : 0;
  const initialBattle = createInitialState(
    battleConfig,
    floorSeed,
    floor.encounter ?? floor.enemyPresetId,
    RUN_PARTY_PRESET_ID,
    clampedLeaderSlot,
  );
  const carriedHp = Math.max(1, Math.min(state.maxPlayerHp, state.playerHp));

  const skills = activeUnits.map((unit, slotIndex) => ({
    slotIndex,
    remainingCooldown: runSkillStatus(state, runConfig.benchRestPrecharge, unit.id)
      .remainingCooldown,
  }));

  return {
    ...initialBattle,
    player: {
      hp: carriedHp,
      maxHp: state.maxPlayerHp,
    },
    skills,
  };
}

/**
 * Pure selector producing the exact enemy, gimmicks, initial board, hazards, and telegraphs
 * that START_FLOOR_BATTLE will instantiate.
 */
export function createFloorScoutPreview(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): FloorScoutPreview {
  const floor = getCurrentFloor(state, runConfig);
  const floorSeed = deriveFloorSeed(state.runSeed, state.floorIndex);
  const enemyPreset = resolveFloorEnemyPreset(floor, gameConfig);
  const battle = buildFloorBattleState(state, runConfig, gameConfig);

  return {
    floor,
    floorSeed,
    enemyPreset,
    encounter: battle.encounter,
    board: battle.board,
    hazards: battle.hazards,
    telegraphedHazards: battle.telegraphedHazards,
  };
}

/**
 * Returns the 1-based zone index for a given floor number (default 5 floors per zone).
 */
export function getZoneIndex(floorNumber: number, floorsPerZone = 5): number {
  if (floorsPerZone <= 0) return 1;
  return Math.max(1, Math.floor((floorNumber - 1) / floorsPerZone) + 1);
}

/** Only legacy floors without zone metadata use the old five-floor groups. */
export function floorZoneIndex(floor: FloorDef): number {
  return floor.zone?.index ?? getZoneIndex(floor.floorNumber);
}

function collectHazardKinds(enemyPreset: EnemyPresetConfig): readonly HazardSummaryKind[] {
  const kinds = new Set<HazardSummaryKind>();
  for (const h of enemyPreset.initialHazards ?? []) {
    kinds.add(h.kind);
  }
  for (const tg of enemyPreset.initialTelegraphs ?? []) {
    kinds.add(tg.hazard.kind);
  }
  for (const h of enemyPreset.hazardScript ?? []) {
    kinds.add(h.kind);
  }
  for (const h of enemyPreset.phaseTransition?.hazardSpecs ?? []) {
    kinds.add(h.kind);
  }
  for (const tg of enemyPreset.phaseTransition?.telegraphSpecs ?? []) {
    kinds.add(tg.hazard.kind);
  }
  for (const h of enemyPreset.phaseTransition?.hazardScriptReplace ?? []) {
    kinds.add(h.kind);
  }
  return [...kinds];
}

/**
 * Returns the upcoming boss summary when the player is 1 or 2 floors before a boss floor.
 * Returns null on boss floors themselves and on floors outside the 2-floor warning window.
 */
export function getUpcomingBossPreview(
  floorIndex: number,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): UpcomingBossPreview | null {
  for (let offset = 1; offset <= 2; offset += 1) {
    const candidateIdx = floorIndex + offset;
    const candidate = runConfig.floors[candidateIdx];
    if (!candidate) break;
    if (candidate.badge === 'boss') {
      const enemyPreset = resolveFloorEnemyPreset(candidate, gameConfig);
      const pt = enemyPreset.phaseTransition;
      return {
        floor: candidate,
        enemyPreset,
        floorsRemaining: offset === 1 ? 1 : 2,
        hazardKinds: collectHazardKinds(enemyPreset),
        ...(pt !== undefined ? { phaseShiftThresholdRatio: pt.hpRatioThreshold } : {}),
        ...(pt?.attrChange !== undefined ? { phaseShiftAttr: pt.attrChange } : {}),
      };
    }
  }
  return null;
}
