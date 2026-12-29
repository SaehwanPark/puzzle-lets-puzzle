import { coordsEqual, inBounds, makeOrb, stepKind, swapCells } from '../domain/board';
import { hasTapeAt } from '../domain/hazards';
import { resolveActiveLeader, resolveActiveParty } from '../domain/leader';
import { hasBypassAbsorb, hasHazardPause } from '../domain/resolution';
import type {
  Board,
  ControlIntent,
  GameConfig,
  GameState,
  GridCoord,
  Orb,
  OrbColor,
  SkillEffect,
} from '../domain/types';
import type { ExecutionProfile } from './types';

export type BoardTemplateId =
  | 'floor'
  | 'baseline'
  | 'skilled_row'
  | 'skilled_void'
  | 'skilled_resolve'
  | 'skilled_cross_l';

export interface ScriptTemplate {
  readonly id: BoardTemplateId;
  readonly rows: readonly string[];
  readonly preferredSwap: readonly [GridCoord, GridCoord];
}

const CHAR_TO_COLOR: Readonly<Record<string, OrbColor>> = {
  F: 'fire',
  W: 'water',
  G: 'wood',
  L: 'light',
  D: 'dark',
  H: 'heal',
};

/**
 * Deterministic 6x5 board templates for scripted execution profiles [PROVISIONAL / Gemini 제안].
 * Each template is validated via src/domain matching/shape detection in tests/balance-harness.test.ts.
 */
export const BOARD_TEMPLATES: Readonly<Record<BoardTemplateId, ScriptTemplate>> = {
  floor: {
    id: 'floor',
    rows: ['FFFLDG', 'WWWGLD', 'HHHDGL', 'GLDFFF', 'DGLGDL'],
    preferredSwap: [
      { row: 4, col: 4 },
      { row: 4, col: 5 },
    ],
  },
  baseline: {
    id: 'baseline',
    rows: ['FFFFGL', 'WWWDLG', 'GGGLWW', 'LLLDDD', 'HHHGLW'],
    preferredSwap: [
      { row: 4, col: 4 },
      { row: 4, col: 5 },
    ],
  },
  skilled_row: {
    id: 'skilled_row',
    rows: ['WWWWWW', 'FFFDDD', 'GGGLDW', 'LLLFGG', 'HHHWWW'],
    preferredSwap: [
      { row: 3, col: 4 },
      { row: 3, col: 5 },
    ],
  },
  skilled_void: {
    id: 'skilled_void',
    rows: ['LLLFFF', 'LLLGGG', 'LLLHHH', 'WWWDDD', 'FFFDLW'],
    preferredSwap: [
      { row: 4, col: 4 },
      { row: 4, col: 5 },
    ],
  },
  skilled_resolve: {
    id: 'skilled_resolve',
    rows: ['HFFFGF', 'HWWWDF', 'HGGGLF', 'HLLLGD', 'HDDDLW'],
    preferredSwap: [
      { row: 4, col: 4 },
      { row: 4, col: 5 },
    ],
  },
  skilled_cross_l: {
    id: 'skilled_cross_l',
    rows: ['GHWFFF', 'HHHDGF', 'GHLLLF', 'WWWDDD', 'GGGWWW'],
    preferredSwap: [
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ],
  },
};

export function parseTemplateBoard(templateId: BoardTemplateId, existingBoard?: Board): Board {
  const template = BOARD_TEMPLATES[templateId];
  const rows = template.rows.length;
  const cols = template.rows[0]?.length ?? 0;
  let seq = 1;

  const cells: Orb[][] = template.rows.map((line, r) => {
    const row: Orb[] = [];
    for (let c = 0; c < line.length; c += 1) {
      const ch = line[c] ?? 'F';
      const color = CHAR_TO_COLOR[ch] ?? 'fire';
      const existing = existingBoard?.cells[r]?.[c];
      if (existing) {
        // Preserve orb-attached hazard flags (lockHp, blindTurns) and identity when applying template.
        row.push({
          ...existing,
          color,
        });
      } else {
        row.push(makeOrb(seq, color));
      }
      seq += 1;
    }
    return row;
  });

  return { dims: { rows, cols }, cells };
}

export function selectTemplateForTurn(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
): BoardTemplateId {
  if (profile === 'FLOOR') return 'floor';
  if (profile === 'BASELINE') return 'baseline';

  // SKILLED: pick deterministic counter template based on enemy gimmicks / board hazards / leader.
  const hasVoid = state.enemy.gimmicks.some(
    (g) => g.kind === 'DAMAGE_VOID' && (g.remainingTurns === null || g.remainingTurns > 0),
  );
  if (hasVoid) return 'skilled_void';

  const hasResolve = state.enemy.gimmicks.some((g) => g.kind === 'RESOLVE');
  const resolveArmed =
    hasResolve &&
    state.enemy.hp >=
      Math.ceil(
        state.enemy.maxHp *
          (state.enemy.gimmicks.find((g) => g.kind === 'RESOLVE')?.minHpRatio ?? 1),
      );
  if (resolveArmed) return 'skilled_resolve';

  let hasLocksOrDark = false;
  for (const row of state.board.cells) {
    for (const orb of row) {
      if (orb.lockHp > 0 || orb.blindTurns > 0) {
        hasLocksOrDark = true;
        break;
      }
    }
    if (hasLocksOrDark) break;
  }
  if (hasLocksOrDark) return 'skilled_cross_l';

  const party = resolveActiveParty(config, state.partyPresetId);
  const leader = resolveActiveLeader(party, state.leaderSlotIndex, config.leaderPolicy);
  if (leader?.leaderSkill?.id === 'leader-heal-cross') {
    return 'skilled_cross_l';
  }
  return 'skilled_row';
}

function findSafeAdjacentPair(
  state: GameState,
  preferred: readonly [GridCoord, GridCoord],
): readonly [GridCoord, GridCoord] {
  const [pa, pb] = preferred;
  if (
    inBounds(state.board.dims, pa) &&
    inBounds(state.board.dims, pb) &&
    !hasTapeAt(state.hazards, pa) &&
    !hasTapeAt(state.hazards, pb)
  ) {
    return preferred;
  }

  for (let r = state.board.dims.rows - 1; r >= 0; r -= 1) {
    for (let c = state.board.dims.cols - 1; c >= 1; c -= 1) {
      const a = { row: r, col: c - 1 };
      const b = { row: r, col: c };
      if (!hasTapeAt(state.hazards, a) && !hasTapeAt(state.hazards, b)) {
        return [a, b];
      }
    }
  }
  return preferred;
}

function findAdjacentPoisonStep(
  state: GameState,
  origin: GridCoord,
): { readonly at: GridCoord } | null {
  const dirs: readonly GridCoord[] = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];
  for (const d of dirs) {
    const next = { row: origin.row + d.row, col: origin.col + d.col };
    if (!inBounds(state.board.dims, next)) continue;
    if (hasTapeAt(state.hazards, next)) continue;
    if (state.hazards.poisonByCell[`${next.row},${next.col}`] !== undefined) {
      return { at: next };
    }
  }
  return null;
}

function pickSkilledSlot(state: GameState, config: GameConfig): number | null {
  const party = resolveActiveParty(config, state.partyPresetId);
  const ready = party.filter((u) => {
    const s = state.skills.find((st) => st.slotIndex === u.slotIndex);
    return s !== undefined && s.remainingCooldown === 0;
  });
  if (ready.length === 0) return null;

  const hasActiveAbsorb = state.enemy.gimmicks.some(
    (g) =>
      (g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB') && g.remainingTurns > 0,
  );
  const hasHazardsOrTelegraph =
    state.telegraphedHazards.length > 0 ||
    Object.keys(state.hazards.poisonByCell).length > 0 ||
    Object.keys(state.hazards.tapeByCell).length > 0 ||
    Object.keys(state.hazards.wireByEdge).length > 0;
  const enemyAboutToAttack = state.enemy.delayTurns === 0 && state.enemy.turnCounter <= 1;
  const playerLowHp = state.player.hp <= Math.round(state.player.maxHp * 0.65);

  const byKind = (kind: SkillEffect['kind']) =>
    ready.find((u) => u.skill.effect.kind === kind)?.slotIndex ?? null;

  if (hasActiveAbsorb && !hasBypassAbsorb(state.activeBuffs)) {
    const slot = byKind('BYPASS_ABSORB');
    if (slot !== null) return slot;
  }
  if (enemyAboutToAttack && state.enemy.delayTurns === 0) {
    const delaySlot = byKind('ENEMY_DELAY');
    if (delaySlot !== null) return delaySlot;
  }
  if ((enemyAboutToAttack || playerLowHp) && byKind('CONVERT_AND_SHIELD') !== null) {
    return byKind('CONVERT_AND_SHIELD');
  }
  if (hasHazardsOrTelegraph && !hasHazardPause(state.activeBuffs)) {
    const pauseSlot = byKind('HAZARD_PAUSE');
    if (pauseSlot !== null) return pauseSlot;
  }
  return byKind('TIME_SCALE') ?? byKind('BRUSH_PAINT') ?? ready[0]?.slotIndex ?? null;
}

function findHoverStopCoord(state: GameState, from: GridCoord, to: GridCoord): GridCoord | null {
  const dirs: readonly GridCoord[] = [
    { row: 0, col: 0 },
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];
  for (const d of dirs) {
    const mid = { row: from.row + d.row, col: from.col + d.col };
    if (coordsEqual(mid, from) || coordsEqual(mid, to)) continue;
    if (!inBounds(state.board.dims, mid)) continue;
    return mid;
  }
  return null;
}

export interface PreparedTurnScript {
  readonly templateId: BoardTemplateId;
  readonly preTurnBoard: Board;
  readonly intents: readonly ControlIntent[];
  readonly usedHoverIntent: boolean;
  readonly usedRotateIntent: boolean;
  readonly usedSkillSlot: number | null;
}

/**
 * Prepares the turn board (preserving existing orb hazard attachments) and deterministic
 * ControlIntent[] script that executes through real src/domain reduce().
 */
export function prepareTurnScript(
  state: GameState,
  config: GameConfig,
  profile: ExecutionProfile,
): PreparedTurnScript {
  const templateId = selectTemplateForTurn(state, config, profile);
  const template = BOARD_TEMPLATES[templateId];
  const targetBoard = parseTemplateBoard(templateId, state.board);
  const [swapA, swapB] = findSafeAdjacentPair(state, template.preferredSwap);

  // Pre-swap (swapA, swapB) so executing GRAB(swapA) -> MOVE(swapB) -> RELEASE restores targetBoard.
  const preTurnBoard = swapCells(targetBoard, swapA, swapB);
  const intents: ControlIntent[] = [];
  let usedHoverIntent = false;
  let usedRotateIntent = false;
  let usedSkillSlot: number | null = null;

  if (profile === 'SKILLED') {
    usedSkillSlot = pickSkilledSlot(state, config);
    if (usedSkillSlot !== null) {
      const party = resolveActiveParty(config, state.partyPresetId);
      const chosenUnit = party.find((u) => u.slotIndex === usedSkillSlot);
      // Trigger active skill so real cooldown, buffs, and multicolor skill-turn bonus run via reduce().
      if (chosenUnit) {
        intents.push({ type: 'TRIGGER_SKILL_SLOT', slotIndex: usedSkillSlot });
      }
    }
  }

  // FLOOR steps into an active poison cell when adjacent (models 1 hazard hit).
  const poisonStep = profile === 'FLOOR' ? findAdjacentPoisonStep(state, swapA) : null;
  if (poisonStep && stepKind(swapA, poisonStep.at) === 'orthogonal') {
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapA });
    intents.push({
      type: 'MOVE_CURSOR',
      at: poisonStep.at,
      diagonalLock: false,
      phaseHover: false,
    });
    intents.push({
      type: 'MOVE_CURSOR',
      at: swapA,
      diagonalLock: false,
      phaseHover: false,
    });
    intents.push({
      type: 'MOVE_CURSOR',
      at: swapB,
      diagonalLock: false,
      phaseHover: false,
    });
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapB });
  } else if (profile === 'BASELINE' || profile === 'SKILLED') {
    // Use real Space hover flight across 1 step before landing cleanly on swapB.
    const hoverVia = findHoverStopCoord(state, swapA, swapB);
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapA });
    if (hoverVia) {
      intents.push({
        type: 'MOVE_CURSOR',
        at: hoverVia,
        diagonalLock: false,
        phaseHover: true,
      });
      usedHoverIntent = true;
    }
    intents.push({
      type: 'MOVE_CURSOR',
      at: swapB,
      diagonalLock: false,
      phaseHover: false,
    });
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapB });
  } else {
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapA });
    intents.push({
      type: 'MOVE_CURSOR',
      at: swapB,
      diagonalLock: false,
      phaseHover: false,
    });
    intents.push({ type: 'GRAB_OR_RELEASE', at: swapB });
  }

  // Note: swapA -> swapB with BRUSH_PAINT active only repaints swapA (a filler cell for non-resolve templates).
  // Reserve AUX_ROTATE_2X2 tracking flag for future lock-rotation scripts.
  usedRotateIntent = false;

  return {
    templateId,
    preTurnBoard,
    intents,
    usedHoverIntent,
    usedRotateIntent,
    usedSkillSlot,
  };
}
