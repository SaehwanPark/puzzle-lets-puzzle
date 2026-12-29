export type OrbColor = 'fire' | 'water' | 'wood' | 'light' | 'dark' | 'heal';

export const ORB_COLORS: readonly OrbColor[] = [
  'fire',
  'water',
  'wood',
  'light',
  'dark',
  'heal',
] as const;

export type OrbId = string & { readonly __brand: 'OrbId' };

export function createOrbId(raw: string): OrbId {
  return raw as OrbId;
}

export interface GridCoord {
  readonly row: number;
  readonly col: number;
}

export interface BoardDimensions {
  readonly rows: number;
  readonly cols: number;
}

export interface Orb {
  readonly id: OrbId;
  readonly color: OrbColor;
  readonly enhanced: boolean;
}

export interface Board {
  readonly dims: BoardDimensions;
  readonly cells: readonly (readonly Orb[])[];
}

export type GrabMode = 'toggle' | 'hold';

export type SkillEffect =
  | { readonly kind: 'ADD_TIME_MS'; readonly amountMs: number }
  | { readonly kind: 'REFILL_HOVER' }
  | { readonly kind: 'CONVERT_HELD_COLOR'; readonly color: OrbColor }
  | { readonly kind: 'BOOST_TURN_DAMAGE'; readonly multiplier: number };

export interface SkillSlotConfig {
  readonly slotIndex: number;
  readonly keyLabel: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly cooldownTurns: number;
  readonly color: OrbColor;
  readonly effect: SkillEffect;
}

export interface DummyEnemyConfig {
  readonly name: string;
  readonly maxHp: number;
  readonly attackIntervalTurns: number;
  readonly attackDamage: number;
}

export interface PlayerConfig {
  readonly maxHp: number;
}

export type SkyfallOffGravityMatchPolicy = 'clear-without-score' | 'keep';

/**
 * Pure configuration contract injected into the domain reducer.
 * Concrete numbers live outside src/domain (e.g., src/config/provisional.ts).
 */
export interface GameConfig {
  readonly board: BoardDimensions;
  readonly turnDurationMs: number;
  readonly maxHoverGauge: number;
  readonly rotateCooldownMs: number;
  readonly cleanFinishStepMs: number;
  readonly cleanFinishBonusPerStep: number;
  readonly cleanFinishMaxBonusRatio: number;
  readonly startTimerOnBoardMutation: boolean;
  readonly baseComboDamage: number;
  readonly comboScalingPerCombo: number;
  readonly orbBonusPerExtra: number;
  readonly healPerOrb: number;
  readonly skyfall: boolean;
  readonly skyfallOffGravityMatchPolicy: SkyfallOffGravityMatchPolicy;
  readonly resolveStepMs: number;
  readonly enemyActionDurationMs: number;
  readonly dummyEnemy: DummyEnemyConfig;
  readonly player: PlayerConfig;
  readonly skills: readonly SkillSlotConfig[];
}

export interface SkillState {
  readonly slotIndex: number;
  readonly remainingCooldown: number;
}

export interface EnemyState {
  readonly name: string;
  readonly hp: number;
  readonly maxHp: number;
  readonly turnCounter: number;
  readonly attackIntervalTurns: number;
  readonly attackDamage: number;
}

export interface PlayerState {
  readonly hp: number;
  readonly maxHp: number;
}

export interface MatchCluster {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
}

export type TurnPhase =
  | { readonly kind: 'IDLE' }
  | {
      readonly kind: 'HOLDING';
      readonly held: GridCoord;
      readonly startedTimer: false;
    }
  | {
      readonly kind: 'MOVING';
      /** Null when the timer started via board mutation (rotate) while no orb was grabbed. */
      readonly held: GridCoord | null;
      readonly remainingMs: number;
      readonly maxDurationMs: number;
      readonly hoverGauge: number;
      readonly maxHoverGauge: number;
      readonly isHovering: boolean;
      readonly hoverAnchor: GridCoord | null;
      readonly swapCount: number;
    }
  | {
      readonly kind: 'RESOLVING';
      readonly clusters: readonly MatchCluster[];
      readonly revealedCount: number;
      readonly stepTimerMs: number;
      readonly cleanFinish: boolean;
      readonly remainingMsAtEnd: number;
      readonly totalDamage: number;
      readonly totalHeal: number;
      readonly bonusMultiplier: number;
    }
  | {
      readonly kind: 'ENEMY_ACTING';
      readonly timerMs: number;
      readonly didAttack: boolean;
      readonly damageDealt: number;
    }
  | { readonly kind: 'VICTORY' }
  | { readonly kind: 'DEFEAT' };

export interface GameState {
  readonly rngState: number;
  readonly nextOrbSeq: number;
  readonly turnNumber: number;
  readonly board: Board;
  readonly phase: TurnPhase;
  readonly rotateCooldownMs: number;
  readonly turnDamageMultiplier: number;
  readonly enemy: EnemyState;
  readonly player: PlayerState;
  readonly skills: readonly SkillState[];
  readonly lastComboCount: number;
  readonly lastDamageDealt: number;
  readonly lastCleanFinishBonusRatio: number;
}

/**
 * Physical mouse/keyboard events are translated into domain ControlIntents
 * so key bindings and grab mode remain decoupled from simulation rules.
 */
export type ControlIntent =
  | { readonly type: 'GRAB_OR_RELEASE'; readonly at: GridCoord }
  | {
      readonly type: 'MOVE_CURSOR';
      readonly at: GridCoord;
      readonly diagonalLock: boolean;
      readonly phaseHover: boolean;
    }
  | { readonly type: 'AUX_ROTATE_2X2'; readonly anchor: GridCoord }
  | { readonly type: 'TRIGGER_SKILL_SLOT'; readonly slotIndex: number }
  | { readonly type: 'RESET_RUN'; readonly seed?: number }
  | { readonly type: 'TICK'; readonly dtMs: number };

export type SpeechTone = 'normal' | 'alert' | 'hurt';

export type DomainEvent =
  | { readonly type: 'ORB_GRABBED'; readonly at: GridCoord }
  | { readonly type: 'ORB_SWAPPED'; readonly from: GridCoord; readonly to: GridCoord }
  | { readonly type: 'ORB_ROTATED_2X2'; readonly anchor: GridCoord }
  | { readonly type: 'PHASE_HOVER_CHANGED'; readonly active: boolean; readonly at: GridCoord }
  | { readonly type: 'PHASE_LANDED'; readonly from: GridCoord; readonly to: GridCoord }
  | {
      readonly type: 'SKILL_ACTIVATED';
      readonly slotIndex: number;
      readonly keyLabel: string;
      readonly skillName: string;
    }
  | {
      readonly type: 'TURN_ENDED';
      readonly cleanFinish: boolean;
      readonly remainingMs: number;
      readonly bonusRatio: number;
      readonly totalPlannedCombos: number;
    }
  | {
      readonly type: 'COMBO_RESOLVED';
      readonly comboIndex: number;
      readonly cluster: MatchCluster;
    }
  | {
      readonly type: 'ENEMY_DAMAGED';
      readonly amount: number;
      readonly totalCombos: number;
      readonly remainingHp: number;
    }
  | { readonly type: 'PLAYER_HEALED'; readonly amount: number; readonly hp: number }
  | { readonly type: 'ENEMY_ATTACKED'; readonly damage: number; readonly playerHp: number }
  | {
      readonly type: 'ENEMY_SPEECH';
      readonly tone: SpeechTone;
      readonly textKey: string;
      readonly comboCount?: number;
      readonly amount?: number;
    }
  | { readonly type: 'TURN_STARTED'; readonly turnNumber: number }
  | { readonly type: 'BATTLE_WON' }
  | { readonly type: 'BATTLE_LOST' };

export interface TransitionResult<S> {
  readonly state: S;
  readonly events: readonly DomainEvent[];
}
