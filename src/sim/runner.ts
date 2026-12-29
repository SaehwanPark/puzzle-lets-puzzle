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
import { pickSkilledRotateAnchor, pickSkilledSkillSlot, planTurnMoves } from './policy';
import {
  EXECUTION_PROFILES,
  type BalanceReport,
  type BalanceSummary,
  type BalanceThresholds,
  type DominanceWarning,
  type ExecutionProfile,
  type GroupSpreadStats,
  type ScenarioDef,
  type ScenarioOutcome,
  type ScenarioResult,
  type TurnTrace,
  type VulnerableScenarioEntry,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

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
    const enemyHpBefore = state.enemy.hp;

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

    // SKILLED: activate counter skill & optional lock-cracking rotate before planning board drag
    // so the move planner observes the real post-skill / post-rotate board state.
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

    // If a turn started MOVING (e.g., via rotate) but still hasn't released, release cleanly.
    if (state.phase.kind === 'MOVING') {
      const relAt = state.phase.held ?? { row: 0, col: 0 };
      const res = reduce(state, { type: 'GRAB_OR_RELEASE', at: relAt }, scenarioConfig);
      state = res.state;
      recordEvents(res.events);
      if (state.phase.kind === 'RESOLVING' && capturedPlan === null) {
        capturedPlan = state.phase.plan;
      }
    }

    // Advance ticks until the turn cleanly finishes (or time expires / battle ends).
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

    const netDamage = Math.max(0, enemyHpBefore - state.enemy.hp);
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
      enemyHpAfter: state.enemy.hp,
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

function computeDominanceWarnings(
  results: readonly ScenarioResult[],
  profiles: readonly ExecutionProfile[],
): DominanceWarning[] {
  const warnings: DominanceWarning[] = [];
  for (const profile of profiles) {
    if (profile === 'FLOOR') continue;
    const active = results.filter(
      (r) => r.profile === profile && r.leaderPolicyKind !== 'NONE' && r.outcome === 'VICTORY',
    );
    const enemyIds = [...new Set(active.map((r) => r.enemyPresetId))];
    const leaderIds = [...new Set(active.map((r) => r.leaderId))];
    if (enemyIds.length < 2 || leaderIds.length < 2) continue;

    const avgByLeader = new Map<string, { name: string; totalTtk: number; count: number }>();
    const winsByLeader = new Map<string, number>();

    for (const enemyId of enemyIds) {
      const enemyRuns = active.filter((r) => r.enemyPresetId === enemyId);
      let bestLeaderId = '';
      let bestEnemyAvg = Infinity;
      for (const lid of leaderIds) {
        const subset = enemyRuns.filter((r) => r.leaderId === lid);
        if (subset.length === 0) continue;
        const avgTtk = subset.reduce((s, r) => s + r.turnsPlayed, 0) / subset.length;
        if (avgTtk < bestEnemyAvg) {
          bestEnemyAvg = avgTtk;
          bestLeaderId = lid;
        }
      }
      if (bestLeaderId) {
        winsByLeader.set(bestLeaderId, (winsByLeader.get(bestLeaderId) ?? 0) + 1);
      }
    }

    for (const r of active) {
      const cur = avgByLeader.get(r.leaderId) ?? {
        name: r.leaderName,
        totalTtk: 0,
        count: 0,
      };
      cur.totalTtk += r.turnsPlayed;
      cur.count += 1;
      avgByLeader.set(r.leaderId, cur);
    }

    const sorted = [...avgByLeader.entries()]
      .map(([id, v]) => ({ id, name: v.name, avgTtk: v.totalTtk / v.count }))
      .sort((a, b) => a.avgTtk - b.avgTtk);

    const first = sorted[0];
    const second = sorted[1];
    if (!first || !second) continue;

    const wonAll = (winsByLeader.get(first.id) ?? 0) === enemyIds.length;
    const speedupRatio = first.avgTtk > 0 ? second.avgTtk / first.avgTtk : Infinity;
    if (wonAll && first.avgTtk <= second.avgTtk * 0.65) {
      warnings.push({
        profile,
        leaderId: first.id,
        leaderName: first.name,
        avgTtk: round2(first.avgTtk),
        runnerUpLeaderId: second.id,
        runnerUpAvgTtk: round2(second.avgTtk),
        speedupRatio: round2(speedupRatio),
      });
    }
  }
  return warnings;
}

function rankVulnerableScenarios(
  results: readonly ScenarioResult[],
  limit = 5,
): VulnerableScenarioEntry[] {
  const severity = (r: ScenarioResult): number => {
    if (r.softLock) return 0;
    if (r.earlyDeath) return 1;
    if (r.outcome === 'DEFEAT') return 2;
    if (r.outcome === 'SOFT_LOCK' || r.outcome === 'TIMEOUT') return 3;
    if (r.profile === 'FLOOR' && r.leaderPolicyKind !== 'NONE' && r.minLeaderMultiplier <= 1.0) {
      return 4;
    }
    return 5;
  };

  // Prioritize active-leader runs first for practical browser playtesting; keep NONE only if none exist.
  const activeOnly = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  const pool = activeOnly.length > 0 ? activeOnly : results;

  const sorted = [...pool].sort((a, b) => {
    const sa = severity(a);
    const sb = severity(b);
    if (sa !== sb) return sa - sb;
    if (a.turnsPlayed !== b.turnsPlayed) return b.turnsPlayed - a.turnsPlayed;
    if (a.avgDps !== b.avgDps) return a.avgDps - b.avgDps;
    return a.scenarioId.localeCompare(b.scenarioId);
  });

  const seenEnemyParty = new Set<string>();
  const seenCombo = new Set<string>();
  const picked: VulnerableScenarioEntry[] = [];
  const pushEntry = (r: ScenarioResult): void => {
    const primaryReason =
      r.failureReasons[0] ??
      (r.outcome === 'SOFT_LOCK'
        ? `소프트락(${r.turnsPlayed}턴, DPS ${r.avgDps})`
        : r.outcome === 'DEFEAT'
          ? `패배(${r.turnsPlayed}턴)`
          : r.outcome === 'TIMEOUT'
            ? `시간초과(${r.turnsPlayed}턴)`
            : `느린 처치(${r.turnsPlayed}턴, DPS ${r.avgDps})`);

    picked.push({
      scenarioId: r.scenarioId,
      label: `${r.enemyPresetId} · ${r.partyPresetId} · ${r.leaderName} (${r.profile})`,
      seed: r.seed,
      leaderSlotIndex: r.leaderSlotIndex,
      leaderPolicyKind: r.leaderPolicyKind,
      partyPresetId: r.partyPresetId,
      enemyPresetId: r.enemyPresetId,
      profile: r.profile,
      reason: primaryReason,
      outcome: r.outcome,
      turnsPlayed: r.turnsPlayed,
      avgDps: r.avgDps,
      minFloorMult: r.minLeaderMultiplier,
    });
  };

  // First pass: diversify across (enemy, party) pairs so the browser loader surfaces distinct matchups.
  for (const r of sorted) {
    const epKey = `${r.enemyPresetId}__${r.partyPresetId}`;
    const comboKey = `${epKey}__${r.leaderSlotIndex}`;
    if (seenEnemyParty.has(epKey)) continue;
    seenEnemyParty.add(epKey);
    seenCombo.add(comboKey);
    pushEntry(r);
    if (picked.length >= limit) return picked;
  }

  // Second pass: fill remaining slots with distinct (enemy, party, leader) combos.
  for (const r of sorted) {
    const comboKey = `${r.enemyPresetId}__${r.partyPresetId}__${r.leaderSlotIndex}`;
    if (seenCombo.has(comboKey)) continue;
    seenCombo.add(comboKey);
    pushEntry(r);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function evaluateBalanceReport(
  seed: number,
  results: readonly ScenarioResult[],
  thresholds: BalanceThresholds,
): BalanceReport {
  const enemyIds = [...new Set(results.map((r) => r.enemyPresetId))];
  const profiles = [...new Set(results.map((r) => r.profile))];
  const groups: GroupSpreadStats[] = [];

  let worstTtkSpread: number | null = null;
  let worstDpsSpread: number | null = null;
  let infiniteDpsGroupCount = 0;

  for (const enemyPresetId of enemyIds) {
    for (const profile of profiles) {
      const groupAll = results.filter(
        (r) => r.enemyPresetId === enemyPresetId && r.profile === profile,
      );
      const activeRuns = groupAll.filter((r) => r.leaderPolicyKind !== 'NONE');
      const noneRuns = groupAll.filter((r) => r.leaderPolicyKind === 'NONE');
      const cleared = activeRuns.filter((r) => r.outcome === 'VICTORY');
      const softLockRuns = activeRuns.filter((r) => r.softLock).length;
      const defeatRuns = activeRuns.filter((r) => r.outcome === 'DEFEAT').length;

      const minTtk = cleared.length > 0 ? Math.min(...cleared.map((r) => r.turnsPlayed)) : null;
      const maxTtk = cleared.length > 0 ? Math.max(...cleared.map((r) => r.turnsPlayed)) : null;
      const ttkSpreadRatio =
        minTtk !== null && maxTtk !== null && minTtk > 0 ? round2(maxTtk / minTtk) : null;

      const dpsValues = activeRuns.map((r) => r.avgDps);
      const minDps = dpsValues.length > 0 ? Math.min(...dpsValues) : 0;
      const maxDps = dpsValues.length > 0 ? Math.max(...dpsValues) : 0;
      const dpsSpreadRatio = minDps > 0 ? round2(maxDps / minDps) : maxDps > 0 ? Infinity : 1;

      const noneCleared = noneRuns.filter((r) => r.outcome === 'VICTORY');
      const noneBaselineAvgTtk =
        noneCleared.length > 0
          ? round2(noneCleared.reduce((s, r) => s + r.turnsPlayed, 0) / noneCleared.length)
          : null;
      const noneBaselineAvgDps =
        noneRuns.length > 0
          ? round2(noneRuns.reduce((s, r) => s + r.avgDps, 0) / noneRuns.length)
          : 0;

      const ttkPassed =
        ttkSpreadRatio === null
          ? cleared.length === 0
          : ttkSpreadRatio <= thresholds.maxTtkSpreadRatio;
      const dpsPassed = dpsSpreadRatio <= thresholds.maxDpsSpreadRatio;

      if (profile === 'BASELINE' || profile === 'SKILLED') {
        if (ttkSpreadRatio !== null) {
          worstTtkSpread =
            worstTtkSpread === null ? ttkSpreadRatio : Math.max(worstTtkSpread, ttkSpreadRatio);
        }
        if (minDps === 0 && maxDps > 0) {
          infiniteDpsGroupCount += 1;
        }
        worstDpsSpread =
          worstDpsSpread === null ? dpsSpreadRatio : Math.max(worstDpsSpread, dpsSpreadRatio);
      }

      groups.push({
        enemyPresetId,
        profile,
        totalRuns: activeRuns.length,
        clearedRuns: cleared.length,
        softLockRuns,
        defeatRuns,
        minTtk,
        maxTtk,
        ttkSpreadRatio,
        minDps,
        maxDps,
        dpsSpreadRatio,
        noneBaselineAvgTtk,
        noneBaselineAvgDps,
        ttkPassed,
        dpsPassed,
      });
    }
  }

  const activeLeaderScenarios = results.filter((r) => r.leaderPolicyKind !== 'NONE');
  const noneBaselineScenarios = results.filter((r) => r.leaderPolicyKind === 'NONE');
  const softLockCount = activeLeaderScenarios.filter((r) => r.softLock).length;
  const earlyDeathCount = activeLeaderScenarios.filter((r) => r.earlyDeath).length;
  const defeatCount = activeLeaderScenarios.filter((r) => r.outcome === 'DEFEAT').length;
  const timeoutCount = activeLeaderScenarios.filter(
    (r) => r.outcome === 'TIMEOUT' || r.outcome === 'SOFT_LOCK',
  ).length;

  const floorActive = activeLeaderScenarios.filter((r) => r.profile === 'FLOOR');
  const floorTotalTurns = floorActive.reduce((s, r) => s + r.activeLeaderTurns, 0);
  const floorCollapseTurns = floorActive.reduce((s, r) => s + r.floorCollapseTurns, 0);
  const floorCollapseRate = floorTotalTurns > 0 ? round3(floorCollapseTurns / floorTotalTurns) : 0;
  const minFloorMultiplier =
    floorActive.length > 0
      ? round3(Math.min(...floorActive.map((r) => r.minLeaderMultiplier)))
      : null;

  const totalWireZaps = activeLeaderScenarios.reduce((s, r) => s + r.wireZaps, 0);
  const totalTapeBlocks = activeLeaderScenarios.reduce((s, r) => s + r.tapeBlocks, 0);
  const totalPoisonHits = activeLeaderScenarios.reduce((s, r) => s + r.poisonHits, 0);
  const totalHoverUses = activeLeaderScenarios.reduce((s, r) => s + r.hoverUses, 0);
  const totalRotateUses = activeLeaderScenarios.reduce((s, r) => s + r.rotateUses, 0);
  const totalSkillUses = activeLeaderScenarios.reduce((s, r) => s + r.skillUses, 0);

  const dominanceWarnings = computeDominanceWarnings(results, profiles);

  const failedChecks: string[] = [];
  if (softLockCount > 0) {
    failedChecks.push(`소프트락 ${softLockCount}건 (기준: 0건)`);
  }
  if (earlyDeathCount > 0) {
    failedChecks.push(`2턴 내 즉사 ${earlyDeathCount}건 (기준: 0건)`);
  }
  if (floorCollapseTurns > 0) {
    failedChecks.push(
      `FLOOR 리더 배수 1.0x 추락 ${floorCollapseTurns}/${floorTotalTurns}턴 (${round2(floorCollapseRate * 100)}%, 기준: 0%)`,
    );
  }
  if (minFloorMultiplier !== null && minFloorMultiplier < thresholds.minFloorMultiplier) {
    failedChecks.push(
      `최소 저점 배수 ×${minFloorMultiplier} (기준: ≥ ×${thresholds.minFloorMultiplier})`,
    );
  }
  if (worstTtkSpread !== null && worstTtkSpread > thresholds.maxTtkSpreadRatio) {
    failedChecks.push(
      `최대 TTK 격차 ${worstTtkSpread}x (기준: ≤ ${thresholds.maxTtkSpreadRatio}x)`,
    );
  }
  if (worstDpsSpread !== null && worstDpsSpread > thresholds.maxDpsSpreadRatio) {
    const worstLabel = Number.isFinite(worstDpsSpread) ? `${worstDpsSpread}x` : 'Infinity';
    const infDetail =
      infiniteDpsGroupCount > 0 ? ` (minDPS=0 무한대 그룹 ${infiniteDpsGroupCount}개)` : '';
    failedChecks.push(
      `최대 DPS 격차 ${worstLabel}${infDetail} (기준: ≤ ${thresholds.maxDpsSpreadRatio}x)`,
    );
  }
  if (dominanceWarnings.length > 0) {
    failedChecks.push(`단일 리더 독주 경고 ${dominanceWarnings.length}건`);
  }

  const summary: BalanceSummary = {
    totalScenarios: results.length,
    activeLeaderScenarios: activeLeaderScenarios.length,
    noneBaselineScenarios: noneBaselineScenarios.length,
    softLockCount,
    earlyDeathCount,
    defeatCount,
    timeoutCount,
    floorTotalTurns,
    floorCollapseTurns,
    floorCollapseRate,
    minFloorMultiplier,
    maxTtkSpreadRatio: worstTtkSpread,
    maxDpsSpreadRatio: worstDpsSpread,
    infiniteDpsGroupCount,
    totalWireZaps,
    totalTapeBlocks,
    totalPoisonHits,
    totalHoverUses,
    totalRotateUses,
    totalSkillUses,
    dominanceWarnings,
    passed: failedChecks.length === 0,
    failedChecks,
  };

  return {
    seed,
    thresholds,
    results,
    groups,
    summary,
    topVulnerable: rankVulnerableScenarios(results, 5),
  };
}

export function runBalanceMatrix(config: GameConfig, options: MatrixOptions): BalanceReport {
  const scenarios = buildScenarioMatrix(config, options);
  const results = scenarios.map((s) => runScenario(s, config, options.thresholds));
  return evaluateBalanceReport(options.seed, results, options.thresholds);
}
