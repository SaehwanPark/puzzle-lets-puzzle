import type { DomainEvent, GameState } from '../types';
import { getCurrentFloor } from './run-battle-bridge';
import { rollDraftCandidates } from './run-draft';
import { getEligibleEvolutionUnitIds } from './run-evolution';
import type { RunConfig, RunEvent, RunModifiers, RunState, RunTransitionResult } from './run-types';

export function createEmptyRunModifiers(): RunModifiers {
  return {
    atkBonusRate: 0,
    bonusMaxHp: 0,
  };
}

export function roundRate(rate: number): number {
  return Math.round(rate * 10000) / 10000;
}

export function computeHealByRatio(playerHp: number, maxPlayerHp: number, ratio: number): number {
  if (ratio <= 0 || maxPlayerHp <= 0) return 0;
  const target = Math.max(0, Math.round(maxPlayerHp * ratio));
  return Math.min(Math.max(0, maxPlayerHp - playerHp), target);
}

/**
 * Resolves floor victory into RUN_VICTORY, DRAFT_REWARD, BONUS_REWARD, or next-floor SCOUT
 * while keeping Slice 3a inter-floor heal and bench rest precharge intact.
 */
export function resolveFloorVictory(
  state: RunState,
  nextBattle: GameState,
  syncedLeaderSlot: number,
  runConfig: RunConfig,
  battleEvents: readonly DomainEvent[],
): RunTransitionResult {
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

  const finalizeVictory = (hp: number): RunTransitionResult => ({
    state: {
      ...state,
      phase: 'RUN_VICTORY',
      leaderSlotIndex: syncedLeaderSlot,
      playerHp: hp,
      restedUnitIds,
      unitCooldowns: nextCooldowns,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      lastBattleTurns: nextBattle.turnNumber,
      totalTurnsPlayed,
      battle: nextBattle,
    },
    runEvents: [{ type: 'RUN_WON', totalTurns: totalTurnsPlayed, playerHp: hp }],
    battleEvents,
  });

  if (isFinalFloor) {
    if (floor.reward.kind === 'evolve_choice') {
      const baseFinalCleared: RunState = {
        ...state,
        leaderSlotIndex: syncedLeaderSlot,
        playerHp: rawHp,
        restedUnitIds,
        unitCooldowns: nextCooldowns,
        lastFloorHealAmount: 0,
        lastBattleTurns: nextBattle.turnNumber,
        totalTurnsPlayed,
        battle: nextBattle,
      };
      const eligibleIds = getEligibleEvolutionUnitIds(baseFinalCleared, runConfig.evolutionCatalog);
      if (eligibleIds.length > 0) {
        return {
          state: {
            ...baseFinalCleared,
            phase: 'EVOLVE_REWARD',
            pendingDraftUnitIds: [],
            pendingBonusOptions: [],
          },
          runEvents: [
            {
              type: 'FLOOR_CLEARED',
              floorIndex: state.floorIndex,
              floorNumber: floor.floorNumber,
              turnsPlayed: nextBattle.turnNumber,
              healAmount: 0,
              playerHp: rawHp,
            },
            { type: 'EVOLVE_OFFERED', floorNumber: floor.floorNumber, unitIds: eligibleIds },
          ],
          battleEvents,
        };
      }
    }
    // Final floor without evolve_choice or with no eligible unevolved units finishes cleanly in victory.
    return finalizeVictory(rawHp);
  }

  const actualHeal = computeHealByRatio(rawHp, state.maxPlayerHp, runConfig.interFloorHealRatio);
  const healedHp = rawHp + actualHeal;
  const clearedEvent: RunEvent = {
    type: 'FLOOR_CLEARED',
    floorIndex: state.floorIndex,
    floorNumber: floor.floorNumber,
    turnsPlayed: nextBattle.turnNumber,
    healAmount: actualHeal,
    playerHp: healedHp,
  };

  const baseCleared: RunState = {
    ...state,
    leaderSlotIndex: syncedLeaderSlot,
    playerHp: healedHp,
    restedUnitIds,
    unitCooldowns: nextCooldowns,
    lastFloorHealAmount: actualHeal,
    lastBattleTurns: nextBattle.turnNumber,
    totalTurnsPlayed,
    battle: nextBattle,
  };

  if (floor.reward.kind === 'draft_3') {
    const rolled = rollDraftCandidates(baseCleared, runConfig);
    if (rolled.unitIds.length > 0) {
      return {
        state: {
          ...baseCleared,
          phase: 'DRAFT_REWARD',
          draftRngState: rolled.nextRngState,
          pendingDraftUnitIds: rolled.unitIds,
          pendingBonusOptions: [],
        },
        runEvents: [
          clearedEvent,
          { type: 'DRAFT_OFFERED', floorNumber: floor.floorNumber, unitIds: rolled.unitIds },
        ],
        battleEvents,
      };
    }
  }

  if (floor.reward.kind === 'evolve_choice') {
    const eligibleIds = getEligibleEvolutionUnitIds(baseCleared, runConfig.evolutionCatalog);
    if (eligibleIds.length > 0) {
      return {
        state: {
          ...baseCleared,
          phase: 'EVOLVE_REWARD',
          pendingDraftUnitIds: [],
          pendingBonusOptions: [],
        },
        runEvents: [
          clearedEvent,
          { type: 'EVOLVE_OFFERED', floorNumber: floor.floorNumber, unitIds: eligibleIds },
        ],
        battleEvents,
      };
    }
    if (runConfig.bonusPool.length > 0) {
      return {
        state: {
          ...baseCleared,
          phase: 'BONUS_REWARD',
          pendingDraftUnitIds: [],
          pendingBonusOptions: runConfig.bonusPool,
        },
        runEvents: [
          clearedEvent,
          {
            type: 'BONUS_OFFERED',
            floorNumber: floor.floorNumber,
            bonusIds: runConfig.bonusPool.map((opt) => opt.id),
          },
        ],
        battleEvents,
      };
    }
  }

  if (floor.reward.kind === 'bonus_choice' && runConfig.bonusPool.length > 0) {
    return {
      state: {
        ...baseCleared,
        phase: 'BONUS_REWARD',
        pendingDraftUnitIds: [],
        pendingBonusOptions: runConfig.bonusPool,
      },
      runEvents: [
        clearedEvent,
        {
          type: 'BONUS_OFFERED',
          floorNumber: floor.floorNumber,
          bonusIds: runConfig.bonusPool.map((opt) => opt.id),
        },
      ],
      battleEvents,
    };
  }

  // Fallback when reward is 'none' or pool is exhausted: advance cleanly to next floor SCOUT.
  const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);
  return {
    state: {
      ...baseCleared,
      phase: 'SCOUT',
      floorIndex: nextFloorIndex,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      battle: null,
    },
    clearedBattle: nextBattle,
    runEvents: [clearedEvent],
    battleEvents,
  };
}

export function handlePickRunBonus(
  state: RunState,
  bonusId: string,
  runConfig: RunConfig,
): RunTransitionResult {
  if (state.phase !== 'BONUS_REWARD') {
    return { state, runEvents: [], battleEvents: [] };
  }
  const chosen = state.pendingBonusOptions.find((opt) => opt.id === bonusId);
  if (!chosen) {
    return { state, runEvents: [], battleEvents: [] };
  }

  let nextHp = state.playerHp;
  let healAmount = 0;
  let nextModifiers = state.runModifiers;

  switch (chosen.effect.kind) {
    case 'HEAL_RATIO': {
      healAmount = computeHealByRatio(state.playerHp, state.maxPlayerHp, chosen.effect.ratio);
      nextHp = Math.min(state.maxPlayerHp, state.playerHp + healAmount);
      break;
    }
    case 'RUN_ATK_BOOST': {
      nextModifiers = {
        ...state.runModifiers,
        atkBonusRate: roundRate(state.runModifiers.atkBonusRate + Math.max(0, chosen.effect.rate)),
      };
      break;
    }
  }

  const nextFloorIndex = Math.min(runConfig.floors.length - 1, state.floorIndex + 1);
  return {
    state: {
      ...state,
      phase: 'SCOUT',
      floorIndex: nextFloorIndex,
      playerHp: nextHp,
      runModifiers: nextModifiers,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: 0,
      battle: null,
    },
    runEvents: [
      {
        type: 'RUN_BONUS_PICKED',
        bonusId: chosen.id,
        effectKind: chosen.effect.kind,
        healAmount,
        atkBonusRate: nextModifiers.atkBonusRate,
      },
    ],
    battleEvents: [],
  };
}
