import { focusEnemy, nextAttack } from '../domain/encounter';
import { coordKey, getOrbAt } from '../domain/board';
import { hasTapeIn2x2 } from '../domain/hazards';
import { resolveActiveLeader, resolveActiveParty } from '../domain/leader';
import type {
  Attribute,
  GameConfig,
  GameState,
  GridCoord,
  OrbColor,
  SkillEffect,
} from '../domain/types';
import {
  ATTACK_COLORS,
  countFreeColors,
  findCrossCoords,
  findFullColCoords,
  findFullRowCoords,
  findLShapeCoords,
  findMatch3Slots,
  findSquare3x3Coords,
  pickBestColorForGoal,
  scanBoardFlags,
  touchesSameColorReserved,
} from './board-scan';
import type { GoalSlot } from './route-builder';
import type { ExecutionProfile } from './types';

export function buildGoalsForProfile(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
  comboLimit: number,
  preferVoidPierceShape: boolean,
): readonly GoalSlot[] {
  const enemy = focusEnemy(state);
  const party = resolveActiveParty(config, state.partyPresetId);
  const leader = resolveActiveLeader(party, state.leaderSlotIndex, config.leaderPolicy);
  const counts = countFreeColors(state.board, state.hazards);
  const absorbedAttrs = new Set<Attribute>(
    enemy.gimmicks
      .filter(
        (g): g is Extract<typeof g, { readonly kind: 'ATTRIBUTE_ABSORB' }> =>
          g.kind === 'ATTRIBUTE_ABSORB' && g.remainingTurns > 0,
      )
      .map((g) => g.attr),
  );
  const partyMainAttrs = [...new Set(party.map((u) => u.mainAttr))];
  const nonAbsorbedPartyAttrs = partyMainAttrs.filter((a) => !absorbedAttrs.has(a));
  const preferredAttack = [
    ...nonAbsorbedPartyAttrs,
    ...ATTACK_COLORS.filter((a) => !absorbedAttrs.has(a) && !nonAbsorbedPartyAttrs.includes(a)),
    ...partyMainAttrs.filter((a) => absorbedAttrs.has(a)),
  ];
  const needHeal =
    state.player.hp < Math.round(state.player.maxHp * 0.7) ||
    (leader?.leaderSkill?.tiers.some(
      (t) => t.tier === 'full' && t.condition.kind === 'HEAL_MATCH',
    ) ??
      false);
  const preferredColors: OrbColor[] = needHeal
    ? ['heal', ...preferredAttack]
    : [...preferredAttack, 'heal'];

  const goals: GoalSlot[] = [];
  const reserved = new Set<string>();
  const reservedColors = new Map<string, OrbColor>();

  const reserveGoal = (color: OrbColor, cells: readonly GridCoord[]): void => {
    goals.push({ color, cells });
    counts[color] -= cells.length;
    for (const cell of cells) {
      const k = coordKey(cell);
      reserved.add(k);
      reservedColors.set(k, color);
    }
  };

  if (preferVoidPierceShape) {
    const voidColor = pickBestColorForGoal(
      counts,
      9,
      preferredAttack,
      reservedColors,
      [],
      ATTACK_COLORS,
    );
    if (voidColor) {
      const sq = findSquare3x3Coords(state.board, state.hazards, reserved);
      if (sq) reserveGoal(voidColor, sq);
    }
  }

  if (profile === 'SKILLED') {
    const resolveGimmick = enemy.gimmicks.find((g) => g.kind === 'RESOLVE');
    const resolveArmed =
      resolveGimmick !== undefined &&
      enemy.hp >= Math.ceil(enemy.maxHp * resolveGimmick.minHpRatio);

    if (resolveArmed && counts.heal >= state.board.dims.rows) {
      const col = findFullColCoords(state.board, state.hazards, reserved);
      if (col && !touchesSameColorReserved(reservedColors, col, 'heal')) {
        reserveGoal('heal', col);
      }
    }

    const { hasDark, hasLock } = scanBoardFlags(state.board);
    const wantsHealCross =
      leader?.leaderSkill?.tiers.some(
        (t) => t.tier === 'full' && t.condition.kind === 'HEAL_MATCH' && t.condition.requireCross,
      ) ?? false;
    if (wantsHealCross && counts.heal >= 5) {
      const cross = findCrossCoords(state.board, state.hazards, reserved);
      if (cross && !touchesSameColorReserved(reservedColors, cross, 'heal')) {
        reserveGoal('heal', cross);
      }
    } else if (hasDark) {
      const cross = findCrossCoords(state.board, state.hazards, reserved);
      if (cross) {
        const c = pickBestColorForGoal(counts, 5, preferredColors, reservedColors, cross);
        if (c) reserveGoal(c, cross);
      }
    }

    if (hasLock && goals.length === 0) {
      const lCells = findLShapeCoords(state.board, state.hazards, reserved);
      if (lCells) {
        const c = pickBestColorForGoal(counts, 5, preferredAttack, reservedColors, lCells);
        if (c) reserveGoal(c, lCells);
      }
    }

    const wantsRowShape =
      leader?.leaderSkill?.tiers.some(
        (t) =>
          t.tier === 'full' &&
          t.condition.kind === 'ANY_SHAPE' &&
          t.condition.shapes.includes('row'),
      ) ?? false;
    if (goals.length === 0 && wantsRowShape) {
      const rowCells = findFullRowCoords(state.board, state.hazards, reserved);
      if (rowCells) {
        const c = pickBestColorForGoal(
          counts,
          state.board.dims.cols,
          preferredAttack,
          reservedColors,
          rowCells,
          ATTACK_COLORS,
        );
        if (c) reserveGoal(c, rowCells);
      }
    }
  }

  // Fill remaining combos with match-3 slots (distinct colors prioritized for multicolor leader).
  const candidateSlots = findMatch3Slots(state.board, state.hazards, reserved);
  const usedColors = new Set<OrbColor>(goals.map((g) => g.color));
  for (const cells of candidateSlots) {
    if (goals.length >= comboLimit) break;
    const distinctPreferred = preferredColors.filter((c) => !usedColors.has(c));
    const orderedPreferred = [...distinctPreferred, ...preferredColors];
    const color = pickBestColorForGoal(counts, 3, orderedPreferred, reservedColors, cells);
    if (!color) continue;
    reserveGoal(color, cells);
    usedColors.add(color);
  }

  return goals;
}

/**
 * Picks an active skill slot for SKILLED profile before board-move planning
 * so converted/painted boards are visible to the subsequent move planner.
 */
export function pickSkilledSkillSlot(state: GameState, config: GameConfig): number | null {
  const enemy = focusEnemy(state);
  const party = resolveActiveParty(config, state.partyPresetId);
  const ready = party.filter((u) => {
    const s = state.skills.find((st) => st.slotIndex === u.slotIndex);
    return s !== undefined && s.remainingCooldown === 0;
  });
  if (ready.length === 0) return null;

  const hasActiveAbsorb = enemy.gimmicks.some(
    (g) => (g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB') && g.remainingTurns > 0,
  );
  const hasHazardsOrTelegraph =
    state.telegraphedHazards.length > 0 ||
    Object.keys(state.hazards.poisonByCell).length > 0 ||
    Object.keys(state.hazards.tapeByCell).length > 0 ||
    Object.keys(state.hazards.wireByEdge).length > 0;
  const enemyAboutToAttack = state.encounter.enemies.some(
    (e) => e.hp > 0 && nextAttack(e).turns <= 1,
  );
  const playerLowHp = state.player.hp <= Math.round(state.player.maxHp * 0.65);

  const byKind = (kind: SkillEffect['kind']) =>
    ready.find((u) => u.skill.effect.kind === kind)?.slotIndex ?? null;

  if (hasActiveAbsorb && !state.activeBuffs.some((b) => b.kind === 'BYPASS_ABSORB')) {
    const slot = byKind('BYPASS_ABSORB');
    if (slot !== null) return slot;
  }
  if (nextAttack(enemy).turns <= 1) {
    const delaySlot = byKind('ENEMY_DELAY');
    if (delaySlot !== null) return delaySlot;
  }
  if ((enemyAboutToAttack || playerLowHp) && byKind('CONVERT_AND_SHIELD') !== null) {
    return byKind('CONVERT_AND_SHIELD');
  }
  if (hasHazardsOrTelegraph && !state.activeBuffs.some((b) => b.kind === 'HAZARD_PAUSE')) {
    const pauseSlot = byKind('HAZARD_PAUSE');
    if (pauseSlot !== null) return pauseSlot;
  }
  const hasPoison = Object.keys(state.hazards.poisonByCell).length > 0;
  if (hasPoison && byKind('BOARD_REFRESH_6COLOR') !== null) {
    return byKind('BOARD_REFRESH_6COLOR');
  }
  const hasLock = scanBoardFlags(state.board).hasLock;
  const hasActiveVoid = enemy.gimmicks.some(
    (g) => g.kind === 'DAMAGE_VOID' && (g.remainingTurns === null || g.remainingTurns > 0),
  );
  const lineConvertUnit = ready.find((u) => {
    if (u.skill.effect.kind !== 'LINE_CONVERT') return false;
    if (hasLock && u.skill.effect.unlockTarget) return true;
    if (hasActiveVoid && u.skill.effect.targetMode === 'square_3x3') return true;
    return u.skill.effect.targetMode !== 'square_3x3';
  });
  if (lineConvertUnit !== undefined) {
    return lineConvertUnit.slotIndex;
  }
  if (byKind('GRAVITY_DAMAGE') !== null && enemy.hp > enemy.maxHp * 0.35) {
    return byKind('GRAVITY_DAMAGE');
  }
  if (hasLock && state.rotateCooldownMs > 0 && byKind('ROTATE_RESET_OR_FREE_HOVER') !== null) {
    return byKind('ROTATE_RESET_OR_FREE_HOVER');
  }
  // Avoid triggering BRUSH_PAINT blindly during multi-combo routing because painting
  // non-fire orbs mid-drag disrupts planned matches; prefer TIME_SCALE when ready.
  return byKind('TIME_SCALE');
}

/**
 * Picks a 2x2 rotation anchor for SKILLED profile when locked orbs exist and rotation is off cooldown.
 */
export function pickSkilledRotateAnchor(state: GameState, config: GameConfig): GridCoord | null {
  if (state.rotateCooldownMs > 0) return null;
  void config;
  for (let r = 0; r < state.board.dims.rows - 1; r += 1) {
    for (let c = 0; c < state.board.dims.cols - 1; c += 1) {
      const anchor = { row: r, col: c };
      if (hasTapeIn2x2(state.hazards, anchor)) continue;
      const hasLock =
        (getOrbAt(state.board, { row: r, col: c })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r, col: c + 1 })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r + 1, col: c })?.lockHp ?? 0) > 0 ||
        (getOrbAt(state.board, { row: r + 1, col: c + 1 })?.lockHp ?? 0) > 0;
      if (hasLock) return anchor;
    }
  }
  return null;
}
