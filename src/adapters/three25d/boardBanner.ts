import * as THREE from 'three';
import { activeTimeScaleFactor } from '../../domain/resolution';
import type { GameState } from '../../domain/types';

/**
 * Compact cached status strip above the 3D board so phase/timer text updates
 * inside the WebGL canvas without touching the DOM during sprint.
 */
export class BoardBanner3D {
  readonly sprite: THREE.Sprite;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly texture: THREE.CanvasTexture;
  private lastKey = '';

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 768;
    this.canvas.height = 56;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthTest: false,
    });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.renderOrder = 25;
  }

  update(state: GameState, boardWidthPx: number, centerWorldX: number, topWorldY: number): void {
    let statusText = '드롭을 클릭해 잡으세요 (첫 변경 전 타이머 정지)';
    let color = '#cbd5e1';

    if (state.phase.kind === 'HOLDING') {
      statusText = '관찰 중 — 이동·회전·변환 시 타이머 시작';
      color = '#a5b4fc';
    } else if (state.phase.kind === 'MOVING') {
      const sec = (state.phase.remainingMs / 1000).toFixed(1);
      const slow = activeTimeScaleFactor(state.activeBuffs) < 1 ? ' [슬로우]' : '';
      statusText = state.phase.isHovering
        ? `위상 부유 중 (${state.phase.hoverGauge}/${state.phase.maxHoverGauge}) · 남은 시간 ${sec}s`
        : `질주 중${slow} · 남은 시간 ${sec}s · 이동 ${state.phase.swapCount}회`;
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

    const rightText =
      state.pendingBonusTimeMs > 0
        ? `TURN ${state.turnNumber} · +${(state.pendingBonusTimeMs / 1000).toFixed(1)}s`
        : `TURN ${state.turnNumber}`;
    const key = `${statusText}|${color}|${rightText}`;
    if (key !== this.lastKey && this.ctx) {
      this.lastKey = key;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.fillText(statusText, 6, 30);
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText(rightText, this.canvas.width - 6, 30);
      this.texture.needsUpdate = true;
    }

    const h = boardWidthPx * (this.canvas.height / this.canvas.width);
    this.sprite.scale.set(boardWidthPx, h, 1);
    this.sprite.position.set(centerWorldX, topWorldY + h * 0.65, 160);
  }

  dispose(): void {
    this.texture.dispose();
    this.sprite.material.dispose();
  }
}
