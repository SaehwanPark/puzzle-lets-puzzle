import { getAttributeMultiplier, getAttributeRelation } from './attributes';
import { countDarkOrbs, countLockedOrbs } from './hazards';
import { evaluateLeaderTurn, resolveActiveLeader, resolveActiveParty } from './leader';
import { findMatches, resolveSkyfallChain } from './matching';
import { tagMatchClusters } from './shapes';
import type {
  ActiveBuff,
  AttackOutcome,
  AttackPacket,
  Attribute,
  EnemyGimmick,
  GameConfig,
  GameState,
  MatchedCluster,
  ResolutionPlan,
  ShieldExpiryPolicy,
  UnitCountupEntry,
  UnitCountupSnapshot,
} from './types';

export { resolveActiveParty };

export function calculateCleanFinishBonusRatio(remainingMs: number, config: GameConfig): number {
  if (remainingMs <= 0 || config.cleanFinishStepMs <= 0) return 0;
  const steps = Math.floor(remainingMs / config.cleanFinishStepMs);
  const rawRatio = steps * config.cleanFinishBonusPerStep;
  return Math.min(config.cleanFinishMaxBonusRatio, Math.round(rawRatio * 1000) / 1000);
}

export function activeTimeScaleFactor(buffs: readonly ActiveBuff[]): number {
  let factor = 1;
  for (const buff of buffs) {
    if (buff.kind === 'TIME_SCALE' && buff.remainingMs > 0) {
      factor = Math.min(factor, buff.factor);
    }
  }
  return Math.max(0.05, factor);
}

export function activeBrushPaint(
  buffs: readonly ActiveBuff[],
): Extract<ActiveBuff, { kind: 'BRUSH_PAINT' }> | null {
  for (const buff of buffs) {
    if (buff.kind === 'BRUSH_PAINT' && buff.remainingMs > 0) {
      return buff;
    }
  }
  return null;
}

export function hasBypassAbsorb(buffs: readonly ActiveBuff[]): boolean {
  return buffs.some((b) => b.kind === 'BYPASS_ABSORB' && b.remainingTurns > 0);
}

export function hasHazardPause(buffs: readonly ActiveBuff[]): boolean {
  return buffs.some((b) => b.kind === 'HAZARD_PAUSE' && b.remainingTurns > 0);
}

export function hasFreeHover(buffs: readonly ActiveBuff[]): boolean {
  return buffs.some((b) => b.kind === 'FREE_HOVER' && b.remainingMs > 0);
}

export function activeRotateConvert(
  buffs: readonly ActiveBuff[],
): Extract<ActiveBuff, { kind: 'ROTATE_CONVERT' }> | null {
  for (const buff of buffs) {
    if (buff.kind === 'ROTATE_CONVERT' && buff.remainingMs > 0) {
      return buff;
    }
  }
  return null;
}

export function activeAtkMultiplier(buffs: readonly ActiveBuff[]): number {
  let mult = 1;
  for (const buff of buffs) {
    if (buff.kind === 'ATK_MULTIPLIER' && buff.remainingTurns > 0) {
      mult *= buff.factor;
    }
  }
  return mult;
}

export function activeShieldReduction(buffs: readonly ActiveBuff[], maxReduction: number): number {
  let total = 0;
  for (const buff of buffs) {
    if (buff.kind === 'SHIELD' && buff.remainingTurns > 0) {
      total += buff.reductionRate;
    }
  }
  return Math.min(maxReduction, Math.max(0, total));
}

export function decrementTimedBuffs(buffs: readonly ActiveBuff[], realDtMs: number): ActiveBuff[] {
  const next: ActiveBuff[] = [];
  for (const buff of buffs) {
    if (
      buff.kind === 'BRUSH_PAINT' ||
      buff.kind === 'TIME_SCALE' ||
      buff.kind === 'FREE_HOVER' ||
      buff.kind === 'ROTATE_CONVERT'
    ) {
      const remainingMs = buff.remainingMs - realDtMs;
      if (remainingMs > 0) {
        next.push({ ...buff, remainingMs });
      }
      continue;
    }
    next.push(buff);
  }
  return next;
}

export function decrementOffensiveBuffs(buffs: readonly ActiveBuff[]): ActiveBuff[] {
  const next: ActiveBuff[] = [];
  for (const buff of buffs) {
    if (buff.kind === 'BYPASS_ABSORB' || buff.kind === 'ATK_MULTIPLIER') {
      const remainingTurns = buff.remainingTurns - 1;
      if (remainingTurns > 0) {
        next.push({ ...buff, remainingTurns });
      }
      continue;
    }
    next.push(buff);
  }
  return next;
}

export function decrementDefensiveBuffs(
  buffs: readonly ActiveBuff[],
  didEnemyAttack: boolean,
  shieldExpiryPolicy: ShieldExpiryPolicy,
): ActiveBuff[] {
  const next: ActiveBuff[] = [];
  for (const buff of buffs) {
    if (buff.kind === 'SHIELD') {
      if (shieldExpiryPolicy === 'until_enemy_attack' && buff.remainingTurns <= 1) {
        if (!didEnemyAttack) {
          next.push({ ...buff, remainingTurns: 1 });
        }
        continue;
      }
      const remainingTurns = buff.remainingTurns - 1;
      if (remainingTurns > 0) {
        next.push({ ...buff, remainingTurns });
      }
      continue;
    }
    if (buff.kind === 'HAZARD_PAUSE') {
      const remainingTurns = buff.remainingTurns - 1;
      if (remainingTurns > 0) {
        next.push({ ...buff, remainingTurns });
      }
      continue;
    }
    next.push(buff);
  }
  return next;
}

export function decrementEnemyGimmickTurns(gimmicks: readonly EnemyGimmick[]): EnemyGimmick[] {
  const next: EnemyGimmick[] = [];
  for (const gimmick of gimmicks) {
    if (gimmick.kind === 'RESOLVE') {
      next.push(gimmick);
      continue;
    }
    if (gimmick.kind === 'DAMAGE_VOID' && gimmick.remainingTurns === null) {
      next.push(gimmick);
      continue;
    }
    const remainingTurns = (gimmick.remainingTurns ?? 0) - 1;
    if (remainingTurns > 0) {
      next.push({ ...gimmick, remainingTurns });
    }
  }
  return next;
}

function clusterShapeMultiplier(cluster: MatchedCluster, config: GameConfig): number {
  let mult = 1;
  for (const tag of cluster.shapes) {
    switch (tag) {
      case 'two_way':
        mult *= config.shapeMultipliers.two_way;
        break;
      case 'l_shape':
        mult *= config.shapeMultipliers.l_shape;
        break;
      case 'cross':
        mult *= config.shapeMultipliers.cross;
        break;
      case 'square_3x3':
        mult *= config.shapeMultipliers.square_3x3;
        break;
      case 'row':
      case 'vertical_heal':
        break;
    }
  }
  return mult;
}

interface UnitAccumulator {
  mainRawBase: number;
  subRawBase: number;
  mainHasTwoWay: boolean;
  subHasTwoWay: boolean;
}

// A resolved example needs neither a live turn nor its hidden hazards and future phases.
type ResolutionInput = Pick<
  GameState,
  | 'board'
  | 'rngState'
  | 'nextOrbSeq'
  | 'partyPresetId'
  | 'leaderSlotIndex'
  | 'player'
  | 'usedSkillThisTurn'
  | 'activeBuffs'
> & {
  readonly enemy: Pick<GameState['enemy'], 'hp' | 'maxHp' | 'attr' | 'defense' | 'gimmicks'>;
};

function evaluatePacket(
  packet: Omit<AttackPacket, 'effectiveDamage' | 'finalDamage' | 'attrRelation' | 'outcome'>,
  enemyHp: number,
  state: ResolutionInput,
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
  const { enemy } = state;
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
 * Deterministic 6-step Slice 2a resolution pipeline [PROVISIONAL / Gemini 제안].
 * 1. Extract clusters & detect shapes
 * 2. Aggregate turn-wide modifiers (combos, clean finish, row/L/3x3/vertical_heal, heal)
 * 3. Build per-combo unit countup snapshots & main(0..3) -> sub(0..3) attack packets
 * 4. Compute ally heal & L-shape shield
 * 5. Evaluate enemy gimmicks sequentially against each packet
 * 6. Apply fixed vertical_heal follow-up ignoring defense/void/resolve
 */
export function computeResolutionPlan(
  state: ResolutionInput,
  config: GameConfig,
  cleanFinish: boolean,
  remainingMsAtEnd: number,
): ResolutionPlan {
  // [1] Match clusters & shape tagging (with optional full skyfall cascade chain)
  const rawClusters = findMatches(state.board);
  const skyfallChain = config.skyfall
    ? resolveSkyfallChain(
        state.board,
        rawClusters,
        state.rngState,
        state.nextOrbSeq,
        config.minHealOrbsAfterRefill,
      )
    : null;
  const clusters = skyfallChain
    ? skyfallChain.waves.flatMap((wave) =>
        tagMatchClusters(wave, state.board.dims, config.shapeOverlapMode),
      )
    : tagMatchClusters(rawClusters, state.board.dims, config.shapeOverlapMode);
  const baseCombos = clusters.length;
  const skyfallWaveReveals = skyfallChain
    ? (() => {
        const reveals: { lastClusterIndex: number; board: GameState['board'] }[] = [];
        let cumulative = 0;
        skyfallChain.waves.forEach((wave, waveIndex) => {
          cumulative += wave.length;
          const boardAfter = skyfallChain.boardsAfterWave[waveIndex];
          if (boardAfter) {
            reveals.push({ lastClusterIndex: cumulative - 1, board: boardAfter });
          }
        });
        return reveals;
      })()
    : undefined;

  // [1.5] Evaluate active leader skill & derive effectiveCombos (shared by damage & COMBO_ABSORB)
  const activeParty = resolveActiveParty(config, state.partyPresetId);
  const activeLeader = resolveActiveLeader(activeParty, state.leaderSlotIndex, config.leaderPolicy);
  const playerHpRatio = state.player.maxHp > 0 ? state.player.hp / state.player.maxHp : 1;
  const leaderEval = evaluateLeaderTurn(
    activeLeader,
    clusters,
    state.usedSkillThisTurn,
    { party: activeParty, leaderMatchingAttrBonusRate: config.leaderMatchingAttrBonusRate },
    playerHpRatio,
  );
  const totalCombos = baseCombos + leaderEval.bonusCombos;

  // [2] Turn-wide modifiers
  const bonusRatio = cleanFinish ? calculateCleanFinishBonusRatio(remainingMsAtEnd, config) : 0;
  const cleanFinishFactor = 1 + bonusRatio;
  const atkBuffFactor = activeAtkMultiplier(state.activeBuffs);
  const bonusMultiplier = cleanFinishFactor * atkBuffFactor;

  const rowCountsByAttr = new Map<Attribute, number>();
  const square3x3Attrs = new Set<Attribute>();
  let lShapeCount = 0;
  let crossCount = 0;
  let hasVerticalHeal = false;
  let totalHealOrbs = 0;

  for (const cluster of clusters) {
    if (cluster.color === 'heal') {
      totalHealOrbs += cluster.cells.length;
    }
    for (const tag of cluster.shapes) {
      if (tag === 'l_shape') lShapeCount += 1;
      if (tag === 'cross') crossCount += 1;
      if (tag === 'vertical_heal') hasVerticalHeal = true;
      if (tag === 'row' && cluster.color !== 'heal') {
        rowCountsByAttr.set(cluster.color, (rowCountsByAttr.get(cluster.color) ?? 0) + 1);
      }
      if (tag === 'square_3x3' && cluster.color !== 'heal') {
        square3x3Attrs.add(cluster.color);
      }
    }
  }

  const clearedLockCount = lShapeCount > 0 ? countLockedOrbs(state.board) : 0;
  const cleansedDarkCount = crossCount > 0 ? countDarkOrbs(state.board) : 0;

  const totalHeal = totalHealOrbs * config.healPerOrb;
  const lShapeShieldRate = Math.min(
    config.maxShieldReduction,
    lShapeCount * config.lShapeShieldRate,
  );

  // [3] Accumulate unit damage & build per-combo countup snapshots
  const accs: UnitAccumulator[] = activeParty.map(() => ({
    mainRawBase: 0,
    subRawBase: 0,
    mainHasTwoWay: false,
    subHasTwoWay: false,
  }));

  const unitLeaderFactor = (unitMainAttr: Attribute): number => {
    const attrBonus =
      leaderEval.leaderMainAttr !== null && unitMainAttr === leaderEval.leaderMainAttr
        ? 1 + leaderEval.matchingAttrBonusRate
        : 1;
    return leaderEval.atkMultiplier * attrBonus;
  };

  const countupSteps: UnitCountupSnapshot[] = [];

  for (let i = 0; i < clusters.length; i += 1) {
    const cluster = clusters[i];
    if (!cluster) continue;
    const comboIndex = i + 1;
    const effectiveStepCombo = comboIndex + leaderEval.bonusCombos;
    const stepComboFactor = 1 + Math.max(0, effectiveStepCombo - 1) * config.comboScalingPerCombo;
    const contributedSlots = new Set<number>();

    if (cluster.color !== 'heal') {
      const extraOrbs = Math.max(0, cluster.cells.length - 3);
      const orbFactor = 1 + extraOrbs * config.orbBonusPerExtra;
      const shapeMult = clusterShapeMultiplier(cluster, config);
      const hasTwoWay = cluster.shapes.includes('two_way');

      activeParty.forEach((unit, idx) => {
        const acc = accs[idx];
        if (!acc) return;
        if (unit.mainAttr === cluster.color) {
          acc.mainRawBase += unit.baseAtk * orbFactor * shapeMult;
          if (hasTwoWay) acc.mainHasTwoWay = true;
          contributedSlots.add(unit.slotIndex);
        }
        if (unit.subAttr === cluster.color) {
          const subRate =
            unit.subAttr === unit.mainAttr
              ? config.subAttrRate.sameAttr
              : config.subAttrRate.differentAttr;
          acc.subRawBase += unit.baseAtk * subRate * orbFactor * shapeMult;
          if (hasTwoWay) acc.subHasTwoWay = true;
          contributedSlots.add(unit.slotIndex);
        }
      });
    }

    const units: UnitCountupEntry[] = activeParty.map((unit, idx) => {
      const acc = accs[idx];
      const leaderFactor = unitLeaderFactor(unit.mainAttr);
      const mainRowFactor =
        1 + (rowCountsByAttr.get(unit.mainAttr) ?? 0) * config.shapeMultipliers.rowPerLine;
      const subRowFactor =
        unit.subAttr !== null
          ? 1 + (rowCountsByAttr.get(unit.subAttr) ?? 0) * config.shapeMultipliers.rowPerLine
          : 1;
      return {
        slotIndex: unit.slotIndex,
        unitId: unit.id,
        mainAttr: unit.mainAttr,
        subAttr: unit.subAttr,
        mainDamage: Math.round(
          (acc?.mainRawBase ?? 0) *
            stepComboFactor *
            mainRowFactor *
            bonusMultiplier *
            leaderFactor,
        ),
        subDamage: Math.round(
          (acc?.subRawBase ?? 0) * stepComboFactor * subRowFactor * bonusMultiplier * leaderFactor,
        ),
        contributed: contributedSlots.has(unit.slotIndex),
      };
    });

    countupSteps.push({ comboIndex, cluster, units });
  }

  const finalComboFactor = 1 + Math.max(0, totalCombos - 1) * config.comboScalingPerCombo;
  const mainPackets: Omit<
    AttackPacket,
    'effectiveDamage' | 'finalDamage' | 'attrRelation' | 'outcome'
  >[] = [];
  const subPackets: Omit<
    AttackPacket,
    'effectiveDamage' | 'finalDamage' | 'attrRelation' | 'outcome'
  >[] = [];

  const piercedForAttr = (attr: Attribute): boolean =>
    config.voidPierceScope === 'party' ? square3x3Attrs.size > 0 : square3x3Attrs.has(attr);

  activeParty.forEach((unit, idx) => {
    const acc = accs[idx];
    if (!acc) return;
    const leaderFactor = unitLeaderFactor(unit.mainAttr);

    if (acc.mainRawBase > 0) {
      const rowFactor =
        1 + (rowCountsByAttr.get(unit.mainAttr) ?? 0) * config.shapeMultipliers.rowPerLine;
      const rawDamage = Math.round(
        acc.mainRawBase * finalComboFactor * rowFactor * bonusMultiplier * leaderFactor,
      );
      mainPackets.push({
        unitId: unit.id,
        slotIndex: unit.slotIndex,
        isSub: false,
        attr: unit.mainAttr,
        rawDamage,
        piercedVoid: piercedForAttr(unit.mainAttr),
        defensePierceRate: acc.mainHasTwoWay ? config.twoWayDefensePierceRate : 0,
        targetMode: acc.mainHasTwoWay ? 'two_way' : 'single',
      });
    }

    if (unit.subAttr !== null && acc.subRawBase > 0) {
      const rowFactor =
        1 + (rowCountsByAttr.get(unit.subAttr) ?? 0) * config.shapeMultipliers.rowPerLine;
      const rawDamage = Math.round(
        acc.subRawBase * finalComboFactor * rowFactor * bonusMultiplier * leaderFactor,
      );
      subPackets.push({
        unitId: unit.id,
        slotIndex: unit.slotIndex,
        isSub: true,
        attr: unit.subAttr,
        rawDamage,
        piercedVoid: piercedForAttr(unit.subAttr),
        defensePierceRate: acc.subHasTwoWay ? config.twoWayDefensePierceRate : 0,
        targetMode: acc.subHasTwoWay ? 'two_way' : 'single',
      });
    }
  });

  // [5] Sequential enemy gimmick evaluation (Main 0..3 -> Sub 0..3)
  const enemyHpAtTurnStart = state.enemy.hp;
  const resolveGimmick = state.enemy.gimmicks.find((g) => g.kind === 'RESOLVE');
  const resolveArmed =
    resolveGimmick !== undefined &&
    enemyHpAtTurnStart >= Math.ceil(state.enemy.maxHp * resolveGimmick.minHpRatio);
  const bypassAbsorb = hasBypassAbsorb(state.activeBuffs);

  let enemyHp = enemyHpAtTurnStart;
  let totalAbsorbed = 0;
  let piercedVoidAny = false;
  let absorbedAny = false;
  let voidedAny = false;
  let resolveTriggered = false;
  const packets: AttackPacket[] = [];

  for (const rawPacket of [...mainPackets, ...subPackets]) {
    const res = evaluatePacket(
      rawPacket,
      enemyHp,
      state,
      config,
      totalCombos,
      bypassAbsorb,
      resolveArmed,
    );
    packets.push(res.packet);
    enemyHp = res.nextEnemyHp;
    totalAbsorbed += res.absorbedAmount;
    if (res.packet.outcome === 'absorbed') absorbedAny = true;
    if (res.packet.outcome === 'voided') voidedAny = true;
    if (res.packet.outcome === 'hit' && res.packet.piercedVoid) {
      const dmgVoid = state.enemy.gimmicks.find((g) => g.kind === 'DAMAGE_VOID');
      if (dmgVoid && res.packet.rawDamage >= dmgVoid.threshold) {
        piercedVoidAny = true;
      }
    }
    if (res.resolveTriggered) resolveTriggered = true;
  }

  // [6] Fixed follow-up (vertical_heal) ignores defense, void, and resolve
  let followUpDamage = 0;
  if (hasVerticalHeal && enemyHp > 0 && config.verticalHealFixedDamage > 0) {
    const comboAbsorb = state.enemy.gimmicks.find((g) => g.kind === 'COMBO_ABSORB');
    const absorbBlocksFollowUp =
      !config.followUpIgnoresAbsorb &&
      !bypassAbsorb &&
      comboAbsorb !== undefined &&
      comboAbsorb.remainingTurns > 0 &&
      totalCombos <= comboAbsorb.threshold;

    if (absorbBlocksFollowUp) {
      enemyHp = Math.min(state.enemy.maxHp, enemyHp + config.verticalHealFixedDamage);
      totalAbsorbed += config.verticalHealFixedDamage;
      absorbedAny = true;
    } else {
      followUpDamage = config.verticalHealFixedDamage;
      enemyHp = Math.max(0, enemyHp - followUpDamage);
    }
  }

  const totalNetDamage = Math.max(0, enemyHpAtTurnStart - enemyHp);

  return {
    clusters,
    leaderEval,
    baseCombos,
    countupSteps,
    packets,
    totalCombos,
    totalHeal,
    totalNetDamage,
    totalAbsorbed,
    lShapeCount,
    crossCount,
    clearedLockCount,
    cleansedDarkCount,
    lShapeShieldRate,
    piercedVoidAny,
    absorbedAny,
    voidedAny,
    resolveTriggered,
    followUpDamage,
    enemyHpAfter: enemyHp,
    bonusRatio,
    bonusMultiplier,
    ...(skyfallChain
      ? {
          skyfallFinalBoard: skyfallChain.board,
          skyfallRngState: skyfallChain.rngState,
          skyfallNextOrbSeq: skyfallChain.nextOrbSeq,
          skyfallWaveReveals: skyfallWaveReveals ?? [],
        }
      : {}),
  };
}
