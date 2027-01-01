import { getOrbAt, inBounds, wouldCreateMatchAt } from '../../domain/board';
import { hasCloudAt, hasTapeAt } from '../../domain/hazards';
import { resolveActiveLeader } from '../../domain/leader';
import { activeBrushPaint } from '../../domain/resolution';
import { resolveSkillAnchor } from '../../domain/skill-primitives';
import type {
  Attribute,
  ControlIntent,
  GameConfig,
  GameState,
  GridCoord,
  Orb,
  SkillEffect,
} from '../../domain/types';
import { ORTHO_DIRS } from '../board-scan';

function visibleOrb(state: GameState, at: GridCoord): Orb | null {
  const orb = getOrbAt(state.board, at);
  return orb && orb.blindTurns === 0 && !hasCloudAt(state.hazards, at) ? orb : null;
}

/** Skills usable from IDLE with a drag, without rotation or a change of leader. */
function supplies(effect: SkillEffect, target: Attribute, state: GameState): boolean {
  switch (effect.kind) {
    case 'BRUSH_PAINT':
      return effect.targetColor === target;
    case 'CONVERT_AND_SHIELD':
      return effect.toColor === target && effect.count > 0;
    case 'BOARD_REFRESH_6COLOR':
      return true;
    case 'LINE_CONVERT':
      return (
        effect.primaryColor === target ||
        effect.primaryColor === 'leader_main' ||
        effect.secondaryColor === target ||
        (effect.primaryColor === 'held' &&
          visibleOrb(state, resolveSkillAnchor(state))?.color === target)
      );
    default:
      return false;
  }
}

/** Observe the equipped party and its carried CD before any action. Never inspect future refills. */
export function inspectSupply(state: GameState, config: GameConfig) {
  const target = resolveActiveLeader(
    config.party,
    state.leaderSlotIndex,
    config.leaderPolicy,
  )?.mainAttr;
  if (!target) return null;

  let visible = 0;
  for (const [row, cells] of state.board.cells.entries()) {
    for (const col of cells.keys()) {
      if (
        !hasTapeAt(state.hazards, { row, col }) &&
        visibleOrb(state, { row, col })?.color === target
      ) {
        visible++;
      }
    }
  }
  const suppliers = state.skills.filter((slot) => {
    const unit = config.party.find((u) => u.slotIndex === slot.slotIndex);
    return unit && supplies(unit.skill.effect, target, state);
  });
  return {
    target,
    visible,
    brushActive: activeBrushPaint(state.activeBuffs)?.targetColor === target,
    minCooldown: suppliers.length
      ? Math.min(...suppliers.map((slot) => slot.remainingCooldown))
      : null,
    readySlots: suppliers
      .filter((slot) => slot.remainingCooldown === 0)
      .map((slot) => slot.slotIndex),
  };
}

type Drag = readonly [GridCoord, GridCoord, ...GridCoord[]];

/** One obvious match. If none is visible, still move once, varying the fallback by turn. */
function firstSwap(state: GameState, target: Attribute | undefined): Drag | null {
  const grid = state.board.cells.map((cells, row) =>
    cells.map((_, col) => visibleOrb(state, { row, col })),
  );
  const moves: Drag[] = [];
  let otherMatch: Drag | null = null;
  for (const [row, cells] of grid.entries()) {
    for (const [col, orb] of cells.entries()) {
      const from = { row, col };
      if (hasTapeAt(state.hazards, from)) continue;
      // The moving orb cannot also count as one of the two orbs it joins.
      cells[col] = null;
      for (const step of ORTHO_DIRS) {
        const to = { row: row + step.row, col: col + step.col };
        if (!inBounds(state.board.dims, to) || hasTapeAt(state.hazards, to)) continue;
        moves.push([from, to]);
        const destination = grid[to.row]?.[to.col];
        if (!orb || !destination || destination.color === orb.color) continue;
        if (!wouldCreateMatchAt(grid, to.row, to.col, orb.color)) continue;
        if (orb.color === target) return [from, to];
        otherMatch ??= [from, to];
      }
      cells[col] = orb;
    }
  }
  if (moves.length === 0) return null;
  return otherMatch ?? moves[(state.turnNumber - 1) % moves.length] ?? null;
}

function brushStroke(state: GameState): Drag | null {
  for (const [row, cells] of state.board.cells.entries()) {
    for (let col = 0; col + 3 < cells.length; col++) {
      const stroke: Drag = [
        { row, col },
        { row, col: col + 1 },
        { row, col: col + 2 },
        { row, col: col + 3 },
      ];
      if (!stroke.some((at) => hasTapeAt(state.hazards, at))) return stroke;
    }
  }
  return null;
}

// [PROVISIONAL] One second per swap includes the pause before release. Moving time must
// advance or a timed brush can survive indefinitely, masking real gaps between casts.
const STEP_MS = 1000;

export function planNoviceMoves(
  state: GameState,
  target: Attribute | undefined,
): readonly ControlIntent[] {
  const stroke = activeBrushPaint(state.activeBuffs) ? brushStroke(state) : null;
  const drag = stroke ?? firstSwap(state, target);
  if (!drag) return [];
  const intents: ControlIntent[] = [{ type: 'GRAB_OR_RELEASE', at: drag[0] }];
  for (const at of drag.slice(1)) {
    intents.push(
      { type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: false },
      { type: 'TICK', dtMs: STEP_MS },
    );
  }
  intents.push({ type: 'GRAB_OR_RELEASE', at: drag.at(-1) ?? drag[1] });
  return intents;
}
