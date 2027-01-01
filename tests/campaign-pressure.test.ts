import { expect, it } from 'vitest';
import { beginEngineAudit, playFloor } from '../src/sim/campaign/campaign';
import { replay } from './replay-opener';

it('hard 2027 rewards early focus or a timely heal without a recruited unit or W/E/R', () => {
  const { run, state } = beginEngineAudit('hard', 2027);
  let scout = state;
  for (let floor = 1; floor < 20; floor++) {
    scout = playFloor(scout, run, 'PUZZLE').next;
  }
  expect(scout).toMatchObject({
    phase: 'SCOUT',
    floorIndex: 19,
    activeUnitIds: state.activeUnitIds,
  });
  const aim = { type: 'SELECT_TARGET', enemyId: 'overload-b' } as const;
  const paint = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } as const;
  function open(focus: boolean) {
    const battle = replay(run, scout);
    if (focus) battle.send(aim);
    battle.send(paint);
    battle.turnAt(750, 8, 9);
    expect(battle.turnAt(750, 2, 3).player.hp).toBe(100);
    return battle;
  }

  // Even two fire groups and killing the relay no longer cover the full strike.
  const late = open(false);
  late.turnAt(750, 7, 13, 19, 20, 26, 27, 28, 22, 16);
  expect(late.battle.encounter.enemies[0]?.hp).toBe(0);
  expect(late.state.phase).toBe('RUN_DEFEAT');

  // Same first two turns, three swaps to make hearts and fire. Finish in the next cycle.
  const heal = open(false);
  expect(heal.turnAt(750, 11, 10, 9, 3).player.hp).toBe(2);
  heal.turnAt(500, 13, 19, 18, 12, 6, 7, 1);
  heal.send(paint);
  heal.turnAt(500, 24, 25, 26, 27, 28, 29, 23, 22, 21, 15, 14, 13, 12);
  heal.turnAt(750, 16, 15, 14, 13, 19, 18, 12, 13, 14, 20, 19);
  expect(heal.state).toMatchObject({ phase: 'EVOLVE_REWARD', playerHp: 12 });

  // Same cells and refill, including one Shift diagonal at 23→16. Only target timing changes.
  const strike = [24, 25, 26, 27, 28, 29, 23, 16, 15, 14, 13, 12, 6] as const;
  const switchLate = open(false);
  switchLate.send(aim);
  switchLate.turnAt(400, ...strike);
  expect(switchLate.state.phase).toBe('RUN_DEFEAT');
  const focus = open(true);
  expect(focus.turnAt(400, ...strike).player.hp).toBe(84);
  expect(focus.battle.encounter.enemies[1]?.hp).toBe(0);
  focus.turnAt(750, 19, 20, 14, 8, 9);
  expect(focus.state).toMatchObject({ phase: 'EVOLVE_REWARD', playerHp: 102 });
});
