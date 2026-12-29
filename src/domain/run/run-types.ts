import type {
  Attribute,
  Board,
  BoardHazards,
  ControlIntent,
  DomainEvent,
  EnemyGimmick,
  EnemyPresetConfig,
  GameState,
  PartyUnit,
  TelegraphedBoardHazard,
} from '../types';

export type RunPhase = 'SCOUT' | 'BATTLE' | 'FLOOR_CLEAR' | 'RUN_VICTORY' | 'RUN_DEFEAT';

export interface FloorDef {
  readonly id: string;
  readonly floorNumber: number;
  readonly title: string;
  readonly badge?: 'mid_boss' | 'boss';
  readonly enemyPresetId: string;
  readonly enemyMaxHp: number;
  readonly enemyNameOverride?: string;
  readonly enemyAttrOverride?: Attribute;
  readonly enemyGimmicksOverride?: readonly EnemyGimmick[];
}

export interface RunConfig {
  readonly floors: readonly FloorDef[];
  readonly startingRoster: readonly PartyUnit[];
  readonly startingActiveUnitIds: readonly string[];
  readonly maxActiveUnits: number;
  /** null means unlimited bench size [PROVISIONAL]. */
  readonly maxBenchSize: number | null;
  /** Fraction of maxPlayerHp healed automatically after clearing a floor [PROVISIONAL]. */
  readonly interFloorHealRatio: number;
  /** Units on the bench during floor N start floor N+1 with skill cooldown 0 [PROVISIONAL]. */
  readonly benchRestPrecharge: boolean;
  readonly skillKeyLabels: readonly [string, string, string, string];
}

export interface RunState {
  readonly phase: RunPhase;
  readonly runSeed: number;
  readonly floorIndex: number;
  readonly roster: readonly PartyUnit[];
  readonly activeUnitIds: readonly string[];
  readonly benchUnitIds: readonly string[];
  readonly leaderSlotIndex: number;
  readonly playerHp: number;
  readonly maxPlayerHp: number;
  /** Unit IDs that sat on the bench during the immediately preceding cleared floor. */
  readonly restedUnitIds: readonly string[];
  /** Skill cooldowns carried per unit ID across floors. */
  readonly unitCooldowns: Readonly<Record<string, number>>;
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
  | { readonly type: 'ADVANCE_FLOOR' }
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
      readonly healAmount: number;
      readonly playerHp: number;
    }
  | { readonly type: 'RUN_WON'; readonly totalTurns: number; readonly playerHp: number }
  | { readonly type: 'RUN_LOST'; readonly floorNumber: number; readonly totalTurns: number }
  | { readonly type: 'RUN_RESTARTED'; readonly seed: number };

export interface RunTransitionResult {
  readonly state: RunState;
  readonly runEvents: readonly RunEvent[];
  readonly battleEvents: readonly DomainEvent[];
}

export interface FloorScoutPreview {
  readonly floor: FloorDef;
  readonly floorSeed: number;
  readonly enemyPreset: EnemyPresetConfig;
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly telegraphedHazards: readonly TelegraphedBoardHazard[];
}
