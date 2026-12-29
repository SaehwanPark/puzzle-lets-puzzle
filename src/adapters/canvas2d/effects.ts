import { getOrbAt } from '../../domain/board';
import type {
  AttackOutcome,
  DomainEvent,
  GameState,
  GridCoord,
  OrbColor,
  ShapeTag,
} from '../../domain/types';
import type { BoardRect, PointerVisualState } from '../../ports/renderer';
import { ORB_PALETTES } from './drawOrbs';

const SHAPE_LABELS: Readonly<Record<ShapeTag, { readonly text: string; readonly color: string }>> =
  {
    two_way: { text: '2Way', color: '#fde047' },
    row: { text: '횡강', color: '#fb923c' },
    l_shape: { text: 'L 방어막', color: '#38bdf8' },
    cross: { text: '십자 ×2.5', color: '#c084fc' },
    square_3x3: { text: '3×3 관통', color: '#fbbf24' },
    vertical_heal: { text: '세로 추가타', color: '#f9a8d4' },
  };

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
  delay: number;
  progress: number;
  duration: number;
  color: string;
  outcome: AttackOutcome | 'combo';
  label: string;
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

export interface ShapeFlash {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
  life: number;
  maxLife: number;
  color: string;
  tag: ShapeTag;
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
  readonly leftWidth: number;
  readonly height: number;
}

const PARTICLE_POOL_SIZE = 200;
const PROJECTILE_POOL_SIZE = 32;
const FLOATING_TEXT_POOL_SIZE = 28;

export class EffectsManager {
  enemyHitFlash = 0;
  enemyShake = 0;
  enemyRecoil = 0;
  rotateAnimFlash = 0;
  wireZapFlash = 0;
  lastRotateAnchor: GridCoord | null = null;
  screenShake = 0;

  readonly highlights: CellHighlight[] = [];
  readonly shapeFlashes: ShapeFlash[] = [];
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
    delay: 0,
    progress: 0,
    duration: 0.34,
    color: '#facc15',
    outcome: 'combo',
    label: '',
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
    this.wireZapFlash = 0;
    this.lastRotateAnchor = null;
    this.screenShake = 0;
    this.highlights.length = 0;
    this.shapeFlashes.length = 0;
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

  private slotOriginX(layout: EffectLayout, slotIndex: number): number {
    const dockWidth = Math.min(480, layout.leftWidth - 48);
    const startX = (layout.leftWidth - dockWidth) / 2;
    const slotW = dockWidth / 4;
    return startX + (slotIndex + 0.5) * slotW;
  }

  handleEvents(events: readonly DomainEvent[], layout: EffectLayout): void {
    const { boardRect, enemyCenterX, enemyCenterY, height } = layout;

    for (const event of events) {
      switch (event.type) {
        case 'ORB_PAINTED': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          this.spawnBurst(cx, cy, ORB_PALETTES[event.color].light, 7);
          break;
        }
        case 'COMBO_RESOLVED': {
          const palette = ORB_PALETTES[event.cluster.color];
          let sumX = 0;
          let sumY = 0;
          let minRow = Infinity;
          let maxRow = -Infinity;
          let minCol = Infinity;
          let maxCol = -Infinity;

          for (const cell of event.cluster.cells) {
            minRow = Math.min(minRow, cell.row);
            maxRow = Math.max(maxRow, cell.row);
            minCol = Math.min(minCol, cell.col);
            maxCol = Math.max(maxCol, cell.col);
            this.highlights.push({
              row: cell.row,
              col: cell.col,
              life: 0.44,
              maxLife: 0.44,
              color: event.cluster.color,
            });
            const cx = this.cellCenterX(boardRect, cell.col);
            const cy = this.cellCenterY(boardRect, cell.row);
            sumX += cx;
            sumY += cy;
            this.spawnBurst(cx, cy, palette.base, 9);
          }

          const avgX = sumX / Math.max(1, event.cluster.cells.length);
          const avgY = sumY / Math.max(1, event.cluster.cells.length);
          this.spawnText(avgX, avgY - 12, `${event.comboIndex} 콤보!`, palette.light, 24);

          event.cluster.shapes.forEach((tag, idx) => {
            const meta = SHAPE_LABELS[tag];
            this.shapeFlashes.push({
              minRow,
              maxRow,
              minCol,
              maxCol,
              life: 0.52,
              maxLife: 0.52,
              color: meta.color,
              tag,
            });
            this.spawnText(avgX, avgY + 14 + idx * 18, meta.text, meta.color, 18);
          });
          break;
        }
        case 'ATTACK_PACKET_RESOLVED': {
          const { packet, packetIndex } = event;
          const startX = this.slotOriginX(layout, packet.slotIndex);
          const startY = height - 96;
          const palette = ORB_PALETTES[packet.attr];
          const color =
            packet.outcome === 'voided'
              ? '#94a3b8'
              : packet.outcome === 'absorbed'
                ? '#4ade80'
                : palette.base;
          const label =
            packet.outcome === 'voided'
              ? '무효 0'
              : packet.outcome === 'absorbed'
                ? `+${packet.finalDamage} 흡수`
                : packet.piercedVoid
                  ? `-${packet.finalDamage} 관통!`
                  : `-${packet.finalDamage}`;

          this.spawnProjectile({
            startX,
            startY,
            targetX: enemyCenterX + (packet.isSub ? 18 : -10),
            targetY: enemyCenterY + (packet.isSub ? 12 : -8),
            delay: packetIndex * 0.065,
            duration: 0.3,
            color,
            outcome: packet.outcome,
            label,
          });
          break;
        }
        case 'FOLLOW_UP_RESOLVED': {
          this.enemyHitFlash = 0.28;
          this.screenShake = Math.max(this.screenShake, 7);
          this.spawnBurst(enemyCenterX, enemyCenterY, '#f9a8d4', 20);
          this.spawnText(
            enemyCenterX,
            enemyCenterY - 108,
            `추가타 -${event.amount}!`,
            '#fbcfe8',
            26,
          );
          break;
        }
        case 'SHIELD_GAINED': {
          const pct = Math.round(event.reductionRate * 100);
          this.spawnText(enemyCenterX, height - 130, `방어막 -${pct}%`, '#7dd3fc', 19);
          break;
        }
        case 'ENEMY_DAMAGED': {
          this.enemyHitFlash = 0.24;
          this.enemyShake = 0.3;
          this.enemyRecoil = 1;
          this.screenShake = Math.min(9, 2 + event.totalCombos * 0.9);
          this.spawnBurst(enemyCenterX, enemyCenterY, '#fde047', 16);
          this.spawnText(enemyCenterX + 18, enemyCenterY - 76, `-${event.amount}`, '#fef08a', 32);
          break;
        }
        case 'PLAYER_HEALED': {
          this.spawnText(enemyCenterX - 30, height - 112, `+${event.amount} HP`, '#f9a8d4', 22);
          break;
        }
        case 'ENEMY_ATTACKED': {
          this.screenShake = 9;
          this.spawnBurst(enemyCenterX, enemyCenterY + 20, '#ef4444', 18);
          const text =
            event.shieldReductionRate > 0 ? `방어! -${event.damage}` : `적 공격! -${event.damage}`;
          this.spawnText(
            enemyCenterX,
            enemyCenterY - 30,
            text,
            event.shieldReductionRate > 0 ? '#7dd3fc' : '#fca5a5',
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
        case 'LOCK_CRACKED': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          this.spawnBurst(cx, cy, '#fbbf24', 8);
          this.spawnText(cx, cy - 16, '금 감!', '#fde68a', 14);
          break;
        }
        case 'LOCK_BROKEN': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          this.spawnBurst(cx, cy, '#7dd3fc', 14);
          this.spawnText(cx, cy - 20, '잠금 파쇄!', '#bae6fd', 17);
          break;
        }
        case 'LOCKS_CLEARED_BY_L': {
          this.spawnText(
            boardRect.x + boardRect.width / 2,
            boardRect.y + boardRect.height * 0.44,
            `L자 잠금 해제 (${event.count})`,
            '#7dd3fc',
            24,
          );
          break;
        }
        case 'DARK_CLEANSED_BY_CROSS': {
          this.spawnText(
            boardRect.x + boardRect.width / 2,
            boardRect.y + boardRect.height * 0.56,
            `십자 암흑 정화 (-${event.reducedTurns}T)`,
            '#ddd6fe',
            23,
          );
          break;
        }
        case 'POISON_STEPPED': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          this.screenShake = Math.max(this.screenShake, 4);
          this.spawnBurst(cx, cy, '#a3e635', 9);
          const label = event.damage > 0 ? `독 -${event.damage}` : '독! HP1';
          this.spawnText(cx, cy - 18, label, '#bef264', 18);
          break;
        }
        case 'HAZARD_CLEANSED': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          this.spawnBurst(cx, cy, '#67e8f9', 10);
          this.spawnText(cx, cy - 18, '독 정화!', '#a5f3fc', 16);
          break;
        }
        case 'ACTION_BLOCKED': {
          const cx = this.cellCenterX(boardRect, event.at.col);
          const cy = this.cellCenterY(boardRect, event.at.row);
          const label =
            event.reason === 'tape' ? '테이프!' : event.reason === 'wire' ? '전선!' : '잠금!';
          this.spawnText(cx, cy - 18, label, '#fca5a5', 16);
          break;
        }
        case 'WIRE_ZAPPED': {
          const mx =
            (this.cellCenterX(boardRect, event.from.col) +
              this.cellCenterX(boardRect, event.to.col)) /
            2;
          const my =
            (this.cellCenterY(boardRect, event.from.row) +
              this.cellCenterY(boardRect, event.to.row)) /
            2;
          this.wireZapFlash = 0.36;
          this.screenShake = Math.max(this.screenShake, 6);
          this.spawnBurst(mx, my, '#fde047', 12);
          this.spawnBurst(mx, my, '#ef4444', 6);
          this.spawnText(mx, my - 20, `-${(event.penaltyMs / 1000).toFixed(1)}s`, '#fef08a', 20);
          break;
        }
        case 'ENEMY_DELAYED': {
          this.spawnText(
            enemyCenterX,
            enemyCenterY - 88,
            `지연 +${event.addedTurns}T`,
            '#7dd3fc',
            22,
          );
          break;
        }
        case 'HAZARD_PAUSED': {
          this.spawnText(
            enemyCenterX,
            enemyCenterY - 114,
            `방해정지 ${event.durationTurns}T`,
            '#a5f3fc',
            20,
          );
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
            height - 150,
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

  private spawnProjectile(opts: Omit<Projectile, 'active' | 'progress'>): void {
    for (const proj of this.projectiles) {
      if (proj.active) continue;
      proj.active = true;
      proj.startX = opts.startX;
      proj.startY = opts.startY;
      proj.targetX = opts.targetX;
      proj.targetY = opts.targetY;
      proj.delay = opts.delay;
      proj.progress = 0;
      proj.duration = opts.duration;
      proj.color = opts.color;
      proj.outcome = opts.outcome;
      proj.label = opts.label;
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
      ft.life = 0.9;
      ft.maxLife = 0.9;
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
    this.wireZapFlash = Math.max(0, this.wireZapFlash - dtSec);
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
      if (proj.delay > 0) {
        proj.delay -= dtSec;
        continue;
      }
      proj.progress += dtSec / proj.duration;
      if (proj.progress >= 1) {
        proj.active = false;
        if (proj.label) {
          this.spawnText(
            proj.targetX + (Math.random() - 0.5) * 44,
            proj.targetY - 26 + (Math.random() - 0.5) * 20,
            proj.label,
            proj.color,
            proj.outcome === 'hit' ? 19 : 21,
          );
        }
        this.spawnBurst(proj.targetX, proj.targetY, proj.color, proj.outcome === 'voided' ? 4 : 8);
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

    for (let i = this.shapeFlashes.length - 1; i >= 0; i -= 1) {
      const sf = this.shapeFlashes[i];
      if (!sf) continue;
      sf.life -= dtSec;
      if (sf.life <= 0) this.shapeFlashes.splice(i, 1);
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
      if (!proj.active || proj.delay > 0) continue;
      const t = proj.progress;
      const ease = 1 - Math.pow(1 - t, 3);
      const x = proj.startX + (proj.targetX - proj.startX) * ease;
      const arc = Math.sin(t * Math.PI) * -56;
      const y = proj.startY + (proj.targetY - proj.startY) * ease + arc;

      ctx.save();
      ctx.fillStyle = proj.color;
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(x, y, proj.outcome === 'voided' ? 7 : 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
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
