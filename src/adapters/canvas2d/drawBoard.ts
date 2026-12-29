import { clamp2x2Anchor, getOrbAt } from '../../domain/board';
import type { GameState } from '../../domain/types';
import type { BoardRect, PointerVisualState } from '../../ports/renderer';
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

function drawTimerBorder(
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
    // Steady indigo rim signals: "Orb grabbed, timer waits for your first board change".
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

function drawCursorDiegeticHud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: GameState,
  radius: number,
): void {
  if (state.phase.kind === 'MOVING') {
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
    if (!state.phase.held) {
      statusText = `타이머 진행 중 · 남은 시간 ${sec}s · 클릭해 이동`;
    } else if (state.phase.isHovering) {
      statusText = `위상 부유 중 (${state.phase.hoverGauge}/${state.phase.maxHoverGauge}) · 남은 시간 ${sec}s`;
    } else {
      statusText = `질주 중 · 남은 시간 ${sec}s · 이동 ${state.phase.swapCount}회`;
    }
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

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pointer: PointerVisualState,
  boardRect: BoardRect,
  effects: EffectsManager,
): void {
  const { x, y, width, height, cellSize } = boardRect;
  const { rows, cols } = state.board.dims;
  const activeHeld =
    state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING' ? state.phase.held : null;

  // Outer frame + timer glow ring (drawn directly in Canvas so zero DOM churn during sprint).
  ctx.save();
  ctx.fillStyle = '#0a0f1c';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, width + 20, height + 20, 18);
  ctx.fill();

  drawTimerBorder(ctx, state, x - 10, y - 10, width + 20, height + 20);

  // Checkerboard cells (calm deep slate / navy).
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#1b2438' : '#151d2e';
      ctx.fillRect(x + c * cellSize, y + r * cellSize, cellSize, cellSize);
    }
  }

  // Combo highlight cells.
  for (const h of effects.highlights) {
    const ratio = h.life / h.maxLife;
    const palette = ORB_PALETTES[h.color];
    ctx.fillStyle = palette.glow;
    ctx.globalAlpha = ratio * 0.7;
    ctx.fillRect(x + h.col * cellSize + 2, y + h.row * cellSize + 2, cellSize - 4, cellSize - 4);
    ctx.globalAlpha = 1;
  }

  // Subtle diagonal crosshair guides when diagonal lock key is held with an active orb.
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

  // 2x2 rotation preview corner brackets when hovering inside the board.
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

  // Draw grounded orbs (skip currently lifted orb if hovering or dragging).
  const hoverAnchor = state.phase.kind === 'MOVING' ? state.phase.hoverAnchor : null;
  const orbRadius = cellSize * 0.4;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const isHeldSlot = activeHeld && !hoverAnchor && activeHeld.row === r && activeHeld.col === c;
      const isAnchorSlot = hoverAnchor && hoverAnchor.row === r && hoverAnchor.col === c;
      if (isHeldSlot || isAnchorSlot) {
        const ghost = getOrbAt(state.board, { row: r, col: c });
        if (ghost) {
          drawOrb(
            ctx,
            cellCenterX(boardRect, c),
            cellCenterY(boardRect, r),
            orbRadius,
            ghost.color,
            { alpha: 0.25, scale: 0.88 },
          );
        }
        continue;
      }
      const orb = getOrbAt(state.board, { row: r, col: c });
      if (!orb) continue;
      drawOrb(ctx, cellCenterX(boardRect, c), cellCenterY(boardRect, r), orbRadius, orb.color);
    }
  }

  // Landing target reticle when hovering.
  if (state.phase.kind === 'MOVING' && state.phase.isHovering && state.phase.held) {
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

  // Ribbon trail behind moving orb.
  for (const t of effects.trail) {
    ctx.save();
    ctx.globalAlpha = (t.life / 0.22) * 0.5;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 12 * (t.life / 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw held/lifted orb at cursor (or cell center when freshly grabbed).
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
      drawOrb(ctx, drawX, drawY - (isHovering ? 12 : 4), orbRadius, heldOrb.color, {
        lifted: true,
        scale: isHovering ? 1.18 : 1.08,
        alpha: 0.96,
      });
      drawCursorDiegeticHud(ctx, drawX, drawY, state, orbRadius);
    }
  }

  drawBoardTopStrip(ctx, state, boardRect);
  ctx.restore();
}
