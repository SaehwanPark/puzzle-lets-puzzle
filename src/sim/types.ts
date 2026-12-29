import type { LeaderSlotPolicy, ShapeTag } from '../domain/types';

export type ExecutionProfile = 'FLOOR' | 'BASELINE' | 'SKILLED';

export const EXECUTION_PROFILES: readonly ExecutionProfile[] = [
  'FLOOR',
  'BASELINE',
  'SKILLED',
] as const;

export interface BalanceThresholds {
  readonly maxTurns: number;
  readonly maxTtkSpreadRatio: number;
  readonly maxDpsSpreadRatio: number;
  readonly minFloorMultiplier: number;
  /**
   * [PROVISIONAL] 3콤보 이상(baseCombos >= 3) FLOOR 턴의 리더 배수 1.0x 추락률 하드 게이트 상한.
   * 실측(d87836d, 5시드): 45/2491턴(1.81%) — leader-combo/shape는 0건,
   * leader-heal-cross 37건(회복 미매칭) + leader-multicolor 8건(2색 3콤보).
   * 단일 리더 floor 회귀(예: Slice 2c-2 shape 추락만으로 전체 ~7.5%)를 즉시 포착하도록 0.03(3.0%)으로 격리.
   */
  readonly maxFloor3PlusCollapseRate: number;
}

export interface ScenarioDef {
  readonly scenarioId: string;
  readonly seed: number;
  readonly enemyPresetId: string;
  readonly partyPresetId: string;
  readonly leaderSlotIndex: number;
  readonly leaderPolicy: LeaderSlotPolicy;
  readonly profile: ExecutionProfile;
}

export type ScenarioOutcome = 'VICTORY' | 'DEFEAT' | 'TIMEOUT' | 'SOFT_LOCK';

export interface TurnTrace {
  readonly turnNumber: number;
  readonly baseCombos: number;
  readonly totalCombos: number;
  readonly shapes: readonly ShapeTag[];
  readonly leaderTier: 'full' | 'floor' | 'none';
  readonly leaderMultiplier: number;
  readonly leaderBonusCombos: number;
  readonly leaderReductionRate: number;
  readonly netDamage: number;
  readonly absorbedAmount: number;
  readonly enemyHpAfter: number;
  readonly playerHpAfter: number;
  readonly usedSkill: boolean;
  readonly usedHover: boolean;
  readonly usedRotate: boolean;
  readonly wireZaps: number;
  readonly poisonHits: number;
  readonly tapeBlocks: number;
}

export interface ScenarioResult {
  readonly scenarioId: string;
  readonly seed: number;
  readonly enemyPresetId: string;
  readonly partyPresetId: string;
  readonly leaderSlotIndex: number;
  readonly leaderPolicyKind: LeaderSlotPolicy['kind'];
  readonly leaderId: string;
  readonly leaderName: string;
  readonly profile: ExecutionProfile;
  readonly outcome: ScenarioOutcome;
  readonly turnsPlayed: number;
  readonly totalNetDamage: number;
  readonly totalAbsorbed: number;
  readonly avgDps: number;
  readonly minLeaderMultiplier: number;
  readonly avgLeaderMultiplier: number;
  readonly floorCollapseTurns: number;
  readonly activeLeaderTurns: number;
  readonly softLock: boolean;
  readonly earlyDeath: boolean;
  readonly wireZaps: number;
  readonly tapeBlocks: number;
  readonly poisonHits: number;
  readonly hoverUses: number;
  readonly rotateUses: number;
  readonly skillUses: number;
  readonly failureReasons: readonly string[];
  readonly turns: readonly TurnTrace[];
}

export interface ProfileHazardStats {
  readonly profile: ExecutionProfile;
  readonly wireZaps: number;
  readonly tapeBlocks: number;
  readonly poisonHits: number;
  readonly hoverUses: number;
  readonly rotateUses: number;
  readonly skillUses: number;
  readonly avgDps: number;
  readonly oneTurnKills: number;
  readonly totalRuns: number;
}

export interface GroupSpreadStats {
  readonly enemyPresetId: string;
  readonly profile: ExecutionProfile;
  readonly totalRuns: number;
  readonly clearedRuns: number;
  readonly softLockRuns: number;
  readonly defeatRuns: number;
  readonly minTtk: number | null;
  readonly maxTtk: number | null;
  readonly ttkSpreadRatio: number | null;
  readonly minDps: number;
  readonly maxDps: number;
  readonly dpsSpreadRatio: number;
  readonly noneBaselineAvgTtk: number | null;
  readonly noneBaselineAvgDps: number;
  readonly ttkPassed: boolean;
  readonly dpsPassed: boolean;
}

export interface MultiSeedGroupSpreadStats {
  readonly enemyPresetId: string;
  readonly profile: ExecutionProfile;
  readonly comboCount: number;
  readonly totalRuns: number;
  readonly clearedRuns: number;
  readonly softLockRuns: number;
  readonly defeatRuns: number;
  readonly minMeanTtk: number | null;
  readonly maxMeanTtk: number | null;
  readonly ttkSpreadRatio: number | null;
  readonly minMeanDps: number;
  readonly maxMeanDps: number;
  readonly dpsSpreadRatio: number;
  readonly worstSingleSeedTtkSpreadRatio: number | null;
  readonly worstSingleSeedDpsSpreadRatio: number | null;
  readonly worstSingleSeed: number | null;
  readonly oneTurnKills: number;
  readonly noneBaselineAvgTtk: number | null;
  readonly noneBaselineAvgDps: number;
  readonly ttkPassed: boolean;
  readonly dpsPassed: boolean;
}

export interface DominanceWarning {
  readonly profile: ExecutionProfile;
  readonly leaderId: string;
  readonly leaderName: string;
  readonly avgTtk: number;
  readonly runnerUpLeaderId: string;
  readonly runnerUpAvgTtk: number;
  readonly speedupRatio: number;
}

export interface VulnerableScenarioEntry {
  readonly scenarioId: string;
  readonly label: string;
  readonly seed: number;
  readonly leaderSlotIndex: number;
  readonly leaderPolicyKind: LeaderSlotPolicy['kind'];
  readonly partyPresetId: string;
  readonly enemyPresetId: string;
  readonly profile: ExecutionProfile;
  readonly reason: string;
  readonly outcome: ScenarioOutcome;
  readonly turnsPlayed: number;
  readonly avgDps: number;
  readonly minFloorMult: number;
}

export interface SeedProfileDpsRow {
  readonly seed: number;
  readonly floorAvgDps: number;
  readonly baselineAvgDps: number;
  readonly skilledAvgDps: number;
  readonly skilledWireZaps: number;
  readonly floorWireZaps: number;
  readonly skilledBeatsBaseline: boolean;
  readonly dpsOrderingOk: boolean;
  readonly hasAllProfiles: boolean;
}

export interface BalanceSummary {
  readonly totalScenarios: number;
  readonly activeLeaderScenarios: number;
  readonly noneBaselineScenarios: number;
  readonly softLockCount: number;
  readonly earlyDeathCount: number;
  readonly defeatCount: number;
  readonly timeoutCount: number;
  readonly floorTotalTurns: number;
  readonly floorCollapseTurns: number;
  readonly floorCollapseRate: number;
  readonly floor3PlusTotalTurns: number;
  readonly floor3PlusCollapseTurns: number;
  readonly floor3PlusCollapseRate: number;
  readonly minFloorMultiplier: number | null;
  readonly maxTtkSpreadRatio: number | null;
  readonly maxDpsSpreadRatio: number | null;
  readonly infiniteDpsGroupCount: number;
  readonly totalWireZaps: number;
  readonly totalTapeBlocks: number;
  readonly totalPoisonHits: number;
  readonly totalHoverUses: number;
  readonly totalRotateUses: number;
  readonly totalSkillUses: number;
  readonly profileHazardStats: readonly ProfileHazardStats[];
  readonly dpsOrderingOk: boolean;
  readonly dominanceWarnings: readonly DominanceWarning[];
  readonly hardGatesPassed: boolean;
  readonly hardGateFailures: readonly string[];
  readonly diagnosticsPassed: boolean;
  readonly diagnosticWarnings: readonly string[];
  readonly passed: boolean;
  readonly failedChecks: readonly string[];
}

export interface MultiSeedBalanceSummary extends BalanceSummary {
  readonly seedCount: number;
  readonly worstSingleSeedTtkSpreadRatio: number | null;
  readonly worstSingleSeedDpsSpreadRatio: number | null;
  readonly seedRows: readonly SeedProfileDpsRow[];
  readonly skilledBeatsBaselineAllSeeds: boolean;
  readonly dpsOrderingAllSeedsOk: boolean;
}

export interface BalanceReport {
  readonly seed: number;
  readonly thresholds: BalanceThresholds;
  readonly results: readonly ScenarioResult[];
  readonly groups: readonly GroupSpreadStats[];
  readonly summary: BalanceSummary;
  readonly topVulnerable: readonly VulnerableScenarioEntry[];
}

export interface MultiSeedBalanceReport {
  readonly seeds: readonly number[];
  readonly thresholds: BalanceThresholds;
  readonly perSeedReports: readonly BalanceReport[];
  readonly results: readonly ScenarioResult[];
  readonly groups: readonly MultiSeedGroupSpreadStats[];
  readonly summary: MultiSeedBalanceSummary;
  readonly topVulnerable: readonly VulnerableScenarioEntry[];
}
