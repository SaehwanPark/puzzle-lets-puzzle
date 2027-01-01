import { focusEnemy } from '../domain/encounter';
import { computeResolutionPlan } from '../domain/resolution';
import type { ControlIntent, GameConfig, GameState } from '../domain/types';
import { buildGoalsForProfile, pickSkilledRotateAnchor, pickSkilledSkillSlot } from './profiles';
import { executeGoalPlan } from './route-builder';
import type { ExecutionProfile } from './types';

export { pickSkilledRotateAnchor, pickSkilledSkillSlot };

/**
 * Lightweight deterministic turn policy operating strictly on the live seeded board.
 * Emits genuine ControlIntent[] to execute through src/domain reduce() without mutating boards.
 */
export function planTurnMoves(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
): readonly ControlIntent[] {
  const hasActiveVoid = focusEnemy(state).gimmicks.some(
    (g) => g.kind === 'DAMAGE_VOID' && (g.remainingTurns === null || g.remainingTurns > 0),
  );

  if (profile === 'FLOOR') {
    // Request up to 6 candidate match-3 goals and stop once 4 succeed (reliable 3-5 combo floor).
    const goals = buildGoalsForProfile(state, config, 'FLOOR', 6, false);
    return executeGoalPlan(state, config, goals, {
      useHover: false,
      maxSteps: 300,
      targetGoals: 4,
      allowImperfectHazardBump: true,
    }).intents;
  }

  if (profile === 'BASELINE') {
    if (hasActiveVoid) {
      const voidGoals = buildGoalsForProfile(state, config, 'BASELINE', 7, true);
      const candidates: { readonly intents: readonly ControlIntent[]; readonly dmg: number }[] = [];
      const voidRun = executeGoalPlan(state, config, voidGoals, {
        useHover: true,
        maxSteps: 400,
        targetGoals: 6,
        allowImperfectHazardBump: false,
      });
      const voidPlan = computeResolutionPlan({ ...state, board: voidRun.board }, config, true, 0);
      candidates.push({ intents: voidRun.intents, dmg: voidPlan.totalNetDamage });

      for (const limit of [1, 2, 3, 4, 5, 6]) {
        const g = buildGoalsForProfile(state, config, 'BASELINE', limit + 1, false);
        const run = executeGoalPlan(state, config, g, {
          useHover: true,
          maxSteps: 400,
          targetGoals: limit,
          allowImperfectHazardBump: false,
        });
        const plan = computeResolutionPlan({ ...state, board: run.board }, config, true, 0);
        candidates.push({ intents: run.intents, dmg: plan.totalNetDamage });
      }
      candidates.sort((a, b) => b.dmg - a.dmg);
      return candidates[0]?.intents ?? voidRun.intents;
    }

    const goals = buildGoalsForProfile(state, config, 'BASELINE', 8, false);
    return executeGoalPlan(state, config, goals, {
      useHover: true,
      maxSteps: 400,
      targetGoals: 6,
      allowImperfectHazardBump: false,
    }).intents;
  }

  // SKILLED: compare shape/counter plan against a plain match-3 fallback so a failed
  // or board-splitting shape goal never leaves SKILLED worse than BASELINE.
  const plainGoals = buildGoalsForProfile(state, config, 'BASELINE', 10, false);
  const plainRun = executeGoalPlan(state, config, plainGoals, {
    useHover: true,
    maxSteps: 520,
    targetGoals: 8,
    allowImperfectHazardBump: false,
  });

  const shapeGoals = buildGoalsForProfile(state, config, 'SKILLED', 10, hasActiveVoid);
  const shapeRun = executeGoalPlan(state, config, shapeGoals, {
    useHover: true,
    maxSteps: 520,
    targetGoals: 8,
    allowImperfectHazardBump: false,
  });

  const plainPlan = computeResolutionPlan({ ...state, board: plainRun.board }, config, true, 0);
  const shapePlan = computeResolutionPlan({ ...state, board: shapeRun.board }, config, true, 0);

  if (shapePlan.totalNetDamage > plainPlan.totalNetDamage) {
    return shapeRun.intents;
  }
  if (shapePlan.totalNetDamage < plainPlan.totalNetDamage) {
    return plainRun.intents;
  }
  return shapePlan.totalCombos >= plainPlan.totalCombos ? shapeRun.intents : plainRun.intents;
}
