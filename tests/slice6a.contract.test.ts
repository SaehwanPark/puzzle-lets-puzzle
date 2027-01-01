import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import {
  buildNextFloorPreviewData,
  buildUpcomingBossSummary,
  SPEECH_LINES,
} from '../src/adapters/svelte/formatters';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  provisionalFloors,
  withSkyfallEnabled,
} from '../src/config/provisional';
import { applyEnemyPhaseTransition } from '../src/domain/enemy-phase';
import { computeResolutionPlan } from '../src/domain/resolution';
import { getEligibleEvolutionUnitIds } from '../src/domain/run/run-evolution';
import {
  buildFloorBattleConfig,
  createFloorScoutPreview,
  createInitialRunState,
  getUpcomingBossPreview,
  reduceRun,
} from '../src/domain/run/run-reducer';
import type { RunConfig, RunState } from '../src/domain/run/run-types';

function forceEnemyHpWin(state: RunState, runConfig: RunConfig): RunState {
  if (state.phase !== 'BATTLE' || state.battle === null) {
    throw new Error(`Expected BATTLE phase, got ${state.phase}`);
  }
  const plan = {
    ...computeResolutionPlan(state.battle, PROVISIONAL_CONFIG, false, 0),
    enemyHpAfter: 0,
    enemyResults: [{ enemyId: focusEnemy(state.battle).id, hpAfter: 0 }],
  };
  const resolving: RunState = {
    ...state,
    battle: {
      ...state.battle,
      encounter: updateTarget(state.battle, { hp: 1 }),
      phase: {
        kind: 'RESOLVING',
        plan,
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

describe('Slice 6a contracts: 15-floor run, 10F->11F evolution, 15F preview & phase transition', () => {
  it('(1) 10F evolution transitions to 11F SCOUT and preserves 5F evolved unit exclusion', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 6101);
    const evolvedAt5F = base.roster[0]?.id;
    expect(evolvedAt5F).toBeDefined();
    if (!evolvedAt5F) return;

    const at10Battle = reduceRun(
      { ...base, floorIndex: 9, evolvedUnits: { [evolvedAt5F]: 'A' } },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared10 = forceEnemyHpWin(at10Battle, PROVISIONAL_RUN_CONFIG);
    expect(cleared10.phase).toBe('EVOLVE_REWARD');
    expect(cleared10.floorIndex).toBe(9);

    const eligibleAt10 = getEligibleEvolutionUnitIds(
      cleared10,
      PROVISIONAL_RUN_CONFIG.evolutionCatalog,
    );
    expect(eligibleAt10).not.toContain(evolvedAt5F);

    const target10 = eligibleAt10[0];
    expect(target10).toBeDefined();
    if (!target10) return;

    const after10Evo = reduceRun(
      cleared10,
      { type: 'PICK_EVOLUTION', unitId: target10, branch: 'B' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(after10Evo.state.phase).toBe('SCOUT');
    expect(after10Evo.state.floorIndex).toBe(10); // 11F
    expect(after10Evo.state.evolvedUnits[evolvedAt5F]).toBe('A');
    expect(after10Evo.state.evolvedUnits[target10]).toBe('B');
    expect(after10Evo.runEvents.some((e) => e.type === 'RUN_WON')).toBe(false);
  });

  it('(2) 10F fallback when no unevolved unit remains advances via BONUS_REWARD to 11F, never RUN_VICTORY', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 6102);
    const allEvolved = Object.fromEntries(base.roster.map((u) => [u.id, 'A' as const]));
    const at10Battle = reduceRun(
      { ...base, floorIndex: 9, evolvedUnits: allEvolved },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared10 = forceEnemyHpWin(at10Battle, PROVISIONAL_RUN_CONFIG);
    expect(cleared10.phase).toBe('BONUS_REWARD');
    expect(cleared10.floorIndex).toBe(9);

    const bonusId = cleared10.pendingBonusOptions[0]?.id;
    expect(bonusId).toBeDefined();
    if (!bonusId) return;

    const afterFallback = reduceRun(
      cleared10,
      { type: 'PICK_RUN_BONUS', bonusId },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(afterFallback.state.phase).toBe('SCOUT');
    expect(afterFallback.state.floorIndex).toBe(10);
  });

  it('(3) 11-15F schedule has draft on 11/13F, bonus on 12/14F, and direct RUN_VICTORY after 15F boss', () => {
    const z3 = provisionalFloors.slice(10);
    expect(z3.map((f) => [f.floorNumber, f.reward.kind, f.badge ?? null])).toEqual([
      [11, 'draft_3', null],
      [12, 'bonus_choice', null],
      [13, 'draft_3', 'mid_boss'],
      [14, 'bonus_choice', null],
      [15, 'none', 'boss'],
    ]);

    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 6103);
    const f15Battle = reduceRun(
      { ...base, floorIndex: 14 },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    const cleared15 = forceEnemyHpWin(f15Battle, PROVISIONAL_RUN_CONFIG);
    expect(cleared15.phase).toBe('RUN_VICTORY');
    expect(cleared15.evolvedUnits).toEqual({});
  });

  it('(4) 13F and 14F expose 15F boss preview including phase shift summary without duplicate banner intent', () => {
    const p13 = getUpcomingBossPreview(12, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    const p14 = getUpcomingBossPreview(13, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    expect(p13?.floor.floorNumber).toBe(15);
    expect(p13?.floorsRemaining).toBe(2);
    expect(p13?.phaseShiftThresholdRatio).toBe(0.5);
    expect(p13?.phaseShiftAttr).toBe('dark');
    expect(p14?.floor.floorNumber).toBe(15);
    expect(p14?.floorsRemaining).toBe(1);

    if (p13) {
      const summary = buildUpcomingBossSummary(p13);
      expect(summary.headline).toContain('15F 보스 예고');
      expect(summary.chips.some((c) => c.label.includes('50% 암 전환'))).toBe(true);
    }

    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 6104);
    const next15Preview = createFloorScoutPreview(
      { ...base, floorIndex: 14 },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    const nextData = buildNextFloorPreviewData(next15Preview);
    expect(nextData.tags.some((t) => t.label.includes('50% 암 전환'))).toBe(true);
  });

  it('(5) 15F boss transitions deterministically once at <=50% HP, preserves turn counts, and deals no lethal damage', () => {
    const base = createInitialRunState(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, 6105);
    const started = reduceRun(
      { ...base, floorIndex: 14 },
      { type: 'START_FLOOR_BATTLE' },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    ).state;
    expect(started.battle).not.toBeNull();
    if (!started.battle) return;

    const battleConfig = buildFloorBattleConfig(
      started,
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    const boss = focusEnemy(started.battle);
    expect(boss.attr).toBe('light');
    expect(boss.phaseTransition?.hpRatioThreshold).toBe(0.5);
    expect(boss.phaseTransitionTriggered).toBe(false);

    // Above threshold (>50%): does not transition
    const above = applyEnemyPhaseTransition(
      {
        ...started.battle,
        encounter: updateTarget(started.battle, { hp: Math.floor(boss.maxHp * 0.5) + 1 }),
      },
      battleConfig,
    );
    expect(above.transitioned).toBe(false);
    expect(focusEnemy(above.state).attr).toBe('light');

    // Exact 50% threshold via real RESOLVING -> ENEMY_ACTING path
    const halfHp = Math.floor(boss.maxHp * 0.5);
    const plan = {
      ...computeResolutionPlan(started.battle, battleConfig, false, 0),
      enemyHpAfter: halfHp,
      enemyResults: [{ enemyId: boss.id, hpAfter: halfHp }],
    };
    const resolving: RunState = {
      ...started,
      battle: {
        ...started.battle,
        player: { hp: 1, maxHp: started.battle.player.maxHp },
        phase: {
          kind: 'RESOLVING',
          plan,
          revealedCount: 0,
          stepTimerMs: 0,
          cleanFinish: false,
          remainingMsAtEnd: 0,
        },
      },
    };
    const afterResolve = reduceRun(
      resolving,
      { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 100 } },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(afterResolve.battleEvents.some((e) => e.type === 'ENEMY_PHASE_CHANGED')).toBe(true);
    expect(afterResolve.state.battle?.encounter.enemies[0]?.attr).toBe('dark');
    expect(afterResolve.state.battle?.encounter.enemies[0]?.name).toBe('천칭 최종체 (암)');
    expect(afterResolve.state.battle?.encounter.enemies[0]?.phaseTransitionTriggered).toBe(true);
    expect(afterResolve.state.battle?.player.hp).toBe(1); // No sudden transition damage

    // Finish ENEMY_ACTING (attack counter started at 2 -> 1, so no attack on turn 1): Phase 2 gimmick durations remain intact
    const nextTurn = reduceRun(
      afterResolve.state,
      { type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 1000 } },
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
    );
    expect(nextTurn.state.battle?.phase.kind).toBe('IDLE');
    expect(nextTurn.state.battle?.encounter.enemies[0]?.gimmicks).toEqual([
      { kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 2 },
      { kind: 'COMBO_ABSORB', threshold: 5, remainingTurns: 2 },
    ]);

    // Triggering again is a no-op
    if (nextTurn.state.battle) {
      const secondTry = applyEnemyPhaseTransition(nextTurn.state.battle, battleConfig);
      expect(secondTry.transitioned).toBe(false);
    }
  });

  it('(6) keeps 6x5 board, skyfall ON by default with opt-out, existing hazard kinds only, and indirect phase speech without exclamation marks', () => {
    expect(PROVISIONAL_CONFIG.board).toEqual({ rows: 5, cols: 6 });
    expect(PROVISIONAL_CONFIG.skyfall).toBe(true);
    expect(withSkyfallEnabled(PROVISIONAL_CONFIG, false).skyfall).toBe(false);

    const allowedHazards = new Set(['lock', 'dark', 'cloud', 'poison', 'tape', 'roulette', 'wire']);
    for (const floor of provisionalFloors.slice(10)) {
      for (const h of [
        ...(floor.initialHazardsOverride ?? []),
        ...(floor.hazardScriptOverride ?? []),
        ...(floor.phaseTransitionOverride?.hazardSpecs ?? []),
        ...(floor.phaseTransitionOverride?.hazardScriptReplace ?? []),
      ]) {
        expect(allowedHazards.has(h.kind)).toBe(true);
      }
    }

    const line = SPEECH_LINES['phaseShift']?.() ?? '';
    expect(line.length).toBeGreaterThan(0);
    expect(line).not.toContain('!');
    expect(line).not.toMatch(/어둠|반전|임계선|연쇄|흡수|전선|세로/);
  });
});
