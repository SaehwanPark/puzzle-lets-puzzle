import { clamp2x2Anchor, getOrbAt } from '../../domain/board';
import type {
  BoardDimensions,
  DomainEvent,
  GameState,
  GridCoord,
  OrbColor,
} from '../../domain/types';
import type { BoardRect, PointerVisualState, StageRendererPort } from '../../ports/renderer';
import { ORB_PALETTES, drawOrb } from './drawOrbs';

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

interface CellHighlight {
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

const PARTICLE_POOL_SIZE = 180;
const PROJECTILE_POOL_SIZE = 24;
const FLOATING_TEXT_POOL_SIZE = 20;

export class Canvas2DRenderer implements StageRendererPort {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsedSec = 0;

  private enemyHitFlash = 0;
  private enemyShake = 0;
  private enemyRecoil = 0;
  private rotateAnimFlash = 0;
  private lastRotateAnchor: GridCoord | null = null;
  private screenShake = 0;
  private enemyCenterX = 280;
  private enemyCenterY = 360;

  private boardRect: BoardRect = { x: 600, y: 120, width: 540, height: 450, cellSize: 90 };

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
  private readonly highlights: CellHighlight[] = [];
  private readonly trail: TrailPoint[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context could not be initialized.');
    }
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const cssWidth = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const cssHeight = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = cssWidth;
    this.height = cssHeight;

    this.canvas.width = Math.floor(cssWidth * this.dpr);
    this.canvas.height = Math.floor(cssHeight * this.dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    this.computeLayout({ rows: 5, cols: 6 });
  }

  private computeLayout(dims: BoardDimensions): void {
    // User decision: enemy on the LEFT (~44%), puzzle board on the RIGHT (~56%).
    const leftWidth = this.width * 0.44;
    const rightWidth = this.width - leftWidth;

    const padX = Math.max(24, rightWidth * 0.08);
    const padY = Math.max(24, this.height * 0.12);
    const availW = Math.max(200, rightWidth - padX * 2);
    const availH = Math.max(200, this.height - padY * 2);

    const cellSize = Math.floor(Math.min(availW / dims.cols, availH / dims.rows));
    const boardW = cellSize * dims.cols;
    const boardH = cellSize * dims.rows;

    this.boardRect = {
      x: Math.floor(leftWidth + (rightWidth - boardW) / 2),
      y: Math.floor((this.height - boardH) / 2) - 4,
      width: boardW,
      height: boardH,
      cellSize,
    };

    this.enemyCenterX = Math.floor(leftWidth * 0.5);
    this.enemyCenterY = Math.floor(this.height * 0.52);
  }

  getBoardRect(): BoardRect {
    return this.boardRect;
  }

  clientToBoardPoint(clientX: number, clientY: number): { readonly x: number; readonly y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  clientToCell(clientX: number, clientY: number, dims: BoardDimensions): GridCoord | null {
    const pt = this.clientToBoardPoint(clientX, clientY);
    const { x, y, width, height, cellSize } = this.boardRect;
    if (pt.x < x || pt.x >= x + width || pt.y < y || pt.y >= y + height) {
      return null;
    }
    const col = Math.floor((pt.x - x) / cellSize);
    const row = Math.floor((pt.y - y) / cellSize);
    if (row < 0 || row >= dims.rows || col < 0 || col >= dims.cols) return null;
    return { row, col };
  }

  onEvents(events: readonly DomainEvent[]): void {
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
            const cx = this.cellCenterX(cell.col);
            const cy = this.cellCenterY(cell.row);
            sumX += cx;
            sumY += cy;
            this.spawnBurst(cx, cy, palette.base, 10);
          }
          const avgX = sumX / Math.max(1, event.cluster.cells.length);
          const avgY = sumY / Math.max(1, event.cluster.cells.length);
          this.spawnText(avgX, avgY - 12, `${event.comboIndex} 콤보!`, palette.light, 26);
          if (event.cluster.color !== 'heal') {
            this.spawnProjectile(avgX, avgY, this.enemyCenterX, this.enemyCenterY, palette.base);
          }
          break;
        }
        case 'ENEMY_DAMAGED': {
          this.enemyHitFlash = 0.24;
          this.enemyShake = 0.3;
          this.enemyRecoil = 1;
          this.screenShake = Math.min(8, 2 + event.totalCombos * 0.9);
          this.spawnBurst(this.enemyCenterX, this.enemyCenterY, '#fde047', 18);
          this.spawnText(
            this.enemyCenterX + 18,
            this.enemyCenterY - 82,
            `-${event.amount}`,
            '#fef08a',
            32,
          );
          break;
        }
        case 'PLAYER_HEALED': {
          this.spawnText(
            this.enemyCenterX - 30,
            this.height - 96,
            `+${event.amount} HP`,
            '#f9a8d4',
            22,
          );
          break;
        }
        case 'ENEMY_ATTACKED': {
          this.screenShake = 9;
          this.spawnBurst(this.enemyCenterX, this.enemyCenterY + 20, '#ef4444', 18);
          this.spawnText(
            this.enemyCenterX,
            this.enemyCenterY - 30,
            `적 공격! -${event.damage}`,
            '#fca5a5',
            24,
          );
          break;
        }
        case 'ORB_ROTATED_2X2': {
          this.lastRotateAnchor = event.anchor;
          this.rotateAnimFlash = 0.28;
          const cx = this.boardRect.x + (event.anchor.col + 1) * this.boardRect.cellSize;
          const cy = this.boardRect.y + (event.anchor.row + 1) * this.boardRect.cellSize;
          this.spawnBurst(cx, cy, '#38bdf8', 10);
          break;
        }
        case 'PHASE_LANDED': {
          const cx = this.cellCenterX(event.to.col);
          const cy = this.cellCenterY(event.to.row);
          this.spawnBurst(cx, cy, '#a5f3fc', 12);
          break;
        }
        case 'TURN_ENDED': {
          if (event.cleanFinish && event.bonusRatio > 0) {
            const pct = Math.round(event.bonusRatio * 100);
            this.spawnText(
              this.boardRect.x + this.boardRect.width / 2,
              this.boardRect.y - 22,
              `클린 피니시 +${pct}%`,
              '#67e8f9',
              22,
            );
          }
          break;
        }
        case 'SKILL_ACTIVATED': {
          this.spawnText(
            this.enemyCenterX,
            this.height - 110,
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

  private cellCenterX(col: number): number {
    return this.boardRect.x + (col + 0.5) * this.boardRect.cellSize;
  }

  private cellCenterY(row: number): number {
    return this.boardRect.y + (row + 0.5) * this.boardRect.cellSize;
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

  private stepEffects(dtSec: number, state: GameState, pointer: PointerVisualState): void {
    this.elapsedSec += dtSec;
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

    if (state.phase.kind === 'MOVING') {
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

  render(state: GameState, pointer: PointerVisualState, dtMs: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    this.computeLayout(state.board.dims);
    this.stepEffects(dtSec, state, pointer);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(sx, sy);
    }

    this.drawBackground(ctx);
    this.drawLeftBattlefield(ctx, state);
    this.drawBoard(ctx, state, pointer);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const splitX = this.width * 0.44;

    // Subtle deep atmospheric gradient across full viewport.
    const bg = ctx.createLinearGradient(0, 0, this.width, this.height);
    bg.addColorStop(0, '#101626');
    bg.addColorStop(0.45, '#131b2e');
    bg.addColorStop(1, '#0d1322');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Calm left diorama spotlight.
    const leftGlow = ctx.createRadialGradient(
      this.enemyCenterX,
      this.enemyCenterY,
      20,
      this.enemyCenterX,
      this.enemyCenterY,
      this.width * 0.3,
    );
    leftGlow.addColorStop(0, 'rgba(56, 89, 148, 0.28)');
    leftGlow.addColorStop(1, 'rgba(16, 22, 38, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, splitX, this.height);

    // Divider line separating left battlefield and right board.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, 24);
    ctx.lineTo(splitX, this.height - 24);
    ctx.stroke();
  }

  private drawLeftBattlefield(ctx: CanvasRenderingContext2D, state: GameState): void {
    const cx = this.enemyCenterX;
    const cy = this.enemyCenterY;

    // Ground pedestal ellipse (miniature diorama stand).
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 88, 118, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy + 84, 102, 22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1f293d';
    ctx.fill();
    ctx.restore();

    if (state.phase.kind === 'VICTORY') {
      ctx.save();
      ctx.globalAlpha = 0.25;
      this.drawEnemyBody(ctx, cx, cy, state, 0.82);
      ctx.restore();
      return;
    }

    const telegraph = state.enemy.turnCounter === 1 && state.enemy.hp > 0;
    const breath = Math.sin(this.elapsedSec * (telegraph ? 5.2 : 2.6)) * 5;
    const scaleX = 1 + this.enemyRecoil * 0.14 - Math.sin(this.elapsedSec * 2.6) * 0.025;
    const scaleY = 1 - this.enemyRecoil * 0.12 + Math.sin(this.elapsedSec * 2.6) * 0.025;
    const shakeX = this.enemyShake > 0 ? Math.sin(this.elapsedSec * 65) * 8 * this.enemyShake : 0;

    ctx.save();
    ctx.translate(cx + shakeX - this.enemyRecoil * 14, cy + breath);
    ctx.scale(scaleX, scaleY);

    if (telegraph) {
      const pulse = 0.35 + 0.3 * Math.sin(this.elapsedSec * 8);
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.45})`;
      ctx.fill();
    }

    this.drawEnemyBody(ctx, 0, 0, state, 1);
    ctx.restore();
  }

  private drawEnemyBody(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    state: GameState,
    alpha: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    const telegraph = state.enemy.turnCounter === 1 && state.enemy.hp > 0;
    const strokeColor = telegraph ? '#fca5a5' : '#0b0f19';

    // Floating side stone pauldrons (light ambient motion)
    const wingBob = Math.sin(this.elapsedSec * 3.1 + 1.2) * 7;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 3;

    // Left shard
    ctx.beginPath();
    ctx.roundRect(-94, -22 + wingBob, 32, 54, 10);
    ctx.fill();
    ctx.stroke();

    // Right shard
    ctx.beginPath();
    ctx.roundRect(62, -22 - wingBob, 32, 54, 10);
    ctx.fill();
    ctx.stroke();

    // Main stone guardian body
    const bodyGrad = ctx.createLinearGradient(-56, -72, 56, 72);
    bodyGrad.addColorStop(0, '#64748b');
    bodyGrad.addColorStop(0.55, '#475569');
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-56, -68, 112, 136, 26);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    // Inner rune plate
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-38, -42, 76, 48, 12);
    ctx.fill();

    // Eyes facing RIGHT toward the puzzle board (matches left-enemy/right-board layout)
    const eyeColor = this.enemyHitFlash > 0 ? '#fef08a' : telegraph ? '#ff4d4f' : '#38bdf8';
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(-8, -28, 14, 18, 4);
    ctx.roundRect(16, -28, 14, 18, 4);
    ctx.fill();

    // Chest crystal core
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(18, 34);
    ctx.lineTo(0, 54);
    ctx.lineTo(-18, 34);
    ctx.closePath();
    ctx.fillStyle = telegraph ? '#ef4444' : '#38bdf8';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e0f2fe';
    ctx.stroke();

    // White silhouette hit flash
    if (this.enemyHitFlash > 0) {
      ctx.globalAlpha = Math.min(0.85, this.enemyHitFlash * 3.8);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-56, -68, 112, 136, 26);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBoard(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    pointer: PointerVisualState,
  ): void {
    const { x, y, width, height, cellSize } = this.boardRect;
    const { rows, cols } = state.board.dims;

    // Outer frame + timer glow ring (drawn directly in Canvas so zero DOM churn during sprint).
    ctx.save();
    ctx.fillStyle = '#0a0f1c';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10, width + 20, height + 20, 18);
    ctx.fill();

    this.drawTimerBorder(ctx, state, x - 10, y - 10, width + 20, height + 20);

    // Checkerboard cells (calm deep slate / navy).
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#1b2438' : '#151d2e';
        ctx.fillRect(x + c * cellSize, y + r * cellSize, cellSize, cellSize);
      }
    }

    // Combo highlight cells.
    for (const h of this.highlights) {
      const ratio = h.life / h.maxLife;
      const palette = ORB_PALETTES[h.color];
      ctx.fillStyle = palette.glow;
      ctx.globalAlpha = ratio * 0.7;
      ctx.fillRect(x + h.col * cellSize + 2, y + h.row * cellSize + 2, cellSize - 4, cellSize - 4);
      ctx.globalAlpha = 1;
    }

    // Subtle diagonal crosshair guides when Shift is held.
    if (pointer.diagonalLock && (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING')) {
      const focus = state.phase.held;
      const fx = this.cellCenterX(focus.col);
      const fy = this.cellCenterY(focus.row);
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      const diagLen = cellSize * 1.15;
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + dx * diagLen, fy + dy * diagLen);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2x2 rotation preview corner brackets when hovering inside the board.
    if (
      pointer.hoveredCell &&
      (state.phase.kind === 'IDLE' ||
        state.phase.kind === 'HOLDING' ||
        state.phase.kind === 'MOVING')
    ) {
      const anchor = clamp2x2Anchor(state.board.dims, pointer.hoveredCell);
      const rx = x + anchor.col * cellSize;
      const ry = y + anchor.row * cellSize;
      const rw = cellSize * 2;
      const flash =
        this.rotateAnimFlash > 0 &&
        this.lastRotateAnchor?.row === anchor.row &&
        this.lastRotateAnchor?.col === anchor.col;
      this.drawCornerBrackets(
        ctx,
        rx + 3,
        ry + 3,
        rw - 6,
        rw - 6,
        flash
          ? '#7dd3fc'
          : state.rotateCooldownMs > 0
            ? 'rgba(148,163,184,0.28)'
            : 'rgba(56,189,248,0.42)',
      );
    }

    // Draw grounded orbs (skip currently lifted orb if hovering or dragging).
    const heldCoord =
      state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;
    const hoverAnchor = state.phase.kind === 'MOVING' ? state.phase.hoverAnchor : null;
    const orbRadius = cellSize * 0.4;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const isHeldSlot = heldCoord && !hoverAnchor && heldCoord.row === r && heldCoord.col === c;
        const isAnchorSlot = hoverAnchor && hoverAnchor.row === r && hoverAnchor.col === c;
        if (isHeldSlot || isAnchorSlot) {
          // Draw faint ghost in original slot
          const ghost = getOrbAt(state.board, { row: r, col: c });
          if (ghost) {
            drawOrb(ctx, this.cellCenterX(c), this.cellCenterY(r), orbRadius, ghost.color, {
              alpha: 0.25,
              scale: 0.88,
            });
          }
          continue;
        }
        const orb = getOrbAt(state.board, { row: r, col: c });
        if (!orb) continue;
        drawOrb(ctx, this.cellCenterX(c), this.cellCenterY(r), orbRadius, orb.color);
      }
    }

    // Landing target reticle when Space hovering.
    if (state.phase.kind === 'MOVING' && state.phase.isHovering) {
      const tx = this.cellCenterX(state.phase.held.col);
      const ty = this.cellCenterY(state.phase.held.row);
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, orbRadius * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ribbon trail behind moving orb.
    for (const t of this.trail) {
      ctx.save();
      ctx.globalAlpha = (t.life / 0.22) * 0.5;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 12 * (t.life / 0.22), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw held/lifted orb at cursor (or cell center when freshly grabbed).
    if (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING') {
      const sourceCoord =
        state.phase.kind === 'MOVING' && state.phase.isHovering && state.phase.hoverAnchor
          ? state.phase.hoverAnchor
          : state.phase.held;
      const heldOrb = getOrbAt(state.board, sourceCoord);
      if (heldOrb) {
        const drawX = pointer.insideBoard ? pointer.x : this.cellCenterX(state.phase.held.col);
        const drawY = pointer.insideBoard ? pointer.y : this.cellCenterY(state.phase.held.row);
        const isHovering = state.phase.kind === 'MOVING' && state.phase.isHovering;
        drawOrb(ctx, drawX, drawY - (isHovering ? 12 : 4), orbRadius, heldOrb.color, {
          lifted: true,
          scale: isHovering ? 1.18 : 1.08,
          alpha: 0.96,
        });
        this.drawCursorDiegeticHud(ctx, drawX, drawY, state, orbRadius);
      }
    }

    // Small status strip right above the board (drawn on canvas, zero DOM updates during sprint).
    this.drawBoardTopStrip(ctx, state);

    ctx.restore();
  }

  private drawTimerBorder(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    // Base rim
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.stroke();

    if (state.phase.kind === 'HOLDING') {
      // Steady cyan/indigo rim signals: "Orb grabbed, timer waits for your first move".
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 18);
      ctx.stroke();
      return;
    }

    if (state.phase.kind !== 'MOVING') return;

    const ratio = Math.max(0, Math.min(1, state.phase.remainingMs / state.phase.maxDurationMs));
    const strokeColor = ratio > 0.45 ? '#38bdf8' : ratio > 0.2 ? '#facc15' : '#ef4444';

    const perimeter = 2 * (w + h);
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.setLineDash([perimeter * ratio, perimeter]);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.stroke();
    ctx.restore();
  }

  private drawCursorDiegeticHud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    state: GameState,
    radius: number,
  ): void {
    if (state.phase.kind === 'MOVING') {
      // Hover gauge arc (bottom arc)
      const hoverRatio = state.phase.hoverGauge / Math.max(1, state.phase.maxHoverGauge);
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, radius + 14, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      if (hoverRatio > 0) {
        ctx.strokeStyle = state.phase.isHovering ? '#67e8f9' : 'rgba(103, 232, 249, 0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, radius + 14, 0.2 * Math.PI, 0.2 * Math.PI + 0.6 * Math.PI * hoverRatio);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.rotateCooldownMs > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`회전 ${(state.rotateCooldownMs / 1000).toFixed(1)}s`, x, y - radius - 16);
      ctx.restore();
    }
  }

  private drawBoardTopStrip(ctx: CanvasRenderingContext2D, state: GameState): void {
    const { x, y, width } = this.boardRect;
    ctx.save();
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textBaseline = 'bottom';

    let statusText = '드롭을 클릭해 잡으세요 (첫 이동 전 타이머 정지)';
    let color = '#94a3b8';

    if (state.phase.kind === 'HOLDING') {
      statusText = '관찰 중 — 첫 칸을 이동하면 타이머 시작';
      color = '#a5b4fc';
    } else if (state.phase.kind === 'MOVING') {
      const sec = (state.phase.remainingMs / 1000).toFixed(1);
      statusText = state.phase.isHovering
        ? `위상 부유 중 (${state.phase.hoverGauge}/${state.phase.maxHoverGauge}) · 남은 시간 ${sec}s`
        : `질주 중 · 남은 시간 ${sec}s · 이동 ${state.phase.swapCount}회`;
      color = state.phase.remainingMs < 2000 ? '#fca5a5' : '#7dd3fc';
    } else if (state.phase.kind === 'RESOLVING') {
      statusText = `콤보 판정 중 (${state.phase.revealedCount}/${state.phase.clusters.length})`;
      color = '#fde047';
    } else if (state.phase.kind === 'ENEMY_ACTING') {
      statusText = '적 행동 중...';
      color = '#fda4af';
    } else if (state.phase.kind === 'VICTORY') {
      statusText = '더미 격파 완료!';
      color = '#86efac';
    } else if (state.phase.kind === 'DEFEAT') {
      statusText = '패배 — 다시 도전하세요';
      color = '#fca5a5';
    }

    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(statusText, x, y - 16);

    ctx.textAlign = 'right';
    ctx.fillStyle = state.turnDamageMultiplier > 1 ? '#fde047' : '#64748b';
    const rightInfo =
      state.turnDamageMultiplier > 1
        ? `TURN ${state.turnNumber} · 화력 ×${state.turnDamageMultiplier.toFixed(1)}`
        : `TURN ${state.turnNumber}`;
    ctx.fillText(rightInfo, x + width, y - 16);
    ctx.restore();
  }

  private drawCornerBrackets(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
  ): void {
    const len = 14;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + len, y);
    // Top-right
    ctx.moveTo(x + w - len, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + len);
    // Bottom-right
    ctx.moveTo(x + w, y + h - len);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - len, y + h);
    // Bottom-left
    ctx.moveTo(x + len, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - len);
    ctx.stroke();
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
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
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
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
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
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

  destroy(): void {
    // Nothing persistent outside canvas element.
  }
}
