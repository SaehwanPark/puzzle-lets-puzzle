import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  provisionalFloors,
  provisionalUnitEvolutions,
  provisionalUnitPool,
} from '../src/config/provisional';
import { getOrbAt } from '../src/domain/board';
import { evaluateLeaderTurn } from '../src/domain/leader';
import { createInitialState, reduce } from '../src/domain/reducer';
import { resolveFloorEnemyPreset } from '../src/domain/run/run-battle-bridge';
import { resolveEvolvedUnit } from '../src/domain/run/run-evolution';
import type { GameConfig, MatchedCluster, PartyUnit } from '../src/domain/types';
import { pickSkilledSkillSlot } from '../src/sim/profiles';

function unitById(id: string): PartyUnit {
  const unit = provisionalUnitPool.find((u) => u.id === id);
  if (!unit) throw new Error(`Missing unit: ${id}`);
  return unit;
}

function makePartyConfig(units: readonly PartyUnit[]): GameConfig {
  const indexed = units.map((u, slotIndex) => ({ ...u, slotIndex }));
  return {
    ...PROVISIONAL_CONFIG,
    party: indexed,
    partyPresets: [{ id: 'test-5e', label: '테스트', units: indexed }],
    defaultPartyPresetId: 'test-5e',
  };
}

describe('Slice 5e contracts: unit differentiation, 5-element floors, and SKILLED tool triggers', () => {
  it('(1) adjusted units stay differentiated from starters and below their own A/B evolutions', () => {
    const fireStarter = unitById('proto-fire-painter');
    const abyssStarter = unitById('proto-abyss-breaker');
    const radiantStarter = unitById('proto-radiant-guard');

    const smelter = unitById('proto-crimson-smelter');
    const smelterA = resolveEvolvedUnit(smelter, 'A', provisionalUnitEvolutions);
    const voidLancer = unitById('proto-void-lancer');
    const voidLancerA = resolveEvolvedUnit(voidLancer, 'A', provisionalUnitEvolutions);
    const moss = unitById('proto-moss-scribe');
    const mossA = resolveEvolvedUnit(moss, 'A', provisionalUnitEvolutions);
    const tide = unitById('proto-tide-aegis');
    const tideA = resolveEvolvedUnit(tide, 'A', provisionalUnitEvolutions);

    // 벼림: row fire unlock cd=2, 3c+ floor >= 2.2x; A upgrades to 2-row unlock with stronger floor
    expect(smelter.skill.cooldownTurns).toBe(2);
    expect(smelter.skill.effect.kind).toBe('LINE_CONVERT');
    if (smelter.skill.effect.kind === 'LINE_CONVERT') {
      expect(smelter.skill.effect.unlockTarget).toBe(true);
    }
    if (smelterA.skill.effect.kind === 'LINE_CONVERT') {
      expect(smelterA.skill.effect.secondaryColor).toBe('dark');
      expect(smelterA.skill.effect.unlockTarget).toBe(true);
    }
    const threeCombos: readonly MatchedCluster[] = [
      { color: 'fire', cells: [], shapes: [] },
      { color: 'water', cells: [], shapes: [] },
      { color: 'wood', cells: [], shapes: [] },
    ];
    expect(evaluateLeaderTurn(smelter, threeCombos, false, PROVISIONAL_CONFIG).atkMultiplier).toBe(
      2.2,
    );
    expect(evaluateLeaderTurn(smelterA, threeCombos, false, PROVISIONAL_CONFIG).atkMultiplier).toBe(
      2.3,
    );

    // 검은창: faster absorb bypass than starter 너울, while A adds 2T duration
    expect(voidLancer.skill.cooldownTurns).toBeLessThan(abyssStarter.skill.cooldownTurns);
    expect(voidLancer.skill.effect.kind).toBe('BYPASS_ABSORB');
    if (voidLancerA.skill.effect.kind === 'BYPASS_ABSORB') {
      expect(voidLancerA.skill.effect.durationTurns).toBe(2);
    }

    // 그늘숲: faster wood poison-cleanse brush than starter 노을, while A lasts longer (7s vs 6s)
    expect(moss.skill.cooldownTurns).toBeLessThan(fireStarter.skill.cooldownTurns);
    expect(moss.skill.effect.kind).toBe('BRUSH_PAINT');
    if (moss.skill.effect.kind === 'BRUSH_PAINT' && mossA.skill.effect.kind === 'BRUSH_PAINT') {
      expect(mossA.skill.effect.durationMs).toBeGreaterThan(moss.skill.effect.durationMs);
    }

    // 밀물: stronger offense than starter 볕담, while A strictly increases ATK
    expect(tide.baseAtk).toBe(165);
    expect(tide.baseAtk).toBeGreaterThan(radiantStarter.baseAtk);
    expect(tideA.baseAtk).toBeGreaterThan(tide.baseAtk);
  });

  it('(2) base 벼림 row LINE_CONVERT breaks locks and paints the held row fire', () => {
    const smelter = unitById('proto-crimson-smelter');
    const cfg = makePartyConfig([smelter]);
    const start = {
      ...createInitialState(cfg, 4242, 'lock_dark', 'test-5e', 0),
      phase: { kind: 'HOLDING' as const, held: { row: 1, col: 1 }, startedTimer: false as const },
    };
    expect(getOrbAt(start.board, { row: 1, col: 1 })?.lockHp).toBeGreaterThan(0);

    const res = reduce(start, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 }, cfg);
    for (let c = 0; c < res.state.board.dims.cols; c += 1) {
      const orb = getOrbAt(res.state.board, { row: 1, col: c });
      expect(orb?.color).toBe('fire');
      expect(orb?.lockHp).toBe(0);
    }
  });

  it('(3) provisionalFloors spans all 5 elements and draft next-floors are not dark/light-only', () => {
    const floorAttrs = provisionalFloors.map(
      (floor) => resolveFloorEnemyPreset(floor, PROVISIONAL_CONFIG).attr,
    );
    expect(new Set(floorAttrs)).toEqual(new Set(['fire', 'water', 'wood', 'light', 'dark']));

    const draftNextAttrs = provisionalFloors
      .filter((f) => f.reward.kind === 'draft_3')
      .map((f) => {
        const next = provisionalFloors.find((cand) => cand.floorNumber === f.floorNumber + 1);
        if (!next) throw new Error(`Missing next floor after ${f.floorNumber}`);
        return resolveFloorEnemyPreset(next, PROVISIONAL_CONFIG).attr;
      });
    expect(draftNextAttrs).toEqual(['fire', 'water', 'wood', 'light', 'dark', 'dark']);
  });

  it('(4) SKILLED skill picker triggers ready LINE_CONVERT row skills and rotate resets when locked', () => {
    const smelter = unitById('proto-crimson-smelter');
    const cfgRow = makePartyConfig([smelter]);
    const lockState = createInitialState(cfgRow, 4242, 'lock_dark', 'test-5e', 0);
    expect(pickSkilledSkillSlot(lockState, cfgRow)).toBe(0);

    const gale = unitById('proto-gale-cutter');
    const cfgGale = makePartyConfig([gale]);
    const galeLocked = {
      ...createInitialState(cfgGale, 4242, 'lock_dark', 'test-5e', 0),
      rotateCooldownMs: 1200,
    };
    expect(pickSkilledSkillSlot(galeLocked, cfgGale)).toBe(0);
  });
});
