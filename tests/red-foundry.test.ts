import { expect, it } from 'vitest';
import { liveGuard } from '../src/adapters/three25d/galleryMotion';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughWaterway } from '../src/config/run-routes';
import { reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import { replay } from './replay-opener';

it('extends all three 25d308e layouts with one investment and no new final mechanic', () => {
  const published = { easy: 3585330066, normal: 3732166462, hard: 1122149814 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { run, state } = beginRun(difficulty, 4242);
    const prior = campaignThroughWaterway(difficulty);
    const priorConfig = encodeCheckpoint(state, { ...settings, difficulty }, prior, 'layout');
    expect(JSON.parse(priorConfig).config).toBe(published[difficulty]);
    expect(
      run.floors.slice(0, 40).map((f) => (f.floorNumber === 40 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(prior.floors);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([50]);
    const zone = run.floors.slice(40);
    expect(zone.map((f) => f.encounter?.enemies.length)).toEqual([1, 2, 1, 1, 1, 1, 2, 1, 1, 2]);
    expect(zone.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([45]);
    expect(zone[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(zone[9]?.reward.kind).toBe('evolve_choice');
    for (const floor of zone) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 5, backdrop: 'foundry' });
      for (const { preset } of floor.encounter?.enemies ?? []) {
        if (difficulty === 'easy' || floor.floorNumber === 50) {
          expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
        }
        if (difficulty === 'easy' && preset.attackCycle)
          expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
      }
    }
  }
});

// Only the actual four active A branches and relevant waits of normal 4242.
// Full progression, roster and the published checkpoint are covered separately.
const { run, state } = beginRun('normal', 4242);
function scout(floor: number, qWait = 0) {
  return {
    ...state,
    floorIndex: floor - 1,
    playerHp: floor === 46 ? 95 : 120,
    unitCooldowns: {
      ...state.unitCooldowns,
      'proto-fire-painter': qWait,
      'proto-radiant-guard': floor === 46 ? 3 : 0,
    },
    runModifiers: { ...state.runModifiers, atkBonusRate: floor > 45 ? 1.2 : 1.1 },
    evolvedUnits: {
      'proto-fire-painter': 'A',
      'proto-chrono-walker': 'A',
      'proto-abyss-breaker': 'A',
      'proto-radiant-guard': 'A',
    } as const,
  };
}
const brush = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } as const;

it('lets one more stroke change 42F focus into an all-target hit without a skyfall', () => {
  for (const spread of [false, true]) {
    const b = replay(run, scout(42));
    b.send(brush);
    b.release(11, 10, 9, ...(spread ? [8] : []));
    const phase = b.battle.phase;
    if (phase.kind !== 'RESOLVING') throw new Error('Missing match plan');
    expect(phase.plan.baseCombos).toBe(1);
    expect(phase.plan.clusters[0]?.cells).toHaveLength(spread ? 5 : 3);
    const turn = b.settle();
    expect(turn.encounter.enemies.map((e) => e.hp)).toEqual([0, spread ? 1140 : 3150]);
  }
});

it('carries the 46F heal or service into 47F, independently of the selected target', () => {
  const b = replay(run, scout(46, 1));
  b.turnAt(1000, 21, 20, 19, 18);
  b.send(brush);
  b.turnAt(1000, 11, 17, 23);
  expect(b.state).toMatchObject({ phase: 'BONUS_REWARD', playerHp: 113 });
  for (const [bonusId, target, hp, left, right] of [
    ['recover', 'baffle-b', 87, 3700, 936],
    ['service', 'baffle-b', 102, 3324, 0],
    ['service', 'baffle-a', 80, 1593, 5150],
  ] as const) {
    const next = reduceRun(b.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
    const pair = replay(run, next);
    pair.send({ type: 'SELECT_TARGET', enemyId: target });
    const first = pair.turnAt(750, 5, 4);
    expect(first.skills[0]?.remainingCooldown).toBe(bonusId === 'recover' ? 1 : 0);
    expect(first.lastDamageDealt).toBe(target === 'baffle-b' ? 4214 : 0);
    pair.send(brush);
    const turn = pair.turnAt(750, 0, 1, 2, 3);
    expect(turn.player.hp).toBe(hp);
    expect(turn.encounter.enemies.map((e) => e.hp)).toEqual([left, right]);
  }
});

it('separates the 49F absorb from the heavy, then vents both 50F presses after their timed link', () => {
  const press = replay(run, scout(49, 1));
  const result = press.turn(28, 22, 16, 10);
  expect(result.encounter.enemies[0]?.gimmicks).toEqual([]);
  expect(result.encounter.enemies[0]?.attackCycle?.stage).toBe('charge');
  for (const guard of [false, true]) {
    const pair = replay(run, scout(50, 1));
    expect(liveGuard(pair.turn(10, 9, 8).encounter)).toEqual({ from: 'smelt-a', to: 'smelt-b' });
    expect(liveGuard(pair.turn(2, 3).encounter)).toBeNull();
    if (guard) pair.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
    const turn = pair.turn(20, 21);
    expect(turn.player.hp).toBe(guard ? 72 : 16);
    expect(turn.encounter.enemies.map((e) => e.attackCycle?.stage)).toEqual(['opening', 'opening']);
    expect(pair.events.filter((e) => e.type === 'ENEMY_ATTACKED').slice(-2)).toMatchObject([
      { enemyId: 'smelt-a', rawDamage: 12, damage: guard ? 7 : 12 },
      { enemyId: 'smelt-b', rawDamage: 75, damage: guard ? 41 : 75 },
    ]);
  }
});
