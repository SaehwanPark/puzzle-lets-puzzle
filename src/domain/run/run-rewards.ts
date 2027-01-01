import type { DomainEvent, GameState } from '../types';
import { getCurrentFloor } from './run-battle-bridge';
import { rollDraftCandidates } from './run-draft';
import { getEligibleEvolutionUnitIds } from './run-evolution';
import type {
  RunBonusEffect,
  RunBonusOption,
  RunConfig,
  RunEvent,
  RunModifiers,
  RunState,
  RunTransitionResult,
} from './run-types';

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

// The current lineup has just fought. Only a whole floor on the bench gives
// an instant recharge. Preview and commit use the same per-unit deltas.
export function activeService(state: Pick<RunState, 'activeUnitIds' | 'unitCooldowns'>) {
  return state.activeUnitIds.flatMap((id, slot) => {
    const from = state.unitCooldowns[id] ?? 0;
    return from >= 2 ? [{ id, slot, from, to: from - 1 }] : [];
  });
}

function applyBonus(state: RunState, effect: RunBonusEffect): RunState {
  switch (effect.kind) {
    case 'HEAL_RATIO': {
      const heal = computeHealByRatio(state.playerHp, state.maxPlayerHp, effect.ratio);
      return { ...state, playerHp: state.playerHp + heal };
    }
    case 'SERVICE_ACTIVE': {
      const unitCooldowns = { ...state.unitCooldowns };
      for (const { id, to } of activeService(state)) unitCooldowns[id] = to;
      return { ...state, unitCooldowns };
    }
    case 'RUN_ATK_BOOST': {
      const atkBonusRate = roundRate(state.runModifiers.atkBonusRate + Math.max(0, effect.rate));
      return { ...state, runModifiers: { ...state.runModifiers, atkBonusRate } };
    }
  }
}

function usableService(state: RunState, pool: readonly RunBonusOption[]) {
  return pool.filter(({ effect }) => {
    if (effect.kind === 'HEAL_RATIO')
      return computeHealByRatio(state.playerHp, state.maxPlayerHp, effect.ratio) > 0;
    return effect.kind !== 'SERVICE_ACTIVE' || activeService(state).length > 0;
  });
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

  const bonusPool = floor.bonusPool ?? runConfig.bonusPool;
  const service = bonusPool.some((option) => option.effect.kind === 'SERVICE_ACTIVE');
  // Reserve part of the normal heal for a real trade at a service stop. A
  // depleted draft/evolution instead pays service on top of its normal heal.
  const ratio = floor.interFloorHealRatio ?? runConfig.interFloorHealRatio;
  const recovery = bonusPool.find((o) => o.effect.kind === 'HEAL_RATIO')?.effect;
  const reserved =
    service && floor.reward.kind === 'bonus_choice' && recovery?.kind === 'HEAL_RATIO'
      ? recovery.ratio
      : 0;
  const actualHeal = computeHealByRatio(rawHp, state.maxPlayerHp, ratio - reserved);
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
  }

  // An unavailable evolution or an explicitly configured empty draft pays the bonus instead.
  const bonusDue =
    floor.reward.kind === 'bonus_choice' ||
    floor.reward.kind === 'evolve_choice' ||
    (floor.reward.kind === 'draft_3' && floor.reward.fallback === 'bonus_choice');
  const options = !bonusDue ? [] : service ? usableService(baseCleared, bonusPool) : bonusPool;
  // Don't interrupt a long run for a forced choice. Even at full health
  // with nothing to recharge the scout receives a settlement receipt.
  const automatic = bonusDue && service && options.length < 2;
  if (!automatic && options.length > 0) {
    return {
      state: {
        ...baseCleared,
        phase: 'BONUS_REWARD',
        pendingDraftUnitIds: [],
        pendingBonusOptions: options,
      },
      runEvents: [
        clearedEvent,
        {
          type: 'BONUS_OFFERED',
          floorNumber: floor.floorNumber,
          bonusIds: options.map((opt) => opt.id),
        },
      ],
      battleEvents,
    };
  }

  const only = automatic ? options[0]?.effect : undefined;
  const settled = only ? applyBonus(baseCleared, only) : baseCleared;
  const healAmount = settled.playerHp - rawHp;
  const reducedSkills = only?.kind === 'SERVICE_ACTIVE' ? activeService(baseCleared).length : 0;
  return {
    state: {
      ...settled,
      phase: 'SCOUT',
      floorIndex: state.floorIndex + 1,
      pendingDraftUnitIds: [],
      pendingBonusOptions: [],
      lastFloorHealAmount: automatic ? healAmount : 0,
      battle: null,
    },
    clearedBattle: nextBattle,
    runEvents: [
      automatic
        ? {
            ...clearedEvent,
            autoService: { reducedSkills },
            healAmount,
            playerHp: settled.playerHp,
          }
        : clearedEvent,
    ],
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

  const settled = applyBonus(state, chosen.effect);
  return {
    state: {
      ...settled,
      phase: 'SCOUT',
      floorIndex: Math.min(runConfig.floors.length - 1, state.floorIndex + 1),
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
        healAmount: settled.playerHp - state.playerHp,
        atkBonusRate: settled.runModifiers.atkBonusRate,
      },
    ],
    battleEvents: [],
  };
}
