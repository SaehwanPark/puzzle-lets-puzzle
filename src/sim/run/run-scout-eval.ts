import { getAttributeRelation } from '../../domain/attributes';
import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { Attribute, LeaderCondition, LeaderTier, PartyUnit } from '../../domain/types';
import { extractFloorThreats } from './run-counter-eval';

export interface CounterMatchBadge {
  readonly kind: 'skill' | 'attr';
  readonly label: string;
  readonly tip: string;
}

function estimateTierReachability(condition: LeaderCondition, tier: 'full' | 'floor'): number {
  switch (condition.kind) {
    case 'MIN_COLORS':
      if (tier === 'full') return condition.count <= 4 ? 0.68 : 0.35;
      return condition.count <= 3 ? 0.92 : 0.7;
    case 'MIN_COMBOS':
      if (condition.count <= 3) return 0.98;
      if (condition.count <= 5) return 0.65;
      return 0.14;
    // Scout estimates only. Actual activations are measured from resolved matches.
    case 'PARTY_ATTACK':
      return 0.98;
    case 'ATTRIBUTE_MATCHES':
      return condition.count === 2 ? 0.14 : 0.58;
    case 'ANY_SHAPE':
      if (tier === 'full') return 0.24;
      return 0.92;
    case 'SHAPE_SETS':
      return condition.minSets >= 2 ? 0.28 : 0.72;
    case 'HP_BELOW_RATIO':
      return condition.maxRatio >= 0.9 ? 0.7 : 0.45;
    case 'HEAL_MATCH':
      if (condition.requireCross) return 0.12;
      return 0.58;
    case 'ANY_OF': {
      let best = 0;
      for (const sub of condition.conditions) {
        best = Math.max(best, estimateTierReachability(sub, tier));
      }
      return Math.min(0.98, best + 0.04);
    }
  }
}

function hasStableComboFloor(tiers: readonly LeaderTier[]): boolean {
  return tiers.some(
    (t) =>
      t.atkMultiplier >= 1.8 &&
      ((t.condition.kind === 'MIN_COMBOS' && t.condition.count <= 3) ||
        (t.condition.kind === 'ANY_OF' &&
          t.condition.conditions.some(
            (c: LeaderCondition) => c.kind === 'MIN_COMBOS' && c.count <= 3,
          ))),
  );
}

function computeExpectedLeaderMultiplier(leader: PartyUnit): {
  readonly expectedMult: number;
  readonly floorMult: number;
  readonly stableFloor: boolean;
} {
  const ls = leader.leaderSkill;
  if (!ls || ls.tiers.length === 0) {
    return { expectedMult: 1, floorMult: 1, stableFloor: false };
  }

  let remainingProb = 1;
  let expected = 0;
  let minFloorMult = Infinity;

  for (const tier of ls.tiers) {
    const reach = estimateTierReachability(tier.condition, tier.tier);
    const prob = remainingProb * reach;
    const skillFactor = tier.skillUsedBonusMultiplier
      ? 1 + (tier.skillUsedBonusMultiplier - 1) * 0.45
      : 1;
    const comboFactor = 1 + tier.bonusCombos * 0.12;
    expected += prob * tier.atkMultiplier * skillFactor * comboFactor;
    remainingProb -= prob;
    if (tier.tier === 'floor') {
      minFloorMult = Math.min(minFloorMult, tier.atkMultiplier);
    }
  }
  expected += remainingProb * 1.0;

  return {
    expectedMult: expected,
    floorMult: Number.isFinite(minFloorMult) ? minFloorMult : 1,
    stableFloor: hasStableComboFloor(ls.tiers),
  };
}

/**
 * Scores a unit strictly as a LEADER slot for SCOUT_COUNTER_SWAP:
 * expected multiplier + 3-combo floor stability + party attribute synergy.
 * Intentionally ignores active skill counter roles so counter subs do not hijack the crown.
 */
export function scoreLeaderForScout(
  leader: PartyUnit,
  activeUnits: readonly PartyUnit[],
  preview: FloorScoutPreview,
): number {
  const ls = leader.leaderSkill;
  if (!ls) return -10;

  const t = extractFloorThreats(preview);
  const { expectedMult, floorMult, stableFloor } = computeExpectedLeaderMultiplier(leader);

  let score = expectedMult * 2.2;
  score += stableFloor ? 0.8 : -0.8;
  if (floorMult >= 1.8) score += 0.4;
  score += Math.min(2000, ls.bonusMoveTimeMs) / 5000;

  // Party synergy: matching main attribute bonus (+20%) & color coverage for multicolor leaders.
  const matchingCount = activeUnits.filter((u) => u.mainAttr === leader.mainAttr).length;
  score += matchingCount * 0.2;
  score += leader.baseAtk / 350;
  if (ls.tiers.some((tier) => tier.condition.kind === 'MIN_COLORS')) {
    const distinctColors = new Set<Attribute>();
    for (const u of activeUnits) {
      distinctColors.add(u.mainAttr);
      if (u.subAttr) distinctColors.add(u.subAttr);
    }
    score += distinctColors.size >= 5 ? 0.75 : distinctColors.size >= 4 ? 0.5 : 0;
  }

  // Light elemental awareness without letting gimmicks replace a high-output leader.
  const mainRel = getAttributeRelation(leader.mainAttr, t.enemyAttr);
  if (mainRel === 'advantage') score += 0.25;
  else if (mainRel === 'disadvantage') score -= 0.15;
  if (t.absorbedAttrs.includes(leader.mainAttr)) score -= 0.35;

  return Math.round(score * 1000) / 1000;
}

/**
 * Counts how many distinct attributes are covered across the active party.
 */
export function countPartyAttributes(units: readonly PartyUnit[]): number {
  const colors = new Set<Attribute>();
  for (const u of units) {
    colors.add(u.mainAttr);
    if (u.subAttr) colors.add(u.subAttr);
  }
  return colors.size;
}

/**
 * Scores a unit strictly as a SUB slot counter/utility candidate against a floor preview.
 * Used by SCOUT_COUNTER_SWAP without touching WORST_DRAFT_NO_COUNTER's baseline evaluator.
 * Scales defensive skill weight by hpRatio so healthy runs prioritize fast elemental clears.
 */
export function scoreSubForScout(unit: PartyUnit, preview: FloorScoutPreview, hpRatio = 1): number {
  const t = extractFloorThreats(preview);
  // Smooth defense urgency: 0.7 at HP>=95%, ~1.0 at HP=82%, 1.5 at HP<=60%.
  const defenseScale = 0.7 + Math.max(0, Math.min(1, (0.95 - hpRatio) / 0.35)) * 0.8;
  let score = 0;

  const mainRel = getAttributeRelation(unit.mainAttr, t.enemyAttr);
  if (mainRel === 'advantage') score += 3.2;
  else if (mainRel === 'disadvantage') score -= 1.3;

  if (unit.subAttr) {
    const subRel = getAttributeRelation(unit.subAttr, t.enemyAttr);
    if (subRel === 'advantage') score += 1.5;
    else if (subRel === 'disadvantage') score -= 0.3;
  }

  if (t.absorbedAttrs.includes(unit.mainAttr)) score -= 3.8;
  if (unit.subAttr && t.absorbedAttrs.includes(unit.subAttr)) score -= 1.4;

  const eff = unit.skill.effect;
  const hasAbsorb = t.hasComboAbsorb || t.absorbedAttrs.length > 0;
  const anyHazard =
    t.hasLock || t.hasDark || t.hasCloud || t.hasPoison || t.hasTape || t.hasRoulette || t.hasWire;
  const anyGimmick = hasAbsorb || t.hasVoid || t.hasResolve;

  switch (eff.kind) {
    case 'BYPASS_ABSORB':
      score += hasAbsorb ? 4.4 : 0.3;
      break;
    case 'ENEMY_DELAY': {
      // Multi-turn delay buys free turns to clear absorbs/voids and pauses telegraphs simultaneously.
      const turnBonus = Math.min(3, eff.turns) * 0.45;
      score +=
        defenseScale *
          ((hasAbsorb ? 2.1 : 0.7) + (t.hasVoid ? 1.8 : 0) + (t.hasTelegraph ? 2.0 : 0.4)) +
        (hasAbsorb || t.hasVoid || t.hasTelegraph ? turnBonus : turnBonus * 0.3);
      break;
    }
    case 'HAZARD_PAUSE': {
      const pauseTurns = Math.min(3, Math.max(1, eff.durationTurns));
      const durationBonus = t.hasTelegraph || anyHazard ? (pauseTurns - 1) * 0.5 : 0;
      const ongoingHazardBonus = anyHazard ? 1.85 : 0;
      const rouletteFreezeBonus = t.hasRoulette ? 1.1 : 0;
      score +=
        defenseScale *
          0.95 *
          ((t.hasTelegraph ? 2.4 : 0.35) + ongoingHazardBonus + rouletteFreezeBonus) +
        durationBonus;
      break;
    }
    case 'CONVERT_AND_SHIELD': {
      const toHeal = eff.toColor === 'heal';
      const healScale = toHeal ? eff.count / 3 : 0;
      const turnScale = 1 + (Math.min(3, Math.max(1, eff.durationTurns)) - 1) * 0.35;
      const verticalHealBonus = toHeal && t.hasResolve && eff.count >= 5 ? 0.25 : 0;
      const shieldScale = eff.reductionRate * 4 * turnScale;
      score +=
        defenseScale *
          ((t.hasResolve && toHeal ? 3.5 + healScale * 0.65 : 0) +
            (t.hasPoison ? 0.95 + healScale * 0.3 : 0) +
            shieldScale * 0.65) +
        verticalHealBonus;
      break;
    }
    case 'TIME_SCALE': {
      const timeBonus = eff.bonusTimeMs / 1000;
      const slowBonus = Math.min(2, 1 / Math.max(0.25, eff.factor) - 1) * 0.15;
      const timePower = Math.min(3.5, timeBonus + slowBonus);
      const hazardStack =
        (t.hasTape || t.hasWire ? 1.35 + timePower * 0.45 : 0.35) +
        (t.hasRoulette ? 0.9 + slowBonus * 0.4 : 0) +
        (t.hasComboAbsorb ? 0.95 + timePower * 0.25 : 0) +
        (t.hasCloud || t.hasLock ? 0.45 + timePower * 0.15 : 0);
      // Cap stacked hazard bonuses so multi-hazard floors do not drown out specialized counters.
      score += Math.min(4.8, hazardStack) + (eff.healCount ? Math.min(3, eff.healCount) * 0.35 : 0);
      break;
    }
    case 'BRUSH_PAINT': {
      const paintSec = eff.durationMs / 1000;
      score += (t.hasPoison ? 1.4 + paintSec * 0.25 : 0.2) + (t.hasVoid ? 1.0 : 0);
      if (eff.targetColor !== 'heal') {
        const paintRel = getAttributeRelation(eff.targetColor, t.enemyAttr);
        if (paintRel === 'advantage') score += 3.2;
        else if (paintRel === 'disadvantage') score -= 1.0;
        if (t.absorbedAttrs.includes(eff.targetColor)) score -= 2.4;
      }
      break;
    }
    case 'LINE_CONVERT': {
      const burstBonus = eff.secondaryColor ? 1.5 : 1.0;
      score +=
        burstBonus +
        (t.hasVoid && eff.targetMode === 'square_3x3' ? 2.6 : 0) +
        (t.hasLock && eff.unlockTarget ? 1.8 : 0) +
        (eff.shieldReductionRate ? defenseScale * 1.1 : 0);
      const convertColors = [eff.primaryColor, eff.secondaryColor];
      for (const c of convertColors) {
        if (!c || c === 'heal' || c === 'held' || c === 'leader_main') continue;
        const cRel = getAttributeRelation(c, t.enemyAttr);
        if (cRel === 'advantage') score += 1.9;
        else if (cRel === 'disadvantage') score -= 0.7;
        if (t.absorbedAttrs.includes(c)) score -= 1.8;
      }
      break;
    }
    case 'BOARD_REFRESH_6COLOR':
      score +=
        (t.hasPoison && eff.cleansePoison ? 2.2 : 0.6) +
        (t.hasLock && eff.unlockAll ? 1.8 : 0) +
        (t.hasRoulette ? 0.8 : 0);
      break;
    case 'GRAVITY_DAMAGE':
      score +=
        (t.hasResolve ? 2.2 : 1.1) +
        (t.hasTape || t.hasWire ? 1.2 : 0) +
        (eff.verticalHealCol && t.hasResolve ? 1.2 : 0);
      break;
    case 'ROTATE_RESET_OR_FREE_HOVER': {
      score +=
        (t.hasLock ? 2.0 : 0.8) +
        (t.hasTape || t.hasWire ? 1.4 : 0) +
        (eff.freeHoverDurationMs && t.hasPoison ? 1.2 : 0);
      const conv = eff.rotateConvertColor;
      if (conv && conv !== 'heal' && conv !== 'leader_main') {
        const cRel = getAttributeRelation(conv, t.enemyAttr);
        if (cRel === 'advantage') score += 1.6;
        else if (cRel === 'disadvantage') score -= 0.4;
        if (t.absorbedAttrs.includes(conv)) score -= 1.2;
      }
      break;
    }
  }

  // Reward faster active skill uptime in 3-5 turn floor battles (cd=2 fires ~2x as often as cd=4).
  if (unit.skill.cooldownTurns <= 2) score += 0.7;
  else if (unit.skill.cooldownTurns === 3) score += 0.3;

  if (t.hasResolve) score += unit.baseRcv / (hpRatio < 0.7 ? 25 : 65);
  if (unit.roleTag === 'counter_survival' && (anyGimmick || anyHazard)) {
    score += defenseScale * 0.45;
  }
  score += unit.baseAtk / 55 + unit.baseRcv / (hpRatio < 0.7 ? 50 : 180);
  return Math.round(score * 1000) / 1000;
}

/**
 * Pure, browser-safe counter match badges for the SCOUT screen UI.
 * Reuses extractFloorThreats without adding any domain rules to DOM adapters.
 */
export function getFloorCounterMatches(
  unit: PartyUnit,
  preview: FloorScoutPreview,
): readonly CounterMatchBadge[] {
  const t = extractFloorThreats(preview);
  const badges: CounterMatchBadge[] = [];
  const group = preview.encounter.enemies.length > 1;
  const eff = unit.skill.effect;
  const hasAbsorb = t.hasComboAbsorb || t.absorbedAttrs.length > 0;
  const anyHazard =
    t.hasLock || t.hasDark || t.hasCloud || t.hasPoison || t.hasTape || t.hasRoulette || t.hasWire;

  if (eff.kind === 'BYPASS_ABSORB' && hasAbsorb) {
    badges.push({
      kind: 'skill',
      label: '흡수 카운터',
      tip: '이번 층의 콤보/속성 흡수를 스킬로 무시합니다 (서브 슬롯 권장)',
    });
  } else if (
    eff.kind === 'HAZARD_PAUSE' &&
    (t.hasTelegraph || (group ? t.hasRoulette : anyHazard))
  ) {
    badges.push({
      kind: 'skill',
      label: group ? (t.hasTelegraph ? '전체 예고 정지' : '룰렛 정지') : '예고 정지',
      tip: `모든 적의 보드 예고와 룰렛 색 변화를 ${eff.durationTurns}턴 멈춥니다. 공격과 방해 턴 경과는 계속됩니다.`,
    });
  } else if (eff.kind === 'ENEMY_DELAY' && (t.hasTelegraph || hasAbsorb || t.hasVoid)) {
    badges.push({
      kind: 'skill',
      label: group ? '표적 지연' : '적 지연',
      tip: `선택한 적의 공격과 예고를 ${eff.turns}턴 멈춥니다. 기믹 턴은 계속 흐릅니다.`,
    });
  } else if (
    eff.kind === 'CONVERT_AND_SHIELD' &&
    eff.toColor === 'heal' &&
    (t.hasResolve || t.hasPoison)
  ) {
    const multiTurn = eff.durationTurns >= 2;
    const label = t.hasResolve
      ? multiTurn
        ? '근성·장기방어'
        : '근성·생존'
      : multiTurn
        ? '회복·장기방어'
        : '회복·방어';
    const turnNote = multiTurn ? `${eff.durationTurns}턴 피해 경감` : '피해 경감';
    badges.push({
      kind: 'skill',
      label,
      tip: `회복 변환과 ${turnNote}으로 근성/독 구간을 안정화합니다 (서브 슬롯 권장)`,
    });
  } else if (
    eff.kind === 'TIME_SCALE' &&
    (t.hasTape || t.hasWire || t.hasComboAbsorb || t.hasCloud || t.hasLock)
  ) {
    badges.push({
      kind: 'skill',
      label: '시간 연장',
      tip: '조작 시간 연장과 감속으로 방해 회피·고콤보를 돕습니다 (서브 슬롯 권장)',
    });
  } else if (eff.kind === 'BRUSH_PAINT' && t.hasPoison) {
    badges.push({
      kind: 'skill',
      label: '독 정화',
      tip: '붓질 활성 중 밟은 독 칸을 정화하며 피해를 면제합니다 (서브 슬롯 권장)',
    });
  }

  if (group) {
    for (const [index, enemy] of preview.encounter.enemies.entries()) {
      const absorbed = enemy.gimmicks.some(
        (g) => g.kind === 'ATTRIBUTE_ABSORB' && g.attr === unit.mainAttr,
      );
      const slot =
        preview.encounter.enemies.length === 2
          ? index === 0
            ? '왼쪽'
            : '오른쪽'
          : `${index + 1}번`;
      if (absorbed)
        badges.push({
          kind: 'attr',
          label: `${slot} 흡수 주의`,
          tip: `${enemy.name}이 주속성 공격을 흡수합니다.`,
        });
      else if (getAttributeRelation(unit.mainAttr, enemy.attr) === 'advantage') {
        badges.push({
          kind: 'attr',
          label: `${slot} 유리`,
          tip: `${enemy.name} 상대 주속성 상성입니다. 무효는 별도 적용합니다.`,
        });
      }
    }
    return badges;
  }
  const mainRel = getAttributeRelation(unit.mainAttr, t.enemyAttr);
  if (mainRel === 'advantage' && !t.absorbedAttrs.includes(unit.mainAttr)) {
    badges.push({
      kind: 'attr',
      label: '유리 속성',
      tip: '주속성이 이번 층 적에게 2배 유리합니다',
    });
  } else if (t.absorbedAttrs.includes(unit.mainAttr)) {
    badges.push({
      kind: 'attr',
      label: '흡수 주의',
      tip: '주속성이 적의 속성 흡수 대상입니다',
    });
  }

  return badges;
}
