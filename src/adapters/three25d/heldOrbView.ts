import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import type { GameState, OrbColor } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import type { BoardOverlay3D } from './boardOverlay';
import { BOARD_PALETTE } from './constants';
import { cellToLocalXY } from './layout';

/**
 * Manages the floating held gem mesh, its soft floor shadow, and the cyan landing ring.
 */
export class HeldOrbView3D {
  readonly root = new THREE.Group();
  private readonly heldGroup = new THREE.Group();
  private readonly heldShadow: THREE.Mesh;
  private readonly landingRing: THREE.Mesh;
  private heldColor: OrbColor | null = null;
  private heldBlind = false;
  private heldMesh: THREE.Group | null = null;

  constructor(private readonly createOrbVisual: (color: OrbColor, blind: boolean) => THREE.Group) {
    this.heldShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.41, 20),
      new THREE.MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    );
    this.heldShadow.visible = false;

    this.landingRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.48, 28),
      new THREE.MeshBasicMaterial({
        color: BOARD_PALETTE.cyanGlow,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: true,
      }),
    );
    this.landingRing.renderOrder = 2;
    this.landingRing.visible = false;

    this.root.add(this.heldShadow, this.landingRing, this.heldGroup);
  }

  clearTemplate(): void {
    if (this.heldMesh) {
      this.heldMesh.removeFromParent();
      this.heldMesh = null;
      this.heldColor = null;
    }
  }

  update(
    state: GameState,
    pointer: PointerVisualState,
    boardRect: { readonly x: number; readonly y: number; readonly cellSize: number },
    overlay: BoardOverlay3D,
  ): void {
    const { dims } = state.board;
    const activeHeld =
      state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;
    if (!activeHeld) {
      if (this.heldMesh) this.heldMesh.visible = false;
      this.heldShadow.visible = false;
      this.landingRing.visible = false;
      overlay.hideDiegeticArcs();
      return;
    }

    const src =
      state.phase.kind === 'MOVING' && state.phase.isHovering && state.phase.hoverAnchor
        ? state.phase.hoverAnchor
        : activeHeld;
    const heldOrb = getOrbAt(state.board, src);
    if (!heldOrb) return;

    const blind = heldOrb.blindTurns > 0;
    if (!this.heldMesh || this.heldColor !== heldOrb.color || this.heldBlind !== blind) {
      if (this.heldMesh) this.heldMesh.removeFromParent();
      this.heldMesh = this.createOrbVisual(heldOrb.color, blind);
      this.heldColor = heldOrb.color;
      this.heldBlind = blind;
      this.heldGroup.add(this.heldMesh);
    }

    const fallback = cellToLocalXY(dims, activeHeld.row, activeHeld.col);
    const lx = pointer.insideBoard
      ? (pointer.x - boardRect.x) / boardRect.cellSize - dims.cols / 2
      : fallback.x;
    const ly = pointer.insideBoard
      ? dims.rows / 2 - (pointer.y - boardRect.y) / boardRect.cellSize
      : fallback.y;

    const isHovering = state.phase.kind === 'MOVING' && state.phase.isHovering;
    const liftZ = isHovering ? 0.98 : 0.52;
    // Slight screen-space +Y lift mirrors Canvas2D so the floor shadow & landing ring clearly show beneath the floating orb.
    const visualLiftY = isHovering ? 0.24 : 0.08;
    this.heldMesh.visible = true;
    this.heldMesh.position.set(lx, ly + visualLiftY, liftZ);
    this.heldMesh.scale.setScalar(isHovering ? 1.18 : 1.08);

    // Distinct floor shadow directly beneath floating gem so height reads unmistakably.
    this.heldShadow.visible = true;
    this.heldShadow.position.set(
      lx + (isHovering ? 0.04 : 0.02),
      ly - (isHovering ? 0.1 : 0.05),
      0.12,
    );
    this.heldShadow.scale.setScalar(isHovering ? 0.86 : 0.96);

    this.landingRing.visible = isHovering;
    if (isHovering) {
      const target = cellToLocalXY(dims, activeHeld.row, activeHeld.col);
      this.landingRing.position.set(target.x, target.y, 0.56);
    }

    overlay.updateDiegeticArcs(state, lx, ly + visualLiftY, liftZ);
  }
}
