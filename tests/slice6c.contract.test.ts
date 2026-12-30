import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  PROVISIONAL_WEAK_RUN_BOOKMARKS,
  provisionalFloors,
  provisionalUnitEvolutions,
  provisionalUnitPool,
} from '../src/config/provisional';
import { resolveEvolvedUnit } from '../src/domain/run/run-evolution';
import type { PartyUnit } from '../src/domain/types';
import { runZone3BalanceDiagnostic } from '../src/sim/balance-zone3';
import { formatRunSimReport } from '../src/sim/run/cli-run';
import { runMultiSeedRunSimulation } from '../src/sim/run/run-aggregate';
import { replayBookmarkToScout } from '../src/sim/run/run-runner';

function unitById(id: string): PartyUnit {
  const unit = provisionalUnitPool.find((u) => u.id === id);
  if (!unit) throw new Error(`Missing unit: ${id}`);
  return unit;
}

describe('Slice 6c contracts: 15F balance harness, Z3 metrics, 10F poison unchoke, and unit adjustments', () => {
  it('(1) 10F removes central poison choke and defines an explicit hazardScriptOverride', () => {
    const f10 = provisionalFloors.find((f) => f.floorNumber === 10);
    expect(f10).toBeDefined();
    const poison = (f10?.initialHazardsOverride ?? []).filter((h) => h.kind === 'poison');
    expect(poison.length).toBeGreaterThan(0);
    for (const p of poison) {
      if (p.kind !== 'poison') continue;
      for (const coord of p.coords) {
        const inCentralChoke = coord.row === 3 && (coord.col === 2 || coord.col === 3);
        expect(inCentralChoke, `10F poison should not seal (3,2)-(3,3)`).toBe(false);
      }
    }
    expect(f10?.hazardScriptOverride?.length).toBeGreaterThan(0);
  });

  it('(2) adjusted units remain strictly below their A-branch evolutions and keep sandbox control preset intact', () => {
    const tide = unitById('proto-tide-aegis');
    const tideA = resolveEvolvedUnit(tide, 'A', provisionalUnitEvolutions);
    const ward = unitById('proto-ward-keeper');
    const wardA = resolveEvolvedUnit(ward, 'A', provisionalUnitEvolutions);
    const moss = unitById('proto-moss-scribe');
    const mossA = resolveEvolvedUnit(moss, 'A', provisionalUnitEvolutions);
    const prism = unitById('proto-prism-coordinator');
    const prismA = resolveEvolvedUnit(prism, 'A', provisionalUnitEvolutions);

    expect(tide.skill.cooldownTurns).toBe(3);
    expect(tideA.baseAtk).toBeGreaterThan(tide.baseAtk);
    expect(ward.skill.cooldownTurns).toBe(3);
    if (ward.skill.effect.kind === 'HAZARD_PAUSE' && wardA.skill.effect.kind === 'HAZARD_PAUSE') {
      expect(wardA.skill.effect.durationTurns).toBeGreaterThan(ward.skill.effect.durationTurns);
    }
    expect(moss.baseAtk).toBe(190);
    expect(mossA.baseAtk).toBeGreaterThan(moss.baseAtk);
    if (moss.skill.effect.kind === 'BRUSH_PAINT' && mossA.skill.effect.kind === 'BRUSH_PAINT') {
      expect(mossA.skill.effect.durationMs).toBeGreaterThan(moss.skill.effect.durationMs);
    }
    if (prism.skill.effect.kind === 'BOARD_REFRESH_6COLOR') {
      expect(prism.skill.effect.unlockAll).toBe(true);
    }
    expect(prismA.skill.cooldownTurns).toBeLessThan(prism.skill.cooldownTurns);

    const sandboxControlWard = PROVISIONAL_CONFIG.partyPresets
      ?.find((p) => p.id === 'control')
      ?.units.find((u) => u.id === 'proto-ward-keeper');
    expect(sandboxControlWard?.skill.cooldownTurns).toBe(4);
  });

  it('(3) sim:run reports Z1/Z2/Z3 cliff metrics, 11F entry gate, 15F phase-shift stats, and 10F 2nd-evo summary', () => {
    const report = runMultiSeedRunSimulation(PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG, {
      seeds: [1337],
      battleProfiles: ['BASELINE', 'SKILLED'],
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    });
    const zs = report.summary.zoneSummary;
    expect(zs.zone3AvgTurnsPerFloor).toBeGreaterThan(0);
    expect(zs.zone3VsZone2TurnJumpRatio).not.toBeNull();
    expect(zs.zone3VsZone1TurnJumpRatio).not.toBeNull();
    expect(zs.floor11AvgTurns).not.toBeNull();
    expect(zs.floor15AvgTurns).not.toBeNull();
    expect(zs.floor15RunCount).toBe(8);
    expect(report.summary.hardGates.some((g) => g.id === 'no-zone3-entry-death')).toBe(true);

    const text = formatRunSimReport(report);
    expect(text).toContain('Z3');
    expect(text).toContain('11F 진입 즉사');
    expect(text).toContain('15F 최종 보스');
    expect(text).toContain('10F 2차 진화 상위');
  });

  it('(4) PROVISIONAL_WEAK_RUN_BOOKMARKS exposes 11-15F bookmarks that replay deterministically with 2 evolutions', () => {
    const z3Bookmarks = PROVISIONAL_WEAK_RUN_BOOKMARKS.filter((bm) => bm.targetFloor >= 11);
    expect(z3Bookmarks.length).toBeGreaterThanOrEqual(2);
    expect(z3Bookmarks.some((bm) => bm.targetFloor === 15)).toBe(true);

    for (const bm of z3Bookmarks) {
      const replayed = replayBookmarkToScout(
        bm,
        PROVISIONAL_RUN_CONFIG,
        PROVISIONAL_CONFIG,
        PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
      );
      expect(replayed.state.phase).toBe('SCOUT');
      expect(replayed.state.floorIndex).toBe(bm.targetFloor - 1);
      expect(Object.keys(replayed.state.evolvedUnits)).toHaveLength(2);
    }
  });

  it('(5) sim:balance Zone 3 diagnostic exercises 11-15F presets and 15F phase transition without altering 6x5/skyfall', () => {
    const z3 = runZone3BalanceDiagnostic(
      PROVISIONAL_RUN_CONFIG,
      PROVISIONAL_CONFIG,
      [4242],
      PROVISIONAL_CONFIG.balanceThresholds,
      ['SKILLED'],
    );
    expect(z3.rows.map((r) => r.floorNumber)).toEqual([11, 12, 13, 14, 15]);
    expect(z3.floor15Runs).toBe(3);
    expect(z3.floor15PhaseShifts).toBeGreaterThan(0);
    expect(PROVISIONAL_CONFIG.board).toEqual({ rows: 5, cols: 6 });
    expect(PROVISIONAL_CONFIG.skyfall).toBe(false);
  });
});
