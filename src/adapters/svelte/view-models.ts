import { floorZoneIndex } from '../../domain/run/run-battle-bridge';
import type { EvolutionBranchId, UnitEvolutionCatalog } from '../../domain/run/run-evolution';
import type {
  FloorDef,
  FloorScoutPreview,
  RunPhase,
  RunState,
  UpcomingBossPreview,
} from '../../domain/run/run-types';
import type {
  Attribute,
  GameState,
  PartyUnit,
  SpeechTone,
  UnitCountupSnapshot,
} from '../../domain/types';
import type { ScreenPoint } from '../../ports/renderer';
import type { CompareDeck } from './deck-comparison';
import { sharedBoardStatus } from './formation-info';
import { formatLeaderTriggerBadge } from './formatters';

export interface FloorStepView {
  readonly floorNumber: number;
  readonly zoneIndex: number;
  readonly badge?: FloorDef['badge'];
  readonly title: string;
  readonly marker: string;
  readonly isCleared: boolean;
  readonly isCurrent: boolean;
}

export type SpeechBubbleVariant = 'normal' | 'explosion' | 'gear' | 'sweat';

export interface SpeechState {
  readonly tone: SpeechTone;
  readonly text: string;
  readonly textKey: string;
  readonly seq: number;
}

const GEAR_SPEECH_KEYS: ReadonlySet<string> = new Set([
  'hazardTelegraph',
  'hazardPaused',
  'tapeBlocked',
  'lockBroken',
  'locksClearedByL',
  'wireZapped',
  'darkCleansedByCross',
  'enemyDelayed',
]);

const EXPLOSION_SPEECH_KEYS: ReadonlySet<string> = new Set([
  'bigCombo',
  'skill',
  'voidPierced',
  'resolve',
  'telegraph',
  'phaseShift',
  'scenarioNotice',
]);

const SWEAT_SPEECH_KEYS: ReadonlySet<string> = new Set(['attack', 'hit', 'victory']);

/**
 * Maps domain SpeechTone + adapter textKey into the 4 Sheet 2 comic bubble variants
 * without modifying src/domain/ SpeechTone.
 */
export function resolveSpeechBubbleVariant(tone: SpeechTone, textKey: string): SpeechBubbleVariant {
  if (GEAR_SPEECH_KEYS.has(textKey)) return 'gear';
  if (SWEAT_SPEECH_KEYS.has(textKey) || tone === 'hurt') return 'sweat';
  if (EXPLOSION_SPEECH_KEYS.has(textKey) || tone === 'alert') return 'explosion';
  return 'normal';
}

export interface PartyCardEvolutionMap {
  readonly [unitId: string]: EvolutionBranchId;
}

export interface CountupEntryView {
  readonly slotIndex: number;
  readonly mainAttr: Attribute;
  readonly mainDamage: number;
  readonly subAttr: Attribute | null;
  readonly subDamage: number;
  readonly contributed: boolean;
  readonly isFinale: boolean;
  readonly seq: number;
}

export interface RunViewSnapshot {
  readonly growthExample: string | null;
  readonly compareDeck: CompareDeck;
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly preview: FloorScoutPreview | null;
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly upcomingBossPreview: UpcomingBossPreview | null;
  readonly draftCandidates: readonly PartyUnit[];
  readonly activeUnits: readonly PartyUnit[];
  readonly benchUnits: readonly PartyUnit[];
  readonly eligibleEvolveUnits: readonly PartyUnit[];
  readonly benchRestPrecharge: boolean;
  readonly brushCleanses: boolean;
  readonly allowDraftSkip: boolean;
  readonly skillKeyLabels: readonly [string, string, string, string];
  readonly leaderSelectable: boolean;
  readonly evolutionCatalog: UnitEvolutionCatalog | null;
  readonly scoutNotice: string | null;
}

export interface BattleCardView {
  readonly unit: PartyUnit;
  readonly isLeader: boolean;
  readonly crownHidden: boolean;
  readonly crownDisabled: boolean;
  readonly crownText: string;
  readonly crownTitle: string;
  readonly skillDisabled: boolean;
  readonly onCooldown: boolean;
  readonly cooldownText: string;
  readonly leaderTriggerLabel: string | null;
  readonly leaderTriggerClass: string;
}

export function buildFloorSteps(
  floors: readonly FloorDef[],
  currentFloorIndex: number,
  phase: RunPhase,
): readonly FloorStepView[] {
  // EVOLVE_REWARD is a post-clear reward phase, so the current floor must show as cleared (✓).
  const inReward =
    phase === 'DRAFT_REWARD' || phase === 'BONUS_REWARD' || phase === 'EVOLVE_REWARD';
  return floors.map((floor, idx) => {
    const isCleared =
      idx < currentFloorIndex || phase === 'RUN_VICTORY' || (idx === currentFloorIndex && inReward);
    const isCurrent = idx === currentFloorIndex && phase !== 'RUN_VICTORY' && !inReward;
    const marker = isCleared
      ? '✓'
      : floor.badge === 'boss'
        ? '◆'
        : floor.badge === 'mid_boss'
          ? '★'
          : '●';
    return {
      floorNumber: floor.floorNumber,
      zoneIndex: floorZoneIndex(floor),
      ...(floor.badge !== undefined ? { badge: floor.badge } : {}),
      title: floor.title,
      marker,
      isCleared,
      isCurrent,
    };
  });
}

export interface FloorZoneGroup {
  readonly zoneIndex: number;
  readonly steps: readonly FloorStepView[];
}

export function groupFloorStepsByZone(steps: readonly FloorStepView[]): readonly FloorZoneGroup[] {
  const groups: FloorZoneGroup[] = [];
  for (const step of steps) {
    const last = groups[groups.length - 1];
    if (last && last.zoneIndex === step.zoneIndex) {
      (last.steps as FloorStepView[]).push(step);
    } else {
      groups.push({ zoneIndex: step.zoneIndex, steps: [step] });
    }
  }
  return groups;
}

/** Rewards and the final result have no isCurrent tick. Keep the just-cleared zone. */
export function visibleFloorGroups(steps: readonly FloorStepView[], floorIndex: number) {
  const groups = groupFloorStepsByZone(steps);
  const count = groups.length;
  const zone = steps[floorIndex]?.zoneIndex;
  return {
    count,
    groups: count > 3 ? groups.filter((g) => g.zoneIndex === zone) : groups,
  };
}

export function computeBattleHudSignature(
  state: GameState,
  activeParty: readonly PartyUnit[],
  shieldRate: number,
  bypassAbsorb: boolean,
  hazardPauseTurns: number,
): string {
  const partySig = activeParty.map((u) => `${u.slotIndex}:${u.id}`).join('|');
  const skillsSig = state.skills.map((s) => `${s.slotIndex}:${s.remainingCooldown}`).join(',');
  const enemies = state.encounter.enemies
    .map((enemy) => {
      const gimmicksSig = enemy.gimmicks
        .map((g) => {
          if (g.kind === 'RESOLVE') return `R:${g.minHpRatio}`;
          if (g.kind === 'DAMAGE_VOID') return `V:${g.threshold}:${g.remainingTurns ?? 'inf'}`;
          if (g.kind === 'COMBO_ABSORB') return `C:${g.threshold}:${g.remainingTurns}`;
          return `A:${g.attr}:${g.remainingTurns}`;
        })
        .join(',');
      return [
        enemy.id,
        enemy.presetId,
        enemy.attr,
        enemy.name,
        enemy.phaseTransitionTriggered ? '1' : '0',
        enemy.pendingVoid?.threshold,
        enemy.pendingVoid?.remainingTurns,
        enemy.hp,
        enemy.maxHp,
        enemy.turnCounter,
        enemy.delayTurns,
        enemy.attackDamage,
        enemy.attackCycle?.stage,
        enemy.attackCycle?.heavyDamage,
        enemy.attackCycle?.heavyLeavesOneHp,
        enemy.allyGuard?.targetId,
        enemy.allyGuard?.defenseBonus,
        enemy.allyGuard?.remainingTurns,
        gimmicksSig,
      ].join(':');
    })
    .join('|');
  const tgSig = state.telegraphedHazards
    .map(({ id, ownerId, hazard, turnsUntilApply }) =>
      [
        id,
        ownerId,
        hazard.kind,
        hazard.kind === 'wire' ? hazard.edges.length : hazard.coords.length,
        turnsUntilApply,
      ].join(':'),
    )
    .join('|');
  const leaderEval = state.lastLeaderEval
    ? `${state.lastLeaderEval.leaderSlotIndex}:${state.lastLeaderEval.triggeredTier}:${state.lastLeaderEval.atkMultiplier}:${state.lastLeaderEval.bonusCombos}:${state.lastLeaderEval.damageReductionRate}`
    : 'none';
  return [
    state.phase.kind,
    state.turnNumber,
    state.partyPresetId,
    partySig,
    state.leaderSlotIndex,
    state.usedSkillThisTurn ? '1' : '0',
    state.encounter.targetId,
    enemies,
    tgSig,
    // Brush cleansing or unlocking may change the shared strip during the same move.
    state.encounter.enemies.length > 1 || state.encounter.enemies[0]?.attackCycle
      ? sharedBoardStatus(state)
      : '',
    state.player.hp,
    state.player.maxHp,
    skillsSig,
    bypassAbsorb ? '1' : '0',
    hazardPauseTurns,
    Math.round(shieldRate * 100),
    leaderEval,
    state.lastComboCount,
    state.lastDamageDealt,
  ].join(';');
}

export function sameScreenPoint(a: ScreenPoint | null, b: ScreenPoint | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);
}

export function buildLeaderBadgeMap(
  state: GameState,
  activeSlotIndex: number,
): Readonly<Record<number, { readonly className: string; readonly label: string }>> {
  if (!state.lastLeaderEval || state.lastLeaderEval.leaderSlotIndex !== activeSlotIndex) {
    return {};
  }
  const badge = formatLeaderTriggerBadge(state.lastLeaderEval);
  if (!badge) return {};
  return { [activeSlotIndex]: badge };
}

export function toCountupMap(
  snapshot: UnitCountupSnapshot | null,
  seq: number,
  finale = false,
): Readonly<Record<number, CountupEntryView>> {
  const next: Record<number, CountupEntryView> = {};
  if (!snapshot) return next;
  for (const entry of snapshot.units) {
    if (entry.mainDamage <= 0 && entry.subDamage <= 0) continue;
    next[entry.slotIndex] = {
      slotIndex: entry.slotIndex,
      mainAttr: entry.mainAttr,
      mainDamage: entry.mainDamage,
      subAttr: entry.subAttr,
      subDamage: entry.subDamage,
      contributed: entry.contributed,
      isFinale: finale,
      seq,
    };
  }
  return next;
}
