import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
  type DifficultyId,
} from '../../config';
import { reduceRun } from '../../domain/run/run-reducer';
import { EXECUTION_PROFILES } from '../types';
import { runMultiSeedRunSimulation } from './run-aggregate';
import { driveFloorBattle } from './run-battle-driver';
import { round2 } from './run-diagnostics';
import { getRunPolicy } from './run-policies';
import { RUN_POLICY_IDS, type RunFloorTurnTrace, type RunRecord } from './run-policy-types';
import { executeSingleRun } from './run-runner';

export const AUDIT_SEEDS = [4242, 2027, 31415] as const;
const DIFFICULTIES: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

function attackStats(turns: readonly RunFloorTurnTrace[]) {
  const damage = turns.reduce((sum, t) => sum + t.netDamage, 0);
  return {
    turns: turns.length,
    attackColor: turns.filter((t) => t.directAttackMatches > 0).length,
    positive: turns.filter((t) => t.netDamage > 0).length,
    meanDamage: turns.length ? round2(damage / turns.length) : null,
    floor: turns.filter((t) => t.leaderTier === 'floor').length,
    full: turns.filter((t) => t.leaderTier === 'full').length,
  };
}

function supplyStats(turns: readonly RunFloorTurnTrace[]) {
  const observations = turns.flatMap((t) => (t.supply ? [t.supply] : []));
  const short = observations.filter((s) => s.visible < 3);
  const carry = short.filter((s) => s.brushActive);
  const needsCast = short.filter((s) => !s.brushActive);
  const casts = needsCast.filter((s) => s.castBy !== null);
  const gaps = needsCast.filter((s) => s.minCooldown !== null && s.minCooldown > 0);
  return {
    observed: observations.length,
    boardShort: short.filter((s) => s.total < 3).length,
    visibleShort: short.length,
    brushActive: carry.length,
    matchedWithCarry: carry.filter((s) => s.directMatches > 0).length,
    cooling: short.filter((s) => s.minCooldown !== null && s.minCooldown > 0).length,
    unequipped: needsCast.filter((s) => s.minCooldown === null).length,
    cooldownGap: gaps.length,
    boardShortGap: gaps.filter((s) => s.total < 3).length,
    ready: needsCast.filter((s) => s.minCooldown === 0).length,
    casts: casts.length,
    subCasts: casts.filter((s) => s.castBy === 'sub').length,
    matchedAfterCast: casts.filter((s) => s.directMatches > 0).length,
  };
}

function combos(values: readonly number[]) {
  return {
    mean: values.length ? round2(values.reduce((sum, n) => sum + n, 0) / values.length) : null,
    zero: values.filter((n) => n === 0).length,
    one: values.filter((n) => n === 1).length,
    two: values.filter((n) => n === 2).length,
    threePlus: values.filter((n) => n >= 3).length,
  };
}

/** Count every attempted turn. Missing resolution plans never enter the zero-match bin. */
export function summarizeRuns(runs: readonly RunRecord[]) {
  const floors = runs.flatMap((run) => run.floors);
  const attempts = floors.flatMap((floor) => floor.turns);
  const turns = attempts.filter((t) => t.directCombos !== null);
  const low = turns.filter((t) => t.directCombos === 1 || t.directCombos === 2);
  return {
    runs: runs.length,
    cleared: runs.filter((r) => r.outcome === 'RUN_VICTORY').length,
    defeated: runs.filter((r) => r.outcome === 'RUN_DEFEAT').length,
    timeout: runs.filter((r) => r.outcome === 'TIMEOUT').length,
    stalledAtCap: runs.filter((r) => r.outcome === 'SOFT_LOCK').length,
    reached15: runs.filter((r) => r.reachedFloorNumber === 15).length,
    phaseShift: floors.filter((f) => f.floorNumber === 15 && f.phaseTransitionTriggered).length,
    drafts: floors.filter((f) => f.draftPickedUnitId !== null).length,
    bonuses: floors.filter((f) => f.bonusPickedId !== null).length,
    evolutions: floors.filter((f) => f.evolutionPicked !== null).length,
    attempts: attempts.length,
    unresolved: attempts.length - turns.length,
    direct: combos(turns.flatMap((t) => t.directCombos ?? [])),
    skyfall: combos(turns.flatMap((t) => t.skyfallCombos ?? [])),
    bonus: combos(turns.map((t) => t.leaderBonusCombos)),
    base: combos(turns.map((t) => t.baseCombos)),
    total: combos(turns.map((t) => t.totalCombos)),
    all: attackStats(turns),
    one: attackStats(low.filter((t) => t.directCombos === 1)),
    two: attackStats(low.filter((t) => t.directCombos === 2)),
    low: attackStats(low),
    lowWithoutSkyfall: attackStats(low.filter((t) => t.skyfallCombos === 0)),
    lowAttackWithoutSkyfall: attackStats(
      low.filter((t) => t.skyfallCombos === 0 && t.directAttackMatches > 0),
    ),
    supply: supplyStats(turns),
    attackRow: turns.filter((t) => t.directRows > 0).length,
    targetDouble: turns.filter((t) => (t.supply?.directMatches ?? 0) >= 2).length,
    healCross: turns.filter((t) => t.directHealCross).length,
    absorbed: turns.filter((t) => t.absorbedAmount > 0).length,
    bypassActive: turns.filter((t) => t.absorbBypassActive).length,
    voided: turns.filter((t) => t.voided).length,
    pierced: turns.filter((t) => t.piercedVoid).length,
    resolve: turns.filter((t) => t.resolveTriggered).length,
  };
}

export function runLowComboAudit(seeds: readonly number[]) {
  const thresholds = config.balanceThresholds;
  const difficulties = DIFFICULTIES.map((difficulty) => {
    const runConfig = projectRunConfigForDifficulty(
      PROVISIONAL_RUN_CONFIG,
      difficulty,
      config.enemyPresets,
    );
    // Preserve the original denominator, gates and diagnostic warnings verbatim.
    const baseline = runMultiSeedRunSimulation(runConfig, config, {
      seeds,
      thresholds,
      battleProfiles: EXECUTION_PROFILES,
    });
    const novice = seeds.flatMap((seed) =>
      RUN_POLICY_IDS.map((id) =>
        executeSingleRun(runConfig, config, {
          seed,
          policy: getRunPolicy(id),
          battleProfile: 'NOVICE',
          maxTurnsPerFloor: thresholds.maxTurns,
        }),
      ),
    );
    // The 15-turn cap belongs to the harness, not the game. Observe one more turn
    // from the untouched state without mixing it into any run, gate or distribution.
    const afterCap = novice.flatMap(({ record, state }) => {
      if (record.outcome !== 'TIMEOUT' && record.outcome !== 'SOFT_LOCK') return [];
      const next = driveFloorBattle(
        state,
        runConfig,
        config,
        'NOVICE',
        1,
        (current, intent) => reduceRun(current, intent, runConfig, config).state,
      );
      return [{ runId: record.runId, phase: next.state.phase, turn: next.turns[0] ?? null }];
    });
    const runs = [...baseline.runs, ...novice.map(({ record }) => record)];
    const profiles = [...EXECUTION_PROFILES, 'NOVICE' as const].map((profile) => ({
      profile,
      ...summarizeRuns(runs.filter((r) => r.battleProfile === profile)),
    }));
    return { difficulty, baseline: baseline.summary, profiles, runs, afterCap };
  });
  return {
    seeds,
    board: config.board,
    turnDurationMs: config.turnDurationMs,
    skyfall: config.skyfall,
    maxTurns: thresholds.maxTurns,
    difficulties,
  };
}
