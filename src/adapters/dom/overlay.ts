import type { ProvisionalConfig } from '../../config/provisional';
import { resolveActiveLeader } from '../../domain/leader';
import {
  activeShieldReduction,
  hasBypassAbsorb,
  hasHazardPause,
  resolveActiveParty,
} from '../../domain/resolution';
import type { FloorDef, RunPhase } from '../../domain/run/run-types';
import type {
  Attribute,
  DomainEvent,
  EnemyGimmick,
  GameState,
  GrabMode,
  LeaderEvaluation,
  PartyUnit,
  SpeechTone,
  UnitCountupSnapshot,
} from '../../domain/types';
import type { AppMode, OverlayCallbacks } from '../../ports/overlay';
import type { RunScenarioBookmark } from '../../sim/run/run-policy-types';
import type { VulnerableScenarioEntry } from '../../sim/types';

export type { OverlayCallbacks };

const ATTR_LABEL: Readonly<Record<Attribute, string>> = {
  fire: '불',
  water: '물',
  wood: '목',
  light: '빛',
  dark: '암',
};

const SPEECH_LINES: Readonly<
  Record<string, (e?: { comboCount?: number; amount?: number }) => string>
> = {
  intro: () => '어서 와! 오른쪽 보드를 굴려 날 쳐보라고!',
  hit: (e) => `${e?.comboCount ?? 1}콤보? 꽤 따끔한데!`,
  bigCombo: (e) => `으악! ${e?.comboCount ?? 4}콤보 멜로디는 반칙이야!`,
  miss: () => '어라? 매칭이 하나도 없네!',
  skill: () => '잠깐, 그 키보드 스킬은 뭐야?!',
  voidPierced: () => '내 무효 방벽이 뚫렸어?!',
  voided: () => '흠, 무효 기준을 넘겨봤자 소용없지!',
  absorbed: (e) => `맛있군! +${e?.amount ?? 0} 흡수했다!`,
  resolve: () => '아직 안 쓰러진다! 근성으로 버텼다!',
  telegraph: () => '다음 턴에 강하게 칠 거다! 준비해!',
  hazardTelegraph: () => '다음 턴에 보드를 어지럽혀 주마!',
  lockBroken: () => '잠금을 힘으로 비틀어 깨다니?!',
  locksClearedByL: () => 'L자로 봉인이 전부 풀렸어?!',
  darkCleansedByCross: () => '십자 빛에 어둠이 걷히다니!',
  tapeBlocked: () => '테이프로 막힌 칸은 잡을 수 없어!',
  wireZapped: () => '찌릿! 전선엔 조심하라고!',
  enemyDelayed: () => '으윽… 시간이 멈춰버렸어!',
  hazardPaused: () => '방해 장치가 얼어붙었어?!',
  attack: (e) => `받아라! -${e?.amount ?? 0}!`,
  victory: () => '완패다… 손맛 좀 봤어?',
};

const TELEGRAPH_CHIP_META: Readonly<
  Record<
    'lock' | 'dark' | 'cloud' | 'poison' | 'tape' | 'wire',
    { readonly label: string; readonly tooltip: string; readonly className: string }
  >
> = {
  lock: {
    label: '다음: 잠금',
    tooltip: '다음 턴에 점선 칸 드롭 잠금 · 우클릭 2×2 회전 2회 또는 L자로 해제',
    className: 'gimmick-telegraph-lock',
  },
  dark: {
    label: '다음: 초암흑',
    tooltip: '다음 턴에 점선 칸 드롭 암흑 · 십자 매칭으로 정화',
    className: 'gimmick-telegraph-dark',
  },
  cloud: {
    label: '다음: 구름',
    tooltip: '다음 턴에 점선 구역 구름 생성 · 커서 주변 3×3으로 투시',
    className: 'gimmick-telegraph-cloud',
  },
  poison: {
    label: '다음: 독',
    tooltip: '다음 턴에 점선 칸 독 바닥 생성 · Space 부유 회피 또는 붓질 정화',
    className: 'gimmick-telegraph-poison',
  },
  tape: {
    label: '다음: 테이프',
    tooltip: '다음 턴에 점선 칸 조작불가 테이프 · Space 홀드 부유로 통과',
    className: 'gimmick-telegraph-tape',
  },
  wire: {
    label: '다음: 전선',
    tooltip: '다음 턴에 점선 경계 고압 전선 · Space 부유 통과 또는 대각선 끝점 스침',
    className: 'gimmick-telegraph-wire',
  },
};

interface GimmickBadgeMeta {
  readonly className: string;
  readonly label: string;
  readonly tooltip: string;
}

function formatGimmickBadge(gimmick: EnemyGimmick): GimmickBadgeMeta {
  switch (gimmick.kind) {
    case 'COMBO_ABSORB':
      return {
        className: 'gimmick-combo',
        label: `${gimmick.threshold}C↓ 흡수 ${gimmick.remainingTurns}T`,
        tooltip: `${gimmick.threshold + 1}콤보 이상 달성 또는 [E] 흡수 무효 스킬로 돌파`,
      };
    case 'DAMAGE_VOID':
      return {
        className: 'gimmick-void',
        label: `${gimmick.threshold}↑ 무효${gimmick.remainingTurns !== null ? ` ${gimmick.remainingTurns}T` : ''}`,
        tooltip: `3×3 정사각형으로 해당 속성 관통 또는 ${gimmick.threshold} 미만으로 타격`,
      };
    case 'ATTRIBUTE_ABSORB':
      return {
        className: `gimmick-attr attr-${gimmick.attr}`,
        label: `${ATTR_LABEL[gimmick.attr]} 흡수 ${gimmick.remainingTurns}T`,
        tooltip: `${ATTR_LABEL[gimmick.attr]} 속성 회피, 턴 대기, 또는 [E] 흡수 무효로 돌파`,
      };
    case 'RESOLVE': {
      const pct = Math.round(gimmick.minHpRatio * 100);
      return {
        className: 'gimmick-resolve',
        label: `근성 ${pct}%`,
        tooltip: `HP ${pct}% 이상에서 1로 버팀 · 세로 회복 1줄(추가타)로 마무리`,
      };
    }
  }
}

function formatLeaderTriggerBadge(ev: LeaderEvaluation): {
  readonly className: string;
  readonly label: string;
} | null {
  if (ev.triggeredTier === 'none') {
    return null;
  }
  const prefix = ev.triggeredTier === 'full' ? '리더' : '저점';
  const parts = [`${prefix} ×${ev.atkMultiplier}`];
  if (ev.bonusCombos > 0) parts.push(`+${ev.bonusCombos}C`);
  if (ev.damageReductionRate > 0) parts.push(`-${Math.round(ev.damageReductionRate * 100)}%`);
  return {
    className: ev.triggeredTier === 'full' ? 'leader-badge-full' : 'leader-badge-floor',
    label: parts.join(' '),
  };
}

/**
 * Event-driven DOM overlay (never updated per-frame during sprint phase).
 */
export class DomOverlay {
  readonly canvas: HTMLCanvasElement;
  readonly stageWrapEl: HTMLElement;
  private readonly root: HTMLElement;
  private readonly config: ProvisionalConfig;
  private readonly modeRunBtn: HTMLButtonElement;
  private readonly modeSandboxBtn: HTMLButtonElement;
  private readonly sandboxBarEl: HTMLDivElement;
  private readonly runBarEl: HTMLDivElement;
  private readonly runFloorBarEl: HTMLDivElement;
  private readonly weakRunSelectEl: HTMLSelectElement;
  private readonly leftHudEl: HTMLElement;
  private readonly controlLegendEl: HTMLDivElement;
  private readonly speechEl: HTMLDivElement;
  private readonly enemyAttrEl: HTMLSpanElement;
  private readonly enemyNameEl: HTMLSpanElement;
  private readonly enemyTurnBadgeEl: HTMLSpanElement;
  private readonly enemyHpFillEl: HTMLDivElement;
  private readonly enemyHpTextEl: HTMLSpanElement;
  private readonly resolvePinEl: HTMLDivElement;
  private readonly gimmickRowEl: HTMLDivElement;
  private readonly partyBuffRowEl: HTMLDivElement;
  private readonly leaderSummaryEl: HTMLDivElement;
  private readonly playerHpFillEl: HTMLDivElement;
  private readonly playerHpTextEl: HTMLSpanElement;
  private readonly skillRowEl: HTMLDivElement;
  private readonly callbacks: OverlayCallbacks;
  private readonly skillButtons: HTMLButtonElement[] = [];
  private readonly leaderButtons: HTMLButtonElement[] = [];
  private readonly leaderBadgeEls: HTMLDivElement[] = [];
  private readonly countupEls: HTMLDivElement[] = [];
  private readonly presetButtons = new Map<string, HTMLButtonElement>();
  private readonly partyPresetButtons = new Map<string, HTMLButtonElement>();
  private readonly grabToggleBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly scenarioSelectEl: HTMLSelectElement;
  private readonly bannerEl: HTMLDivElement;
  private readonly bannerTitleEl: HTMLDivElement;
  private readonly bannerSubEl: HTMLDivElement;

  private lastGrabMode: GrabMode;
  private lastMuted = false;
  private lastPartySignature = '';
  private currentMode: AppMode = 'run';

  constructor(
    container: HTMLElement,
    config: ProvisionalConfig,
    vulnerableScenarios: readonly VulnerableScenarioEntry[],
    weakRunBookmarks: readonly RunScenarioBookmark[],
    callbacks: OverlayCallbacks,
  ) {
    this.root = container;
    this.config = config;
    this.callbacks = callbacks;
    this.lastGrabMode = config.defaultGrabMode;

    const rotateLabel =
      config.keyBindings.rotate === 'RightClick' ? '우클릭' : config.keyBindings.rotate;

    this.root.innerHTML = `
      <header class="topbar">
        <div class="topbar-title">
          <strong>퍼즐좋아퍼즐</strong>
          <span class="badge-provisional">Slice 3b-2 · PROVISIONAL</span>
          <div class="mode-switch" role="group" aria-label="게임 모드 전환">
            <button type="button" class="mode-btn is-active" data-role="mode-run">런 모드</button>
            <button type="button" class="mode-btn" data-role="mode-sandbox">샌드박스</button>
          </div>
        </div>
        <div class="topbar-presets" data-role="sandbox-bar">
          <div class="preset-bar" data-role="preset-bar" aria-label="테스트용 적 프리셋"></div>
          <span class="preset-divider" aria-hidden="true"></span>
          <div class="preset-bar party-preset-bar" data-role="party-preset-bar" aria-label="테스트용 파티 프리셋">
            <span class="preset-group-label">파티</span>
          </div>
          <span class="preset-divider" aria-hidden="true"></span>
          <select class="scenario-select" data-role="vulnerable-loader" aria-label="취약 조합 로드" title="npm run sim:balance에서 발견된 취약/실패 시나리오를 바로 불러옵니다">
            <option value="">취약 조합 로드…</option>
          </select>
        </div>
        <div class="run-bar" data-role="run-bar">
          <div class="run-floor-bar" data-role="run-floor-bar" aria-label="5층 미니 타워 진행도"></div>
          <select class="scenario-select run-bookmark-select" data-role="weak-run-loader" aria-label="취약 런 로드" title="npm run sim:run에서 추출된 취약 런 북마크를 결정론적 의도 리플레이로 해당 층 SCOUT까지 불러옵니다">
            <option value="">취약 런 로드…</option>
          </select>
        </div>
        <div class="topbar-controls">
          <button type="button" class="ctrl-btn" data-role="grab-mode"></button>
          <button type="button" class="ctrl-btn" data-role="mute">소리 ON</button>
          <button type="button" class="ctrl-btn" data-role="restart">재시작</button>
        </div>
      </header>
      <main class="stage-wrap" data-role="stage-wrap">
        <canvas class="stage-canvas" data-role="stage"></canvas>

        <section class="left-hud" data-role="left-hud">
          <div class="enemy-header">
            <div class="enemy-meta">
              <div class="enemy-title-group">
                <span class="attr-pill" data-role="enemy-attr"></span>
                <span class="enemy-name" data-role="enemy-name"></span>
              </div>
              <span class="turn-badge" data-role="enemy-turn"></span>
            </div>
            <div class="hp-bar enemy-hp">
              <div class="hp-fill" data-role="enemy-hp-fill"></div>
              <div class="resolve-pin hidden" data-role="resolve-pin" title="근성 발동 임계선"></div>
              <span class="hp-text" data-role="enemy-hp-text"></span>
            </div>
            <div class="gimmick-row" data-role="gimmick-row"></div>
          </div>

          <div class="speech-bubble tone-normal" data-role="speech"></div>

          <div class="party-dock">
            <div class="leader-summary-bar" data-role="leader-summary"></div>
            <div class="party-buff-row" data-role="party-buff-row"></div>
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

        <div class="control-legend" data-role="control-legend">
          <span class="key-chip"><kbd>좌클릭</kbd> 잡기/놓기</span>
          <span class="key-chip"><kbd>${rotateLabel}</kbd> 2×2 회전</span>
          <span class="key-chip"><kbd>${config.keyBindings.diagonalLock}</kbd> 대각선</span>
          <span class="key-chip"><kbd>${config.keyBindings.phaseHover}</kbd> 부유</span>
          <span class="key-chip"><kbd>Q/W/E/R</kbd> 실시간 스킬</span>
        </div>

        <div class="end-banner hidden" data-role="end-banner">
          <div class="end-banner-title" data-role="end-banner-title"></div>
          <div class="end-banner-sub" data-role="end-banner-sub"></div>
          <button type="button" class="ctrl-btn primary" data-role="banner-restart">새 보드로 다시 플레이</button>
        </div>
      </main>
    `;

    this.canvas = this.mustQuery<HTMLCanvasElement>('[data-role="stage"]');
    this.stageWrapEl = this.mustQuery<HTMLElement>('[data-role="stage-wrap"]');
    this.modeRunBtn = this.mustQuery<HTMLButtonElement>('[data-role="mode-run"]');
    this.modeSandboxBtn = this.mustQuery<HTMLButtonElement>('[data-role="mode-sandbox"]');
    this.sandboxBarEl = this.mustQuery<HTMLDivElement>('[data-role="sandbox-bar"]');
    this.runBarEl = this.mustQuery<HTMLDivElement>('[data-role="run-bar"]');
    this.runFloorBarEl = this.mustQuery<HTMLDivElement>('[data-role="run-floor-bar"]');
    this.weakRunSelectEl = this.mustQuery<HTMLSelectElement>('[data-role="weak-run-loader"]');
    this.leftHudEl = this.mustQuery<HTMLElement>('[data-role="left-hud"]');
    this.controlLegendEl = this.mustQuery<HTMLDivElement>('[data-role="control-legend"]');
    this.speechEl = this.mustQuery<HTMLDivElement>('[data-role="speech"]');
    this.enemyAttrEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-attr"]');
    this.enemyNameEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-name"]');
    this.enemyTurnBadgeEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-turn"]');
    this.enemyHpFillEl = this.mustQuery<HTMLDivElement>('[data-role="enemy-hp-fill"]');
    this.enemyHpTextEl = this.mustQuery<HTMLSpanElement>('[data-role="enemy-hp-text"]');
    this.resolvePinEl = this.mustQuery<HTMLDivElement>('[data-role="resolve-pin"]');
    this.gimmickRowEl = this.mustQuery<HTMLDivElement>('[data-role="gimmick-row"]');
    this.partyBuffRowEl = this.mustQuery<HTMLDivElement>('[data-role="party-buff-row"]');
    this.leaderSummaryEl = this.mustQuery<HTMLDivElement>('[data-role="leader-summary"]');
    this.playerHpFillEl = this.mustQuery<HTMLDivElement>('[data-role="player-hp-fill"]');
    this.playerHpTextEl = this.mustQuery<HTMLSpanElement>('[data-role="player-hp-text"]');
    this.grabToggleBtn = this.mustQuery<HTMLButtonElement>('[data-role="grab-mode"]');
    this.muteBtn = this.mustQuery<HTMLButtonElement>('[data-role="mute"]');
    this.scenarioSelectEl = this.mustQuery<HTMLSelectElement>('[data-role="vulnerable-loader"]');
    this.bannerEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner"]');
    this.bannerTitleEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner-title"]');
    this.bannerSubEl = this.mustQuery<HTMLDivElement>('[data-role="end-banner-sub"]');

    const presetBar = this.mustQuery<HTMLDivElement>('[data-role="preset-bar"]');
    for (const preset of config.enemyPresets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.title = `${preset.name} 프리셋으로 전환`;
      btn.addEventListener('click', () => callbacks.onSwitchPreset(preset.id));
      presetBar.appendChild(btn);
      this.presetButtons.set(preset.id, btn);
    }

    const partyPresetBar = this.mustQuery<HTMLDivElement>('[data-role="party-preset-bar"]');
    for (const partyPreset of config.partyPresets ?? []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn party-preset-btn';
      btn.textContent = partyPreset.label;
      btn.title = `${partyPreset.label} 테스트 파티 프리셋으로 전환`;
      btn.addEventListener('click', () => callbacks.onSwitchPartyPreset(partyPreset.id));
      partyPresetBar.appendChild(btn);
      this.partyPresetButtons.set(partyPreset.id, btn);
    }

    const scenarioMap = new Map<string, VulnerableScenarioEntry>();
    for (const entry of vulnerableScenarios) {
      scenarioMap.set(entry.scenarioId, entry);
      const opt = document.createElement('option');
      opt.value = entry.scenarioId;
      opt.textContent = `${entry.enemyPresetId} · ${entry.partyPresetId} · L${entry.leaderSlotIndex} (${entry.outcome})`;
      opt.title = `${entry.label} — ${entry.reason} (seed ${entry.seed})`;
      this.scenarioSelectEl.appendChild(opt);
    }
    if (vulnerableScenarios.length === 0) {
      this.scenarioSelectEl.disabled = true;
    }
    this.scenarioSelectEl.addEventListener('change', () => {
      const picked = scenarioMap.get(this.scenarioSelectEl.value);
      if (picked) {
        this.callbacks.onLoadVulnerableScenario(picked);
      }
    });

    const bookmarkMap = new Map<string, RunScenarioBookmark>();
    for (const bm of weakRunBookmarks) {
      bookmarkMap.set(bm.bookmarkId, bm);
      const opt = document.createElement('option');
      opt.value = bm.bookmarkId;
      opt.textContent = `${bm.runPolicyId} · ${bm.battleProfile} · ${bm.targetFloor}F`;
      opt.title = `${bm.label} — ${bm.reason}`;
      this.weakRunSelectEl.appendChild(opt);
    }
    if (weakRunBookmarks.length === 0) {
      this.weakRunSelectEl.disabled = true;
    }
    this.weakRunSelectEl.addEventListener('change', () => {
      const picked = bookmarkMap.get(this.weakRunSelectEl.value);
      if (picked) {
        this.callbacks.onLoadWeakRunBookmark(picked);
      }
    });

    this.skillRowEl = this.mustQuery<HTMLDivElement>('[data-role="skill-row"]');
    const initialPartyPresetId = config.defaultPartyPresetId ?? 'default';
    const initialUnits = resolveActiveParty(config, initialPartyPresetId);
    this.rebuildSkillCards(initialUnits, initialPartyPresetId);

    this.modeRunBtn.addEventListener('click', () => callbacks.onToggleMode('run'));
    this.modeSandboxBtn.addEventListener('click', () => callbacks.onToggleMode('sandbox'));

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

  private rebuildSkillCards(units: readonly PartyUnit[], signature: string): void {
    this.lastPartySignature = signature;
    this.skillRowEl.innerHTML = '';
    this.skillButtons.length = 0;
    this.leaderButtons.length = 0;
    this.leaderBadgeEls.length = 0;
    this.countupEls.length = 0;

    const policy = this.config.leaderPolicy;
    for (const unit of units) {
      const wrap = document.createElement('div');
      wrap.className = 'unit-slot';

      const popStack = document.createElement('div');
      popStack.className = 'slot-pop-stack';

      const leaderBadge = document.createElement('div');
      leaderBadge.className = 'leader-trigger-badge hidden';
      popStack.appendChild(leaderBadge);
      this.leaderBadgeEls.push(leaderBadge);

      const countup = document.createElement('div');
      countup.className = 'card-countup hidden';
      popStack.appendChild(countup);
      this.countupEls.push(countup);

      wrap.appendChild(popStack);

      const crownBtn = document.createElement('button');
      crownBtn.type = 'button';
      crownBtn.className = policy.kind === 'NONE' ? 'leader-crown-btn hidden' : 'leader-crown-btn';
      crownBtn.setAttribute('aria-label', `${unit.name} 리더 지정`);
      crownBtn.textContent = '♛';
      crownBtn.title = unit.leaderSkill
        ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`
        : '리더 스킬 없음';
      crownBtn.addEventListener('click', () => this.callbacks.onSelectLeader(unit.slotIndex));
      wrap.appendChild(crownBtn);
      this.leaderButtons.push(crownBtn);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skill-card attr-${unit.mainAttr}`;
      btn.title = `${unit.name} (${ATTR_LABEL[unit.mainAttr]}${unit.subAttr ? `/${ATTR_LABEL[unit.subAttr]}` : ''}) — ${unit.skill.description}`;
      const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
      btn.innerHTML = `
        <div class="attr-split-bar">
          <span class="split-main bg-${unit.mainAttr}"></span>
          ${subBar}
        </div>
        <div class="card-top-row">
          <kbd>${unit.skill.keyLabel}</kbd>
          <span class="skill-cd" data-role="cd"></span>
        </div>
        <span class="unit-name">${unit.name}</span>
        <span class="skill-label">${unit.skill.shortLabel}</span>
      `;
      btn.addEventListener('click', () => this.callbacks.onTriggerSkill(unit.slotIndex));
      wrap.appendChild(btn);
      this.skillRowEl.appendChild(wrap);
      this.skillButtons.push(btn);
    }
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

  clearSelectedScenario(): void {
    this.scenarioSelectEl.value = '';
  }

  clearSelectedWeakRun(): void {
    this.weakRunSelectEl.value = '';
  }

  setScenarioNotice(text: string): void {
    this.setSpeech('alert', `취약 조합 로드됨: ${text}`);
  }

  private setSpeech(tone: SpeechTone, text: string): void {
    this.speechEl.className = `speech-bubble tone-${tone}`;
    this.speechEl.textContent = text;
  }

  clearCountups(): void {
    for (const el of this.countupEls) {
      el.classList.add('hidden');
      el.classList.remove('pop');
      el.innerHTML = '';
    }
  }

  private applyCountup(snapshot: UnitCountupSnapshot): void {
    for (const entry of snapshot.units) {
      const el = this.countupEls[entry.slotIndex];
      if (!el) continue;
      if (entry.mainDamage <= 0 && entry.subDamage <= 0) {
        el.classList.add('hidden');
        continue;
      }
      el.classList.remove('hidden');
      const mainHtml =
        entry.mainDamage > 0
          ? `<span class="cu-main text-${entry.mainAttr}">${entry.mainDamage}</span>`
          : '';
      const subHtml =
        entry.subAttr && entry.subDamage > 0
          ? `<span class="cu-sub text-${entry.subAttr}">${entry.subDamage}</span>`
          : '';
      el.innerHTML = `${mainHtml}${subHtml}`;
      if (entry.contributed) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
    }
  }

  setMode(mode: AppMode): void {
    this.currentMode = mode;
    this.modeRunBtn.classList.toggle('is-active', mode === 'run');
    this.modeSandboxBtn.classList.toggle('is-active', mode === 'sandbox');
    this.sandboxBarEl.classList.toggle('hidden', mode === 'run');
    this.runBarEl.classList.toggle('hidden', mode !== 'run');
    if (mode === 'sandbox') {
      this.leftHudEl.classList.remove('hidden');
      this.controlLegendEl.classList.remove('hidden');
    }
  }

  setRunHudVisible(visible: boolean): void {
    if (this.currentMode !== 'run') return;
    this.leftHudEl.classList.toggle('hidden', !visible);
    this.controlLegendEl.classList.toggle('hidden', !visible);
    if (!visible) {
      this.bannerEl.classList.add('hidden');
    }
  }

  syncRunFloorBar(floors: readonly FloorDef[], currentFloorIndex: number, phase: RunPhase): void {
    const inReward = phase === 'DRAFT_REWARD' || phase === 'BONUS_REWARD';
    this.runFloorBarEl.innerHTML = floors
      .map((floor, idx) => {
        const isCleared =
          idx < currentFloorIndex ||
          phase === 'RUN_VICTORY' ||
          (idx === currentFloorIndex && inReward);
        const isCurrent = idx === currentFloorIndex && phase !== 'RUN_VICTORY' && !inReward;
        const marker = isCleared
          ? '✓'
          : floor.badge === 'boss'
            ? '♛'
            : floor.badge === 'mid_boss'
              ? '★'
              : '●';
        const cls = isCleared ? 'is-cleared' : isCurrent ? 'is-current' : '';
        return `<span class="floor-step ${cls}" title="${floor.floorNumber}F · ${floor.title}">${floor.floorNumber}F ${marker}</span>`;
      })
      .join('<span class="floor-step-sep">›</span>');
  }

  syncState(state: GameState, activePartyOverride?: readonly PartyUnit[]): void {
    const activeParty = activePartyOverride ?? resolveActiveParty(this.config, state.partyPresetId);
    const partySignature = activePartyOverride
      ? `run:${activeParty.map((u) => `${u.slotIndex}:${u.id}`).join('|')}`
      : `preset:${state.partyPresetId}`;
    if (this.lastPartySignature !== partySignature) {
      this.rebuildSkillCards(activeParty, partySignature);
    }

    for (const [id, btn] of this.presetButtons.entries()) {
      btn.classList.toggle('is-active', id === state.enemy.presetId);
    }
    for (const [id, btn] of this.partyPresetButtons.entries()) {
      btn.classList.toggle('is-active', id === state.partyPresetId);
    }

    const isDelayed = state.enemy.delayTurns > 0;
    const isHazardPaused = hasHazardPause(state.activeBuffs);

    this.enemyAttrEl.textContent = ATTR_LABEL[state.enemy.attr];
    this.enemyAttrEl.className = `attr-pill bg-${state.enemy.attr}`;
    this.enemyNameEl.textContent = state.enemy.name;
    this.enemyTurnBadgeEl.textContent = isDelayed
      ? `턴 ${state.enemy.turnCounter} (지연)`
      : `턴 ${state.enemy.turnCounter}`;
    this.enemyTurnBadgeEl.classList.toggle('delayed', isDelayed);
    this.enemyTurnBadgeEl.classList.toggle('urgent', !isDelayed && state.enemy.turnCounter === 1);

    const enemyPct = Math.max(0, Math.min(100, (state.enemy.hp / state.enemy.maxHp) * 100));
    this.enemyHpFillEl.style.width = `${enemyPct}%`;
    this.enemyHpTextEl.textContent = `${state.enemy.hp} / ${state.enemy.maxHp}`;

    // Resolve threshold pin on HP bar.
    const resolveGimmick = state.enemy.gimmicks.find((g) => g.kind === 'RESOLVE');
    if (resolveGimmick) {
      this.resolvePinEl.classList.remove('hidden');
      this.resolvePinEl.style.left = `${resolveGimmick.minHpRatio * 100}%`;
    } else {
      this.resolvePinEl.classList.add('hidden');
    }

    // Enemy gimmick badges (max 3 displayed) + delay badge + 1 next-turn board hazard telegraph chip.
    this.gimmickRowEl.innerHTML = '';
    if (isDelayed) {
      const delayBadge = document.createElement('span');
      delayBadge.className = 'gimmick-badge gimmick-delayed';
      delayBadge.textContent = `지연 ${state.enemy.delayTurns}T`;
      delayBadge.title = '적 공격 카운터와 보드 방해 예고 카운트다운이 정지됨';
      this.gimmickRowEl.appendChild(delayBadge);
    }
    for (const gimmick of state.enemy.gimmicks.slice(0, 3)) {
      const meta = formatGimmickBadge(gimmick);
      const badge = document.createElement('span');
      badge.className = `gimmick-badge ${meta.className}`;
      badge.textContent = meta.label;
      badge.title = meta.tooltip;
      this.gimmickRowEl.appendChild(badge);
    }
    const nextTelegraph = state.telegraphedHazards[0];
    if (nextTelegraph) {
      const meta = TELEGRAPH_CHIP_META[nextTelegraph.hazard.kind];
      const count =
        nextTelegraph.hazard.kind === 'wire'
          ? nextTelegraph.hazard.edges.length
          : nextTelegraph.hazard.coords.length;
      const unitLabel = nextTelegraph.hazard.kind === 'wire' ? '선' : '칸';
      const pauseSuffix = isDelayed || isHazardPaused ? ' · 정지' : '';
      const badge = document.createElement('span');
      badge.className = `gimmick-badge gimmick-telegraph ${meta.className}${pauseSuffix ? ' is-paused' : ''}`;
      badge.textContent = `${meta.label} ${count}${unitLabel}${pauseSuffix}`;
      badge.title = meta.tooltip;
      this.gimmickRowEl.appendChild(badge);
    }

    // Turn-scoped party buff badges (timed buffs stay inside Canvas to avoid sprint DOM churn).
    this.partyBuffRowEl.innerHTML = '';
    if (hasBypassAbsorb(state.activeBuffs)) {
      const chip = document.createElement('span');
      chip.className = 'party-buff-chip buff-bypass';
      chip.textContent = '흡수 무효 활성';
      this.partyBuffRowEl.appendChild(chip);
    }
    const pauseBuff = state.activeBuffs.find((b) => b.kind === 'HAZARD_PAUSE');
    if (pauseBuff && pauseBuff.remainingTurns > 0) {
      const chip = document.createElement('span');
      chip.className = 'party-buff-chip buff-hazard-pause';
      chip.textContent = `방해정지 ${pauseBuff.remainingTurns}T`;
      this.partyBuffRowEl.appendChild(chip);
    }
    const shieldRate = activeShieldReduction(state.activeBuffs, this.config.maxShieldReduction);
    if (shieldRate > 0) {
      const chip = document.createElement('span');
      chip.className = 'party-buff-chip buff-shield';
      chip.textContent = `방어막 -${Math.round(shieldRate * 100)}%`;
      this.partyBuffRowEl.appendChild(chip);
    }

    // Leader summary line & crown toggle state (low cognitive load, IDLE-only switching).
    const activeLeader = resolveActiveLeader(
      activeParty,
      state.leaderSlotIndex,
      this.config.leaderPolicy,
    );
    const canSelectLeader =
      this.config.leaderPolicy.kind === 'SELECTABLE_SLOT' && state.phase.kind === 'IDLE';

    if (activeLeader && activeLeader.leaderSkill) {
      const skillBonusTag = state.usedSkillThisTurn ? ' · 스킬턴' : '';
      this.leaderSummaryEl.classList.remove('hidden');
      this.leaderSummaryEl.innerHTML = `<span class="leader-summary-crown">♛</span><strong>${activeLeader.name}</strong><span class="leader-summary-sep">·</span><span class="leader-summary-text">${activeLeader.leaderSkill.summary}${skillBonusTag}</span>`;
      this.leaderSummaryEl.title = `${activeLeader.leaderSkill.name} — ${activeLeader.leaderSkill.summary}`;
    } else if (this.config.leaderPolicy.kind === 'NONE') {
      this.leaderSummaryEl.classList.add('hidden');
    } else {
      this.leaderSummaryEl.classList.remove('hidden');
      this.leaderSummaryEl.textContent = '리더 없음';
      this.leaderSummaryEl.title = '';
    }

    const activeSlotIndex = activeLeader?.slotIndex ?? -1;
    for (const unit of activeParty) {
      const isLeader = unit.slotIndex === activeSlotIndex;
      const skillBtn = this.skillButtons[unit.slotIndex];
      if (skillBtn) {
        skillBtn.classList.toggle('is-leader', isLeader);
      }
      const crownBtn = this.leaderButtons[unit.slotIndex];
      if (crownBtn) {
        if (this.config.leaderPolicy.kind === 'NONE') {
          crownBtn.classList.add('hidden');
        } else if (this.config.leaderPolicy.kind === 'FIXED_SLOT') {
          crownBtn.classList.toggle('hidden', !isLeader);
          crownBtn.classList.toggle('is-active', isLeader);
          crownBtn.disabled = true;
        } else {
          crownBtn.classList.remove('hidden');
          crownBtn.classList.toggle('is-active', isLeader);
          crownBtn.disabled = !canSelectLeader || isLeader;
          crownBtn.textContent = isLeader ? '♛ 리더' : '♛';
          const ls = unit.leaderSkill;
          crownBtn.title = isLeader
            ? `${ls ? `${ls.name}: ${ls.summary}` : '활성 리더'}`
            : canSelectLeader
              ? `클릭하여 리더로 전환 — ${ls ? `${ls.name}: ${ls.summary}` : ''}`
              : 'IDLE 상태에서만 리더 변경 가능';
        }
      }
      const badgeEl = this.leaderBadgeEls[unit.slotIndex];
      if (badgeEl) {
        const evalResult =
          isLeader &&
          state.lastLeaderEval &&
          state.lastLeaderEval.leaderSlotIndex === unit.slotIndex
            ? formatLeaderTriggerBadge(state.lastLeaderEval)
            : null;
        if (evalResult) {
          badgeEl.className = `leader-trigger-badge ${evalResult.className}`;
          badgeEl.textContent = evalResult.label;
        } else {
          badgeEl.className = 'leader-trigger-badge hidden';
          badgeEl.textContent = '';
        }
      }
    }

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
        cdEl.textContent = onCd ? `${sState.remainingCooldown}T` : '준비';
      }
    }

    if (state.phase.kind === 'IDLE' && state.turnNumber >= 1) {
      this.clearCountups();
    }

    if (this.currentMode === 'run') {
      // Run mode end/clear banners are owned by RunDomOverlay.
      this.bannerEl.classList.add('hidden');
    } else if (state.phase.kind === 'VICTORY') {
      this.bannerEl.classList.remove('hidden');
      this.bannerTitleEl.textContent = `${state.enemy.name} 격파!`;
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
      } else if (e.type === 'WIRE_ZAPPED') {
        this.setSpeech('alert', SPEECH_LINES['wireZapped']?.() ?? '');
      } else if (e.type === 'UNIT_COUNTUP_STEP') {
        this.applyCountup(e.snapshot);
      } else if (
        e.type === 'TURN_STARTED' ||
        e.type === 'ENEMY_PRESET_CHANGED' ||
        e.type === 'PARTY_PRESET_CHANGED' ||
        e.type === 'LEADER_SLOT_CHANGED'
      ) {
        this.clearCountups();
      }
    }
  }
}
