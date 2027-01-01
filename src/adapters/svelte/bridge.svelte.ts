import type { EvolutionBranchId } from '../../domain/run/run-evolution';
import type { DomainEvent, GameState, GrabMode, PartyUnit, SpeechTone } from '../../domain/types';
import type { AssetLoadStatus, ScreenPoint } from '../../ports/renderer';
import type { AppMode } from '../../ports/overlay';
import { PROVISIONAL_CONFIG, type ProvisionalConfig } from '../../config/provisional';
import {
  DEFAULT_BOARD_PRESET,
  DEFAULT_DIFFICULTY,
  type BoardPresetId,
  type DifficultyId,
} from '../../config/session-options';
import type { TutorialDrillId } from '../../config/tutorial';
import { MOVE_TIME_PERCENT_DEFAULT } from '../../config/move-time';
import { DEFAULT_INPUT_STABILITY, type InputStabilitySettings } from '../../config/input-stability';
import type { CountupEntryView, RunViewSnapshot, SpeechState } from './view-models';
import { sameScreenPoint } from './view-models';

export type RecentHit = Extract<
  DomainEvent,
  {
    type:
      | 'ENEMY_DAMAGED'
      | 'ENEMY_ATTACKED'
      | 'ATTACK_PACKET_RESOLVED'
      | 'FOLLOW_UP_RESOLVED'
      | 'HAZARD_CANCELLED'
      | 'HAZARD_APPLIED';
  }
>;

export interface BattleViewPayload {
  readonly state: GameState;
  readonly activeParty: readonly PartyUnit[];
  readonly shieldRate: number;
  readonly bypassAbsorb: boolean;
  readonly hazardPauseTurns: number;
  readonly signature: string;
}

/**
 * Thin Svelte 5 runes reactive store holding event-driven overlay state.
 * Equality guards prevent unnecessary DOM writes during MOVING sprint ticks.
 */
export class OverlayStore {
  mode = $state<AppMode>('title');
  difficulty = $state<DifficultyId>(DEFAULT_DIFFICULTY);
  boardPreset = $state<BoardPresetId>(DEFAULT_BOARD_PRESET);
  tutorialDrillId = $state<TutorialDrillId | null>(null);
  tutorialCleared = $state<boolean>(false);
  grabMode = $state<GrabMode>('toggle');
  moveTimePercent = $state<number>(MOVE_TIME_PERCENT_DEFAULT);
  skyfallEnabled = $state<boolean>(true);
  inputStability = $state<InputStabilitySettings>(DEFAULT_INPUT_STABILITY);
  muted = $state<boolean>(false);
  battleCleared = $state<boolean>(false);
  recentHits = $state<readonly RecentHit[]>([]);
  selectedScenarioId = $state<string>('');
  selectedWeakRunId = $state<string>('');
  runSnapshot = $state<RunViewSnapshot | null>(null);
  battle = $state<BattleViewPayload | null>(null);
  evolvedUnits = $state<Readonly<Record<string, EvolutionBranchId>>>({});
  speech = $state<SpeechState>({ tone: 'normal', text: '', textKey: 'intro', seq: 0 });
  speechAnchor = $state<ScreenPoint | null>(null);
  countups = $state<Readonly<Record<number, CountupEntryView>>>({});
  countupFinale = $state<boolean>(false);
  assetLoad = $state<AssetLoadStatus | null>(null);
  gameplayConfig = $state<ProvisionalConfig>(PROVISIONAL_CONFIG);

  private lastBattleSignature = '';
  private speechSeq = 0;

  constructor(
    initialGrabMode: GrabMode,
    initialSpeech: string,
    initialConfig: ProvisionalConfig,
    initialSkyfallEnabled = true,
  ) {
    this.grabMode = initialGrabMode;
    this.gameplayConfig = initialConfig;
    this.skyfallEnabled = initialSkyfallEnabled;
    this.speech = { tone: 'normal', text: initialSpeech, textKey: 'intro', seq: 1 };
    this.speechSeq = 1;
  }

  setGameplayConfig(config: ProvisionalConfig): void {
    this.gameplayConfig = config;
  }

  setMode(mode: AppMode): void {
    if (this.mode !== mode) {
      this.mode = mode;
      // The title backdrop and a fresh run can share unit IDs but use different skills.
      this.invalidateBattleSignature();
    }
  }

  setDifficulty(difficulty: DifficultyId): void {
    if (this.difficulty !== difficulty) {
      this.difficulty = difficulty;
    }
  }

  setBoardPreset(preset: BoardPresetId): void {
    if (this.boardPreset !== preset) {
      this.boardPreset = preset;
    }
  }

  setTutorialDrill(drillId: TutorialDrillId | null): void {
    if (this.tutorialDrillId !== drillId) {
      this.tutorialDrillId = drillId;
    }
  }

  setTutorialCleared(cleared: boolean): void {
    if (this.tutorialCleared !== cleared) {
      this.tutorialCleared = cleared;
    }
  }

  setGrabMode(mode: GrabMode): void {
    if (this.grabMode !== mode) {
      this.grabMode = mode;
    }
  }

  setMoveTimePercent(percent: number): void {
    if (this.moveTimePercent !== percent) {
      this.moveTimePercent = percent;
    }
  }

  setSkyfallEnabled(enabled: boolean): void {
    if (this.skyfallEnabled !== enabled) {
      this.skyfallEnabled = enabled;
    }
  }

  setInputStability(settings: InputStabilitySettings): void {
    if (
      this.inputStability.axisStepRatio === settings.axisStepRatio &&
      this.inputStability.reverseHysteresisRatio === settings.reverseHysteresisRatio &&
      this.inputStability.axisSwitchHysteresisRatio === settings.axisSwitchHysteresisRatio
    ) {
      return;
    }
    this.inputStability = settings;
  }

  setBattleCleared(cleared: boolean): void {
    if (this.battleCleared !== cleared) {
      this.battleCleared = cleared;
    }
  }

  setMuted(muted: boolean): void {
    if (this.muted !== muted) {
      this.muted = muted;
    }
  }

  setScenarioId(id: string): void {
    if (this.selectedScenarioId !== id) {
      this.selectedScenarioId = id;
    }
  }

  setWeakRunId(id: string): void {
    if (this.selectedWeakRunId !== id) {
      this.selectedWeakRunId = id;
    }
  }

  setRunSnapshot(snapshot: RunViewSnapshot): void {
    this.runSnapshot = snapshot;
    this.setEvolvedUnits(snapshot.state.evolvedUnits);
  }

  setEvolvedUnits(next: Readonly<Record<string, EvolutionBranchId>>): void {
    const prevKeys = Object.keys(this.evolvedUnits);
    const nextKeys = Object.keys(next);
    if (
      prevKeys.length === nextKeys.length &&
      nextKeys.every((key) => this.evolvedUnits[key] === next[key])
    ) {
      return;
    }
    this.evolvedUnits = next;
  }

  setBattle(payload: BattleViewPayload): void {
    if (this.lastBattleSignature === payload.signature) {
      return;
    }
    this.lastBattleSignature = payload.signature;
    this.battle = payload;
  }

  invalidateBattleSignature(): void {
    this.lastBattleSignature = '';
  }

  setSpeech(tone: SpeechTone, text: string, textKey = ''): void {
    if (this.speech.tone === tone && this.speech.text === text && this.speech.textKey === textKey) {
      return;
    }
    this.speechSeq += 1;
    this.speech = { tone, text, textKey, seq: this.speechSeq };
  }

  setSpeechAnchor(anchor: ScreenPoint | null): void {
    if (sameScreenPoint(this.speechAnchor, anchor)) {
      return;
    }
    this.speechAnchor = anchor;
  }

  setCountups(next: Readonly<Record<number, CountupEntryView>>, finale = false): void {
    this.countups = next;
    if (this.countupFinale !== finale) {
      this.countupFinale = finale;
    }
  }

  setCountupFinale(finale: boolean): void {
    if (this.countupFinale !== finale) {
      this.countupFinale = finale;
    }
  }

  clearCountups(): void {
    if (Object.keys(this.countups).length === 0 && !this.countupFinale && !this.battleCleared) {
      return;
    }
    this.countups = {};
    this.countupFinale = false;
    this.battleCleared = false;
  }

  setAssetLoadStatus(status: AssetLoadStatus): void {
    const prev = this.assetLoad;
    if (
      prev !== null &&
      prev.phase === status.phase &&
      prev.zone === status.zone &&
      prev.loaded === status.loaded &&
      prev.total === status.total
    ) {
      return;
    }
    this.assetLoad = status;
  }
}
