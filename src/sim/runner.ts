import { encounterHp } from '../domain/encounter';
import { resolveActiveLeader, resolveActiveParty } from '../domain/leader';
import { createInitialState, reduce } from '../domain/reducer';
import type {
  DomainEvent,
  GameConfig,
  GameState,
  LeaderSlotPolicy,
  ResolutionPlan,
  ShapeTag,
} from '../domain/types';
import { evaluateBalanceReport, evaluateMultiSeedBalanceReport, round2, round3 } from './aggregate';
import { pickSkilledRotateAnchor, pickSkilledSkillSlot, planTurnMoves } from './policy';
import {
  EXECUTION_PROFILES,
  type BalanceReport,
  type BalanceThresholds,
  type ExecutionProfile,
  type MultiSeedBalanceReport,
  type ScenarioDef,
  type ScenarioOutcome,
  type ScenarioResult,
  type TurnTrace,
} from './types';

export { evaluateBalanceReport, evaluateMultiSeedBalanceReport };

function collectShapes(plan: ResolutionPlan): readonly ShapeTag[] {
  const seen = new Set<ShapeTag>();
  for (const cluster of plan.clusters) {
    for (const tag of cluster.shapes) {
      seen.add(tag);
    }
  }
  return [...seen];
}

function scenarioLeaderMeta(
  config: GameConfig,
  scenario: ScenarioDef,
): { readonly leaderId: string; readonly leaderName: string } {
  if (scenario.leaderPolicy.kind === 'NONE') {
    return { leaderId: 'NONE', leaderName: '리더 없음' };
  }
  const party = resolveActiveParty(config, scenario.partyPresetId);
  const leader = resolveActiveLeader(party, scenario.leaderSlotIndex, scenario.leaderPolicy);
  if (!leader || !leader.leaderSkill) {
    return { leaderId: `slot-${scenario.leaderSlotIndex}`, leaderName: '리더 없음' };
  }
  return {
    leaderId: leader.leaderSkill.id,
    leaderName: leader.leaderSkill.name,
  };
}

/**
 * Runs a single scenario strictly through src/domain createInitialState() and reduce().
 */
export function runScenario(
  scenario: ScenarioDef,
  config: GameConfig,
  thresholds: BalanceThresholds,
): ScenarioResult {
  const scenarioConfig: GameConfig = {
    ...config,
    leaderPolicy: scenario.leaderPolicy,
  };
  const leaderMeta = scenarioLeaderMeta(scenarioConfig, scenario);

  let state: GameState = createInitialState(
    scenarioConfig,
    scenario.seed,
    scenario.enemyPresetId,
    scenario.partyPresetId,
    scenario.leaderSlotIndex,
  );

  const turns: TurnTrace[] = [];
  let totalNetDamage = 0;
  let totalAbsorbed = 0;
  let zeroProgressStreak = 0;
  let minLeaderMultiplier = Infinity;
  let sumLeaderMultiplier = 0;
  let activeLeaderTurns = 0;
  let floorCollapseTurns = 0;
  let totalWireZaps = 0;
  let totalTapeBlocks = 0;
  let totalPoisonHits = 0;
  let totalHoverUses = 0;
  let totalRotateUses = 0;
  let totalSkillUses = 0;
  let outcome: ScenarioOutcome = 'TIMEOUT';

  for (let t = 0; t < thresholds.maxTurns; t += 1) {
    if (state.phase.kind === 'VICTORY') {
      outcome = 'VICTORY';
      break;
    }
    if (state.phase.kind === 'DEFEAT') {
      outcome = 'DEFEAT';
      break;
    }
    if (state.phase.kind !== 'IDLE') {
      break;
    }

    const turnNumber = state.turnNumber;
    const enemyHpBefore = encounterHp(state);

    let usedSkill = false;
    let usedHover = false;
    let usedRotate = false;
    let wireZaps = 0;
    let poisonHits = 0;
    let tapeBlocks = 0;
    let capturedPlan: ResolutionPlan | null = null;

    const recordEvents = (events: readonly DomainEvent[]): void => {
      for (const ev of events) {
        if (ev.type === 'SKILL_ACTIVATED') usedSkill = true;
        if (ev.type === 'PHASE_HOVER_CHANGED' && ev.active) usedHover = true;
        if (ev.type === 'ORB_ROTATED_2X2') usedRotate = true;
        if (ev.type === 'WIRE_ZAPPED') wireZaps += 1;
        if (ev.type === 'POISON_STEPPED') poisonHits += 1;
        if (ev.type === 'ACTION_BLOCKED' && ev.reason === 'tape') tapeBlocks += 1;
      }
    };

    if (scenario.profile === 'SKILLED') {
      const skillSlot = pickSkilledSkillSlot(state, scenarioConfig);
      if (skillSlot !== null) {
        const res = reduce(
          state,
          { type: 'TRIGGER_SKILL_SLOT', slotIndex: skillSlot },
          scenarioConfig,
        );
        state = res.state;
        recordEvents(res.events);
      }
      if (state.phase.kind === 'IDLE' || state.phase.kind === 'MOVING') {
        const rotateAnchor = pickSkilledRotateAnchor(state, scenarioConfig);
        if (rotateAnchor !== null) {
          const res = reduce(
            state,
            { type: 'AUX_ROTATE_2X2', anchor: rotateAnchor },
            scenarioConfig,
          );
          state = res.state;
          recordEvents(res.events);
        }
      }
    }

    const intents = planTurnMoves(state, scenarioConfig, scenario.profile);
    for (const intent of intents) {
      if (
        state.phase.kind !== 'IDLE' &&
        state.phase.kind !== 'HOLDING' &&
        state.phase.kind !== 'MOVING'
      ) {
        break;
      }
      const res = reduce(state, intent, scenarioConfig);
      state = res.state;
      recordEvents(res.events);
      if (state.phase.kind === 'RESOLVING' && capturedPlan === null) {
        capturedPlan = state.phase.plan;
      }
      if (state.phase.kind === 'DEFEAT' || state.phase.kind === 'VICTORY') {
        break;
      }
    }

    if (state.phase.kind === 'MOVING') {
      const relAt = state.phase.held ?? { row: 0, col: 0 };
      const res = reduce(state, { type: 'GRAB_OR_RELEASE', at: relAt }, scenarioConfig);
      state = res.state;
      recordEvents(res.events);
      if (state.phase.kind === 'RESOLVING' && capturedPlan === null) {
        capturedPlan = state.phase.plan;
      }
    }

    let safetySteps = 0;
    while (
      state.phase.kind !== 'IDLE' &&
      state.phase.kind !== 'VICTORY' &&
      state.phase.kind !== 'DEFEAT' &&
      safetySteps < 200
    ) {
      if (state.phase.kind === 'RESOLVING' && capturedPlan === null) {
        capturedPlan = state.phase.plan;
      }
      const res = reduce(state, { type: 'TICK', dtMs: 250 }, scenarioConfig);
      state = res.state;
      safetySteps += 1;
    }

    const netDamage = Math.max(0, enemyHpBefore - encounterHp(state));
    const absorbedAmount = capturedPlan?.totalAbsorbed ?? 0;
    totalNetDamage += netDamage;
    totalAbsorbed += absorbedAmount;

    if (netDamage <= 0) {
      zeroProgressStreak += 1;
    } else {
      zeroProgressStreak = 0;
    }

    const leaderEval = capturedPlan?.leaderEval;
    const leaderMult = leaderEval?.atkMultiplier ?? 1;
    const leaderTier = leaderEval?.triggeredTier ?? 'none';

    if (scenario.leaderPolicy.kind !== 'NONE') {
      activeLeaderTurns += 1;
      sumLeaderMultiplier += leaderMult;
      if (leaderMult < minLeaderMultiplier) {
        minLeaderMultiplier = leaderMult;
      }
      if (leaderMult <= 1.0) {
        floorCollapseTurns += 1;
      }
    }

    totalWireZaps += wireZaps;
    totalTapeBlocks += tapeBlocks;
    totalPoisonHits += poisonHits;
    if (usedHover) totalHoverUses += 1;
    if (usedRotate) totalRotateUses += 1;
    if (usedSkill) totalSkillUses += 1;

    turns.push({
      turnNumber,
      baseCombos: capturedPlan?.baseCombos ?? 0,
      totalCombos: capturedPlan?.totalCombos ?? 0,
      shapes: capturedPlan ? collectShapes(capturedPlan) : [],
      leaderTier,
      leaderMultiplier: leaderMult,
      leaderBonusCombos: leaderEval?.bonusCombos ?? 0,
      leaderReductionRate: leaderEval?.damageReductionRate ?? 0,
      netDamage,
      absorbedAmount,
      enemyHpAfter: encounterHp(state),
      playerHpAfter: state.player.hp,
      usedSkill,
      usedHover,
      usedRotate,
      wireZaps,
      poisonHits,
      tapeBlocks,
    });

    if (state.phase.kind === 'VICTORY') {
      outcome = 'VICTORY';
      break;
    }
    if (state.phase.kind === 'DEFEAT') {
      outcome = 'DEFEAT';
      break;
    }
  }

  const turnsPlayed = Math.max(1, turns.length);
  const avgDps = round2(totalNetDamage / turnsPlayed);
  const finalMinMult = Number.isFinite(minLeaderMultiplier) ? round3(minLeaderMultiplier) : 1;
  const avgLeaderMultiplier =
    activeLeaderTurns > 0 ? round3(sumLeaderMultiplier / activeLeaderTurns) : 1;

  const isSoftLock = outcome === 'TIMEOUT' || (outcome !== 'VICTORY' && zeroProgressStreak >= 3);
  if (outcome === 'TIMEOUT' && zeroProgressStreak >= 3) {
    outcome = 'SOFT_LOCK';
  }
  const earlyDeath = outcome === 'DEFEAT' && turns.length <= 2;

  const failureReasons: string[] = [];
  if (isSoftLock && (scenario.profile === 'BASELINE' || scenario.profile === 'SKILLED')) {
    failureReasons.push(
      outcome === 'SOFT_LOCK'
        ? `소프트락(순피해 0 루프 ${zeroProgressStreak}턴)`
        : `${thresholds.maxTurns}턴 내 처치 불가`,
    );
  }
  if (earlyDeath) {
    failureReasons.push(`2턴 내 즉사(${turns.length}턴)`);
  }
  if (
    scenario.profile === 'FLOOR' &&
    scenario.leaderPolicy.kind !== 'NONE' &&
    finalMinMult < thresholds.minFloorMultiplier
  ) {
    failureReasons.push(`저점 배수 미달(×${finalMinMult} < ×${thresholds.minFloorMultiplier})`);
  }

  return {
    scenarioId: scenario.scenarioId,
    seed: scenario.seed,
    enemyPresetId: scenario.enemyPresetId,
    partyPresetId: scenario.partyPresetId,
    leaderSlotIndex: scenario.leaderSlotIndex,
    leaderPolicyKind: scenario.leaderPolicy.kind,
    leaderId: leaderMeta.leaderId,
    leaderName: leaderMeta.leaderName,
    profile: scenario.profile,
    outcome,
    turnsPlayed: turns.length,
    totalNetDamage,
    totalAbsorbed,
    avgDps,
    minLeaderMultiplier: finalMinMult,
    avgLeaderMultiplier,
    floorCollapseTurns,
    activeLeaderTurns,
    softLock: isSoftLock && (scenario.profile === 'BASELINE' || scenario.profile === 'SKILLED'),
    earlyDeath,
    wireZaps: totalWireZaps,
    tapeBlocks: totalTapeBlocks,
    poisonHits: totalPoisonHits,
    hoverUses: totalHoverUses,
    rotateUses: totalRotateUses,
    skillUses: totalSkillUses,
    failureReasons,
    turns,
  };
}

export interface MatrixOptions {
  readonly seed: number;
  readonly thresholds: BalanceThresholds;
  readonly profiles?: readonly ExecutionProfile[];
  readonly enemyPresetIds?: readonly string[];
  readonly partyPresetIds?: readonly string[];
  readonly includeNoneBaseline?: boolean;
}

export interface MultiSeedOptions extends Omit<MatrixOptions, 'seed'> {
  readonly seeds: readonly number[];
}

export function buildScenarioMatrix(config: GameConfig, options: MatrixOptions): ScenarioDef[] {
  const profiles = options.profiles ?? EXECUTION_PROFILES;
  const enemyIds = options.enemyPresetIds ?? config.enemyPresets.map((p) => p.id);
  const partyIds =
    options.partyPresetIds ??
    (config.partyPresets && config.partyPresets.length > 0
      ? config.partyPresets.map((p) => p.id)
      : ['default']);
  const includeNone = options.includeNoneBaseline ?? true;

  const scenarios: ScenarioDef[] = [];
  for (const enemyPresetId of enemyIds) {
    for (const partyPresetId of partyIds) {
      const party = resolveActiveParty(config, partyPresetId);
      const leaderEntries: readonly {
        readonly slotIndex: number;
        readonly policy: LeaderSlotPolicy;
        readonly tag: string;
      }[] = [
        ...party.map((u) => ({
          slotIndex: u.slotIndex,
          policy: { kind: 'SELECTABLE_SLOT' as const },
          tag: `L${u.slotIndex}`,
        })),
        ...(includeNone
          ? [
              {
                slotIndex: 0,
                policy: { kind: 'NONE' as const },
                tag: 'NONE',
              },
            ]
          : []),
      ];

      for (const leader of leaderEntries) {
        for (const profile of profiles) {
          scenarios.push({
            scenarioId: `${enemyPresetId}__${partyPresetId}__${leader.tag}__${profile}`,
            seed: options.seed,
            enemyPresetId,
            partyPresetId,
            leaderSlotIndex: leader.slotIndex,
            leaderPolicy: leader.policy,
            profile,
          });
        }
      }
    }
  }
  return scenarios;
}

export function runBalanceMatrix(config: GameConfig, options: MatrixOptions): BalanceReport {
  const scenarios = buildScenarioMatrix(config, options);
  const results = scenarios.map((s) => runScenario(s, config, options.thresholds));
  return evaluateBalanceReport(options.seed, results, options.thresholds);
}

export function runMultiSeedBalance(
  config: GameConfig,
  options: MultiSeedOptions,
): MultiSeedBalanceReport {
  const perSeedReports = options.seeds.map((seed) =>
    runBalanceMatrix(config, {
      ...options,
      seed,
    }),
  );
  return evaluateMultiSeedBalanceReport(perSeedReports, options.thresholds);
}
