import { reduce } from '../reducer';
import type { GameConfig, PartyUnit } from '../types';
import {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createFloorScoutPreview,
  deriveFloorSeed,
  getCurrentFloor,
  getUpcomingBossPreview,
  getZoneIndex,
  resolveFloorEnemyPreset,
  resolveRunActiveUnits,
  resolveRunBenchUnits,
  RUN_PARTY_PRESET_ID,
} from './run-battle-bridge';
import { deriveDraftSeed, handlePickDraftUnit, handleSkipDraft } from './run-draft';
import { handlePickEvolution } from './run-evolution';
import { createEmptyRunModifiers, handlePickRunBonus, resolveFloorVictory } from './run-rewards';
import type { RunConfig, RunEvent, RunIntent, RunState, RunTransitionResult } from './run-types';

export {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createFloorScoutPreview,
  deriveFloorSeed,
  getCurrentFloor,
  getUpcomingBossPreview,
  getZoneIndex,
  resolveFloorEnemyPreset,
  resolveRunActiveUnits,
  resolveRunBenchUnits,
  RUN_PARTY_PRESET_ID,
};

export function createInitialRunState(
  runConfig: RunConfig,
  gameConfig: GameConfig,
  seed: number,
): RunState {
  if (runConfig.floors.some((floor, i) => floor.exit && i !== runConfig.floors.length - 1)) {
    throw new Error('The route must finish at its checkpoint.');
  }
  const unitById = new Map<string, PartyUnit>();
  for (const unit of runConfig.unitPool) {
    unitById.set(unit.id, unit);
  }
  for (const unit of runConfig.startingRoster) {
    unitById.set(unit.id, unit);
  }

  const activeSet = new Set<string>();
  const activeUnitIds: string[] = [];
  for (const id of runConfig.startingActiveUnitIds) {
    if (activeUnitIds.length >= runConfig.maxActiveUnits) break;
    if (!unitById.has(id) || activeSet.has(id)) continue;
    activeSet.add(id);
    activeUnitIds.push(id);
  }
  for (const unit of runConfig.startingRoster) {
    if (activeUnitIds.length >= runConfig.maxActiveUnits) break;
    if (activeSet.has(unit.id)) continue;
    activeSet.add(unit.id);
    activeUnitIds.push(unit.id);
  }

  const benchSet = new Set<string>();
  const benchUnitIds: string[] = [];
  for (const id of runConfig.startingBenchIds) {
    if (runConfig.maxBenchSize !== null && benchUnitIds.length >= runConfig.maxBenchSize) break;
    if (!unitById.has(id) || activeSet.has(id) || benchSet.has(id)) continue;
    benchSet.add(id);
    benchUnitIds.push(id);
  }

  const roster: PartyUnit[] = [];
  for (const id of [...activeUnitIds, ...benchUnitIds]) {
    const unit = unitById.get(id);
    if (unit) roster.push(unit);
  }

  const initialLeader =
    gameConfig.initialLeaderSlotIndex >= 0 &&
    gameConfig.initialLeaderSlotIndex < activeUnitIds.length
      ? gameConfig.initialLeaderSlotIndex
      : 0;
  const runSeed = seed >>> 0;

  return {
    phase: 'SCOUT',
    runSeed,
    draftRngState: deriveDraftSeed(runSeed, 0),
    floorIndex: 0,
    roster,
    activeUnitIds,
    benchUnitIds,
    leaderSlotIndex: initialLeader,
    playerHp: gameConfig.player.maxHp,
    maxPlayerHp: gameConfig.player.maxHp,
    runModifiers: createEmptyRunModifiers(),
    restedUnitIds: [],
    unitCooldowns: {},
    evolvedUnits: {},
    pendingDraftUnitIds: [],
    pendingBonusOptions: [],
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
  if (state.phase !== 'SCOUT') return { state, runEvents: [], battleEvents: [] };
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
  if (state.phase !== 'SCOUT' || gameConfig.leaderPolicy.kind !== 'SELECTABLE_SLOT') {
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
    state: { ...state, leaderSlotIndex: slotIndex },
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
    return resolveFloorVictory(state, nextBattle, syncedLeaderSlot, runConfig, result.events);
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
        pendingDraftUnitIds: [],
        pendingBonusOptions: [],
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
      if (state.phase !== 'SCOUT') return { state, runEvents: [], battleEvents: [] };
      const floor = getCurrentFloor(state, runConfig);
      const battle = buildFloorBattleState(state, runConfig, gameConfig);
      return {
        state: { ...state, phase: 'BATTLE', lastFloorHealAmount: 0, battle },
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
    case 'PICK_DRAFT_UNIT':
      return handlePickDraftUnit(state, intent.unitId, runConfig);
    case 'SKIP_DRAFT':
      return handleSkipDraft(state, runConfig);
    case 'PICK_RUN_BONUS':
      return handlePickRunBonus(state, intent.bonusId, runConfig);
    case 'PICK_EVOLUTION':
      return handlePickEvolution(state, intent.unitId, intent.branch, runConfig);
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
