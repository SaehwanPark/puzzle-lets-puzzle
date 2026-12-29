import {
  getUnitEvolutionDef,
  resolveEvolvedUnit,
  type EvolutionBranchId,
  type UnitEvolutionBranchDef,
  type UnitEvolutionCatalog,
} from '../../domain/run/run-evolution';
import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import {
  escapeHtml,
  formatAttrPair,
  formatNextFloorPreviewLine,
  ROLE_TAG_META,
} from './overlay-shared';

export interface EvolveViewProps {
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly eligibleUnits: readonly PartyUnit[];
  readonly selectedUnitId: string | null;
  readonly evolutionCatalog: UnitEvolutionCatalog;
  readonly nextFloorPreview: FloorScoutPreview | null;
  readonly benchRestPrecharge: boolean;
}

export interface EvolveViewHandlers {
  readonly callbacks: RunOverlayCallbacks;
  readonly onSelectUnit: (unitId: string) => void;
}

function formatDiffLine(label: string, before: string, after: string): string {
  const changed = before !== after;
  const valHtml = changed
    ? `<span class="evolve-before">${escapeHtml(before)}</span> → <strong class="evolve-after">${escapeHtml(after)}</strong>`
    : `<span class="evolve-same">${escapeHtml(after)}</span>`;
  return `<div class="evolve-stat-item"><span class="evolve-k">${escapeHtml(label)}</span><span>${valHtml}</span></div>`;
}

function renderBranchCard(
  baseUnit: PartyUnit,
  branchDef: UnitEvolutionBranchDef,
  catalog: UnitEvolutionCatalog,
): string {
  const evolved = resolveEvolvedUnit(baseUnit, branchDef.branch, catalog);
  const isA = branchDef.branch === 'A';
  const branchLabel = isA ? 'A분기 · 고점 특화' : 'B분기 · 약점 보완·역할 전환';
  const tagsHtml = (branchDef.addedRoleTags ?? [])
    .map((tag) => `<span class="evolve-role-tag">${escapeHtml(tag)}</span>`)
    .join('');

  const baseRole = baseUnit.roleTag ? ROLE_TAG_META[baseUnit.roleTag].label : '기본';
  const nextRole = evolved.roleTag ? ROLE_TAG_META[evolved.roleTag].label : '기본';
  const statDiffs = [
    formatDiffLine(
      '속성',
      formatAttrPair(baseUnit.mainAttr, baseUnit.subAttr),
      formatAttrPair(evolved.mainAttr, evolved.subAttr),
    ),
    formatDiffLine('ATK', String(baseUnit.baseAtk), String(evolved.baseAtk)),
    formatDiffLine('RCV', String(baseUnit.baseRcv), String(evolved.baseRcv)),
    formatDiffLine('역할', baseRole, nextRole),
  ].join('');

  const leaderChanged =
    baseUnit.leaderSkill?.name !== evolved.leaderSkill?.name ||
    baseUnit.leaderSkill?.summary !== evolved.leaderSkill?.summary;
  const skillCdChanged = baseUnit.skill.cooldownTurns !== evolved.skill.cooldownTurns;
  const skillDescChanged = baseUnit.skill.description !== evolved.skill.description;

  return `
    <article class="evolve-card ${isA ? 'is-branch-a' : 'is-branch-b'}" data-branch="${branchDef.branch}">
      <div class="evolve-card-head">
        <span class="evolve-branch-pill ${isA ? 'is-branch-a' : 'is-branch-b'}">${escapeHtml(branchLabel)}</span>
        <div class="evolve-tag-row">${tagsHtml}</div>
      </div>
      <h3 class="evolve-branch-title">${escapeHtml(branchDef.title)}</h3>
      <p class="evolve-tagline">${escapeHtml(branchDef.tagline)}</p>
      <div class="evolve-stat-grid">${statDiffs}</div>
      <div class="evolve-diff-block${leaderChanged ? ' is-changed' : ''}">
        <span class="draft-detail-k">리더 · ${escapeHtml(baseUnit.leaderSkill?.name ?? '없음')} → <strong>${escapeHtml(evolved.leaderSkill?.name ?? '없음')}</strong></span>
        <span class="draft-detail-v">${escapeHtml(evolved.leaderSkill?.summary ?? '없음')}</span>
      </div>
      <div class="evolve-diff-block${skillCdChanged || skillDescChanged ? ' is-changed' : ''}">
        <span class="draft-detail-k">스킬 · <strong>${escapeHtml(evolved.skill.name)}</strong> (CD ${baseUnit.skill.cooldownTurns}T → <strong>${evolved.skill.cooldownTurns}T</strong>)</span>
        <span class="draft-detail-v">${escapeHtml(evolved.skill.description)}</span>
      </div>
      <button type="button" class="ctrl-btn primary evolve-pick-btn" data-action="pick-evolution" data-unit-id="${escapeHtml(baseUnit.id)}" data-branch="${branchDef.branch}">
        ${branchDef.branch}분기 진화 확정 →
      </button>
    </article>
  `;
}

export function renderEvolveView(
  rootEl: HTMLElement,
  props: EvolveViewProps,
  handlers: EvolveViewHandlers,
): void {
  const {
    state,
    floors,
    eligibleUnits,
    selectedUnitId,
    evolutionCatalog,
    nextFloorPreview,
    benchRestPrecharge,
  } = props;
  const floor = floors[state.floorIndex];
  const activeSet = new Set(state.activeUnitIds);
  const selectedUnit =
    eligibleUnits.find((unit) => unit.id === selectedUnitId) ?? eligibleUnits[0] ?? null;
  const evoDef = selectedUnit ? getUnitEvolutionDef(selectedUnit.id, evolutionCatalog) : null;

  const healLine =
    state.lastFloorHealAmount > 0
      ? `자동 회복 +${state.lastFloorHealAmount} HP → ${state.playerHp} / ${state.maxPlayerHp}`
      : `최대 HP 유지 (${state.playerHp} / ${state.maxPlayerHp})`;
  const restLine =
    benchRestPrecharge && state.restedUnitIds.length > 0
      ? ` · 대기 ${state.restedUnitIds.length}기 완충`
      : '';
  const nextLine = nextFloorPreview
    ? formatNextFloorPreviewLine(nextFloorPreview)
    : floors[state.floorIndex + 1]
      ? `다음 ${floors[state.floorIndex + 1]?.floorNumber}F · ${floors[state.floorIndex + 1]?.title}`
      : '';

  const selectorHtml = eligibleUnits
    .map((unit) => {
      const isSelected = selectedUnit?.id === unit.id;
      const where = activeSet.has(unit.id) ? '출전' : '보관함';
      const attrText = formatAttrPair(unit.mainAttr, unit.subAttr);
      return `
        <button type="button" class="evolve-unit-chip attr-${unit.mainAttr}${isSelected ? ' is-selected' : ''}" data-action="select-evolve-unit" data-unit-id="${escapeHtml(unit.id)}">
          <span class="evolve-unit-dot bg-${unit.mainAttr}"></span>
          <span class="evolve-unit-name">${escapeHtml(unit.name)}</span>
          <span class="evolve-unit-meta">${escapeHtml(where)} · ${escapeHtml(attrText)}</span>
        </button>
      `;
    })
    .join('');

  const cardsHtml =
    selectedUnit && evoDef
      ? `${renderBranchCard(selectedUnit, evoDef.A, evolutionCatalog)}${renderBranchCard(selectedUnit, evoDef.B, evolutionCatalog)}`
      : '<div class="bench-empty">진화 가능한 미진화 유닛이 없습니다</div>';

  rootEl.innerHTML = `
    <div class="reward-shell is-evolve">
      <header class="reward-header">
        <div class="reward-badges">
          <span class="scout-floor-pill">${floor?.floorNumber ?? state.floorIndex + 1}F CLEAR</span>
          <span class="reward-summary-chip">${state.lastBattleTurns}턴 · ${escapeHtml(healLine)}${escapeHtml(restLine)}</span>
        </div>
        <h2 class="reward-title">유닛 진화 분기 선택 (A / B)</h2>
        ${nextLine ? `<div class="next-floor-preview-bar">${escapeHtml(nextLine)}</div>` : ''}
      </header>
      <div class="evolve-unit-strip" role="tablist" aria-label="진화 대상 유닛 선택">${selectorHtml}</div>
      <div class="evolve-grid">${cardsHtml}</div>
      <footer class="reward-footer">
        <span class="reward-foot-note">보유 미진화 유닛 1기를 선택해 진화하면 다음 층 정찰로 이동합니다 (중복 진화 불가)</span>
      </footer>
    </div>
  `;

  rootEl
    .querySelectorAll<HTMLButtonElement>('[data-action="select-evolve-unit"]')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        const unitId = btn.dataset['unitId'];
        if (unitId) handlers.onSelectUnit(unitId);
      });
    });
  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-evolution"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unitId = btn.dataset['unitId'];
      const branch = btn.dataset['branch'] as EvolutionBranchId | undefined;
      if (unitId && (branch === 'A' || branch === 'B')) {
        handlers.callbacks.onPickEvolution(unitId, branch);
      }
    });
  });
}
