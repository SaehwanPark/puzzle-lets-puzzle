import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_RUN_CONFIG } from '../src/config/provisional';
import { getEligibleEvolutionUnitIds } from '../src/domain/run/run-evolution';
import {
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
  resolveRunActiveUnits,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';

const BENCH_START_CONFIG: RunConfig = {
  ...PROVISIONAL_RUN_CONFIG,
  startingBenchIds: ['proto-time-stopper', 'proto-ward-keeper'],
};

function assertRosterInvariants(state: RunState, maxActiveUnits: number): void {
  const rosterIds = new Set(state.roster.map((u) => u.id));
  expect(state.activeUnitIds).toHaveLength(maxActiveUnits);
  const activeSet = new Set(state.activeUnitIds);
  const benchSet = new Set(state.benchUnitIds);
  expect(activeSet.size).toBe(state.activeUnitIds.length);
  expect(benchSet.size).toBe(state.benchUnitIds.length);
  for (const id of activeSet) {
    expect(benchSet.has(id)).toBe(false);
  }
  expect(new Set([...activeSet, ...benchSet])).toEqual(rosterIds);
  expect(state.leaderSlotIndex).toBeGreaterThanOrEqual(0);
  expect(state.leaderSlotIndex).toBeLessThan(state.activeUnitIds.length);
}

function forceWinCurrentBattle(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase !== 'BATTLE' || state.battle === null) {
    throw new Error(`Expected BATTLE phase, got ${state.phase}`);
  }
  const resolvingState: RunState = {
    ...state,
    battle: {
      ...state.battle,
      encounter: updateTarget(state.battle, { hp: 1 }),
      phase: {
        kind: 'RESOLVING',
        plan: {
          clusters: [],
          leaderEval: {
            leaderUnitId: null,
            leaderSlotIndex: null,
            leaderMainAttr: null,
            triggeredTier: 'none',
            atkMultiplier: 1,
            matchingAttrBonusRate: 0,
            damageReductionRate: 0,
            bonusCombos: 0,
            skillBonusApplied: false,
          },
          baseCombos: 1,
          countupSteps: [],
          packets: [],
          totalCombos: 1,
          totalHeal: 0,
          totalNetDamage: 1,
          totalAbsorbed: 0,
          lShapeCount: 0,
          crossCount: 0,
          clearedLockCount: 0,
          cleansedDarkCount: 0,
          lShapeShieldRate: 0,
          piercedVoidAny: false,
          absorbedAny: false,
          voidedAny: false,
          resolveTriggered: false,
          followUpDamage: 0,
          enemyHpAfter: 0,
          enemyResults: [{ enemyId: focusEnemy(state.battle).id, hpAfter: 0 }],
          bonusRatio: 0,
          bonusMultiplier: 1,
        },
        revealedCount: 0,
        stepTimerMs: 0,
        cleanFinish: false,
        remainingMsAtEnd: 0,
      },
    },
  };
  return reduceRun(
    resolvingState,
    { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 100 } },
    runConfig,
    PROVISIONAL_CONFIG,
  ).state;
}

function resolveRewardStep(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase === 'DRAFT_REWARD') {
    const unitId = state.pendingDraftUnitIds[0];
    if (!unitId) throw new Error('Expected at least one draft candidate');
    return reduceRun(state, { type: 'PICK_DRAFT_UNIT', unitId }, runConfig, PROVISIONAL_CONFIG)
      .state;
  }
  if (state.phase === 'BONUS_REWARD') {
    const bonusId = state.pendingBonusOptions[0]?.id;
    if (!bonusId) throw new Error('Expected at least one bonus option');
    return reduceRun(state, { type: 'PICK_RUN_BONUS', bonusId }, runConfig, PROVISIONAL_CONFIG)
      .state;
  }
  if (state.phase === 'EVOLVE_REWARD') {
    const unitId = getEligibleEvolutionUnitIds(state, runConfig.evolutionCatalog)[0];
    if (!unitId) throw new Error('Expected at least one eligible roster unit to evolve');
    return reduceRun(
      state,
      { type: 'PICK_EVOLUTION', unitId, branch: 'A' },
      runConfig,
      PROVISIONAL_CONFIG,
    ).state;
  }
  return state;
}

describe('Slice 3b-1 run domain contracts', () => {
  it('(1) starts with 4 active + 0 bench by default and preserves swap/leader invariants via startingBenchIds', () => {
    const defaultStart = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    expect(defaultStart.activeUnitIds).toHaveLength(4);
    expect(defaultStart.benchUnitIds).toHaveLength(0);
    expect(defaultStart.roster).toHaveLength(4);
    assertRosterInvariants(defaultStart, PROVISIONAL_RUN_CONFIG.maxActiveUnits);

    let state = createInitialRunState(BENCH_START_CONFIG, PROVISIONAL_CONFIG, 4242);
    assertRosterInvariants(state, BENCH_START_CONFIG.maxActiveUnits);
    expect(state.benchUnitIds).toHaveLength(2);

    state = reduceRun(
      state,
      { type: 'SELECT_RUN_LEADER', slotIndex: 1 },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.leaderSlotIndex).toBe(1);

    const benchId = state.benchUnitIds[0];
    const outgoingId = state.activeUnitIds[1];
    expect(benchId).toBeDefined();
    expect(outgoingId).toBeDefined();
    if (!benchId || !outgoingId) return;

    const swapped = reduceRun(
      state,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 1, benchUnitId: benchId },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    );
    state = swapped.state;
    assertRosterInvariants(state, BENCH_START_CONFIG.maxActiveUnits);
    expect(state.activeUnitIds[1]).toBe(benchId);
    expect(state.benchUnitIds[0]).toBe(outgoingId);
    expect(state.leaderSlotIndex).toBe(1);
    expect(swapped.runEvents).toEqual([
      {
        type: 'ROSTER_SWAPPED',
        activeSlotIndex: 1,
        outgoingUnitId: outgoingId,
        incomingUnitId: benchId,
      },
    ]);

    const activeUnits = resolveRunActiveUnits(state, BENCH_START_CONFIG);
    expect(activeUnits.map((u) => u.slotIndex)).toEqual([0, 1, 2, 3]);
    expect(activeUnits.map((u) => u.skill.keyLabel)).toEqual(['Q', 'W', 'E', 'R']);

    // Swapping and leader selection during BATTLE must be rejected.
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.phase).toBe('BATTLE');
    expect(
      reduceRun(
        state,
        { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId: outgoingId },
        BENCH_START_CONFIG,
        PROVISIONAL_CONFIG,
      ).state,
    ).toBe(state);
    expect(
      reduceRun(
        state,
        { type: 'SELECT_RUN_LEADER', slotIndex: 3 },
        BENCH_START_CONFIG,
        PROVISIONAL_CONFIG,
      ).state,
    ).toBe(state);
    assertRosterInvariants(state, BENCH_START_CONFIG.maxActiveUnits);
  });

  it('(2) guarantees SCOUT preview matches START_FLOOR_BATTLE across the full 10-floor reward loop', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 7777);
    const expectedPostFloorPhases = [
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'EVOLVE_REWARD',
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'EVOLVE_REWARD',
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'DRAFT_REWARD',
      'BONUS_REWARD',
      'RUN_VICTORY',
    ] as const;

    for (let floorIdx = 0; floorIdx < PROVISIONAL_RUN_CONFIG.floors.length; floorIdx += 1) {
      expect(state.phase).toBe('SCOUT');
      expect(state.floorIndex).toBe(floorIdx);

      const preview = createFloorScoutPreview(state, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
      const started = reduceRun(
        state,
        { type: 'START_FLOOR_BATTLE' },
        PROVISIONAL_RUN_CONFIG,
        PROVISIONAL_CONFIG,
      );
      const battle = started.state.battle;
      expect(battle).not.toBeNull();
      if (!battle) return;

      expect(focusEnemy(battle).presetId).toBe(preview.enemyPreset.id);
      expect(focusEnemy(battle).name).toBe(preview.enemyPreset.name);
      expect(focusEnemy(battle).attr).toBe(preview.enemyPreset.attr);
      expect(focusEnemy(battle).maxHp).toBe(preview.enemyPreset.maxHp);
      expect(focusEnemy(battle).gimmicks).toEqual(preview.enemyPreset.gimmicks);
      expect(battle.board).toEqual(preview.board);
      expect(battle.hazards).toEqual(preview.hazards);
      expect(battle.telegraphedHazards).toEqual(preview.telegraphedHazards);

      state = forceWinCurrentBattle(started.state, PROVISIONAL_RUN_CONFIG);
      expect(state.phase).toBe(expectedPostFloorPhases[floorIdx]);
      if (state.phase !== 'RUN_VICTORY') {
        state = resolveRewardStep(state, PROVISIONAL_RUN_CONFIG);
      }
    }

    expect(state.phase).toBe('RUN_VICTORY');
    expect(state.roster).toHaveLength(10); // 4 starters + 6 drafted units (1/3/6/8/11/13F)
    expect(state.benchUnitIds).toHaveLength(6);
    expect(Object.keys(state.evolvedUnits)).toHaveLength(2); // 5F + 10F boss evolutions
    assertRosterInvariants(state, PROVISIONAL_RUN_CONFIG.maxActiveUnits);
  });

  it('(3) clamps inter-floor auto heal, carries HP across floors, and handles DEFEAT -> RESTART', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 1234);

    // Clear floor 1 at near-full HP (max - 10): auto heal (25% = 30) clamps to maxPlayerHp.
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    if (!state.battle) return;
    state = {
      ...state,
      battle: { ...state.battle, player: { ...state.battle.player, hp: state.maxPlayerHp - 10 } },
    };
    const clear1 = forceWinCurrentBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(clear1.phase).toBe('DRAFT_REWARD');
    expect(clear1.lastFloorHealAmount).toBe(10);
    expect(clear1.playerHp).toBe(clear1.maxPlayerHp);

    // Pick draft -> floor 2 SCOUT -> clear floor 2 at HP 20 -> auto heal +30 = 50.
    state = resolveRewardStep(clear1, PROVISIONAL_RUN_CONFIG);
    expect(state.phase).toBe('SCOUT');
    expect(state.floorIndex).toBe(1);
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    if (!state.battle) return;
    state = {
      ...state,
      battle: { ...state.battle, player: { ...state.battle.player, hp: 20 } },
    };
    const clear2 = forceWinCurrentBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(clear2.phase).toBe('BONUS_REWARD');
    expect(clear2.lastFloorHealAmount).toBe(30);
    expect(clear2.playerHp).toBe(50);

    // Choose ATK bonus (no extra heal) so HP stays 50 entering floor 3 battle.
    state = reduceRun(
      clear2,
      { type: 'PICK_RUN_BONUS', bonusId: 'bonus-atk-15' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.battle?.player.hp).toBe(50);

    // Simulate DEFEAT during ENEMY_ACTING.
    if (!state.battle) return;
    const losingState: RunState = {
      ...state,
      battle: {
        ...state.battle,
        player: { ...state.battle.player, hp: 10 },
        phase: {
          kind: 'ENEMY_ACTING',
          timerMs: 10,
          attacks: [{ enemyId: focusEnemy(state.battle).id, rawDamage: 20, damage: 20 }],
          wasDelayed: false,
          delayedEnemyIds: [],
          transitionedEnemyIds: [],
          shieldReductionRate: 0,
        },
      },
    };
    const defeated = reduceRun(
      losingState,
      { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 50 } },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(defeated.state.phase).toBe('RUN_DEFEAT');
    expect(defeated.state.playerHp).toBe(0);
    expect(defeated.runEvents.some((e) => e.type === 'RUN_LOST')).toBe(true);

    // RESTART_RUN resets to floor 1 SCOUT with 4+0 roster, full HP, and cleared modifiers.
    const restarted = reduceRun(
      defeated.state,
      { type: 'RESTART_RUN', seed: 9999 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(restarted.state.phase).toBe('SCOUT');
    expect(restarted.state.floorIndex).toBe(0);
    expect(restarted.state.playerHp).toBe(PROVISIONAL_CONFIG.player.maxHp);
    expect(restarted.state.roster).toHaveLength(4);
    expect(restarted.state.benchUnitIds).toHaveLength(0);
    expect(restarted.state.runModifiers).toEqual({ atkBonusRate: 0, bonusMaxHp: 0 });
    expect(restarted.state.runSeed).toBe(9999);
  });

  it('(4) precharges rested bench units to cooldown 0 when benchRestPrecharge is enabled', () => {
    let state = createInitialRunState(BENCH_START_CONFIG, PROVISIONAL_CONFIG, 4242);
    const benchUnitId = state.benchUnitIds[0];
    const activeUnitId = state.activeUnitIds[0];
    expect(benchUnitId).toBeDefined();
    expect(activeUnitId).toBeDefined();
    if (!benchUnitId || !activeUnitId) return;

    state = { ...state, unitCooldowns: { [benchUnitId]: 3 } };
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    state = reduceRun(
      state,
      { type: 'BATTLE_INTENT', intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const activeCdAfterCast = state.battle?.skills[0]?.remainingCooldown ?? 0;
    expect(activeCdAfterCast).toBeGreaterThan(0);

    state = forceWinCurrentBattle(state, BENCH_START_CONFIG);
    expect(state.restedUnitIds).toContain(benchUnitId);
    expect(state.unitCooldowns[benchUnitId]).toBe(0);
    expect(state.unitCooldowns[activeUnitId]).toBe(activeCdAfterCast);

    state = resolveRewardStep(state, BENCH_START_CONFIG);
    state = reduceRun(
      state,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const floor2Battle = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      BENCH_START_CONFIG,
      PROVISIONAL_CONFIG,
    ).state.battle;
    expect(floor2Battle?.skills[0]?.remainingCooldown).toBe(0);

    const noPrechargeConfig: RunConfig = {
      ...BENCH_START_CONFIG,
      benchRestPrecharge: false,
    };
    const stateNoPrecharge: RunState = {
      ...createInitialRunState(noPrechargeConfig, PROVISIONAL_CONFIG, 4242),
      floorIndex: 1,
      restedUnitIds: [benchUnitId],
      unitCooldowns: { [benchUnitId]: 3 },
    };
    const swappedNoPre = reduceRun(
      stateNoPrecharge,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId },
      noPrechargeConfig,
      PROVISIONAL_CONFIG,
    ).state;
    const battleNoPre = reduceRun(
      swappedNoPre,
      { type: 'START_FLOOR_BATTLE' },
      noPrechargeConfig,
      PROVISIONAL_CONFIG,
    ).state.battle;
    expect(battleNoPre?.skills[0]?.remainingCooldown).toBe(3);
  });
});
