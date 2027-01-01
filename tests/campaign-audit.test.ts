import { expect, it } from 'vitest';
import { buildRunRoute, DEFAULT_RUN_ROUTE } from '../src/config/run-routes';
import { buildFloorBattleConfig } from '../src/domain/run/run-reducer';
import { auditRun, game } from '../src/sim/campaign/campaign';
import { chooseDrag } from '../src/sim/campaign/moves';
import { chooseSkill } from '../src/sim/campaign/choices';
import { summarize } from '../src/sim/campaign/report';
import { replay } from './replay-opener';

it('can choose a drag and a skill without reading the refill stream', () => {
  const route = buildRunRoute(DEFAULT_RUN_ROUTE, 'hard', game.enemyPresets);
  const { scout, battle } = replay(route);
  const config = buildFloorBattleConfig(scout, route, game);
  const visible = {
    ...battle,
    get rngState(): never {
      throw new Error('Unrevealed refill');
    },
  };
  for (const profile of ['ONE_SWAP', 'ENTRY', 'PUZZLE', 'TACTICAL'] as const) {
    const move = chooseDrag(visible, config, profile);
    expect(move).toEqual(chooseDrag(battle, config, profile));
    const skill = chooseSkill(visible, config, profile, move.foundGoal);
    if (profile === 'ONE_SWAP') {
      expect(skill).toBeNull();
      expect(move.intents.filter((i) => i.type === 'MOVE_CURSOR')).toHaveLength(1);
    }
  }
});

it('matches the manual opener, carries real rewards across 10F and finishes after the last evolution', () => {
  const route = buildRunRoute(DEFAULT_RUN_ROUTE, 'easy', game.enemyPresets);
  const check = replay(route);
  const first = check.turn(7, 8);
  const run = auditRun('easy', 4242, 'ENTRY');
  expect(run.floors[0]?.turns).toMatchObject([
    {
      path: [7, 8],
      skill: null,
      direct: ['wood', 'fire'],
      skyfall: 0,
      bonus: 0,
      damage: first.lastDamageDealt,
      withoutTemper: first.lastDamageDealt,
      hpAfter: first.player.hp,
    },
  ]);
  expect(run.floors[0]?.pick).toMatchObject({
    type: 'PICK_DRAFT_UNIT',
    unitId: check.state.pendingDraftUnitIds[0],
  });
  expect(run.floors[9]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[10]?.hpIn).toBe(run.floors[9]?.hpOut);
  expect(run.floors).toHaveLength(70);
  expect(run.floors[19]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[20]?.hpIn).toBe(run.floors[19]?.hpOut);
  expect(run.floors[29]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[30]?.hpIn).toBe(run.floors[29]?.hpOut);
  expect(run.floors[39]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[40]?.hpIn).toBe(run.floors[39]?.hpOut);
  expect(run.floors[49]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[50]?.hpIn).toBe(run.floors[49]?.hpOut);
  expect(run.floors[59]?.pick?.type).toBe('PICK_EVOLUTION');
  expect(run.floors[60]?.hpIn).toBe(run.floors[59]?.hpOut);
  expect(run.floors.at(-1)).toMatchObject({
    floor: 70,
    atkBonusRate: 1.4,
    floorHeal: 0,
    pick: { type: 'PICK_EVOLUTION' },
  });
  expect(run.outcome).toBe('RUN_VICTORY');
});

it('counts only arrivals after a loss, separating damage scheduled from HP actually lost', () => {
  const lost = auditRun('hard', 4242, 'ENTRY');
  const later = auditRun('hard', 2027, 'ENTRY');
  const last = lost.floors.at(-1)?.turns.at(-1);
  expect(last).toMatchObject({ hp: 76, heal: 0, forecastRaw: 108, lost: 76, hpAfter: 0 });
  const summary = summarize([lost, later]);
  expect(summary.byFloor.find((f) => f.floor === 10)).toMatchObject({
    reached: 2,
    defeat: 1,
    limit: 0,
  });
  expect(summary.byFloor.find((f) => f.floor === 11)?.reached).toBe(1);
  expect(summary.byFloor.some((f) => f.floor === 16)).toBe(false);
});
