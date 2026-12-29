import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import type { DomainEvent, GameState } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import { ORB_HEX } from './constants';
import { type CellHighlight, type EffectImpulseState, applyEffectEvents } from './effectEvents';
import { EffectPools3D } from './effectPools';
import { type StageLayout, boardPointToWorld } from './layout';
import { disposeObjectTree } from './materials';

export class EffectsView3D {
  readonly root = new THREE.Group();
  private readonly impulses: EffectImpulseState = {
    enemyHitFlash: 0,
    enemyShake: 0,
    enemyRecoil: 0,
    wireZapFlash: 0,
    screenShake: 0,
  };

  private readonly pools: EffectPools3D;
  private readonly trailPoints: { x: number; y: number; life: number }[] = [];
  private readonly trailLine: THREE.Line;
  private readonly highlightGroup = new THREE.Group();
  private readonly highlights: CellHighlight[] = [];
  private activeProjectilesCount = 0;

  get enemyHitFlash(): number {
    return this.impulses.enemyHitFlash;
  }
  get enemyShake(): number {
    return this.impulses.enemyShake;
  }
  get enemyRecoil(): number {
    return this.impulses.enemyRecoil;
  }
  get wireZapFlash(): number {
    return this.impulses.wireZapFlash;
  }
  get screenShake(): number {
    return this.impulses.screenShake;
  }
  get activeProjectiles(): number {
    return this.activeProjectilesCount;
  }

  constructor() {
    this.root.add(this.highlightGroup);
    this.pools = new EffectPools3D(this.root);

    this.trailLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xff4d4f, transparent: true, opacity: 0.92 }),
    );
    this.trailLine.renderOrder = 15;
    this.root.add(this.trailLine);
  }

  reset(): void {
    this.impulses.enemyHitFlash = 0;
    this.impulses.enemyShake = 0;
    this.impulses.enemyRecoil = 0;
    this.impulses.wireZapFlash = 0;
    this.impulses.screenShake = 0;
    this.trailPoints.length = 0;
    this.activeProjectilesCount = 0;
    this.pools.reset();
    for (const h of this.highlights) {
      h.mesh.removeFromParent();
      h.mesh.geometry.dispose();
      const mat = h.mesh.material;
      if (mat instanceof THREE.Material) mat.dispose();
    }
    this.highlights.length = 0;
  }

  handleEvents(events: readonly DomainEvent[], layout: StageLayout): void {
    applyEffectEvents(
      events,
      layout,
      this.pools,
      this.highlightGroup,
      this.highlights,
      this.impulses,
    );
  }

  step(dtSec: number, state: GameState, pointer: PointerVisualState, layout: StageLayout): void {
    this.impulses.enemyHitFlash = Math.max(0, this.impulses.enemyHitFlash - dtSec);
    this.impulses.enemyShake = Math.max(0, this.impulses.enemyShake - dtSec);
    this.impulses.enemyRecoil = Math.max(0, this.impulses.enemyRecoil - dtSec * 4.5);
    this.impulses.wireZapFlash = Math.max(0, this.impulses.wireZapFlash - dtSec);
    this.impulses.screenShake = Math.max(0, this.impulses.screenShake - dtSec * 28);

    for (const p of this.pools.particles) {
      if (!p.active) continue;
      p.life -= dtSec;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dtSec;
      p.mesh.position.y += p.vy * dtSec;
      p.mesh.position.z += p.vz * dtSec;
      p.vy -= 260 * dtSec;
      const r = p.life / p.maxLife;
      p.mesh.scale.setScalar(r);
      const mat = p.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = r;
    }

    for (const s of this.pools.shards) {
      if (!s.active) continue;
      s.life -= dtSec;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.x += s.vx * dtSec;
      s.mesh.position.y += s.vy * dtSec;
      s.mesh.position.z += s.vz * dtSec;
      s.vy -= 420 * dtSec;
      s.mesh.rotation.x += s.rotSpeed * dtSec;
      s.mesh.rotation.z += s.rotSpeed * 0.8 * dtSec;
      const r = s.life / s.maxLife;
      const mat = s.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = Math.min(1, r * 1.4);
    }

    for (const sw of this.pools.shockwaves) {
      if (!sw.active) continue;
      sw.life -= dtSec;
      if (sw.life <= 0) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      sw.mesh.scale.setScalar(0.4 + ease * sw.maxScale);
      const mat = sw.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = (1 - t) * 0.85;
    }

    let projCount = 0;
    for (const pr of this.pools.projectiles) {
      if (!pr.active) continue;
      projCount += 1;
      if (pr.delay > 0) {
        pr.delay -= dtSec;
        continue;
      }
      pr.group.visible = true;
      pr.progress += dtSec / pr.duration;
      const t = Math.min(1, pr.progress);
      const inv = 1 - t;
      // Quadratic Bezier arc from party card dock into the 3D enemy.
      const bx = inv * inv * pr.startX + 2 * inv * t * pr.ctrlX + t * t * pr.targetX;
      const by = inv * inv * pr.startY + 2 * inv * t * pr.ctrlY + t * t * pr.targetY;
      pr.group.position.set(bx, by, 210);
      pr.halo.scale.setScalar(0.95 + Math.sin(t * Math.PI) * 0.55);

      pr.trailTimer += dtSec;
      if (pr.trailTimer >= 0.024) {
        pr.trailTimer = 0;
        this.pools.spawnTrailDot(bx, by, 205, new THREE.Color(pr.colorCss).getHex());
      }

      if (pr.progress >= 1) {
        pr.active = false;
        pr.group.visible = false;
        const hex = new THREE.Color(pr.colorCss).getHex();
        this.pools.spawnShockwave(pr.targetX, pr.targetY, 145, hex, 3.0);
        this.pools.spawnBurst(pr.targetX, pr.targetY, 130, hex, 7);
        this.pools.spawnText(pr.targetX, pr.targetY + 26, pr.label, pr.colorCss, 22);
      }
    }
    this.activeProjectilesCount = projCount;

    for (const ft of this.pools.texts) {
      if (!ft.active) continue;
      ft.life -= dtSec;
      if (ft.life <= 0) {
        ft.active = false;
        ft.sprite.visible = false;
        continue;
      }
      ft.sprite.position.y += ft.vy * dtSec;
      ft.sprite.material.opacity = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    }

    for (let i = this.highlights.length - 1; i >= 0; i -= 1) {
      const h = this.highlights[i];
      if (!h) continue;
      h.life -= dtSec;
      if (h.life <= 0) {
        h.mesh.removeFromParent();
        h.mesh.geometry.dispose();
        const mat = h.mesh.material;
        if (mat instanceof THREE.Material) mat.dispose();
        this.highlights.splice(i, 1);
      } else {
        const mat = h.mesh.material;
        if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = (h.life / h.maxLife) * 0.55;
      }
    }

    for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
      const pt = this.trailPoints[i];
      if (!pt) continue;
      pt.life -= dtSec;
      if (pt.life <= 0) this.trailPoints.splice(i, 1);
    }
    if (state.phase.kind === 'MOVING' && state.phase.held) {
      const wp = pointer.insideBoard
        ? boardPointToWorld(layout, pointer.x, pointer.y)
        : boardPointToWorld(
            layout,
            layout.boardRect.x + (state.phase.held.col + 0.5) * layout.boardRect.cellSize,
            layout.boardRect.y + (state.phase.held.row + 0.5) * layout.boardRect.cellSize,
          );
      this.trailPoints.push({ x: wp.x, y: wp.y, life: 0.28 });
      if (this.trailPoints.length > 26) this.trailPoints.shift();
      const src = state.phase.isHovering
        ? (state.phase.hoverAnchor ?? state.phase.held)
        : state.phase.held;
      const orb = getOrbAt(state.board, src);
      const col = orb?.color === 'fire' ? 0xff4d4f : orb ? ORB_HEX[orb.color].light : 0xff4d4f;
      const mat = this.trailLine.material;
      if (mat instanceof THREE.LineBasicMaterial) mat.color.setHex(col);
    }

    const pos: number[] = [];
    for (const pt of this.trailPoints) pos.push(pt.x, pt.y, 120);
    this.trailLine.geometry.dispose();
    this.trailLine.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(pos, 3),
    );
    this.trailLine.visible = pos.length >= 6;
  }

  dispose(): void {
    this.reset();
    this.pools.dispose();
    disposeObjectTree(this.root);
  }
}
