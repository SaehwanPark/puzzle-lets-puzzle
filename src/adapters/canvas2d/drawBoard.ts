import { clamp2x2Anchor, getOrbAt } from '../../domain/board';
import { hasTapeAt } from '../../domain/hazards';
import { activeBrushPaint, activeTimeScaleFactor } from '../../domain/resolution';
import type { GameState } from '../../domain/types';
import type { BoardRect, PointerVisualState } from '../../ports/renderer';
import {
  drawCloudLayer,
  drawDarkOrbMask,
  drawHoverTapeFeedback,
  drawLockOverlay,
  drawPoisonLayer,
  drawTapeLayer,
  drawTelegraphLayer,
  drawWireLayer,
} from './drawHazards';
import { ORB_PALETTES, drawOrb } from './drawOrbs';
import type { EffectsManager } from './effects';

function cellCenterX(boardRect: BoardRect, col: number): number {
  return boardRect.x + (col + 0.5) * boardRect.cellSize;
}

function cellCenterY(boardRect: BoardRect, row: number): number {
  return boardRect.y + (row + 0.5) * boardRect.cellSize;
}

function drawCornerBrackets(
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
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.moveTo(x + w, y + h - len);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - len, y + h);
  ctx.moveTo(x + len, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawTimerBorder(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  x: number,
  y: number,
  w: number,
  h: number,
  wireZapFlash: number,
): void {
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();

  if (state.phase.kind === 'HOLDING') {
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.stroke();
    return;
  }

  if (state.phase.kind !== 'MOVING') return;

  const isSlowed = activeTimeScaleFactor(state.activeBuffs) < 1;
  const ratio = Math.max(0, Math.min(1, state.phase.remainingMs / state.phase.maxDurationMs));
  const strokeColor =
    wireZapFlash > 0
      ? '#ef4444'
      : isSlowed
        ? '#a78bfa'
        : ratio > 0.45
          ? '#38bdf8'
          : ratio > 0.2
            ? '#facc15'
            : '#ef4444';

  const perimeter = 2 * (w + h);
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = wireZapFlash > 0 ? 8 : isSlowed ? 7 : 6;
  ctx.lineCap = 'round';
  ctx.setLineDash([perimeter * ratio, perimeter]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();
  ctx.restore();
}

function drawCursorDiegeticHud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: GameState,
  radius: number,
): void {
  // Diegetic ring showing active BRUSH_PAINT color without looking left.
  const brush = activeBrushPaint(state.activeBuffs);
  if (brush) {
    const palette = ORB_PALETTES[brush.targetColor];
    const ratio = Math.max(0, Math.min(1, brush.remainingMs / Math.max(1, brush.maxDurationMs)));
    ctx.save();
    ctx.strokeStyle = palette.base;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.restore();
  }

  if (state.phase.kind === 'MOVING') {
    const hoverRatio = state.phase.hoverGauge / Math.max(1, state.phase.maxHoverGauge);
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius + 16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    if (hoverRatio > 0) {
      ctx.strokeStyle = state.phase.isHovering ? '#67e8f9' : 'rgba(103, 232, 249, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, radius + 16, 0.2 * Math.PI, 0.2 * Math.PI + 0.6 * Math.PI * hoverRatio);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (state.rotateCooldownMs > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`회전 ${(state.rotateCooldownMs / 1000).toFixed(1)}s`, x, y - radius - 18);
    ctx.restore();
  }
}

function drawTimedBuffStrip(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boardRect: BoardRect,
): void {
  const timed = state.activeBuffs.filter(
    (b) => b.kind === 'BRUSH_PAINT' || b.kind === 'TIME_SCALE',
  );
  if (timed.length === 0) return;

  const barW = 136;
  const barH = 18;
  const gap = 10;
  let drawX = boardRect.x;
  const drawY = boardRect.y + boardRect.height + 16;

  ctx.save();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  for (const buff of timed) {
    const ratio = Math.max(0, Math.min(1, buff.remainingMs / Math.max(1, buff.maxDurationMs)));
    const sec = (buff.remainingMs / 1000).toFixed(1);
    const fill = buff.kind === 'BRUSH_PAINT' ? ORB_PALETTES[buff.targetColor].base : '#a78bfa';
    const label =
      buff.kind === 'BRUSH_PAINT'
        ? `${ORB_PALETTES[buff.targetColor].label} 붓질 ${sec}s`
        : `슬로우 ×${buff.factor} ${sec}s`;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, barW, barH, 6);
    ctx.fill();

    ctx.fillStyle = fill;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, barW * ratio, barH, 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, barW, barH, 6);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(label, drawX + barW / 2, drawY + barH / 2 + 0.5);

    drawX += barW + gap;
  }

  ctx.restore();
}

function drawBoardTopStrip(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boardRect: BoardRect,
): void {
  const { x, y, width } = boardRect;
  ctx.save();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textBaseline = 'bottom';

  let statusText = '드롭을 클릭해 잡으세요 (첫 변경 전 타이머 정지)';
  let color = '#94a3b8';

  if (state.phase.kind === 'HOLDING') {
    statusText = '관찰 중 — 이동·회전·변환 시 타이머 시작';
    color = '#a5b4fc';
  } else if (state.phase.kind === 'MOVING') {
    const sec = (state.phase.remainingMs / 1000).toFixed(1);
    const slowTag = activeTimeScaleFactor(state.activeBuffs) < 1 ? ' [슬로우]' : '';
    if (!state.phase.held) {
      statusText = `타이머 진행 중${slowTag} · 남은 시간 ${sec}s · 클릭해 이동`;
    } else if (state.phase.isHovering) {
      statusText = `위상 부유 중 (${state.phase.hoverGauge}/${state.phase.maxHoverGauge}) · 남은 시간 ${sec}s`;
    } else {
      statusText = `질주 중${slowTag} · 남은 시간 ${sec}s · 이동 ${state.phase.swapCount}회`;
    }
    color = state.phase.remainingMs < 2000 ? '#fca5a5' : '#7dd3fc';
  } else if (state.phase.kind === 'RESOLVING') {
    statusText = `콤보 판정 중 (${state.phase.revealedCount}/${state.phase.plan.totalCombos})`;
    color = '#fde047';
  } else if (state.phase.kind === 'ENEMY_ACTING') {
    statusText = state.phase.wasDelayed ? '적 지연됨 — 행동·예고 정지' : '적 행동 중...';
    color = state.phase.wasDelayed ? '#7dd3fc' : '#fda4af';
  } else if (state.phase.kind === 'VICTORY') {
    statusText = '적 격파 완료!';
    color = '#86efac';
  } else if (state.phase.kind === 'DEFEAT') {
    statusText = '패배 — 다시 도전하세요';
    color = '#fca5a5';
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.fillText(statusText, x, y - 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  const rightInfo =
    state.pendingBonusTimeMs > 0
      ? `TURN ${state.turnNumber} · +${(state.pendingBonusTimeMs / 1000).toFixed(1)}s 대기`
      : `TURN ${state.turnNumber}`;
  ctx.fillText(rightInfo, x + width, y - 16);
  ctx.restore();
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pointer: PointerVisualState,
  boardRect: BoardRect,
  effects: EffectsManager,
  options: { readonly elapsedSec: number; readonly cloudPeekRadius: number },
): void {
  const { x, y, width, height, cellSize } = boardRect;
  const { rows, cols } = state.board.dims;
  const activeHeld =
    state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;

  ctx.save();
  ctx.fillStyle = '#0a0f1c';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, width + 20, height + 20, 18);
  ctx.fill();

  drawTimerBorder(ctx, state, x - 10, y - 10, width + 20, height + 20, effects.wireZapFlash);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#1b2438' : '#151d2e';
      ctx.fillRect(x + c * cellSize, y + r * cellSize, cellSize, cellSize);
    }
  }

  // Layer 1: Cell-fixed poison floor and tape strips beneath orbs.
  drawPoisonLayer(ctx, state, boardRect, options.elapsedSec);
  drawTapeLayer(ctx, state, boardRect);

  // Combo highlight cells.
  for (const h of effects.highlights) {
    const ratio = h.life / h.maxLife;
    const palette = ORB_PALETTES[h.color];
    ctx.fillStyle = palette.glow;
    ctx.globalAlpha = ratio * 0.72;
    ctx.fillRect(x + h.col * cellSize + 2, y + h.row * cellSize + 2, cellSize - 4, cellSize - 4);
    ctx.globalAlpha = 1;
  }

  // Shape geometric flashes.
  for (const sf of effects.shapeFlashes) {
    const ratio = sf.life / sf.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.2);
    ctx.strokeStyle = sf.color;
    ctx.lineWidth = sf.tag === 'square_3x3' ? 5 : 3.5;
    ctx.strokeRect(
      x + sf.minCol * cellSize + 2,
      y + sf.minRow * cellSize + 2,
      (sf.maxCol - sf.minCol + 1) * cellSize - 4,
      (sf.maxRow - sf.minRow + 1) * cellSize - 4,
    );
    ctx.restore();
  }

  if (pointer.diagonalLock && activeHeld) {
    const fx = cellCenterX(boardRect, activeHeld.col);
    const fy = cellCenterY(boardRect, activeHeld.row);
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

  if (
    pointer.hoveredCell &&
    (state.phase.kind === 'IDLE' || state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING')
  ) {
    const anchor = clamp2x2Anchor(state.board.dims, pointer.hoveredCell);
    const rx = x + anchor.col * cellSize;
    const ry = y + anchor.row * cellSize;
    const rw = cellSize * 2;
    const flash =
      effects.rotateAnimFlash > 0 &&
      effects.lastRotateAnchor?.row === anchor.row &&
      effects.lastRotateAnchor?.col === anchor.col;
    drawCornerBrackets(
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

  const hoverAnchor = state.phase.kind === 'MOVING' ? state.phase.hoverAnchor : null;
  const orbRadius = cellSize * 0.4;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const isHeldSlot = activeHeld && !hoverAnchor && activeHeld.row === r && activeHeld.col === c;
      const isAnchorSlot = hoverAnchor && hoverAnchor.row === r && hoverAnchor.col === c;
      const orb = getOrbAt(state.board, { row: r, col: c });
      if (!orb) continue;
      const cx = cellCenterX(boardRect, c);
      const cy = cellCenterY(boardRect, r);

      if (isHeldSlot || isAnchorSlot) {
        if (orb.blindTurns > 0) {
          drawDarkOrbMask(ctx, cx, cy, orbRadius, orb.blindTurns, { alpha: 0.25, scale: 0.88 });
        } else {
          drawOrb(ctx, cx, cy, orbRadius, orb.color, { alpha: 0.25, scale: 0.88 });
        }
        continue;
      }

      if (orb.blindTurns > 0) {
        drawDarkOrbMask(ctx, cx, cy, orbRadius, orb.blindTurns);
      } else {
        drawOrb(ctx, cx, cy, orbRadius, orb.color);
      }
      if (orb.lockHp > 0) {
        drawLockOverlay(ctx, cx, cy, orbRadius, orb.lockHp);
      }
    }
  }

  // Layer 3: Edge-fixed high-voltage wire lines between adjacent cells.
  drawWireLayer(ctx, state, boardRect, options.elapsedSec);

  // Layer 4: Cell-fixed cloud overlay with 3x3 cursor flashlight peek.
  drawCloudLayer(ctx, state, pointer, boardRect, options.cloudPeekRadius);

  // Layer 5: Next-turn telegraph preview (desaturated dashed outline, distinct from active hazards).
  drawTelegraphLayer(ctx, state, boardRect);

  if (state.phase.kind === 'MOVING' && state.phase.isHovering && state.phase.held) {
    if (hasTapeAt(state.hazards, state.phase.held)) {
      drawHoverTapeFeedback(ctx, state, boardRect);
    } else {
      const tx = cellCenterX(boardRect, state.phase.held.col);
      const ty = cellCenterY(boardRect, state.phase.held.row);
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, orbRadius * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const t of effects.trail) {
    ctx.save();
    ctx.globalAlpha = (t.life / 0.22) * 0.5;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 12 * (t.life / 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (activeHeld) {
    const sourceCoord =
      state.phase.kind === 'MOVING' && state.phase.isHovering && state.phase.hoverAnchor
        ? state.phase.hoverAnchor
        : activeHeld;
    const heldOrb = getOrbAt(state.board, sourceCoord);
    if (heldOrb) {
      const drawX = pointer.insideBoard ? pointer.x : cellCenterX(boardRect, activeHeld.col);
      const drawY = pointer.insideBoard ? pointer.y : cellCenterY(boardRect, activeHeld.row);
      const isHovering = state.phase.kind === 'MOVING' && state.phase.isHovering;
      const liftedScale = isHovering ? 1.18 : 1.08;
      const liftedY = drawY - (isHovering ? 12 : 4);
      if (heldOrb.blindTurns > 0) {
        drawDarkOrbMask(ctx, drawX, liftedY, orbRadius, heldOrb.blindTurns, {
          lifted: true,
          scale: liftedScale,
          alpha: 0.96,
        });
      } else {
        drawOrb(ctx, drawX, liftedY, orbRadius, heldOrb.color, {
          lifted: true,
          scale: liftedScale,
          alpha: 0.96,
        });
      }
      if (heldOrb.lockHp > 0) {
        drawLockOverlay(ctx, drawX, liftedY, orbRadius, heldOrb.lockHp, liftedScale);
      }
      drawCursorDiegeticHud(ctx, drawX, drawY, state, orbRadius);
    }
  }

  drawBoardTopStrip(ctx, state, boardRect);
  drawTimedBuffStrip(ctx, state, boardRect);
  ctx.restore();
}
