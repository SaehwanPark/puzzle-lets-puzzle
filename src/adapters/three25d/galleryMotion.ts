import type { EncounterState, EnemyState, TurnPhase } from '../../domain/types';

export const CLIPS = [
  'Idle',
  'Telegraph',
  'Aligned',
  'Strike',
  'Heavy',
  'Opening',
  'Hit',
  'Defeat',
] as const;
export type EnemyAnimState = (typeof CLIPS)[number];
export type BossPose = 'Idle' | 'Telegraph' | 'Aligned' | 'Opening';

export function isEnemyClip(name: string): name is EnemyAnimState {
  return CLIPS.some((clip) => clip === name);
}

/** The clock already points at the next stage while an attack is pending.
 * Keep the current stance until that actor's ENEMY_ATTACKED actually lands. */
export function bossPose(enemy: EnemyState, phase: TurnPhase): BossPose {
  if (phase.kind === 'ENEMY_ACTING') {
    const hit = phase.attacks.find((a) => a.enemyId === enemy.id);
    if (hit) return hit.action === 'heavy' ? 'Aligned' : 'Idle';
  }
  switch (enemy.attackCycle?.stage) {
    case 'opening':
      return 'Opening';
    case 'charge':
      return enemy.turnCounter === 1 ? 'Aligned' : 'Telegraph';
    default:
      return 'Idle';
  }
}

/** Read the committed link, never the selected target or a future resolution plan. */
export function liveGuard({ enemies }: EncounterState, source = enemies.find((e) => e.allyGuard)) {
  const guard = source?.allyGuard;
  if (!source || !guard || guard.remainingTurns <= 0 || source.hp <= 0) return null;
  const target = enemies.find((ally) => ally.id === guard.targetId && ally.hp > 0);
  return target ? { from: source.id, to: target.id } : null;
}
