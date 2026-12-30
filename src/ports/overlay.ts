import type { GameState, GrabMode, PartyUnit } from '../domain/types';
import type { EvolutionBranchId } from '../domain/run/run-evolution';
import type { FloorDef, FloorScoutPreview, RunState } from '../domain/run/run-types';
import type { RunScenarioBookmark } from '../sim/run/run-policy-types';
import type { VulnerableScenarioEntry } from '../sim/types';

export type AppMode = 'run' | 'sandbox';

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
  onToggleMute(): void;
  onRestart(): void;
  onSwitchPreset(presetId: string): void;
  onSwitchPartyPreset(presetId: string): void;
  onLoadVulnerableScenario(entry: VulnerableScenarioEntry): void;
  onLoadWeakRunBookmark(bookmark: RunScenarioBookmark): void;
  onSelectLeader(slotIndex: number): void;
  onTriggerSkill(slotIndex: number): void;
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
