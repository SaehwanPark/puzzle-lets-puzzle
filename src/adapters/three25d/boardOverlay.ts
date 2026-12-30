import * as THREE from 'three';
import { activeBrushPaint, activeTimeScaleFactor } from '../../domain/resolution';
import type { BoardDimensions, GameState } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import { BoardOverlayLines3D } from './boardOverlayLines';
import { BOARD_PALETTE, ORB_HEX } from './constants';

export class BoardOverlay3D {
  readonly root = new THREE.Group();
  private readonly timerSegments: THREE.Mesh[] = [];
  private readonly timerMat = new THREE.MeshBasicMaterial({ color: BOARD_PALETTE.cyanGlow });
  private readonly lines = new BoardOverlayLines3D();
  private readonly hoverArcMesh: THREE.Mesh;
  private readonly brushArcMesh: THREE.Mesh;

  private idleTimerColor: number = BOARD_PALETTE.lightSlate;
  private lastHoverKey = '';
  private lastBrushKey = '';

  constructor() {
    this.hoverArcMesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({
        color: BOARD_PALETTE.cyanGlow,
        side: THREE.DoubleSide,
        depthTest: false,
      }),
    );
    this.hoverArcMesh.visible = false;

    this.brushArcMesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, depthTest: false }),
    );
    this.brushArcMesh.visible = false;

    this.root.add(this.lines.root, this.hoverArcMesh, this.brushArcMesh);
  }

  rebuildTimerBars(dims: BoardDimensions): void {
    for (const seg of this.timerSegments) {
      seg.removeFromParent();
      seg.geometry.dispose();
    }
    this.timerSegments.length = 0;

    const barDefs: readonly [number, number, number, number][] = [
      [dims.cols + 0.14, 0.036, 0, dims.rows / 2 + 0.075],
      [0.036, dims.rows + 0.14, dims.cols / 2 + 0.075, 0],
      [dims.cols + 0.14, 0.036, 0, -dims.rows / 2 - 0.075],
      [0.036, dims.rows + 0.14, -dims.cols / 2 - 0.075, 0],
    ];
    for (const [w, h, x, y] of barDefs) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), this.timerMat);
      seg.position.set(x, y, 0.08);
      this.timerSegments.push(seg);
      this.root.add(seg);
    }
  }

  setIdleTimerColor(colorHex: number): void {
    this.idleTimerColor = colorHex;
  }

  updateTimerBorder(state: GameState, wireZapFlash: number): void {
    if (this.timerSegments.length < 4) return;
    if (state.phase.kind === 'HOLDING') {
      this.timerMat.color.setHex(0xdce3ee);
      for (const s of this.timerSegments) {
        s.visible = true;
        s.scale.set(1, 1, 1);
      }
      return;
    }
    if (state.phase.kind !== 'MOVING') {
      this.timerMat.color.setHex(this.idleTimerColor);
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
        ? 0xb84a52
        : slowed
          ? BOARD_PALETTE.cyanGlow
          : ratio > 0.35
            ? 0xdce3ee
            : ratio > 0.18
              ? 0xc98a42
              : 0xb84a52,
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
    this.lines.updateBrackets(state, pointer, flash);
  }

  updateDiagonalGuides(
    dims: BoardDimensions,
    held: { readonly row: number; readonly col: number } | null,
    diagonalLock: boolean,
  ): void {
    this.lines.updateDiagonalGuides(dims, held, diagonalLock);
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
    this.lines.dispose();
    this.hoverArcMesh.geometry.dispose();
    this.brushArcMesh.geometry.dispose();
  }
}
