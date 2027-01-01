import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import type { BoardDimensions, GameState, OrbColor } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import type { AssetStore } from './assetLoader';
import { BoardOverlay3D } from './boardOverlay';
import { BOARD_PALETTE, GEM_ASSET_BY_COLOR } from './constants';
import { HeldOrbView3D } from './heldOrbView';
import { cellToLocalXY } from './layout';
import { disposeObjectTree, getToonGradientMap } from './materials';
import type { Rotate2x2Animator } from './rotateAnim';
import { type BoardFrameKey, type ZoneTheme, getZoneTheme } from './zoneTheme';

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
  private readonly overlay = new BoardOverlay3D();
  private readonly heldOrbView: HeldOrbView3D;

  private readonly darkOrbGeo = new THREE.SphereGeometry(0.36, 16, 12);
  private readonly darkOrbMat: THREE.MeshToonMaterial;
  private readonly tileMatA = new THREE.MeshStandardMaterial({
    color: BOARD_PALETTE.darkSlate,
    roughness: 0.92,
    metalness: 0.04,
  });
  private readonly tileMatB = new THREE.MeshStandardMaterial({
    color: BOARD_PALETTE.deepest,
    roughness: 0.92,
    metalness: 0.04,
  });

  private zoneTheme: ZoneTheme = getZoneTheme(1);
  private tileGeo: THREE.BoxGeometry | null = null;
  private readonly gemPool = new Map<string, GemSlot>();
  private lastDimsKey = '';

  constructor(assets: AssetStore) {
    this.assets = assets;
    this.darkOrbMat = new THREE.MeshToonMaterial({
      color: 0x1e1b4b,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.3,
      gradientMap: getToonGradientMap(),
    });
    this.heldOrbView = new HeldOrbView3D((color, blind) => this.createOrbVisual(color, blind));

    this.root.add(
      this.tilesGroup,
      this.frameSlot,
      this.gemsGroup,
      this.rotatePivot,
      this.overlay.root,
      this.heldOrbView.root,
    );
    this.rebuildFrame();
  }

  setZoneTheme(theme: ZoneTheme): void {
    const frameChanged = this.zoneTheme.boardFrameKey !== theme.boardFrameKey;
    this.zoneTheme = theme;
    this.tileMatA.color.setHex(theme.tileColorA);
    this.tileMatB.color.setHex(theme.tileColorB);
    this.overlay.setIdleTimerColor(theme.idleTimerColor);
    if (frameChanged) {
      this.rebuildFrame();
    }
  }

  getActiveFrameKey(): BoardFrameKey {
    return this.zoneTheme.boardFrameKey;
  }

  rebuildFrame(): void {
    // Frame clones share geometries/materials owned by AssetStore.templates.
    while (this.frameSlot.children.length > 0) {
      const child = this.frameSlot.children[0];
      if (child) this.frameSlot.remove(child);
    }
    const frame = this.assets.instantiate(this.zoneTheme.boardFrameKey);
    frame.position.set(0, 0, -0.06);
    this.frameSlot.add(frame);
  }

  rebuildGemTemplates(): void {
    for (const slot of this.gemPool.values()) {
      if (slot.group) slot.group.removeFromParent();
      slot.group = null;
      slot.color = null;
    }
    this.heldOrbView.clearTemplate();
  }

  private ensureBoardTiles(dims: BoardDimensions): void {
    const key = `${dims.rows}x${dims.cols}`;
    if (key === this.lastDimsKey) return;
    this.lastDimsKey = key;

    while (this.tilesGroup.children.length > 0) {
      const c = this.tilesGroup.children[0];
      if (c) this.tilesGroup.remove(c);
    }
    if (this.tileGeo) {
      this.tileGeo.dispose();
    }

    // Low-saturation dark slate checkerboard tiles preserve 6-gem readability in every zone.
    const tileGeo = new THREE.BoxGeometry(0.95, 0.95, 0.08);
    this.tileGeo = tileGeo;
    for (let r = 0; r < dims.rows; r += 1) {
      for (let c = 0; c < dims.cols; c += 1) {
        const pos = cellToLocalXY(dims, r, c);
        const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? this.tileMatA : this.tileMatB);
        tile.position.set(pos.x, pos.y, -0.04);
        tile.receiveShadow = true;
        this.tilesGroup.add(tile);
      }
    }

    this.overlay.rebuildTimerBars(dims);
    this.frameSlot.scale.set(dims.cols / 6, dims.rows / 5, 1);
    this.pruneGemSlots(dims);
  }

  /** Drop pooled gems that sit outside a newly selected board size. */
  private pruneGemSlots(dims: BoardDimensions): void {
    for (const [key, slot] of this.gemPool) {
      const comma = key.indexOf(',');
      const row = Number(key.slice(0, comma));
      const col = Number(key.slice(comma + 1));
      if (row < dims.rows && col < dims.cols) continue;
      if (slot.group) {
        slot.group.removeFromParent();
        slot.group = null;
        slot.color = null;
      }
      this.gemPool.delete(key);
    }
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
    coveredCells: ReadonlySet<string>,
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
        if (!orb || coveredCells.has(key)) {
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
          slot.group.position.set(pos.x - (pivCenter.x + 0.5), pos.y - (pivCenter.y - 0.5), 0.28);
        } else {
          slot.group.position.set(pos.x, pos.y, 0.28);
        }

        slot.group.visible = true;
        slot.group.scale.setScalar(isHeldSlot || isAnchorSlot ? 0.52 : 1.0);
      }
    }

    this.heldOrbView.update(state, pointer, boardRect, this.overlay);
  }

  dispose(): void {
    this.overlay.dispose();
    disposeObjectTree(this.root);
    this.darkOrbGeo.dispose();
    this.darkOrbMat.dispose();
  }
}
