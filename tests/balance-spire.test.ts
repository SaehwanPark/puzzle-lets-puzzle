import { expect, it } from 'vitest';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { phaseWarning } from '../src/adapters/svelte/formatters';
import { encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS } from '../src/config/player-settings';
import { campaignThroughEngineRoom, campaignThroughSpire } from '../src/config/run-routes';
import { buildFloorBattleConfig, reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import { chooseDrag } from '../src/sim/campaign/moves';
import { replay } from './replay-opener';

it('moves only the old exit, spends one growth choice and leaves Easy free of board and defense checks', () => {
  for (const level of ['easy', 'normal', 'hard'] as const) {
    const { run, state } = beginRun(level, 4242);
    const old = campaignThroughEngineRoom(level);
    // The config field covers the rules, units and entire old layout, including its exit.
    const rules = { ...DEFAULT_PLAYER_SETTINGS, difficulty: level };
    const fingerprint = JSON.parse(encodeCheckpoint(state, rules, old, 'config')).config;
    expect(fingerprint).toBe({ easy: 1500470170, normal: 4711174, hard: 1264968515 }[level]);
    expect(run.floors.slice(0, 19)).toEqual(old.floors.slice(0, 19));
    expect({ ...run.floors[19], exit: 'checkpoint' }).toEqual(old.floors[19]);
    const spire = campaignThroughSpire(level);
    const hash = JSON.parse(encodeCheckpoint(state, rules, spire, 'config')).config;
    expect(hash).toBe({ easy: 1042602237, normal: 1943692230, hard: 1965460658 }[level]);
    expect(run.floors.slice(0, 29)).toEqual(spire.floors.slice(0, 29));
    expect({ ...run.floors[29], exit: 'checkpoint' }).toEqual(spire.floors[29]);
    const zone = run.floors.slice(20, 30);
    expect(zone.map((f) => f.encounter?.enemies.length)).toEqual([1, 1, 2, 1, 1, 1, 2, 1, 1, 1]);
    expect(
      zone
        .filter((f) => f.reward.kind === 'bonus_choice' && !f.serviceOffer)
        .map((f) => f.floorNumber),
    ).toEqual([25]);
    expect(
      zone
        .filter((f) => f.reward.kind === 'bonus_choice' && f.serviceOffer)
        .map((f) => f.floorNumber),
    ).toEqual([22, 24, 27, 29]);
    expect(zone[5]?.interFloorHealRatio).toBe(0.5);
    for (const floor of zone) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 3, backdrop: 'spire' });
      if (level === 'easy')
        for (const { preset } of floor.encounter?.enemies ?? []) {
          expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
          expect(preset.phaseTransition?.gimmicksReplace ?? []).toEqual([]);
          if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
        }
    }
  }
});

// Isolate the observed 4242 PUZZLE party and upgrades. No other unit enters the fight.
function opener(level: 'normal' | 'hard', floor: number, hp = 120, qWait = 0) {
  const { run, state } = beginRun(level, 4242);
  const scout = {
    ...state,
    floorIndex: floor - 1,
    playerHp: hp,
    runModifiers: { ...state.runModifiers, atkBonusRate: floor > 25 ? 1 : 0.9 },
    unitCooldowns: { ...state.unitCooldowns, 'proto-fire-painter': qWait },
    evolvedUnits: {
      'proto-fire-painter': 'A',
      'proto-abyss-breaker': 'A',
      'proto-radiant-guard': 'A',
    } as const,
  };
  return { run, fight: replay(run, scout) };
}

const skill = (slotIndex: number) => ({ type: 'TRIGGER_SKILL_SLOT', slotIndex }) as const;

it('does not score covered colors on 24F but lets the actual cross cleanse surviving drops', () => {
  const { run, fight } = opener('normal', 24);
  const cfg = buildFloorBattleConfig(fight.scout, run, game);
  fight.send(skill(0));
  const board = fight.battle.board;
  const masked = {
    ...board,
    cells: board.cells.map((row) =>
      row.map((orb) =>
        orb.blindTurns
          ? {
              ...orb,
              get color(): never {
                throw new Error('Hidden color');
              },
            }
          : orb,
      ),
    ),
  };
  expect(masked.cells.flat().filter((o) => o.blindTurns)).toHaveLength(2);
  expect(chooseDrag({ ...fight.battle, board: masked }, cfg, 'PUZZLE')).toEqual(
    chooseDrag(fight.battle, cfg, 'PUZZLE'),
  );
  fight.release(15, 16, 10, 16, 17, 16, 22, 28);
  for (let i = 0; i < 50 && fight.state.phase === 'BATTLE'; i++)
    fight.send({ type: 'TICK', dtMs: 250 });
  expect(fight.events).toContainEqual({
    type: 'DARK_CLEANSED_BY_CROSS',
    crossCount: 1,
    reducedTurns: 3,
    cleansedOrbCount: 1,
  });
  expect(fight.state).toMatchObject({ phase: 'SCOUT', floorIndex: 24 });
});

it('offers a real recovery/charge trade at 24F before the first heavy and never grants both', () => {
  const { run, fight } = opener('hard', 24, 120, 2);
  fight.turnAt(750, 0, 6, 12, 13, 14, 8, 9, 10, 4);
  fight.turnAt(750, 0, 6);
  fight.send(skill(0));
  fight.turnAt(750, 0, 6, 12, 18, 19, 20, 21, 27);
  expect(fight.state).toMatchObject({
    phase: 'BONUS_REWARD',
    playerHp: 101,
    lastFloorHealAmount: 0,
  });
  const choose = (bonusId: string) =>
    reduceRun(fight.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
  const healed = choose('recover');
  const serviced = choose('service');
  expect(healed).toMatchObject({ playerHp: 120, unitCooldowns: { 'proto-fire-painter': 2 } });
  expect(serviced).toMatchObject({ playerHp: 101, unitCooldowns: { 'proto-fire-painter': 1 } });
  const boss = replay(run, serviced);
  boss.turnAt(750, 14, 15, 9, 3, 2, 1, 7);
  boss.send(skill(0));
  expect(boss.turnAt(750, 7, 1, 2, 3, 4).lastDamageDealt).toBe(1936);
  boss.send(skill(3));
  expect(boss.turnAt(750, 3, 2, 8, 14, 20, 19, 13)).toMatchObject({
    player: { hp: 42 },
    encounter: { enemies: [{ hp: 10511, attackCycle: { stage: 'opening' } }] },
  });
});

it('changes the 30F defense once without resetting the heavy and permits a timed response', () => {
  function charge(level: 'normal' | 'hard') {
    const { fight } = opener(level, 30, level === 'normal' ? 120 : 102);
    fight.send(skill(0));
    fight.turnAt(750, 12, 18, 19, 13, 7, 8, 2, 3, 9);
    fight.turnAt(750, 1, 7, 8);
    return fight;
  }
  for (const counter of [false, true]) {
    const boss = charge('normal');
    const enemy = boss.battle.encounter.enemies[0];
    if (!enemy?.phaseTransition) throw new Error('Missing boss phase');
    expect(phaseWarning(enemy.phaseTransition)).toContain('50% 암 전환');
    expect(enemy).toMatchObject({
      hp: 5185,
      attr: 'dark',
      gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
      attackCycle: { stage: 'charge' },
    });
    boss.send(skill(0));
    if (counter) boss.send(skill(2));
    const after = boss.turnAt(750, 1, 7, 13);
    expect(after).toMatchObject({
      player: { hp: 26 },
      encounter: {
        enemies: [
          {
            attr: 'dark',
            hp: counter ? 3392 : 6978,
            gimmicks: [],
            attackCycle: { stage: 'opening' },
          },
        ],
      },
    });
    expect(boss.events.filter((e) => e.type === 'ENEMY_PHASE_CHANGED')).toHaveLength(1);
  }
  const attack = charge('hard');
  attack.send(skill(0));
  expect(attack.turnAt(750, 1, 7, 13).player.hp).toBe(0);
  const guard = charge('hard');
  guard.send(skill(3));
  expect(guard.turnAt(750, 1, 7, 13).player.hp).toBe(55);
  expect(guard.turnAt(750, 12, 18, 24).encounter.enemies[0]?.hp).toBe(15037);
  // Keep the starter party. The second heavy overlaps the last turn of fire absorption.
  guard.send(skill(0));
  expect(guard.turnAt(750, 0, 6, 7, 13, 19, 25).encounter.enemies[0]).toMatchObject({
    hp: 10093,
    attr: 'dark',
    gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 }],
  });
  guard.send(skill(2));
  guard.turnAt(750, 26, 20, 14, 8, 9, 10);
  guard.send(skill(3));
  expect(guard.turnAt(750, 9, 15).player.hp).toBe(53);
  guard.send(skill(0));
  guard.turnAt(750, 15, 21, 27, 26, 25, 24, 18);
  expect(guard.state).toMatchObject({
    phase: 'EVOLVE_REWARD',
    playerHp: 83,
    lastFloorHealAmount: 30,
    battle: { player: { hp: 53 } },
  });
  const final = { type: 'PICK_EVOLUTION', unitId: 'proto-chrono-walker', branch: 'A' } as const;
  guard.dispatch(final);
  guard.dispatch(final);
  expect(guard.state).toMatchObject({ phase: 'SCOUT', floorIndex: 30, playerHp: 83 });
  expect(guard.events.filter((e) => e.type === 'UNIT_EVOLVED')).toHaveLength(1);
  expect(guard.events.some((e) => e.type === 'RUN_WON')).toBe(false);
});
