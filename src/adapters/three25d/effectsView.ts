import * as THREE from 'three';
import { getOrbAt } from '../../domain/board';
import type { DomainEvent, GameState } from '../../domain/types';
import type { PointerVisualState } from '../../ports/renderer';
import { ORB_HEX, SHAPE_LABELS } from './constants';
import { EffectPools3D } from './effectPools';
import { type StageLayout, boardPointToWorld } from './layout';
import { disposeObjectTree } from './materials';

export class EffectsView3D {
  readonly root = new THREE.Group();
  enemyHitFlash = 0;
  enemyShake = 0;
  enemyRecoil = 0;
  wireZapFlash = 0;
  screenShake = 0;

  private readonly pools: EffectPools3D;
  private readonly trailPoints: { x: number; y: number; life: number }[] = [];
  private readonly trailLine: THREE.Line;
  private readonly highlightGroup = new THREE.Group();
  private readonly highlights: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];

  constructor() {
    this.root.add(this.highlightGroup);
    this.pools = new EffectPools3D(this.root);

    // Bold glowing drag trail line matching the moodboard red path ribbon.
    this.trailLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xff4d4f, transparent: true, opacity: 0.92 }),
    );
    this.trailLine.renderOrder = 15;
    this.root.add(this.trailLine);
  }

  reset(): void {
    this.enemyHitFlash = 0;
    this.enemyShake = 0;
    this.enemyRecoil = 0;
    this.wireZapFlash = 0;
    this.screenShake = 0;
    this.trailPoints.length = 0;
    this.pools.reset();
    for (const h of this.highlights) {
      h.mesh.removeFromParent();
      h.mesh.geometry.dispose();
      const mat = h.mesh.material;
      if (mat instanceof THREE.Material) mat.dispose();
    }
    this.highlights.length = 0;
  }

  private cellWorld(layout: StageLayout, row: number, col: number): { x: number; y: number } {
    const px = layout.boardRect.x + (col + 0.5) * layout.boardRect.cellSize;
    const py = layout.boardRect.y + (row + 0.5) * layout.boardRect.cellSize;
    return boardPointToWorld(layout, px, py);
  }

  handleEvents(events: readonly DomainEvent[], layout: StageLayout): void {
    const enemyW = boardPointToWorld(layout, layout.enemyCenterX, layout.enemyCenterY);
    for (const ev of events) {
      switch (ev.type) {
        case 'COMBO_RESOLVED': {
          const pal = ORB_HEX[ev.cluster.color];
          let sx = 0;
          let sy = 0;
          for (const cell of ev.cluster.cells) {
            const w = this.cellWorld(layout, cell.row, cell.col);
            sx += w.x;
            sy += w.y;
            this.pools.spawnBurst(w.x, w.y, 40, pal.base, 5);
            const hl = new THREE.Mesh(
              new THREE.PlaneGeometry(
                layout.boardRect.cellSize * 0.92,
                layout.boardRect.cellSize * 0.92,
              ),
              new THREE.MeshBasicMaterial({ color: pal.light, transparent: true, opacity: 0.55 }),
            );
            hl.position.set(w.x, w.y, 20);
            this.highlightGroup.add(hl);
            this.highlights.push({ mesh: hl, life: 0.42, maxLife: 0.42 });
          }
          const n = Math.max(1, ev.cluster.cells.length);
          this.pools.spawnText(sx / n, sy / n + 14, `${ev.comboIndex} 콤보!`, pal.lightCss, 28);
          ev.cluster.shapes.forEach((tag, idx) => {
            const meta = SHAPE_LABELS[tag];
            this.pools.spawnText(sx / n, sy / n - 18 - idx * 22, meta.text, meta.color, 22);
          });
          break;
        }
        case 'ATTACK_PACKET_RESOLVED': {
          const { packet, packetIndex } = ev;
          const dockW = Math.min(480, layout.leftWidth - 48);
          const startPx = (layout.leftWidth - dockW) / 2 + (packet.slotIndex + 0.5) * (dockW / 4);
          const startW = boardPointToWorld(layout, startPx, layout.height - 96);
          const pal = ORB_HEX[packet.attr];
          const pr = this.pools.projectiles.find((p) => !p.active);
          if (!pr) break;
          pr.active = true;
          pr.mesh.visible = false;
          pr.startX = startW.x;
          pr.startY = startW.y;
          pr.targetX = enemyW.x + (packet.isSub ? 16 : -10);
          pr.targetY = enemyW.y + (packet.isSub ? 8 : -6);
          pr.delay = packetIndex * 0.06;
          pr.progress = 0;
          pr.duration = 0.28;
          pr.outcome = packet.outcome;
          pr.colorCss =
            packet.outcome === 'voided'
              ? '#94a3b8'
              : packet.outcome === 'absorbed'
                ? '#4ade80'
                : pal.css;
          pr.label =
            packet.outcome === 'voided'
              ? '무효 0'
              : packet.outcome === 'absorbed'
                ? `+${packet.finalDamage} 흡수`
                : `-${packet.finalDamage}`;
          const mat = pr.mesh.material;
          if (mat instanceof THREE.MeshBasicMaterial) mat.color.set(pr.colorCss);
          break;
        }
        case 'ENEMY_DAMAGED':
          this.enemyHitFlash = 0.24;
          this.enemyShake = 0.3;
          this.enemyRecoil = 1;
          this.screenShake = Math.min(9, 2 + ev.totalCombos * 0.9);
          this.pools.spawnBurst(enemyW.x, enemyW.y, 120, 0xfde047, 12);
          this.pools.spawnText(enemyW.x + 12, enemyW.y + 72, `-${ev.amount}`, '#fef08a', 34);
          break;
        case 'WIRE_ZAPPED': {
          const wa = this.cellWorld(layout, ev.from.row, ev.from.col);
          const wb = this.cellWorld(layout, ev.to.row, ev.to.col);
          this.wireZapFlash = 0.36;
          this.screenShake = Math.max(this.screenShake, 6);
          this.pools.spawnBurst((wa.x + wb.x) * 0.5, (wa.y + wb.y) * 0.5, 60, 0xfef08a, 10);
          this.pools.spawnText(
            (wa.x + wb.x) * 0.5,
            (wa.y + wb.y) * 0.5 + 18,
            `-${(ev.penaltyMs / 1000).toFixed(1)}s`,
            '#fef08a',
            24,
          );
          break;
        }
        case 'ORB_ROTATED_2X2': {
          const w = this.cellWorld(layout, ev.anchor.row + 0.5, ev.anchor.col + 0.5);
          this.pools.spawnBurst(w.x, w.y, 50, 0x38bdf8, 8);
          break;
        }
        case 'LOCK_BROKEN':
        case 'LOCK_CRACKED': {
          const w = this.cellWorld(layout, ev.at.row, ev.at.col);
          this.pools.spawnBurst(w.x, w.y, 55, ev.type === 'LOCK_BROKEN' ? 0x7dd3fc : 0xfbbf24, 9);
          this.pools.spawnText(
            w.x,
            w.y + 16,
            ev.type === 'LOCK_BROKEN' ? '잠금 파쇄!' : '금 감!',
            '#fde68a',
            20,
          );
          break;
        }
        case 'POISON_STEPPED': {
          const w = this.cellWorld(layout, ev.at.row, ev.at.col);
          this.pools.spawnBurst(w.x, w.y, 45, 0xa3e635, 8);
          this.pools.spawnText(
            w.x,
            w.y + 16,
            ev.damage > 0 ? `독 -${ev.damage}` : '독! HP1',
            '#bef264',
            20,
          );
          break;
        }
        case 'ENEMY_ATTACKED':
          this.screenShake = 9;
          this.pools.spawnBurst(enemyW.x, enemyW.y, 110, 0xef4444, 14);
          this.pools.spawnText(enemyW.x, enemyW.y + 24, `적 공격! -${ev.damage}`, '#fca5a5', 26);
          break;
        case 'TURN_ENDED':
          if (ev.cleanFinish && ev.bonusRatio > 0) {
            const topW = boardPointToWorld(
              layout,
              layout.boardRect.x + layout.boardRect.width / 2,
              layout.boardRect.y - 10,
            );
            this.pools.spawnText(
              topW.x,
              topW.y,
              `클린 피니시 +${Math.round(ev.bonusRatio * 100)}%`,
              '#67e8f9',
              26,
            );
          }
          break;
        default:
          break;
      }
    }
  }

  step(dtSec: number, state: GameState, pointer: PointerVisualState, layout: StageLayout): void {
    this.enemyHitFlash = Math.max(0, this.enemyHitFlash - dtSec);
    this.enemyShake = Math.max(0, this.enemyShake - dtSec);
    this.enemyRecoil = Math.max(0, this.enemyRecoil - dtSec * 4.5);
    this.wireZapFlash = Math.max(0, this.wireZapFlash - dtSec);
    this.screenShake = Math.max(0, this.screenShake - dtSec * 28);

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

    for (const pr of this.pools.projectiles) {
      if (!pr.active) continue;
      if (pr.delay > 0) {
        pr.delay -= dtSec;
        continue;
      }
      pr.mesh.visible = true;
      pr.progress += dtSec / pr.duration;
      const t = Math.min(1, pr.progress);
      const ease = 1 - Math.pow(1 - t, 3);
      pr.mesh.position.set(
        pr.startX + (pr.targetX - pr.startX) * ease,
        pr.startY + (pr.targetY - pr.startY) * ease + Math.sin(t * Math.PI) * 58,
        210,
      );
      if (pr.progress >= 1) {
        pr.active = false;
        pr.mesh.visible = false;
        this.pools.spawnBurst(
          pr.targetX,
          pr.targetY,
          130,
          new THREE.Color(pr.colorCss).getHex(),
          6,
        );
        this.pools.spawnText(pr.targetX, pr.targetY + 26, pr.label, pr.colorCss, 22);
      }
    }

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
    for (const pt of this.trailPoints) {
      pos.push(pt.x, pt.y, 120);
    }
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
