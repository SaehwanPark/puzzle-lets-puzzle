import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_RUN_CONFIG } from '../src/config/provisional';
import { rollDraftCandidates } from '../src/domain/run/run-draft';
import { createInitialRunState, reduceRun } from '../src/domain/run/run-reducer';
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

describe('Slice 3b-1 run-draft contracts', () => {
  it('rolls identical, duplicate-free, unowned, role-balanced 3-unit drafts for the same seed and roster', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 4242);
    const ownedIds = new Set(base.roster.map((u) => u.id));
    const poolById = new Map(PROVISIONAL_RUN_CONFIG.unitPool.map((u) => [u.id, u]));

    expect(poolById.size).toBe(16);
    expect(poolById.has('proto-time-stopper')).toBe(true);
    expect(poolById.has('proto-ward-keeper')).toBe(true);
    expect(poolById.has('proto-gale-cutter')).toBe(true);
    expect(poolById.has('proto-gravity-surveyor')).toBe(true);

    const first = rollDraftCandidates(base, PROVISIONAL_RUN_CONFIG);
    const second = rollDraftCandidates(base, PROVISIONAL_RUN_CONFIG);
    expect(first).toEqual(second);
    expect(first.unitIds).toHaveLength(3);
    expect(new Set(first.unitIds).size).toBe(3);
    for (const id of first.unitIds) {
      expect(ownedIds.has(id)).toBe(false);
    }

    // Verify role-tag diversity across many seeds when both role pools have spare units.
    for (let seed = 100; seed < 140; seed += 1) {
      const rolled = rollDraftCandidates({ ...base, runSeed: seed }, PROVISIONAL_RUN_CONFIG);
      const tags = new Set(rolled.unitIds.map((id) => poolById.get(id)?.roleTag));
      expect(tags.has('offense_engine')).toBe(true);
      expect(tags.has('counter_survival')).toBe(true);
      expect(tags.has('control_utility')).toBe(true);
    }
  });

  it('rejects unoffered unit IDs and skip when allowDraftSkip is false, then recruits to bench and advances to SCOUT', () => {
    let state = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 2025);
    state = reduceRun(
      state,
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    state = forceWinBattle(state, PROVISIONAL_RUN_CONFIG);

    expect(state.phase).toBe('DRAFT_REWARD');
    expect(state.pendingDraftUnitIds).toHaveLength(3);

    // Reject an ID not in pendingDraftUnitIds.
    const unofferedId = PROVISIONAL_RUN_CONFIG.unitPool.find(
      (u) => !state.pendingDraftUnitIds.includes(u.id),
    )?.id;
    expect(unofferedId).toBeDefined();
    if (!unofferedId) return;

    const rejectedPick = reduceRun(
      state,
      { type: 'PICK_DRAFT_UNIT', unitId: unofferedId },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectedPick.state).toBe(state);
    expect(rejectedPick.runEvents).toEqual([]);

    // Reject SKIP_DRAFT when allowDraftSkip is false.
    const rejectedSkip = reduceRun(
      state,
      { type: 'SKIP_DRAFT' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(rejectedSkip.state).toBe(state);
    expect(rejectedSkip.runEvents).toEqual([]);

    // Valid pick recruits exactly 1 unit into roster and bench and opens floor 2 SCOUT.
    const chosenId = state.pendingDraftUnitIds[0];
    expect(chosenId).toBeDefined();
    if (!chosenId) return;

    const prevRosterLen = state.roster.length;
    const prevBenchLen = state.benchUnitIds.length;
    const picked = reduceRun(
      state,
      { type: 'PICK_DRAFT_UNIT', unitId: chosenId },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(picked.state.phase).toBe('SCOUT');
    expect(picked.state.floorIndex).toBe(1);
    expect(picked.state.roster).toHaveLength(prevRosterLen + 1);
    expect(picked.state.benchUnitIds).toHaveLength(prevBenchLen + 1);
    expect(picked.state.benchUnitIds).toContain(chosenId);
    expect(picked.state.pendingDraftUnitIds).toEqual([]);
    expect(picked.runEvents).toEqual([
      { type: 'DRAFT_UNIT_PICKED', floorNumber: 1, unitId: chosenId },
    ]);
  });
});
