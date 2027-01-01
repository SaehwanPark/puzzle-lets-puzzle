import * as THREE from 'three';
import type { DomainEvent } from '../../domain/types';
import { launchDelay, PROJECTILE_SECONDS } from '../strike-timing';
import { BOARD_PALETTE, ORB_HEX, SHAPE_LABELS } from './constants';
import type { EffectPools3D } from './effectPools';
import { type StageLayout, boardPointToWorld, enemyWorld } from './layout';

export interface EffectImpulseState {
  enemyHitFlash: number;
  enemyShake: number;
  enemyRecoil: number;
  wireZapFlash: number;
  screenShake: number;
}

export interface CellHighlight {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

function cellWorld(layout: StageLayout, row: number, col: number): { x: number; y: number } {
  const px = layout.boardRect.x + (col + 0.5) * layout.boardRect.cellSize;
  const py = layout.boardRect.y + (row + 0.5) * layout.boardRect.cellSize;
  return boardPointToWorld(layout, px, py);
}

export function applyEffectEvents(
  events: readonly DomainEvent[],
  layout: StageLayout,
  pools: EffectPools3D,
  highlightGroup: THREE.Group,
  highlights: CellHighlight[],
  impulses: EffectImpulseState,
): void {
  for (const ev of events) {
    const target =
      ev.type === 'ATTACK_PACKET_RESOLVED'
        ? ev.packet.targetId
        : 'enemyId' in ev
          ? ev.enemyId
          : undefined;
    const enemyW = enemyWorld(layout, target);
    switch (ev.type) {
      case 'COMBO_RESOLVED': {
        const pal = ORB_HEX[ev.cluster.color];
        let sx = 0;
        let sy = 0;
        for (const cell of ev.cluster.cells) {
          const w = cellWorld(layout, cell.row, cell.col);
          sx += w.x;
          sy += w.y;
          pools.spawnBurst(w.x, w.y, 40, pal.base, 5);
          const hl = new THREE.Mesh(
            new THREE.PlaneGeometry(
              layout.boardRect.cellSize * 0.92,
              layout.boardRect.cellSize * 0.92,
            ),
            new THREE.MeshBasicMaterial({ color: pal.light, transparent: true, opacity: 0.55 }),
          );
          hl.position.set(w.x, w.y, 20);
          highlightGroup.add(hl);
          highlights.push({ mesh: hl, life: 0.42, maxLife: 0.42 });
        }
        const n = Math.max(1, ev.cluster.cells.length);
        const cx = sx / n;
        const cy = sy / n;
        pools.spawnShockwave(cx, cy, 45, pal.light, Math.min(4.6, 2.2 + ev.comboIndex * 0.35));
        pools.spawnText(cx, cy + 14, `${ev.comboIndex} COMBO`, pal.lightCss, 28);
        ev.cluster.shapes.forEach((tag, idx) => {
          const meta = SHAPE_LABELS[tag];
          pools.spawnText(cx, cy - 18 - idx * 22, meta.text, meta.color, 22);
        });
        break;
      }
      case 'ATTACK_PACKET_RESOLVED': {
        const { packet } = ev;
        const { attackIndex } = packet;
        const dockW = Math.min(480, layout.leftWidth - 48);
        const startPx = (layout.leftWidth - dockW) / 2 + (packet.slotIndex + 0.5) * (dockW / 4);
        const startW = boardPointToWorld(layout, startPx, layout.height - 96);
        const pal = ORB_HEX[packet.attr];
        const pr = pools.projectiles.find((p) => !p.active);
        if (!pr) break;
        const sideArc = packet.slotIndex < 2 ? -68 - attackIndex * 12 : 68 + attackIndex * 12;
        pr.active = true;
        pr.group.visible = false;
        pr.startX = startW.x;
        pr.startY = startW.y;
        pr.targetX = enemyW.x + (packet.isSub ? 18 : -10);
        pr.targetY = enemyW.y + (packet.isSub ? 10 : -4);
        pr.ctrlX = (pr.startX + pr.targetX) * 0.5 + sideArc;
        pr.ctrlY = Math.max(pr.startY, pr.targetY) + 92 + (attackIndex % 3) * 20;
        pr.delay = launchDelay(attackIndex);
        pr.progress = 0;
        pr.duration = PROJECTILE_SECONDS;
        pr.trailTimer = 0;
        pr.outcome = packet.outcome;
        pr.colorCss =
          packet.outcome === 'voided'
            ? '#94a3b8'
            : packet.outcome === 'absorbed'
              ? '#4ade80'
              : pal.css;
        // In formations the per-enemy net total is readable even with 24 simultaneous trails.
        pr.label =
          layout.enemyIds.length > 1
            ? ''
            : packet.outcome === 'voided'
              ? '무효 0'
              : packet.outcome === 'absorbed'
                ? `+${packet.finalDamage} 흡수`
                : `-${packet.finalDamage.toLocaleString('en-US')}`;
        const coreMat = pr.core.material;
        const haloMat = pr.halo.material;
        if (coreMat instanceof THREE.MeshBasicMaterial) {
          coreMat.color.set(packet.outcome === 'voided' ? '#cbd5e1' : '#ffffff');
        }
        if (haloMat instanceof THREE.MeshBasicMaterial) {
          haloMat.color.set(pr.colorCss);
        }
        break;
      }
      case 'ENEMY_DAMAGED':
        impulses.enemyHitFlash = 0.24;
        impulses.enemyShake = 0.32;
        impulses.enemyRecoil = 1;
        impulses.screenShake = Math.min(10, 2 + ev.totalCombos * 0.9);
        pools.spawnShockwave(enemyW.x, enemyW.y, 130, 0xfde047, 5.2);
        pools.spawnBurst(enemyW.x, enemyW.y, 120, 0xfde047, 14);
        pools.spawnText(
          enemyW.x,
          enemyW.y + 72,
          `-${ev.amount.toLocaleString('en-US')}`,
          '#fef08a',
          layout.enemyIds.length === 3 ? 28 : 34,
        );
        break;
      case 'WIRE_ZAPPED': {
        const wa = cellWorld(layout, ev.from.row, ev.from.col);
        const wb = cellWorld(layout, ev.to.row, ev.to.col);
        const mx = (wa.x + wb.x) * 0.5;
        const my = (wa.y + wb.y) * 0.5;
        impulses.wireZapFlash = 0.42;
        impulses.screenShake = Math.max(impulses.screenShake, 6.5);
        pools.spawnShockwave(mx, my, 68, 0xfef08a, 3.6);
        pools.spawnBurst(mx, my, 65, 0xfef08a, 12);
        pools.spawnText(mx, my + 18, `-${(ev.penaltyMs / 1000).toFixed(1)}s`, '#fef08a', 24);
        break;
      }
      case 'ORB_ROTATED_2X2': {
        const w = cellWorld(layout, ev.anchor.row + 0.5, ev.anchor.col + 0.5);
        pools.spawnShockwave(w.x, w.y, 50, BOARD_PALETTE.cyanGlow, 2.8);
        pools.spawnBurst(w.x, w.y, 50, BOARD_PALETTE.cyanGlow, 8);
        break;
      }
      case 'LOCK_BROKEN':
      case 'LOCK_CRACKED': {
        const w = cellWorld(layout, ev.at.row, ev.at.col);
        const isBreak = ev.type === 'LOCK_BROKEN';
        pools.spawnShards(w.x, w.y, 62, isBreak ? 0x93c5fd : 0xfbbf24, isBreak ? 10 : 6);
        if (isBreak) pools.spawnShockwave(w.x, w.y, 58, 0x7dd3fc, 3.2);
        pools.spawnText(w.x, w.y + 16, isBreak ? '잠금 해제' : '균열', '#fde68a', 20);
        break;
      }
      case 'POISON_STEPPED': {
        const w = cellWorld(layout, ev.at.row, ev.at.col);
        pools.spawnBurst(w.x, w.y, 45, 0xa3e635, 8);
        pools.spawnText(
          w.x,
          w.y + 16,
          ev.damage > 0 ? `독 -${ev.damage}` : '독 · HP 1',
          '#bef264',
          20,
        );
        break;
      }
      case 'ENEMY_ATTACKED':
        impulses.screenShake = 9;
        pools.spawnShockwave(enemyW.x, enemyW.y, 115, 0xef4444, 5.4);
        pools.spawnBurst(enemyW.x, enemyW.y, 110, 0xef4444, 14);
        pools.spawnText(enemyW.x, enemyW.y + 24, `피격 -${ev.damage}`, '#fca5a5', 26);
        break;
      case 'BATTLE_WON':
        pools.spawnShockwave(enemyW.x, enemyW.y, 140, 0x52e5f5, 6.2);
        pools.spawnShards(enemyW.x, enemyW.y, 130, 0xfde047, 14);
        break;
      case 'TURN_ENDED':
        if (ev.cleanFinish && ev.bonusRatio > 0) {
          const topW = boardPointToWorld(
            layout,
            layout.boardRect.x + layout.boardRect.width / 2,
            layout.boardRect.y - 10,
          );
          pools.spawnText(
            topW.x,
            topW.y,
            `클린 피니시 +${Math.round(ev.bonusRatio * 100)}%`,
            BOARD_PALETTE.cyanGlowCss,
            26,
          );
        }
        break;
      default:
        break;
    }
  }
}
