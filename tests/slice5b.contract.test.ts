import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  PROVISIONAL_WEAK_PARTY,
  provisionalFloors,
  provisionalUnitEvolutions,
  provisionalUnitPool,
} from '../src/config/provisional';
import { SPEECH_LINES } from '../src/adapters/svelte/formatters';
import { getOrbAt } from '../src/domain/board';
import { nextRouletteColor, tickRouletteHazards } from '../src/domain/hazards';
import { evaluateLeaderTurn, getLeaderRotateCooldownMs } from '../src/domain/leader';
import { createInitialState, reduce } from '../src/domain/reducer';
import { resolveEvolvedUnit } from '../src/domain/run/run-evolution';
import { resolveFloorEnemyPreset } from '../src/domain/run/run-battle-bridge';
import type { GameConfig, MatchedCluster, OrbColor, PartyUnit } from '../src/domain/types';

function makePartyConfig(units: readonly PartyUnit[]): GameConfig {
  const indexed = units.map((u, slotIndex) => ({ ...u, slotIndex }));
  return {
    ...PROVISIONAL_CONFIG,
    party: indexed,
    partyPresets: [{ id: 'test-5b', label: '테스트', units: indexed }],
    defaultPartyPresetId: 'test-5b',
  };
}

function unitById(id: string): PartyUnit {
  const found = provisionalUnitPool.find((u) => u.id === id);
  if (!found) throw new Error(`Missing unit ${id}`);
  return found;
}

describe('Slice 5b contracts: new primitives, roulette, leader conditions, and 6x5 board', () => {
  it('(1) LINE_CONVERT converts row, 2-row, and 3x3 unlock+shield cleanly', () => {
    const smelter = unitById('proto-crimson-smelter');
    const smelterA = resolveEvolvedUnit(smelter, 'A', provisionalUnitEvolutions);
    const enforcerA = resolveEvolvedUnit(
      unitById('proto-obsidian-enforcer'),
      'A',
      provisionalUnitEvolutions,
    );
    const cfg = makePartyConfig([smelterA, enforcerA]);
    let state = createInitialState(cfg, 4242, 'lock_dark', 'test-5b', 0);

    // Move cursor to row 2, col 2 and trigger 2-row LINE_CONVERT (fire + dark)
    state = {
      ...state,
      phase: { kind: 'HOLDING', held: { row: 2, col: 2 }, startedTimer: false },
    };
    const r1 = reduce(state, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    for (let c = 0; c < r1.state.board.dims.cols; c += 1) {
      expect(getOrbAt(r1.state.board, { row: 3, col: c })?.color).toBe('dark');
    }

    // Trigger 3x3 unlock + dark + shield (slot 1) centered at (1, 1) where lock_dark has locks
    const lockedState = {
      ...createInitialState(cfg, 4242, 'lock_dark', 'test-5b', 1),
      phase: { kind: 'HOLDING' as const, held: { row: 1, col: 1 }, startedTimer: false as const },
    };
    const r2 = reduce(lockedState, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 1 }, cfg);
    expect(getOrbAt(r2.state.board, { row: 1, col: 1 })?.lockHp).toBe(0);
    expect(getOrbAt(r2.state.board, { row: 1, col: 1 })?.color).toBe('dark');
    expect(r2.state.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(true);
  });

  it('(2) BOARD_REFRESH_6COLOR cleanses poison, preserves held orb, balances 6 colors, and optionally unlocks all', () => {
    const prismA = resolveEvolvedUnit(
      unitById('proto-prism-coordinator'),
      'A',
      provisionalUnitEvolutions,
    );
    const cfg = makePartyConfig([prismA]);
    const base = createInitialState(cfg, 4242, 'combo_hazards', 'test-5b', 0);
    const heldCoord = { row: 0, col: 2 };
    const heldBefore = getOrbAt(base.board, heldCoord);
    expect(heldBefore).not.toBeNull();
    expect(Object.keys(base.hazards.poisonByCell).length).toBeGreaterThan(0);

    const holding = {
      ...base,
      phase: { kind: 'HOLDING' as const, held: heldCoord, startedTimer: false as const },
    };
    const res1 = reduce(holding, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    const res2 = reduce(holding, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    expect(res1.state.board).toEqual(res2.state.board);
    expect(Object.keys(res1.state.hazards.poisonByCell)).toHaveLength(0);
    expect(getOrbAt(res1.state.board, heldCoord)).toEqual(heldBefore);

    const counts: Record<OrbColor, number> = {
      fire: 0,
      water: 0,
      wood: 0,
      light: 0,
      dark: 0,
      heal: 0,
    };
    for (let r = 0; r < res1.state.board.dims.rows; r += 1) {
      for (let c = 0; c < res1.state.board.dims.cols; c += 1) {
        const orb = getOrbAt(res1.state.board, { row: r, col: c });
        if (!orb) continue;
        expect(orb.lockHp).toBe(0);
        if (r === heldCoord.row && c === heldCoord.col) continue;
        counts[orb.color] += 1;
      }
    }
    const vals = Object.values(counts);
    expect(Math.max(...vals) - Math.min(...vals)).toBeLessThanOrEqual(1);
  });

  it('(3) GRAVITY_DAMAGE cuts current HP down to min 1, grants FREE_HOVER, and optionally converts vertical heal col', () => {
    const surveyorA = resolveEvolvedUnit(
      unitById('proto-gravity-surveyor'),
      'A',
      provisionalUnitEvolutions,
    );
    const cfg = makePartyConfig([surveyorA]);
    const start = createInitialState(cfg, 4242, 'basic', 'test-5b', 0);
    const res = reduce(
      {
        ...start,
        phase: { kind: 'HOLDING', held: { row: 2, col: 4 }, startedTimer: false },
      },
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
      cfg,
    );
    const expectedHp = Math.floor(focusEnemy(start).hp * 0.8);
    expect(focusEnemy(res.state).hp).toBe(expectedHp);
    expect(res.state.activeBuffs.some((b) => b.kind === 'FREE_HOVER')).toBe(true);
    for (let r = 0; r < res.state.board.dims.rows; r += 1) {
      expect(getOrbAt(res.state.board, { row: r, col: 4 })?.color).toBe('heal');
    }

    // Hover flight does not consume hoverGauge while FREE_HOVER is active
    const hovered = reduce(
      res.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 2, col: 0 },
        diagonalLock: false,
        phaseHover: true,
      },
      cfg,
    );
    expect(hovered.state.phase.kind).toBe('MOVING');
    if (hovered.state.phase.kind === 'MOVING') {
      expect(hovered.state.phase.hoverGauge).toBe(cfg.maxHoverGauge);
    }

    // Never drops enemy HP below 1
    const lowHp = { ...start, encounter: updateTarget(start, { hp: 1 }) };
    const lowRes = reduce(lowHp, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    expect(focusEnemy(lowRes.state).hp).toBe(1);
  });

  it('(4) ROTATE_RESET_OR_FREE_HOVER resets rotate cooldown, converts rotated 2x2 cell, and respects leader cooldown override', () => {
    const galeB = resolveEvolvedUnit(unitById('proto-gale-cutter'), 'B', provisionalUnitEvolutions);
    const cfg = makePartyConfig([galeB]);
    expect(getLeaderRotateCooldownMs(cfg, 'test-5b', 0)).toBe(800);

    const start = {
      ...createInitialState(cfg, 4242, 'basic', 'test-5b', 0),
      rotateCooldownMs: 1200,
    };
    const armed = reduce(start, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    expect(armed.state.rotateCooldownMs).toBe(0);
    expect(armed.state.activeBuffs.some((b) => b.kind === 'ROTATE_CONVERT')).toBe(true);

    const rotated = reduce(
      armed.state,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 0 } },
      cfg,
    );
    expect(rotated.state.rotateCooldownMs).toBe(800);
    expect(rotated.events.some((e) => e.type === 'ORB_ROTATED_2X2')).toBe(true);
  });

  it('(5) ROULETTE cycles every 1200ms in MOVING, scales with TIME_SCALE, freezes on HAZARD_PAUSE, and skips locked orbs', () => {
    const floor6 = provisionalFloors.find((f) => f.floorNumber === 6);
    const floor8 = provisionalFloors.find((f) => f.floorNumber === 8);
    const floor10 = provisionalFloors.find((f) => f.floorNumber === 10);
    expect(floor6?.initialHazardsOverride?.some((h) => h.kind === 'roulette')).toBe(true);
    expect(floor8?.initialHazardsOverride?.some((h) => h.kind === 'roulette')).toBe(true);
    expect(floor10?.initialHazardsOverride?.some((h) => h.kind === 'roulette')).toBe(true);
    if (!floor6) throw new Error('Missing floor 6');

    const f6Enemy = resolveFloorEnemyPreset(floor6, PROVISIONAL_CONFIG);
    const cfg: GameConfig = {
      ...PROVISIONAL_CONFIG,
      enemyPresets: [f6Enemy],
      defaultEnemyPresetId: f6Enemy.id,
    };
    const base = createInitialState(cfg, 4242, f6Enemy.id);
    const rCoord = { row: 1, col: 4 };
    const startOrb = getOrbAt(base.board, rCoord);
    if (!startOrb) throw new Error('Missing orb at roulette coord');
    const startColor = startOrb.color;

    // Does not cycle during IDLE
    const idleTick = reduce(base, { type: 'TICK', dtMs: 2400 }, cfg);
    expect(getOrbAt(idleTick.state.board, rCoord)?.color).toBe(startColor);

    // Enters MOVING and cycles at 1200ms
    const moving = {
      ...base,
      phase: {
        kind: 'MOVING' as const,
        held: null,
        remainingMs: 8000,
        maxDurationMs: 8000,
        hoverGauge: 4,
        maxHoverGauge: 4,
        isHovering: false,
        hoverAnchor: null,
        lastValidHoverCell: null,
        swapCount: 0,
      },
    };
    const t600 = reduce(moving, { type: 'TICK', dtMs: 600 }, cfg);
    expect(getOrbAt(t600.state.board, rCoord)?.color).toBe(startColor);
    const t1200 = reduce(t600.state, { type: 'TICK', dtMs: 600 }, cfg);
    expect(getOrbAt(t1200.state.board, rCoord)?.color).toBe(nextRouletteColor(startColor));

    // TIME_SCALE 0.5x slows roulette proportionally (1200ms real = 600ms scaled -> no step)
    const slowed = {
      ...moving,
      activeBuffs: [
        {
          kind: 'TIME_SCALE' as const,
          sourceSlot: 0,
          factor: 0.5,
          remainingMs: 4000,
          maxDurationMs: 4000,
        },
      ],
    };
    const s1200 = reduce(slowed, { type: 'TICK', dtMs: 1200 }, cfg);
    expect(getOrbAt(s1200.state.board, rCoord)?.color).toBe(startColor);
    const s2400 = reduce(s1200.state, { type: 'TICK', dtMs: 1200 }, cfg);
    expect(getOrbAt(s2400.state.board, rCoord)?.color).toBe(nextRouletteColor(startColor));

    // HAZARD_PAUSE freezes roulette completely
    const paused = {
      ...moving,
      activeBuffs: [{ kind: 'HAZARD_PAUSE' as const, sourceSlot: 0, remainingTurns: 1 }],
    };
    const p3600 = reduce(paused, { type: 'TICK', dtMs: 3600 }, cfg);
    expect(getOrbAt(p3600.state.board, rCoord)?.color).toBe(startColor);

    // Locked orb is skipped by tickRouletteHazards
    const lockedCoord = { row: 1, col: 1 };
    const lockedBoard = {
      ...base.board,
      cells: base.board.cells.map((row, r) =>
        row.map((orb, c) => (r === rCoord.row && c === rCoord.col ? { ...orb, lockHp: 1 } : orb)),
      ),
    };
    expect(getOrbAt(lockedBoard, lockedCoord)?.lockHp).toBeGreaterThan(0);
    const lockedTick = tickRouletteHazards(lockedBoard, base.hazards, 1200);
    expect(getOrbAt(lockedTick.board, rCoord)?.color).toBe(startColor);
  });

  it('(6) SHAPE_SETS & HP_BELOW_RATIO leader conditions trigger properly, and board stays 6x5', () => {
    const gale = unitById('proto-gale-cutter');
    const enforcer = unitById('proto-obsidian-enforcer');
    const firstTwoWay: MatchedCluster = { color: 'wood', cells: [], shapes: ['two_way'] };
    const twoWay2: readonly MatchedCluster[] = [
      firstTwoWay,
      { color: 'fire', cells: [], shapes: ['two_way'] },
    ];
    expect(evaluateLeaderTurn(gale, twoWay2, false, PROVISIONAL_CONFIG).atkMultiplier).toBe(4.5);
    expect(evaluateLeaderTurn(gale, [firstTwoWay], false, PROVISIONAL_CONFIG).atkMultiplier).toBe(
      3.0,
    );
    expect(evaluateLeaderTurn(enforcer, [], false, PROVISIONAL_CONFIG, 0.75).triggeredTier).toBe(
      'full',
    );
    expect(evaluateLeaderTurn(enforcer, [], false, PROVISIONAL_CONFIG, 0.95).triggeredTier).toBe(
      'none',
    );

    // No 7x6 expansion: board stays strictly 6x5 across all floors and configs
    expect(PROVISIONAL_CONFIG.board).toEqual({ rows: 5, cols: 6 });
    expect(PROVISIONAL_RUN_CONFIG.floors).toHaveLength(15);
  });

  it('(7) unit, evolution, and sandbox names are unique 2-4 char no-space labels, and enemy speech lines stay terse and non-explicit', () => {
    const names: string[] = [];
    for (const unit of provisionalUnitPool) {
      names.push(unit.name);
      const evo = provisionalUnitEvolutions[unit.id];
      expect(evo).toBeDefined();
      if (evo) {
        names.push(evo.A.title, evo.B.title);
        expect(resolveEvolvedUnit(unit, 'A', provisionalUnitEvolutions).name).toBe(evo.A.title);
        expect(resolveEvolvedUnit(unit, 'B', provisionalUnitEvolutions).name).toBe(evo.B.title);
      }
    }
    for (const weakUnit of PROVISIONAL_WEAK_PARTY) {
      names.push(weakUnit.name);
    }
    expect(names).toHaveLength(52);
    expect(new Set(names).size).toBe(52);
    for (const name of names) {
      expect(name).not.toMatch(/\s/);
      expect(name.length).toBeGreaterThanOrEqual(2);
      expect(name.length).toBeLessThanOrEqual(4);
    }

    const silentKeys = ['intro', 'hit', 'bigCombo', 'miss', 'skill', 'attack', 'victory'] as const;
    for (const key of silentKeys) {
      expect(SPEECH_LINES[key]?.({ comboCount: 5, amount: 120 })).toBe('');
    }
    for (const [key, fn] of Object.entries(SPEECH_LINES)) {
      const line = fn({ comboCount: 5, amount: 120 });
      expect(line, key).not.toContain('!');
      expect(line, key).not.toContain('L자');
      expect(line, key).not.toContain('십자');
    }
  });
});
