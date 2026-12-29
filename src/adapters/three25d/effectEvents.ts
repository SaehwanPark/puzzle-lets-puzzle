import * as THREE from 'three';
import type { DomainEvent } from '../../domain/types';
import { BOARD_PALETTE, ORB_HEX, SHAPE_LABELS } from './constants';
import type { EffectPools3D } from './effectPools';
import { type StageLayout, boardPointToWorld } from './layout';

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
  const enemyW = boardPointToWorld(layout, layout.enemyCenterX, layout.enemyCenterY);
  for (const ev of events) {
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
        pools.spawnText(sx / n, sy / n + 14, `${ev.comboIndex} 콤보!`, pal.lightCss, 28);
        ev.cluster.shapes.forEach((tag, idx) => {
          const meta = SHAPE_LABELS[tag];
          pools.spawnText(sx / n, sy / n - 18 - idx * 22, meta.text, meta.color, 22);
        });
        break;
      }
      case 'ATTACK_PACKET_RESOLVED': {
        const { packet, packetIndex } = ev;
        const dockW = Math.min(480, layout.leftWidth - 48);
        const startPx = (layout.leftWidth - dockW) / 2 + (packet.slotIndex + 0.5) * (dockW / 4);
        const startW = boardPointToWorld(layout, startPx, layout.height - 96);
        const pal = ORB_HEX[packet.attr];
        const pr = pools.projectiles.find((p) => !p.active);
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
        impulses.enemyHitFlash = 0.24;
        impulses.enemyShake = 0.3;
        impulses.enemyRecoil = 1;
        impulses.screenShake = Math.min(9, 2 + ev.totalCombos * 0.9);
        pools.spawnBurst(enemyW.x, enemyW.y, 120, 0xfde047, 12);
        pools.spawnText(enemyW.x + 12, enemyW.y + 72, `-${ev.amount}`, '#fef08a', 34);
        break;
      case 'WIRE_ZAPPED': {
        const wa = cellWorld(layout, ev.from.row, ev.from.col);
        const wb = cellWorld(layout, ev.to.row, ev.to.col);
        impulses.wireZapFlash = 0.36;
        impulses.screenShake = Math.max(impulses.screenShake, 6);
        pools.spawnBurst((wa.x + wb.x) * 0.5, (wa.y + wb.y) * 0.5, 60, 0xfef08a, 10);
        pools.spawnText(
          (wa.x + wb.x) * 0.5,
          (wa.y + wb.y) * 0.5 + 18,
          `-${(ev.penaltyMs / 1000).toFixed(1)}s`,
          '#fef08a',
          24,
        );
        break;
      }
      case 'ORB_ROTATED_2X2': {
        const w = cellWorld(layout, ev.anchor.row + 0.5, ev.anchor.col + 0.5);
        pools.spawnBurst(w.x, w.y, 50, BOARD_PALETTE.cyanGlow, 8);
        break;
      }
      case 'LOCK_BROKEN':
      case 'LOCK_CRACKED': {
        const w = cellWorld(layout, ev.at.row, ev.at.col);
        pools.spawnBurst(w.x, w.y, 55, ev.type === 'LOCK_BROKEN' ? 0x7dd3fc : 0xfbbf24, 9);
        pools.spawnText(
          w.x,
          w.y + 16,
          ev.type === 'LOCK_BROKEN' ? '잠금 파쇄!' : '금 감!',
          '#fde68a',
          20,
        );
        break;
      }
      case 'POISON_STEPPED': {
        const w = cellWorld(layout, ev.at.row, ev.at.col);
        pools.spawnBurst(w.x, w.y, 45, 0xa3e635, 8);
        pools.spawnText(
          w.x,
          w.y + 16,
          ev.damage > 0 ? `독 -${ev.damage}` : '독! HP1',
          '#bef264',
          20,
        );
        break;
      }
      case 'ENEMY_ATTACKED':
        impulses.screenShake = 9;
        pools.spawnBurst(enemyW.x, enemyW.y, 110, 0xef4444, 14);
        pools.spawnText(enemyW.x, enemyW.y + 24, `적 공격! -${ev.damage}`, '#fca5a5', 26);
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
