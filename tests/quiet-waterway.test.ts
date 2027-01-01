import { expect, it } from 'vitest';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { getOrbAt } from '../src/domain/board';
import { hasCloudAt } from '../src/domain/hazards';
import { buildFloorBattleConfig, reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import { chooseDrag } from '../src/sim/campaign/moves';
import { replay } from './replay-opener';

it('keeps a single exit, one investment and three short service stops after the spire', () => {
  for (const level of ['easy', 'normal', 'hard'] as const) {
    const { run } = beginRun(level, 4242);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([40]);
    const zone = run.floors.slice(30);
    expect(zone.map((f) => f.encounter?.enemies.length)).toEqual([1, 1, 3, 1, 1, 1, 1, 2, 1, 1]);
    expect(zone.filter((f) => f.interFloorHealRatio === 0.5).map((f) => f.floorNumber)).toEqual([
      31, 35, 39,
    ]);
    expect(zone.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([34]);
    expect(zone[3]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(zone[9]?.reward.kind).toBe('evolve_choice');
    for (const floor of zone) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 4, backdrop: 'waterway' });
      for (const { preset } of floor.encounter?.enemies ?? []) {
        if (level === 'easy') {
          expect(preset).toMatchObject({ initialHazards: [], initialTelegraphs: [], gimmicks: [] });
          if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
        }
      }
    }
  }
});

// Reproduce the active 4242 party without simulating the previous 30 floors.
const { run, state } = beginRun('normal', 4242);
const at = (i: number) => ({ row: Math.floor(i / 6), col: i % 6 });
function scout(floor: number, qWait = 0) {
  return {
    ...state,
    floorIndex: floor - 1,
    unitCooldowns: { ...state.unitCooldowns, 'proto-fire-painter': qWait },
    runModifiers: { ...state.runModifiers, atkBonusRate: floor > 34 ? 1.1 : 1 },
    evolvedUnits: {
      'proto-fire-painter': 'A',
      'proto-chrono-walker': 'A',
      'proto-abyss-breaker': 'A',
      'proto-radiant-guard': 'A',
    } as const,
  };
}

it('gives three distinct results on 32F for the same drag, hover and brush route', () => {
  const path = [2, 8, 14, 15, 16];
  for (const mode of ['walk', 'hover', 'brush'] as const) {
    const b = replay(run, scout(32));
    if (mode === 'brush') b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    b.send({ type: 'GRAB_OR_RELEASE', at: at(2) });
    for (const i of path.slice(1)) {
      b.send({ type: 'MOVE_CURSOR', at: at(i), diagonalLock: false, phaseHover: mode === 'hover' });
      b.send({ type: 'TICK', dtMs: 500 });
    }
    if (mode === 'hover')
      b.send({ type: 'MOVE_CURSOR', at: at(16), diagonalLock: false, phaseHover: false });
    b.send({ type: 'GRAB_OR_RELEASE', at: at(16) });
    const turn = b.settle();
    expect(turn.player.hp).toBe(mode === 'walk' ? 116 : 120);
    expect(turn.lastDamageDealt).toBe({ walk: 0, hover: 1915, brush: 3351 }[mode]);
    expect(b.events.filter((e) => e.type === 'HAZARD_CLEANSED')).toHaveLength(
      mode === 'brush' ? 1 : 0,
    );
    expect(b.events.filter((e) => e.type === 'PHASE_LANDED')).toHaveLength(
      mode === 'hover' ? 1 : 0,
    );
  }
});

it('keeps 36F clouds fixed and never observes a concealed color to choose a path, even with a brush', () => {
  const b = replay(run, scout(36));
  b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  const { board, hazards } = b.battle;
  const masked = {
    ...board,
    cells: board.cells.map((cells, row) =>
      cells.map((orb, col) =>
        hasCloudAt(hazards, { row, col })
          ? {
              ...orb,
              get color(): never {
                throw new Error('Hidden waterway color');
              },
            }
          : orb,
      ),
    ),
  };
  const config = buildFloorBattleConfig(b.scout, run, game);
  for (const profile of ['ONE_SWAP', 'ENTRY', 'PUZZLE', 'TACTICAL'] as const) {
    expect(chooseDrag({ ...b.battle, board: masked }, config, profile)).toEqual(
      chooseDrag(b.battle, config, profile),
    );
  }
  b.release(8, 7);
  expect(getOrbAt(b.battle.board, at(7))?.id).toBe(getOrbAt(board, at(8))?.id);
  expect(hasCloudAt(b.battle.hazards, at(8))).toBe(true);
  expect(hasCloudAt(b.battle.hazards, at(7))).toBe(false);
});

it('can spend 15 HP after 37F to paint before the 38F lock, or keep the HP instead', () => {
  const b = replay(run, scout(37, 1));
  b.turnAt(750, 14, 15, 21, 27);
  b.turnAt(750, 2, 1, 7, 13, 19, 20, 14);
  b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  b.turnAt(750, 26, 20, 19, 18);
  expect(b.state).toMatchObject({ phase: 'BONUS_REWARD', playerHp: 105 });
  for (const bonusId of ['recover', 'service']) {
    const serviced = bonusId === 'service';
    const next = reduceRun(b.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
    expect(next.playerHp).toBe(serviced ? 105 : 120);
    expect(next.unitCooldowns['proto-fire-painter']).toBe(serviced ? 1 : 2);
    const pair = replay(run, next);
    pair.turn(7, 6);
    pair.send({ type: 'SELECT_TARGET', enemyId: 'inlet-b' });
    pair.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    const result = pair.turn(5, 4, 3);
    expect(result.encounter.enemies[1]?.hp).toBe(serviced ? 0 : 3550);
    expect(result.player.hp).toBe(serviced ? 82 : 88);
    expect(result.board.cells.flat().filter((o) => o.lockHp)).toHaveLength(serviced ? 0 : 2);
  }
});

it('settles the 40F warning after healing, then opens the same two turns with or without R', () => {
  for (const guard of [false, true]) {
    const b = replay(run, scout(40, 1));
    b.turn(14, 8);
    b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
    const charged = b.turn(6, 12);
    expect(charged.player.hp).toBe(103);
    expect(charged.encounter.enemies[0]?.attackCycle).toMatchObject({
      stage: 'charge',
      heavyDamage: 78,
    });
    if (guard) b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
    const result = b.turn(26, 20, 14);
    expect(b.events.filter((e) => e.type === 'ENEMY_ATTACKED').at(-1)).toMatchObject({
      action: 'heavy',
      rawDamage: 78,
      damage: guard ? 43 : 78,
    });
    expect(result.player.hp).toBe(guard ? 77 : 25);
    expect(result.encounter.enemies[0]?.attackCycle).toMatchObject({
      stage: 'opening',
      openingTurns: 2,
    });
  }
});
