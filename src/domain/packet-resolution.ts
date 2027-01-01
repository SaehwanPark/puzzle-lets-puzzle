import { getAttributeMultiplier, getAttributeRelation } from './attributes';
import type { AttackOutcome, AttackPacket, EncounterState, EnemyState, GameConfig } from './types';

export type DamageTarget = Pick<
  EnemyState,
  'id' | 'hp' | 'maxHp' | 'attr' | 'defense' | 'gimmicks'
>;
export type RawPacket = Omit<
  AttackPacket,
  'targetId' | 'effectiveDamage' | 'finalDamage' | 'attrRelation' | 'outcome'
>;

function evaluatePacket(
  packet: RawPacket,
  enemyHp: number,
  enemy: DamageTarget,
  config: GameConfig,
  totalCombos: number,
  bypassAbsorb: boolean,
  resolveArmed: boolean,
): {
  readonly packet: AttackPacket;
  readonly nextEnemyHp: number;
  readonly absorbedAmount: number;
  readonly resolveTriggered: boolean;
} {
  const attrRelation = getAttributeRelation(packet.attr, enemy.attr);
  const attrMult = getAttributeMultiplier(packet.attr, enemy.attr, config.attrMultipliers);
  const effectiveDef = Math.round(enemy.defense * (1 - packet.defensePierceRate));
  const effectiveDamage = Math.max(1, Math.round(packet.rawDamage * attrMult) - effectiveDef);

  const comboAbsorb = enemy.gimmicks.find((g) => g.kind === 'COMBO_ABSORB');
  const attrAbsorbs = enemy.gimmicks.filter((g) => g.kind === 'ATTRIBUTE_ABSORB');
  const damageVoid = enemy.gimmicks.find((g) => g.kind === 'DAMAGE_VOID');

  let outcome: AttackOutcome;
  let finalDamage: number;
  let nextEnemyHp = enemyHp;
  let absorbedAmount = 0;
  let resolveTriggered = false;

  const hitsComboAbsorb =
    comboAbsorb !== undefined &&
    comboAbsorb.remainingTurns > 0 &&
    totalCombos <= comboAbsorb.threshold;
  const hitsAttrAbsorb = attrAbsorbs.some((g) => g.remainingTurns > 0 && g.attr === packet.attr);

  // Priority: 1. BYPASS_ABSORB -> 2. Absorb (beats Void) -> 3. Damage Void -> 4. Resolve clamp
  if (!bypassAbsorb && (hitsComboAbsorb || hitsAttrAbsorb)) {
    outcome = 'absorbed';
    absorbedAmount = effectiveDamage;
    finalDamage = effectiveDamage;
    nextEnemyHp = Math.min(enemy.maxHp, enemyHp + absorbedAmount);
  } else if (
    damageVoid !== undefined &&
    packet.rawDamage >= damageVoid.threshold &&
    !packet.piercedVoid
  ) {
    outcome = 'voided';
    finalDamage = 0;
  } else {
    outcome = 'hit';
    let dealt = effectiveDamage;
    if (resolveArmed && enemyHp - dealt < 1) {
      dealt = Math.max(0, enemyHp - 1);
      resolveTriggered = true;
    }
    finalDamage = dealt;
    nextEnemyHp = Math.max(0, enemyHp - dealt);
  }

  return {
    packet: {
      ...packet,
      targetId: enemy.id,
      attrRelation,
      effectiveDamage,
      finalDamage,
      outcome,
    },
    nextEnemyHp,
    absorbedAmount,
    resolveTriggered,
  };
}

/**
 * Main 0..3, then sub 0..3. A packet stays whole, even on overkill. Only subsequent
 * packets switch to another living enemy. A vertical-heal follow-up is a single final hit.
 */
export function resolvePackets(
  encounter: EncounterState<DamageTarget>,
  attacks: readonly RawPacket[],
  config: GameConfig,
  totalCombos: number,
  bypassAbsorb: boolean,
  hasVerticalHeal: boolean,
) {
  const targets = encounter.enemies.map((enemy) => {
    const resolve = enemy.gimmicks.find((g) => g.kind === 'RESOLVE');
    return {
      enemy,
      hp: enemy.hp,
      resolveArmed:
        resolve !== undefined && enemy.hp >= Math.ceil(enemy.maxHp * resolve.minHpRatio),
    };
  });
  const focus = targets.find((t) => t.enemy.id === encounter.targetId);
  const livingTarget = () => (focus && focus.hp > 0 ? focus : targets.find((t) => t.hp > 0));
  let totalAbsorbed = 0;
  let piercedVoidAny = false;
  let absorbedAny = false;
  let voidedAny = false;
  let resolveTriggered = false;
  const packets: AttackPacket[] = [];

  for (const rawPacket of attacks) {
    // Preserve the original singleton's complete packet stream (including a later absorb).
    const target = targets.length === 1 ? targets[0] : livingTarget();
    if (!target) break;
    const { enemy } = target;
    const res = evaluatePacket(
      rawPacket,
      target.hp,
      enemy,
      config,
      totalCombos,
      bypassAbsorb,
      target.resolveArmed,
    );
    packets.push(res.packet);
    target.hp = res.nextEnemyHp;
    totalAbsorbed += res.absorbedAmount;
    if (res.packet.outcome === 'absorbed') absorbedAny = true;
    if (res.packet.outcome === 'voided') voidedAny = true;
    if (res.packet.outcome === 'hit' && res.packet.piercedVoid) {
      const dmgVoid = enemy.gimmicks.find((g) => g.kind === 'DAMAGE_VOID');
      if (dmgVoid && res.packet.rawDamage >= dmgVoid.threshold) piercedVoidAny = true;
    }
    if (res.resolveTriggered) resolveTriggered = true;
  }

  let followUpDamage = 0;
  const last = livingTarget();
  if (hasVerticalHeal && last && config.verticalHealFixedDamage > 0) {
    const comboAbsorb = last.enemy.gimmicks.find((g) => g.kind === 'COMBO_ABSORB');
    const absorbBlocksFollowUp =
      !config.followUpIgnoresAbsorb &&
      !bypassAbsorb &&
      comboAbsorb !== undefined &&
      comboAbsorb.remainingTurns > 0 &&
      totalCombos <= comboAbsorb.threshold;
    if (absorbBlocksFollowUp) {
      last.hp = Math.min(last.enemy.maxHp, last.hp + config.verticalHealFixedDamage);
      totalAbsorbed += config.verticalHealFixedDamage;
      absorbedAny = true;
    } else {
      followUpDamage = config.verticalHealFixedDamage;
      last.hp = Math.max(0, last.hp - followUpDamage);
    }
  }
  const enemyHpAfter = targets.reduce((sum, t) => sum + t.hp, 0);
  const hpBefore = targets.reduce((sum, t) => sum + t.enemy.hp, 0);
  // Settle damage events in target order, without reordering the formation itself.
  const ordered = focus ? [focus, ...targets.filter((t) => t !== focus)] : targets;
  return {
    packets,
    enemyResults: ordered.map((t) => ({ enemyId: t.enemy.id, hpAfter: t.hp })),
    enemyHpAfter,
    totalNetDamage: Math.max(0, hpBefore - enemyHpAfter),
    totalAbsorbed,
    piercedVoidAny,
    absorbedAny,
    voidedAny,
    resolveTriggered,
    followUpDamage,
    ...(last && followUpDamage > 0 ? { followUpTargetId: last.enemy.id } : {}),
  };
}
