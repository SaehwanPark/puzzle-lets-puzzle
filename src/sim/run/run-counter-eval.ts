import { getAttributeRelation } from '../../domain/attributes';
import type { FloorScoutPreview } from '../../domain/run/run-types';
import type { Attribute, PartyUnit } from '../../domain/types';

export interface FloorThreatFlags {
  readonly enemyAttr: Attribute;
  readonly hasComboAbsorb: boolean;
  readonly absorbedAttrs: readonly Attribute[];
  readonly hasVoid: boolean;
  readonly hasResolve: boolean;
  readonly hasLock: boolean;
  readonly hasDark: boolean;
  readonly hasCloud: boolean;
  readonly hasPoison: boolean;
  readonly hasTape: boolean;
  readonly hasRoulette: boolean;
  readonly hasWire: boolean;
  readonly hasTelegraph: boolean;
}

export function extractFloorThreats(preview: FloorScoutPreview): FloorThreatFlags {
  const absorbedAttrs: Attribute[] = [];
  let hasComboAbsorb = false;
  let hasVoid = false;
  let hasResolve = false;

  for (const g of preview.encounter.enemies.flatMap((e) => e.gimmicks)) {
    if (g.kind === 'COMBO_ABSORB') hasComboAbsorb = true;
    if (g.kind === 'ATTRIBUTE_ABSORB') absorbedAttrs.push(g.attr);
    if (g.kind === 'DAMAGE_VOID') hasVoid = true;
    if (g.kind === 'RESOLVE') hasResolve = true;
  }

  let hasLock = preview.board.cells.some((row) => row.some((o) => o.lockHp > 0));
  let hasDark = preview.board.cells.some((row) => row.some((o) => o.blindTurns > 0));
  let hasCloud = Object.keys(preview.hazards.cloudByCell).length > 0;
  let hasPoison = Object.keys(preview.hazards.poisonByCell).length > 0;
  let hasTape = Object.keys(preview.hazards.tapeByCell).length > 0;
  let hasRoulette = Object.keys(preview.hazards.rouletteByCell).length > 0;
  let hasWire = Object.keys(preview.hazards.wireByEdge).length > 0;

  for (const tg of preview.telegraphedHazards) {
    switch (tg.hazard.kind) {
      case 'lock':
        hasLock = true;
        break;
      case 'dark':
        hasDark = true;
        break;
      case 'cloud':
        hasCloud = true;
        break;
      case 'poison':
        hasPoison = true;
        break;
      case 'tape':
        hasTape = true;
        break;
      case 'roulette':
        hasRoulette = true;
        break;
      case 'wire':
        hasWire = true;
        break;
    }
  }

  return {
    // The policy scores affinity against its opening target. Threat flags cover the formation.
    enemyAttr:
      preview.encounter.enemies.find((e) => e.id === preview.encounter.targetId)?.attr ??
      preview.enemyPreset.attr,
    hasComboAbsorb,
    absorbedAttrs,
    hasVoid,
    hasResolve,
    hasLock,
    hasDark,
    hasCloud,
    hasPoison,
    hasTape,
    hasRoulette,
    hasWire,
    hasTelegraph: preview.telegraphedHazards.length > 0,
  };
}

function hasAnyHazard(t: FloorThreatFlags): boolean {
  return (
    t.hasLock || t.hasDark || t.hasCloud || t.hasPoison || t.hasTape || t.hasRoulette || t.hasWire
  );
}

function hasAnyGimmick(t: FloorThreatFlags): boolean {
  return t.hasComboAbsorb || t.absorbedAttrs.length > 0 || t.hasVoid || t.hasResolve;
}

/**
 * Scores a unit's counter/utility fit against a single floor preview.
 * Used symmetrically by SCOUT_COUNTER_SWAP (maximize) and WORST_DRAFT_NO_COUNTER (minimize).
 */
export function scoreUnitAgainstFloor(unit: PartyUnit, preview: FloorScoutPreview): number {
  const t = extractFloorThreats(preview);
  let score = 0;

  const mainRel = getAttributeRelation(unit.mainAttr, t.enemyAttr);
  if (mainRel === 'advantage') score += 2.5;
  else if (mainRel === 'disadvantage') score -= 1.5;

  if (unit.subAttr) {
    const subRel = getAttributeRelation(unit.subAttr, t.enemyAttr);
    if (subRel === 'advantage') score += 1.0;
    else if (subRel === 'disadvantage') score -= 0.4;
  }

  if (t.absorbedAttrs.includes(unit.mainAttr)) score -= 4.0;
  if (unit.subAttr && t.absorbedAttrs.includes(unit.subAttr)) score -= 1.5;

  const kind = unit.skill.effect.kind;
  const hasAbsorb = t.hasComboAbsorb || t.absorbedAttrs.length > 0;
  const anyHazard = hasAnyHazard(t);
  const anyGimmick = hasAnyGimmick(t);

  switch (kind) {
    case 'BYPASS_ABSORB':
      score += hasAbsorb ? 6.5 : 0.5;
      break;
    case 'ENEMY_DELAY':
      score += (hasAbsorb ? 3.0 : 1.0) + (t.hasVoid ? 2.5 : 0) + (t.hasTelegraph ? 3.0 : 0.5);
      break;
    case 'HAZARD_PAUSE':
      score += (t.hasTelegraph ? 4.5 : 0.5) + (anyHazard ? 2.0 : 0);
      break;
    case 'CONVERT_AND_SHIELD': {
      const toHeal = unit.skill.effect.toColor === 'heal';
      score += (t.hasResolve && toHeal ? 3.5 : 0) + (t.hasPoison ? 1.5 : 0) + 1.5;
      break;
    }
    case 'TIME_SCALE':
      score += (t.hasTape || t.hasWire ? 2.8 : 0.6) + (t.hasCloud || t.hasLock ? 1.2 : 0);
      break;
    case 'BRUSH_PAINT':
      score += (t.hasPoison ? 2.2 : 0.3) + (t.hasVoid ? 1.5 : 0);
      if (t.absorbedAttrs.includes(unit.skill.effect.targetColor as Attribute)) {
        score -= 2.0;
      }
      break;
    case 'LINE_CONVERT':
      score +=
        (t.hasVoid && unit.skill.effect.targetMode === 'square_3x3' ? 3.5 : 1.2) +
        (t.hasLock && unit.skill.effect.unlockTarget ? 2.2 : 0);
      break;
    case 'BOARD_REFRESH_6COLOR':
      score +=
        (t.hasPoison && unit.skill.effect.cleansePoison ? 2.8 : 0.8) +
        (t.hasLock && unit.skill.effect.unlockAll ? 2.2 : 0) +
        (t.hasRoulette ? 1.0 : 0);
      break;
    case 'GRAVITY_DAMAGE':
      score +=
        (t.hasResolve ? 2.8 : 1.4) +
        (t.hasTape || t.hasWire ? 1.6 : 0) +
        (unit.skill.effect.verticalHealCol && t.hasResolve ? 1.5 : 0);
      break;
    case 'ROTATE_RESET_OR_FREE_HOVER':
      score += (t.hasLock ? 2.4 : 0.8) + (t.hasTape || t.hasWire ? 1.8 : 0);
      break;
  }

  if (t.hasResolve) {
    score += unit.baseRcv / 30;
  }
  if (unit.roleTag === 'counter_survival' && (anyGimmick || anyHazard)) {
    score += 1.2;
  }
  score += (unit.baseAtk + unit.baseRcv * 1.5) / 250;
  return Math.round(score * 1000) / 1000;
}

export function scoreDraftSynergy(unit: PartyUnit, roster: readonly PartyUnit[]): number {
  let score = 0;
  const mainAttrs = new Set(roster.map((u) => u.mainAttr));
  const skillKinds = new Set(roster.map((u) => u.skill.effect.kind));
  if (!mainAttrs.has(unit.mainAttr)) score += 1.5;
  else score -= 1.0;
  if (!skillKinds.has(unit.skill.effect.kind)) score += 1.2;
  else score -= 0.5;
  if (unit.subAttr !== null) score += 0.4;
  return Math.round(score * 1000) / 1000;
}

export function scoreLeaderForFloor(
  leader: PartyUnit,
  activeUnits: readonly PartyUnit[],
  preview: FloorScoutPreview,
  hpRatio: number,
): number {
  const ls = leader.leaderSkill;
  if (!ls) return -10;
  const t = extractFloorThreats(preview);
  let score = 0;

  switch (ls.id) {
    case 'leader-shape':
      score += (t.hasVoid ? 3.5 : 0.8) + (t.hasLock ? 1.2 : 0);
      break;
    case 'leader-heal-cross':
      score += (t.hasResolve ? 3.5 : 0.5) + (t.hasDark || t.hasPoison ? 1.2 : 0);
      if (hpRatio <= 0.55) score += 2.2;
      break;
    case 'leader-combo':
      score +=
        (t.hasComboAbsorb ? 3.0 : 1.0) +
        (t.hasTape || t.hasWire ? 2.5 : 0) +
        (t.hasCloud || t.hasLock ? 1.0 : 0);
      break;
    case 'leader-multicolor':
      score += t.absorbedAttrs.length > 0 ? -1.0 : 2.2;
      break;
    default:
      score += 1.0;
  }

  const matchingCount = activeUnits.filter((u) => u.mainAttr === leader.mainAttr).length;
  score += matchingCount * 0.6;
  if (t.absorbedAttrs.includes(leader.mainAttr)) score -= 1.5;
  return Math.round(score * 1000) / 1000;
}

export function isCounterUnitForFloor(unit: PartyUnit, preview: FloorScoutPreview): boolean {
  const t = extractFloorThreats(preview);
  const kind = unit.skill.effect.kind;
  if ((t.hasComboAbsorb || t.absorbedAttrs.length > 0) && kind === 'BYPASS_ABSORB') return true;
  if (t.hasTelegraph && (kind === 'HAZARD_PAUSE' || kind === 'ENEMY_DELAY')) return true;
  if (t.hasResolve && kind === 'CONVERT_AND_SHIELD' && unit.skill.effect.toColor === 'heal') {
    return true;
  }
  return false;
}
