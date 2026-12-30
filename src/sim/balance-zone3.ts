import { resolveFloorEnemyPreset } from '../domain/run/run-battle-bridge';
import type { RunConfig } from '../domain/run/run-types';
import type { GameConfig } from '../domain/types';
import { round2, round3 } from './aggregate';
import { runScenario } from './runner';
import type { BalanceThresholds, ExecutionProfile } from './types';

export interface Zone3FloorBalanceRow {
  readonly floorNumber: number;
  readonly enemyName: string;
  readonly enemyAttr: string;
  readonly runs: number;
  readonly clears: number;
  readonly defeats: number;
  readonly avgTurns: number;
  readonly minHpRatio: number;
  readonly avgDps: number;
}

export interface Zone3BalanceSummary {
  readonly seeds: readonly number[];
  readonly rows: readonly Zone3FloorBalanceRow[];
  readonly avgTurnsZone3: number;
  readonly floor15Runs: number;
  readonly floor15PhaseShifts: number;
  readonly floor15PhaseShiftRate: number | null;
}

/**
 * Runs a supplemental 15F Zone 3 (11-15F) balance check using actual floor overrides
 * without altering the core 1800-scenario sandbox preset matrix or relaxing any diagnostics.
 */
export function runZone3BalanceDiagnostic(
  runConfig: RunConfig,
  gameConfig: GameConfig,
  seeds: readonly number[],
  thresholds: BalanceThresholds,
  profiles: readonly ExecutionProfile[] = ['BASELINE', 'SKILLED'],
): Zone3BalanceSummary {
  const z3Floors = runConfig.floors.filter((f) => f.floorNumber >= 11);
  const partyIds =
    gameConfig.partyPresets && gameConfig.partyPresets.length > 0
      ? gameConfig.partyPresets.map((p) => p.id)
      : ['default'];

  const rows: Zone3FloorBalanceRow[] = [];
  let floor15Runs = 0;
  let floor15PhaseShifts = 0;

  for (const floor of z3Floors) {
    const preset = resolveFloorEnemyPreset(floor, gameConfig);
    const scopedConfig: GameConfig = {
      ...gameConfig,
      enemyPresets: [preset],
      defaultEnemyPresetId: preset.id,
    };

    let clears = 0;
    let defeats = 0;
    let turnsSum = 0;
    let dpsSum = 0;
    let minHpRatio = 1;
    let totalRuns = 0;

    for (const seed of seeds) {
      for (const partyPresetId of partyIds) {
        for (const profile of profiles) {
          const res = runScenario(
            {
              scenarioId: `z3__F${floor.floorNumber}__${partyPresetId}__L0__${profile}`,
              seed,
              enemyPresetId: preset.id,
              partyPresetId,
              leaderSlotIndex: 0,
              leaderPolicy: { kind: 'SELECTABLE_SLOT' },
              profile,
            },
            scopedConfig,
            thresholds,
          );
          totalRuns += 1;
          turnsSum += res.turnsPlayed;
          dpsSum += res.avgDps;
          if (res.outcome === 'VICTORY') clears += 1;
          if (res.outcome === 'DEFEAT') defeats += 1;
          for (const turn of res.turns) {
            const r =
              gameConfig.player.maxHp > 0 ? turn.playerHpAfter / gameConfig.player.maxHp : 0;
            if (r < minHpRatio) minHpRatio = Math.max(0, r);
          }
          if (floor.floorNumber === 15) {
            floor15Runs += 1;
            const threshold = preset.phaseTransition?.hpRatioThreshold;
            if (
              threshold !== undefined &&
              res.turns.some(
                (t) => t.enemyHpAfter > 0 && t.enemyHpAfter <= Math.floor(preset.maxHp * threshold),
              )
            ) {
              floor15PhaseShifts += 1;
            }
          }
        }
      }
    }

    rows.push({
      floorNumber: floor.floorNumber,
      enemyName: preset.name,
      enemyAttr: preset.attr,
      runs: totalRuns,
      clears,
      defeats,
      avgTurns: totalRuns > 0 ? round2(turnsSum / totalRuns) : 0,
      minHpRatio: round3(minHpRatio),
      avgDps: totalRuns > 0 ? round2(dpsSum / totalRuns) : 0,
    });
  }

  const avgTurnsZone3 =
    rows.length > 0 ? round2(rows.reduce((s, r) => s + r.avgTurns, 0) / rows.length) : 0;

  return {
    seeds,
    rows,
    avgTurnsZone3,
    floor15Runs,
    floor15PhaseShifts,
    floor15PhaseShiftRate: floor15Runs > 0 ? round3(floor15PhaseShifts / floor15Runs) : null,
  };
}

export function formatZone3BalanceDiagnostic(summary: Zone3BalanceSummary): string {
  const lines: string[] = [];
  lines.push('');
  lines.push('[15층 확장 보조 진단 — 3구역(11~15F) 실전 층 프리셋 (기본 3파티 × L0)]');
  lines.push('층  | 적 이름          | 속성  | 클리어  | 패배 | 평균턴 | 최저HP | 평균DPS');
  lines.push('----+------------------+-------+---------+------+--------+--------+--------');
  for (const r of summary.rows) {
    lines.push(
      `${`${r.floorNumber}F`.padStart(3)} | ${r.enemyName.padEnd(16)} | ${r.enemyAttr.padEnd(5)} | ${`${r.clears}/${r.runs}`.padStart(7)} | ${String(r.defeats).padStart(4)} | ${`${r.avgTurns.toFixed(2)}T`.padStart(6)} | ${`${Math.round(r.minHpRatio * 100)}%`.padStart(6)} | ${r.avgDps.toFixed(0).padStart(7)}`,
    );
  }
  lines.push(
    `3구역 평균: ${summary.avgTurnsZone3.toFixed(2)}T/F | 15F 50% 이하 페이즈 전환 도달: ${summary.floor15PhaseShifts}/${summary.floor15Runs} (${summary.floor15PhaseShiftRate !== null ? `${(summary.floor15PhaseShiftRate * 100).toFixed(1)}%` : '-'})`,
  );
  return lines.join('\n');
}
