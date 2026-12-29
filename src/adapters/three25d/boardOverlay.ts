import * as THREE from 'three';
import { clamp2x2Anchor } from '../../domain/board';
import { activeBrushPaint, activeTimeScaleFactor } from '../../domain/resolution';
import type { BoardDimensions, GameState } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import { ORB_HEX } from './constants';
import { cellToLocalXY } from './layout';

export class BoardOverlay3D {
  readonly root = new THREE.Group();
  private readonly timerSegments: THREE.Mesh[] = [];
  private readonly timerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  private readonly bracketLines: THREE.LineSegments;
  private readonly diagLines: THREE.LineSegments;
  private readonly hoverArcMesh: THREE.Mesh;
  private readonly brushArcMesh: THREE.Mesh;

  private lastBracketKey = '';
  private lastDiagKey = '';
  private lastHoverKey = '';
  private lastBrushKey = '';

  constructor() {
    this.bracketLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 }),
    );
    this.diagLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }),
    );
    this.diagLines.visible = false;

    this.hoverArcMesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, side: THREE.DoubleSide, depthTest: false }),
    );
    this.hoverArcMesh.visible = false;

    this.brushArcMesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, depthTest: false }),
    );
    this.brushArcMesh.visible = false;

    this.root.add(this.bracketLines, this.diagLines, this.hoverArcMesh, this.brushArcMesh);
  }

  rebuildTimerBars(dims: BoardDimensions): void {
    for (const seg of this.timerSegments) {
      seg.removeFromParent();
      seg.geometry.dispose();
    }
    this.timerSegments.length = 0;

    const barDefs: readonly [number, number, number, number][] = [
      [dims.cols + 0.24, 0.09, 0, dims.rows / 2 + 0.16],
      [0.09, dims.rows + 0.24, dims.cols / 2 + 0.16, 0],
      [dims.cols + 0.24, 0.09, 0, -dims.rows / 2 - 0.16],
      [0.09, dims.rows + 0.24, -dims.cols / 2 - 0.16, 0],
    ];
    for (const [w, h, x, y] of barDefs) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), this.timerMat);
      seg.position.set(x, y, 0.08);
      this.timerSegments.push(seg);
      this.root.add(seg);
    }
  }

  updateTimerBorder(state: GameState, wireZapFlash: number): void {
    if (this.timerSegments.length < 4) return;
    if (state.phase.kind === 'HOLDING') {
      this.timerMat.color.setHex(0x818cf8);
      for (const s of this.timerSegments) {
        s.visible = true;
        s.scale.set(1, 1, 1);
      }
      return;
    }
    if (state.phase.kind !== 'MOVING') {
      this.timerMat.color.setHex(0x334155);
      for (const s of this.timerSegments) {
        s.visible = true;
        s.scale.set(1, 1, 0.7);
      }
      return;
    }

    const ratio = Math.max(0, Math.min(1, state.phase.remainingMs / state.phase.maxDurationMs));
    const slowed = activeTimeScaleFactor(state.activeBuffs) < 1;
    this.timerMat.color.setHex(
      wireZapFlash > 0
        ? 0xef4444
        : slowed
          ? 0xa78bfa
          : ratio > 0.45
            ? 0x38bdf8
            : ratio > 0.2
              ? 0xfacc15
              : 0xef4444,
    );

    const perSeg = ratio * 4;
    for (let i = 0; i < 4; i += 1) {
      const seg = this.timerSegments[i];
      if (!seg) continue;
      const frac = Math.max(0, Math.min(1, perSeg - (3 - i)));
      seg.visible = frac > 0.01;
      if (i % 2 === 0) seg.scale.set(Math.max(0.01, frac), 1, 1);
      else seg.scale.set(1, Math.max(0.01, frac), 1);
    }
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
      mat.color.setHex(flash > 0 ? 0xbae6fd : state.rotateCooldownMs > 0 ? 0x94a3b8 : 0x38bdf8);
      mat.opacity = flash > 0 ? 1 : state.rotateCooldownMs > 0 ? 0.35 : 0.7;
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

  hideDiegeticArcs(): void {
    this.hoverArcMesh.visible = false;
    this.brushArcMesh.visible = false;
  }

  updateDiegeticArcs(state: GameState, lx: number, ly: number, z: number): void {
    if (state.phase.kind === 'MOVING') {
      const ratio = state.phase.hoverGauge / Math.max(1, state.phase.maxHoverGauge);
      const qKey = `${Math.round(ratio * 40)}|${state.phase.isHovering}`;
      if (qKey !== this.lastHoverKey) {
        this.lastHoverKey = qKey;
        this.hoverArcMesh.geometry.dispose();
        this.hoverArcMesh.geometry = new THREE.RingGeometry(
          0.48,
          0.56,
          24,
          1,
          Math.PI * 1.2,
          Math.max(0.01, Math.PI * 0.6 * ratio),
        );
      }
      this.hoverArcMesh.visible = ratio > 0;
      this.hoverArcMesh.position.set(lx, ly, z + 0.08);
    } else {
      this.hoverArcMesh.visible = false;
    }

    const brush = activeBrushPaint(state.activeBuffs);
    if (brush) {
      const ratio = Math.max(0, Math.min(1, brush.remainingMs / Math.max(1, brush.maxDurationMs)));
      const bKey = `${brush.targetColor}|${Math.round(ratio * 40)}`;
      if (bKey !== this.lastBrushKey) {
        this.lastBrushKey = bKey;
        this.brushArcMesh.geometry.dispose();
        this.brushArcMesh.geometry = new THREE.RingGeometry(
          0.42,
          0.47,
          32,
          1,
          Math.PI * 0.5,
          Math.max(0.01, Math.PI * 2 * ratio),
        );
        const mat = this.brushArcMesh.material;
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(ORB_HEX[brush.targetColor].base);
        }
      }
      this.brushArcMesh.visible = true;
      this.brushArcMesh.position.set(lx, ly, z + 0.09);
    } else {
      this.brushArcMesh.visible = false;
    }
  }

  dispose(): void {
    for (const seg of this.timerSegments) seg.geometry.dispose();
    this.timerMat.dispose();
    this.bracketLines.geometry.dispose();
    this.diagLines.geometry.dispose();
    this.hoverArcMesh.geometry.dispose();
    this.brushArcMesh.geometry.dispose();
  }
}
