import * as THREE from 'three';
import { clamp2x2Anchor } from '../../domain/board';
import type { BoardDimensions, GameState } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import { BOARD_PALETTE } from './constants';
import { cellToLocalXY } from './layout';

/**
 * Corner bracket and Shift diagonal guide line segments rendered on the 3D board.
 */
export class BoardOverlayLines3D {
  readonly root = new THREE.Group();
  private readonly bracketLines: THREE.LineSegments;
  private readonly diagLines: THREE.LineSegments;
  private lastBracketKey = '';
  private lastDiagKey = '';

  constructor() {
    this.bracketLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: BOARD_PALETTE.cyanGlow,
        transparent: true,
        opacity: 0.8,
      }),
    );
    this.diagLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }),
    );
    this.diagLines.visible = false;
    this.root.add(this.bracketLines, this.diagLines);
  }

  updateBrackets(state: GameState, pointer: PointerVisualState, flash: number): void {
    const show =
      pointer.hoveredCell &&
      (state.phase.kind === 'IDLE' ||
        state.phase.kind === 'HOLDING' ||
        state.phase.kind === 'MOVING');
    this.bracketLines.visible = Boolean(show);
    if (!show || !pointer.hoveredCell) {
      this.lastBracketKey = '';
      return;
    }

    const anchor = clamp2x2Anchor(state.board.dims, pointer.hoveredCell);
    const key = `${anchor.row},${anchor.col}|${state.board.dims.rows}x${state.board.dims.cols}`;
    if (key !== this.lastBracketKey) {
      this.lastBracketKey = key;
      const tl = cellToLocalXY(state.board.dims, anchor.row, anchor.col);
      const x0 = tl.x - 0.48;
      const y0 = tl.y + 0.48;
      const x1 = x0 + 1.96;
      const y1 = y0 - 1.96;
      const len = 0.26;
      const z = 0.38;
      const pts = [
        x0,
        y0 - len,
        z,
        x0,
        y0,
        z,
        x0,
        y0,
        z,
        x0 + len,
        y0,
        z,
        x1 - len,
        y0,
        z,
        x1,
        y0,
        z,
        x1,
        y0,
        z,
        x1,
        y0 - len,
        z,
        x1,
        y1 + len,
        z,
        x1,
        y1,
        z,
        x1,
        y1,
        z,
        x1 - len,
        y1,
        z,
        x0 + len,
        y1,
        z,
        x0,
        y1,
        z,
        x0,
        y1,
        z,
        x0,
        y1 + len,
        z,
      ];
      this.bracketLines.geometry.dispose();
      this.bracketLines.geometry = new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(pts, 3),
      );
    }

    const mat = this.bracketLines.material;
    if (mat instanceof THREE.LineBasicMaterial) {
      mat.color.setHex(
        flash > 0
          ? BOARD_PALETTE.cyanFlash
          : state.rotateCooldownMs > 0
            ? BOARD_PALETTE.lightSlate
            : BOARD_PALETTE.cyanGlow,
      );
      mat.opacity = flash > 0 ? 1 : state.rotateCooldownMs > 0 ? 0.4 : 0.78;
    }
  }

  updateDiagonalGuides(
    dims: BoardDimensions,
    held: { readonly row: number; readonly col: number } | null,
    diagonalLock: boolean,
  ): void {
    if (!diagonalLock || !held) {
      this.diagLines.visible = false;
      this.lastDiagKey = '';
      return;
    }
    const key = `${held.row},${held.col}|${dims.rows}x${dims.cols}`;
    if (key !== this.lastDiagKey) {
      this.lastDiagKey = key;
      const c = cellToLocalXY(dims, held.row, held.col);
      const d = 1.15;
      const z = 0.42;
      const pts = [
        c.x,
        c.y,
        z,
        c.x - d,
        c.y + d,
        z,
        c.x,
        c.y,
        z,
        c.x + d,
        c.y + d,
        z,
        c.x,
        c.y,
        z,
        c.x - d,
        c.y - d,
        z,
        c.x,
        c.y,
        z,
        c.x + d,
        c.y - d,
        z,
      ];
      this.diagLines.geometry.dispose();
      this.diagLines.geometry = new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(pts, 3),
      );
    }
    this.diagLines.visible = true;
  }

  dispose(): void {
    this.bracketLines.geometry.dispose();
    this.diagLines.geometry.dispose();
  }
}
