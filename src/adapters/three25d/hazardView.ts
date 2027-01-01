import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import {
  getCloudAt,
  getPoisonAt,
  getRouletteAt,
  getTapeAt,
  isCellPeekedByCursor,
  nextRouletteColor,
} from '../../domain/hazards';
import type { GameState, GridCoord, WireEdgeHazard } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import type { AssetStore } from './assetLoader';
import type { AssetKey } from './constants';
import { HazardLines3D } from './hazardLines';
import { cellToLocalXY } from './layout';
import { disposeObjectTree, getBadgeTexture, getToonGradientMap } from './materials';
import { RouletteRingPool3D } from './rouletteRingPool';

interface BadgeSlot {
  sprite: THREE.Sprite;
  lastKey: string;
}

function offsetLockBadge(model: THREE.Group): void {
  model.traverse((obj) => {
    if (!obj.name.endsWith('_padlock') && !obj.name.endsWith('_shackle')) return;
    obj.position.x = 0.28;
  });
}

function cellKey(coord: GridCoord): string {
  return `${coord.row},${coord.col}`;
}

function groupConnectedWires(wires: readonly WireEdgeHazard[]): WireEdgeHazard[][] {
  const parent = new Map<string, string>();
  const find = (key: string): string => {
    const current = parent.get(key) ?? key;
    if (current !== key) {
      const root = find(current);
      parent.set(key, root);
      return root;
    }
    parent.set(key, key);
    return key;
  };
  const union = (a: string, b: string): void => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent.set(rootA, rootB);
  };

  for (const wire of wires) {
    union(cellKey(wire.a), cellKey(wire.b));
  }

  const groups = new Map<string, WireEdgeHazard[]>();
  for (const wire of wires) {
    const root = find(cellKey(wire.a));
    const list = groups.get(root) ?? [];
    list.push(wire);
    groups.set(root, list);
  }
  return [...groups.values()];
}

class MeshPool {
  private readonly items: THREE.Group[] = [];
  private cursor = 0;

  constructor(
    private readonly parent: THREE.Group,
    private readonly assets: AssetStore,
    private readonly key: AssetKey,
  ) {}

  begin(): void {
    this.cursor = 0;
  }

  acquire(): THREE.Group {
    let g = this.items[this.cursor];
    if (!g) {
      g = this.assets.instantiate(this.key);
      this.parent.add(g);
      this.items.push(g);
    }
    this.cursor += 1;
    g.visible = true;
    return g;
  }

  end(): void {
    for (let i = this.cursor; i < this.items.length; i += 1) {
      const g = this.items[i];
      if (g) g.visible = false;
    }
  }

  rebuild(): void {
    for (const g of this.items) this.parent.remove(g);
    this.items.length = 0;
    this.cursor = 0;
  }
}

export class HazardView3D {
  readonly root = new THREE.Group();
  private readonly cloudPeekRadius: number;
  private readonly coveredCells = new Set<string>();
  private readonly poolGroup = new THREE.Group();
  private readonly lines = new HazardLines3D();
  private readonly cloudPeekMat: THREE.MeshToonMaterial;
  private readonly flashlightRing: THREE.Mesh;
  private readonly flashlightGlow: THREE.Mesh;
  private readonly tapeSheenMat: THREE.MeshBasicMaterial;
  private readonly tapeSheenGeo = new THREE.PlaneGeometry(0.88, 0.16);
  private readonly roulettePool: RouletteRingPool3D;
  private readonly poisonPool: MeshPool;
  private readonly tapePool: MeshPool;
  private readonly lockIntactPool: MeshPool;
  private readonly lockCrackedPool: MeshPool;
  private readonly cloudPool: MeshPool;
  private readonly wirePostPool: MeshPool;
  private readonly badgeSlots: BadgeSlot[] = [];
  private readonly sheenMeshes: THREE.Mesh[] = [];
  private badgeCursor = 0;
  private sheenCursor = 0;

  constructor(assets: AssetStore, cloudPeekRadius: number) {
    this.cloudPeekRadius = cloudPeekRadius;
    this.cloudPeekMat = new THREE.MeshToonMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.16,
      gradientMap: getToonGradientMap(),
    });
    this.tapeSheenMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.roulettePool = new RouletteRingPool3D(this.poolGroup);
    this.flashlightRing = new THREE.Mesh(
      new THREE.RingGeometry(cloudPeekRadius + 0.42, cloudPeekRadius + 0.5, 48),
      new THREE.MeshBasicMaterial({
        color: 0x6bb8c9,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthTest: false,
      }),
    );
    this.flashlightRing.renderOrder = 18;
    this.flashlightRing.visible = false;

    this.flashlightGlow = new THREE.Mesh(
      new THREE.CircleGeometry(cloudPeekRadius + 0.44, 36),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.flashlightGlow.renderOrder = 17;
    this.flashlightGlow.visible = false;

    this.poisonPool = new MeshPool(this.poolGroup, assets, 'hazard_poison');
    this.tapePool = new MeshPool(this.poolGroup, assets, 'hazard_tape');
    this.lockIntactPool = new MeshPool(this.poolGroup, assets, 'hazard_lock_intact');
    this.lockCrackedPool = new MeshPool(this.poolGroup, assets, 'hazard_lock_cracked');
    this.cloudPool = new MeshPool(this.poolGroup, assets, 'hazard_cloud');
    this.wirePostPool = new MeshPool(this.poolGroup, assets, 'hazard_wire_post');

    this.root.add(this.poolGroup, this.flashlightGlow, this.flashlightRing, this.lines.root);
  }

  rebuildAsset(key: AssetKey): void {
    if (key === 'hazard_poison') this.poisonPool.rebuild();
    else if (key === 'hazard_tape') this.tapePool.rebuild();
    else if (key === 'hazard_lock_intact') this.lockIntactPool.rebuild();
    else if (key === 'hazard_lock_cracked') this.lockCrackedPool.rebuild();
    else if (key === 'hazard_cloud') this.cloudPool.rebuild();
    else if (key === 'hazard_wire_post') this.wirePostPool.rebuild();
  }

  private placeBadge(
    x: number,
    y: number,
    z: number,
    text: string,
    fg: string,
    bg: string,
    border: string,
    scale: number,
  ): void {
    let slot = this.badgeSlots[this.badgeCursor];
    if (!slot) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ transparent: true, depthTest: false }),
      );
      sprite.renderOrder = 20;
      this.poolGroup.add(sprite);
      slot = { sprite, lastKey: '' };
      this.badgeSlots.push(slot);
    }
    this.badgeCursor += 1;
    const key = `${text}|${fg}|${bg}|${border}`;
    if (slot.lastKey !== key) {
      slot.lastKey = key;
      slot.sprite.material.map = getBadgeTexture(text, fg, bg, border);
      slot.sprite.material.needsUpdate = true;
    }
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(scale, scale, 1);
    slot.sprite.visible = true;
  }

  private placeTapeSheen(x: number, y: number, elapsedSec: number): void {
    let m = this.sheenMeshes[this.sheenCursor];
    if (!m) {
      m = new THREE.Mesh(this.tapeSheenGeo, this.tapeSheenMat);
      m.rotation.z = -0.45;
      m.renderOrder = 6;
      this.poolGroup.add(m);
      this.sheenMeshes.push(m);
    }
    this.sheenCursor += 1;
    const slide = Math.sin(elapsedSec * 2.2 + x * 1.3 + y) * 0.14;
    m.position.set(x + slide * 0.4, y + slide, 0.08);
    m.visible = true;
  }

  private resolvePeekCursor(state: GameState, pointer: PointerVisualState): GridCoord | null {
    if (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING') {
      return state.phase.held ?? pointer.hoveredCell;
    }
    return pointer.hoveredCell;
  }

  update(
    state: GameState,
    pointer: PointerVisualState,
    elapsedSec: number,
    wireZapFlash: number,
  ): ReadonlySet<string> {
    this.coveredCells.clear();
    this.poisonPool.begin();
    this.tapePool.begin();
    this.lockIntactPool.begin();
    this.lockCrackedPool.begin();
    this.cloudPool.begin();
    this.wirePostPool.begin();
    this.badgeCursor = 0;
    this.sheenCursor = 0;
    this.roulettePool.begin();

    const { dims } = state.board;
    const peekCursor = this.resolvePeekCursor(state, pointer);
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4.4);
    const hazardsPaused = state.activeBuffs.some(
      (b) => b.kind === 'HAZARD_PAUSE' && b.remainingTurns > 0,
    );
    let hasCloud = false;

    for (let r = 0; r < dims.rows; r += 1) {
      for (let c = 0; c < dims.cols; c += 1) {
        const coord = { row: r, col: c };
        const pos = cellToLocalXY(dims, r, c);

        const poison = getPoisonAt(state.hazards, coord);
        if (poison) {
          const model = this.poisonPool.acquire();
          model.position.set(pos.x, pos.y, 0.015 + pulse * 0.018);
          model.scale.setScalar(0.98 + pulse * 0.03);
          this.placeBadge(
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
          const model = this.tapePool.acquire();
          model.position.set(pos.x, pos.y, 0.025);
          this.placeTapeSheen(pos.x, pos.y, elapsedSec);
          this.placeBadge(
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
        const roulette = getRouletteAt(state.hazards, coord);
        if (roulette) {
          const interval = Math.max(100, roulette.intervalMs);
          const isMoving = state.phase.kind === 'MOVING';
          const progress = isMoving
            ? (roulette.elapsedMs % interval) / interval
            : (elapsedSec * 0.35) % 1;
          const angle = hazardsPaused ? 0 : progress * Math.PI * 2;
          const nextColor = orb ? nextRouletteColor(orb.color) : 'fire';
          const locked = orb !== null && orb.lockHp > 0;
          this.roulettePool.place(
            pos.x,
            pos.y,
            angle,
            progress,
            nextColor,
            hazardsPaused || locked,
            elapsedSec,
          );
          this.placeBadge(
            pos.x + 0.35,
            pos.y + 0.35,
            0.52,
            String(roulette.remainingTurns),
            hazardsPaused ? '#cbd5e1' : '#fde68a',
            'rgba(15,23,42,0.9)',
            hazardsPaused ? '#64748b' : '#c99b52',
            0.22,
          );
        }
        if (orb && orb.lockHp > 0) {
          const isCracked = orb.lockHp === 1;
          const model = isCracked ? this.lockCrackedPool.acquire() : this.lockIntactPool.acquire();
          const shake = isCracked ? Math.sin(elapsedSec * 16 + r * 2 + c) * 0.018 : 0;
          model.position.set(pos.x + shake, pos.y, 0.32);
          model.rotation.z = isCracked ? shake * 1.4 : 0;
          offsetLockBadge(model);
        }
        if (orb && orb.blindTurns > 0) {
          this.placeBadge(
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
          hasCloud = true;
          const peeked = isCellPeekedByCursor(coord, peekCursor, this.cloudPeekRadius);
          // The irregular mesh does not cover the full silhouette of a gem.
          if (!peeked) this.coveredCells.add(cellKey(coord));
          const model = this.cloudPool.acquire();
          const drift = Math.sin(elapsedSec * 1.6 + r * 1.9 + c * 1.1) * 0.025;
          model.position.set(pos.x + drift, pos.y, peeked ? 0.78 : 0.48);
          model.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            if (!obj.userData['origMat']) obj.userData['origMat'] = obj.material;
            obj.material = peeked ? this.cloudPeekMat : (obj.userData['origMat'] as THREE.Material);
          });
          this.placeBadge(
            pos.x + 0.34,
            pos.y + 0.34,
            0.82,
            String(cloud.remainingTurns),
            '#f8fafc',
            'rgba(15,23,42,0.82)',
            '#cbd5e1',
            0.24,
          );
        }
      }
    }

    const wires = Object.values(state.hazards.wireByEdge);
    const placedPosts = new Set<string>();
    for (const wire of wires) {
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
        const postKey = `${px.toFixed(3)},${py.toFixed(3)}`;
        if (placedPosts.has(postKey)) continue;
        placedPosts.add(postKey);
        const post = this.wirePostPool.acquire();
        post.position.set(px, py, 0.22);
        post.scale.setScalar(0.42);
      }
    }
    for (const group of groupConnectedWires(wires)) {
      let sx = 0;
      let sy = 0;
      let turns = 0;
      for (const wire of group) {
        const pa = cellToLocalXY(dims, wire.a.row, wire.a.col);
        const pb = cellToLocalXY(dims, wire.b.row, wire.b.col);
        sx += (pa.x + pb.x) * 0.5;
        sy += (pa.y + pb.y) * 0.5;
        turns = wire.remainingTurns;
      }
      const count = Math.max(1, group.length);
      this.placeBadge(
        sx / count,
        sy / count,
        0.58,
        String(turns),
        '#fef08a',
        'rgba(15,23,42,0.92)',
        '#c45a52',
        0.16,
      );
    }

    this.poisonPool.end();
    this.tapePool.end();
    this.lockIntactPool.end();
    this.lockCrackedPool.end();
    this.cloudPool.end();
    this.wirePostPool.end();

    for (let i = this.badgeCursor; i < this.badgeSlots.length; i += 1) {
      const slot = this.badgeSlots[i];
      if (slot) slot.sprite.visible = false;
    }
    for (let i = this.sheenCursor; i < this.sheenMeshes.length; i += 1) {
      const m = this.sheenMeshes[i];
      if (m) m.visible = false;
    }
    this.roulettePool.end();

    const showFlashlight = hasCloud && peekCursor !== null;
    this.flashlightRing.visible = showFlashlight;
    this.flashlightGlow.visible = showFlashlight;
    if (showFlashlight && peekCursor) {
      const cp = cellToLocalXY(dims, peekCursor.row, peekCursor.col);
      this.flashlightRing.position.set(cp.x, cp.y, 0.85);
      this.flashlightGlow.position.set(cp.x, cp.y, 0.84);
      this.flashlightRing.scale.setScalar(0.98 + pulse * 0.03);
    }

    this.lines.updateWires(state, elapsedSec, wireZapFlash);
    this.lines.updateTelegraphs(state);
    this.lines.updateHoverTapeFeedback(state);
    return this.coveredCells;
  }

  dispose(): void {
    this.roulettePool.dispose();
    this.lines.dispose();
    this.cloudPeekMat.dispose();
    this.tapeSheenMat.dispose();
    this.tapeSheenGeo.dispose();
    disposeObjectTree(this.root);
  }
}
