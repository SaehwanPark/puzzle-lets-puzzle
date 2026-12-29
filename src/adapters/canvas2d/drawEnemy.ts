import type { GameState } from '../../domain/types';

export interface EnemyDrawParams {
  readonly cx: number;
  readonly cy: number;
  readonly elapsedSec: number;
  readonly hitFlash: number;
  readonly shake: number;
  readonly recoil: number;
}

function drawEnemyBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: GameState,
  elapsedSec: number,
  hitFlash: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  const telegraph = state.enemy.turnCounter === 1 && state.enemy.hp > 0;
  const strokeColor = telegraph ? '#fca5a5' : '#0b0f19';

  // Floating side stone pauldrons (light ambient motion)
  const wingBob = Math.sin(elapsedSec * 3.1 + 1.2) * 7;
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
  const eyeColor = hitFlash > 0 ? '#fef08a' : telegraph ? '#ff4d4f' : '#38bdf8';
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
  if (hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.85, hitFlash * 3.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-56, -68, 112, 136, 26);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLeftBattlefield(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  params: EnemyDrawParams,
): void {
  const { cx, cy, elapsedSec, hitFlash, shake, recoil } = params;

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
    drawEnemyBody(ctx, cx, cy, state, elapsedSec, hitFlash, 0.82);
    ctx.restore();
    return;
  }

  const telegraph = state.enemy.turnCounter === 1 && state.enemy.hp > 0;
  const breath = Math.sin(elapsedSec * (telegraph ? 5.2 : 2.6)) * 5;
  const scaleX = 1 + recoil * 0.14 - Math.sin(elapsedSec * 2.6) * 0.025;
  const scaleY = 1 - recoil * 0.12 + Math.sin(elapsedSec * 2.6) * 0.025;
  const shakeX = shake > 0 ? Math.sin(elapsedSec * 65) * 8 * shake : 0;

  ctx.save();
  ctx.translate(cx + shakeX - recoil * 14, cy + breath);
  ctx.scale(scaleX, scaleY);

  if (telegraph) {
    const pulse = 0.35 + 0.3 * Math.sin(elapsedSec * 8);
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.45})`;
    ctx.fill();
  }

  drawEnemyBody(ctx, 0, 0, state, elapsedSec, hitFlash, 1);
  ctx.restore();
}
