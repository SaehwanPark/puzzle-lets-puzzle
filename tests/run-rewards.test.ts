import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_RUN_CONFIG } from '../src/config/provisional';
import {
  buildFloorBattleConfig,
  createInitialRunState,
  reduceRun,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';

function forceWinBattle(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase !== 'BATTLE' || state.battle === null) {
    throw new Error(`Expected BATTLE phase, got ${state.phase}`);
  }
  const resolving: RunState = {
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
    resolving,
    { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 100 } },
    runConfig,
    PROVISIONAL_CONFIG,
  ).state;
}

describe('Slice 3b-1 run-rewards contracts', () => {
  it('applies HEAL_RATIO capped at maxPlayerHp and reflects in next floor battle HP', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    // Floor 1 -> draft
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    state = forceWinBattle(state, PROVISIONAL_RUN_CONFIG);
    const pick1 = state.pendingDraftUnitIds[0];
    if (!pick1) throw new Error('Missing draft candidate');
    state = reduceRun(
      state,
      { type: 'PICK_DRAFT_UNIT', unitId: pick1 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;

    // Floor 2 -> start at low HP (20), auto-heal 25% (+30 = 50), then HEAL_RATIO 40% (+48 = 98).
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    if (!state.battle) throw new Error('Missing battle');
    state = {
      ...state,
      battle: { ...state.battle, player: { ...state.battle.player, hp: 20 } },
    };
    state = forceWinBattle(state, PROVISIONAL_RUN_CONFIG);
    expect(state.phase).toBe('BONUS_REWARD');
    expect(state.playerHp).toBe(50);

    const healRes = reduceRun(
      state,
      { type: 'PICK_RUN_BONUS', bonusId: 'bonus-heal-40' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(healRes.state.phase).toBe('SCOUT');
    expect(healRes.state.floorIndex).toBe(2);
    expect(healRes.state.playerHp).toBe(98);

    // Next battle starts with the exact healed HP.
    const floor3Battle = reduceRun(
      healRes.state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state.battle;
    expect(floor3Battle?.player.hp).toBe(98);

    // Verify capping at maxPlayerHp when already near full.
    const nearFull: RunState = {
      ...state,
      playerHp: state.maxPlayerHp - 15,
    };
    const capped = reduceRun(
      nearFull,
      { type: 'PICK_RUN_BONUS', bonusId: 'bonus-heal-40' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(capped.state.playerHp).toBe(state.maxPlayerHp);
    expect(capped.runEvents[0]).toMatchObject({
      type: 'RUN_BONUS_PICKED',
      healAmount: 15,
    });
  });

  it('stacks RUN_ATK_BOOST into next floor battle unit baseAtk and resets runModifiers on RESTART_RUN', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 7777);
    const baseAtkSlot0 = state.roster[0]?.baseAtk ?? 0;
    expect(baseAtkSlot0).toBeGreaterThan(0);

    // Simulate entering floor 2 BONUS_REWARD directly and picking ATK +15%.
    const bonusState: RunState = {
      ...state,
      phase: 'BONUS_REWARD',
      floorIndex: 1,
      pendingBonusOptions: PROVISIONAL_RUN_CONFIG.bonusPool,
    };
    state = reduceRun(
      bonusState,
      { type: 'PICK_RUN_BONUS', bonusId: 'bonus-atk-15' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.runModifiers.atkBonusRate).toBe(0.15);

    const cfgAfterOne = buildFloorBattleConfig(state, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    expect(cfgAfterOne.party[0]?.baseAtk).toBe(Math.round(baseAtkSlot0 * 1.15));

    // Picking a second time stacks cleanly to +30% without floating-point drift.
    const bonusState2: RunState = {
      ...state,
      phase: 'BONUS_REWARD',
      floorIndex: 3,
      pendingBonusOptions: PROVISIONAL_RUN_CONFIG.bonusPool,
    };
    state = reduceRun(
      bonusState2,
      { type: 'PICK_RUN_BONUS', bonusId: 'bonus-atk-15' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(state.runModifiers.atkBonusRate).toBe(0.3);

    const cfgAfterTwo = buildFloorBattleConfig(state, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    expect(cfgAfterTwo.party[0]?.baseAtk).toBe(Math.round(baseAtkSlot0 * 1.3));

    // RESTART_RUN resets runModifiers back to zero.
    const restarted = reduceRun(
      state,
      { type: 'RESTART_RUN', seed: 1111 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(restarted.runModifiers).toEqual({ atkBonusRate: 0, bonusMaxHp: 0 });
    const resetCfg = buildFloorBattleConfig(restarted, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    expect(resetCfg.party[0]?.baseAtk).toBe(baseAtkSlot0);
  });
});
