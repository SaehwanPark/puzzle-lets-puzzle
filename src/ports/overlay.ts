import type { GameState, GrabMode, PartyUnit } from '../domain/types';
import type { EvolutionBranchId } from '../domain/run/run-evolution';
import type { FloorDef, FloorScoutPreview, RunState } from '../domain/run/run-types';
import type { RunScenarioBookmark } from '../sim/run/run-policy-types';
import type { VulnerableScenarioEntry } from '../sim/types';
import type { BoardPresetId, DifficultyId } from '../config/session-options';
import type { RunVariant } from '../config/run-routes';
import type { TutorialDrillId } from '../config/tutorial';
import type { InputStabilitySettings } from '../config/input-stability';

export type AppMode = 'title' | 'run' | 'sandbox' | 'tutorial';

export interface RunOverlayCallbacks {
  onSwapRosterUnit(activeSlotIndex: number, benchUnitId: string): void;
  onSelectRunLeader(slotIndex: number): void;
  onStartFloorBattle(): void;
  onPickDraftUnit(unitId: string): void;
  onSkipDraft(): void;
  onPickRunBonus(bonusId: string): void;
  onPickEvolution(unitId: string, branch: EvolutionBranchId): void;
  onRestartRun(): void;
}

export interface OverlayCallbacks {
  onToggleMode(mode: AppMode): void;
  onToggleGrabMode(mode: GrabMode): void;
  onSetMoveTimePercent(percent: number): void;
  onSetSkyfallEnabled(enabled: boolean): void;
  onSetInputStability(settings: InputStabilitySettings): void;
  onToggleMute(): void;
  onRestart(): void;
  onSwitchPreset(presetId: string): void;
  onSwitchPartyPreset(presetId: string): void;
  onLoadVulnerableScenario(entry: VulnerableScenarioEntry): void;
  onLoadWeakRunBookmark(bookmark: RunScenarioBookmark): void;
  onSelectLeader(slotIndex: number): void;
  onTriggerSkill(slotIndex: number): void;
  onSetDifficulty(difficulty: DifficultyId): void;
  onSetBoardPreset(preset: BoardPresetId): void;
  onStartRun(variant: RunVariant): void;
  onResumeCampaign(): void;
  onDiscardInvalid(): void;
  onSelectTarget(enemyId: string): void;
  onOpenTutorial(): void;
  onStartTutorialDrill(drillId: TutorialDrillId): void;
  onRetryTutorialDrill(): void;
  onReturnToTitle(): void;
}

export interface OverlayUiPort {
  setMode(mode: AppMode): void;
  syncRunState(
    state: RunState,
    floors: readonly FloorDef[],
    preview: FloorScoutPreview | null,
    benchRestPrecharge: boolean,
  ): void;
  syncBattleState(state: GameState, activePartyOverride?: readonly PartyUnit[]): void;
  destroy(): void;
}
