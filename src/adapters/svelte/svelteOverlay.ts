import { mount, unmount } from 'svelte';
import { impactSchedule } from '../strike-timing';
import type { ProvisionalConfig } from '../../config/provisional';
import {
  activeShieldReduction,
  hasBypassAbsorb,
  resolveActiveParty,
} from '../../domain/resolution';
import { resolveDraftCandidateUnits } from '../../domain/run/run-draft';
import { getEligibleEvolutionUnitIds } from '../../domain/run/run-evolution';
import {
  createFloorScoutPreview,
  getUpcomingBossPreview,
  resolveRunActiveUnits,
  resolveRunBenchUnits,
} from '../../domain/run/run-reducer';
import type { FloorDef, FloorScoutPreview, RunConfig, RunState } from '../../domain/run/run-types';
import type { DomainEvent, GameState, GrabMode, PartyUnit } from '../../domain/types';
import type {
  AppMode,
  OverlayCallbacks,
  OverlayUiPort,
  RunOverlayCallbacks,
} from '../../ports/overlay';
import type { AssetLoadStatus, ScreenPoint } from '../../ports/renderer';
import type { BoardPresetId, DifficultyId } from '../../config/session-options';
import type { InputStabilitySettings } from '../../config/input-stability';
import type { TutorialDrillId } from '../../config/tutorial';
import type { RunScenarioBookmark } from '../../sim/run/run-policy-types';
import type { VulnerableScenarioEntry } from '../../sim/types';
import { OverlayStore } from './bridge.svelte';
import AppShell from './components/AppShell.svelte';
import { compareDecks } from './deck-comparison';
import { SPEECH_LINES } from './formatters';
import { computeBattleHudSignature, toCountupMap } from './view-models';
import './card-frames.css';

export interface SvelteOverlayOptions {
  readonly container: HTMLElement;
  readonly config: ProvisionalConfig;
  readonly runConfig: RunConfig;
  readonly vulnerableScenarios: readonly VulnerableScenarioEntry[];
  readonly weakRunBookmarks: readonly RunScenarioBookmark[];
  readonly callbacks: OverlayCallbacks;
  readonly runCallbacks: RunOverlayCallbacks;
}

/**
 * Svelte 5 adapter implementing OverlayUiPort with event-driven updates only.
 * Equality guards in OverlayStore keep DOM mutations near zero during MOVING sprints.
 */
export class SvelteOverlay implements OverlayUiPort {
  readonly store: OverlayStore;
  private readonly app: Record<string, unknown>;
  private config: ProvisionalConfig;
  private runConfig: RunConfig;
  private readonly callbacks: OverlayCallbacks;
  private readonly canvasEl: HTMLCanvasElement;
  private readonly stageWrapEl: HTMLElement;
  private countupSeq = 0;
  private bookmarkNotice: string | null = null;
  private battleClearedTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: SvelteOverlayOptions) {
    this.config = options.config;
    this.runConfig = options.runConfig;
    this.callbacks = options.callbacks;
    this.store = new OverlayStore(
      options.config.defaultGrabMode,
      SPEECH_LINES['intro']?.() ?? '',
      options.config,
      options.config.skyfall,
    );

    this.app = mount(AppShell, {
      target: options.container,
      props: {
        store: this.store,
        vulnerableScenarios: options.vulnerableScenarios,
        weakRunBookmarks: options.weakRunBookmarks,
        callbacks: options.callbacks,
        runCallbacks: options.runCallbacks,
        onToggleGrab: () => {
          const next: GrabMode = this.store.grabMode === 'toggle' ? 'hold' : 'toggle';
          this.store.setGrabMode(next);
          this.callbacks.onToggleGrabMode(next);
        },
        onSetMoveTimePercent: (percent: number) => {
          this.store.setMoveTimePercent(percent);
          this.callbacks.onSetMoveTimePercent(percent);
        },
        onToggleSkyfall: () => {
          const next = !this.store.skyfallEnabled;
          this.store.setSkyfallEnabled(next);
          this.callbacks.onSetSkyfallEnabled(next);
        },
        onSetInputStability: (settings: InputStabilitySettings) => {
          this.store.setInputStability(settings);
          this.callbacks.onSetInputStability(settings);
        },
      },
    });

    const canvas = options.container.querySelector<HTMLCanvasElement>('[data-role="stage"]');
    const stageWrap = options.container.querySelector<HTMLElement>('[data-role="stage-wrap"]');
    if (!canvas || !stageWrap) {
      throw new Error('SvelteOverlay canvas or stage-wrap failed to mount.');
    }
    this.canvasEl = canvas;
    this.stageWrapEl = stageWrap;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvasEl;
  }

  getStageWrapEl(): HTMLElement {
    return this.stageWrapEl;
  }

  setRunConfig(runConfig: RunConfig): void {
    this.runConfig = runConfig;
  }

  setGameplayConfig(config: ProvisionalConfig): void {
    this.config = config;
    this.store.setGameplayConfig(config);
  }

  setMode(mode: AppMode): void {
    this.store.setMode(mode);
  }

  setDifficulty(difficulty: DifficultyId): void {
    this.store.setDifficulty(difficulty);
  }

  setBoardPreset(preset: BoardPresetId): void {
    this.store.setBoardPreset(preset);
  }

  setTutorialDrill(drillId: TutorialDrillId | null): void {
    this.store.setTutorialDrill(drillId);
  }

  setTutorialCleared(cleared: boolean): void {
    this.store.setTutorialCleared(cleared);
  }

  setMuted(muted: boolean): void {
    this.store.setMuted(muted);
  }

  clearSelectedScenario(): void {
    this.store.setScenarioId('');
  }

  clearSelectedWeakRun(): void {
    this.store.setWeakRunId('');
  }

  setBookmarkNotice(notice: string | null): void {
    this.bookmarkNotice = notice;
  }

  setScenarioNotice(text: string): void {
    this.store.setSpeech('alert', `취약 조합 로드됨: ${text}`, 'scenarioNotice');
  }

  setSpeechAnchor(anchor: ScreenPoint | null): void {
    this.store.setSpeechAnchor(anchor);
  }

  clearCountups(): void {
    this.store.clearCountups();
  }

  setAssetLoadStatus(status: AssetLoadStatus): void {
    this.store.setAssetLoadStatus(status);
  }

  syncRunState(
    state: RunState,
    floors: readonly FloorDef[],
    preview: FloorScoutPreview | null,
    benchRestPrecharge: boolean,
  ): void {
    const hasNextFloor = state.floorIndex + 1 < floors.length;
    const nextFloorPreview =
      (state.phase === 'DRAFT_REWARD' ||
        state.phase === 'BONUS_REWARD' ||
        state.phase === 'EVOLVE_REWARD') &&
      hasNextFloor
        ? createFloorScoutPreview(
            { ...state, floorIndex: state.floorIndex + 1 },
            this.runConfig,
            this.config,
          )
        : null;
    const draftCandidates =
      state.phase === 'DRAFT_REWARD'
        ? resolveDraftCandidateUnits(state.pendingDraftUnitIds, this.runConfig.unitPool)
        : [];
    const activeUnits = resolveRunActiveUnits(state, this.runConfig);
    const benchUnits = resolveRunBenchUnits(state, this.runConfig);
    const catalog = this.runConfig.evolutionCatalog ?? null;
    const eligibleIds =
      state.phase === 'EVOLVE_REWARD' && catalog
        ? new Set(getEligibleEvolutionUnitIds(state, catalog))
        : new Set<string>();
    const eligibleEvolveUnits =
      eligibleIds.size > 0 ? state.roster.filter((unit) => eligibleIds.has(unit.id)) : [];

    const showBossPreview =
      state.phase === 'SCOUT' || state.phase === 'DRAFT_REWARD' || state.phase === 'BONUS_REWARD';
    const upcomingBossPreview = showBossPreview
      ? getUpcomingBossPreview(state.floorIndex, this.runConfig, this.config)
      : null;

    const { config, runConfig } = this;
    const comparisonFloor = state.phase === 'SCOUT' ? preview : nextFloorPreview;
    this.store.setRunSnapshot({
      compareDeck: (choice, example, color) =>
        compareDecks(state, runConfig, config, comparisonFloor, choice, example, color),
      state,
      floors,
      preview,
      nextFloorPreview,
      upcomingBossPreview,
      draftCandidates,
      activeUnits,
      benchUnits,
      eligibleEvolveUnits,
      benchRestPrecharge,
      allowDraftSkip: this.runConfig.allowDraftSkip,
      skillKeyLabels: this.runConfig.skillKeyLabels,
      leaderSelectable: this.config.leaderPolicy.kind === 'SELECTABLE_SLOT',
      evolutionCatalog: catalog,
      bookmarkNotice: this.bookmarkNotice,
    });

    if (state.phase === 'BATTLE' && state.battle !== null) {
      this.syncBattleState(state.battle, activeUnits);
    }
  }

  private cancelBattleClearedTimer(): void {
    if (this.battleClearedTimer !== null) {
      clearTimeout(this.battleClearedTimer);
      this.battleClearedTimer = null;
    }
  }

  private scheduleBattleCleared(delayMs: number): void {
    this.cancelBattleClearedTimer();
    if (delayMs <= 0) {
      this.store.setBattleCleared(true);
      return;
    }
    this.battleClearedTimer = setTimeout(() => {
      this.battleClearedTimer = null;
      this.store.setBattleCleared(true);
    }, delayMs);
  }

  syncBattleState(state: GameState, activePartyOverride?: readonly PartyUnit[]): void {
    if (state.phase.kind !== 'VICTORY') {
      this.cancelBattleClearedTimer();
      this.store.setBattleCleared(false);
    }
    const activeParty = activePartyOverride ?? resolveActiveParty(this.config, state.partyPresetId);
    const shieldRate = activeShieldReduction(state.activeBuffs, this.config.maxShieldReduction);
    const bypassAbsorb = hasBypassAbsorb(state.activeBuffs);
    const pauseBuff = state.activeBuffs.find((b) => b.kind === 'HAZARD_PAUSE');
    const hazardPauseTurns =
      pauseBuff && pauseBuff.remainingTurns > 0 ? pauseBuff.remainingTurns : 0;
    const signature = computeBattleHudSignature(
      state,
      activeParty,
      shieldRate,
      bypassAbsorb,
      hazardPauseTurns,
    );

    this.store.setBattle({
      state,
      activeParty,
      shieldRate,
      bypassAbsorb,
      hazardPauseTurns,
      signature,
    });

    if (state.phase.kind === 'IDLE' && state.turnNumber >= 1) {
      this.store.clearCountups();
    }
  }

  onEvents(events: readonly DomainEvent[]): boolean {
    let speechChanged = false;
    for (const e of events) {
      if (e.type === 'TURN_ENDED' || (e.type === 'TURN_STARTED' && e.turnNumber === 1)) {
        if (this.store.recentHits.length) this.store.recentHits = [];
      } else if (
        (e.type === 'ENEMY_ATTACKED' && e.action !== undefined) ||
        ((e.type === 'ATTACK_PACKET_RESOLVED' ||
          e.type === 'ENEMY_DAMAGED' ||
          e.type === 'ENEMY_ATTACKED' ||
          e.type === 'HAZARD_CANCELLED' ||
          e.type === 'HAZARD_APPLIED' ||
          e.type === 'FOLLOW_UP_RESOLVED') &&
          (this.store.battle?.state.encounter.enemies.length ?? 0) > 1)
      ) {
        this.store.recentHits = [...this.store.recentHits, e];
      }
      if (e.type === 'ENEMY_SPEECH') {
        const lineFn = SPEECH_LINES[e.textKey];
        const detail: { comboCount?: number; amount?: number } = {};
        if (e.comboCount !== undefined) detail.comboCount = e.comboCount;
        if (e.amount !== undefined) detail.amount = e.amount;
        const text = lineFn ? lineFn(detail) : '';
        this.store.setSpeech(e.tone, text, e.textKey);
        speechChanged = text.length > 0;
      } else if (e.type === 'WIRE_ZAPPED') {
        const text = SPEECH_LINES['wireZapped']?.() ?? '';
        this.store.setSpeech('alert', text, 'wireZapped');
        speechChanged = text.length > 0;
      } else if (e.type === 'UNIT_COUNTUP_STEP') {
        this.countupSeq += 1;
        this.store.setCountups(toCountupMap(e.snapshot, this.countupSeq), false);
      } else if (e.type === 'COUNTUP_FINALE') {
        this.countupSeq += 1;
        this.store.setCountups(toCountupMap(e.snapshot, this.countupSeq, true), true);
      } else if (e.type === 'ATTACK_PACKET_RESOLVED') {
        this.store.setCountupFinale(false);
      } else if (e.type === 'BATTLE_WON') {
        const { last } = impactSchedule(events);
        const impactDelayMs = last ? last * 1000 + 120 : 0;
        this.scheduleBattleCleared(impactDelayMs);
      } else if (
        e.type === 'TURN_STARTED' ||
        e.type === 'ENEMY_PRESET_CHANGED' ||
        e.type === 'PARTY_PRESET_CHANGED' ||
        e.type === 'LEADER_SLOT_CHANGED'
      ) {
        this.cancelBattleClearedTimer();
        this.store.clearCountups();
        this.store.setBattleCleared(false);
      }
    }
    return speechChanged;
  }

  destroy(): void {
    this.cancelBattleClearedTimer();
    void unmount(this.app);
  }
}
