import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_VULNERABLE_SCENARIOS } from '../src/config/provisional';
import { findMatches } from '../src/domain/matching';
import { tagMatchClusters } from '../src/domain/shapes';
import type { EnemyPresetConfig, GameConfig } from '../src/domain/types';
import { runBalanceMatrix, runScenario } from '../src/sim/runner';
import { parseTemplateBoard, type BoardTemplateId } from '../src/sim/scripts';

describe('Slice 2c-2 balance harness contracts', () => {
  it('is deterministic for the same seed and scenario inputs', () => {
    const options = {
      seed: 4242,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: ['basic', 'damage_void', 'absorb_resolve'],
      partyPresetIds: ['default', 'weak'],
    };
    const first = runBalanceMatrix(PROVISIONAL_CONFIG, options);
    const second = runBalanceMatrix(PROVISIONAL_CONFIG, options);
    expect(second).toEqual(first);
  });

  it('validates scripted board templates via domain match and shape detection', () => {
    const inspect = (id: BoardTemplateId) => {
      const board = parseTemplateBoard(id);
      const tagged = tagMatchClusters(
        findMatches(board),
        board.dims,
        PROVISIONAL_CONFIG.shapeOverlapMode,
      );
      const colors = new Set(tagged.map((c) => c.color));
      const shapes = new Set(tagged.flatMap((c) => c.shapes));
      const maxSize = Math.max(0, ...tagged.map((c) => c.cells.length));
      return { combos: tagged.length, colors, shapes, maxSize };
    };

    const floor = inspect('floor');
    expect(floor.combos).toBe(4);
    expect(floor.colors.size).toBe(3);
    expect(floor.maxSize).toBe(3);
    expect(floor.shapes.size).toBe(0);

    const baseline = inspect('baseline');
    expect(baseline.combos).toBe(6);
    expect(baseline.shapes.has('two_way')).toBe(true);

    const row = inspect('skilled_row');
    expect(row.combos).toBe(7);
    expect(row.shapes.has('row')).toBe(true);

    const voidTpl = inspect('skilled_void');
    expect(voidTpl.combos).toBe(7);
    expect(voidTpl.shapes.has('square_3x3')).toBe(true);

    const resolveTpl = inspect('skilled_resolve');
    expect(resolveTpl.combos).toBe(7);
    expect(resolveTpl.shapes.has('vertical_heal')).toBe(true);

    const crossL = inspect('skilled_cross_l');
    expect(crossL.combos).toBe(7);
    expect(crossL.shapes.has('cross')).toBe(true);
    expect(crossL.shapes.has('l_shape')).toBe(true);
  });

  it('negative contract: reports softLock on permanent full-party absorb and never falsely passes', () => {
    const fakeEnemy: EnemyPresetConfig = {
      id: 'fake_perma_absorb',
      label: '가짜 흡수',
      name: '영구 흡수 더미',
      attr: 'dark',
      maxHp: 2000,
      defense: 0,
      attackIntervalTurns: 99,
      attackDamage: 1,
      gimmicks: [
        { kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 99 },
        { kind: 'ATTRIBUTE_ABSORB', attr: 'water', remainingTurns: 99 },
        { kind: 'ATTRIBUTE_ABSORB', attr: 'wood', remainingTurns: 99 },
        { kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 99 },
        { kind: 'ATTRIBUTE_ABSORB', attr: 'dark', remainingTurns: 99 },
      ],
    };
    const fakeConfig: GameConfig = {
      ...PROVISIONAL_CONFIG,
      enemyPresets: [fakeEnemy],
      defaultEnemyPresetId: fakeEnemy.id,
    };

    const report = runBalanceMatrix(fakeConfig, {
      seed: 101,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: [fakeEnemy.id],
      partyPresetIds: ['weak'],
      profiles: ['BASELINE'],
      includeNoneBaseline: false,
    });

    expect(report.summary.passed).toBe(false);
    expect(report.summary.softLockCount).toBe(4);
    expect(report.results.every((r) => r.softLock && r.outcome === 'SOFT_LOCK')).toBe(true);
  });

  it('negative contract: reports timeout softLock for excessive HP and earlyDeath for lethal 2-turn damage', () => {
    const hpWall: EnemyPresetConfig = {
      id: 'fake_hp_wall',
      label: '체력 벽',
      name: '초고체력 더미',
      attr: 'wood',
      maxHp: 999999,
      defense: 0,
      attackIntervalTurns: 99,
      attackDamage: 1,
      gimmicks: [],
    };
    const killer: EnemyPresetConfig = {
      id: 'fake_early_killer',
      label: '즉사기',
      name: '즉사 테스트 더미',
      attr: 'dark',
      maxHp: 50000,
      defense: 0,
      attackIntervalTurns: 1,
      attackDamage: 999,
      gimmicks: [],
    };
    const fakeConfig: GameConfig = {
      ...PROVISIONAL_CONFIG,
      enemyPresets: [hpWall, killer],
      defaultEnemyPresetId: hpWall.id,
    };

    const wallRes = runScenario(
      {
        scenarioId: 'wall',
        seed: 7,
        enemyPresetId: hpWall.id,
        partyPresetId: 'default',
        leaderSlotIndex: 0,
        leaderPolicy: { kind: 'SELECTABLE_SLOT' },
        profile: 'BASELINE',
      },
      fakeConfig,
      PROVISIONAL_CONFIG.balanceThresholds,
    );
    expect(wallRes.outcome).toBe('TIMEOUT');
    expect(wallRes.softLock).toBe(true);

    const report = runBalanceMatrix(fakeConfig, {
      seed: 7,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: [killer.id],
      partyPresetIds: ['weak'],
      profiles: ['FLOOR'],
      includeNoneBaseline: false,
    });
    expect(report.summary.passed).toBe(false);
    expect(report.summary.earlyDeathCount).toBe(4);
    expect(report.results.every((r) => r.earlyDeath && r.turnsPlayed <= 2)).toBe(true);
  });

  it('keeps PROVISIONAL_VULNERABLE_SCENARIOS pointing to valid presets and slots', () => {
    expect(PROVISIONAL_VULNERABLE_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    for (const entry of PROVISIONAL_VULNERABLE_SCENARIOS) {
      expect(PROVISIONAL_CONFIG.enemyPresets.some((p) => p.id === entry.enemyPresetId)).toBe(true);
      const partyPreset = PROVISIONAL_CONFIG.partyPresets?.find(
        (p) => p.id === entry.partyPresetId,
      );
      expect(partyPreset).toBeDefined();
      expect(partyPreset?.units.some((u) => u.slotIndex === entry.leaderSlotIndex)).toBe(true);
    }
  });
});
