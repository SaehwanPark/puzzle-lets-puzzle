import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_RUN_CONFIG } from '../src/config/provisional';
import {
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
  resolveRunActiveUnits,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';

function assertRosterInvariants(state: RunState, runConfig: RunConfig): void {
  const expectedIds = new Set(runConfig.startingRoster.map((u) => u.id));
  expect(state.activeUnitIds).toHaveLength(runConfig.maxActiveUnits);
  const activeSet = new Set(state.activeUnitIds);
  const benchSet = new Set(state.benchUnitIds);
  expect(activeSet.size).toBe(state.activeUnitIds.length);
  expect(benchSet.size).toBe(state.benchUnitIds.length);
  for (const id of activeSet) {
    expect(benchSet.has(id)).toBe(false);
  }
  const union = new Set([...activeSet, ...benchSet]);
  expect(union).toEqual(expectedIds);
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
      enemy: { ...state.battle.enemy, hp: 1 },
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
  const res = reduceRun(
    resolvingState,
    { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 100 } },
    runConfig,
    PROVISIONAL_CONFIG,
  );
  return res.state;
}

describe('Slice 3a run domain contracts', () => {
  it('(1) preserves roster/swap invariants, rejects swaps during BATTLE, and keeps leaderSlotIndex valid', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    assertRosterInvariants(state, PROVISIONAL_RUN_CONFIG);
    expect(state.benchUnitIds).toHaveLength(2);

    // Select leader slot 1, then swap bench unit into slot 1.
    state = reduceRun(
      state,
      { type: 'SELECT_RUN_LEADER', slotIndex: 1 },
      PROVISIONAL_RUN_CONFIG,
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
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    state = swapped.state;
    assertRosterInvariants(state, PROVISIONAL_RUN_CONFIG);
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

    // Active units receive slotIndex 0..3 and keyLabels Q/W/E/R.
    const activeUnits = resolveRunActiveUnits(state, PROVISIONAL_RUN_CONFIG);
    expect(activeUnits.map((u) => u.slotIndex)).toEqual([0, 1, 2, 3]);
    expect(activeUnits.map((u) => u.skill.keyLabel)).toEqual(['Q', 'W', 'E', 'R']);

    // Swapping during BATTLE must be rejected with no mutation.
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.phase).toBe('BATTLE');

    const rejectedSwap = reduceRun(
      state,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId: outgoingId },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectedSwap.state).toBe(state);
    expect(rejectedSwap.runEvents).toEqual([]);

    const rejectedLeader = reduceRun(
      state,
      { type: 'SELECT_RUN_LEADER', slotIndex: 3 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectedLeader.state).toBe(state);
    assertRosterInvariants(state, PROVISIONAL_RUN_CONFIG);
  });

  it('(2) guarantees SCOUT preview matches START_FLOOR_BATTLE enemy, gimmicks, board, hazards, and telegraphs', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 7777);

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

      expect(battle.enemy.presetId).toBe(preview.enemyPreset.id);
      expect(battle.enemy.name).toBe(preview.enemyPreset.name);
      expect(battle.enemy.attr).toBe(preview.enemyPreset.attr);
      expect(battle.enemy.maxHp).toBe(preview.enemyPreset.maxHp);
      expect(battle.enemy.gimmicks).toEqual(preview.enemyPreset.gimmicks);
      expect(battle.board).toEqual(preview.board);
      expect(battle.hazards).toEqual(preview.hazards);
      expect(battle.telegraphedHazards).toEqual(preview.telegraphedHazards);

      state = forceWinCurrentBattle(started.state, PROVISIONAL_RUN_CONFIG);
      if (floorIdx < PROVISIONAL_RUN_CONFIG.floors.length - 1) {
        expect(state.phase).toBe('FLOOR_CLEAR');
        state = reduceRun(
          state,
          { type: 'ADVANCE_FLOOR' },
          PROVISIONAL_RUN_CONFIG,
          PROVISIONAL_CONFIG,
        ).state;
      }
    }
    expect(state.phase).toBe('RUN_VICTORY');
  });

  it('(3) transitions SCOUT -> BATTLE(VICTORY) -> FLOOR_CLEAR -> ... -> RUN_VICTORY, clamps inter-floor heal, and handles DEFEAT -> RESTART', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 1234);
    expect(state.phase).toBe('SCOUT');
    expect(state.playerHp).toBe(PROVISIONAL_CONFIG.player.maxHp);

    // Clear floor 1 at near-full HP (max - 10): heal (25% = 30) must clamp to maxPlayerHp.
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.battle).not.toBeNull();
    if (!state.battle) return;
    state = {
      ...state,
      battle: {
        ...state.battle,
        player: { ...state.battle.player, hp: state.maxPlayerHp - 10 },
      },
    };
    const clear1 = forceWinCurrentBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(clear1.phase).toBe('FLOOR_CLEAR');
    expect(clear1.lastFloorHealAmount).toBe(10);
    expect(clear1.playerHp).toBe(clear1.maxPlayerHp);

    // Advance to floor 2 and clear at low HP (20): heal should add exactly round(120 * 0.25) = 30.
    state = reduceRun(
      clear1,
      { type: 'ADVANCE_FLOOR' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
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
      battle: {
        ...state.battle,
        player: { ...state.battle.player, hp: 20 },
      },
    };
    const clear2 = forceWinCurrentBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(clear2.phase).toBe('FLOOR_CLEAR');
    expect(clear2.lastFloorHealAmount).toBe(30);
    expect(clear2.playerHp).toBe(50);

    // Confirm HP carries into floor 3 battle.
    state = reduceRun(
      clear2,
      { type: 'ADVANCE_FLOOR' },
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
          didAttack: true,
          wasDelayed: false,
          rawDamage: 20,
          damageDealt: 20,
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

    // RESTART_RUN resets to floor 1 SCOUT with full HP.
    const restarted = reduceRun(
      defeated.state,
      { type: 'RESTART_RUN', seed: 9999 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(restarted.state.phase).toBe('SCOUT');
    expect(restarted.state.floorIndex).toBe(0);
    expect(restarted.state.playerHp).toBe(PROVISIONAL_CONFIG.player.maxHp);
    expect(restarted.state.runSeed).toBe(9999);
  });

  it('(4) precharges rested bench units to cooldown 0 when benchRestPrecharge is enabled', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    const benchUnitId = state.benchUnitIds[0];
    const activeUnitId = state.activeUnitIds[0];
    expect(benchUnitId).toBeDefined();
    expect(activeUnitId).toBeDefined();
    if (!benchUnitId || !activeUnitId) return;

    // Give bench unit a simulated prior cooldown to prove rest precharge resets it to 0.
    state = {
      ...state,
      unitCooldowns: { [benchUnitId]: 3 },
    };

    // Start floor 1, cast active slot 0 skill so it ends floor 1 on cooldown.
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    state = reduceRun(
      state,
      { type: 'BATTLE_INTENT', intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const activeCdAfterCast = state.battle?.skills[0]?.remainingCooldown ?? 0;
    expect(activeCdAfterCast).toBeGreaterThan(0);

    // Clear floor 1 -> advance to floor 2 SCOUT.
    state = forceWinCurrentBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(state.restedUnitIds).toContain(benchUnitId);
    expect(state.unitCooldowns[benchUnitId]).toBe(0);
    expect(state.unitCooldowns[activeUnitId]).toBe(activeCdAfterCast);

    state = reduceRun(
      state,
      { type: 'ADVANCE_FLOOR' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;

    // Swap the rested bench unit into slot 0 and launch floor 2.
    state = reduceRun(
      state,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const floor2Battle = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state.battle;
    expect(floor2Battle?.skills[0]?.remainingCooldown).toBe(0);

    // Verify benchRestPrecharge: false preserves prior cooldown instead of resetting.
    const noPrechargeConfig: RunConfig = {
      ...PROVISIONAL_RUN_CONFIG,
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
