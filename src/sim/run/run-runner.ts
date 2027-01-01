import { resolveDraftCandidateUnits } from '../../domain/run/run-draft';
import { getEligibleEvolutionUnitIds } from '../../domain/run/run-evolution';
import {
  createFloorScoutPreview,
  createInitialRunState,
  getCurrentFloor,
  reduceRun,
  resolveRunActiveUnits,
  resolveRunBenchUnits,
} from '../../domain/run/run-reducer';
import type { FloorScoutPreview, RunConfig, RunIntent, RunState } from '../../domain/run/run-types';
import type { GameConfig } from '../../domain/types';
import { driveFloorBattle } from './run-battle-driver';
import { getRunPolicy } from './run-policies';
import type {
  EvolutionDecision,
  FloorRunResult,
  FloorScoutSnapshot,
  RunBattleProfile,
  RunBookmarkRef,
  RunPolicy,
  RunPolicyContext,
  RunRecord,
} from './run-policy-types';

export interface RunExecutionOptions {
  readonly seed: number;
  readonly policy: RunPolicy;
  readonly battleProfile: RunBattleProfile;
  readonly maxTurnsPerFloor: number;
  readonly stopAtFloorScout?: number;
  readonly recordBattleIntents?: boolean;
}

export interface RunExecutionOutput {
  readonly state: RunState;
  readonly record: RunRecord;
  readonly targetSnapshot: FloorScoutSnapshot | null;
}

function captureScoutSnapshot(state: RunState, runConfig: RunConfig): FloorScoutSnapshot {
  const floor = getCurrentFloor(state, runConfig);
  return {
    floorIndex: state.floorIndex,
    floorNumber: floor.floorNumber,
    playerHp: state.playerHp,
    maxPlayerHp: state.maxPlayerHp,
    leaderSlotIndex: state.leaderSlotIndex,
    activeUnitIds: [...state.activeUnitIds],
    benchUnitIds: [...state.benchUnitIds],
    rosterIds: state.roster.map((u) => u.id),
    runModifiers: { ...state.runModifiers },
    restedUnitIds: [...state.restedUnitIds],
    unitCooldowns: { ...state.unitCooldowns },
    evolvedUnits: { ...state.evolvedUnits },
  };
}

function buildPolicyContext(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
): RunPolicyContext {
  const currentFloor = getCurrentFloor(state, runConfig);
  const currentFloorPreview: FloorScoutPreview = createFloorScoutPreview(
    state,
    runConfig,
    gameConfig,
  );
  const nextFloorPreview: FloorScoutPreview | null =
    state.floorIndex + 1 < runConfig.floors.length
      ? createFloorScoutPreview(
          { ...state, floorIndex: state.floorIndex + 1 },
          runConfig,
          gameConfig,
        )
      : null;
  const bossIdx = runConfig.floors.length - 1;
  const bossFloorPreview: FloorScoutPreview | null =
    bossIdx > state.floorIndex
      ? createFloorScoutPreview({ ...state, floorIndex: bossIdx }, runConfig, gameConfig)
      : null;
  return {
    runSeed: state.runSeed,
    state,
    currentFloor,
    currentFloorPreview,
    nextFloorPreview,
    bossFloorPreview,
    ...(runConfig.evolutionCatalog !== undefined
      ? { evolutionCatalog: runConfig.evolutionCatalog }
      : {}),
  };
}

function roundRatio(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function executeSingleRun(
  runConfig: RunConfig,
  gameConfig: GameConfig,
  options: RunExecutionOptions,
): RunExecutionOutput {
  const { seed, policy, battleProfile, maxTurnsPerFloor } = options;
  const recordBattleIntents = options.recordBattleIntents ?? false;
  let state = createInitialRunState(runConfig, gameConfig, seed);
  const intents: RunIntent[] = [];
  const scoutSnapshots: FloorScoutSnapshot[] = [];
  const floorResults: FloorRunResult[] = [];
  const draftHistory: string[] = [];
  const bonusHistory: string[] = [];
  const evolutionHistory: EvolutionDecision[] = [];
  const deployedSet = new Set<string>(state.activeUnitIds);
  let targetSnapshot: FloorScoutSnapshot | null = null;
  let minHpRatio = state.maxPlayerHp > 0 ? state.playerHp / state.maxPlayerHp : 1;
  let lowestHpFloorNumber = runConfig.floors[0]?.floorNumber ?? 1;
  let softLockCount = 0;
  let earlyDeathCount = 0;
  let totalSwaps = 0;
  let overallOutcome: RunRecord['outcome'] = 'RUN_DEFEAT';

  const dispatch = (cur: RunState, intent: RunIntent): RunState => {
    if (recordBattleIntents || intent.type !== 'BATTLE_INTENT') {
      intents.push(intent);
    }
    return reduceRun(cur, intent, runConfig, gameConfig).state;
  };

  while (state.phase === 'SCOUT') {
    const floor = getCurrentFloor(state, runConfig);
    const snapshot = captureScoutSnapshot(state, runConfig);
    scoutSnapshots.push(snapshot);
    if (options.stopAtFloorScout !== undefined && floor.floorNumber === options.stopAtFloorScout) {
      targetSnapshot = snapshot;
      break;
    }

    const preview = createFloorScoutPreview(state, runConfig, gameConfig);
    const loadout = policy.planScoutLoadout(
      preview,
      resolveRunActiveUnits(state, runConfig),
      resolveRunBenchUnits(state, runConfig),
      buildPolicyContext(state, runConfig, gameConfig),
    );

    let swapCount = 0;
    for (const swap of loadout.swaps) {
      const prevBench = state.benchUnitIds;
      state = dispatch(state, {
        type: 'SWAP_ROSTER_UNIT',
        activeSlotIndex: swap.activeSlotIndex,
        benchUnitId: swap.benchUnitId,
      });
      if (state.benchUnitIds !== prevBench) swapCount += 1;
    }
    totalSwaps += swapCount;

    if (
      loadout.leaderSlotIndex !== null &&
      gameConfig.leaderPolicy.kind === 'SELECTABLE_SLOT' &&
      loadout.leaderSlotIndex !== state.leaderSlotIndex
    ) {
      state = dispatch(state, { type: 'SELECT_RUN_LEADER', slotIndex: loadout.leaderSlotIndex });
    }

    const battleActiveIds = [...state.activeUnitIds];
    const battleLeaderSlot = state.leaderSlotIndex;
    const battleLeaderId = battleActiveIds[battleLeaderSlot] ?? '';
    const battleAtkBonusRate = state.runModifiers.atkBonusRate;
    const playerHpStart = state.playerHp;
    for (const id of battleActiveIds) deployedSet.add(id);

    if (state.maxPlayerHp > 0 && playerHpStart / state.maxPlayerHp < minHpRatio) {
      minHpRatio = playerHpStart / state.maxPlayerHp;
      lowestHpFloorNumber = floor.floorNumber;
    }

    state = dispatch(state, { type: 'START_FLOOR_BATTLE' });
    const battleRes = driveFloorBattle(
      state,
      runConfig,
      gameConfig,
      battleProfile,
      maxTurnsPerFloor,
      dispatch,
    );
    state = battleRes.state;

    const floorEarlyDeath = battleRes.outcome === 'DEFEAT' && floor.floorNumber <= 2;
    if (battleRes.softLock) softLockCount += 1;
    if (floorEarlyDeath) earlyDeathCount += 1;

    const endRatio = state.maxPlayerHp > 0 ? state.playerHp / state.maxPlayerHp : 0;
    if (endRatio < minHpRatio) {
      minHpRatio = endRatio;
      lowestHpFloorNumber = floor.floorNumber;
    }

    let offeredUnitIds: string[] = [];
    let draftPickedUnitId: string | null = null;
    let bonusPickedId: string | null = null;
    let evolutionPicked: EvolutionDecision | null = null;
    const rewardCtx = buildPolicyContext(state, runConfig, gameConfig);

    if (state.phase === 'DRAFT_REWARD') {
      offeredUnitIds = [...state.pendingDraftUnitIds];
      const candidates = resolveDraftCandidateUnits(state.pendingDraftUnitIds, runConfig.unitPool);
      const picked = policy.pickDraft(candidates, rewardCtx);
      if (picked) {
        draftPickedUnitId = picked;
        draftHistory.push(picked);
        state = dispatch(state, { type: 'PICK_DRAFT_UNIT', unitId: picked });
      }
    } else if (state.phase === 'BONUS_REWARD') {
      const picked = policy.pickBonus(state.pendingBonusOptions, rewardCtx);
      if (picked) {
        bonusPickedId = picked;
        bonusHistory.push(picked);
        state = dispatch(state, { type: 'PICK_RUN_BONUS', bonusId: picked });
      }
    } else if (state.phase === 'EVOLVE_REWARD') {
      const eligibleIds = getEligibleEvolutionUnitIds(state, runConfig.evolutionCatalog);
      const decision = policy.pickEvolution(state, eligibleIds, rewardCtx);
      if (decision) {
        evolutionPicked = decision;
        evolutionHistory.push(decision);
        state = dispatch(state, {
          type: 'PICK_EVOLUTION',
          unitId: decision.unitId,
          branch: decision.branch,
        });
      }
    }

    floorResults.push({
      floorIndex: floor.floorNumber - 1,
      floorNumber: floor.floorNumber,
      floorId: floor.id,
      enemyPresetId: floor.enemyPresetId,
      outcome: battleRes.outcome,
      turnsPlayed: battleRes.turns.length,
      playerHpStart,
      playerHpEnd: state.playerHp,
      totalNetDamage: battleRes.totalNetDamage,
      zeroProgressStreakMax: battleRes.zeroProgressStreakMax,
      softLock: battleRes.softLock,
      earlyDeath: floorEarlyDeath,
      phaseTransitionTriggered: battleRes.phaseTransitionTriggered,
      swapCount,
      activeUnitIds: battleActiveIds,
      leaderSlotIndex: battleLeaderSlot,
      leaderUnitId: battleLeaderId,
      atkBonusRate: battleAtkBonusRate,
      offeredUnitIds,
      draftPickedUnitId,
      bonusPickedId,
      evolutionPicked,
      turns: battleRes.turns,
    });

    if (state.phase === 'RUN_VICTORY') {
      overallOutcome = 'RUN_VICTORY';
      break;
    }
    if (state.phase === 'RUN_DEFEAT') {
      overallOutcome = 'RUN_DEFEAT';
      break;
    }
    if (battleRes.outcome === 'TIMEOUT' || battleRes.outcome === 'SOFT_LOCK') {
      overallOutcome = battleRes.outcome;
      break;
    }
  }

  const lastFloor = floorResults[floorResults.length - 1];
  const record: RunRecord = {
    runId: `s${seed}__${policy.id}__${battleProfile}`,
    seed,
    runPolicyId: policy.id,
    battleProfile,
    outcome: overallOutcome,
    reachedFloorNumber: lastFloor?.floorNumber ?? runConfig.floors[0]?.floorNumber ?? 1,
    totalTurns: floorResults.reduce((s, f) => s + f.turnsPlayed, 0),
    finalHp: state.playerHp,
    maxHp: state.maxPlayerHp,
    minHpRatio: roundRatio(Math.max(0, minHpRatio)),
    lowestHpFloorNumber,
    totalSwaps,
    softLockCount,
    earlyDeathCount,
    draftHistory,
    deployedUnitIds: [...deployedSet],
    bonusHistory,
    evolutionHistory,
    floors: floorResults,
    scoutSnapshots,
    intents,
  };

  return { state, record, targetSnapshot };
}

/**
 * Deterministically replays a bookmark from 1F through targetFloor SCOUT strictly via reduceRun.
 * Never injects raw JSON into RunState.
 */
export function replayBookmarkToScout(
  bookmark: RunBookmarkRef,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  maxTurnsPerFloor = 15,
): RunExecutionOutput {
  const policy = getRunPolicy(bookmark.runPolicyId);
  return executeSingleRun(runConfig, gameConfig, {
    seed: bookmark.seed,
    policy,
    battleProfile: bookmark.battleProfile,
    maxTurnsPerFloor,
    stopAtFloorScout: bookmark.targetFloor,
  });
}
