import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { getOrbAt } from '../src/domain/board';
import {
  applyHazardSpec,
  emptyBoardHazards,
  hasCloudAt,
  hasPoisonAt,
  isCellPeekedByCursor,
} from '../src/domain/hazards';
import { findMatches, refillClearedCells } from '../src/domain/matching';
import { createInitialState, reduce } from '../src/domain/reducer';
import {
  createOrbId,
  type Board,
  type DomainEvent,
  type GameState,
  type OrbColor,
} from '../src/domain/types';

function boardFromGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  return {
    dims: { rows: rows.length, cols: rows[0]?.length ?? 0 },
    cells: rows.map((row) =>
      row.map((color) => ({
        id: createOrbId(`h-${seq++}`),
        color,
        enhanced: false,
        lockHp: 0,
        blindTurns: 0,
      })),
    ),
  };
}

function advanceThroughResolveAndEnemy(start: GameState): {
  readonly state: GameState;
  readonly events: readonly DomainEvent[];
} {
  const events: DomainEvent[] = [];
  let cur = start;
  for (let i = 0; i < 30 && cur.phase.kind !== 'IDLE'; i += 1) {
    if (cur.phase.kind === 'VICTORY' || cur.phase.kind === 'DEFEAT') break;
    const step = reduce(cur, { type: 'TICK', dtMs: 500 }, PROVISIONAL_CONFIG);
    cur = step.state;
    events.push(...step.events);
  }
  return { state: cur, events };
}

describe('Slice 2b-1 board hazards contract', () => {
  it('locks allow swap/match, reject R & BRUSH_PAINT conversion, crack on 2x2 rotate, and clear globally on L-shape', () => {
    const baseBoard = boardFromGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);

    // Lock all orbs except heal orbs so R (convert to heal) cannot pick any non-heal orb.
    const allCoords = baseBoard.cells.flatMap((row, r) => row.map((_, c) => ({ row: r, col: c })));
    const allLocked = applyHazardSpec(
      baseBoard,
      emptyBoardHazards(),
      { kind: 'lock', coords: allCoords, lockHp: 2 },
      PROVISIONAL_CONFIG,
    );
    const lockedState: GameState = {
      ...createInitialState(PROVISIONAL_CONFIG, 11, 'basic'),
      board: allLocked.board,
      hazards: allLocked.hazards,
    };

    // R skill rejects locked orbs for conversion while still applying shield.
    const afterR = reduce(
      lockedState,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 },
      PROVISIONAL_CONFIG,
    );
    expect(afterR.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
    expect(afterR.events.some((e) => e.type === 'ACTION_BLOCKED')).toBe(true);
    expect(afterR.events.some((e) => e.type === 'SHIELD_GAINED')).toBe(true);

    // Swap works on locked orbs, and BRUSH_PAINT rejects color change.
    let res = reduce(
      afterR.state,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    const movedId = getOrbAt(res.state.board, { row: 0, col: 0 })?.id;
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(res.state.board, { row: 0, col: 1 })?.id).toBe(movedId);
    expect(getOrbAt(res.state.board, { row: 0, col: 0 })?.color).toBe('wood');
    expect(res.events.some((e) => e.type === 'ACTION_BLOCKED')).toBe(true);
    expect(res.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);

    // Right-click 2x2 rotate executes and decrements lockHp 2 -> 1 -> 0.
    const spin1 = reduce(
      lockedState,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(spin1.state.board, { row: 0, col: 0 })?.lockHp).toBe(1);
    expect(spin1.events.filter((e) => e.type === 'LOCK_CRACKED')).toHaveLength(4);

    const cooled = reduce(
      spin1.state,
      { type: 'TICK', dtMs: PROVISIONAL_CONFIG.rotateCooldownMs },
      PROVISIONAL_CONFIG,
    ).state;
    const spin2 = reduce(
      cooled,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    expect(getOrbAt(spin2.state.board, { row: 0, col: 0 })?.lockHp).toBe(0);
    expect(spin2.events.filter((e) => e.type === 'LOCK_BROKEN')).toHaveLength(4);

    // L-shape clears ALL remaining locks across the board before refill.
    const lBoard = boardFromGrid([
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['fire', 'heal', 'water', 'wood', 'light', 'dark'],
      ['fire', 'fire', 'fire', 'dark', 'water', 'wood'],
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['light', 'dark', 'heal', 'water', 'wood', 'light'],
    ]);
    const lockedL = applyHazardSpec(
      lBoard,
      emptyBoardHazards(),
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 4, col: 5 },
        ],
        lockHp: 2,
      },
      PROVISIONAL_CONFIG,
    );
    const lState: GameState = {
      ...createInitialState(PROVISIONAL_CONFIG, 22, 'basic'),
      board: lockedL.board,
      hazards: lockedL.hazards,
      phase: {
        kind: 'MOVING',
        held: { row: 4, col: 0 },
        remainingMs: 5000,
        maxDurationMs: 8000,
        hoverGauge: 4,
        maxHoverGauge: 4,
        isHovering: false,
        hoverAnchor: null,
        lastValidHoverCell: null,
        swapCount: 1,
      },
    };
    const released = reduce(
      lState,
      { type: 'GRAB_OR_RELEASE', at: { row: 4, col: 0 } },
      PROVISIONAL_CONFIG,
    ).state;
    const finished = advanceThroughResolveAndEnemy(released);
    expect(finished.events.some((e) => e.type === 'LOCKS_CLEARED_BY_L')).toBe(true);
    expect(finished.state.board.cells.flat().every((orb) => orb.lockHp === 0)).toBe(true);
  });

  it('super dark follows orbs across swap/gravity and is cleansed by cross matches with floor 0', () => {
    const crossBoard = boardFromGrid([
      ['water', 'fire', 'wood', 'light', 'dark', 'heal'],
      ['fire', 'fire', 'fire', 'water', 'wood', 'light'],
      ['light', 'fire', 'dark', 'heal', 'water', 'wood'],
      ['wood', 'dark', 'water', 'light', 'heal', 'dark'],
      ['heal', 'water', 'light', 'dark', 'wood', 'heal'],
    ]);
    const withDark = applyHazardSpec(
      crossBoard,
      emptyBoardHazards(),
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 4 },
          { row: 4, col: 5 },
        ],
        durationTurns: 4,
      },
      PROVISIONAL_CONFIG,
    );
    const start: GameState = {
      ...createInitialState(PROVISIONAL_CONFIG, 33, 'basic'),
      board: withDark.board,
      hazards: withDark.hazards,
    };

    // Swapping moves blindTurns with the physical orb.
    const grabbed = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 4 } },
      PROVISIONAL_CONFIG,
    ).state;
    const swapped = reduce(
      grabbed,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 5 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    ).state;
    expect(getOrbAt(swapped.board, { row: 0, col: 5 })?.blindTurns).toBe(4);
    expect(getOrbAt(swapped.board, { row: 0, col: 4 })?.blindTurns).toBe(0);

    // Resolving cross cleanses 3 turns (crossDarkCleanseTurns) and end-of-turn decays 1 -> 0.
    const released = reduce(
      swapped,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 5 } },
      PROVISIONAL_CONFIG,
    ).state;
    const finished = advanceThroughResolveAndEnemy(released);
    expect(finished.events.some((e) => e.type === 'DARK_CLEANSED_BY_CROSS')).toBe(true);
    expect(finished.state.board.cells.flat().every((orb) => orb.blindTurns === 0)).toBe(true);
  });

  it('poison damages on normal entry (non-lethal floor 1), hover skips damage, landing deals 1x, and brush cleanses poison', () => {
    const board = boardFromGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const poisoned = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'poison',
        coords: [
          { row: 0, col: 1 },
          { row: 0, col: 2 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      PROVISIONAL_CONFIG,
    );
    const start: GameState = {
      ...createInitialState(PROVISIONAL_CONFIG, 44, 'basic'),
      board: poisoned.board,
      hazards: poisoned.hazards,
      player: { hp: 2, maxHp: 120 },
    };

    // Normal move into (0,1) poison reduces HP 2 -> 1; stepping into (0,2) clamps at HP 1 (non-lethal).
    let res = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.player.hp).toBe(1);
    expect(res.events.some((e) => e.type === 'POISON_STEPPED')).toBe(true);

    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.player.hp).toBe(1);
    expect(res.state.phase.kind).toBe('MOVING');

    // Space hover passing over poison deals 0 damage; landing on poison deals 1x damage.
    const hoverStart: GameState = { ...start, player: { hp: 10, maxHp: 120 } };
    let h = reduce(
      hoverStart,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    h = reduce(
      h.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    expect(h.state.player.hp).toBe(10);
    h = reduce(
      h.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 3 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    expect(h.state.player.hp).toBe(10);
    // Landing on safe (0,3) -> 0 poison damage.
    h = reduce(
      h.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 3 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(h.state.player.hp).toBe(10);

    // Landing directly on poison (0,2) -> 1x damage.
    let landOnPoison = reduce(
      hoverStart,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    landOnPoison = reduce(
      landOnPoison.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    landOnPoison = reduce(
      landOnPoison.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(landOnPoison.state.player.hp).toBe(9);
    expect(landOnPoison.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(
      true,
    );

    // BRUSH_PAINT cleanses poison on painted cell (and entered cell when brushCleansesEnteredPoison is true).
    let brushed = reduce(
      hoverStart,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
      PROVISIONAL_CONFIG,
    );
    brushed = reduce(
      brushed.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    brushed = reduce(
      brushed.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(hasPoisonAt(brushed.state.hazards, { row: 0, col: 1 })).toBe(false);
    expect(hasPoisonAt(brushed.state.hazards, { row: 0, col: 2 })).toBe(false);
    expect(brushed.state.player.hp).toBe(10);
    expect(brushed.events.some((e) => e.type === 'HAZARD_CLEANSED')).toBe(true);

    // Cloud peek uses Chebyshev distance <= cloudPeekRadius (3x3 around cursor).
    expect(isCellPeekedByCursor({ row: 1, col: 1 }, { row: 2, col: 2 }, 1)).toBe(true);
    expect(isCellPeekedByCursor({ row: 0, col: 2 }, { row: 2, col: 2 }, 1)).toBe(false);
  });

  it('applies poison landing rules when landing back on hoverAnchor without a swap', () => {
    const board = boardFromGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);
    const poisoned = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'poison',
        coords: [{ row: 0, col: 1 }],
        remainingTurns: 3,
        stepDamage: 1,
      },
      PROVISIONAL_CONFIG,
    );
    const baseStart: GameState = {
      ...createInitialState(PROVISIONAL_CONFIG, 45, 'basic'),
      board: poisoned.board,
      hazards: poisoned.hazards,
      player: { hp: 10, maxHp: 120 },
    };

    const enterPoisonAndHover = (start: GameState, config = PROVISIONAL_CONFIG): GameState => {
      let step = reduce(start, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, config);
      step = reduce(
        step.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        config,
      );
      expect(step.state.player.hp).toBe(start.player.hp - 1);
      step = reduce(
        step.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        config,
      );
      expect(step.state.player.hp).toBe(start.player.hp - 1);
      return step.state;
    };

    // 1. Fly away from poison anchor, return, and release Space -> 1x landing damage, no swap.
    {
      let res = reduce(
        enterPoisonAndHover(baseStart),
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.player.hp).toBe(9);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.player.hp).toBe(9);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.player.hp).toBe(8);
      expect(res.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(res.state.phase.kind === 'MOVING' && res.state.phase.swapCount).toBe(1);
      expect(hasPoisonAt(res.state.hazards, { row: 0, col: 1 })).toBe(true);
    }

    // 2. Hover in place on poison anchor and release Space -> 1x landing damage, no swap.
    {
      const res = reduce(
        enterPoisonAndHover(baseStart),
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.player.hp).toBe(8);
      expect(res.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(res.state.phase.kind === 'MOVING' && res.state.phase.swapCount).toBe(1);
    }

    // 3. Gauge depletion auto-landing on poison anchor -> 1x landing damage, no swap.
    {
      const cfg = { ...PROVISIONAL_CONFIG, maxHoverGauge: 2 };
      let res = reduce(
        enterPoisonAndHover(baseStart, cfg),
        { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.state.player.hp).toBe(9);
      res = reduce(
        res.state,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: true },
        cfg,
      );
      expect(res.state.player.hp).toBe(8);
      expect(res.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(res.state.phase.kind).toBe('MOVING');
      if (res.state.phase.kind === 'MOVING') {
        expect(res.state.phase.isHovering).toBe(false);
        expect(res.state.phase.hoverGauge).toBe(0);
        expect(res.state.phase.swapCount).toBe(1);
      }
    }

    // 4. Timeout while hovering on poison anchor -> 1x landing damage before resolving.
    {
      const hovering = enterPoisonAndHover(baseStart);
      const res = reduce(
        hovering,
        { type: 'TICK', dtMs: PROVISIONAL_CONFIG.turnDurationMs + 100 },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.phase.kind).toBe('RESOLVING');
      expect(res.state.player.hp).toBe(8);
      expect(res.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
    }

    // 5. Releasing the orb while hovering on poison anchor -> 1x landing damage before resolving.
    {
      const hovering = enterPoisonAndHover(baseStart);
      const res = reduce(
        hovering,
        { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
        PROVISIONAL_CONFIG,
      );
      expect(res.state.phase.kind).toBe('RESOLVING');
      expect(res.state.player.hp).toBe(8);
      expect(res.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
      expect(res.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
    }

    // 6. BRUSH_PAINT + brushCleansesEnteredPoison: true cleanses anchor poison without damage or repaint.
    {
      const hovering = enterPoisonAndHover(baseStart);
      const anchorColorBefore = getOrbAt(hovering.board, { row: 0, col: 1 })?.color;
      expect(anchorColorBefore).toBe('water');
      const withBrush = reduce(
        hovering,
        { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
        PROVISIONAL_CONFIG,
      ).state;
      const landed = reduce(
        withBrush,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(landed.state.player.hp).toBe(9);
      expect(hasPoisonAt(landed.state.hazards, { row: 0, col: 1 })).toBe(false);
      expect(landed.events.some((e) => e.type === 'HAZARD_CLEANSED')).toBe(true);
      expect(landed.events.some((e) => e.type === 'POISON_STEPPED')).toBe(false);
      expect(landed.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      expect(landed.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(getOrbAt(landed.state.board, { row: 0, col: 1 })?.color).toBe(anchorColorBefore);
    }

    // 7. BRUSH_PAINT + brushCleansesEnteredPoison: false still deals poison damage without cleansing or repaint.
    {
      const cfg = { ...PROVISIONAL_CONFIG, brushCleansesEnteredPoison: false };
      const hovering = enterPoisonAndHover(baseStart, cfg);
      const anchorColorBefore = getOrbAt(hovering.board, { row: 0, col: 1 })?.color;
      const withBrush = reduce(hovering, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg).state;
      const landed = reduce(
        withBrush,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        cfg,
      );
      expect(landed.state.player.hp).toBe(8);
      expect(hasPoisonAt(landed.state.hazards, { row: 0, col: 1 })).toBe(true);
      expect(landed.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(
        true,
      );
      expect(landed.events.some((e) => e.type === 'HAZARD_CLEANSED')).toBe(false);
      expect(landed.events.some((e) => e.type === 'ORB_PAINTED')).toBe(false);
      expect(landed.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(getOrbAt(landed.state.board, { row: 0, col: 1 })?.color).toBe(anchorColorBefore);
    }

    // 8. Lethal poison landing on anchor transitions to DEFEAT.
    {
      const cfg = { ...PROVISIONAL_CONFIG, poisonLethal: true };
      const lethalStart: GameState = { ...baseStart, player: { hp: 2, maxHp: 120 } };
      const hovering = enterPoisonAndHover(lethalStart, cfg);
      expect(hovering.player.hp).toBe(1);
      const landed = reduce(
        hovering,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        cfg,
      );
      expect(landed.state.player.hp).toBe(0);
      expect(landed.state.phase.kind).toBe('DEFEAT');
      expect(landed.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(
        true,
      );
      expect(landed.events.some((e) => e.type === 'BATTLE_LOST')).toBe(true);
    }

    // 9. Non-poison anchor landing stays unchanged (no poison/land/swap events).
    {
      let safe = reduce(
        baseStart,
        { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } },
        PROVISIONAL_CONFIG,
      );
      safe = reduce(
        safe.state,
        { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      safe = reduce(
        safe.state,
        { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: true },
        PROVISIONAL_CONFIG,
      );
      safe = reduce(
        safe.state,
        { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: false },
        PROVISIONAL_CONFIG,
      );
      expect(safe.state.player.hp).toBe(10);
      expect(safe.events.some((e) => e.type === 'POISON_STEPPED')).toBe(false);
      expect(safe.events.some((e) => e.type === 'HAZARD_CLEANSED')).toBe(false);
      expect(safe.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
      expect(safe.state.phase.kind === 'MOVING' && safe.state.phase.swapCount).toBe(1);
    }
  });

  it('preserves cellHazards & survivor orb states across skyfall-off residual clears and materializes telegraphs next turn', () => {
    const gravityBoard = boardFromGrid([
      ['wood', 'light', 'dark', 'heal', 'wood', 'light'],
      ['dark', 'heal', 'wood', 'light', 'dark', 'heal'],
      ['light', 'dark', 'fire', 'wood', 'light', 'dark'],
      ['fire', 'fire', 'water', 'water', 'water', 'light'],
      ['water', 'water', 'water', 'heal', 'wood', 'dark'],
    ]);
    const seeded = applyHazardSpec(
      gravityBoard,
      emptyBoardHazards(),
      { kind: 'lock', coords: [{ row: 0, col: 0 }], lockHp: 2 },
      PROVISIONAL_CONFIG,
    );
    const withDark = applyHazardSpec(
      seeded.board,
      seeded.hazards,
      { kind: 'dark', coords: [{ row: 1, col: 0 }], durationTurns: 3 },
      PROVISIONAL_CONFIG,
    );
    const withCloud = applyHazardSpec(
      withDark.board,
      withDark.hazards,
      { kind: 'cloud', coords: [{ row: 2, col: 2 }], remainingTurns: 2 },
      PROVISIONAL_CONFIG,
    );
    const survivorLockId = getOrbAt(withCloud.board, { row: 0, col: 0 })?.id;
    const survivorDarkId = getOrbAt(withCloud.board, { row: 1, col: 0 })?.id;

    const clusters = findMatches(withCloud.board);
    const refilled = refillClearedCells(
      withCloud.board,
      clusters,
      98765,
      100,
      'clear-without-score',
    );
    // Survivors moved down with gravity carrying lockHp/blindTurns; newly spawned orbs are clean.
    const flat = refilled.board.cells.flat();
    expect(flat.find((o) => o.id === survivorLockId)?.lockHp).toBe(2);
    expect(flat.find((o) => o.id === survivorDarkId)?.blindTurns).toBe(3);
    expect(hasCloudAt(withCloud.hazards, { row: 2, col: 2 })).toBe(true);
    for (const orb of flat) {
      if (orb.id !== survivorLockId && orb.id !== survivorDarkId) {
        expect(orb.lockHp).toBe(0);
        expect(orb.blindTurns).toBe(0);
      }
    }

    // Telegraph lifecycle using the lock_dark preset: initial telegraph applies after 1 enemy turn.
    const tgStart = createInitialState(PROVISIONAL_CONFIG, 77, 'lock_dark');
    expect(tgStart.telegraphedHazards).toHaveLength(1);
    expect(getOrbAt(tgStart.board, { row: 3, col: 3 })?.lockHp).toBe(0);

    const grabbed = reduce(
      tgStart,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    ).state;
    const moved = reduce(
      grabbed,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    ).state;
    const released = reduce(
      moved,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    ).state;
    const afterTurn = advanceThroughResolveAndEnemy(released);
    expect(afterTurn.events.some((e) => e.type === 'HAZARD_APPLIED')).toBe(true);
    expect(afterTurn.events.some((e) => e.type === 'HAZARD_TELEGRAPHED')).toBe(true);
    expect(afterTurn.state.turnNumber).toBe(2);
    expect(getOrbAt(afterTurn.state.board, { row: 3, col: 3 })?.lockHp).toBe(2);
    expect(afterTurn.state.telegraphedHazards).toHaveLength(1);
  });
});
