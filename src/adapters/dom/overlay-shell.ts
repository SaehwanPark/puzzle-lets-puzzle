import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import { renderDraftView } from './draft-view';
import { renderBonusRewardView, renderRunEndView } from './reward-view';
import { renderScoutView } from './scout-view';

export interface RunOverlaySyncPayload {
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly preview: FloorScoutPreview | null;
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly draftCandidates: readonly PartyUnit[];
  readonly allowDraftSkip: boolean;
  readonly benchRestPrecharge: boolean;
  readonly activeUnits: readonly PartyUnit[];
  readonly benchUnits: readonly PartyUnit[];
  readonly skillKeyLabels: readonly [string, string, string, string];
  readonly leaderSelectable: boolean;
  readonly bookmarkNotice?: string | null;
}

/**
 * Thin Vanilla DOM shell routing run phases (SCOUT / DRAFT_REWARD / BONUS_REWARD /
 * RUN_VICTORY / RUN_DEFEAT) to focused view renderers. Hidden completely during BATTLE.
 */
export class RunDomOverlay {
  private readonly rootEl: HTMLDivElement;
  private readonly callbacks: RunOverlayCallbacks;
  private selectedActiveSlot: number | null = null;
  private selectedBenchUnitId: string | null = null;
  private lastFloorIndex = -1;
  private lastPayload: RunOverlaySyncPayload | null = null;

  constructor(container: HTMLElement, callbacks: RunOverlayCallbacks) {
    this.callbacks = callbacks;
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'run-overlay hidden';
    this.rootEl.setAttribute('data-role', 'run-overlay');
    container.appendChild(this.rootEl);
  }

  hide(): void {
    this.rootEl.classList.add('hidden');
  }

  sync(payload: RunOverlaySyncPayload): void {
    const { state } = payload;
    if (state.phase === 'BATTLE') {
      this.hide();
      return;
    }

    if (this.lastFloorIndex !== state.floorIndex) {
      this.selectedActiveSlot = null;
      this.selectedBenchUnitId = null;
      this.lastFloorIndex = state.floorIndex;
    }

    this.lastPayload = payload;
    this.rootEl.classList.remove('hidden');

    if (state.phase === 'SCOUT' && payload.preview !== null) {
      this.drawScout(payload);
      return;
    }
    if (state.phase === 'DRAFT_REWARD') {
      renderDraftView(
        this.rootEl,
        {
          state,
          floors: payload.floors,
          candidates: payload.draftCandidates,
          nextFloorPreview: payload.nextFloorPreview,
          allowDraftSkip: payload.allowDraftSkip,
          benchRestPrecharge: payload.benchRestPrecharge,
        },
        this.callbacks,
      );
      return;
    }
    if (state.phase === 'BONUS_REWARD') {
      renderBonusRewardView(
        this.rootEl,
        {
          state,
          floors: payload.floors,
          nextFloorPreview: payload.nextFloorPreview,
          benchRestPrecharge: payload.benchRestPrecharge,
        },
        this.callbacks,
      );
      return;
    }
    renderRunEndView(this.rootEl, state, payload.floors, this.callbacks);
  }

  private drawScout(payload: RunOverlaySyncPayload): void {
    if (payload.preview === null) return;
    renderScoutView(
      this.rootEl,
      {
        state: payload.state,
        floors: payload.floors,
        preview: payload.preview,
        benchRestPrecharge: payload.benchRestPrecharge,
        activeUnits: payload.activeUnits,
        benchUnits: payload.benchUnits,
        skillKeyLabels: payload.skillKeyLabels,
        leaderSelectable: payload.leaderSelectable,
        selectedActiveSlot: this.selectedActiveSlot,
        selectedBenchUnitId: this.selectedBenchUnitId,
        bookmarkNotice: payload.bookmarkNotice ?? null,
      },
      {
        callbacks: this.callbacks,
        onSelectActive: (slot) => {
          if (this.selectedBenchUnitId !== null) {
            const benchId = this.selectedBenchUnitId;
            this.selectedActiveSlot = null;
            this.selectedBenchUnitId = null;
            this.callbacks.onSwapRosterUnit(slot, benchId);
            return;
          }
          this.selectedActiveSlot = this.selectedActiveSlot === slot ? null : slot;
          if (this.lastPayload) this.drawScout(this.lastPayload);
        },
        onSelectBench: (unitId) => {
          if (this.selectedActiveSlot !== null) {
            const slot = this.selectedActiveSlot;
            this.selectedActiveSlot = null;
            this.selectedBenchUnitId = null;
            this.callbacks.onSwapRosterUnit(slot, unitId);
            return;
          }
          this.selectedBenchUnitId = this.selectedBenchUnitId === unitId ? null : unitId;
          if (this.lastPayload) this.drawScout(this.lastPayload);
        },
        onClearSelection: () => {
          this.selectedActiveSlot = null;
          this.selectedBenchUnitId = null;
        },
      },
    );
  }

  destroy(): void {
    this.rootEl.remove();
  }
}
