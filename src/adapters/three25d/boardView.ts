import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import type { BoardDimensions, GameState, OrbColor } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import type { AssetStore } from './assetLoader';
import { BoardOverlay3D } from './boardOverlay';
import { GEM_ASSET_BY_COLOR } from './constants';
import { cellToLocalXY } from './layout';
import { disposeObjectTree, getToonGradientMap } from './materials';
import type { Rotate2x2Animator } from './rotateAnim';

interface GemSlot {
  color: OrbColor | null;
  blind: boolean;
  group: THREE.Group | null;
}

export class BoardView3D {
  readonly root = new THREE.Group();
  private readonly assets: AssetStore;
  private readonly tilesGroup = new THREE.Group();
  private readonly frameSlot = new THREE.Group();
  private readonly gemsGroup = new THREE.Group();
  private readonly rotatePivot = new THREE.Group();
  private readonly heldGroup = new THREE.Group();
  private readonly overlay = new BoardOverlay3D();

  private readonly heldShadow: THREE.Mesh;
  private readonly landingRing: THREE.Mesh;
  private readonly darkOrbGeo = new THREE.SphereGeometry(0.36, 16, 12);
  private readonly darkOrbMat: THREE.MeshToonMaterial;

  private readonly gemPool = new Map<string, GemSlot>();
  private heldColor: OrbColor | null = null;
  private heldBlind = false;
  private heldMesh: THREE.Group | null = null;
  private lastDimsKey = '';

  constructor(assets: AssetStore) {
    this.assets = assets;
    this.darkOrbMat = new THREE.MeshToonMaterial({
      color: 0x1e1b4b,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.3,
      gradientMap: getToonGradientMap(),
    });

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
        color: 0x67e8f9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.landingRing.renderOrder = 12;
    this.landingRing.visible = false;

    this.root.add(
      this.tilesGroup,
      this.frameSlot,
      this.gemsGroup,
      this.rotatePivot,
      this.overlay.root,
      this.heldShadow,
      this.landingRing,
      this.heldGroup,
    );
    this.rebuildFrame();
  }

  rebuildFrame(): void {
    while (this.frameSlot.children.length > 0) {
      const child = this.frameSlot.children[0];
      if (child) this.frameSlot.remove(child);
    }
    const frame = this.assets.instantiate('board_frame');
    frame.position.set(0, 0, -0.06);
    this.frameSlot.add(frame);
  }

  rebuildGemTemplates(): void {
    for (const slot of this.gemPool.values()) {
      if (slot.group) slot.group.removeFromParent();
      slot.group = null;
      slot.color = null;
    }
    if (this.heldMesh) {
      this.heldMesh.removeFromParent();
      this.heldMesh = null;
      this.heldColor = null;
    }
  }

  private ensureBoardTiles(dims: BoardDimensions): void {
    const key = `${dims.rows}x${dims.cols}`;
    if (key === this.lastDimsKey) return;
    this.lastDimsKey = key;

    while (this.tilesGroup.children.length > 0) {
      const c = this.tilesGroup.children[0];
      if (c) this.tilesGroup.remove(c);
    }

    const tileGeo = new THREE.BoxGeometry(0.97, 0.97, 0.08);
    const matA = new THREE.MeshToonMaterial({ color: 0x222e46, gradientMap: getToonGradientMap() });
    const matB = new THREE.MeshToonMaterial({ color: 0x192338, gradientMap: getToonGradientMap() });
    for (let r = 0; r < dims.rows; r += 1) {
      for (let c = 0; c < dims.cols; c += 1) {
        const pos = cellToLocalXY(dims, r, c);
        const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? matA : matB);
        tile.position.set(pos.x, pos.y, -0.04);
        tile.receiveShadow = true;
        this.tilesGroup.add(tile);
      }
    }

    this.overlay.rebuildTimerBars(dims);
    this.frameSlot.scale.set(dims.cols / 6, dims.rows / 5, 1);
  }

  private createOrbVisual(color: OrbColor, blind: boolean): THREE.Group {
    if (blind) {
      const g = new THREE.Group();
      const sphere = new THREE.Mesh(this.darkOrbGeo, this.darkOrbMat);
      sphere.scale.set(1, 1, 0.52);
      sphere.castShadow = true;
      g.add(sphere);
      return g;
    }
    return this.assets.instantiate(GEM_ASSET_BY_COLOR[color]);
  }

  update(
    state: GameState,
    pointer: PointerVisualState,
    boardRect: { readonly x: number; readonly y: number; readonly cellSize: number },
    rotator: Rotate2x2Animator,
    wireZapFlash: number,
  ): void {
    const { dims } = state.board;
    this.ensureBoardTiles(dims);
    this.overlay.updateTimerBorder(state, wireZapFlash);

    const rotState = rotator.getState();
    if (rotState) {
      const tl = cellToLocalXY(dims, rotState.anchor.row, rotState.anchor.col);
      this.rotatePivot.position.set(tl.x + 0.5, tl.y - 0.5, rotState.liftZ);
      this.rotatePivot.rotation.set(0, 0, rotState.angleRad);
    } else {
      this.rotatePivot.position.set(0, 0, 0);
      this.rotatePivot.rotation.set(0, 0, 0);
    }

    const activeHeld =
      state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;
    const hoverAnchor = state.phase.kind === 'MOVING' ? state.phase.hoverAnchor : null;

    this.overlay.updateBrackets(state, pointer, rotState?.flash ?? 0);
    this.overlay.updateDiagonalGuides(dims, activeHeld, pointer.diagonalLock);

    for (let r = 0; r < dims.rows; r += 1) {
      for (let c = 0; c < dims.cols; c += 1) {
        const key = `${r},${c}`;
        let slot = this.gemPool.get(key);
        if (!slot) {
          slot = { color: null, blind: false, group: null };
          this.gemPool.set(key, slot);
        }
        const orb = getOrbAt(state.board, { row: r, col: c });
        if (!orb) {
          if (slot.group) slot.group.visible = false;
          continue;
        }
        const blind = orb.blindTurns > 0;
        if (!slot.group || slot.color !== orb.color || slot.blind !== blind) {
          if (slot.group) slot.group.removeFromParent();
          slot.group = this.createOrbVisual(orb.color, blind);
          slot.color = orb.color;
          slot.blind = blind;
        }

        const isHeldSlot =
          activeHeld && !hoverAnchor && activeHeld.row === r && activeHeld.col === c;
        const isAnchorSlot = hoverAnchor && hoverAnchor.row === r && hoverAnchor.col === c;
        const pos = cellToLocalXY(dims, r, c);

        const inRotate = rotState !== null && rotator.isInside(r, c);
        const targetParent = inRotate ? this.rotatePivot : this.gemsGroup;
        if (slot.group.parent !== targetParent) targetParent.add(slot.group);

        if (inRotate && rotState) {
          const pivCenter = cellToLocalXY(dims, rotState.anchor.row, rotState.anchor.col);
          slot.group.position.set(pos.x - (pivCenter.x + 0.5), pos.y - (pivCenter.y - 0.5), 0.22);
        } else {
          slot.group.position.set(pos.x, pos.y, 0.22);
        }

        slot.group.visible = true;
        slot.group.scale.setScalar(isHeldSlot || isAnchorSlot ? 0.52 : 1.0);
      }
    }

    this.updateHeldOrb(state, pointer, boardRect);
  }

  private updateHeldOrb(
    state: GameState,
    pointer: PointerVisualState,
    boardRect: { readonly x: number; readonly y: number; readonly cellSize: number },
  ): void {
    const { dims } = state.board;
    const activeHeld =
      state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;
    if (!activeHeld) {
      if (this.heldMesh) this.heldMesh.visible = false;
      this.heldShadow.visible = false;
      this.landingRing.visible = false;
      this.overlay.hideDiegeticArcs();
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
      this.landingRing.position.set(target.x, target.y, 0.14);
    }

    this.overlay.updateDiegeticArcs(state, lx, ly + visualLiftY, liftZ);
  }

  dispose(): void {
    this.overlay.dispose();
    disposeObjectTree(this.root);
    this.darkOrbGeo.dispose();
    this.darkOrbMat.dispose();
  }
}
