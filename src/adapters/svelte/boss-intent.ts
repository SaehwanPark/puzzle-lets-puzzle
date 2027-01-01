import { focusEnemy, incomingAttack, nextAttack } from '../../domain/encounter';
import { defenseAgainstAttack } from '../../domain/resolution';
import type { EnemyAttack, GameConfig, GameState } from '../../domain/types';

function impact(attack: EnemyAttack, hp: number) {
  const hpAfter = Math.max(0, hp - attack.damage);
  return {
    attack,
    hp,
    hpAfter,
    risk:
      hpAfter === 0
        ? '치명'
        : attack.beforeSurvivalCap !== undefined
          ? '생존 보호'
          : attack.action === 'heavy'
            ? '강타 생존'
            : '생존',
  };
}

/** One actor. Never read future matches, roll the board, or advance the clock here. */
export function bossIntent(state: GameState, config: GameConfig) {
  const { phase } = state;
  const enemy = focusEnemy(state);
  const cycle = enemy.attackCycle;
  if (!cycle || enemy.hp <= 0 || state.player.hp <= 0) return null;
  // The encounter already points to the next stage while this turn plays out.
  if (phase.kind === 'ENEMY_ACTING') {
    const pending = phase.attacks.find((hit) => hit.enemyId === enemy.id);
    return pending
      ? { kind: 'impact' as const, ...impact(pending, state.player.hp) }
      : { kind: 'rest' as const, delayed: phase.delayedEnemyIds.includes(enemy.id) };
  }
  const plan = phase.kind === 'RESOLVING' ? phase.plan : undefined;
  if (plan?.enemyResults.some((result) => result.enemyId === enemy.id && result.hpAfter === 0))
    return null;
  const { turns } = nextAttack(enemy);
  const { hp, reduction } = defenseAgainstAttack(state, config, plan, turns);
  return {
    kind: 'forecast' as const,
    stage: cycle.stage,
    turns,
    dueTurn: state.turnNumber + turns - 1,
    ...impact(incomingAttack(enemy, reduction, hp), hp),
  };
}
