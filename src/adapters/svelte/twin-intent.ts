import { advanceEnemyClocks, nextAttack, settleHits, settleIncoming } from '../../domain/encounter';
import { decrementDefensiveBuffs, defenseAgainstAttack } from '../../domain/resolution';
import type {
  EncounterState,
  EnemyAttack,
  GameConfig,
  GameState,
  TurnPhase,
} from '../../domain/types';

/** Only either endpoint falling breaks a live link mid-turn. In a trio
 * cancelling the third actor's warning does not disable its neighbours. */
export function guardRows(encounter: EncounterState, phase?: TurnPhase) {
  const hits = phase?.kind === 'RESOLVING' ? phase.plan.enemyResults : [];
  return encounter.enemies.flatMap((owner) => {
    const guard = owner.allyGuard;
    if (!guard) return [];
    const target = encounter.enemies.find((e) => e.id === guard.targetId);
    if (!target) return [];
    const releasing = hits.some(
      (r) => r.hpAfter === 0 && (r.enemyId === owner.id || r.enemyId === target.id),
    );
    return [{ owner, target, guard, releasing }];
  });
}

function incoming(turn: number, attacks: readonly EnemyAttack[], hp: number) {
  const result = settleIncoming(attacks, hp);
  const delivered = result.hits.map((hit) => hit.attack);
  return {
    ...result,
    stoppedEarly: delivered.length < attacks.length,
    turn,
    raw: delivered.reduce((sum, hit) => sum + hit.rawDamage, 0),
    mitigated: delivered.reduce((sum, hit) => sum + (hit.beforeSurvivalCap ?? hit.damage), 0),
  };
}

/** Only known matches and shields. No future player actions or board rolls. */
export function twinForecast(
  encounter: EncounterState,
  config: GameConfig,
  source: GameState | { readonly scoutHp: number },
) {
  const battle = 'scoutHp' in source ? undefined : source;
  const phase = battle?.phase;
  const turn = battle?.turnNumber ?? 1;
  if (phase?.kind === 'ENEMY_ACTING') {
    return phase.attacks.length && battle ? [incoming(turn, phase.attacks, battle.player.hp)] : [];
  }
  const plan = phase?.kind === 'RESOLVING' ? phase.plan : undefined;
  let current = plan ? settleHits(encounter, plan).encounter : encounter;
  const living = current.enemies.filter((e) => e.hp > 0);
  if (!living.length) return [];
  const player =
    'scoutHp' in source ? { hp: source.scoutHp, maxHp: source.scoutHp } : source.player;
  let defense = defenseAgainstAttack(
    { player, activeBuffs: battle?.activeBuffs ?? [] },
    config,
    plan,
  );
  // Forecast through each initial charge. With split clocks, show the next two damage turns.
  const horizon = Math.max(
    ...living.map(
      (enemy) =>
        nextAttack(enemy).turns +
        (enemy.attackCycle?.stage === 'normal' ? enemy.attackCycle.chargeTurns : 0),
    ),
  );
  const result: ReturnType<typeof incoming>[] = [];
  for (let i = 0; i < horizon && result.length < 2 && defense.hp > 0; i++) {
    const clocks = advanceEnemyClocks(current, defense.reduction, defense.hp);
    current = clocks.encounter;
    const row = incoming(turn + i, clocks.attacks, defense.hp);
    if (row.hits.length) result.push(row);
    const activeBuffs = decrementDefensiveBuffs(
      defense.buffs,
      row.hits.length > 0,
      config.shieldExpiryPolicy,
    );
    defense = defenseAgainstAttack({ player: { ...player, hp: row.hpAfter }, activeBuffs }, config);
  }
  return result;
}
