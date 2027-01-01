import { describe, expect, it } from 'vitest';
import { previewRosterSwap } from '../src/adapters/svelte/deck-choices';
import { compareDecks } from '../src/adapters/svelte/deck-comparison';
import type { DeckExample } from '../src/adapters/svelte/deck-examples';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG as hard,
  projectRunConfigForDifficulty,
} from '../src/config';
import { computeResolutionPlan } from '../src/domain/resolution';
import { rollDraftCandidates } from '../src/domain/run/run-draft';
import {
  buildFloorBattleConfig,
  buildFloorBattleState,
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
} from '../src/domain/run/run-reducer';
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
  const view = compareDecks(state, run, config, floor, tide, slot, example, 'fire');
  if (!view) throw new Error('Missing scout comparison');
  return view;
}

describe('P2 roster preview', () => {
  it('previews the next floor without picking, consuming RNG or committing the swap', () => {
    const floor = createFloorScoutPreview(scout, easy, config);
    const snapshot = structuredClone({ draft, floor });
    const v = compareDecks(draft, easy, config, floor, tide, 1, 'three');
    expect(v).toEqual(compare(scout, 1, 'three'));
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
    expect(view.incoming).toMatchObject({ rested: true, remainingCooldown: 0 });
    for (const [runState, side] of [
      [state, view.before],
      [swapped, view.after],
    ] as const) {
      const battle = buildFloorBattleState(runState, easy, config);
      const rules = buildFloorBattleConfig(runState, easy, config);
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
    const waiting = { ...state, unitCooldowns: { [v.outgoing.unit.id]: 1 } };
    expect(compare(waiting, 2, 'double', hard).counters).toContainEqual(
      expect.objectContaining({ label: '흡수 무효', status: '공백' }),
    );
    expect(compare(state, 2, 'five', hard).before.plan.totalNetDamage).toBeGreaterThan(0);
  });
});
