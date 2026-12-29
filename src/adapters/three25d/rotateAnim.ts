import type { GridCoord } from '../../domain/types';

export interface ActiveRotation {
  readonly anchor: GridCoord;
  readonly elapsedSec: number;
  readonly durationSec: number;
}

/**
 * Animates a right-click 2x2 clockwise swap visually from -90deg CCW offset to 0deg
 * with a crisp +Z lift so the 4 orbs appear to physically spin in 3D space.
 */
export class Rotate2x2Animator {
  private active: ActiveRotation | null = null;
  readonly durationSec = 0.24;

  trigger(anchor: GridCoord): void {
    this.active = {
      anchor,
      elapsedSec: 0,
      durationSec: this.durationSec,
    };
  }

  reset(): void {
    this.active = null;
  }

  step(dtSec: number): void {
    if (!this.active) return;
    const nextElapsed = this.active.elapsedSec + dtSec;
    if (nextElapsed >= this.active.durationSec) {
      this.active = null;
      return;
    }
    this.active = {
      anchor: this.active.anchor,
      elapsedSec: nextElapsed,
      durationSec: this.active.durationSec,
    };
  }

  getState(): {
    readonly anchor: GridCoord;
    readonly angleRad: number;
    readonly liftZ: number;
    readonly flash: number;
  } | null {
    if (!this.active) return null;
    const t = Math.max(0, Math.min(1, this.active.elapsedSec / this.active.durationSec));
    const easeOut = 1 - Math.pow(1 - t, 3);
    // Positive Z rotation is counter-clockwise in XY, so starting at +PI/2 settles clockwise into final slots.
    const angleRad = (Math.PI / 2) * (1 - easeOut);
    const liftZ = Math.sin(t * Math.PI) * 0.42;
    return {
      anchor: this.active.anchor,
      angleRad,
      liftZ,
      flash: 1 - t,
    };
  }

  isInside(row: number, col: number): boolean {
    if (!this.active) return false;
    const { anchor } = this.active;
    return row >= anchor.row && row <= anchor.row + 1 && col >= anchor.col && col <= anchor.col + 1;
  }
}
