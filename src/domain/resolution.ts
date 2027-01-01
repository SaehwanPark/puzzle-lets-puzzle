import { type DamageTarget, type RawPacket, resolvePackets } from './packet-resolution';
import { countDarkOrbs, countLockedOrbs } from './hazards';
import {
  combineShieldReduction,
  evaluateLeaderTurn,
  resolveActiveLeader,
  resolveActiveParty,
} from './leader';
import { findMatches, resolveSkyfallChain } from './matching';
import { tagMatchClusters } from './shapes';
import type {
  ActiveBuff,
  EncounterState,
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

/** Apply only known matches. A leader guard lasts this turn, unlike a held shield. */
export function defenseAgainstAttack(
  state: Pick<GameState, 'activeBuffs' | 'player'>,
  config: GameConfig,
  plan?: ResolutionPlan,
  turns = 1,
) {
  const hp = Math.min(state.player.maxHp, state.player.hp + (plan?.totalHeal ?? 0));
  const buffs = plan ? decrementOffensiveBuffs(state.activeBuffs) : state.activeBuffs.slice();
  if (plan && plan.lShapeShieldRate > 0) {
    buffs.push({
      kind: 'SHIELD',
      sourceSlot: -1,
      reductionRate: plan.lShapeShieldRate,
      remainingTurns: 1,
    });
  }
  const available =
    turns > 1 && config.shieldExpiryPolicy === 'per_turn'
      ? buffs.filter((buff) => buff.kind === 'SHIELD' && buff.remainingTurns >= turns)
      : buffs;
  const reduction = combineShieldReduction(
    activeShieldReduction(available, config.maxShieldReduction),
    turns === 1 ? (plan?.leaderEval.damageReductionRate ?? 0) : 0,
    config.shieldStackMode,
    config.maxShieldReduction,
  );
  return { hp, buffs, reduction };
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
  readonly encounter: EncounterState<DamageTarget>;
};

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
  const twoWayAttrs = new Set<Attribute>();
  const allTargetAttrs = new Set<Attribute>();
  const square3x3Attrs = new Set<Attribute>();
  let lShapeCount = 0;
  let crossCount = 0;
  let hasVerticalHeal = false;
  let totalHealOrbs = 0;

  for (const cluster of clusters) {
    if (cluster.color === 'heal') {
      totalHealOrbs += cluster.cells.length;
    } else {
      if (cluster.shapes.includes('two_way')) twoWayAttrs.add(cluster.color);
      if (cluster.cells.length >= 5) allTargetAttrs.add(cluster.color);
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

      activeParty.forEach((unit, idx) => {
        const acc = accs[idx];
        if (!acc) return;
        if (unit.mainAttr === cluster.color) {
          acc.mainRawBase += unit.baseAtk * orbFactor * shapeMult;
          contributedSlots.add(unit.slotIndex);
        }
        if (unit.subAttr === cluster.color) {
          const subRate =
            unit.subAttr === unit.mainAttr
              ? config.subAttrRate.sameAttr
              : config.subAttrRate.differentAttr;
          acc.subRawBase += unit.baseAtk * subRate * orbFactor * shapeMult;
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
  const mainPackets: RawPacket[] = [];
  const subPackets: RawPacket[] = [];

  // All living IDs already include the 2Way pair. Keep its pierce without
  // duplicating targets or applying its per-cluster multiplier a second time.
  const attackRules = (
    attr: Attribute,
  ): Pick<RawPacket, 'targetMode' | 'defensePierceRate' | 'piercedVoid'> => ({
    targetMode:
      state.encounter.enemies.length > 1 && allTargetAttrs.has(attr)
        ? 'all'
        : twoWayAttrs.has(attr)
          ? 'two_way'
          : 'single',
    defensePierceRate: twoWayAttrs.has(attr) ? config.twoWayDefensePierceRate : 0,
    piercedVoid:
      config.voidPierceScope === 'party' ? square3x3Attrs.size > 0 : square3x3Attrs.has(attr),
  });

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
        ...attackRules(unit.mainAttr),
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
        ...attackRules(unit.subAttr),
      });
    }
  });

  const damage = resolvePackets(
    state.encounter,
    [...mainPackets, ...subPackets],
    config,
    totalCombos,
    hasBypassAbsorb(state.activeBuffs),
    hasVerticalHeal,
  );

  return {
    ...damage,
    clusters,
    leaderEval,
    baseCombos,
    countupSteps,
    totalCombos,
    totalHeal,
    lShapeCount,
    crossCount,
    clearedLockCount,
    cleansedDarkCount,
    lShapeShieldRate,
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
