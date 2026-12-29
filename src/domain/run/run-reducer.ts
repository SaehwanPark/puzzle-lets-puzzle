import { createInitialState, reduce } from '../reducer';
import type { EnemyPresetConfig, GameConfig, GameState, PartyUnit } from '../types';
import type {
  FloorDef,
  FloorScoutPreview,
  RunConfig,
  RunEvent,
  RunIntent,
  RunState,
  RunTransitionResult,
} from './run-types';

export const RUN_PARTY_PRESET_ID = 'run-active';

export function deriveFloorSeed(runSeed: number, floorIndex: number): number {
  const mixed = Math.imul(runSeed ^ Math.imul(floorIndex + 1, 0x9e3779b1), 0x85ebca6b);
  return mixed >>> 0;
}

export function resolveRunActiveUnits(
  state: Pick<RunState, 'roster' | 'activeUnitIds'>,
  runConfig: Pick<RunConfig, 'skillKeyLabels'>,
): readonly PartyUnit[] {
  const rosterById = new Map(state.roster.map((unit) => [unit.id, unit]));
  const result: PartyUnit[] = [];
  for (let i = 0; i < state.activeUnitIds.length; i += 1) {
    const id = state.activeUnitIds[i];
    if (id === undefined) continue;
    const unit = rosterById.get(id);
    if (!unit) continue;
    const keyLabel = runConfig.skillKeyLabels[i] ?? unit.skill.keyLabel;
    result.push({
      ...unit,
      slotIndex: i,
      skill: {
        ...unit.skill,
        keyLabel,
      },
    });
  }
  return result;
}

export function resolveRunBenchUnits(
  state: Pick<RunState, 'roster' | 'benchUnitIds'>,
): readonly PartyUnit[] {
  const rosterById = new Map(state.roster.map((unit) => [unit.id, unit]));
  const result: PartyUnit[] = [];
  for (const id of state.benchUnitIds) {
    const unit = rosterById.get(id);
    if (unit) result.push(unit);
  }
  return result;
}

export function resolveFloorEnemyPreset(
  floor: FloorDef,
  gameConfig: GameConfig,
): EnemyPresetConfig {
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
 * Builds a scoped GameConfig for the current run floor without modifying combat domain code.
 */
export function buildFloorBattleConfig(
  state: Pick<RunState, 'roster' | 'activeUnitIds' | 'floorIndex'>,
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
  };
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
    floor.enemyPresetId,
    RUN_PARTY_PRESET_ID,
    clampedLeaderSlot,
  );
  const carriedHp = Math.max(1, Math.min(state.maxPlayerHp, state.playerHp));

  const skills = activeUnits.map((unit, slotIndex) => {
    const isRested = runConfig.benchRestPrecharge && state.restedUnitIds.includes(unit.id);
    const carriedCd = isRested ? 0 : Math.max(0, state.unitCooldowns[unit.id] ?? 0);
    return {
      slotIndex,
      remainingCooldown: carriedCd,
    };
  });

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
    board: battle.board,
    hazards: battle.hazards,
    telegraphedHazards: battle.telegraphedHazards,
  };
}

export function createInitialRunState(
  runConfig: RunConfig,
  gameConfig: GameConfig,
  seed: number,
): RunState {
  const roster = runConfig.startingRoster;
  const rosterIds = new Set(roster.map((unit) => unit.id));
  const activeSet = new Set<string>();
  const activeUnitIds: string[] = [];

  for (const id of runConfig.startingActiveUnitIds) {
    if (activeUnitIds.length >= runConfig.maxActiveUnits) break;
    if (!rosterIds.has(id) || activeSet.has(id)) continue;
    activeSet.add(id);
    activeUnitIds.push(id);
  }
  for (const unit of roster) {
    if (activeUnitIds.length >= runConfig.maxActiveUnits) break;
    if (activeSet.has(unit.id)) continue;
    activeSet.add(unit.id);
    activeUnitIds.push(unit.id);
  }

  const benchUnitIds = roster.map((unit) => unit.id).filter((id) => !activeSet.has(id));

  const initialLeader =
    gameConfig.initialLeaderSlotIndex >= 0 &&
    gameConfig.initialLeaderSlotIndex < activeUnitIds.length
      ? gameConfig.initialLeaderSlotIndex
      : 0;

  return {
    phase: 'SCOUT',
    runSeed: seed >>> 0,
    floorIndex: 0,
    roster,
    activeUnitIds,
    benchUnitIds,
    leaderSlotIndex: initialLeader,
    playerHp: gameConfig.player.maxHp,
    maxPlayerHp: gameConfig.player.maxHp,
    restedUnitIds: [],
    unitCooldowns: {},
    lastFloorHealAmount: 0,
    lastBattleTurns: 0,
    totalTurnsPlayed: 0,
    battle: null,
  };
}

function handleSwapRosterUnit(
  state: RunState,
  activeSlotIndex: number,
  benchUnitId: string,
): RunTransitionResult {
  if (state.phase !== 'SCOUT') {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (
    !Number.isInteger(activeSlotIndex) ||
    activeSlotIndex < 0 ||
    activeSlotIndex >= state.activeUnitIds.length
  ) {
    return { state, runEvents: [], battleEvents: [] };
  }
  const benchIndex = state.benchUnitIds.indexOf(benchUnitId);
  const outgoingUnitId = state.activeUnitIds[activeSlotIndex];
  if (benchIndex === -1 || outgoingUnitId === undefined) {
    return { state, runEvents: [], battleEvents: [] };
  }

  const nextActive = [...state.activeUnitIds];
  nextActive[activeSlotIndex] = benchUnitId;

  const nextBench = [...state.benchUnitIds];
  nextBench[benchIndex] = outgoingUnitId;

  const nextLeaderSlot =
    state.leaderSlotIndex >= 0 && state.leaderSlotIndex < nextActive.length
      ? state.leaderSlotIndex
      : 0;

  const runEvents: RunEvent[] = [
    {
      type: 'ROSTER_SWAPPED',
      activeSlotIndex,
      outgoingUnitId,
      incomingUnitId: benchUnitId,
    },
  ];

  return {
    state: {
      ...state,
      activeUnitIds: nextActive,
      benchUnitIds: nextBench,
      leaderSlotIndex: nextLeaderSlot,
    },
    runEvents,
    battleEvents: [],
  };
}

function handleSelectRunLeader(
  state: RunState,
  slotIndex: number,
  gameConfig: GameConfig,
): RunTransitionResult {
  if (state.phase !== 'SCOUT') {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (gameConfig.leaderPolicy.kind !== 'SELECTABLE_SLOT') {
    return { state, runEvents: [], battleEvents: [] };
  }
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= state.activeUnitIds.length) {
    return { state, runEvents: [], battleEvents: [] };
  }
  const unitId = state.activeUnitIds[slotIndex];
  if (unitId === undefined || state.leaderSlotIndex === slotIndex) {
    return { state, runEvents: [], battleEvents: [] };
  }

  return {
    state: {
      ...state,
      leaderSlotIndex: slotIndex,
    },
    runEvents: [{ type: 'RUN_LEADER_CHANGED', slotIndex, unitId }],
    battleEvents: [],
  };
}

function handleBattleIntent(
  state: RunState,
  intent: Extract<RunIntent, { readonly type: 'BATTLE_INTENT' }>['intent'],
  runConfig: RunConfig,
  gameConfig: GameConfig,
): RunTransitionResult {
  if (state.phase !== 'BATTLE' || state.battle === null) {
    return { state, runEvents: [], battleEvents: [] };
  }

  const battleConfig = buildFloorBattleConfig(state, runConfig, gameConfig);
  const result = reduce(state.battle, intent, battleConfig);
  const nextBattle = result.state;
  const syncedLeaderSlot =
    nextBattle.leaderSlotIndex >= 0 && nextBattle.leaderSlotIndex < state.activeUnitIds.length
      ? nextBattle.leaderSlotIndex
      : state.leaderSlotIndex;

  if (nextBattle.phase.kind === 'VICTORY') {
    const floor = getCurrentFloor(state, runConfig);
    const nextCooldowns: Record<string, number> = { ...state.unitCooldowns };
    for (let i = 0; i < state.activeUnitIds.length; i += 1) {
      const unitId = state.activeUnitIds[i];
      if (unitId === undefined) continue;
      const skillState = nextBattle.skills.find((s) => s.slotIndex === i);
      nextCooldowns[unitId] = Math.max(0, skillState?.remainingCooldown ?? 0);
    }

    const restedUnitIds = [...state.benchUnitIds];
    if (runConfig.benchRestPrecharge) {
      for (const restedId of restedUnitIds) {
        nextCooldowns[restedId] = 0;
      }
    }

    const rawHp = Math.max(0, Math.min(state.maxPlayerHp, nextBattle.player.hp));
    const totalTurnsPlayed = state.totalTurnsPlayed + nextBattle.turnNumber;
    const isFinalFloor = state.floorIndex >= runConfig.floors.length - 1;

    if (isFinalFloor) {
      return {
        state: {
          ...state,
          phase: 'RUN_VICTORY',
          leaderSlotIndex: syncedLeaderSlot,
          playerHp: rawHp,
          restedUnitIds,
          unitCooldowns: nextCooldowns,
          lastFloorHealAmount: 0,
          lastBattleTurns: nextBattle.turnNumber,
          totalTurnsPlayed,
          battle: nextBattle,
        },
        runEvents: [{ type: 'RUN_WON', totalTurns: totalTurnsPlayed, playerHp: rawHp }],
        battleEvents: result.events,
      };
    }

    const healTarget = Math.max(0, Math.round(state.maxPlayerHp * runConfig.interFloorHealRatio));
    const healedHp = Math.min(state.maxPlayerHp, rawHp + healTarget);
    const actualHeal = healedHp - rawHp;

    return {
      state: {
        ...state,
        phase: 'FLOOR_CLEAR',
        leaderSlotIndex: syncedLeaderSlot,
        playerHp: healedHp,
        restedUnitIds,
        unitCooldowns: nextCooldowns,
        lastFloorHealAmount: actualHeal,
        lastBattleTurns: nextBattle.turnNumber,
        totalTurnsPlayed,
        battle: nextBattle,
      },
      runEvents: [
        {
          type: 'FLOOR_CLEARED',
          floorIndex: state.floorIndex,
          floorNumber: floor.floorNumber,
          turnsPlayed: nextBattle.turnNumber,
          healAmount: actualHeal,
          playerHp: healedHp,
        },
      ],
      battleEvents: result.events,
    };
  }

  if (nextBattle.phase.kind === 'DEFEAT') {
    const floor = getCurrentFloor(state, runConfig);
    const totalTurnsPlayed = state.totalTurnsPlayed + nextBattle.turnNumber;
    return {
      state: {
        ...state,
        phase: 'RUN_DEFEAT',
        leaderSlotIndex: syncedLeaderSlot,
        playerHp: 0,
        lastFloorHealAmount: 0,
        lastBattleTurns: nextBattle.turnNumber,
        totalTurnsPlayed,
        battle: nextBattle,
      },
      runEvents: [
        { type: 'RUN_LOST', floorNumber: floor.floorNumber, totalTurns: totalTurnsPlayed },
      ],
      battleEvents: result.events,
    };
  }

  return {
    state: {
      ...state,
      leaderSlotIndex: syncedLeaderSlot,
      playerHp: Math.max(0, Math.min(state.maxPlayerHp, nextBattle.player.hp)),
      battle: nextBattle,
    },
    runEvents: [],
    battleEvents: result.events,
  };
}

export function reduceRun(
  state: RunState,
  intent: RunIntent,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): RunTransitionResult {
  switch (intent.type) {
    case 'SWAP_ROSTER_UNIT':
      return handleSwapRosterUnit(state, intent.activeSlotIndex, intent.benchUnitId);
    case 'SELECT_RUN_LEADER':
      return handleSelectRunLeader(state, intent.slotIndex, gameConfig);
    case 'START_FLOOR_BATTLE': {
      if (state.phase !== 'SCOUT') {
        return { state, runEvents: [], battleEvents: [] };
      }
      const floor = getCurrentFloor(state, runConfig);
      const battle = buildFloorBattleState(state, runConfig, gameConfig);
      return {
        state: {
          ...state,
          phase: 'BATTLE',
          lastFloorHealAmount: 0,
          battle,
        },
        runEvents: [
          {
            type: 'FLOOR_BATTLE_STARTED',
            floorIndex: state.floorIndex,
            floorNumber: floor.floorNumber,
          },
        ],
        battleEvents: [
          { type: 'TURN_STARTED', turnNumber: 1 },
          { type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' },
        ],
      };
    }
    case 'ADVANCE_FLOOR': {
      if (state.phase !== 'FLOOR_CLEAR') {
        return { state, runEvents: [], battleEvents: [] };
      }
      const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);
      return {
        state: {
          ...state,
          phase: 'SCOUT',
          floorIndex: nextFloorIndex,
          lastFloorHealAmount: 0,
          battle: null,
        },
        runEvents: [],
        battleEvents: [],
      };
    }
    case 'RESTART_RUN': {
      const nextSeed = intent.seed ?? (state.runSeed ^ 0x9e3779b9) >>> 0;
      return {
        state: createInitialRunState(runConfig, gameConfig, nextSeed),
        runEvents: [{ type: 'RUN_RESTARTED', seed: nextSeed }],
        battleEvents: [],
      };
    }
    case 'BATTLE_INTENT':
      return handleBattleIntent(state, intent.intent, runConfig, gameConfig);
  }
}
