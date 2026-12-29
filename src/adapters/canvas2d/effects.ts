import { getOrbAt } from '../../domain/board';
import type { DomainEvent, GameState, GridCoord, OrbColor } from '../../domain/types';
import type { BoardRect, PointerVisualState } from '../../ports/renderer';
import { ORB_PALETTES } from './drawOrbs';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Projectile {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  color: string;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
}

export interface CellHighlight {
  row: number;
  col: number;
  life: number;
  maxLife: number;
  color: OrbColor;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  color: string;
}

export interface EffectLayout {
  readonly boardRect: BoardRect;
  readonly enemyCenterX: number;
  readonly enemyCenterY: number;
  readonly height: number;
}

const PARTICLE_POOL_SIZE = 180;
const PROJECTILE_POOL_SIZE = 24;
const FLOATING_TEXT_POOL_SIZE = 20;

export class EffectsManager {
  enemyHitFlash = 0;
  enemyShake = 0;
  enemyRecoil = 0;
  rotateAnimFlash = 0;
  lastRotateAnchor: GridCoord | null = null;
  screenShake = 0;

  readonly highlights: CellHighlight[] = [];
  readonly trail: TrailPoint[] = [];

  private readonly particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 4,
    color: '#ffffff',
  }));
  private readonly projectiles: Projectile[] = Array.from({ length: PROJECTILE_POOL_SIZE }, () => ({
    active: false,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    progress: 0,
    duration: 0.4,
    color: '#facc15',
  }));
  private readonly floatingTexts: FloatingText[] = Array.from(
    { length: FLOATING_TEXT_POOL_SIZE },
    () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -60,
      life: 0,
      maxLife: 1,
      text: '',
      color: '#fff',
      size: 24,
    }),
  );

  reset(): void {
    this.enemyHitFlash = 0;
    this.enemyShake = 0;
    this.enemyRecoil = 0;
    this.rotateAnimFlash = 0;
    this.lastRotateAnchor = null;
    this.screenShake = 0;
    this.highlights.length = 0;
    this.trail.length = 0;

    for (const p of this.particles) p.active = false;
    for (const proj of this.projectiles) proj.active = false;
    for (const ft of this.floatingTexts) ft.active = false;
  }

  private cellCenterX(boardRect: BoardRect, col: number): number {
    return boardRect.x + (col + 0.5) * boardRect.cellSize;
  }

  private cellCenterY(boardRect: BoardRect, row: number): number {
    return boardRect.y + (row + 0.5) * boardRect.cellSize;
  }

  handleEvents(events: readonly DomainEvent[], layout: EffectLayout): void {
    const { boardRect, enemyCenterX, enemyCenterY, height } = layout;

    for (const event of events) {
      switch (event.type) {
        case 'COMBO_RESOLVED': {
          const palette = ORB_PALETTES[event.cluster.color];
          let sumX = 0;
          let sumY = 0;
          for (const cell of event.cluster.cells) {
            this.highlights.push({
              row: cell.row,
              col: cell.col,
              life: 0.42,
              maxLife: 0.42,
              color: event.cluster.color,
            });
            const cx = this.cellCenterX(boardRect, cell.col);
            const cy = this.cellCenterY(boardRect, cell.row);
            sumX += cx;
            sumY += cy;
            this.spawnBurst(cx, cy, palette.base, 10);
          }
          const avgX = sumX / Math.max(1, event.cluster.cells.length);
          const avgY = sumY / Math.max(1, event.cluster.cells.length);
          this.spawnText(avgX, avgY - 12, `${event.comboIndex} 콤보!`, palette.light, 26);
          if (event.cluster.color !== 'heal') {
            this.spawnProjectile(avgX, avgY, enemyCenterX, enemyCenterY, palette.base);
          }
          break;
        }
        case 'ENEMY_DAMAGED': {
          this.enemyHitFlash = 0.24;
          this.enemyShake = 0.3;
          this.enemyRecoil = 1;
          this.screenShake = Math.min(8, 2 + event.totalCombos * 0.9);
          this.spawnBurst(enemyCenterX, enemyCenterY, '#fde047', 18);
          this.spawnText(enemyCenterX + 18, enemyCenterY - 82, `-${event.amount}`, '#fef08a', 32);
          break;
        }
        case 'PLAYER_HEALED': {
          this.spawnText(enemyCenterX - 30, height - 96, `+${event.amount} HP`, '#f9a8d4', 22);
          break;
        }
        case 'ENEMY_ATTACKED': {
          this.screenShake = 9;
          this.spawnBurst(enemyCenterX, enemyCenterY + 20, '#ef4444', 18);
          this.spawnText(
            enemyCenterX,
            enemyCenterY - 30,
            `적 공격! -${event.damage}`,
            '#fca5a5',
            24,
          );
          break;
        }
        case 'ORB_ROTATED_2X2': {
          this.lastRotateAnchor = event.anchor;
          this.rotateAnimFlash = 0.28;
          const cx = boardRect.x + (event.anchor.col + 1) * boardRect.cellSize;
          const cy = boardRect.y + (event.anchor.row + 1) * boardRect.cellSize;
          this.spawnBurst(cx, cy, '#38bdf8', 10);
          break;
        }
        case 'PHASE_LANDED': {
          const cx = this.cellCenterX(boardRect, event.to.col);
          const cy = this.cellCenterY(boardRect, event.to.row);
          this.spawnBurst(cx, cy, '#a5f3fc', 12);
          break;
        }
        case 'TURN_ENDED': {
          if (event.cleanFinish && event.bonusRatio > 0) {
            const pct = Math.round(event.bonusRatio * 100);
            this.spawnText(
              boardRect.x + boardRect.width / 2,
              boardRect.y - 22,
              `클린 피니시 +${pct}%`,
              '#67e8f9',
              22,
            );
          }
          break;
        }
        case 'SKILL_ACTIVATED': {
          this.spawnText(
            enemyCenterX,
            height - 110,
            `[${event.keyLabel}] ${event.skillName}`,
            '#bae6fd',
            18,
          );
          break;
        }
        default:
          break;
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      const angle = (Math.PI * 2 * spawned) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 140;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 20;
      p.life = 0.35 + Math.random() * 0.28;
      p.maxLife = p.life;
      p.size = 3 + Math.random() * 4;
      p.color = color;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private spawnProjectile(
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    color: string,
  ): void {
    for (const proj of this.projectiles) {
      if (proj.active) continue;
      proj.active = true;
      proj.startX = startX;
      proj.startY = startY;
      proj.targetX = targetX;
      proj.targetY = targetY;
      proj.progress = 0;
      proj.duration = 0.36;
      proj.color = color;
      break;
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, size: number): void {
    for (const ft of this.floatingTexts) {
      if (ft.active) continue;
      ft.active = true;
      ft.x = x;
      ft.y = y;
      ft.vy = -52;
      ft.life = 0.85;
      ft.maxLife = 0.85;
      ft.text = text;
      ft.color = color;
      ft.size = size;
      break;
    }
  }

  step(dtSec: number, state: GameState, pointer: PointerVisualState): void {
    this.enemyHitFlash = Math.max(0, this.enemyHitFlash - dtSec);
    this.enemyShake = Math.max(0, this.enemyShake - dtSec);
    this.enemyRecoil = Math.max(0, this.enemyRecoil - dtSec * 4.5);
    this.rotateAnimFlash = Math.max(0, this.rotateAnimFlash - dtSec);
    this.screenShake = Math.max(0, this.screenShake - dtSec * 28);

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dtSec;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 260 * dtSec;
    }

    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.progress += dtSec / proj.duration;
      if (proj.progress >= 1) {
        proj.active = false;
      }
    }

    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dtSec;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dtSec;
    }

    for (let i = this.highlights.length - 1; i >= 0; i -= 1) {
      const h = this.highlights[i];
      if (!h) continue;
      h.life -= dtSec;
      if (h.life <= 0) this.highlights.splice(i, 1);
    }

    for (let i = this.trail.length - 1; i >= 0; i -= 1) {
      const t = this.trail[i];
      if (!t) continue;
      t.life -= dtSec;
      if (t.life <= 0) this.trail.splice(i, 1);
    }

    if (state.phase.kind === 'MOVING' && state.phase.held) {
      const orbCoord = state.phase.isHovering
        ? (state.phase.hoverAnchor ?? state.phase.held)
        : state.phase.held;
      const orb = getOrbAt(state.board, orbCoord);
      if (orb) {
        this.trail.push({
          x: pointer.x,
          y: pointer.y,
          life: 0.22,
          color: ORB_PALETTES[orb.color].light,
        });
        if (this.trail.length > 28) this.trail.shift();
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      const t = proj.progress;
      const ease = 1 - Math.pow(1 - t, 3);
      const x = proj.startX + (proj.targetX - proj.startX) * ease;
      const arc = Math.sin(t * Math.PI) * -75;
      const y = proj.startY + (proj.targetY - proj.startY) * ease + arc;

      ctx.save();
      ctx.fillStyle = proj.color;
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * ratio, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      const ratio = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, ratio * 1.4);
      ctx.font = `800 ${ft.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
