import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_PARTY,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import { findMatches } from '../src/domain/matching';
import { createInitialRunState, reduceRun } from '../src/domain/run/run-reducer';
import { runMultiSeedRunSimulation } from '../src/sim/run/run-aggregate';
import { getRunPolicy } from '../src/sim/run/run-policies';
import { executeSingleRun } from '../src/sim/run/run-runner';

const easy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, 'easy', config.enemyPresets);
const policy = getRunPolicy('NO_SWAP_PASSIVE');

describe('P0 low-combo diagnostics', () => {
  it('replays real swaps including misses, skill cooldowns and first-wave matches before refill', () => {
    const { record, state } = executeSingleRun(easy, config, {
      seed: 4242,
      policy,
      battleProfile: 'NOVICE',
      maxTurnsPerFloor: config.balanceThresholds.maxTurns,
      recordBattleIntents: true,
    });
    const turns = record.floors.flatMap((floor) => floor.turns);
    const matches: number[] = [];
    let replay = createInitialRunState(easy, config, record.seed);
    for (const intent of record.intents) {
      const result = reduceRun(replay, intent, easy, config);
      replay = result.state;
      if (replay.battle && result.battleEvents.some((event) => event.type === 'TURN_ENDED')) {
        matches.push(findMatches(replay.battle.board).length);
      }
    }
    expect(replay).toEqual(state);
    expect(turns.map((t) => t.directCombos)).toEqual(matches);
    expect(matches).toContain(0);
    expect(turns.some((t) => (t.skyfallCombos ?? 0) > 0)).toBe(true);
    expect(turns.some((t) => t.supply?.castBy === 'leader' && t.supply.directMatches > 0)).toBe(
      true,
    );
    expect(
      turns.some(
        (t) => t.supply?.brushActive && (t.supply.minCooldown ?? 0) > 0 && t.supply.castBy === null,
      ),
    ).toBe(true);
    // The pre-P1 party stopped just short of 2F on this path. Keep its original
    // timeout contract alongside the current starters' progress, without reseeding.
    const { record: prior } = executeSingleRun(
      { ...easy, startingRoster: PROVISIONAL_PARTY },
      config,
      {
        seed: record.seed,
        policy,
        battleProfile: 'NOVICE',
        maxTurnsPerFloor: config.balanceThresholds.maxTurns,
      },
    );
    expect(prior.floors.at(-1)).toMatchObject({ floorNumber: 2, outcome: 'TIMEOUT' });
    expect(prior.outcome).toBe('TIMEOUT');
    expect(prior.softLockCount).toBe(0);
    expect(record.floors[1]?.outcome).toBe('VICTORY');
  });

  it('still fails the existing gate when the harness runs out of turns while dealing damage', () => {
    const { summary } = runMultiSeedRunSimulation(easy, config, {
      seeds: [4242],
      policyIds: [policy.id],
      battleProfiles: ['FLOOR'],
      thresholds: { ...config.balanceThresholds, maxTurns: 1 },
    });
    expect(summary.timeoutCount).toBe(1);
    expect(summary.softLockCount).toBe(0);
    expect(summary.hardGates.find((gate) => gate.id === 'no-soft-lock')?.passed).toBe(false);
  });
});
