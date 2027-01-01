import { buildFloorBattleConfig } from '../../domain/run/run-reducer';
import type { RunConfig, RunIntent, RunState } from '../../domain/run/run-types';
import type { GameConfig, ResolutionPlan, ShapeTag } from '../../domain/types';
import { pickSkilledRotateAnchor, pickSkilledSkillSlot, planTurnMoves } from '../policy';
import type { ExecutionProfile } from '../types';
import type { FloorRunResult, RunFloorTurnTrace } from './run-policy-types';

export interface FloorBattleDriveResult {
  readonly state: RunState;
  readonly outcome: FloorRunResult['outcome'];
  readonly turns: readonly RunFloorTurnTrace[];
  readonly totalNetDamage: number;
  readonly zeroProgressStreakMax: number;
  readonly softLock: boolean;
  readonly phaseTransitionTriggered: boolean;
}

function collectShapes(plan: ResolutionPlan): readonly ShapeTag[] {
  const seen = new Set<ShapeTag>();
  for (const cluster of plan.clusters) {
    for (const tag of cluster.shapes) seen.add(tag);
  }
  return [...seen];
}

/**
 * Drives a single BATTLE floor strictly through reduceRun + existing combat policy.
 */
export function driveFloorBattle(
  initialState: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  battleProfile: ExecutionProfile,
  maxTurnsPerFloor: number,
  dispatch: (state: RunState, intent: RunIntent) => RunState,
): FloorBattleDriveResult {
  let state = initialState;
  const turns: RunFloorTurnTrace[] = [];
  let outcome: FloorRunResult['outcome'] = 'TIMEOUT';
  let zeroProgressStreak = 0;
  let zeroProgressStreakMax = 0;
  let totalNetDamage = 0;
  let phaseTransitionTriggered = false;

  for (let t = 0; t < maxTurnsPerFloor; t += 1) {
    if (state.phase !== 'BATTLE' || state.battle === null) break;
    const battleConfig = buildFloorBattleConfig(state, runConfig, gameConfig);
    const turnNumber = state.battle.turnNumber;
    const enemyHpBefore = state.battle.enemy.hp;
    let capturedPlan: ResolutionPlan | null = null;

    if (battleProfile === 'SKILLED') {
      const skillSlot = pickSkilledSkillSlot(state.battle, battleConfig);
      if (skillSlot !== null) {
        state = dispatch(state, {
          type: 'BATTLE_INTENT',
          intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: skillSlot },
        });
      }
      if (
        state.phase === 'BATTLE' &&
        state.battle !== null &&
        (state.battle.phase.kind === 'IDLE' || state.battle.phase.kind === 'MOVING')
      ) {
        const rotateAnchor = pickSkilledRotateAnchor(state.battle, battleConfig);
        if (rotateAnchor !== null) {
          state = dispatch(state, {
            type: 'BATTLE_INTENT',
            intent: { type: 'AUX_ROTATE_2X2', anchor: rotateAnchor },
          });
        }
      }
    }

    if (state.phase === 'BATTLE' && state.battle !== null) {
      const moveIntents = planTurnMoves(state.battle, battleConfig, battleProfile);
      for (const moveIntent of moveIntents) {
        if (state.phase !== 'BATTLE' || state.battle === null) break;
        const pk = state.battle.phase.kind;
        if (pk !== 'IDLE' && pk !== 'HOLDING' && pk !== 'MOVING') break;
        state = dispatch(state, { type: 'BATTLE_INTENT', intent: moveIntent });
        if (state.battle !== null && state.battle.phase.kind === 'RESOLVING' && !capturedPlan) {
          capturedPlan = state.battle.phase.plan;
        }
      }
    }

    if (state.phase === 'BATTLE' && state.battle !== null && state.battle.phase.kind === 'MOVING') {
      const relAt = state.battle.phase.held ?? { row: 0, col: 0 };
      state = dispatch(state, {
        type: 'BATTLE_INTENT',
        intent: { type: 'GRAB_OR_RELEASE', at: relAt },
      });
      if (state.battle !== null && state.battle.phase.kind === 'RESOLVING' && !capturedPlan) {
        capturedPlan = state.battle.phase.plan;
      }
    }

    let safetySteps = 0;
    while (state.phase === 'BATTLE' && state.battle !== null && safetySteps < 200) {
      const pk = state.battle.phase.kind;
      if (pk === 'IDLE' || pk === 'VICTORY' || pk === 'DEFEAT') break;
      if (pk === 'RESOLVING' && !capturedPlan) capturedPlan = state.battle.phase.plan;
      state = dispatch(state, { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 250 } });
      safetySteps += 1;
    }

    const enemyHpAfter = state.battle?.enemy.hp ?? 0;
    if (state.battle?.enemy.phaseTransitionTriggered) {
      phaseTransitionTriggered = true;
    }
    const netDamage = Math.max(0, enemyHpBefore - enemyHpAfter);
    totalNetDamage += netDamage;
    if (netDamage <= 0) {
      zeroProgressStreak += 1;
      zeroProgressStreakMax = Math.max(zeroProgressStreakMax, zeroProgressStreak);
    } else {
      zeroProgressStreak = 0;
    }

    const leaderEval = capturedPlan?.leaderEval;
    // Wave boundaries are zero-based. With skyfall disabled all scored matches are direct.
    const firstWave = capturedPlan?.skyfallWaveReveals?.[0];
    const directCombos = firstWave ? firstWave.lastClusterIndex + 1 : capturedPlan?.baseCombos;
    turns.push({
      turnNumber,
      directCombos: directCombos ?? null,
      skyfallCombos:
        capturedPlan && directCombos !== undefined ? capturedPlan.baseCombos - directCombos : null,
      leaderBonusCombos: leaderEval?.bonusCombos ?? 0,
      baseCombos: capturedPlan?.baseCombos ?? 0,
      totalCombos: capturedPlan?.totalCombos ?? 0,
      shapes: capturedPlan ? collectShapes(capturedPlan) : [],
      leaderTier: leaderEval?.triggeredTier ?? 'none',
      leaderMultiplier: leaderEval?.atkMultiplier ?? 1,
      netDamage,
      absorbedAmount: capturedPlan?.totalAbsorbed ?? 0,
      enemyHpAfter,
      playerHpAfter: state.playerHp,
    });

    if (state.phase === 'RUN_DEFEAT') {
      outcome = 'DEFEAT';
      break;
    }
    if (state.phase !== 'BATTLE') {
      outcome = 'VICTORY';
      break;
    }
  }

  const softLock = outcome === 'TIMEOUT' || (outcome !== 'VICTORY' && zeroProgressStreak >= 3);
  if (outcome === 'TIMEOUT' && zeroProgressStreak >= 3) {
    outcome = 'SOFT_LOCK';
  }

  return {
    state,
    outcome,
    turns,
    totalNetDamage,
    zeroProgressStreakMax,
    softLock,
    phaseTransitionTriggered,
  };
}
