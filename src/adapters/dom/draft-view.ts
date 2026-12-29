import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import {
  escapeHtml,
  formatAttrPair,
  formatNextFloorPreviewLine,
  ROLE_TAG_META,
} from './overlay-shared';

export interface DraftViewProps {
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly candidates: readonly PartyUnit[];
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly allowDraftSkip: boolean;
  readonly benchRestPrecharge: boolean;
}

export function renderDraftView(
  rootEl: HTMLElement,
  props: DraftViewProps,
  callbacks: RunOverlayCallbacks,
): void {
  const { state, floors, candidates, nextFloorPreview, allowDraftSkip, benchRestPrecharge } = props;
  const floor = floors[state.floorIndex];
  const healLine =
    state.lastFloorHealAmount > 0
      ? `자동 회복 +${state.lastFloorHealAmount} HP → ${state.playerHp} / ${state.maxPlayerHp}`
      : `최대 HP 유지 (${state.playerHp} / ${state.maxPlayerHp})`;
  const restLine =
    benchRestPrecharge && state.restedUnitIds.length > 0
      ? ` · 대기 ${state.restedUnitIds.length}기 쿨타임 완충`
      : '';
  const nextLine = nextFloorPreview
    ? formatNextFloorPreviewLine(nextFloorPreview)
    : floors[state.floorIndex + 1]
      ? `다음 ${floors[state.floorIndex + 1]?.floorNumber}F · ${floors[state.floorIndex + 1]?.title}`
      : '';

  const cardsHtml = candidates
    .map((unit) => {
      const role = unit.roleTag ? ROLE_TAG_META[unit.roleTag] : null;
      const attrText = formatAttrPair(unit.mainAttr, unit.subAttr);
      const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
      const leaderBlock = unit.leaderSkill
        ? `<div class="draft-detail-block">
            <span class="draft-detail-k">리더 · ${escapeHtml(unit.leaderSkill.name)}</span>
            <span class="draft-detail-v">${escapeHtml(unit.leaderSkill.summary)}</span>
          </div>`
        : '';
      return `
        <article class="draft-card attr-${unit.mainAttr}">
          <div class="attr-split-bar"><span class="split-main bg-${unit.mainAttr}"></span>${subBar}</div>
          <div class="draft-card-top">
            <span class="draft-attr-chip bg-${unit.mainAttr}">${escapeHtml(attrText)}</span>
            ${role ? `<span class="draft-role-pill ${role.className}">${escapeHtml(role.label)}</span>` : ''}
          </div>
          <h3 class="draft-unit-name">${escapeHtml(unit.name)}</h3>
          <div class="draft-stat-row">
            <span>ATK <strong>${unit.baseAtk}</strong></span>
            <span>RCV <strong>${unit.baseRcv}</strong></span>
            <span>CD <strong>${unit.skill.cooldownTurns}T</strong></span>
          </div>
          ${leaderBlock}
          <div class="draft-detail-block">
            <span class="draft-detail-k">스킬 · ${escapeHtml(unit.skill.name)}</span>
            <span class="draft-detail-v">${escapeHtml(unit.skill.description)}</span>
          </div>
          <button type="button" class="ctrl-btn primary draft-pick-btn" data-action="pick-draft" data-unit-id="${escapeHtml(unit.id)}">
            영입하기
          </button>
        </article>
      `;
    })
    .join('');

  const skipHtml = allowDraftSkip
    ? '<button type="button" class="ctrl-btn draft-skip-btn" data-action="skip-draft">이번 영입 건너뛰기</button>'
    : '';

  rootEl.innerHTML = `
    <div class="reward-shell">
      <header class="reward-header">
        <div class="reward-badges">
          <span class="scout-floor-pill">${floor?.floorNumber ?? state.floorIndex + 1}F CLEAR</span>
          <span class="reward-summary-chip">${state.lastBattleTurns}턴 · ${escapeHtml(healLine)}${escapeHtml(restLine)}</span>
        </div>
        <h2 class="reward-title">새 유닛 영입 (3중 택1)</h2>
        ${nextLine ? `<div class="next-floor-preview-bar">${escapeHtml(nextLine)}</div>` : ''}
      </header>
      <div class="draft-grid" role="list" aria-label="영입 후보 3기">${cardsHtml}</div>
      <footer class="reward-footer">
        <span class="reward-foot-note">영입한 유닛은 보관함으로 합류하며 다음 층 정찰에서 바로 교체할 수 있습니다</span>
        ${skipHtml}
      </footer>
    </div>
  `;

  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-draft"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unitId = btn.dataset['unitId'];
      if (unitId) callbacks.onPickDraftUnit(unitId);
    });
  });
  rootEl
    .querySelector<HTMLButtonElement>('[data-action="skip-draft"]')
    ?.addEventListener('click', () => {
      callbacks.onSkipDraft();
    });
}
