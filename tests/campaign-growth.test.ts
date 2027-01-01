import { expect, it } from 'vitest';
import { formatAutoService } from '../src/adapters/svelte/formatters';
import { applyZoneBudget, bonus, evolve, recruit, zoneGrowth } from '../src/config/campaign';
import { buildFloorBattleState, reduceRun } from '../src/domain/run/run-reducer';
import { resolveFloorVictory } from '../src/domain/run/run-rewards';
import type { FloorRewardSpec, RunConfig, RunState } from '../src/domain/run/run-types';
import { beginRun, game, playFloor } from '../src/sim/campaign/campaign';
import { reward, scoutSwap } from '../src/sim/campaign/choices';
import { replay } from './replay-opener';

// Reuse the first gallery scene solely as a settlement fixture. A zone's
// authored budget is independent of its numerical floor and its enemy.
function fixture(rewards: FloorRewardSpec[]) {
  const { run: source, state } = beginRun('easy', 4242);
  const first = source.floors[0];
  const frame = playFloor(state, source, 'ENTRY').settled.battle;
  if (!first?.zone || frame?.phase.kind !== 'VICTORY') throw new Error('Missing opener');
  const zone = { ...first.zone, index: 3 };
  const floors = applyZoneBudget(
    rewards.map((item, i) => ({
      ...first,
      floorNumber: i + 1,
      zone,
      reward: item,
    })),
  );
  const run = { ...source, floors };
  const clear = (s: RunState, hp: number, cooldowns: number[]) => {
    const victory = {
      ...frame,
      player: { ...frame.player, hp },
      skills: frame.skills.map((slot) => ({
        ...slot,
        remainingCooldown: cooldowns[slot.slotIndex] ?? 0,
      })),
    };
    return resolveFloorVictory(s, victory, s.leaderSlotIndex, run, []);
  };
  const pick = (s: RunState, bonusId: string) =>
    reduceRun(s, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
  return { state, run, clear, pick };
}

it('reserves one investment per zone and trades recovery for partial charge only once', () => {
  expect(() => fixture([zoneGrowth, bonus, zoneGrowth])).toThrow(/Duplicate investment/);
  const { state, run, clear, pick } = fixture([zoneGrowth, bonus, bonus, evolve]);
  const growth = clear(state, 56, [2, 1, 0, 2]).state;
  expect(pick(growth, 'restore')).toMatchObject({
    playerHp: 120,
    runModifiers: { atkBonusRate: 0 },
  });
  const boosted = pick(growth, 'temper');
  expect(boosted).toMatchObject({ playerHp: 86, runModifiers: { atkBonusRate: 0.1 } });
  const offer = clear(boosted, 56, [2, 1, 0, 2]).state;
  expect(offer.playerHp).toBe(56);
  expect(pick(offer, 'temper')).toBe(offer);
  const healed = pick(offer, 'recover');
  expect(healed.playerHp).toBe(86);
  expect(healed.unitCooldowns).toEqual(offer.unitCooldowns);
  const serviced = pick(offer, 'service');
  expect(serviced.playerHp).toBe(56);
  expect(buildFloorBattleState(serviced, run, game).skills.map((s) => s.remainingCooldown)).toEqual(
    [1, 1, 0, 1],
  );
  expect(pick(serviced, 'service')).toBe(serviced);
  const auto = clear(serviced, 120, [1, 1, 0, 3]);
  expect(auto.runEvents).toMatchObject([
    { type: 'FLOOR_CLEARED', autoService: { reducedSkills: 1 } },
  ]);
  expect(
    buildFloorBattleState(auto.state, run, game).skills.map((s) => s.remainingCooldown),
  ).toEqual([1, 1, 0, 2]);
});

it('finishes after recruiting 12 and evolving all 16 units, even with nothing left to service', () => {
  const { state, run, clear, pick } = fixture([
    ...Array<FloorRewardSpec>(12).fill(recruit),
    { kind: 'draft_3' },
    ...Array<FloorRewardSpec>(18).fill(evolve),
  ]);
  let scout = state;
  function claim(phase: RunState['phase']) {
    const won = clear(scout, 120, []).state;
    expect(won.phase).toBe(phase);
    scout = reduceRun(won, reward(won, run, 'ENTRY'), run, game).state;
  }
  for (let i = 0; i < 12; i++) claim('DRAFT_REWARD');
  expect(new Set(scout.roster.map((u) => u.id)).size).toBe(16);
  const depleted = clear(scout, 20, [3, 0, 0, 0]);
  expect(depleted.runEvents).toMatchObject([
    { type: 'FLOOR_CLEARED', healAmount: 30 },
    { type: 'BONUS_OFFERED', bonusIds: ['recover', 'service'] },
  ]);
  expect(depleted.state.draftRngState).toBe(scout.draftRngState);
  expect(pick(depleted.state, 'recover').playerHp).toBe(80);
  scout = pick(depleted.state, 'service');
  for (let i = 0; i < 16; i++) claim('EVOLVE_REWARD');
  expect(Object.keys(scout.evolvedUnits)).toHaveLength(16);
  const full = clear(scout, 120, []);
  expect(full.state).toMatchObject({
    phase: 'SCOUT',
    floorIndex: 30,
    pendingBonusOptions: [],
    runModifiers: { atkBonusRate: 0 },
  });
  const event = full.runEvents[0];
  if (event?.type !== 'FLOOR_CLEARED') throw new Error('No automatic settlement');
  expect(formatAutoService(event, 'evolve_choice')).toContain(
    '진화 후보 없음 · 자동 정비 · 추가 회복·단축 대상 없음',
  );
  expect(clear(full.state, 40, []).runEvents).toMatchObject([{ type: 'RUN_WON', playerHp: 40 }]);
});

it('keeps the 18F–19F choice between spending E and reserving it with a rested sub', () => {
  const { run, state } = beginRun('hard', 4242);
  let scout = state;
  for (let i = 1; i < 18; i++) scout = playFloor(scout, run, 'TACTICAL').next;
  const spent = playFloor(scout, run, 'TACTICAL');
  const spent19 = playFloor(spent.next, run, 'TACTICAL').record;
  expect(spent.record.turns.map((t) => t.skill)).toEqual(['E', 'W']);
  expect(spent.record.turns[0]).toMatchObject({ damage: 4350, withoutTemper: 5814, voided: true });
  expect(spent19.turns.slice(0, 3).map((t) => [t.cd[2], t.absorbed, t.damage])).toEqual([
    [3, true, 0],
    [2, true, 0],
    [1, true, 0],
  ]);
  const swap = scoutSwap(scout, run);
  if (swap?.type !== 'SWAP_ROSTER_UNIT') throw new Error('Expected a rested counter');
  expect(scout.restedUnitIds).toContain(swap.benchUnitId);
  const ready = replay(run, reduceRun(scout, swap, run, game).state);
  ready.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 1 });
  expect(ready.turnAt(750, 18, 19).lastDamageDealt).toBe(11550);
  ready.dispatch(reward(ready.state, run, 'TACTICAL'));
  const saved19 = playFloor(ready.state, run, 'TACTICAL').record;
  expect(saved19.turns[0]).toMatchObject({ skill: 'E', damage: 3643 });
  expect([spent19.turns.length, saved19.turns.length]).toEqual([6, 5]);
  expect([spent19.turns.at(-1)?.hpAfter, saved19.turns.at(-1)?.hpAfter]).toEqual([120, 114]);
  expect([spent19.floorHeal, saved19.floorHeal]).toEqual([0, 6]);
  expect([spent19.hpOut, saved19.hpOut]).toEqual([120, 120]);
});

it.each([
  ['normal', 'ENTRY', 15, [2, 4, 7, 9], 1304, 217],
  ['hard', 'TACTICAL', 18, [2], 5972, 4350],
] as const)(
  'tracks a real +10 point threshold reversal in %s with %s',
  (level, profile, floor, investments, before, after) => {
    const { run, state } = beginRun(level, 4242);
    let scout = state;
    for (let i = 1; i < floor - 1; i++) {
      scout = playFloor(scout, run, profile, {
        bonus: investments.some((n) => n === i) ? 'RUN_ATK_BOOST' : 'HEAL_RATIO',
      }).next;
    }
    const offer = playFloor(scout, run, profile).settled;
    function fight(bonusId: string) {
      const chosen = reduceRun(offer, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
      return playFloor(chosen, run, profile).record;
    }
    const heal = fight('restore');
    const boost = fight('temper');
    expect(boost.atkBonusRate - heal.atkBonusRate).toBeCloseTo(0.1);
    expect([boost.hpIn, heal.hpIn]).toEqual([120, 120]);
    expect(boost.turns[0]).toMatchObject({
      skill: heal.turns[0]?.skill,
      path: heal.turns[0]?.path,
      damage: after,
      voided: true,
    });
    expect(heal.turns[0]?.damage).toBe(before);
    expect(boost.turns).toHaveLength(heal.turns.length);
  },
);

it('prices service against healing or sitting out 16F using the same hard 2027 victory', () => {
  const { run, state } = beginRun('hard', 2027);
  let scout = state;
  for (let i = 1; i < 15; i++) scout = playFloor(scout, run, 'PUZZLE').next;
  const { settled } = playFloor(scout, run, 'PUZZLE');
  if (!settled.battle) throw new Error('Expected a victory frame');
  // Only the 15F payment is replaced in the shadow branch, never its enemy or the next floor.
  const shadow = {
    ...run,
    floors: applyZoneBudget(
      run.floors.map((f) =>
        f.floorNumber === 15 && f.zone ? { ...f, zone: { ...f.zone, index: 3 } } : f,
      ),
    ),
  };
  const offer = resolveFloorVictory(scout, settled.battle, scout.leaderSlotIndex, shadow, []).state;
  function compare(rules: RunConfig, offerState: RunState, bonusId: string, bench = false) {
    const swap = (s: RunState) =>
      reduceRun(
        s,
        { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 0, benchUnitId: s.benchUnitIds[0] ?? '' },
        rules,
        game,
      ).state;
    const pick = reduceRun(offerState, { type: 'PICK_RUN_BONUS', bonusId }, rules, game).state;
    const rest = playFloor(bench ? swap(pick) : pick, rules, 'PUZZLE');
    const prism = playFloor(bench ? swap(rest.next) : rest.next, rules, 'PUZZLE').record;
    return [
      pick.playerHp,
      prism.atkBonusRate,
      prism.hpIn,
      prism.turns[0]?.cd[0],
      prism.turns.length,
    ];
  }
  expect(compare(run, settled, 'temper')).toEqual([86, 0.7, 120, 2, 4]);
  expect(compare(run, settled, 'restore')).toEqual([120, 0.6, 120, 2, 4]);
  expect(compare(shadow, offer, 'recover')).toEqual([86, 0.6, 120, 2, 4]);
  expect(compare(shadow, offer, 'service')).toEqual([56, 0.6, 116, 1, 5]);
  expect(compare(shadow, offer, 'recover', true)).toEqual([86, 0.6, 120, 0, 5]);
});
