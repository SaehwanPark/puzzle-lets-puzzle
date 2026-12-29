import type { ProvisionalConfig } from '../../config/provisional';
import type { DomainEvent, GameState, GrabMode, SpeechTone } from '../../domain/types';

export interface OverlayCallbacks {
  onToggleGrabMode(mode: GrabMode): void;
  onToggleMute(): void;
  onRestart(): void;
  onTriggerSkill(slotIndex: number): void;
}

const SPEECH_LINES: Readonly<
  Record<string, (e?: { comboCount?: number; amount?: number }) => string>
> = {
  intro: () => '어서 와! 오른쪽 보드를 굴려 날 쳐보라고!',
  hit: (e) => `${e?.comboCount ?? 1}콤보? 꽤 따끔한데!`,
  bigCombo: (e) => `으악! ${e?.comboCount ?? 4}콤보 멜로디는 반칙이야!`,
  miss: () => '어라? 매칭이 하나도 없네!',
  skill: () => '잠깐, 그 키보드 스킬은 뭐야?!',
  telegraph: () => '다음 턴에 강하게 칠 거다! 준비해!',
  attack: (e) => `받아라! -${e?.amount ?? 0}!`,
  victory: () => '완패다… 손맛 좀 봤어?',
};

/**
 * Event-driven DOM overlay (never updated per-frame during sprint phase).
 */
export class DomOverlay {
  readonly canvas: HTMLCanvasElement;
  private readonly root: HTMLElement;
  private readonly speechEl: HTMLDivElement;
  private readonly enemyNameEl: HTMLSpanElement;
  private readonly enemyTurnBadgeEl: HTMLSpanElement;
  private readonly enemyHpFillEl: HTMLDivElement;
  private readonly enemyHpTextEl: HTMLSpanElement;
  private readonly playerHpFillEl: HTMLDivElement;
  private readonly playerHpTextEl: HTMLSpanElement;
  private readonly skillButtons: HTMLButtonElement[] = [];
  private readonly grabToggleBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly bannerTitleEl: HTMLDivElement;
  private readonly bannerSubEl: HTMLDivElement;

  private lastGrabMode: GrabMode;
  private lastMuted = false;

  constructor(container: HTMLElement, config: ProvisionalConfig, callbacks: OverlayCallbacks) {
    this.root = container;
    this.lastGrabMode = config.defaultGrabMode;

    const rotateLabel =
      config.keyBindings.rotate === 'RightClick' ? '우클릭' : config.keyBindings.rotate;

    this.root.innerHTML = `
      <header class="topbar">
        <div class="topbar-title">
          <strong>퍼즐좋아퍼즐</strong>
          <span class="badge-provisional">Slice 1 · PROVISIONAL</span>
        </div>
        <div class="topbar-controls">
          <span class="key-chip"><kbd>좌클릭</kbd> 잡기/놓기</span>
          <span class="key-chip"><kbd>${rotateLabel}</kbd> 2×2 회전</span>
          <span class="key-chip"><kbd>${config.keyBindings.diagonalLock}</kbd> 대각선</span>
          <span class="key-chip"><kbd>${config.keyBindings.phaseHover}</kbd> 부유</span>
          <button type="button" class="ctrl-btn" data-role="grab-mode"></button>
          <button type="button" class="ctrl-btn" data-role="mute">소리 ON</button>
          <button type="button" class="ctrl-btn" data-role="restart">재시작</button>
        </div>
      </header>
      <main class="stage-wrap">
        <canvas class="stage-canvas" data-role="stage"></canvas>

        <section class="left-hud">
          <div class="enemy-header">
            <div class="enemy-meta">
              <span class="enemy-name" data-role="enemy-name"></span>
              <span class="turn-badge" data-role="enemy-turn"></span>
            </div>
            <div class="hp-bar enemy-hp">
              <div class="hp-fill" data-role="enemy-hp-fill"></div>
              <span class="hp-text" data-role="enemy-hp-text"></span>
            </div>
          </div>

          <div class="speech-bubble tone-normal" data-role="speech"></div>

          <div class="party-dock">
            <div class="player-hp-row">
              <span class="player-label">HP</span>
              <div class="hp-bar player-hp">
                <div class="hp-fill" data-role="player-hp-fill"></div>
                <span class="hp-text" data-role="player-hp-text"></span>
              </div>
            </div>
            <div class="skill-row" data-role="skill-row"></div>
          </div>
        </section>

        <div class="end-banner hidden" data-role="end-banner">
          <div class="end-banner-title" data-role="end-banner-title"></div>
          <div class="end-banner-sub" data-role="end-banner-sub"></div>
          <button type="button" class="ctrl-btn primary" data-role="banner-restart">새 보드로 다시 플레이</button>
        </div>
      </main>
    `;

    this.canvas = this.mustQuery<HTMLCanvasElement>('[data-role="stage"]');
    this.speechEl = this.mustQuery<HTMLDivElement>('[data-role="speech"]');
    this.enemyNameEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-name"]');
    this.enemyTurnBadgeEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-turn"]');
    this.enemyHpFillEl = this.mustQuery<HTMLDivElement>('[data-role="enemy-hp-fill"]');
    this.enemyHpTextEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-hp-text"]');
    this.playerHpFillEl = this.mustQuery<HTMLDivElement>('[data-role="player-hp-fill"]');
    this.playerHpTextEl = this.mustQuery<HTMLSpanElement>('[data-role="player-hp-text"]');
    this.grabToggleBtn = this.mustQuery<HTMLButtonElement>('[data-role="grab-mode"]');
    this.muteBtn = this.mustQuery<HTMLButtonElement>('[data-role="mute"]');
    this.bannerEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner"]');
    this.bannerTitleEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner-title"]');
    this.bannerSubEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner-sub"]');

    const skillRow = this.mustQuery<HTMLDivElement>('[data-role="skill-row"]');
    for (const skill of config.skills) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skill-card attr-${skill.color}`;
      btn.innerHTML = `
        <kbd>${skill.keyLabel}</kbd>
        <span class="skill-label">${skill.shortLabel}</span>
        <span class="skill-cd" data-role="cd"></span>
      `;
      btn.addEventListener('click', () => callbacks.onTriggerSkill(skill.slotIndex));
      skillRow.appendChild(btn);
      this.skillButtons.push(btn);
    }

    this.grabToggleBtn.addEventListener('click', () => {
      const next: GrabMode = this.lastGrabMode === 'toggle' ? 'hold' : 'toggle';
      this.setGrabMode(next);
      callbacks.onToggleGrabMode(next);
    });
    this.muteBtn.addEventListener('click', () => callbacks.onToggleMute());
    this.mustQuery<HTMLButtonElement>('[data-role="restart"]').addEventListener('click', () =>
      callbacks.onRestart(),
    );
    this.mustQuery<HTMLButtonElement>('[data-role="banner-restart"]').addEventListener(
      'click',
      () => callbacks.onRestart(),
    );

    this.setGrabMode(config.defaultGrabMode);
    this.setSpeech('normal', SPEECH_LINES['intro']?.() ?? '');
  }

  private mustQuery<T extends Element>(selector: string): T {
    const el = this.root.querySelector<T>(selector);
    if (!el) throw new Error(`Missing required DOM node: ${selector}`);
    return el;
  }

  setGrabMode(mode: GrabMode): void {
    this.lastGrabMode = mode;
    this.grabToggleBtn.textContent = mode === 'toggle' ? '잡기: 클릭 토글' : '잡기: 드래그 홀드';
  }

  setMuted(muted: boolean): void {
    this.lastMuted = muted;
    this.muteBtn.textContent = this.lastMuted ? '소리 OFF' : '소리 ON';
    this.muteBtn.classList.toggle('is-muted', muted);
  }

  private setSpeech(tone: SpeechTone, text: string): void {
    this.speechEl.className = `speech-bubble tone-${tone}`;
    this.speechEl.textContent = text;
  }

  syncState(state: GameState): void {
    this.enemyNameEl.textContent = state.enemy.name;
    this.enemyTurnBadgeEl.textContent = `턴 ${state.enemy.turnCounter}`;
    this.enemyTurnBadgeEl.classList.toggle('urgent', state.enemy.turnCounter === 1);

    const enemyPct = Math.max(0, Math.min(100, (state.enemy.hp / state.enemy.maxHp) * 100));
    this.enemyHpFillEl.style.width = `${enemyPct}%`;
    this.enemyHpTextEl.textContent = `${state.enemy.hp} / ${state.enemy.maxHp}`;

    const playerPct = Math.max(0, Math.min(100, (state.player.hp / state.player.maxHp) * 100));
    this.playerHpFillEl.style.width = `${playerPct}%`;
    this.playerHpTextEl.textContent = `${state.player.hp} / ${state.player.maxHp}`;

    for (const sState of state.skills) {
      const btn = this.skillButtons[sState.slotIndex];
      if (!btn) continue;
      const onCd = sState.remainingCooldown > 0;
      btn.disabled = onCd || state.phase.kind === 'VICTORY' || state.phase.kind === 'DEFEAT';
      btn.classList.toggle('on-cooldown', onCd);
      const cdEl = btn.querySelector<HTMLSpanElement>('[data-role="cd"]');
      if (cdEl) {
        cdEl.textContent = onCd ? `${sState.remainingCooldown}턴` : '준비';
      }
    }

    if (state.phase.kind === 'VICTORY') {
      this.bannerEl.classList.remove('hidden');
      this.bannerTitleEl.textContent = '더미 격파!';
      this.bannerSubEl.textContent = `총 ${state.turnNumber}턴 · 마지막 ${state.lastComboCount}콤보 / ${state.lastDamageDealt} 대미지`;
    } else if (state.phase.kind === 'DEFEAT') {
      this.bannerEl.classList.remove('hidden');
      this.bannerTitleEl.textContent = '체력이 모두 소진되었습니다';
      this.bannerSubEl.textContent = `${state.turnNumber}턴 만에 종료`;
    } else {
      this.bannerEl.classList.add('hidden');
    }
  }

  onEvents(events: readonly DomainEvent[]): void {
    for (const e of events) {
      if (e.type === 'ENEMY_SPEECH') {
        const lineFn = SPEECH_LINES[e.textKey];
        const detail: { comboCount?: number; amount?: number } = {};
        if (e.comboCount !== undefined) detail.comboCount = e.comboCount;
        if (e.amount !== undefined) detail.amount = e.amount;
        const text = lineFn ? lineFn(detail) : e.textKey;
        this.setSpeech(e.tone, text);
      }
    }
  }
}
