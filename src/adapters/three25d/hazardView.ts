import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import { getCloudAt, getPoisonAt, getTapeAt, isCellPeekedByCursor } from '../../domain/hazards';
import type { GameState, GridCoord } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import type { AssetStore } from './assetLoader';
import { HazardLines3D } from './hazardLines';
import { cellToLocalXY } from './layout';
import { disposeObjectTree, getBadgeTexture, getToonGradientMap } from './materials';

export class HazardView3D {
  readonly root = new THREE.Group();
  private readonly assets: AssetStore;
  private readonly cloudPeekRadius: number;
  private readonly dynamicGroup = new THREE.Group();
  private readonly lines = new HazardLines3D();
  private readonly cloudPeekMat: THREE.MeshToonMaterial;

  constructor(assets: AssetStore, cloudPeekRadius: number) {
    this.assets = assets;
    this.cloudPeekRadius = cloudPeekRadius;
    this.cloudPeekMat = new THREE.MeshToonMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.22,
      gradientMap: getToonGradientMap(),
    });
    this.root.add(this.dynamicGroup, this.lines.root);
  }

  private addBadge(
    x: number,
    y: number,
    z: number,
    text: string,
    fg: string,
    bg: string,
    border: string,
    scale = 0.26,
  ): void {
    const tex = getBadgeTexture(text, fg, bg, border);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale, 1);
    sprite.renderOrder = 20;
    this.dynamicGroup.add(sprite);
  }

  private resolvePeekCursor(state: GameState, pointer: PointerVisualState): GridCoord | null {
    if (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING') {
      return state.phase.held ?? pointer.hoveredCell;
    }
    return pointer.hoveredCell;
  }

  update(state: GameState, pointer: PointerVisualState, elapsedSec: number): void {
    while (this.dynamicGroup.children.length > 0) {
      const child = this.dynamicGroup.children[0];
      if (!child) break;
      this.dynamicGroup.remove(child);
      if (child instanceof THREE.Sprite) {
        child.material.dispose();
      }
    }

    const { dims } = state.board;
    const peekCursor = this.resolvePeekCursor(state, pointer);
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.0);

    for (let r = 0; r < dims.rows; r += 1) {
      for (let c = 0; c < dims.cols; c += 1) {
        const coord = { row: r, col: c };
        const pos = cellToLocalXY(dims, r, c);

        const poison = getPoisonAt(state.hazards, coord);
        if (poison) {
          const model = this.assets.instantiate('hazard_poison');
          model.position.set(pos.x, pos.y, 0.015 + pulse * 0.012);
          this.dynamicGroup.add(model);
          this.addBadge(
            pos.x + 0.34,
            pos.y - 0.34,
            0.45,
            String(poison.remainingTurns),
            '#bef264',
            'rgba(15,23,42,0.88)',
            '#84cc16',
            0.24,
          );
        }

        const tape = getTapeAt(state.hazards, coord);
        if (tape) {
          const model = this.assets.instantiate('hazard_tape');
          model.position.set(pos.x, pos.y, 0.025);
          this.dynamicGroup.add(model);
          this.addBadge(
            pos.x - 0.34,
            pos.y - 0.34,
            0.46,
            String(tape.remainingTurns),
            '#fde68a',
            'rgba(15,23,42,0.9)',
            '#f59e0b',
            0.24,
          );
        }

        const orb = getOrbAt(state.board, coord);
        if (orb && orb.lockHp > 0) {
          const model = this.assets.instantiate(
            orb.lockHp === 1 ? 'hazard_lock_cracked' : 'hazard_lock_intact',
          );
          model.position.set(pos.x, pos.y, 0.32);
          this.dynamicGroup.add(model);
        }
        if (orb && orb.blindTurns > 0) {
          this.addBadge(
            pos.x,
            pos.y,
            0.56,
            String(orb.blindTurns),
            '#ddd6fe',
            'rgba(15,23,42,0.72)',
            '#7c3aed',
            0.32,
          );
        }

        const cloud = getCloudAt(state.hazards, coord);
        if (cloud) {
          const peeked = isCellPeekedByCursor(coord, peekCursor, this.cloudPeekRadius);
          const model = this.assets.instantiate('hazard_cloud');
          model.position.set(pos.x, pos.y, peeked ? 0.72 : 0.48);
          if (peeked) {
            model.traverse((obj) => {
              if (obj instanceof THREE.Mesh) obj.material = this.cloudPeekMat;
            });
          }
          this.dynamicGroup.add(model);
          this.addBadge(
            pos.x + 0.34,
            pos.y + 0.34,
            0.8,
            String(cloud.remainingTurns),
            '#f8fafc',
            'rgba(15,23,42,0.82)',
            '#cbd5e1',
            0.24,
          );
        }
      }
    }

    for (const wire of Object.values(state.hazards.wireByEdge)) {
      const pa = cellToLocalXY(dims, wire.a.row, wire.a.col);
      const pb = cellToLocalXY(dims, wire.b.row, wire.b.col);
      const vertical = wire.a.row === wire.b.row;
      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5;
      const pts: readonly [number, number][] = vertical
        ? [
            [mx, my - 0.5],
            [mx, my + 0.5],
          ]
        : [
            [mx - 0.5, my],
            [mx + 0.5, my],
          ];
      for (const [px, py] of pts) {
        const post = this.assets.instantiate('hazard_wire_post');
        post.position.set(px, py, 0.22);
        this.dynamicGroup.add(post);
      }
      this.addBadge(
        mx,
        my,
        0.58,
        String(wire.remainingTurns),
        '#fef08a',
        'rgba(15,23,42,0.92)',
        '#ef4444',
        0.23,
      );
    }

    this.lines.updateWires(state, elapsedSec);
    this.lines.updateTelegraphs(state);
    this.lines.updateHoverTapeFeedback(state);
  }

  dispose(): void {
    this.lines.dispose();
    this.cloudPeekMat.dispose();
    disposeObjectTree(this.root);
  }
}
