export type Attribute = 'fire' | 'water' | 'wood' | 'light' | 'dark';
export type OrbColor = Attribute | 'heal';

export const ATTRIBUTES: readonly Attribute[] = ['fire', 'water', 'wood', 'light', 'dark'] as const;

export const ORB_COLORS: readonly OrbColor[] = [
  'fire',
  'water',
  'wood',
  'light',
  'dark',
  'heal',
] as const;

export type ShapeTag = 'two_way' | 'row' | 'l_shape' | 'cross' | 'square_3x3' | 'vertical_heal';

export type ShapeOverlapMode = 'containment' | 'strict';
export type VoidPierceScope = 'attribute' | 'party';
export type BrushPaintTarget = 'previous' | 'current';

export type LeaderSlotPolicy =
  | { readonly kind: 'FIXED_SLOT'; readonly slotIndex: number }
  | { readonly kind: 'SELECTABLE_SLOT' }
  | { readonly kind: 'NONE' };

export type ShieldStackMode = 'multiplicative' | 'max';
export type ShieldExpiryPolicy = 'until_enemy_attack' | 'per_turn';

export type LeaderCondition =
  | { readonly kind: 'MIN_COLORS'; readonly count: number; readonly includeHeal: boolean }
  | { readonly kind: 'MIN_COMBOS'; readonly count: number }
  | { readonly kind: 'PARTY_ATTACK' }
  | { readonly kind: 'ATTRIBUTE_MATCHES'; readonly attribute: Attribute; readonly count: 1 | 2 }
  | {
      readonly kind: 'ANY_SHAPE';
      readonly shapes: readonly ShapeTag[];
      readonly minClusterSize?: number;
    }
  | { readonly kind: 'SHAPE_SETS'; readonly shape: ShapeTag; readonly minSets: number }
  | { readonly kind: 'HP_BELOW_RATIO'; readonly maxRatio: number }
  | { readonly kind: 'HEAL_MATCH'; readonly minHealCount: number; readonly requireCross: boolean }
  | { readonly kind: 'ANY_OF'; readonly conditions: readonly LeaderCondition[] };

export interface LeaderTier {
  readonly tier: 'full' | 'floor';
  readonly condition: LeaderCondition;
  readonly atkMultiplier: number;
  readonly damageReductionRate: number;
  readonly bonusCombos: number;
  readonly skillUsedBonusMultiplier?: number;
  /** On a damaging resolution, advance a sub's brush by one turn, at most once. */
  readonly chargeBrushSubs?: boolean;
}

export interface LeaderSkillDef {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly firstFloorHint?: string;
  readonly bonusMoveTimeMs: number;
  readonly rotateCooldownOverrideMs?: number;
  readonly tiers: readonly LeaderTier[];
}

export interface LeaderEvaluation {
  readonly leaderUnitId: string | null;
  readonly leaderSlotIndex: number | null;
  readonly leaderMainAttr: Attribute | null;
  readonly triggeredTier: 'full' | 'floor' | 'none';
  readonly atkMultiplier: number;
  readonly matchingAttrBonusRate: number;
  readonly damageReductionRate: number;
  readonly bonusCombos: number;
  readonly skillBonusApplied: boolean;
  readonly chargeBrushSubs?: boolean;
}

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
  readonly lockHp: number;
  readonly blindTurns: number;
}

export type WireRotationPolicy = 'allow' | 'zap' | 'block';

export interface EdgeCoordPair {
  readonly a: GridCoord;
  readonly b: GridCoord;
}

export interface PoisonCellHazard {
  readonly kind: 'poison';
  readonly remainingTurns: number;
  readonly stepDamage: number;
}

export interface CloudCellHazard {
  readonly kind: 'cloud';
  readonly remainingTurns: number;
}

export interface TapeCellHazard {
  readonly kind: 'tape';
  readonly remainingTurns: number;
}

export interface RouletteCellHazard {
  readonly kind: 'roulette';
  readonly remainingTurns: number;
  readonly intervalMs: number;
  readonly elapsedMs: number;
}

export interface WireEdgeHazard {
  readonly kind: 'wire';
  readonly edgeKey: string;
  readonly a: GridCoord;
  readonly b: GridCoord;
  readonly remainingTurns: number;
  readonly timePenaltyMs: number;
}

export type CellHazard = PoisonCellHazard | CloudCellHazard | TapeCellHazard | RouletteCellHazard;

/**
 * Cell-fixed and edge-fixed board hazards stored separately so poison, cloud, tape, and roulette
 * can coexist cleanly without colliding with orb-attached lock/dark state
 * [PROVISIONAL / Gemini 제안].
 */
export interface BoardHazards {
  readonly poisonByCell: Readonly<Record<string, PoisonCellHazard>>;
  readonly cloudByCell: Readonly<Record<string, CloudCellHazard>>;
  readonly tapeByCell: Readonly<Record<string, TapeCellHazard>>;
  readonly rouletteByCell: Readonly<Record<string, RouletteCellHazard>>;
  readonly wireByEdge: Readonly<Record<string, WireEdgeHazard>>;
}

export type HazardSpec =
  | { readonly kind: 'lock'; readonly coords: readonly GridCoord[]; readonly lockHp?: number }
  | { readonly kind: 'dark'; readonly coords: readonly GridCoord[]; readonly durationTurns: number }
  | {
      readonly kind: 'cloud';
      readonly coords: readonly GridCoord[];
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'poison';
      readonly coords: readonly GridCoord[];
      readonly remainingTurns: number;
      readonly stepDamage: number;
    }
  | {
      readonly kind: 'tape';
      readonly coords: readonly GridCoord[];
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'roulette';
      readonly coords: readonly GridCoord[];
      readonly remainingTurns: number;
      readonly intervalMs?: number;
    }
  | {
      readonly kind: 'wire';
      readonly edges: readonly EdgeCoordPair[];
      readonly remainingTurns: number;
      readonly timePenaltyMs?: number;
    };

export interface TelegraphedBoardHazard {
  readonly id: string;
  readonly hazard: HazardSpec;
  readonly turnsUntilApply: number;
}

/** Definitions can be reused. Every queued warning belongs to exactly one spawn. */
export interface OwnedTelegraph extends TelegraphedBoardHazard {
  readonly ownerId: string;
}

export interface Board {
  readonly dims: BoardDimensions;
  readonly cells: readonly (readonly Orb[])[];
}

export type GrabMode = 'toggle' | 'hold';

export type SkillEffect =
  | { readonly kind: 'BRUSH_PAINT'; readonly targetColor: OrbColor; readonly durationMs: number }
  | {
      readonly kind: 'TIME_SCALE';
      readonly factor: number;
      readonly durationMs: number;
      readonly bonusTimeMs: number;
      readonly healCount?: number;
    }
  | { readonly kind: 'BYPASS_ABSORB'; readonly durationTurns: number }
  | {
      readonly kind: 'CONVERT_AND_SHIELD';
      readonly toColor: OrbColor;
      readonly count: number;
      readonly reductionRate: number;
      readonly durationTurns: number;
    }
  | { readonly kind: 'ENEMY_DELAY'; readonly turns: number }
  | { readonly kind: 'HAZARD_PAUSE'; readonly durationTurns: number }
  | {
      readonly kind: 'LINE_CONVERT';
      readonly orientation: 'row' | 'col';
      readonly primaryColor: OrbColor | 'leader_main' | 'held';
      readonly secondaryColor?: OrbColor;
      readonly targetMode?: 'line' | 'square_3x3';
      readonly unlockTarget?: boolean;
      readonly shieldReductionRate?: number;
      readonly shieldDurationTurns?: number;
    }
  | {
      readonly kind: 'BOARD_REFRESH_6COLOR';
      readonly cleansePoison?: boolean;
      readonly unlockAll?: boolean;
    }
  | {
      readonly kind: 'GRAVITY_DAMAGE';
      readonly currentHpRatio: number;
      readonly freeHoverDurationMs?: number;
      readonly verticalHealCol?: boolean;
    }
  | {
      readonly kind: 'ROTATE_RESET_OR_FREE_HOVER';
      readonly resetRotateCooldown?: boolean;
      readonly rotateConvertColor?: OrbColor | 'leader_main';
      readonly rotateConvertDurationMs?: number;
      readonly freeHoverDurationMs?: number;
    };

export interface UnitSkillDef {
  readonly keyLabel: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly cooldownTurns: number;
  readonly effect: SkillEffect;
}

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 draft role balance tag.
 * Optional on PartyUnit so existing sandbox presets/tests without draft tags remain valid.
 */
export type UnitRoleTag = 'offense_engine' | 'counter_survival' | 'control_utility';

export interface PartyUnit {
  readonly id: string;
  readonly slotIndex: number;
  readonly name: string;
  readonly mainAttr: Attribute;
  readonly subAttr: Attribute | null;
  readonly baseAtk: number;
  readonly baseRcv: number;
  readonly skill: UnitSkillDef;
  readonly leaderSkill?: LeaderSkillDef;
  readonly roleTag?: UnitRoleTag;
}

export interface PartyPresetConfig {
  readonly id: string;
  readonly label: string;
  readonly units: readonly PartyUnit[];
}

/**
 * Real-time / turn-scoped buffs active on the player party [PROVISIONAL / Gemini 제안].
 */
export type ActiveBuff =
  | {
      readonly kind: 'BRUSH_PAINT';
      readonly sourceSlot: number;
      readonly targetColor: OrbColor;
      readonly remainingMs: number;
      readonly maxDurationMs: number;
    }
  | {
      readonly kind: 'TIME_SCALE';
      readonly sourceSlot: number;
      readonly factor: number;
      readonly remainingMs: number;
      readonly maxDurationMs: number;
    }
  | {
      readonly kind: 'BYPASS_ABSORB';
      readonly sourceSlot: number;
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'ATK_MULTIPLIER';
      readonly sourceSlot: number;
      readonly factor: number;
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'SHIELD';
      readonly sourceSlot: number;
      readonly reductionRate: number;
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'HAZARD_PAUSE';
      readonly sourceSlot: number;
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'FREE_HOVER';
      readonly sourceSlot: number;
      readonly remainingMs: number;
      readonly maxDurationMs: number;
    }
  | {
      readonly kind: 'ROTATE_CONVERT';
      readonly sourceSlot: number;
      readonly targetColor: OrbColor;
      readonly remainingMs: number;
      readonly maxDurationMs: number;
    };

/**
 * Combat enemy gimmicks. Absorb gimmicks require a positive finite remainingTurns
 * checked at encounter creation, including replacement gimmicks.
 */
export type EnemyGimmick =
  | {
      readonly kind: 'COMBO_ABSORB';
      readonly threshold: number;
      readonly remainingTurns: number;
    }
  | {
      readonly kind: 'DAMAGE_VOID';
      readonly threshold: number;
      readonly remainingTurns: number | null;
    }
  | {
      readonly kind: 'ATTRIBUTE_ABSORB';
      readonly attr: Attribute;
      readonly remainingTurns: number;
    }
  | { readonly kind: 'RESOLVE'; readonly minHpRatio: number };

/** Installed after the first complete player turn in the new phase. */
export interface DelayedVoid {
  readonly kind: 'DAMAGE_VOID';
  readonly threshold: number;
  readonly remainingTurns: number;
}

export interface EnemyPhaseTransition {
  /** Drop this owner's outgoing guard after the threshold turn's attacks have settled. */
  readonly releaseGuard?: true;
  readonly voidAfterTurn?: DelayedVoid;
  readonly id: string;
  readonly hpRatioThreshold: number;
  readonly attrChange?: Attribute;
  readonly nameChange?: string;
  readonly gimmicksReplace?: readonly EnemyGimmick[];
  readonly hazardSpecs?: readonly HazardSpec[];
  readonly telegraphSpecs?: readonly TelegraphedBoardHazard[];
  readonly hazardScriptReplace?: readonly HazardSpec[];
}

/**
 * Optional attack rhythm (A). A normal strike starts a visible charge.
 * The final charge turn lands the heavy blow, followed by attack-free turns.
 * Defense rules (G) and board effects (O) keep their own clocks.
 */
export interface AttackCycle {
  readonly chargeTurns: number;
  readonly heavyDamage: number;
  readonly openingTurns: number;
  readonly heavyLeavesOneHp: boolean;
}

export interface EnemyPresetConfig {
  readonly id: string;
  readonly label: string;
  readonly name: string;
  readonly attr: Attribute;
  readonly maxHp: number;
  readonly defense: number;
  readonly attackIntervalTurns: number;
  readonly attackDamage: number;
  readonly attackCycle?: AttackCycle;
  readonly gimmicks: readonly EnemyGimmick[];
  readonly initialHazards?: readonly HazardSpec[];
  readonly initialTelegraphs?: readonly TelegraphedBoardHazard[];
  readonly hazardScript?: readonly HazardSpec[];
  readonly phaseTransition?: EnemyPhaseTransition;
}

export interface PlayerConfig {
  readonly maxHp: number;
}

export interface AttributeMultipliers {
  readonly advantage: number;
  readonly disadvantage: number;
  readonly neutral: number;
}

export interface SubAttrRateConfig {
  readonly differentAttr: number;
  readonly sameAttr: number;
}

export interface ShapeMultipliers {
  readonly two_way: number;
  readonly rowPerLine: number;
  readonly l_shape: number;
  readonly cross: number;
  readonly square_3x3: number;
}

export type SkyfallOffGravityMatchPolicy = 'clear-without-score' | 'keep';

export interface HazardDefaultDurations {
  readonly dark: number;
  readonly cloud: number;
  readonly poison: number;
  readonly tape: number;
  readonly roulette: number;
  readonly wire: number;
}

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
  readonly idleSkillStartsTimer: boolean;
  readonly comboScalingPerCombo: number;
  readonly orbBonusPerExtra: number;
  readonly healPerOrb: number;
  readonly skyfall: boolean;
  readonly skyfallOffGravityMatchPolicy: SkyfallOffGravityMatchPolicy;
  readonly minHealOrbsAfterRefill: number;
  readonly resolveStepMs: number;
  /** Pause after the final countup pop so the leader-skill flourish reads before projectiles fire. */
  readonly resolveFinaleMs?: number;
  readonly enemyActionDurationMs: number;
  readonly attrMultipliers: AttributeMultipliers;
  readonly subAttrRate: SubAttrRateConfig;
  readonly shapeMultipliers: ShapeMultipliers;
  readonly shapeOverlapMode: ShapeOverlapMode;
  readonly voidPierceScope: VoidPierceScope;
  readonly brushPaintTarget: BrushPaintTarget;
  readonly twoWayDefensePierceRate: number;
  readonly formationFocusWeight: number;
  readonly lShapeShieldRate: number;
  readonly maxShieldReduction: number;
  readonly shieldStackMode: ShieldStackMode;
  readonly shieldExpiryPolicy: ShieldExpiryPolicy;
  readonly verticalHealFixedDamage: number;
  readonly followUpIgnoresAbsorb: boolean;
  readonly lockMaxHp: number;
  readonly crossDarkCleanseTurns: number;
  readonly cloudPeekRadius: number;
  readonly poisonStepDamage: number;
  readonly poisonLethal: boolean;
  readonly brushCleansesEnteredPoison: boolean;
  readonly wireTimePenaltyMs: number;
  readonly wireRotationPolicy: WireRotationPolicy;
  readonly rouletteIntervalMs: number;
  readonly hazardDefaultDurations: HazardDefaultDurations;
  readonly leaderPolicy: LeaderSlotPolicy;
  readonly initialLeaderSlotIndex: number;
  readonly leaderMatchingAttrBonusRate: number;
  readonly party: readonly PartyUnit[];
  readonly partyPresets?: readonly PartyPresetConfig[];
  readonly defaultPartyPresetId?: string;
  readonly enemyPresets: readonly EnemyPresetConfig[];
  readonly defaultEnemyPresetId: string;
  readonly player: PlayerConfig;
}

export interface SkillState {
  readonly slotIndex: number;
  readonly remainingCooldown: number;
}

/** Finite G owned by the source slot. Removed when either participant falls. */
export interface AllyGuard {
  readonly targetId: string;
  readonly defenseBonus: number;
  readonly remainingTurns: number;
}

/** Logical silhouette. The renderer owns filenames, materials and placement. */
export type EnemyFigure =
  | 'keystone'
  | 'patrol'
  | 'rotor'
  | 'courier'
  | 'balance'
  | 'skimmer'
  | 'sluice'
  | 'ladle'
  | 'mantle'
  | 'crucible'
  | 'folio'
  | 'indexer'
  | 'skiff'
  | 'yoke'
  | 'lance'
  | 'wing'
  | 'needle'
  | 'axis'
  | 'reed'
  | 'resonator'
  | 'crest'
  | 'pinion'
  | 'plumb'
  | 'portal'
  | 'zenith'
  | 'gate'
  | 'pendulum'
  | 'gear'
  | 'prism';

/** IDs are stable within the floor, even for two copies of the same preset. */
export interface EnemySpawn {
  readonly id: string;
  readonly figure?: EnemyFigure;
  readonly preset: EnemyPresetConfig;
  readonly allyGuard?: AllyGuard;
}

export interface EncounterDef {
  readonly victory: 'defeat_all';
  readonly enemies:
    | readonly [EnemySpawn]
    | readonly [EnemySpawn, EnemySpawn]
    | readonly [EnemySpawn, EnemySpawn, EnemySpawn];
}

export interface EncounterState<T = EnemyState> {
  readonly victory: EncounterDef['victory'];
  readonly enemies: readonly T[];
  /** Null only after the last enemy falls. */
  readonly targetId: string | null;
}

export interface EnemyAttack {
  readonly enemyId: string;
  readonly rawDamage: number;
  readonly damage: number;
  /** Only scheduled attacks carry an action. The optional cap applies after mitigation. */
  readonly action?: 'normal' | 'heavy';
  readonly beforeSurvivalCap?: number;
}

export interface EnemyState {
  readonly id: string;
  readonly figure?: EnemyFigure;
  readonly presetId: string;
  readonly name: string;
  readonly attr: Attribute;
  readonly hp: number;
  readonly maxHp: number;
  readonly defense: number;
  /** Remaining turns of the current stage, excluding delay. */
  readonly turnCounter: number;
  /** This actor grants the bonus. A spent guard cannot refresh on delay or phase change. */
  readonly allyGuard?: AllyGuard | null;
  readonly attackCycle?: AttackCycle & { readonly stage: 'normal' | 'charge' | 'opening' };
  readonly delayTurns: number;
  readonly attackIntervalTurns: number;
  readonly attackDamage: number;
  readonly gimmicks: readonly EnemyGimmick[];
  readonly hazardScript: readonly HazardSpec[];
  readonly hazardScriptCursor: number;
  readonly phaseTransition?: EnemyPhaseTransition;
  readonly phaseTransitionTriggered?: boolean;
  readonly pendingVoid?: DelayedVoid;
}

export interface PlayerState {
  readonly hp: number;
  readonly maxHp: number;
}

export interface MatchCluster {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
}

export interface MatchedCluster extends MatchCluster {
  readonly shapes: readonly ShapeTag[];
}

export interface UnitCountupEntry {
  readonly slotIndex: number;
  readonly unitId: string;
  readonly mainAttr: Attribute;
  readonly subAttr: Attribute | null;
  readonly mainDamage: number;
  readonly subDamage: number;
  readonly contributed: boolean;
}

export interface UnitCountupSnapshot {
  readonly comboIndex: number;
  readonly cluster: MatchedCluster;
  readonly units: readonly UnitCountupEntry[];
}

export type AttackOutcome = 'hit' | 'voided' | 'absorbed';

export interface AttackPacket {
  /** Simultaneous shares of the same main/sub strike have distinct target IDs. */
  readonly attackIndex: number;
  readonly targetCount: number;
  /** Bonus defense before 2Way pierce, locked at the start of this strike. */
  readonly guardedBy?: { readonly ownerId: string; readonly defenseBonus: number };
  /** Portion of a hit beyond the target's remaining HP. Never reassigned. */
  readonly overkill: number;
  /** Actual signed change, including absorption capped at max HP and resolve at 1. */
  readonly hpDelta: number;
  readonly resolveTriggered: boolean;
  readonly voidBroken: boolean;
  readonly targetId: string;
  readonly unitId: string;
  readonly slotIndex: number;
  readonly isSub: boolean;
  readonly attr: Attribute;
  readonly rawDamage: number;
  readonly effectiveDamage: number;
  readonly finalDamage: number;
  readonly attrRelation: 'advantage' | 'disadvantage' | 'neutral';
  readonly piercedVoid: boolean;
  readonly defensePierceRate: number;
  readonly targetMode: 'single' | 'two_way' | 'all';
  readonly outcome: AttackOutcome;
}

export interface ResolutionPlan {
  readonly clusters: readonly MatchedCluster[];
  readonly leaderEval: LeaderEvaluation;
  readonly baseCombos: number;
  readonly countupSteps: readonly UnitCountupSnapshot[];
  readonly packets: readonly AttackPacket[];
  readonly totalCombos: number;
  readonly totalHeal: number;
  readonly totalNetDamage: number;
  readonly totalAbsorbed: number;
  readonly lShapeCount: number;
  readonly crossCount: number;
  readonly clearedLockCount: number;
  readonly cleansedDarkCount: number;
  readonly lShapeShieldRate: number;
  readonly piercedVoidAny: boolean;
  readonly absorbedAny: boolean;
  readonly voidedAny: boolean;
  readonly resolveTriggered: boolean;
  readonly followUpDamage: number;
  /** Sum over all enemies. The per-ID results drive settlement. */
  readonly enemyHpAfter: number;
  readonly enemyResults: readonly { readonly enemyId: string; readonly hpAfter: number }[];
  readonly followUpTargetId?: string;
  readonly bonusRatio: number;
  readonly bonusMultiplier: number;
  /** Precomputed settled board when skyfall cascades are enabled. */
  readonly skyfallFinalBoard?: Board;
  readonly skyfallRngState?: number;
  readonly skyfallNextOrbSeq?: number;
  /** Boards to reveal as each cascade wave finishes so the next wave highlights the right orbs. */
  readonly skyfallWaveReveals?: readonly {
    readonly lastClusterIndex: number;
    readonly board: Board;
  }[];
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
      readonly lastValidHoverCell: GridCoord | null;
      readonly swapCount: number;
    }
  | {
      readonly kind: 'RESOLVING';
      readonly plan: ResolutionPlan;
      readonly revealedCount: number;
      readonly stepTimerMs: number;
      readonly cleanFinish: boolean;
      readonly remainingMsAtEnd: number;
      readonly finaleEmitted?: boolean;
    }
  | {
      readonly kind: 'ENEMY_ACTING';
      readonly timerMs: number;
      readonly attacks: readonly EnemyAttack[];
      readonly wasDelayed: boolean;
      readonly shieldReductionRate: number;
      readonly transitionedEnemyIds: readonly string[];
      /** Snapshot before delay decrements (including the final frozen turn). */
      readonly delayedEnemyIds: readonly string[];
    }
  | { readonly kind: 'VICTORY' }
  | { readonly kind: 'DEFEAT' };

export interface GameState {
  readonly rngState: number;
  readonly nextOrbSeq: number;
  readonly turnNumber: number;
  readonly board: Board;
  readonly hazards: BoardHazards;
  readonly telegraphedHazards: readonly OwnedTelegraph[];
  readonly nextTelegraphSeq: number;
  readonly phase: TurnPhase;
  readonly rotateCooldownMs: number;
  readonly pendingBonusTimeMs: number;
  readonly activeBuffs: readonly ActiveBuff[];
  readonly encounter: EncounterState;
  readonly player: PlayerState;
  readonly partyPresetId: string;
  readonly leaderSlotIndex: number;
  readonly usedSkillThisTurn: boolean;
  readonly lastLeaderEval: LeaderEvaluation | null;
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
  | { readonly type: 'SELECT_TARGET'; readonly enemyId: string }
  | { readonly type: 'SELECT_LEADER_SLOT'; readonly slotIndex: number }
  | { readonly type: 'SWITCH_ENEMY_PRESET'; readonly presetId: string; readonly seed?: number }
  | { readonly type: 'SWITCH_PARTY_PRESET'; readonly presetId: string; readonly seed?: number }
  | { readonly type: 'RESET_RUN'; readonly seed?: number }
  | { readonly type: 'TICK'; readonly dtMs: number };

export type SpeechTone = 'normal' | 'alert' | 'hurt';

export type DomainEvent =
  | { readonly type: 'ORB_GRABBED'; readonly at: GridCoord }
  | { readonly type: 'ORB_SWAPPED'; readonly from: GridCoord; readonly to: GridCoord }
  | { readonly type: 'ORB_PAINTED'; readonly at: GridCoord; readonly color: OrbColor }
  | { readonly type: 'ORB_ROTATED_2X2'; readonly anchor: GridCoord }
  | { readonly type: 'LOCK_CRACKED'; readonly at: GridCoord; readonly remainingHp: number }
  | { readonly type: 'LOCK_BROKEN'; readonly at: GridCoord }
  | { readonly type: 'LOCKS_CLEARED_BY_L'; readonly count: number }
  | {
      readonly type: 'DARK_CLEANSED_BY_CROSS';
      readonly crossCount: number;
      readonly reducedTurns: number;
      readonly cleansedOrbCount: number;
    }
  | {
      readonly type: 'POISON_STEPPED';
      readonly at: GridCoord;
      readonly damage: number;
      readonly playerHp: number;
      readonly landedFromHover: boolean;
    }
  | { readonly type: 'HAZARD_CLEANSED'; readonly kind: 'poison'; readonly at: GridCoord }
  | {
      readonly type: 'ACTION_BLOCKED';
      readonly reason: 'locked' | 'tape' | 'wire';
      readonly at: GridCoord;
    }
  | {
      readonly type: 'WIRE_ZAPPED';
      readonly from: GridCoord;
      readonly to: GridCoord;
      readonly penaltyMs: number;
      readonly remainingMs: number;
    }
  | {
      readonly type: 'ENEMY_DELAYED';
      readonly enemyId: string;
      readonly addedTurns: number;
      readonly totalDelayTurns: number;
    }
  | {
      readonly type: 'HAZARD_PAUSED';
      readonly durationTurns: number;
    }
  | {
      readonly type: 'HAZARD_TELEGRAPHED';
      readonly enemyId: string;
      readonly telegraph: OwnedTelegraph;
    }
  | {
      readonly type: 'HAZARD_CANCELLED';
      readonly enemyId: string;
      readonly telegraph: OwnedTelegraph;
    }
  | { readonly type: 'HAZARD_APPLIED'; readonly enemyId: string; readonly hazard: HazardSpec }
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
      readonly cluster: MatchedCluster;
    }
  | {
      readonly type: 'UNIT_COUNTUP_STEP';
      readonly snapshot: UnitCountupSnapshot;
    }
  | {
      readonly type: 'COUNTUP_FINALE';
      readonly snapshot: UnitCountupSnapshot | null;
      readonly leaderEval: LeaderEvaluation;
    }
  | {
      readonly type: 'ATTACK_PACKET_RESOLVED';
      readonly packetIndex: number;
      readonly packet: AttackPacket;
    }
  | {
      readonly type: 'FOLLOW_UP_RESOLVED';
      readonly enemyId: string;
      readonly amount: number;
      readonly remainingHp: number;
    }
  | {
      readonly type: 'SHIELD_GAINED';
      readonly reductionRate: number;
      readonly source: 'l_shape' | 'skill';
    }
  | {
      readonly type: 'ENEMY_DAMAGED';
      readonly enemyId: string;
      readonly amount: number;
      readonly totalCombos: number;
      readonly remainingHp: number;
    }
  | { readonly type: 'PLAYER_HEALED'; readonly amount: number; readonly hp: number }
  | (EnemyAttack & {
      readonly type: 'ENEMY_ATTACKED';
      readonly shieldReductionRate: number;
      readonly playerHp: number;
    })
  | {
      readonly type: 'ENEMY_SPEECH';
      readonly tone: SpeechTone;
      readonly textKey: string;
      readonly comboCount?: number;
      readonly amount?: number;
    }
  | { readonly type: 'TURN_STARTED'; readonly turnNumber: number }
  | { readonly type: 'ENEMY_PRESET_CHANGED'; readonly presetId: string }
  | { readonly type: 'PARTY_PRESET_CHANGED'; readonly presetId: string }
  | { readonly type: 'LEADER_SLOT_CHANGED'; readonly slotIndex: number; readonly unitId: string }
  | { readonly type: 'LEADER_EVALUATED'; readonly evaluation: LeaderEvaluation }
  | {
      readonly type: 'ENEMY_PHASE_CHANGED';
      readonly enemyId: string;
      readonly phaseId: string;
      readonly fromAttr: Attribute;
      readonly toAttr: Attribute;
      readonly name: string;
    }
  | { readonly type: 'BATTLE_WON' }
  | { readonly type: 'BATTLE_LOST' };

export interface TransitionResult<S> {
  readonly state: S;
  readonly events: readonly DomainEvent[];
}
