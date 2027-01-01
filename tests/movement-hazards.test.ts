import { focusEnemy, nextAttack, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { twinOpener } from '../src/config/twin-opener';
import { twinForecast } from '../src/adapters/svelte/twin-intent';
import { bossOpener } from '../src/config/boss-opener';
import { GIMMICK_OPENER } from '../src/config/trial-openers';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { collectAllOrbIds, getOrbAt } from '../src/domain/board';
import {
  applyHazardSpec,
  crossesWire,
  emptyBoardHazards,
  getTapeAt,
  getWireAt,
  hasPoisonAt,
} from '../src/domain/hazards';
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
        id: createOrbId(`mh-${seq++}`),
        color,
        enhanced: false,
        lockHp: 0,
        blindTurns: 0,
      })),
    ),
  };
}

function sortedIds(board: Board): string[] {
  return [...collectAllOrbIds(board)].sort();
}

function baseState(board: Board, presetId = 'basic', partyPresetId = 'default'): GameState {
  return {
    ...createInitialState(PROVISIONAL_CONFIG, 101, presetId, partyPresetId),
    board,
    hazards: emptyBoardHazards(),
    telegraphedHazards: [],
  };
}

function makeCleanBoard(): Board {
  return boardFromGrid([
    ['water', 'wood', 'light', 'dark', 'heal', 'water'],
    ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
    ['light', 'heal', 'water', 'dark', 'light', 'wood'],
    ['dark', 'light', 'wood', 'heal', 'water', 'light'],
    ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
  ]);
}

function finishOneTurnNoCombo(start: GameState): {
  readonly state: GameState;
  readonly events: readonly DomainEvent[];
} {
  const events: DomainEvent[] = [];
  let cur = reduce(start, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, PROVISIONAL_CONFIG);
  events.push(...cur.events);
  cur = reduce(
    cur.state,
    { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
    PROVISIONAL_CONFIG,
  );
  events.push(...cur.events);
  cur = reduce(cur.state, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } }, PROVISIONAL_CONFIG);
  events.push(...cur.events);

  for (let i = 0; i < 30 && cur.state.phase.kind !== 'IDLE'; i += 1) {
    if (cur.state.phase.kind === 'VICTORY' || cur.state.phase.kind === 'DEFEAT') break;
    cur = reduce(cur.state, { type: 'TICK', dtMs: 500 }, PROVISIONAL_CONFIG);
    events.push(...cur.events);
  }
  return { state: cur.state, events };
}

describe('Slice 2b-2 movement hazards & control skills contract', () => {
  it('tape blocks grab, normal entry, and overlapping 2x2 rotate; hover passes and snaps back to lastValidHoverCell preserving orb IDs and poison anchor landing', () => {
    const board = makeCleanBoard();
    const baselineIds = sortedIds(board);
    const withTape = applyHazardSpec(
      board,
      emptyBoardHazards(),
      { kind: 'tape', coords: [{ row: 1, col: 2 }], remainingTurns: 2 },
      PROVISIONAL_CONFIG,
    );
    const start: GameState = { ...baseState(withTape.board), hazards: withTape.hazards };

    // Grab on tape blocked
    const grabBlocked = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 2 } },
      PROVISIONAL_CONFIG,
    );
    expect(grabBlocked.state.phase.kind).toBe('IDLE');
    expect(grabBlocked.events.some((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'tape')).toBe(
      true,
    );

    // 2x2 rotation touching tape blocked
    const rotateBlocked = reduce(
      start,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    expect(rotateBlocked.state.phase.kind).toBe('IDLE');
    expect(
      rotateBlocked.events.some((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'tape'),
    ).toBe(true);

    // Normal orthogonal entry blocked without starting timer
    let res = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(res.state.phase.kind).toBe('HOLDING');
    expect(res.events.some((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'tape')).toBe(true);

    // Hover through valid (1,1) onto tape (1,2), release Space -> snaps back to lastValidHoverCell (1,1)
    let hover = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    const anchorOrbId = getOrbAt(hover.state.board, { row: 1, col: 0 })?.id;
    hover = reduce(
      hover.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    hover = reduce(
      hover.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    expect(hover.state.phase.kind).toBe('MOVING');
    if (hover.state.phase.kind === 'MOVING') {
      expect(hover.state.phase.held).toEqual({ row: 1, col: 2 });
      expect(hover.state.phase.lastValidHoverCell).toEqual({ row: 1, col: 1 });
    }
    const released = reduce(
      hover.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(released.events.some((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'tape')).toBe(
      true,
    );
    expect(getOrbAt(released.state.board, { row: 1, col: 1 })?.id).toBe(anchorOrbId);
    expect(sortedIds(released.state.board)).toEqual(baselineIds);

    // Gauge exhaustion on tape snaps back to lastValidHoverCell
    const tightCfg = { ...PROVISIONAL_CONFIG, maxHoverGauge: 2 };
    let deplete = reduce(start, { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } }, tightCfg);
    deplete = reduce(
      deplete.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: true },
      tightCfg,
    );
    deplete = reduce(
      deplete.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: true },
      tightCfg,
    );
    expect(deplete.state.phase.kind).toBe('MOVING');
    if (deplete.state.phase.kind === 'MOVING') {
      expect(deplete.state.phase.isHovering).toBe(false);
      expect(deplete.state.phase.hoverGauge).toBe(0);
      expect(deplete.state.phase.held).toEqual({ row: 1, col: 1 });
    }
    expect(getOrbAt(deplete.state.board, { row: 1, col: 1 })?.id).toBe(anchorOrbId);
    expect(sortedIds(deplete.state.board)).toEqual(baselineIds);

    // Poison anchor + direct hover onto tape + release -> snaps back without swap, still takes 1x poison landing damage
    const poisonedAndTaped = applyHazardSpec(
      withTape.board,
      withTape.hazards,
      { kind: 'poison', coords: [{ row: 1, col: 1 }], remainingTurns: 3, stepDamage: 1 },
      PROVISIONAL_CONFIG,
    );
    const poisonStart: GameState = {
      ...baseState(poisonedAndTaped.board),
      hazards: poisonedAndTaped.hazards,
      player: { hp: 10, maxHp: 120 },
    };
    let pStep = reduce(
      poisonStart,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 0 } },
      PROVISIONAL_CONFIG,
    );
    pStep = reduce(
      pStep.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(pStep.state.player.hp).toBe(9);
    const pAnchorOrbId = getOrbAt(pStep.state.board, { row: 1, col: 1 })?.id;
    pStep = reduce(
      pStep.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    pStep = reduce(
      pStep.state,
      { type: 'MOVE_CURSOR', at: { row: 1, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(pStep.state.player.hp).toBe(8);
    expect(pStep.events.some((e) => e.type === 'POISON_STEPPED' && e.landedFromHover)).toBe(true);
    expect(pStep.events.some((e) => e.type === 'PHASE_LANDED')).toBe(false);
    expect(hasPoisonAt(pStep.state.hazards, { row: 1, col: 1 })).toBe(true);
    expect(getOrbAt(pStep.state.board, { row: 1, col: 1 })?.id).toBe(pAnchorOrbId);
    expect(sortedIds(pStep.state.board)).toEqual(baselineIds);
  });

  it('wire zaps orthogonal moves, transitions immediately to RESOLVING at 0ms, skips hover, checks diagonal walls/corners vs endpoint graze, and honors rotation policy', () => {
    const board = makeCleanBoard();
    const withWire = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'wire',
        edges: [{ a: { row: 0, col: 1 }, b: { row: 0, col: 2 } }],
        remainingTurns: 2,
      },
      PROVISIONAL_CONFIG,
    );
    const start: GameState = { ...baseState(withWire.board), hazards: withWire.hazards };

    // Orthogonal crossing allows swap and deducts wireTimePenaltyMs (1500ms)
    let res = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    res = reduce(
      res.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(res.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(true);
    expect(res.state.phase.kind).toBe('MOVING');
    if (res.state.phase.kind === 'MOVING') {
      expect(res.state.phase.remainingMs).toBe(
        PROVISIONAL_CONFIG.turnDurationMs - PROVISIONAL_CONFIG.wireTimePenaltyMs,
      );
    }

    // Remaining time <= 0 after zap immediately transitions to RESOLVING
    const lowTimerState: GameState = {
      ...start,
      phase: {
        kind: 'MOVING',
        held: { row: 0, col: 1 },
        remainingMs: 1000,
        maxDurationMs: 8000,
        hoverGauge: 4,
        maxHoverGauge: 4,
        isHovering: false,
        hoverAnchor: null,
        lastValidHoverCell: null,
        swapCount: 1,
      },
    };
    const fatalZap = reduce(
      lowTimerState,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(fatalZap.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(true);
    expect(fatalZap.state.phase.kind).toBe('RESOLVING');

    // Space hold hover crosses wire with 0 penalty
    let hover = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    hover = reduce(
      hover.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: true },
      PROVISIONAL_CONFIG,
    );
    expect(hover.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(false);
    hover = reduce(
      hover.state,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 2 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    );
    expect(hover.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(false);
    if (hover.state.phase.kind === 'MOVING') {
      expect(hover.state.phase.remainingMs).toBe(PROVISIONAL_CONFIG.turnDurationMs);
    }

    // Right-click 2x2 rotation obeys provisional wireRotationPolicy: 'allow' (and supports 'block' / 'zap')
    const allowSpin = reduce(
      start,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    expect(allowSpin.events.some((e) => e.type === 'ORB_ROTATED_2X2')).toBe(true);
    expect(allowSpin.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(false);

    const blockSpin = reduce(
      start,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 1 } },
      { ...PROVISIONAL_CONFIG, wireRotationPolicy: 'block' },
    );
    expect(blockSpin.events.some((e) => e.type === 'ACTION_BLOCKED' && e.reason === 'wire')).toBe(
      true,
    );

    const zapSpin = reduce(
      start,
      { type: 'AUX_ROTATE_2X2', anchor: { row: 0, col: 1 } },
      { ...PROVISIONAL_CONFIG, wireRotationPolicy: 'zap' },
    );
    expect(zapSpin.events.some((e) => e.type === 'ORB_ROTATED_2X2')).toBe(true);
    expect(zapSpin.events.some((e) => e.type === 'WIRE_ZAPPED')).toBe(true);

    // Shift diagonal single-wire graze passes; walls & corners zap
    expect(crossesWire(withWire.hazards, { row: 0, col: 1 }, { row: 1, col: 2 }).crossed).toBe(
      false,
    );

    const vWall = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 0 }, b: { row: 0, col: 1 } },
          { a: { row: 1, col: 0 }, b: { row: 1, col: 1 } },
        ],
        remainingTurns: 2,
      },
      PROVISIONAL_CONFIG,
    );
    expect(crossesWire(vWall.hazards, { row: 0, col: 0 }, { row: 1, col: 1 }).crossed).toBe(true);

    const hWall = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 0 }, b: { row: 1, col: 0 } },
          { a: { row: 0, col: 1 }, b: { row: 1, col: 1 } },
        ],
        remainingTurns: 2,
      },
      PROVISIONAL_CONFIG,
    );
    expect(crossesWire(hWall.hazards, { row: 0, col: 0 }, { row: 1, col: 1 }).crossed).toBe(true);

    const exitCorner = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 0 }, b: { row: 0, col: 1 } },
          { a: { row: 0, col: 0 }, b: { row: 1, col: 0 } },
        ],
        remainingTurns: 2,
      },
      PROVISIONAL_CONFIG,
    );
    expect(crossesWire(exitCorner.hazards, { row: 0, col: 0 }, { row: 1, col: 1 }).crossed).toBe(
      true,
    );

    const entryCorner = applyHazardSpec(
      board,
      emptyBoardHazards(),
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 1 }, b: { row: 0, col: 1 } },
          { a: { row: 1, col: 1 }, b: { row: 1, col: 0 } },
        ],
        remainingTurns: 2,
      },
      PROVISIONAL_CONFIG,
    );
    expect(crossesWire(entryCorner.hazards, { row: 0, col: 0 }, { row: 1, col: 1 }).crossed).toBe(
      true,
    );
  });

  it('ENEMY_DELAY freezes attack counter and telegraphs; HAZARD_PAUSE lets attacks hit while freezing telegraphs', () => {
    // 1. ENEMY_DELAY (slot 0 in 'control' party preset, 2T)
    const delayStart = createInitialState(PROVISIONAL_CONFIG, 88, 'tape_wire', 'control');
    expect(focusEnemy(delayStart).turnCounter).toBe(2);
    expect(delayStart.telegraphedHazards).toHaveLength(1);
    const startHp = delayStart.player.hp;

    const delayed = reduce(
      delayStart,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 },
      PROVISIONAL_CONFIG,
    );
    expect(focusEnemy(delayed.state).delayTurns).toBe(2);
    expect(delayed.events.some((e) => e.type === 'ENEMY_DELAYED')).toBe(true);

    // Turn 1 delayed: counter stays 2, no attack, telegraph stays pending
    const afterDelay1 = finishOneTurnNoCombo(delayed.state);
    expect(focusEnemy(afterDelay1.state).turnCounter).toBe(2);
    expect(focusEnemy(afterDelay1.state).delayTurns).toBe(1);
    expect(afterDelay1.state.player.hp).toBe(startHp);
    expect(afterDelay1.state.telegraphedHazards).toHaveLength(1);
    expect(afterDelay1.events.some((e) => e.type === 'HAZARD_APPLIED')).toBe(false);

    // Turn 2 delayed: still frozen, delayTurns hits 0
    const afterDelay2 = finishOneTurnNoCombo(afterDelay1.state);
    expect(focusEnemy(afterDelay2.state).turnCounter).toBe(2);
    expect(focusEnemy(afterDelay2.state).delayTurns).toBe(0);
    expect(afterDelay2.state.player.hp).toBe(startHp);
    expect(afterDelay2.state.telegraphedHazards).toHaveLength(1);
    expect(afterDelay2.events.some((e) => e.type === 'HAZARD_APPLIED')).toBe(false);

    // Turn 3 normal: counter ticks 2 -> 1 AND telegraph materializes
    const afterResume = finishOneTurnNoCombo(afterDelay2.state);
    expect(focusEnemy(afterResume.state).turnCounter).toBe(1);
    expect(afterResume.events.some((e) => e.type === 'HAZARD_APPLIED')).toBe(true);

    // 2. HAZARD_PAUSE (slot 1 in 'control' party preset, 1T)
    const pauseBase = createInitialState(PROVISIONAL_CONFIG, 91, 'tape_wire', 'control');
    const imminentEnemy: GameState = {
      ...pauseBase,
      encounter: updateTarget(pauseBase, { turnCounter: 1 }),
    };
    const paused = reduce(
      imminentEnemy,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 1 },
      PROVISIONAL_CONFIG,
    );
    expect(paused.events.some((e) => e.type === 'HAZARD_PAUSED')).toBe(true);

    const afterPauseTurn = finishOneTurnNoCombo(paused.state);
    // Enemy attack DID execute
    expect(afterPauseTurn.state.player.hp).toBeLessThan(pauseBase.player.hp);
    expect(afterPauseTurn.events.some((e) => e.type === 'ENEMY_ATTACKED')).toBe(true);
    // Telegraph did NOT materialize and no new telegraph was enqueued
    expect(afterPauseTurn.events.some((e) => e.type === 'HAZARD_APPLIED')).toBe(false);
    expect(afterPauseTurn.events.some((e) => e.type === 'HAZARD_TELEGRAPHED')).toBe(false);
    expect(afterPauseTurn.state.telegraphedHazards).toHaveLength(1);
    // Buff expired after 1T
    expect(afterPauseTurn.state.activeBuffs.some((b) => b.kind === 'HAZARD_PAUSE')).toBe(false);

    // Existing tape/wire stay coordinate-fixed and decay cleanly on turn end
    expect(getTapeAt(imminentEnemy.hazards, { row: 2, col: 2 })?.remainingTurns).toBe(3);
    expect(getTapeAt(afterPauseTurn.state.hazards, { row: 2, col: 2 })?.remainingTurns).toBe(2);
    expect(
      getWireAt(imminentEnemy.hazards, { row: 0, col: 1 }, { row: 0, col: 2 })?.remainingTurns,
    ).toBe(3);
    expect(
      getWireAt(afterPauseTurn.state.hazards, { row: 0, col: 1 }, { row: 0, col: 2 })
        ?.remainingTurns,
    ).toBe(2);
  });
});

it('P4a board pause allows the hit, then delay freezes exactly two charge and warning turns', () => {
  const initial = createInitialState(PROVISIONAL_CONFIG, 88, bossOpener('hard'), 'control');
  const cast = (state: GameState, slotIndex: number) =>
    reduce(state, { type: 'TRIGGER_SKILL_SLOT', slotIndex }, PROVISIONAL_CONFIG).state;
  const paused = finishOneTurnNoCombo(cast(initial, 1));
  expect(paused.state.player.hp).toBe(102);
  expect(focusEnemy(paused.state)).toMatchObject({
    gimmicks: [],
    attackCycle: { stage: 'charge' },
    turnCounter: 2,
  });
  const frozen = cast(paused.state, 0);
  expect(nextAttack(focusEnemy(frozen))).toMatchObject({ turns: 4, rawDamage: 108 });
  const delayed = finishOneTurnNoCombo(frozen);
  const last = finishOneTurnNoCombo(delayed.state);
  for (const { state } of [paused, delayed, last]) {
    expect(state.telegraphedHazards).toEqual(initial.telegraphedHazards);
    expect(focusEnemy(state).turnCounter).toBe(2);
  }
  const resumed = finishOneTurnNoCombo(last.state);
  expect(resumed.state.hazards.cloudByCell['2,5']?.remainingTurns).toBe(2);
  expect(focusEnemy(resumed.state).turnCounter).toBe(1);
  const secondPause = cast(resumed.state, 1);
  expect(secondPause.activeBuffs.some((b) => b.kind === 'HAZARD_PAUSE')).toBe(true);
  expect(finishOneTurnNoCombo(secondPause).events).toContainEqual(
    expect.objectContaining({ type: 'ENEMY_ATTACKED', action: 'heavy', damage: 108 }),
  );
});

it('P4b delay splits the bosses, never renews guard and stops the second hit after lethal', () => {
  const c = PROVISIONAL_CONFIG;
  const initial = createInitialState(c, 88, twinOpener('hard'), 'control');
  const cast = (state: GameState, slotIndex: number) =>
    reduce(state, { type: 'TRIGGER_SKILL_SLOT', slotIndex }, c).state;
  const first = finishOneTurnNoCombo(cast(initial, 1)).state;
  expect(first.player.hp).toBe(102);
  expect(first.telegraphedHazards).toEqual(initial.telegraphedHazards);
  const delayed = cast(first, 0);
  expect(twinForecast(delayed.encounter, c, delayed)).toMatchObject([
    { turn: 3, damage: 92, hpAfter: 10 },
    { turn: 5, damage: 16, hpAfter: 0, stoppedEarly: true },
  ]);
  const second = finishOneTurnNoCombo(delayed).state;
  expect(second.hazards.cloudByCell['2,5']?.remainingTurns).toBe(3);
  expect(second.telegraphedHazards).toMatchObject([{ ownerId: 'bulwark', turnsUntilApply: 3 }]);
  const third = finishOneTurnNoCombo(second).state;
  expect(third.player.hp).toBe(10);
  expect(focusEnemy(third)).toMatchObject({ allyGuard: null, turnCounter: 2, delayTurns: 0 });
  const fourth = finishOneTurnNoCombo(third).state;
  const final = finishOneTurnNoCombo(fourth);
  expect(final.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toMatchObject([
    { enemyId: 'bulwark', damage: 16, playerHp: 0 },
  ]);
  expect(final.state.phase.kind).toBe('DEFEAT');
});

it('P3c keeps delay on the caster after retargeting, while shared pause only stops both queues', () => {
  const initial = createInitialState(PROVISIONAL_CONFIG, 88, GIMMICK_OPENER, 'control');
  const cast = (state: GameState, slotIndex: number) =>
    reduce(state, { type: 'TRIGGER_SKILL_SLOT', slotIndex }, PROVISIONAL_CONFIG).state;
  const targeted = reduce(
    cast(initial, 0),
    { type: 'SELECT_TARGET', enemyId: 'grove' },
    PROVISIONAL_CONFIG,
  );
  const first = finishOneTurnNoCombo(targeted.state);
  const second = finishOneTurnNoCombo(first.state);
  expect(second.state.encounter.targetId).toBe('grove');
  expect(second.state.encounter.enemies).toMatchObject([
    { delayTurns: 0, gimmicks: [], hazardScriptCursor: 0 },
    { delayTurns: 0, gimmicks: [], hazardScriptCursor: 1 },
  ]);
  expect(second.state.telegraphedHazards).toMatchObject([
    { ownerId: 'ember', turnsUntilApply: 1, hazard: { kind: 'cloud' } },
    { ownerId: 'grove', turnsUntilApply: 1, hazard: { kind: 'dark' } },
  ]);
  expect(second.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toMatchObject([
    { enemyId: 'grove' },
  ]);
  const resumed = finishOneTurnNoCombo(second.state);
  expect(resumed.events.filter((e) => e.type === 'HAZARD_APPLIED').map((e) => e.enemyId)).toEqual([
    'ember',
    'grove',
  ]);
  const paused = finishOneTurnNoCombo(cast(resumed.state, 1));
  expect(paused.state.telegraphedHazards).toEqual(resumed.state.telegraphedHazards);
  expect(paused.state.hazards.cloudByCell['2,5']?.remainingTurns).toBe(3);
  expect(paused.events.filter((e) => e.type === 'ENEMY_ATTACKED').map((e) => e.enemyId)).toEqual([
    'ember',
    'grove',
  ]);
});

it('P3c transitions a non-target without freezing the other caster or double-aging the board', () => {
  const [left, right] = GIMMICK_OPENER.enemies;
  if (!right) throw new Error('Expected a pair');
  const initial = createInitialState(PROVISIONAL_CONFIG, 88, {
    victory: 'defeat_all',
    enemies: [
      left,
      {
        ...right,
        preset: {
          ...right.preset,
          initialTelegraphs: [],
          initialHazards: [{ kind: 'tape', coords: [{ row: 4, col: 5 }], remainingTurns: 2 }],
          phaseTransition: {
            id: 'shield',
            hpRatioThreshold: 1,
            gimmicksReplace: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 }],
            hazardSpecs: [{ kind: 'cloud', coords: [{ row: 4, col: 4 }], remainingTurns: 2 }],
            telegraphSpecs: [
              {
                id: 'shift',
                turnsUntilApply: 1,
                hazard: { kind: 'lock', coords: [{ row: 1, col: 1 }] },
              },
            ],
          },
        },
      },
    ],
  });
  const { state, events } = finishOneTurnNoCombo(initial);
  expect(state.encounter.targetId).toBe('ember');
  expect(state.encounter.enemies).toMatchObject([
    { gimmicks: [{ remainingTurns: 1 }], hazardScriptCursor: 1 },
    { gimmicks: [{ remainingTurns: 2 }], hazardScriptCursor: 0 },
  ]);
  expect(events.filter((e) => e.type === 'HAZARD_APPLIED').map((e) => e.enemyId)).toEqual([
    'grove',
    'ember',
  ]);
  expect(
    state.telegraphedHazards.map((t) => [t.ownerId, t.hazard.kind, t.turnsUntilApply]),
  ).toEqual([
    ['grove', 'lock', 1],
    ['ember', 'poison', 1],
  ]);
  expect(state.hazards.tapeByCell['4,5']?.remainingTurns).toBe(1);
  expect(state.hazards.cloudByCell['4,4']?.remainingTurns).toBe(2);
  expect(state.hazards.cloudByCell['2,5']?.remainingTurns).toBe(4);
});

describe('orthogonal-only movement without Shift', () => {
  it('ignores a diagonal MOVE_CURSOR unless diagonalLock is held, and ignores orthogonal steps while it is held', () => {
    const base = baseState(makeCleanBoard());
    const grabbed = reduce(
      base,
      { type: 'GRAB_OR_RELEASE', at: { row: 2, col: 2 } },
      PROVISIONAL_CONFIG,
    );
    const diagonalWithoutShift = reduce(
      grabbed.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 3 },
        diagonalLock: false,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(diagonalWithoutShift.state).toBe(grabbed.state);
    expect(diagonalWithoutShift.events).toEqual([]);

    const orthogonalWithShift = reduce(
      grabbed.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 2, col: 3 },
        diagonalLock: true,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(orthogonalWithShift.state).toBe(grabbed.state);

    const diagonalWithShift = reduce(
      grabbed.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 3 },
        diagonalLock: true,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(diagonalWithShift.state.phase.kind).toBe('MOVING');
    expect(
      diagonalWithShift.events.some(
        (e) => e.type === 'ORB_SWAPPED' && e.to.row === 1 && e.to.col === 3,
      ),
    ).toBe(true);
  });
});
