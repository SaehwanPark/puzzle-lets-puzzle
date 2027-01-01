import type {
  Attribute,
  Board,
  BoardHazards,
  ControlIntent,
  DomainEvent,
  EncounterDef,
  EncounterState,
  EnemyGimmick,
  EnemyPhaseTransition,
  EnemyPresetConfig,
  GameState,
  HazardSpec,
  PartyUnit,
  OwnedTelegraph,
  TelegraphedBoardHazard,
} from '../types';

import type { EvolutionBranchId, UnitEvolutionCatalog } from './run-evolution';

export type RunPhase =
  | 'SCOUT'
  | 'BATTLE'
  | 'DRAFT_REWARD'
  | 'BONUS_REWARD'
  | 'EVOLVE_REWARD'
  | 'RUN_VICTORY'
  | 'RUN_DEFEAT';

export type FloorRewardSpec =
  | { readonly kind: 'draft_3'; readonly fallback?: 'bonus_choice' }
  | { readonly kind: 'bonus_choice'; readonly zoneGrowth?: true }
  | { readonly kind: 'evolve_choice' }
  | { readonly kind: 'none' };

export type RunBonusEffect =
  | { readonly kind: 'HEAL_RATIO'; readonly ratio: number }
  | { readonly kind: 'RUN_ATK_BOOST'; readonly rate: number }
  | { readonly kind: 'SERVICE_ACTIVE' };

export interface RunBonusOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly effect: RunBonusEffect;
}

type OptionOf<K extends RunBonusEffect['kind']> = RunBonusOption & {
  readonly effect: Extract<RunBonusEffect, { kind: K }>;
};

export interface RunModifiers {
  /** Additive bonus applied to each active unit's baseAtk on battle start (e.g. 0.15 = +15%). */
  readonly atkBonusRate: number;
  /** Reserved flat max HP modifier for future rewards (default 0). */
  readonly bonusMaxHp: number;
}

/** Progress and art packs are independent. Multiple zones may share a theme. */
export interface RunZone {
  readonly index: number;
  readonly name: string;
  readonly theme:
    | 'stone'
    | 'machinery'
    | 'spire'
    | 'waterway'
    | 'foundry'
    | 'library'
    | 'orbit'
    | 'alignment'
    | 'wave'
    | 'origin';
  readonly backdrop:
    | 'gallery'
    | 'engine'
    | 'spire'
    | 'waterway'
    | 'foundry'
    | 'library'
    | 'orbit'
    | 'alignment'
    | 'wave'
    | 'origin'
    | 'procedural';
}

export interface FloorDef {
  readonly id: string;
  readonly floorNumber: number;
  readonly title: string;
  readonly badge?: 'mid_boss' | 'boss' | 'elite' | 'rest';
  readonly zone?: RunZone;
  readonly briefing?: string;
  /** A route ending, after the final reward. No save or continuation is implied. */
  readonly exit?: 'checkpoint';
  readonly interFloorHealRatio?: number;
  /** Optional explicit formation in place of the floor's single preset. */
  readonly encounter?: EncounterDef;
  readonly enemyPresetId: string;
  readonly enemyMaxHp: number;
  readonly reward: FloorRewardSpec;
  /** Recovery vs partial recharge. Never include a second source of attack growth. */
  readonly serviceOffer?: readonly [
    recovery: OptionOf<'HEAL_RATIO'>,
    skills: OptionOf<'SERVICE_ACTIVE'>,
  ];
  readonly enemyNameOverride?: string;
  readonly enemyAttrOverride?: Attribute;
  readonly enemyGimmicksOverride?: readonly EnemyGimmick[];
  readonly initialHazardsOverride?: readonly HazardSpec[];
  readonly initialTelegraphsOverride?: readonly TelegraphedBoardHazard[];
  readonly hazardScriptOverride?: readonly HazardSpec[];
  readonly phaseTransitionOverride?: EnemyPhaseTransition;
}

export interface RunConfig {
  readonly floors: readonly FloorDef[];
  readonly unitPool: readonly PartyUnit[];
  readonly bonusPool: readonly RunBonusOption[];
  readonly startingRoster: readonly PartyUnit[];
  readonly startingActiveUnitIds: readonly string[];
  /** Unit IDs placed on the bench at run start (empty array = 4 active + 0 bench) [PROVISIONAL]. */
  readonly startingBenchIds: readonly string[];
  readonly maxActiveUnits: number;
  /** null means unlimited bench size [PROVISIONAL]. */
  readonly maxBenchSize: number | null;
  /** Fraction of maxPlayerHp healed automatically after clearing a floor [PROVISIONAL]. */
  readonly interFloorHealRatio: number;
  /** Units on the bench during floor N start floor N+1 with skill cooldown 0 [PROVISIONAL]. */
  readonly benchRestPrecharge: boolean;
  /** Number of candidate units presented per draft reward [PROVISIONAL]. */
  readonly draftChoiceCount: number;
  /** When false, players must recruit one of the offered draft candidates [PROVISIONAL]. */
  readonly allowDraftSkip: boolean;
  readonly skillKeyLabels: readonly [string, string, string, string];
  /** Optional A/B evolution catalog indexed by unit ID [PROVISIONAL]. */
  readonly evolutionCatalog?: UnitEvolutionCatalog;
}

export interface RunState {
  readonly phase: RunPhase;
  readonly runSeed: number;
  readonly draftRngState: number;
  readonly floorIndex: number;
  readonly roster: readonly PartyUnit[];
  readonly activeUnitIds: readonly string[];
  readonly benchUnitIds: readonly string[];
  readonly leaderSlotIndex: number;
  readonly playerHp: number;
  readonly maxPlayerHp: number;
  readonly runModifiers: RunModifiers;
  /** Unit IDs that sat on the bench during the immediately preceding cleared floor. */
  readonly restedUnitIds: readonly string[];
  /** Skill cooldowns carried per unit ID across floors. */
  readonly unitCooldowns: Readonly<Record<string, number>>;
  /** Evolution branch selected per unit ID during the current run. */
  readonly evolvedUnits: Readonly<Record<string, EvolutionBranchId>>;
  readonly pendingDraftUnitIds: readonly string[];
  readonly pendingBonusOptions: readonly RunBonusOption[];
  readonly lastFloorHealAmount: number;
  readonly lastBattleTurns: number;
  readonly totalTurnsPlayed: number;
  readonly battle: GameState | null;
}

export type RunIntent =
  | {
      readonly type: 'SWAP_ROSTER_UNIT';
      readonly activeSlotIndex: number;
      readonly benchUnitId: string;
    }
  | { readonly type: 'SELECT_RUN_LEADER'; readonly slotIndex: number }
  | { readonly type: 'START_FLOOR_BATTLE' }
  | { readonly type: 'PICK_DRAFT_UNIT'; readonly unitId: string }
  | { readonly type: 'SKIP_DRAFT' }
  | { readonly type: 'PICK_RUN_BONUS'; readonly bonusId: string }
  | {
      readonly type: 'PICK_EVOLUTION';
      readonly unitId: string;
      readonly branch: EvolutionBranchId;
    }
  | { readonly type: 'RESTART_RUN'; readonly seed?: number }
  | { readonly type: 'BATTLE_INTENT'; readonly intent: ControlIntent };

export type RunEvent =
  | {
      readonly type: 'ROSTER_SWAPPED';
      readonly activeSlotIndex: number;
      readonly outgoingUnitId: string;
      readonly incomingUnitId: string;
    }
  | { readonly type: 'RUN_LEADER_CHANGED'; readonly slotIndex: number; readonly unitId: string }
  | {
      readonly type: 'FLOOR_BATTLE_STARTED';
      readonly floorIndex: number;
      readonly floorNumber: number;
    }
  | {
      readonly type: 'FLOOR_CLEARED';
      readonly floorIndex: number;
      readonly floorNumber: number;
      readonly turnsPlayed: number;
      /** Only automatic service needs a receipt on the following scout. */
      readonly autoService?: { readonly reducedSkills: number };
      readonly healAmount: number;
      readonly playerHp: number;
    }
  | {
      readonly type: 'DRAFT_OFFERED';
      readonly floorNumber: number;
      readonly unitIds: readonly string[];
    }
  | {
      readonly type: 'DRAFT_UNIT_PICKED';
      readonly floorNumber: number;
      readonly unitId: string;
    }
  | { readonly type: 'DRAFT_SKIPPED'; readonly floorNumber: number }
  | {
      readonly type: 'BONUS_OFFERED';
      readonly floorNumber: number;
      readonly bonusIds: readonly string[];
    }
  | {
      readonly type: 'RUN_BONUS_PICKED';
      readonly bonusId: string;
      readonly effectKind: RunBonusEffect['kind'];
      readonly healAmount: number;
      readonly atkBonusRate: number;
    }
  | {
      readonly type: 'EVOLVE_OFFERED';
      readonly floorNumber: number;
      readonly unitIds: readonly string[];
    }
  | {
      readonly type: 'UNIT_EVOLVED';
      readonly floorNumber: number;
      readonly unitId: string;
      readonly branch: EvolutionBranchId;
      readonly evolvedTitle: string;
    }
  | { readonly type: 'RUN_WON'; readonly totalTurns: number; readonly playerHp: number }
  | { readonly type: 'RUN_LOST'; readonly floorNumber: number; readonly totalTurns: number }
  | { readonly type: 'RUN_RESTARTED'; readonly seed: number };

export interface RunTransitionResult {
  /** The actual final frame when an empty reward advances straight to scout. */
  readonly clearedBattle?: GameState;
  readonly state: RunState;
  readonly runEvents: readonly RunEvent[];
  readonly battleEvents: readonly DomainEvent[];
}

export interface FloorScoutPreview {
  readonly encounter: EncounterState;
  readonly floor: FloorDef;
  readonly floorSeed: number;
  readonly enemyPreset: EnemyPresetConfig;
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly telegraphedHazards: readonly OwnedTelegraph[];
}

export type HazardSummaryKind = 'lock' | 'dark' | 'cloud' | 'poison' | 'tape' | 'roulette' | 'wire';

export interface UpcomingBossPreview {
  readonly floor: FloorDef;
  readonly enemyPreset: EnemyPresetConfig;
  readonly floorsRemaining: 1 | 2;
  readonly hazardKinds: readonly HazardSummaryKind[];
  readonly phaseShiftThresholdRatio?: number;
  readonly phaseShiftAttr?: Attribute;
}
