import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG, PROVISIONAL_VULNERABLE_SCENARIOS } from '../src/config/provisional';
import { createInitialState, reduce } from '../src/domain/reducer';
import type { EnemyPresetConfig, GameConfig } from '../src/domain/types';
import { pickSkilledSkillSlot, planTurnMoves } from '../src/sim/policy';
import { formatBalanceReport, formatMultiSeedBalanceReport } from '../src/sim/report';
import {
  evaluateBalanceReport,
  runBalanceMatrix,
  runMultiSeedBalance,
  runScenario,
} from '../src/sim/runner';

describe('Slice 2e balance harness contracts', () => {
  it('is deterministic for the same seed and produces distinct initial boards for different seeds', () => {
    const options = {
      seed: 4242,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: ['basic', 'damage_void'],
      partyPresetIds: ['default'],
      includeNoneBaseline: false,
    };
    const first = runBalanceMatrix(PROVISIONAL_CONFIG, options);
    const second = runBalanceMatrix(PROVISIONAL_CONFIG, options);
    expect(second).toEqual(first);

    const boardA = createInitialState(PROVISIONAL_CONFIG, 4242, 'basic', 'default').board;
    const boardB = createInitialState(PROVISIONAL_CONFIG, 9999, 'basic', 'default').board;
    const colorsA = boardA.cells.flatMap((row) => row.map((o) => o.color)).join(',');
    const colorsB = boardB.cells.flatMap((row) => row.map((o) => o.color)).join(',');
    expect(colorsA).not.toBe(colorsB);
  });

  it('exercises real tape and wire interactions on hazard presets without board overwrites', () => {
    const report = runBalanceMatrix(PROVISIONAL_CONFIG, {
      seed: 4242,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: ['tape_wire'],
      partyPresetIds: ['default'],
      profiles: ['FLOOR', 'BASELINE'],
      includeNoneBaseline: false,
    });

    expect(report.summary.totalWireZaps).toBeGreaterThan(0);
    expect(report.summary.totalTapeBlocks).toBeGreaterThan(0);
    expect(report.summary.totalHoverUses).toBeGreaterThan(0);
  });

  it('preserves Infinity DPS spread separately from softLockCount when minDPS is 0', () => {
    const report = evaluateBalanceReport(
      77,
      [
        {
          scenarioId: 'zero',
          seed: 77,
          enemyPresetId: 'damage_void',
          partyPresetId: 'weak',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'BASELINE',
          outcome: 'SOFT_LOCK',
          turnsPlayed: 15,
          totalNetDamage: 0,
          totalAbsorbed: 0,
          avgDps: 0,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 15,
          softLock: true,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: ['소프트락'],
          turns: [],
        },
        {
          scenarioId: 'nonzero',
          seed: 77,
          enemyPresetId: 'damage_void',
          partyPresetId: 'default',
          leaderSlotIndex: 2,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-shape',
          leaderName: '도형 파쇄',
          profile: 'BASELINE',
          outcome: 'VICTORY',
          turnsPlayed: 4,
          totalNetDamage: 2600,
          totalAbsorbed: 0,
          avgDps: 650,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 4,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
      ],
      PROVISIONAL_CONFIG.balanceThresholds,
    );

    expect(report.summary.softLockCount).toBe(1);
    expect(report.summary.infiniteDpsGroupCount).toBe(1);
    expect(report.summary.maxDpsSpreadRatio).toBe(Infinity);
    expect(report.summary.passed).toBe(false);

    const text = formatBalanceReport(report);
    expect(text).toContain('Infinity');
    expect(text).toContain('무한대 DPS 격차 그룹(minDPS=0, 소프트락 별도): 1개');
  });

  it('negative contract: reports softLock on permanent full-party absorb and timeout/earlyDeath', () => {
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
      enemyPresets: [fakeEnemy, hpWall, killer],
      defaultEnemyPresetId: fakeEnemy.id,
    };

    const absorbReport = runBalanceMatrix(fakeConfig, {
      seed: 101,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: [fakeEnemy.id],
      partyPresetIds: ['weak'],
      profiles: ['BASELINE'],
      includeNoneBaseline: false,
    });
    expect(absorbReport.summary.passed).toBe(false);
    expect(absorbReport.summary.softLockCount).toBe(4);
    expect(absorbReport.results.every((r) => r.softLock && r.outcome === 'SOFT_LOCK')).toBe(true);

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

    const deathReport = runBalanceMatrix(fakeConfig, {
      seed: 7,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: [killer.id],
      partyPresetIds: ['weak'],
      profiles: ['FLOOR'],
      includeNoneBaseline: false,
    });
    expect(deathReport.summary.passed).toBe(false);
    expect(deathReport.summary.earlyDeathCount).toBe(4);
  });

  it('keeps vulnerable loader covering damage_void+weak, shape-leader FLOOR, and absorb_resolve', () => {
    expect(
      PROVISIONAL_VULNERABLE_SCENARIOS.some(
        (e) => e.enemyPresetId === 'damage_void' && e.partyPresetId === 'weak',
      ),
    ).toBe(true);
    expect(
      PROVISIONAL_VULNERABLE_SCENARIOS.some(
        (e) => e.leaderSlotIndex === 2 && e.profile === 'FLOOR',
      ),
    ).toBe(true);
    expect(PROVISIONAL_VULNERABLE_SCENARIOS.some((e) => e.enemyPresetId === 'absorb_resolve')).toBe(
      true,
    );

    for (const entry of PROVISIONAL_VULNERABLE_SCENARIOS) {
      expect(PROVISIONAL_CONFIG.enemyPresets.some((p) => p.id === entry.enemyPresetId)).toBe(true);
      const partyPreset = PROVISIONAL_CONFIG.partyPresets?.find(
        (p) => p.id === entry.partyPresetId,
      );
      expect(partyPreset).toBeDefined();
      expect(partyPreset?.units.some((u) => u.slotIndex === entry.leaderSlotIndex)).toBe(true);
    }
  });

  it('uses hover to avoid wire zaps whenever hoverGauge remains and achieves 3-5 combos on clean FLOOR boards', () => {
    for (const enemy of ['tape_wire', 'combo_hazards'] as const) {
      let st = createInitialState(PROVISIONAL_CONFIG, 4242, enemy, 'default', 0);
      for (let t = 0; t < 4 && st.phase.kind === 'IDLE'; t += 1) {
        const sk = pickSkilledSkillSlot(st, PROVISIONAL_CONFIG);
        if (sk !== null) {
          st = reduce(st, { type: 'TRIGGER_SKILL_SLOT', slotIndex: sk }, PROVISIONAL_CONFIG).state;
        }
        const intents = planTurnMoves(st, PROVISIONAL_CONFIG, 'SKILLED');
        for (const intent of intents) {
          const gaugeBefore =
            st.phase.kind === 'MOVING' ? st.phase.hoverGauge : PROVISIONAL_CONFIG.maxHoverGauge;
          const res = reduce(st, intent, PROVISIONAL_CONFIG);
          st = res.state;
          const zappedWithGauge = res.events.some(
            (ev) => ev.type === 'WIRE_ZAPPED' && gaugeBefore > 0,
          );
          expect(zappedWithGauge).toBe(false);
        }
        let steps = 0;
        while (
          st.phase.kind !== 'IDLE' &&
          st.phase.kind !== 'VICTORY' &&
          st.phase.kind !== 'DEFEAT' &&
          steps < 200
        ) {
          st = reduce(st, { type: 'TICK', dtMs: 250 }, PROVISIONAL_CONFIG).state;
          steps += 1;
        }
      }
    }

    const cleanFloor = runBalanceMatrix(PROVISIONAL_CONFIG, {
      seed: 4242,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: ['basic'],
      partyPresetIds: ['default', 'control', 'weak'],
      profiles: ['FLOOR'],
      includeNoneBaseline: false,
    });
    const cleanTurnCombos = cleanFloor.results.flatMap((r) => r.turns.map((t) => t.baseCombos));
    expect(cleanTurnCombos.length).toBeGreaterThan(0);
    expect(cleanTurnCombos.every((c) => c >= 3)).toBe(true);
  });

  it('aggregates per-combination means across multiple seeds and separates SKILLED vs FLOOR hazard stats', () => {
    const harnessConfig = { ...PROVISIONAL_CONFIG, skyfall: false };
    const multi = runMultiSeedBalance(harnessConfig, {
      seeds: [1001, 4242],
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      enemyPresetIds: ['basic', 'tape_wire'],
      partyPresetIds: ['default'],
      includeNoneBaseline: false,
    });
    expect(multi.seeds).toEqual([1001, 4242]);
    expect(multi.summary.seedCount).toBe(2);
    expect(multi.summary.profileHazardStats.map((h) => h.profile)).toEqual([
      'FLOOR',
      'BASELINE',
      'SKILLED',
    ]);
    expect(multi.summary.skilledBeatsBaselineAllSeeds).toBe(true);
    const text = formatMultiSeedBalanceReport(multi);
    expect(text).toContain('다중 시드 밸런스 하네스');
    expect(text).toContain('단일 시드 최악');
    expect(text).toContain('프로파일별 조작·피격 분리');
    expect(text).toContain('[하드 게이트 결과]');
    expect(text).toContain('[진단 경고 (기존 수치 기준 — 미달 사실 유지)]');
  });

  it('separates hard gates from diagnostic numeric warnings without hiding warning failures', () => {
    const baseTurn = (
      turnNumber: number,
      baseCombos: number,
      leaderMultiplier: number,
      netDamage: number,
    ) => ({
      turnNumber,
      baseCombos,
      totalCombos: baseCombos,
      shapes: [] as const,
      leaderTier: leaderMultiplier > 1 ? ('floor' as const) : ('none' as const),
      leaderMultiplier,
      leaderBonusCombos: 0,
      leaderReductionRate: 0,
      netDamage,
      absorbedAmount: 0,
      enemyHpAfter: 0,
      playerHpAfter: 100,
      usedSkill: false,
      usedHover: false,
      usedRotate: false,
      wireZaps: 0,
      poisonHits: 0,
      tapeBlocks: 0,
    });

    const diagOnlyReport = evaluateBalanceReport(
      42,
      [
        {
          scenarioId: 'f',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'FLOOR',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 2000,
          totalAbsorbed: 0,
          avgDps: 1000,
          minLeaderMultiplier: 1.0,
          avgLeaderMultiplier: 1.6,
          floorCollapseTurns: 1,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [baseTurn(1, 2, 1.0, 500), baseTurn(2, 4, 2.2, 1500)],
        },
        {
          scenarioId: 'b1',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'weak',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'BASELINE',
          outcome: 'VICTORY',
          turnsPlayed: 6,
          totalNetDamage: 6000,
          totalAbsorbed: 0,
          avgDps: 1000,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 6,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
        {
          scenarioId: 'b2',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'BASELINE',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 6000,
          totalAbsorbed: 0,
          avgDps: 3000,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
        {
          scenarioId: 's',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'SKILLED',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 6400,
          totalAbsorbed: 0,
          avgDps: 3200,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
      ],
      PROVISIONAL_CONFIG.balanceThresholds,
    );

    expect(diagOnlyReport.summary.hardGatesPassed).toBe(true);
    expect(diagOnlyReport.summary.diagnosticsPassed).toBe(false);
    expect(diagOnlyReport.summary.floor3PlusCollapseTurns).toBe(0);
    expect(diagOnlyReport.summary.diagnosticWarnings.length).toBeGreaterThanOrEqual(3);

    const hardFailReport = evaluateBalanceReport(
      42,
      [
        {
          scenarioId: 'f',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'FLOOR',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 6000,
          totalAbsorbed: 0,
          avgDps: 3000,
          minLeaderMultiplier: 1.0,
          avgLeaderMultiplier: 1.0,
          floorCollapseTurns: 2,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [baseTurn(1, 3, 1.0, 3000), baseTurn(2, 4, 1.0, 3000)],
        },
        {
          scenarioId: 'b',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'BASELINE',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 4000,
          totalAbsorbed: 0,
          avgDps: 2000,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
        {
          scenarioId: 's',
          seed: 42,
          enemyPresetId: 'basic',
          partyPresetId: 'default',
          leaderSlotIndex: 0,
          leaderPolicyKind: 'SELECTABLE_SLOT',
          leaderId: 'leader-multicolor',
          leaderName: '다속성 공명',
          profile: 'SKILLED',
          outcome: 'VICTORY',
          turnsPlayed: 2,
          totalNetDamage: 3000,
          totalAbsorbed: 0,
          avgDps: 1500,
          minLeaderMultiplier: 2.2,
          avgLeaderMultiplier: 2.2,
          floorCollapseTurns: 0,
          activeLeaderTurns: 2,
          softLock: false,
          earlyDeath: false,
          wireZaps: 0,
          tapeBlocks: 0,
          poisonHits: 0,
          hoverUses: 0,
          rotateUses: 0,
          skillUses: 0,
          failureReasons: [],
          turns: [],
        },
      ],
      PROVISIONAL_CONFIG.balanceThresholds,
    );

    expect(hardFailReport.summary.hardGatesPassed).toBe(false);
    expect(hardFailReport.summary.hardGateFailures.some((f) => f.includes('평균 DPS 서열'))).toBe(
      true,
    );
    expect(hardFailReport.summary.hardGateFailures.some((f) => f.includes('FLOOR 3콤보+'))).toBe(
      true,
    );
  });
});
