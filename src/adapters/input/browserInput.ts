import type { KeyBindings } from '../../config/provisional';
import { DEFAULT_INPUT_STABILITY, type InputStabilitySettings } from '../../config/input-stability';
import { coordsEqual } from '../../domain/board';
import type { BoardDimensions, GameState, GrabMode, GridCoord } from '../../domain/types';
import type { InputTranslatorPort, IntentListener } from '../../ports/input';
import type { PointerVisualState, StageRendererPort } from '../../ports/renderer';
import {
  createHeldMoveGuard,
  type HeldMoveGuard,
  nearestBoardCell,
  resolveHeldMoveTarget,
  stepTowardPreferringDiagonal,
} from './heldMoveTarget';

/**
 * Translates high-refresh PointerEvents (getCoalescedEvents) and KeyboardEvents
 * into pure domain ControlIntents.
 */
export class BrowserInputAdapter implements InputTranslatorPort {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: StageRendererPort;
  private readonly keyBindings: KeyBindings;
  private readonly getState: () => GameState;
  private readonly emit: IntentListener;
  private readonly onUserGesture: () => void;

  private grabMode: GrabMode;
  private pointerX = 0;
  private pointerY = 0;
  private insideBoard = false;
  private hoveredCell: GridCoord | null = null;
  private lastPointerCell: GridCoord | null = null;
  private diagonalLock = false;
  private phaseHover = false;
  private heldMoveGuard: HeldMoveGuard | null = null;
  private inputStability: InputStabilitySettings = DEFAULT_INPUT_STABILITY;

  constructor(options: {
    readonly canvas: HTMLCanvasElement;
    readonly renderer: StageRendererPort;
    readonly keyBindings: KeyBindings;
    readonly initialGrabMode: GrabMode;
    readonly getState: () => GameState;
    readonly emit: IntentListener;
    readonly onUserGesture: () => void;
  }) {
    this.canvas = options.canvas;
    this.renderer = options.renderer;
    this.keyBindings = options.keyBindings;
    this.grabMode = options.initialGrabMode;
    this.getState = options.getState;
    this.emit = options.emit;
    this.onUserGesture = options.onUserGesture;

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  setGrabMode(mode: GrabMode): void {
    this.grabMode = mode;
  }

  getGrabMode(): GrabMode {
    return this.grabMode;
  }

  setInputStability(settings: InputStabilitySettings): void {
    this.inputStability = settings;
  }

  getPointerVisual(): PointerVisualState {
    return {
      x: this.pointerX,
      y: this.pointerY,
      insideBoard: this.insideBoard,
      hoveredCell: this.hoveredCell,
      diagonalLock: this.diagonalLock,
      phaseHover: this.phaseHover,
    };
  }

  private getDims(): BoardDimensions {
    return this.getState().board.dims;
  }

  private handleContextMenu = (e: MouseEvent): void => {
    // Suppress native context menu across the game viewport so right-click spin never opens it.
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.onUserGesture();
    this.heldMoveGuard = null;
    const dims = this.getDims();
    const pt = this.renderer.clientToBoardPoint(e.clientX, e.clientY);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    const cell = nearestBoardCell(pt.x, pt.y, this.renderer.getBoardRect(), dims);
    this.hoveredCell = cell;
    this.insideBoard = cell !== null;
    this.lastPointerCell = cell;

    if (!cell) {
      // Clicking outside the board releases an actively held orb so toggle mode can drop anywhere.
      if (e.button === 0) {
        const phase = this.getState().phase;
        if (phase.kind === 'HOLDING' || phase.kind === 'MOVING') {
          const held = phase.held;
          if (held) {
            e.preventDefault();
            this.emit({ type: 'GRAB_OR_RELEASE', at: held });
          }
        }
      }
      return;
    }

    if (e.button === 2) {
      e.preventDefault();
      this.emit({ type: 'AUX_ROTATE_2X2', anchor: cell });
      return;
    }

    if (e.button === 0) {
      e.preventDefault();
      this.emit({ type: 'GRAB_OR_RELEASE', at: cell });
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
    const samples = events.length > 0 ? events : [e];
    const dims = this.getDims();

    // Track every coalesced sample for cursor position, but resolve the held move once
    // from the latest sample so jitter between samples cannot chain swaps and undo them.
    for (const sample of samples) {
      const pt = this.renderer.clientToBoardPoint(sample.clientX, sample.clientY);
      this.pointerX = pt.x;
      this.pointerY = pt.y;
    }
    const pt = { x: this.pointerX, y: this.pointerY };
    const boardRect = this.renderer.getBoardRect();
    const hoverCell = nearestBoardCell(pt.x, pt.y, boardRect, dims);
    this.hoveredCell = hoverCell;
    this.insideBoard = hoverCell !== null;
    if (!hoverCell) {
      this.lastPointerCell = null;
      this.heldMoveGuard = null;
      return;
    }

    const phase = this.getState().phase;
    const holding = phase.kind === 'HOLDING' || phase.kind === 'MOVING';
    const held = holding ? phase.held : null;
    let cell = hoverCell;
    if (held !== null) {
      const resolved = resolveHeldMoveTarget(
        held,
        pt.x,
        pt.y,
        boardRect,
        dims,
        this.diagonalLock,
        this.heldMoveGuard,
        this.inputStability,
      );
      cell = resolved.target;
      this.heldMoveGuard = resolved.guard;
    } else {
      this.heldMoveGuard = null;
    }

    // Ignore sub-cell jitter so rotating a held orb doesn't snap it back on tiny mouse motion.
    if (this.lastPointerCell && coordsEqual(this.lastPointerCell, cell)) {
      return;
    }
    this.lastPointerCell = cell;

    if (!holding || !held) return;

    if (this.phaseHover) {
      this.emit({
        type: 'MOVE_CURSOR',
        at: cell,
        diagonalLock: this.diagonalLock,
        phaseHover: true,
      });
      return;
    }

    // Walk intermediate cells so fast flicks don't miss swaps.
    const path = stepTowardPreferringDiagonal(held, cell, this.diagonalLock);
    if (path.length > 1) {
      const previous = path[path.length - 2] ?? held;
      const last = path[path.length - 1] ?? cell;
      const axis = last.row !== previous.row ? 'row' : 'col';
      this.heldMoveGuard = createHeldMoveGuard(previous, pt.x, pt.y, boardRect, axis);
    }
    for (const next of path) {
      this.emit({
        type: 'MOVE_CURSOR',
        at: next,
        diagonalLock: this.diagonalLock,
        phaseHover: false,
      });
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.grabMode !== 'hold' || e.button !== 0) return;
    const phase = this.getState().phase;
    if (phase.kind !== 'HOLDING' && phase.kind !== 'MOVING') return;
    const held = phase.held;
    if (!held) return;
    const at = this.hoveredCell ?? held;
    this.heldMoveGuard = null;
    this.emit({ type: 'GRAB_OR_RELEASE', at });
  };

  private handlePointerLeave = (): void => {
    this.insideBoard = false;
    this.hoveredCell = null;
    this.lastPointerCell = null;
    this.heldMoveGuard = null;
  };

  private resetPointerTracking = (): void => {
    this.lastPointerCell = null;
    this.heldMoveGuard = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    // Leave Space and native selection keys to the run menus, including the comparison dialog.
    if (e.target instanceof Element && e.target.closest('[data-role="run-overlay"]')) return;
    if (e.key === this.keyBindings.diagonalLock) {
      if (!this.diagonalLock) this.resetPointerTracking();
      this.diagonalLock = true;
      return;
    }

    if (e.code === this.keyBindings.phaseHover) {
      e.preventDefault();
      if (!this.phaseHover) {
        this.phaseHover = true;
        this.resetPointerTracking();
        const phase = this.getState().phase;
        if (phase.kind === 'MOVING' && phase.held) {
          this.emit({
            type: 'MOVE_CURSOR',
            at: phase.held,
            diagonalLock: this.diagonalLock,
            phaseHover: true,
          });
        }
      }
      return;
    }

    if (e.repeat) return;

    const skillIdx = this.keyBindings.skills.indexOf(e.code);
    if (skillIdx >= 0) {
      this.onUserGesture();
      this.emit({ type: 'TRIGGER_SKILL_SLOT', slotIndex: skillIdx });
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.key === this.keyBindings.diagonalLock) {
      if (this.diagonalLock) this.resetPointerTracking();
      this.diagonalLock = false;
      return;
    }

    if (e.code === this.keyBindings.phaseHover) {
      if (this.phaseHover) this.resetPointerTracking();
      this.phaseHover = false;
      const phase = this.getState().phase;
      if (phase.kind === 'MOVING' && phase.isHovering && phase.held) {
        this.emit({
          type: 'MOVE_CURSOR',
          at: phase.held,
          diagonalLock: this.diagonalLock,
          phaseHover: false,
        });
      }
    }
  };

  private handleBlur = (): void => {
    this.diagonalLock = false;
    this.phaseHover = false;
    this.resetPointerTracking();

    const phase = this.getState().phase;
    if (phase.kind === 'MOVING' && phase.isHovering && phase.held) {
      this.emit({
        type: 'MOVE_CURSOR',
        at: phase.held,
        diagonalLock: false,
        phaseHover: false,
      });
    }
  };

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
