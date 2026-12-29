import {
  getEligibleEvolutionUnitIds,
  type UnitEvolutionCatalog,
} from '../../domain/run/run-evolution';
import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import { renderDraftView } from './draft-view';
import { renderEvolveView } from './evolve-view';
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
  readonly evolutionCatalog?: UnitEvolutionCatalog;
  readonly bookmarkNotice?: string | null;
}

/**
 * Thin Vanilla DOM shell routing run phases (SCOUT / DRAFT_REWARD / BONUS_REWARD /
 * EVOLVE_REWARD / RUN_VICTORY / RUN_DEFEAT) to focused view renderers. Hidden completely during BATTLE.
 */
export class RunDomOverlay {
  private readonly rootEl: HTMLDivElement;
  private readonly callbacks: RunOverlayCallbacks;
  private selectedActiveSlot: number | null = null;
  private selectedBenchUnitId: string | null = null;
  private selectedEvolveUnitId: string | null = null;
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
      this.selectedEvolveUnitId = null;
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
    if (state.phase === 'EVOLVE_REWARD' && payload.evolutionCatalog) {
      this.drawEvolve(payload);
      return;
    }
    renderRunEndView(this.rootEl, state, payload.floors, this.callbacks);
  }

  private drawEvolve(payload: RunOverlaySyncPayload): void {
    const catalog = payload.evolutionCatalog;
    if (!catalog) return;
    const eligibleIds = new Set(getEligibleEvolutionUnitIds(payload.state, catalog));
    const eligibleUnits = payload.state.roster.filter((unit) => eligibleIds.has(unit.id));
    if (
      this.selectedEvolveUnitId === null ||
      !eligibleUnits.some((unit) => unit.id === this.selectedEvolveUnitId)
    ) {
      this.selectedEvolveUnitId = eligibleUnits[0]?.id ?? null;
    }
    renderEvolveView(
      this.rootEl,
      {
        state: payload.state,
        floors: payload.floors,
        eligibleUnits,
        selectedUnitId: this.selectedEvolveUnitId,
        evolutionCatalog: catalog,
        nextFloorPreview: payload.nextFloorPreview,
        benchRestPrecharge: payload.benchRestPrecharge,
      },
      {
        callbacks: this.callbacks,
        onSelectUnit: (unitId) => {
          this.selectedEvolveUnitId = unitId;
          if (this.lastPayload) this.drawEvolve(this.lastPayload);
        },
      },
    );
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
        ...(payload.evolutionCatalog !== undefined
          ? { evolutionCatalog: payload.evolutionCatalog }
          : {}),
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
