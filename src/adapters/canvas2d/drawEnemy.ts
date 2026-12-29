import type { GameState } from '../../domain/types';
import { ORB_PALETTES } from './drawOrbs';

export interface EnemyDrawParams {
  readonly cx: number;
  readonly cy: number;
  readonly elapsedSec: number;
  readonly hitFlash: number;
  readonly shake: number;
  readonly recoil: number;
}

function drawGimmickAuras(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  elapsedSec: number,
): void {
  const { enemy } = state;
  if (enemy.hp <= 0) return;

  if (enemy.delayTurns > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 114, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const gimmick of enemy.gimmicks) {
    if (gimmick.kind === 'DAMAGE_VOID') {
      // Rotating hexagonal barrier signifying damage void threshold.
      ctx.save();
      ctx.rotate(elapsedSec * 0.35);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i;
        const px = Math.cos(angle) * 96;
        const py = Math.sin(angle) * 96;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else if (gimmick.kind === 'COMBO_ABSORB' && gimmick.remainingTurns > 0) {
      ctx.save();
      ctx.rotate(-elapsedSec * 0.8);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 104, 0, Math.PI * 1.25);
      ctx.stroke();
      ctx.restore();
    } else if (gimmick.kind === 'ATTRIBUTE_ABSORB' && gimmick.remainingTurns > 0) {
      const palette = ORB_PALETTES[gimmick.attr];
      const pulse = 0.45 + 0.25 * Math.sin(elapsedSec * 4.5);
      ctx.save();
      ctx.strokeStyle = palette.base;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (gimmick.kind === 'RESOLVE') {
      const armed = enemy.hp >= Math.ceil(enemy.maxHp * gimmick.minHpRatio);
      if (armed) {
        ctx.save();
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 88, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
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

  const palette = ORB_PALETTES[state.enemy.attr];
  const telegraph = state.enemy.turnCounter === 1 && state.enemy.hp > 0;
  const strokeColor = telegraph ? '#fca5a5' : '#0b0f19';

  drawGimmickAuras(ctx, state, elapsedSec);

  // Floating side stone pauldrons (light ambient motion)
  const wingBob = Math.sin(elapsedSec * 3.1 + 1.2) * 7;
  ctx.fillStyle = palette.dark;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(-94, -22 + wingBob, 32, 54, 10);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(62, -22 - wingBob, 32, 54, 10);
  ctx.fill();
  ctx.stroke();

  // Main guardian body tinted by attribute
  const bodyGrad = ctx.createLinearGradient(-56, -72, 56, 72);
  bodyGrad.addColorStop(0, '#64748b');
  bodyGrad.addColorStop(0.5, palette.dark);
  bodyGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-56, -68, 112, 136, 26);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Inner rune plate
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-38, -42, 76, 48, 12);
  ctx.fill();

  // Eyes facing RIGHT toward the puzzle board (matches left-enemy/right-board layout)
  const eyeColor = hitFlash > 0 ? '#fef08a' : telegraph ? '#ff4d4f' : palette.light;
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
  ctx.fillStyle = telegraph ? '#ef4444' : palette.base;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = palette.light;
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

  const delayed = state.enemy.delayTurns > 0;
  const telegraph = !delayed && state.enemy.turnCounter === 1 && state.enemy.hp > 0;
  const motionSec = delayed ? elapsedSec * 0.15 : elapsedSec;
  const breath = Math.sin(motionSec * (telegraph ? 5.2 : 2.6)) * (delayed ? 1.5 : 5);
  const scaleX = 1 + recoil * 0.14 - Math.sin(motionSec * 2.6) * 0.025;
  const scaleY = 1 - recoil * 0.12 + Math.sin(motionSec * 2.6) * 0.025;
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

  drawEnemyBody(ctx, 0, 0, state, motionSec, hitFlash, 1);
  ctx.restore();
}
