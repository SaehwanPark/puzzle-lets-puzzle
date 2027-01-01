import { encounterHp, focusEnemy } from '../../domain/encounter';
import { buildFloorBattleConfig } from '../../domain/run/run-reducer';
import type { RunConfig, RunIntent, RunState } from '../../domain/run/run-types';
import type { GameConfig, GameState, ResolutionPlan, ShapeTag } from '../../domain/types';
import { pickSkilledRotateAnchor, pickSkilledSkillSlot, planTurnMoves } from '../policy';
import { inspectSupply, planNoviceMoves } from './novice';
import type { FloorRunResult, RunBattleProfile, RunFloorTurnTrace } from './run-policy-types';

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

interface TurnContext {
  readonly start: GameState;
  readonly afterSkill: GameState | null;
  readonly state: RunState;
  readonly battleConfig: GameConfig;
  readonly supply: ReturnType<typeof inspectSupply>;
  readonly skillSlot: number | null;
  readonly capturedPlan: ResolutionPlan | null;
}

function captureTurn({
  start,
  afterSkill,
  state,
  battleConfig,
  supply,
  skillSlot,
  capturedPlan,
}: TurnContext): RunFloorTurnTrace {
  const enemyHpAfter = state.battle ? encounterHp(state.battle) : 0;
  const supplied =
    skillSlot !== null &&
    supply?.readySlots.includes(skillSlot) === true &&
    afterSkill?.usedSkillThisTurn === true;
  const absorbBypassActive =
    afterSkill?.activeBuffs.some((buff) => buff.kind === 'BYPASS_ABSORB') === true &&
    focusEnemy(start).gimmicks.some(
      (g) => g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB',
    );
  const leaderEval = capturedPlan?.leaderEval;
  // Wave boundaries are zero-based. With skyfall disabled all scored matches are direct.
  const firstWave = capturedPlan?.skyfallWaveReveals?.[0];
  const directCombos = firstWave ? firstWave.lastClusterIndex + 1 : capturedPlan?.baseCombos;
  const direct = capturedPlan?.clusters.slice(0, directCombos) ?? [];
  return {
    turnNumber: start.turnNumber,
    directCombos: directCombos ?? null,
    skyfallCombos:
      capturedPlan && directCombos !== undefined ? capturedPlan.baseCombos - directCombos : null,
    leaderBonusCombos: leaderEval?.bonusCombos ?? 0,
    directAttackMatches: direct.filter((c) =>
      battleConfig.party.some((u) => u.mainAttr === c.color || u.subAttr === c.color),
    ).length,
    directRows: direct.filter((c) => c.color !== 'heal' && c.shapes.includes('row')).length,
    directHealCross: direct.some((c) => c.color === 'heal' && c.shapes.includes('cross')),
    supply: supply
      ? {
          target: supply.target,
          total: start.board.cells.flat().filter((orb) => orb.color === supply.target).length,
          visible: supply.visible,
          brushActive: supply.brushActive,
          minCooldown: supply.minCooldown,
          castBy: supplied ? (skillSlot === start.leaderSlotIndex ? 'leader' : 'sub') : null,
          directMatches: direct.filter((c) => c.color === supply.target).length,
        }
      : null,
    voided: capturedPlan?.voidedAny ?? false,
    piercedVoid: capturedPlan?.piercedVoidAny ?? false,
    resolveTriggered: capturedPlan?.resolveTriggered ?? false,
    absorbBypassActive,
    baseCombos: capturedPlan?.baseCombos ?? 0,
    totalCombos: capturedPlan?.totalCombos ?? 0,
    shapes: capturedPlan ? collectShapes(capturedPlan) : [],
    leaderTier: leaderEval?.triggeredTier ?? 'none',
    leaderMultiplier: leaderEval?.atkMultiplier ?? 1,
    netDamage: Math.max(0, encounterHp(start) - enemyHpAfter),
    absorbedAmount: capturedPlan?.totalAbsorbed ?? 0,
    enemyHpAfter,
    playerHpAfter: state.playerHp,
  };
}

/**
 * Drives a single BATTLE floor strictly through reduceRun + existing combat policy.
 */
export function driveFloorBattle(
  initialState: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  battleProfile: RunBattleProfile,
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
    const start = state.battle;
    const supply = inspectSupply(start, battleConfig);
    let capturedPlan: ResolutionPlan | null = null;

    const skillSlot =
      battleProfile === 'SKILLED'
        ? pickSkilledSkillSlot(start, battleConfig)
        : battleProfile === 'NOVICE' && supply && supply.visible < 3 && !supply.brushActive
          ? (supply.readySlots[0] ?? null)
          : null;
    if (skillSlot !== null) {
      state = dispatch(state, {
        type: 'BATTLE_INTENT',
        intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: skillSlot },
      });
    }
    const afterSkill = state.battle;
    if (
      battleProfile === 'SKILLED' &&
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

    if (state.phase === 'BATTLE' && state.battle !== null) {
      const moveIntents =
        battleProfile === 'NOVICE'
          ? planNoviceMoves(state.battle, supply?.target)
          : planTurnMoves(state.battle, battleConfig, battleProfile);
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

    if (state.battle?.encounter.enemies.some((e) => e.phaseTransitionTriggered)) {
      phaseTransitionTriggered = true;
    }
    const turn = captureTurn({
      start,
      afterSkill,
      state,
      battleConfig,
      supply,
      skillSlot,
      capturedPlan,
    });
    turns.push(turn);
    totalNetDamage += turn.netDamage;
    if (turn.netDamage <= 0) {
      zeroProgressStreak += 1;
      zeroProgressStreakMax = Math.max(zeroProgressStreakMax, zeroProgressStreak);
    } else {
      zeroProgressStreak = 0;
    }

    if (state.phase === 'RUN_DEFEAT') {
      outcome = 'DEFEAT';
      break;
    }
    if (state.phase !== 'BATTLE') {
      outcome = 'VICTORY';
      break;
    }
  }

  // Preserve the existing three-turn stall warning, including on defeat. Hitting the
  // harness cap while still making progress is a timeout, not evidence of a stall.
  const softLock = outcome !== 'VICTORY' && zeroProgressStreak >= 3;
  if (outcome === 'TIMEOUT' && softLock) {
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
