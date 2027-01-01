import type { EvolutionBranchId, UnitEvolutionCatalog } from '../../domain/run/run-evolution';
import type {
  FloorDef,
  FloorScoutPreview,
  RunBonusOption,
  RunIntent,
  RunModifiers,
  RunState,
} from '../../domain/run/run-types';
import type { Attribute, PartyUnit, ShapeTag } from '../../domain/types';
import type { ExecutionProfile } from '../types';

export type RunPolicyId =
  'NO_SWAP_PASSIVE' | 'WORST_DRAFT_NO_COUNTER' | 'RANDOM_DRAFT_GREEDY' | 'SCOUT_COUNTER_SWAP';

export const RUN_POLICY_IDS: readonly RunPolicyId[] = [
  'NO_SWAP_PASSIVE',
  'WORST_DRAFT_NO_COUNTER',
  'RANDOM_DRAFT_GREEDY',
  'SCOUT_COUNTER_SWAP',
] as const;

export const RUN_BATTLE_PROFILES: readonly ExecutionProfile[] = ['BASELINE', 'SKILLED'] as const;

/** NOVICE is a diagnostic input, outside both legacy gate populations. */
export type RunBattleProfile = ExecutionProfile | 'NOVICE';

export interface RunPolicyContext {
  readonly runSeed: number;
  readonly state: RunState;
  readonly currentFloor: FloorDef;
  readonly currentFloorPreview?: FloorScoutPreview | null;
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly bossFloorPreview: FloorScoutPreview | null;
  readonly evolutionCatalog?: UnitEvolutionCatalog;
}

export interface EvolutionDecision {
  readonly unitId: string;
  readonly branch: EvolutionBranchId;
}

export interface ScoutSwapPlan {
  readonly activeSlotIndex: number;
  readonly benchUnitId: string;
}

export interface ScoutLoadoutPlan {
  readonly swaps: readonly ScoutSwapPlan[];
  readonly leaderSlotIndex: number | null;
}

/**
 * Pure strategy interface controlling macro run decisions without touching combat AI.
 */
export interface RunPolicy {
  readonly id: RunPolicyId;
  readonly label: string;
  readonly description: string;
  pickDraft(candidates: readonly PartyUnit[], ctx: RunPolicyContext): string;
  pickBonus(options: readonly RunBonusOption[], ctx: RunPolicyContext): string;
  pickEvolution(
    state: RunState,
    eligibleUnitIds: readonly string[],
    ctx: RunPolicyContext,
  ): EvolutionDecision | null;
  planScoutLoadout(
    preview: FloorScoutPreview,
    activeUnits: readonly PartyUnit[],
    benchUnits: readonly PartyUnit[],
    ctx: RunPolicyContext,
  ): ScoutLoadoutPlan;
}

export interface RunFloorTurnTrace {
  readonly turnNumber: number;
  /** First wave, including skill-created matches. Null means no resolution was observed. */
  readonly directCombos: number | null;
  readonly skyfallCombos: number | null;
  readonly leaderBonusCombos: number;
  readonly directAttackMatches: number;
  readonly directRows: number;
  readonly directHealCross: boolean;
  readonly supply: {
    readonly target: Attribute;
    readonly total: number;
    readonly visible: number;
    readonly brushActive: boolean;
    readonly minCooldown: number | null;
    readonly castBy: 'leader' | 'sub' | null;
    readonly directMatches: number;
  } | null;
  readonly voided: boolean;
  readonly piercedVoid: boolean;
  readonly resolveTriggered: boolean;
  readonly absorbBypassActive: boolean;
  readonly baseCombos: number;
  readonly totalCombos: number;
  readonly shapes: readonly ShapeTag[];
  readonly leaderTier: 'full' | 'floor' | 'none';
  readonly leaderMultiplier: number;
  readonly netDamage: number;
  readonly absorbedAmount: number;
  readonly enemyHpAfter: number;
  readonly playerHpAfter: number;
}

export interface FloorScoutSnapshot {
  readonly floorIndex: number;
  readonly floorNumber: number;
  readonly playerHp: number;
  readonly maxPlayerHp: number;
  readonly leaderSlotIndex: number;
  readonly activeUnitIds: readonly string[];
  readonly benchUnitIds: readonly string[];
  readonly rosterIds: readonly string[];
  readonly runModifiers: RunModifiers;
  readonly restedUnitIds: readonly string[];
  readonly unitCooldowns: Readonly<Record<string, number>>;
  readonly evolvedUnits: Readonly<Record<string, EvolutionBranchId>>;
}

export interface FloorRunResult {
  readonly floorIndex: number;
  readonly floorNumber: number;
  readonly floorId: string;
  readonly enemyPresetId: string;
  readonly outcome: 'VICTORY' | 'DEFEAT' | 'SOFT_LOCK' | 'TIMEOUT';
  readonly turnsPlayed: number;
  readonly playerHpStart: number;
  readonly playerHpEnd: number;
  readonly totalNetDamage: number;
  readonly zeroProgressStreakMax: number;
  readonly softLock: boolean;
  readonly earlyDeath: boolean;
  readonly phaseTransitionTriggered: boolean;
  readonly swapCount: number;
  readonly activeUnitIds: readonly string[];
  readonly leaderSlotIndex: number;
  readonly leaderUnitId: string;
  readonly atkBonusRate: number;
  readonly offeredUnitIds: readonly string[];
  readonly draftPickedUnitId: string | null;
  readonly bonusPickedId: string | null;
  readonly evolutionPicked: EvolutionDecision | null;
  readonly turns: readonly RunFloorTurnTrace[];
}

export interface RunRecord {
  readonly runId: string;
  readonly seed: number;
  readonly runPolicyId: RunPolicyId;
  readonly battleProfile: RunBattleProfile;
  readonly outcome: 'RUN_VICTORY' | 'RUN_DEFEAT' | 'SOFT_LOCK' | 'TIMEOUT';
  readonly reachedFloorNumber: number;
  readonly totalTurns: number;
  readonly finalHp: number;
  readonly maxHp: number;
  readonly minHpRatio: number;
  readonly lowestHpFloorNumber: number;
  readonly totalSwaps: number;
  readonly softLockCount: number;
  readonly earlyDeathCount: number;
  readonly draftHistory: readonly string[];
  readonly deployedUnitIds: readonly string[];
  readonly bonusHistory: readonly string[];
  readonly evolutionHistory: readonly EvolutionDecision[];
  readonly floors: readonly FloorRunResult[];
  readonly scoutSnapshots: readonly FloorScoutSnapshot[];
  readonly intents: readonly RunIntent[];
}

export interface RunBookmarkRef {
  readonly seed: number;
  readonly runPolicyId: RunPolicyId;
  readonly battleProfile: RunBattleProfile;
  readonly targetFloor: number;
}

export interface RunScenarioBookmark extends RunBookmarkRef {
  readonly bookmarkId: string;
  readonly label: string;
  readonly outcome: RunRecord['outcome'];
  readonly reason: string;
  readonly reachedFloorNumber: number;
  readonly targetFloorHp: number;
  readonly maxHp: number;
  readonly totalTurns: number;
}

export interface PolicyProfileStats {
  readonly runPolicyId: RunPolicyId;
  readonly battleProfile: ExecutionProfile;
  readonly totalRuns: number;
  readonly clearedRuns: number;
  readonly clearRate: number;
  readonly defeatRuns: number;
  readonly softLockRuns: number;
  readonly timeoutRuns: number;
  readonly earlyDeathRuns: number;
  readonly avgTotalTurnsAll: number;
  readonly avgTotalTurnsCleared: number | null;
  readonly avgSwaps: number;
  readonly avgFinalHpCleared: number | null;
}

export interface RunFloorBattleDiagnostic {
  readonly totalTurns: number;
  readonly minLeaderMultiplier: number | null;
  readonly floorCollapseTurns: number;
  readonly floorCollapseRate: number;
  readonly floor3PlusTotalTurns: number;
  readonly floor3PlusCollapseTurns: number;
  readonly floor3PlusCollapseRate: number;
  readonly minFloorMultThreshold: number;
  readonly floorMultPassed: boolean;
}

export interface RunDeadUnitDiagnostic {
  readonly poolUnitIds: readonly string[];
  readonly scoutDraftedUnitIds: readonly string[];
  readonly scoutDeployedUnitIds: readonly string[];
  readonly neverDraftedUnitIds: readonly string[];
  readonly neverDeployedUnitIds: readonly string[];
}

export interface RunUnitSelectionStat {
  readonly unitId: string;
  readonly name: string;
  readonly roleTag: PartyUnit['roleTag'];
  readonly isStarter: boolean;
  readonly offeredCount: number;
  readonly pickedCount: number;
  readonly pickRate: number | null;
  readonly deployedRunCount: number;
  readonly deployedFloorCount: number;
  readonly status:
    'starter' | 'active' | 'never_offered' | 'offered_not_picked' | 'picked_not_deployed';
}

export interface RunFloorZoneStat {
  readonly floorNumber: number;
  readonly zoneIndex: number;
  readonly enemyPresetId: string;
  readonly runCount: number;
  readonly avgTurnsAll: number;
  readonly avgTurnsScout: number | null;
  readonly avgTurnsNoSwap: number | null;
  readonly avgTurnsWorst: number | null;
  readonly avgMinHpRatio: number;
  readonly lowestHpRatio: number;
  readonly defeatCount: number;
  readonly softLockCount: number;
  readonly timeoutCount: number;
}

export interface RunZoneDifficultySummary {
  readonly zone1AvgTurnsPerFloor: number;
  readonly zone2AvgTurnsPerFloor: number;
  readonly zone3AvgTurnsPerFloor: number;
  readonly zoneTurnJumpRatio: number | null;
  readonly zone3VsZone2TurnJumpRatio: number | null;
  readonly zone3VsZone1TurnJumpRatio: number | null;
  readonly zone1LowestHpRatio: number;
  readonly zone2LowestHpRatio: number;
  readonly zone3LowestHpRatio: number;
  readonly zone2EntryDeathCount: number;
  readonly zone3EntryDeathCount: number;
  readonly floor11AvgTurns: number | null;
  readonly floor11LowestHpRatio: number | null;
  readonly floor15AvgTurns: number | null;
  readonly floor15LowestHpRatio: number | null;
  readonly floor15DefeatCount: number;
  readonly floor15RunCount: number;
  readonly floor15PhaseShiftCount: number;
  readonly floor15PhaseShiftRate: number | null;
  readonly maxFloorAvgTurns: number;
  readonly maxFloorAvgTurnsNumber: number;
}

export interface RunGateCheck {
  readonly id: string;
  readonly label: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface RunDiagnosticItem {
  readonly id: string;
  readonly label: string;
  readonly warned: boolean;
  readonly detail: string;
}

export interface RunSimSummary {
  readonly totalRuns: number;
  readonly clearedRuns: number;
  readonly defeatRuns: number;
  readonly softLockCount: number;
  readonly timeoutCount: number;
  readonly earlyDeathCount: number;
  readonly zone2EntryDeathCount: number;
  readonly zone3EntryDeathCount: number;
  readonly worstDraftSkilledClearRate: number;
  readonly runTtkSpreadRatio: number | null;
  readonly runTtkSpreadBasis: string;
  readonly hardGatesPassed: boolean;
  readonly diagnosticsPassed: boolean;
  readonly hardGates: readonly RunGateCheck[];
  readonly diagnostics: readonly RunDiagnosticItem[];
  readonly policyProfileStats: readonly PolicyProfileStats[];
  readonly battleFloorDiagnostic: RunFloorBattleDiagnostic;
  readonly deadUnitDiagnostic: RunDeadUnitDiagnostic;
  readonly unitSelectionStats: readonly RunUnitSelectionStat[];
  readonly floorStats: readonly RunFloorZoneStat[];
  readonly zoneSummary: RunZoneDifficultySummary;
}

export interface RunSimReport {
  readonly seeds: readonly number[];
  readonly policyIds: readonly RunPolicyId[];
  readonly battleProfiles: readonly ExecutionProfile[];
  readonly elapsedMs: number;
  readonly runs: readonly RunRecord[];
  readonly summary: RunSimSummary;
  readonly topVulnerableBookmarks: readonly RunScenarioBookmark[];
}
