import { getCloudAt, getPoisonAt, isCellPeekedByCursor } from '../../domain/hazards';
import type { GameState, GridCoord, HazardSpec } from '../../domain/types';
import type { BoardRect, PointerVisualState } from '../../ports/renderer';

function cellTopLeft(boardRect: BoardRect, row: number, col: number): { x: number; y: number } {
  return {
    x: boardRect.x + col * boardRect.cellSize,
    y: boardRect.y + row * boardRect.cellSize,
  };
}

function drawVectorPadlock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  cracked: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Shackle arch
  ctx.strokeStyle = cracked ? '#fde68a' : '#e2e8f0';
  ctx.lineWidth = Math.max(1.8, size * 0.19);
  ctx.beginPath();
  ctx.arc(0, -size * 0.22, size * 0.34, Math.PI, 0, false);
  ctx.stroke();

  // Body
  ctx.fillStyle = cracked ? '#78350f' : '#334155';
  ctx.strokeStyle = cracked ? '#fbbf24' : '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-size * 0.52, -size * 0.2, size * 1.04, size * 0.86, 3);
  ctx.fill();
  ctx.stroke();

  // Keyhole or crack mark
  if (cracked) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, -size * 0.14);
    ctx.lineTo(size * 0.08, size * 0.16);
    ctx.lineTo(-size * 0.06, size * 0.3);
    ctx.lineTo(size * 0.2, size * 0.56);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, size * 0.18, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPoisonLayer(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boardRect: BoardRect,
  elapsedSec: number,
): void {
  const { rows, cols } = state.board.dims;
  const { cellSize } = boardRect;
  const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.8);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const poison = getPoisonAt(state.hazards, { row: r, col: c });
      if (!poison) continue;
      const { x, y } = cellTopLeft(boardRect, r, c);

      ctx.save();
      const grad = ctx.createRadialGradient(
        x + cellSize * 0.5,
        y + cellSize * 0.5,
        cellSize * 0.14,
        x + cellSize * 0.5,
        y + cellSize * 0.5,
        cellSize * 0.66,
      );
      grad.addColorStop(0, `rgba(126, 34, 206, ${0.42 + pulse * 0.08})`);
      grad.addColorStop(0.68, `rgba(132, 204, 22, ${0.34 + pulse * 0.1})`);
      grad.addColorStop(1, `rgba(107, 33, 168, ${0.68 + pulse * 0.1})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, cellSize - 6, cellSize - 6, 11);
      ctx.fill();

      ctx.strokeStyle = `rgba(190, 242, 100, ${0.72 + pulse * 0.22})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, cellSize - 6, cellSize - 6, 11);
      ctx.stroke();

      // Subtle rising poison bubbles tucked in the outer cell corners so orbs don't cover them
      const b1Y = y + cellSize * (0.28 - ((elapsedSec * 0.2 + r * 0.2 + c * 0.15) % 0.14));
      const b2Y = y + cellSize * (0.88 - ((elapsedSec * 0.18 + c * 0.3 + r * 0.11) % 0.14));
      ctx.fillStyle = 'rgba(217, 249, 157, 0.82)';
      ctx.beginPath();
      ctx.arc(x + cellSize * 0.12, b1Y, 3.6, 0, Math.PI * 2);
      ctx.arc(x + cellSize * 0.14, b2Y, 2.8, 0, Math.PI * 2);
      ctx.arc(x + cellSize * 0.88, y + cellSize * 0.14, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Remaining turn badge in bottom-right corner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      ctx.roundRect(x + cellSize - 19, y + cellSize - 18, 16, 15, 4);
      ctx.fill();
      ctx.fillStyle = '#bef264';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(poison.remainingTurns), x + cellSize - 11, y + cellSize - 10);
      ctx.restore();
    }
  }
}

export function drawDarkOrbMask(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  blindTurns: number,
  options?: { readonly scale?: number; readonly alpha?: number; readonly lifted?: boolean },
): void {
  const scale = options?.scale ?? 1;
  const alpha = options?.alpha ?? 1;
  const lifted = options?.lifted ?? false;
  const r = radius * scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  ctx.beginPath();
  ctx.ellipse(
    0,
    lifted ? r * 0.65 : r * 0.14,
    r * (lifted ? 0.72 : 0.88),
    r * 0.48,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = lifted ? 'rgba(0, 0, 0, 0.5)' : 'rgba(2, 6, 23, 0.55)';
  ctx.fill();

  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.55, '#0f172a');
  grad.addColorStop(1, '#020617');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = lifted ? 3 : 2.2;
  ctx.strokeStyle = lifted ? '#c4b5fd' : '#6d28d9';
  ctx.stroke();

  // Centered turn count (hides orb color and silhouette completely)
  ctx.fillStyle = '#ddd6fe';
  ctx.font = `900 ${Math.max(12, Math.round(r * 0.62))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(blindTurns), 0, 1);

  ctx.restore();
}

export function drawLockOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  lockHp: number,
  scale = 1,
): void {
  if (lockHp <= 0) return;
  const cracked = lockHp === 1;
  const half = radius * scale * 0.96;

  ctx.save();
  ctx.translate(x, y);

  // Iron frame (solid for HP 2, cracked dashed amber for HP 1)
  ctx.strokeStyle = cracked ? '#fbbf24' : '#cbd5e1';
  ctx.lineWidth = cracked ? 3 : 3.6;
  if (cracked) {
    ctx.setLineDash([7, 4]);
  }
  ctx.beginPath();
  ctx.roundRect(-half, -half, half * 2, half * 2, 10);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner rivets for intact lock
  if (!cracked) {
    ctx.fillStyle = '#94a3b8';
    const rv = half - 2;
    for (const [rx, ry] of [
      [-rv, -rv],
      [rv, -rv],
      [-rv, rv],
      [rv, rv],
    ] as const) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Diagonal crack slash across corner so 1-spin-left state pops immediately
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(half * 0.45, -half * 0.85);
    ctx.lineTo(half * 0.16, -half * 0.35);
    ctx.lineTo(half * 0.48, -half * 0.05);
    ctx.stroke();
  }

  // Compact vector padlock badge at bottom-center
  drawVectorPadlock(ctx, 0, half * 0.84, Math.max(10, radius * 0.38 * scale), cracked);
  ctx.restore();
}

export function resolveCloudPeekCursor(
  state: GameState,
  pointer: PointerVisualState,
): GridCoord | null {
  if (state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING') {
    return state.phase.held ?? pointer.hoveredCell;
  }
  return pointer.hoveredCell;
}

export function drawCloudLayer(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pointer: PointerVisualState,
  boardRect: BoardRect,
  cloudPeekRadius: number,
): void {
  const { rows, cols } = state.board.dims;
  const { cellSize } = boardRect;
  const peekCursor = resolveCloudPeekCursor(state, pointer);
  let peekingAny = false;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cloud = getCloudAt(state.hazards, { row: r, col: c });
      if (!cloud) continue;
      const peeked = isCellPeekedByCursor({ row: r, col: c }, peekCursor, cloudPeekRadius);
      if (peeked) peekingAny = true;

      const { x, y } = cellTopLeft(boardRect, r, c);
      const cx = x + cellSize * 0.5;
      const cy = y + cellSize * 0.5;

      ctx.save();
      if (peeked) {
        // Revealed state: translucent cloud edge halo so orb & poison underneath stay crystal clear.
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, cellSize - 8, cellSize - 8, 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.72;
      } else {
        // Fully opaque soft gray-white cloud puff masking orb and underlying poison completely.
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cellSize - 2, cellSize - 2, 12);
        ctx.fill();

        const puffGrad = ctx.createRadialGradient(
          cx - cellSize * 0.14,
          cy - cellSize * 0.16,
          cellSize * 0.08,
          cx,
          cy,
          cellSize * 0.56,
        );
        puffGrad.addColorStop(0, '#f8fafc');
        puffGrad.addColorStop(0.65, '#cbd5e1');
        puffGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = puffGrad;

        ctx.beginPath();
        ctx.arc(cx - cellSize * 0.2, cy + cellSize * 0.04, cellSize * 0.26, 0, Math.PI * 2);
        ctx.arc(cx + cellSize * 0.2, cy + cellSize * 0.06, cellSize * 0.24, 0, Math.PI * 2);
        ctx.arc(cx, cy - cellSize * 0.1, cellSize * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, cellSize - 4, cellSize - 4, 12);
        ctx.stroke();
      }

      // Small remaining turns tag (top-right corner)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(x + cellSize - 19, y + 4, 15, 15, 4);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cloud.remainingTurns), x + cellSize - 11.5, y + 11.5);
      ctx.restore();
    }
  }

  // Subtle 3x3 flashlight perimeter when actively revealing cloud cells.
  if (peekingAny && peekCursor) {
    const minRow = Math.max(0, peekCursor.row - cloudPeekRadius);
    const maxRow = Math.min(rows - 1, peekCursor.row + cloudPeekRadius);
    const minCol = Math.max(0, peekCursor.col - cloudPeekRadius);
    const maxCol = Math.min(cols - 1, peekCursor.col + cloudPeekRadius);
    const fx = boardRect.x + minCol * cellSize;
    const fy = boardRect.y + minRow * cellSize;
    const fw = (maxCol - minCol + 1) * cellSize;
    const fh = (maxRow - minRow + 1) * cellSize;

    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(fx + 2, fy + 2, fw - 4, fh - 4, 10);
    ctx.stroke();
    ctx.restore();
  }
}

const TELEGRAPH_STYLE: Readonly<
  Record<
    HazardSpec['kind'],
    { readonly stroke: string; readonly fill: string; readonly icon: string }
  >
> = {
  lock: {
    stroke: 'rgba(148, 163, 184, 0.85)',
    fill: 'rgba(100, 116, 139, 0.14)',
    icon: '🔒',
  },
  dark: {
    stroke: 'rgba(167, 139, 250, 0.85)',
    fill: 'rgba(109, 40, 217, 0.14)',
    icon: '●',
  },
  cloud: {
    stroke: 'rgba(226, 232, 240, 0.8)',
    fill: 'rgba(203, 213, 225, 0.12)',
    icon: '☁',
  },
  poison: {
    stroke: 'rgba(163, 230, 53, 0.82)',
    fill: 'rgba(132, 204, 22, 0.13)',
    icon: '☠',
  },
};

export function drawTelegraphLayer(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  boardRect: BoardRect,
): void {
  if (state.telegraphedHazards.length === 0) return;
  const { cellSize } = boardRect;

  for (const tg of state.telegraphedHazards) {
    const meta = TELEGRAPH_STYLE[tg.hazard.kind];
    for (const coord of tg.hazard.coords) {
      if (
        coord.row < 0 ||
        coord.row >= state.board.dims.rows ||
        coord.col < 0 ||
        coord.col >= state.board.dims.cols
      ) {
        continue;
      }
      const { x, y } = cellTopLeft(boardRect, coord.row, coord.col);

      ctx.save();
      // Desaturated dashed outline + tiny corner badge: visually distinct from solid active hazards.
      ctx.fillStyle = meta.fill;
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, cellSize - 10, cellSize - 10, 8);
      ctx.fill();

      ctx.strokeStyle = meta.stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, cellSize - 10, cellSize - 10, 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny corner mini-badge with next-turn preview icon
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 6, 18, 16, 4);
      ctx.fill();
      ctx.fillStyle = meta.stroke;
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.icon, x + 15, y + 14.5);
      ctx.restore();
    }
  }
}
