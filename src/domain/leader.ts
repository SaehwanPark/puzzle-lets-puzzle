import type {
  DomainEvent,
  GameConfig,
  GameState,
  LeaderCondition,
  LeaderEvaluation,
  LeaderSlotPolicy,
  MatchedCluster,
  OrbColor,
  PartyUnit,
  ShieldStackMode,
  TransitionResult,
} from './types';

export function resolveActiveParty(
  config: GameConfig,
  partyPresetId: string,
): readonly PartyUnit[] {
  const presets = config.partyPresets;
  if (presets && presets.length > 0) {
    const found = presets.find((p) => p.id === partyPresetId);
    if (found) return found.units;
  }
  return config.party;
}

export function resolveEffectiveLeaderSlotIndex(
  party: readonly PartyUnit[],
  requestedSlotIndex: number,
  fallbackSlotIndex: number,
): number {
  if (party.some((u) => u.slotIndex === requestedSlotIndex)) {
    return requestedSlotIndex;
  }
  if (party.some((u) => u.slotIndex === fallbackSlotIndex)) {
    return fallbackSlotIndex;
  }
  return party[0]?.slotIndex ?? 0;
}

export function resolveActiveLeader(
  party: readonly PartyUnit[],
  leaderSlotIndex: number,
  policy: LeaderSlotPolicy,
): PartyUnit | null {
  switch (policy.kind) {
    case 'NONE':
      return null;
    case 'FIXED_SLOT':
      return party.find((u) => u.slotIndex === policy.slotIndex) ?? null;
    case 'SELECTABLE_SLOT':
      return party.find((u) => u.slotIndex === leaderSlotIndex) ?? null;
  }
}

export function getLeaderBonusMoveTimeMs(
  config: GameConfig,
  partyPresetId: string,
  leaderSlotIndex: number,
): number {
  const party = resolveActiveParty(config, partyPresetId);
  const leader = resolveActiveLeader(party, leaderSlotIndex, config.leaderPolicy);
  return Math.max(0, leader?.leaderSkill?.bonusMoveTimeMs ?? 0);
}

export function getLeaderRotateCooldownMs(
  config: GameConfig,
  partyPresetId: string,
  leaderSlotIndex: number,
): number {
  const party = resolveActiveParty(config, partyPresetId);
  const leader = resolveActiveLeader(party, leaderSlotIndex, config.leaderPolicy);
  const override = leader?.leaderSkill?.rotateCooldownOverrideMs;
  if (override !== undefined) {
    return Math.max(0, override);
  }
  return Math.max(0, config.rotateCooldownMs);
}

function matchesLeaderCondition(
  condition: LeaderCondition,
  clusters: readonly MatchedCluster[],
  totalHealOrbs: number,
  playerHpRatio: number,
  party: readonly PartyUnit[],
): boolean {
  switch (condition.kind) {
    case 'MIN_COLORS': {
      const colors = new Set<OrbColor>();
      for (const cluster of clusters) {
        if (!condition.includeHeal && cluster.color === 'heal') continue;
        colors.add(cluster.color);
      }
      return colors.size >= condition.count;
    }
    case 'MIN_COMBOS':
      return clusters.length >= condition.count;
    case 'PARTY_ATTACK':
      return clusters.some((cluster) =>
        party.some((unit) => unit.mainAttr === cluster.color || unit.subAttr === cluster.color),
      );
    case 'ATTRIBUTE_MATCHES':
      // Count resolved groups, not orbs. A six-orb row is still a single group.
      return (
        clusters.filter((cluster) => cluster.color === condition.attribute).length >=
        condition.count
      );
    case 'ANY_SHAPE':
      return clusters.some((cluster) => {
        const matchesShape =
          condition.shapes.length > 0 &&
          condition.shapes.some((shape) => cluster.shapes.includes(shape));
        const matchesSize =
          condition.minClusterSize !== undefined &&
          cluster.cells.length >= condition.minClusterSize;
        return matchesShape || matchesSize;
      });
    case 'SHAPE_SETS': {
      let sets = 0;
      for (const cluster of clusters) {
        if (cluster.shapes.includes(condition.shape)) {
          sets += 1;
        }
      }
      return sets >= condition.minSets;
    }
    case 'HP_BELOW_RATIO':
      return playerHpRatio <= condition.maxRatio;
    case 'HEAL_MATCH':
      if (condition.requireCross) {
        return clusters.some(
          (cluster) =>
            cluster.color === 'heal' &&
            cluster.shapes.includes('cross') &&
            cluster.cells.length >= condition.minHealCount,
        );
      }
      return totalHealOrbs >= condition.minHealCount;
    case 'ANY_OF':
      return condition.conditions.some((sub) =>
        matchesLeaderCondition(sub, clusters, totalHealOrbs, playerHpRatio, party),
      );
  }
}

/**
 * Evaluates the active leader skill against matched clusters using declarative tiers
 * (ordered full -> floor). Matching attribute bonus is granted only when a tier triggers
 * [PROVISIONAL / Gemini 제안].
 */
export function evaluateLeaderTurn(
  leader: PartyUnit | null,
  clusters: readonly MatchedCluster[],
  usedSkillThisTurn: boolean,
  config: Pick<GameConfig, 'leaderMatchingAttrBonusRate' | 'party'>,
  playerHpRatio = 1,
): LeaderEvaluation {
  if (!leader || !leader.leaderSkill) {
    return {
      leaderUnitId: leader?.id ?? null,
      leaderSlotIndex: leader?.slotIndex ?? null,
      leaderMainAttr: leader?.mainAttr ?? null,
      triggeredTier: 'none',
      atkMultiplier: 1,
      matchingAttrBonusRate: 0,
      damageReductionRate: 0,
      bonusCombos: 0,
      skillBonusApplied: false,
    };
  }

  let totalHealOrbs = 0;
  for (const cluster of clusters) {
    if (cluster.color === 'heal') {
      totalHealOrbs += cluster.cells.length;
    }
  }

  for (const tier of leader.leaderSkill.tiers) {
    if (
      !matchesLeaderCondition(tier.condition, clusters, totalHealOrbs, playerHpRatio, config.party)
    ) {
      continue;
    }
    const skillMult = tier.skillUsedBonusMultiplier ?? 1;
    const skillBonusApplied = usedSkillThisTurn && skillMult > 1;
    const rawAtkMult = skillBonusApplied ? tier.atkMultiplier * skillMult : tier.atkMultiplier;
    const atkMultiplier = Math.round(rawAtkMult * 1000) / 1000;
    return {
      leaderUnitId: leader.id,
      leaderSlotIndex: leader.slotIndex,
      leaderMainAttr: leader.mainAttr,
      triggeredTier: tier.tier,
      atkMultiplier,
      matchingAttrBonusRate: Math.max(0, config.leaderMatchingAttrBonusRate),
      damageReductionRate: Math.max(0, Math.min(1, tier.damageReductionRate)),
      bonusCombos: Math.max(0, Math.floor(tier.bonusCombos)),
      skillBonusApplied,
      ...(tier.chargeBrushSubs ? { chargeBrushSubs: true } : {}),
    };
  }

  return {
    leaderUnitId: leader.id,
    leaderSlotIndex: leader.slotIndex,
    leaderMainAttr: leader.mainAttr,
    triggeredTier: 'none',
    atkMultiplier: 1,
    matchingAttrBonusRate: 0,
    damageReductionRate: 0,
    bonusCombos: 0,
    skillBonusApplied: false,
  };
}

/**
 * Combines active buff shield reduction (R skill, L-shape) with leader reduction
 * according to the isolated shieldStackMode policy [PROVISIONAL / Gemini 제안].
 */
export function combineShieldReduction(
  buffShieldRate: number,
  leaderShieldRate: number,
  mode: ShieldStackMode,
  maxReduction: number,
): number {
  const safeBuff = Math.max(0, Math.min(1, buffShieldRate));
  const safeLeader = Math.max(0, Math.min(1, leaderShieldRate));
  const rawCombined =
    mode === 'max' ? Math.max(safeBuff, safeLeader) : 1 - (1 - safeBuff) * (1 - safeLeader);
  const clamped = Math.min(Math.max(0, maxReduction), Math.max(0, rawCombined));
  return Math.round(clamped * 10000) / 10000;
}

export function handleSelectLeaderSlot(
  state: GameState,
  slotIndex: number,
  config: GameConfig,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'IDLE') {
    return { state, events: [] };
  }
  if (config.leaderPolicy.kind !== 'SELECTABLE_SLOT') {
    return { state, events: [] };
  }
  const activeParty = resolveActiveParty(config, state.partyPresetId);
  const target = activeParty.find((u) => u.slotIndex === slotIndex);
  if (!target) {
    return { state, events: [] };
  }
  if (state.leaderSlotIndex === slotIndex) {
    return { state, events: [] };
  }
  const events: DomainEvent[] = [
    {
      type: 'LEADER_SLOT_CHANGED',
      slotIndex,
      unitId: target.id,
    },
  ];
  return {
    state: {
      ...state,
      leaderSlotIndex: slotIndex,
    },
    events,
  };
}
