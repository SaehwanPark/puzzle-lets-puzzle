import { describe, expect, it } from 'vitest';
import { previewRosterSwap } from '../src/adapters/svelte/deck-choices';
import { compareDecks, type DeckComparison } from '../src/adapters/svelte/deck-comparison';
import { strikeResult } from '../src/adapters/svelte/formation-info';
import {
  compareCounters,
  counterReadiness,
  poolCounterTools,
} from '../src/adapters/svelte/deck-counters';
import type { DeckExample } from '../src/adapters/svelte/deck-examples';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG as hard,
  projectRunConfigForDifficulty,
} from '../src/config';
import { withTrialOpener } from '../src/config/trial-openers';
import { exampleBoard } from '../src/adapters/svelte/deck-examples';
import { computeResolutionPlan } from '../src/domain/resolution';
import { rollDraftCandidates } from '../src/domain/run/run-draft';
import {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
} from '../src/domain/run/run-reducer';
import { resolveFloorVictory } from '../src/domain/run/run-rewards';
import type { RunState } from '../src/domain/run/run-types';

const easy = projectRunConfigForDifficulty(hard, 'easy', config.enemyPresets);
const start = createInitialRunState(easy, config, 4242);
const draw = rollDraftCandidates(start, easy);
const tide = 'proto-tide-aegis';
const draft: RunState = {
  ...start,
  phase: 'DRAFT_REWARD',
  pendingDraftUnitIds: draw.unitIds,
  draftRngState: draw.nextRngState,
};
const scout = reduceRun(draft, { type: 'PICK_DRAFT_UNIT', unitId: tide }, easy, config).state;

function compare(state: RunState, slot: number, example: DeckExample, run = easy) {
  const floor = createFloorScoutPreview(state, run, config);
  const view = compareDecks(
    state,
    run,
    config,
    floor,
    { kind: 'roster', unitId: tide, slot },
    example,
    'fire',
  );
  if (!view) throw new Error('Missing scout comparison');
  return view;
}

function expectBattle(view: DeckComparison, left: RunState, right: RunState, run = easy) {
  for (const [state, side] of [
    [left, view.before],
    [right, view.after],
  ] as const) {
    const battle = reduceRun(state, { type: 'START_FLOOR_BATTLE' }, run, config).state.battle;
    if (!battle) throw new Error('Missing battle');
    const rules = buildFloorBattleConfig(state, run, config);
    expect(battle.player).toEqual({ hp: view.hp, maxHp: view.maxHp });
    expect(side.plan).toEqual(
      computeResolutionPlan(
        { ...battle, board: view.board },
        { ...rules, skyfall: false },
        false,
        0,
      ),
    );
    expect(side.slots.map((s) => s.remainingCooldown)).toEqual(
      battle.skills.map((s) => s.remainingCooldown),
    );
    expect(side.slots.map((s) => s.unit)).toEqual(rules.party);
  }
}

describe('P2 roster preview', () => {
  it('previews the next floor without picking, consuming RNG or committing the swap', () => {
    const floor = createFloorScoutPreview(scout, easy, config);
    const snapshot = structuredClone({ draft, floor });
    const v = compareDecks(
      draft,
      easy,
      config,
      floor,
      { kind: 'roster', unitId: tide, slot: 1 },
      'three',
    );
    const atScout = compare(scout, 1, 'three');
    expect(v?.before).toEqual(atScout.before);
    expect(v?.after).toEqual(atScout.after);
    expect(v?.board).toEqual(atScout.board);
    if (!v) throw new Error('Missing draft comparison');
    const single = compare(scout, 1, 'single');
    expect(single.after.plan.totalNetDamage).toBeLessThan(single.before.plan.totalNetDamage);
    expect(v.after.plan.totalNetDamage).toBeGreaterThan(v.before.plan.totalNetDamage);
    expect(previewRosterSwap(draft, easy, config, 'missing', 1)).toBeNull();
    expect(previewRosterSwap(scout, easy, config, tide, -1)).toBeNull();
    expect({ draft, floor }).toEqual(snapshot);
    expect(scout.activeUnitIds).toEqual(start.activeUnitIds);
    expect(scout.benchUnitIds).toEqual([tide]);
  });

  it('agrees with actual battle entry and resolution for both parties, including HP, run bonus and rest', () => {
    const state: RunState = {
      ...scout,
      playerHp: 113,
      leaderSlotIndex: 3,
      runModifiers: { atkBonusRate: 0.15, bonusMaxHp: 0 },
      unitCooldowns: { [tide]: 3, 'proto-fire-painter': 2 },
      restedUnitIds: [tide],
      evolvedUnits: { 'proto-fire-painter': 'A' },
    };
    const swapped = reduceRun(
      state,
      { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 3, benchUnitId: tide },
      easy,
      config,
    ).state;
    const view = compare(state, 3, 'cross');
    expect(view.before.healed).toBe(7);
    expect(view.before.plan.leaderEval.damageReductionRate).toBe(0.4);
    expect(view.before.plan.clusters.some((m) => m.shapes.includes('cross'))).toBe(true);
    expect(view.after.focus).toMatchObject({ rested: true, remainingCooldown: 0 });
    expectBattle(view, state, swapped);
  });

  it('keeps two groups, a row and a piercing square distinct and counts conditional charge only on damage', () => {
    const wave = { ...scout, leaderSlotIndex: 2, unitCooldowns: { 'proto-fire-painter': 3 } };
    const row = compare(wave, 1, 'row');
    expect(row.before.plan.leaderEval.bonusCombos).toBe(2);
    expect(row.before.slots[0]).toMatchObject({ remainingCooldown: 3, afterLeader: 2 });
    const absorbed = compare({ ...wave, floorIndex: 2 }, 1, 'row', hard);
    expect(absorbed.before.plan.absorbedAny).toBe(true);
    expect(absorbed.before.slots[0]?.afterLeader).toBe(3);
    const voidFloor = { ...scout, floorIndex: 5 };
    const double = compare(voidFloor, 2, 'double', hard);
    expect(double.before.plan).toMatchObject({ baseCombos: 2, voidedAny: true });
    expect(compare(voidFloor, 2, 'square', hard).before.plan.piercedVoidAny).toBe(true);
  });

  it('separates first-turn access to a counter from the no-skill attack example', () => {
    const state = { ...scout, floorIndex: 2 };
    const v = compare(state, 2, 'double', hard);
    expect(v.counters).toContainEqual(
      expect.objectContaining({ label: '흡수 무효', status: '상실' }),
    );
    expect(v.before.plan).toMatchObject({ absorbedAny: true, totalNetDamage: 0 });
    expect(v.after.plan.totalNetDamage).toBe(0);
    const waiting = { ...state, unitCooldowns: { [v.before.focus.unit.id]: 1 } };
    const waitingView = compare(waiting, 2, 'double', hard);
    expect(waitingView.counters).toContainEqual(
      expect.objectContaining({ label: '흡수 무효', status: '공백' }),
    );
    const absorb = waitingView.counters.find((c) => c.label === '흡수 무효');
    if (!absorb) throw new Error('Missing absorb');
    expect(counterReadiness(absorb.before, absorb.kind)).toBe('스킬 대기');
    expect(counterReadiness(absorb.after, absorb.kind)).toBe('직접 대응 스킬 없음');
    expect(
      poolCounterTools(waitingView.before.slots, true).some((c) => c.label === '흡수 무효'),
    ).toBe(true);
    expect(compare(state, 2, 'five', hard).before.plan.totalNetDamage).toBeGreaterThan(0);
  });
});

describe('P2 crown and evolution choices', () => {
  const fire = 'proto-fire-painter';
  const boss = { ...scout, floorIndex: 4, runModifiers: { atkBonusRate: 0.3, bonusMaxHp: 0 } };
  const battle = buildFloorBattleState(boss, hard, config);
  const reward = resolveFloorVictory(
    boss,
    {
      ...battle,
      player: { ...battle.player, hp: 79 },
      skills: battle.skills.map((slot) =>
        slot.slotIndex === 0 ? { ...slot, remainingCooldown: 3 } : slot,
      ),
    },
    0,
    hard,
    [],
  ).state;
  const floor = createFloorScoutPreview({ ...reward, floorIndex: 5 }, hard, config);
  const evolve = (unitId: string, branch: 'A' | 'B') =>
    reduceRun(reward, { type: 'PICK_EVOLUTION', unitId, branch }, hard, config).state;

  it('moves only the crown and applies conditional charge to the same four skills', () => {
    const state = { ...scout, unitCooldowns: { [fire]: 3 } };
    const preview = createFloorScoutPreview(state, easy, config);
    const prior = structuredClone(state);
    const view = compareDecks(state, easy, config, preview, { kind: 'leader', slot: 2 }, 'row');
    if (!view) throw new Error('Missing crown choice');
    const picked = reduceRun(
      state,
      { type: 'SELECT_RUN_LEADER', slotIndex: 2 },
      easy,
      config,
    ).state;
    expectBattle(view, state, picked);
    expect(view.before.slots.map((s) => s.unit)).toEqual(view.after.slots.map((s) => s.unit));
    expect(view.before.slots[0]?.afterLeader).toBe(3);
    expect(view.after.slots[0]).toMatchObject({ remainingCooldown: 3, afterLeader: 2 });
    expect(
      compareDecks(state, easy, config, preview, { kind: 'leader', slot: 0 }, 'row'),
    ).toBeNull();
    expect(state).toEqual(prior);
  });

  it('compares A and B on the next floor with one heal, the actual bonus and carried CD', () => {
    const prior = structuredClone({ reward, floor });
    const choice = { kind: 'evolution', unitId: fire } as const;
    const view = compareDecks(reward, hard, config, floor, choice, 'square');
    if (!view) throw new Error('Missing evolution');
    expect(reward.lastFloorHealAmount).toBe(30);
    expect(view).toMatchObject({ floorNumber: 6, hp: 109, attackBonus: 0.3 });
    expect(view.baseline?.focus.unit.name).toBe('노을');
    expect(view.baseline?.activations.minimum?.plan.leaderEval.atkMultiplier).toBe(2.7);
    expect(view.before.activations.minimum?.plan.leaderEval.atkMultiplier).toBe(3);
    expect(view.before.focus).toMatchObject({
      remainingCooldown: 3,
      unit: { skill: { cooldownTurns: 2 } },
    });
    expect(view.after.focus).toMatchObject({
      remainingCooldown: 3,
      unit: { skill: { cooldownTurns: 3 } },
    });
    expectBattle(view, evolve(fire, 'A'), evolve(fire, 'B'), hard);
    expect(
      compareDecks(
        reward,
        hard,
        config,
        createFloorScoutPreview(reward, hard, config),
        choice,
        'row',
      ),
    ).toBeNull();
    expect(compareDecks(reward, hard, config, null, choice, 'row')).toBeNull();
    expect({ reward, floor }).toEqual(prior);
  });

  it('keeps a benched evolution out until an explicit trial and counts only public counters', () => {
    const choice = { kind: 'evolution', unitId: tide } as const;
    const held = compareDecks(reward, hard, config, floor, choice, 'three');
    const trial = compareDecks(reward, hard, config, floor, { ...choice, trialSlot: 1 }, 'three');
    if (!held || !trial) throw new Error('Missing bench preview');
    expect(held.before.plan).toEqual(held.after.plan);
    expect(held.before.focus.benched).toBe(true);
    expect(trial.after.focus).toMatchObject({
      benched: false,
      rested: true,
      unit: { skill: { keyLabel: 'W' } },
    });
    const a = evolve(tide, 'A');
    const b = evolve(tide, 'B');
    const swap = (s: RunState) =>
      reduceRun(
        s,
        { type: 'SWAP_ROSTER_UNIT', activeSlotIndex: 1, benchUnitId: tide },
        hard,
        config,
      ).state;
    expectBattle(held, a, b, hard);
    expectBattle(trial, swap(a), swap(b), hard);
    expect(a.activeUnitIds).toEqual(scout.activeUnitIds);
    const chrono = { kind: 'evolution', unitId: 'proto-chrono-walker' } as const;
    const active = compareDecks(reward, hard, config, floor, chrono, 'three');
    expect(active?.counters).toContainEqual(
      expect.objectContaining({ label: '조작 시간 지원', status: 'A만' }),
    );
    const hidden = createFloorScoutPreview({ ...scout, floorIndex: 2 }, hard, config);
    expect(
      compareDecks(
        reward,
        hard,
        config,
        { ...floor, telegraphedHazards: hidden.telegraphedHazards },
        chrono,
        'three',
      ),
    ).toEqual(active);
  });
});

describe('P3b formation preview', () => {
  const run = withTrialOpener(easy, 'trio');
  const state = createInitialRunState(run, config, 4242);
  const preview = createFloorScoutPreview(state, run, config);

  it('uses battle calculations for exact four and five, keeping the solo 2Way value and pierce', () => {
    const picked = reduceRun(state, { type: 'SELECT_RUN_LEADER', slotIndex: 2 }, run, config).state;
    const choice = { kind: 'leader', slot: 2 } as const;
    const solo = compareDecks(
      start,
      easy,
      config,
      createFloorScoutPreview(start, easy, config),
      choice,
      'four',
    );
    expect(solo?.before.plan.packets[0]).toMatchObject({
      rawDamage: 972,
      defensePierceRate: 0.5,
      targetCount: 1,
    });
    for (const example of ['four', 'line5'] as const) {
      const view = compareDecks(state, run, config, preview, choice, example);
      if (!view) throw new Error('Missing formation choice');
      expectBattle(view, state, picked, run);
      const main = view.before.plan.packets.filter((p) => !p.isSub);
      expect(main.map((p) => [p.rawDamage, p.defensePierceRate])).toEqual(
        example === 'four'
          ? [
              [648, 0.5],
              [324, 0.5],
            ]
          : [
              [390, 0],
              [194, 0],
              [194, 0],
            ],
      );
    }
  });

  it('unions a four and a separate same-color row once, including when a recipient falls', () => {
    const base = exampleBoard(config.board, 'fire', 'four');
    const cells = base.cells.map((row, i) =>
      i === 2 ? row.map((orb) => ({ ...orb, color: 'fire' as const })) : row,
    );
    const battle = buildFloorBattleState(state, run, config);
    const rules = { ...buildFloorBattleConfig(state, run, config), skyfall: false };
    const plan = computeResolutionPlan({ ...battle, board: { ...base, cells } }, rules, false, 0);
    expect(plan.clusters.map((m) => m.shapes)).toEqual([['two_way'], ['row']]);
    expect(plan.packets.map((p) => [p.attackIndex, p.targetId, p.rawDamage])).toEqual([
      [0, 'ember', 2284],
      [0, 'grove', 1142],
      [0, 'tide', 1142],
      [1, 'tide', 999],
    ]);
    expect(plan.packets.every((p) => p.targetMode === 'all' && p.defensePierceRate === 0.5)).toBe(
      true,
    );
    expect(plan.totalNetDamage).toBe(4661);
  });
});

it('P3c shows public owners and actual per-target absorption, void and piercing for the same examples', () => {
  const run = withTrialOpener(easy, 'gimmick');
  const state = createInitialRunState(run, config, 4242);
  const floor = createFloorScoutPreview(state, run, config);
  const choice = { kind: 'leader', slot: 2 } as const;
  const four = compareDecks(state, run, config, floor, choice, 'four', 'fire');
  const square = compareDecks(state, run, config, floor, choice, 'square', 'fire');
  if (!four || !square) throw new Error('Missing comparison');
  expect(four.telegraphs.map((t) => [t.ownerId, t.hazard.kind])).toEqual([
    ['ember', 'cloud'],
    ['grove', 'lock'],
  ]);
  expect(four.counters.map((c) => c.label)).toEqual([
    '불꽃 초계기 · 흡수 무효',
    '숲 파수기 · 3×3 생성',
    '숲 파수기 예고 · 잠금 해제',
    '표적 지연',
    '전체 예고 정지',
    '조작 시간 지원',
  ]);
  expect(four.before.plan.packets.map(strikeResult)).toEqual([
    '흡수 · 최대 HP',
    '무효 0 (분배 324)',
    '흡수 · 최대 HP',
    '−132',
  ]);
  expect(four.after.plan.totalNetDamage).toBe(534);
  expect(square.before.plan.packets.map(strikeResult)[1]).toContain('3×3 관통');
  expect(square.after.plan.packets.map((p) => p.targetId)).toEqual(['ember', 'grove', 'ember']);
  const proposed = reduceRun(state, { type: 'SELECT_RUN_LEADER', slotIndex: 2 }, run, config).state;
  expectBattle(four, state, proposed, run);
});

it('minimum and full examples use real matched boards for all currently equipped leader evolutions', async () => {
  const { leaderExamples } = await import('../src/adapters/svelte/leader-examples');
  const { resolveEvolvedUnit } = await import('../src/domain/run/run-evolution');
  for (const unit of hard.unitPool) {
    for (const branch of [undefined, 'A', 'B'] as const) {
      const leader = resolveEvolvedUnit(unit, branch, hard.evolutionCatalog);
      for (const board of [
        { rows: 5, cols: 6 },
        { rows: 6, cols: 7 },
      ]) {
        const rules = { ...config, board, party: [leader] };
        const examples = leaderExamples(rules, leader, 1);
        expect(examples.minimum?.evaluation.triggeredTier, leader.name).not.toBe('none');
        expect(examples.minimum, leader.name).not.toBeNull();
        expect(examples.full?.evaluation.triggeredTier, leader.name).toBe('full');
        expect(examples.minimum?.orbs ?? Infinity).toBeLessThanOrEqual(examples.full?.orbs ?? 0);
        expect(
          examples.minimum?.clusters.some(
            (c) => c.color === leader.mainAttr || c.color === leader.subAttr,
          ),
        ).toBe(true);
      }
    }
  }
});

it('shows uncapped raw damage from the last count-up and real next-encounter net damage separately', () => {
  const preview = createFloorScoutPreview(scout, easy, config);
  const view = compareDecks(scout, easy, config, preview, { kind: 'leader', slot: 2 }, 'three');
  if (!view) throw new Error('Missing crown choice');
  expect(view.before.activations.minimum?.plan.leaderEval.atkMultiplier).toBe(2.7);
  expect(view.after.activations.minimum?.plan.leaderEval.atkMultiplier).toBe(2.4);
  expect(view.before.activations.full?.plan.baseCombos).toBe(2);
  expect(view.after.activations.full?.plan.leaderEval.bonusCombos).toBe(2);
  const full = view.after.activations.full;
  if (!full) throw new Error('Missing full activation');
  expect(full.rawDamage).toBe(
    full.plan.countupSteps.at(-1)?.units.reduce((n, u) => n + u.mainDamage + u.subDamage, 0),
  );
  const swap = compare(scout, 1, 'three');
  expect(swap.before.activations.minimum?.board).toEqual(swap.after.activations.minimum?.board);
});

it('shows only a publicly disclosed solo phase counter, not a reward-screen hidden forecast', () => {
  const preview = createFloorScoutPreview(scout, easy, config);
  const [enemy] = preview.encounter.enemies;
  if (!enemy) throw new Error('Missing example enemy');
  const phase = {
    ...preview,
    encounter: {
      ...preview.encounter,
      enemies: [
        {
          ...enemy,
          phaseTransition: {
            id: 'public',
            hpRatioThreshold: 0.5,
            gimmicksReplace: [{ kind: 'DAMAGE_VOID', threshold: 300, remainingTurns: 2 }] as const,
          },
        },
      ],
    },
  };
  expect(compareCounters(phase, [], [], true).some((t) => t.label === '전환 후 · 3×3 생성')).toBe(
    true,
  );
  expect(
    compareCounters(phase, [], [], true, false).some((t) => t.label.startsWith('전환 후')),
  ).toBe(false);
});
