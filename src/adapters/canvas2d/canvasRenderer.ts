import type { BoardDimensions, DomainEvent, GameState, GridCoord } from '../../domain/types';
import type {
  BoardRect,
  PointerVisualState,
  ScreenPoint,
  StageRendererPort,
} from '../../ports/renderer';
import { drawBoard } from './drawBoard';
import { drawLeftBattlefield } from './drawEnemy';
import { EffectsManager } from './effects';

export class Canvas2DRenderer implements StageRendererPort {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly effects = new EffectsManager();
  private readonly cloudPeekRadius: number;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsedSec = 0;
  private enemyCenterX = 280;
  private enemyCenterY = 360;
  private boardRect: BoardRect = { x: 600, y: 120, width: 540, height: 450, cellSize: 90 };

  constructor(canvas: HTMLCanvasElement, options?: { readonly cloudPeekRadius?: number }) {
    this.canvas = canvas;
    this.cloudPeekRadius = options?.cloudPeekRadius ?? 1;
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

  reset(): void {
    this.effects.reset();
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

  getEnemySpeechAnchor(): ScreenPoint {
    return {
      x: this.enemyCenterX + 46,
      y: this.enemyCenterY - 102,
    };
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
    this.effects.handleEvents(events, {
      boardRect: this.boardRect,
      enemyCenterX: this.enemyCenterX,
      enemyCenterY: this.enemyCenterY,
      leftWidth: this.width * 0.44,
      height: this.height,
    });
  }

  render(state: GameState, pointer: PointerVisualState, dtMs: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    this.elapsedSec += dtSec;
    this.computeLayout(state.board.dims);
    this.effects.step(dtSec, state, pointer);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.effects.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.effects.screenShake;
      const sy = (Math.random() - 0.5) * this.effects.screenShake;
      ctx.translate(sx, sy);
    }

    this.drawBackground(ctx);
    drawLeftBattlefield(ctx, state, {
      cx: this.enemyCenterX,
      cy: this.enemyCenterY,
      elapsedSec: this.elapsedSec,
      hitFlash: this.effects.enemyHitFlash,
      shake: this.effects.enemyShake,
      recoil: this.effects.enemyRecoil,
    });
    drawBoard(ctx, state, pointer, this.boardRect, this.effects, {
      elapsedSec: this.elapsedSec,
      cloudPeekRadius: this.cloudPeekRadius,
    });
    this.effects.draw(ctx);

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const splitX = this.width * 0.44;

    const bg = ctx.createLinearGradient(0, 0, this.width, this.height);
    bg.addColorStop(0, '#101626');
    bg.addColorStop(0.45, '#131b2e');
    bg.addColorStop(1, '#0d1322');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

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

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, 24);
    ctx.lineTo(splitX, this.height - 24);
    ctx.stroke();
  }

  destroy(): void {
    this.effects.reset();
  }
}
