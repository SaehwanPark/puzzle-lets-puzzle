import { computeHealByRatio, roundRate } from '../../domain/run/run-rewards';
import type {
  FloorDef,
  FloorScoutPreview,
  RunBonusOption,
  RunState,
} from '../../domain/run/run-types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import { escapeHtml, formatNextFloorPreviewLine } from './overlay-shared';

export interface BonusRewardViewProps {
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly benchRestPrecharge: boolean;
}

function buildBonusPreviewText(
  option: RunBonusOption,
  state: RunState,
): {
  readonly icon: string;
  readonly badge: string;
  readonly preview: string;
  readonly cardClass: string;
} {
  if (option.effect.kind === 'HEAL_RATIO') {
    const healAmt = computeHealByRatio(state.playerHp, state.maxPlayerHp, option.effect.ratio);
    const nextHp = Math.min(state.maxPlayerHp, state.playerHp + healAmt);
    return {
      icon: '♥',
      badge: '회복',
      cardClass: 'is-heal',
      preview:
        healAmt > 0
          ? `HP +${healAmt} (${state.playerHp} → ${nextHp} / ${state.maxPlayerHp})`
          : `이미 최대 HP (${state.playerHp} / ${state.maxPlayerHp})`,
    };
  }
  const curPct = Math.round(state.runModifiers.atkBonusRate * 100);
  const nextPct = Math.round(roundRate(state.runModifiers.atkBonusRate + option.effect.rate) * 100);
  return {
    icon: '⚔',
    badge: '런 강화',
    cardClass: 'is-atk',
    preview: `런 파티 공격력 +${curPct}% → +${nextPct}%`,
  };
}

export function renderBonusRewardView(
  rootEl: HTMLElement,
  props: BonusRewardViewProps,
  callbacks: RunOverlayCallbacks,
): void {
  const { state, floors, nextFloorPreview, benchRestPrecharge } = props;
  const floor = floors[state.floorIndex];
  const healLine =
    state.lastFloorHealAmount > 0
      ? `자동 회복 +${state.lastFloorHealAmount} HP → 현재 ${state.playerHp} / ${state.maxPlayerHp}`
      : `현재 HP ${state.playerHp} / ${state.maxPlayerHp} (최대)`;
  const restLine =
    benchRestPrecharge && state.restedUnitIds.length > 0
      ? ` · 대기 ${state.restedUnitIds.length}기 쿨타임 완충`
      : '';
  const nextLine = nextFloorPreview
    ? formatNextFloorPreviewLine(nextFloorPreview)
    : floors[state.floorIndex + 1]
      ? `다음 ${floors[state.floorIndex + 1]?.floorNumber}F · ${floors[state.floorIndex + 1]?.title}`
      : '';

  const cardsHtml = state.pendingBonusOptions
    .map((option) => {
      const meta = buildBonusPreviewText(option, state);
      return `
        <article class="bonus-card ${meta.cardClass}">
          <div class="bonus-card-top">
            <span class="bonus-icon" aria-hidden="true">${meta.icon}</span>
            <span class="bonus-badge">${escapeHtml(meta.badge)}</span>
          </div>
          <h3 class="bonus-label">${escapeHtml(option.label)}</h3>
          <p class="bonus-desc">${escapeHtml(option.description)}</p>
          <div class="bonus-preview">${escapeHtml(meta.preview)}</div>
          <button type="button" class="ctrl-btn primary bonus-pick-btn" data-action="pick-bonus" data-bonus-id="${escapeHtml(option.id)}">
            선택하기
          </button>
        </article>
      `;
    })
    .join('');

  rootEl.innerHTML = `
    <div class="reward-shell is-bonus">
      <header class="reward-header">
        <div class="reward-badges">
          <span class="scout-floor-pill">${floor?.floorNumber ?? state.floorIndex + 1}F CLEAR</span>
          <span class="reward-summary-chip">${state.lastBattleTurns}턴 · ${escapeHtml(healLine)}${escapeHtml(restLine)}</span>
        </div>
        <h2 class="reward-title">층 클리어 보상 (택 1)</h2>
        ${nextLine ? `<div class="next-floor-preview-bar">${escapeHtml(nextLine)}</div>` : ''}
      </header>
      <div class="bonus-grid">${cardsHtml}</div>
    </div>
  `;

  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-bonus"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bonusId = btn.dataset['bonusId'];
      if (bonusId) callbacks.onPickRunBonus(bonusId);
    });
  });
}

export function renderRunEndView(
  rootEl: HTMLElement,
  state: RunState,
  floors: readonly FloorDef[],
  callbacks: RunOverlayCallbacks,
): void {
  const isVictory = state.phase === 'RUN_VICTORY';
  const floor = floors[state.floorIndex];
  const atkPct = Math.round(state.runModifiers.atkBonusRate * 100);
  const title = isVictory
    ? `${floors.length}층 보스 격파 · 런 승리!`
    : `${floor?.floorNumber ?? state.floorIndex + 1}층에서 쓰러졌습니다`;
  const sub = isVictory
    ? `총 ${state.totalTurnsPlayed}턴 · 남은 HP ${state.playerHp} / ${state.maxPlayerHp}`
    : `총 ${state.totalTurnsPlayed}턴 진행`;
  const note = `영입 로스터 ${state.roster.length}기${atkPct > 0 ? ` · 공격력 보너스 +${atkPct}%` : ''}`;

  rootEl.innerHTML = `
    <div class="run-banner-card${isVictory ? ' is-victory' : ' is-defeat'}">
      <div class="scout-floor-pill">${isVictory ? 'RUN VICTORY' : 'RUN DEFEAT'}</div>
      <h2 class="end-banner-title">${escapeHtml(title)}</h2>
      <div class="end-banner-sub">${escapeHtml(sub)}</div>
      <div class="run-banner-note">${escapeHtml(note)}</div>
      <button type="button" class="ctrl-btn primary" data-action="restart-run">새 런 시작</button>
    </div>
  `;

  rootEl
    .querySelector<HTMLButtonElement>('[data-action="restart-run"]')
    ?.addEventListener('click', () => callbacks.onRestartRun());
}
