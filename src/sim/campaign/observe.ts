import { advanceEnemyClocks, encounterHp, settleIncoming } from '../../domain/encounter';
import { countLockedOrbs, getRouletteAt } from '../../domain/hazards';
import { findMatches } from '../../domain/matching';
import {
  activeBrushPaint,
  computeResolutionPlan,
  defenseAgainstAttack,
  hasBypassAbsorb,
} from '../../domain/resolution';
import type { DomainEvent, GameConfig, GameState, GridCoord } from '../../domain/types';
import { countFreeColors } from '../board-scan';

export function observeTurn(
  start: GameState,
  release: GameState,
  end: GameState,
  events: readonly DomainEvent[],
  config: GameConfig,
  withoutTemper: GameConfig,
) {
  if (release.phase.kind !== 'RESOLVING') throw new Error('Unresolved input');
  const { plan, cleanFinish, remainingMsAtEnd } = release.phase;
  const waves = plan.skyfallWaveReveals ?? [];
  const direct = plan.clusters.slice(0, waves[0] ? waves[0].lastClusterIndex + 1 : plan.baseCombos);
  // Post-turn diagnostics include covered drops. Never pass these counts to the planner.
  const colors = countFreeColors(start.board, start.hazards);
  const main = config.party[start.leaderSlotIndex]?.mainAttr;
  if (!main) throw new Error('Missing leader color');
  const index = (at: GridCoord) => at.row * start.board.dims.cols + at.col;
  const current = defenseAgainstAttack(start, config);
  const due = advanceEnemyClocks(start.encounter, current.reduction, current.hp).attacks;
  const forecast = settleIncoming(due, current.hp);
  // PLAYER_HEALED.amount is theoretical. Its hp is the actual post-cap value.
  const healed = events.find((e) => e.type === 'PLAYER_HEALED')?.hp ?? release.player.hp;
  const hits = events.filter((e) => e.type === 'ENEMY_ATTACKED');

  // After settlement only. Same release, RNG, buffs, enemies and HP. Remove just
  // the accumulated attack reward via the run bridge, never feed this back.
  const reference =
    withoutTemper === config
      ? plan
      : computeResolutionPlan(release, withoutTemper, cleanFinish, remainingMsAtEnd);
  if (
    reference.skyfallRngState !== plan.skyfallRngState ||
    reference.baseCombos !== plan.baseCombos
  ) {
    throw new Error('Reward comparison changed the matched board');
  }

  const casts = events.filter((e) => e.type === 'SKILL_ACTIVATED').map((e) => e.keyLabel);
  return {
    turn: start.turnNumber,
    remainingMsAtEnd,
    cleanBonus: plan.bonusRatio,
    roulette: release.board.cells.flatMap((cells, row) =>
      cells.flatMap((orb, col) =>
        getRouletteAt(release.hazards, { row, col })
          ? [{ cell: index({ row, col }), color: orb.color }]
          : [],
      ),
    ),
    target: release.encounter.targetId,
    path: events.flatMap((e) =>
      e.type === 'ORB_GRABBED' ? [index(e.at)] : e.type === 'ORB_SWAPPED' ? [index(e.to)] : [],
    ),
    skill: casts.length ? casts.join('+') : null,
    cd: start.skills.map((s) => s.remainingCooldown),
    brushMs: activeBrushPaint(start.activeBuffs)?.remainingMs ?? 0,
    mainCount: colors[main],
    fire: colors.fire,
    hearts: colors.heal,
    painted: events.filter((e) => e.type === 'ORB_PAINTED').map((e) => e.color),
    locks: countLockedOrbs(start.board),
    blocked: events.filter((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'locked').length,
    clouds: Object.keys(start.hazards.cloudByCell).length,
    poisonLoss: events.reduce((n, e) => n + (e.type === 'POISON_STEPPED' ? e.damage : 0), 0),
    poisonCleansed: events.filter((e) => e.type === 'HAZARD_CLEANSED' && e.kind === 'poison')
      .length,
    zaps: events.filter((e) => e.type === 'WIRE_ZAPPED').length,
    direct: direct.map((c) => c.color),
    directHealCross: direct.some((c) => c.color === 'heal' && c.shapes.includes('cross')),
    attackMatches: direct.filter((c) =>
      config.party.some((u) => u.mainAttr === c.color || u.subAttr === c.color),
    ).length,
    shapes: direct.flatMap((c) => c.shapes),
    skyfall: plan.baseCombos - direct.length,
    bonus: plan.leaderEval.bonusCombos,
    tier: plan.leaderEval.triggeredTier,
    multiplier: plan.leaderEval.atkMultiplier,
    spread: [...new Set(plan.packets.filter((p) => p.targetCount > 1).map((p) => p.targetMode))],
    bypass: hasBypassAbsorb(release.activeBuffs),
    absorbed: plan.absorbedAny,
    voided: plan.voidedAny,
    pierced: plan.packets.some((p) => p.voidBroken),
    resolve: plan.resolveTriggered,
    enemyHeal: plan.packets.reduce((sum, p) => sum + Math.max(0, p.hpDelta), 0),
    overkill: plan.packets.reduce((sum, p) => sum + p.overkill, 0),
    enemyHp: encounterHp(start),
    defeated: start.encounter.enemies
      .filter(
        (e) => e.hp > 0 && end.encounter.enemies.some((other) => other.id === e.id && !other.hp),
      )
      .map((e) => e.id),
    damage: encounterHp(start) - encounterHp(end),
    withoutTemper: encounterHp(start) - reference.enemyHpAfter,
    voidWithoutTemper: reference.voidedAny,
    hp: start.player.hp,
    forecastRaw: due.reduce((sum, attack) => sum + attack.rawDamage, 0),
    forecastLoss: current.hp - forecast.hpAfter,
    heavyDue: due.filter((a) => a.action === 'heavy').length,
    plannedHeal: plan.totalHeal,
    heal: healed - release.player.hp,
    incoming: hits.map(({ enemyId, action, rawDamage, damage }) => ({
      enemyId,
      action,
      rawDamage,
      damage,
    })),
    lost: healed - end.player.hp,
    hpAfter: end.player.hp,
    waves: waves.length,
    residual: findMatches(plan.skyfallFinalBoard ?? end.board).length,
    heartsAfter: end.board.cells.flat().filter((c) => c.color === 'heal').length,
  };
}

export type CampaignTurn = ReturnType<typeof observeTurn>;
