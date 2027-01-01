import { nextAttack } from '../../domain/encounter';
import { activeBrushPaint, hasBypassAbsorb } from '../../domain/resolution';
import { getCurrentFloor } from '../../domain/run/run-reducer';
import { getEligibleEvolutionUnitIds } from '../../domain/run/run-evolution';
import type { RunBonusEffect, RunConfig, RunIntent, RunState } from '../../domain/run/run-types';
import type { GameConfig, GameState, PartyUnit } from '../../domain/types';
import type { Profile } from './moves';

function isSquare(unit: PartyUnit) {
  const effect = unit.skill.effect;
  return effect.kind === 'LINE_CONVERT' && effect.targetMode === 'square_3x3';
}
const delays = (unit: PartyUnit) => unit.skill.effect.kind === 'ENEMY_DELAY';

// Only the tactical profile uses the W slot for a recruited counter.
// Check the current scout, then rest the counter on the bench between uses.
export function scoutSwap(state: RunState, run: RunConfig): RunIntent | null {
  const enemies = getCurrentFloor(state, run).encounter?.enemies ?? [];
  const hasVoid = enemies.some((e) => e.preset.gimmicks.some((g) => g.kind === 'DAMAGE_VOID'));
  const boss = enemies.some((e) => e.preset.attackCycle);
  const counter = (hasVoid && state.roster.find(isSquare)) || (boss && state.roster.find(delays));
  const benchUnitId = counter ? counter.id : run.startingActiveUnitIds[1];
  return benchUnitId && state.benchUnitIds.includes(benchUnitId)
    ? { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 1, benchUnitId }
    : null;
}

export function reward(
  state: RunState,
  run: RunConfig,
  profile: Profile,
  bonusKind: RunBonusEffect['kind'] = 'RUN_ATK_BOOST',
): RunIntent {
  switch (state.phase) {
    case 'DRAFT_REWARD': {
      const ids = state.pendingDraftUnitIds;
      const offered = run.unitPool.filter((u) => ids.includes(u.id));
      const counter =
        profile === 'TACTICAL' ? (offered.find(isSquare) ?? offered.find(delays)) : undefined;
      const unitId = counter?.id ?? ids[0];
      if (unitId) return { type: 'PICK_DRAFT_UNIT', unitId };
      break;
    }
    case 'EVOLVE_REWARD': {
      const ids = getEligibleEvolutionUnitIds(state, run.evolutionCatalog);
      const unitId =
        [state.leaderSlotIndex, 0, 2, 3]
          .map((i) => state.activeUnitIds[i])
          .find((id) => id && ids.includes(id)) ?? ids[0];
      if (unitId) return { type: 'PICK_EVOLUTION', unitId, branch: 'A' };
      break;
    }
    case 'BONUS_REWARD': {
      const options = state.pendingBonusOptions;
      const bonus =
        options.find((b) => b.effect.kind === bonusKind) ??
        (options.some((b) => b.effect.kind === 'SERVICE_ACTIVE')
          ? options.find((b) => b.effect.kind === 'HEAL_RATIO')
          : undefined);
      if (bonus) return { type: 'PICK_RUN_BONUS', bonusId: bonus.id };
      break;
    }
  }
  throw new Error('Missing campaign reward in ' + state.phase);
}

export function priorityTarget(state: GameState) {
  const live = state.encounter.enemies.filter((e) => e.hp > 0);
  const due = live.filter((e) => nextAttack(e).turns === 1);
  const threat = due.sort((a, b) => nextAttack(b).rawDamage - nextAttack(a).rawDamage)[0];
  return threat?.id ?? live.find((e) => e.allyGuard)?.id ?? state.encounter.targetId;
}

// At most one committed skill per turn, even when several are legal.
export function chooseSkill(
  state: GameState,
  config: GameConfig,
  profile: Profile,
  foundGoal: boolean,
) {
  if (profile === 'ONE_SWAP') return null;
  const ready = (slot: number) => state.skills[slot]?.remainingCooldown === 0;
  const live = state.encounter.enemies.filter((e) => e.hp > 0);
  const heavy = live.some((e) => e.attackCycle?.stage === 'charge' && nextAttack(e).turns === 1);
  const hurt = state.player.hp <= state.player.maxHp / 2;
  const shield = state.activeBuffs.some((b) => b.kind === 'SHIELD');
  const brush = activeBrushPaint(state.activeBuffs);
  if (profile === 'TACTICAL') {
    const sub = config.party[1];
    if (heavy && sub && ready(1) && delays(sub)) return 1;
    if (heavy && ready(3) && !shield) return 3;
    const gimmicks = live.flatMap((e) => e.gimmicks);
    if (
      ready(2) &&
      !hasBypassAbsorb(state.activeBuffs) &&
      gimmicks.some((g) => g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB')
    )
      return 2;
    if (gimmicks.some((g) => g.kind === 'DAMAGE_VOID')) {
      if (sub && ready(1) && isSquare(sub)) return 1;
      return hurt && ready(3) && !shield ? 3 : null;
    }
  }
  if (ready(3) && !shield && (hurt || (state.leaderSlotIndex === 3 && !foundGoal))) return 3;
  return ready(0) && !foundGoal && !brush ? 0 : null;
}
