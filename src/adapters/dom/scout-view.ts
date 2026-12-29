import {
  getUnitEvolutionBranch,
  type EvolutionBranchId,
  type UnitEvolutionCatalog,
} from '../../domain/run/run-evolution';
import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';
import { getFloorCounterMatches } from '../../sim/run/run-scout-eval';
import {
  ATTR_LABEL,
  escapeHtml,
  formatAttrPair,
  formatEnemyGimmickChip,
  ORB_SYMBOL,
  summarizeBoardHazards,
} from './overlay-shared';

export interface ScoutViewProps {
  readonly state: RunState;
  readonly floors: readonly FloorDef[];
  readonly preview: FloorScoutPreview;
  readonly benchRestPrecharge: boolean;
  readonly activeUnits: readonly PartyUnit[];
  readonly benchUnits: readonly PartyUnit[];
  readonly skillKeyLabels: readonly [string, string, string, string];
  readonly leaderSelectable: boolean;
  readonly selectedActiveSlot: number | null;
  readonly selectedBenchUnitId: string | null;
  readonly evolutionCatalog?: UnitEvolutionCatalog;
  readonly bookmarkNotice?: string | null;
}

export interface ScoutViewHandlers {
  readonly callbacks: RunOverlayCallbacks;
  readonly onSelectActive: (slot: number) => void;
  readonly onSelectBench: (unitId: string) => void;
  readonly onClearSelection: () => void;
}

function buildMiniBoardHtml(preview: FloorScoutPreview): string {
  const { rows, cols } = preview.board.dims;
  const telegraphedCells = new Set<string>();
  const wireRight = new Set<string>();
  const wireBottom = new Set<string>();

  for (const wire of Object.values(preview.hazards.wireByEdge)) {
    const keyA = `${wire.a.row},${wire.a.col}`;
    if (wire.a.row === wire.b.row && wire.b.col === wire.a.col + 1) wireRight.add(keyA);
    else if (wire.a.col === wire.b.col && wire.b.row === wire.a.row + 1) wireBottom.add(keyA);
  }
  for (const tg of preview.telegraphedHazards) {
    if (tg.hazard.kind === 'wire') continue;
    for (const coord of tg.hazard.coords) telegraphedCells.add(`${coord.row},${coord.col}`);
  }

  const cells: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const orb = preview.board.cells[r]?.[c];
      if (!orb) continue;
      const key = `${r},${c}`;
      const classes = ['mini-cell', `orb-${orb.color}`];
      if (orb.lockHp > 0) classes.push('has-lock');
      if (orb.blindTurns > 0) classes.push('has-dark');
      if (preview.hazards.poisonByCell[key]) classes.push('has-poison');
      if (preview.hazards.cloudByCell[key]) classes.push('has-cloud');
      if (preview.hazards.tapeByCell[key]) classes.push('has-tape');
      if (wireRight.has(key)) classes.push('has-wire-right');
      if (wireBottom.has(key)) classes.push('has-wire-bottom');
      if (telegraphedCells.has(key)) classes.push('has-telegraph');
      cells.push(
        `<span class="${classes.join(' ')}">${orb.blindTurns > 0 ? '?' : ORB_SYMBOL[orb.color]}</span>`,
      );
    }
  }
  return `<div class="mini-board" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">${cells.join('')}</div>`;
}

function renderCdBadge(cd: number, isRested: boolean): string {
  if (isRested) return '<span class="roster-cd-badge is-rested">휴식 완충</span>';
  if (cd > 0) return `<span class="roster-cd-badge is-cd">${cd}T 대기</span>`;
  return '<span class="roster-cd-badge is-ready">0T 준비</span>';
}

function renderEvolutionBadge(
  unitId: string,
  evolvedUnits: Readonly<Record<string, EvolutionBranchId>>,
  catalog?: UnitEvolutionCatalog,
): string {
  if (!Object.prototype.hasOwnProperty.call(evolvedUnits, unitId)) return '';
  const branch = evolvedUnits[unitId];
  if (!branch) return '';
  const def = getUnitEvolutionBranch(unitId, branch, catalog);
  const cls = branch === 'A' ? 'is-branch-a' : 'is-branch-b';
  const tip = def ? `${def.title} (${branch}분기): ${def.tagline}` : `${branch}분기 진화`;
  return `<span class="evolve-branch-badge ${cls}" title="${escapeHtml(tip)}">진화 ${branch}</span>`;
}

function renderSubCounterBadges(unit: PartyUnit, preview: FloorScoutPreview): string {
  const matches = getFloorCounterMatches(unit, preview);
  if (matches.length === 0) {
    return '<span class="scout-counter-badge is-neutral">범용 서브</span>';
  }
  return matches
    .map((m) => {
      const cls = m.kind === 'skill' ? 'is-skill' : m.label === '흡수 주의' ? 'is-warn' : 'is-attr';
      return `<span class="scout-counter-badge ${cls}" title="${escapeHtml(m.tip)}">${escapeHtml(m.label)}</span>`;
    })
    .join('');
}

function renderLeaderEffectRow(unit: PartyUnit, isActiveLeader: boolean): string {
  const ls = unit.leaderSkill;
  if (!ls) {
    return '<div class="scout-role-row is-leader-row"><span class="scout-role-tag is-leader-muted">♛ 리더 없음</span></div>';
  }
  const tagCls = isActiveLeader ? 'is-leader-active' : 'is-leader-muted';
  const label = isActiveLeader ? `♛ 적용중 · ${ls.name}` : `♛ ${ls.name}`;
  return `<div class="scout-role-row is-leader-row" title="${escapeHtml(`${ls.name}: ${ls.summary}`)}"><span class="scout-role-tag ${tagCls}">${escapeHtml(label)}</span>${isActiveLeader ? `<span class="scout-leader-brief">${escapeHtml(ls.summary)}</span>` : ''}</div>`;
}

export function renderScoutView(
  rootEl: HTMLElement,
  props: ScoutViewProps,
  handlers: ScoutViewHandlers,
): void {
  const {
    state,
    floors,
    preview,
    benchRestPrecharge,
    activeUnits,
    benchUnits,
    skillKeyLabels,
    leaderSelectable,
    selectedActiveSlot,
    selectedBenchUnitId,
  } = props;
  const floor = preview.floor;
  const enemy = preview.enemyPreset;
  const badgeHtml =
    floor.badge === 'boss'
      ? '<span class="scout-tier-badge is-boss">BOSS</span>'
      : floor.badge === 'mid_boss'
        ? '<span class="scout-tier-badge is-mid">MID BOSS</span>'
        : '';

  const gimmicksHtml =
    enemy.gimmicks.length > 0
      ? enemy.gimmicks
          .map((g) => {
            const chip = formatEnemyGimmickChip(g);
            return `<span class="gimmick-badge ${chip.className}" title="${escapeHtml(chip.tip)}">${escapeHtml(chip.label)}</span>`;
          })
          .join('')
      : '<span class="scout-muted-chip">전투 기믹 없음</span>';

  const hazardChips = summarizeBoardHazards(preview);
  const hazardsHtml =
    hazardChips.length > 0
      ? hazardChips
          .map(
            (c) =>
              `<span class="scout-hz-chip ${c.className}" title="${escapeHtml(c.tip)}">${escapeHtml(c.label)}</span>`,
          )
          .join('')
      : '<span class="scout-muted-chip">초기 방해 없음 (클린 보드)</span>';

  const hpPct = Math.max(0, Math.min(100, (state.playerHp / state.maxPlayerHp) * 100));
  const atkPct = Math.round(state.runModifiers.atkBonusRate * 100);
  const modChipHtml = atkPct > 0 ? `<span class="run-mod-pill">런 공격력 +${atkPct}%</span>` : '';
  const noticeHtml = props.bookmarkNotice
    ? `<div class="bookmark-notice-pill" data-role="bookmark-notice">${escapeHtml(props.bookmarkNotice)}</div>`
    : '';

  const activeCardsHtml = activeUnits
    .map((unit, slotIndex) => {
      const keyLabel = skillKeyLabels[slotIndex] ?? unit.skill.keyLabel;
      const isLeader = slotIndex === state.leaderSlotIndex;
      const isSelected = selectedActiveSlot === slotIndex;
      const isRested = benchRestPrecharge && state.restedUnitIds.includes(unit.id);
      const cd = isRested ? 0 : Math.max(0, state.unitCooldowns[unit.id] ?? 0);
      const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
      const attrText = formatAttrPair(unit.mainAttr, unit.subAttr);
      const evoBadge = renderEvolutionBadge(unit.id, state.evolvedUnits, props.evolutionCatalog);
      return `
        <div class="roster-slot-wrap">
          <button type="button" class="leader-crown-btn${isLeader ? ' is-active' : ''}" data-action="select-leader" data-slot="${slotIndex}" ${!leaderSelectable || isLeader ? 'disabled' : ''} title="${escapeHtml(unit.leaderSkill ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}` : '리더 스킬 없음')}">${isLeader ? '♛ 리더' : '♛'}</button>
          <button type="button" class="roster-card attr-${unit.mainAttr}${isLeader ? ' is-leader' : ''}${isSelected ? ' is-selected' : ''}" data-action="pick-active" data-slot="${slotIndex}" title="${escapeHtml(`${unit.name} (${attrText}) — ${unit.skill.description}`)}">
            <div class="attr-split-bar"><span class="split-main bg-${unit.mainAttr}"></span>${subBar}</div>
            <div class="card-top-row"><kbd>${escapeHtml(keyLabel)}</kbd><span class="roster-badge-group">${evoBadge}${renderCdBadge(cd, isRested)}</span></div>
            <div class="unit-name">${escapeHtml(unit.name)}</div>
            <div class="roster-skill-line">${escapeHtml(unit.skill.shortLabel)} · ${escapeHtml(attrText)} · ATK ${unit.baseAtk}</div>
            <div class="scout-role-stack">
              ${renderLeaderEffectRow(unit, isLeader)}
              <div class="scout-role-row is-sub-row"><span class="scout-role-caption">서브</span>${renderSubCounterBadges(unit, preview)}</div>
            </div>
          </button>
        </div>
      `;
    })
    .join('');

  const benchBodyHtml =
    benchUnits.length > 0
      ? `<div class="bench-grid">${benchUnits
          .map((unit) => {
            const isSelected = selectedBenchUnitId === unit.id;
            const isRested = benchRestPrecharge && state.restedUnitIds.includes(unit.id);
            const cd = isRested ? 0 : Math.max(0, state.unitCooldowns[unit.id] ?? 0);
            const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
            const attrText = formatAttrPair(unit.mainAttr, unit.subAttr);
            const evoBadge = renderEvolutionBadge(
              unit.id,
              state.evolvedUnits,
              props.evolutionCatalog,
            );
            return `
              <button type="button" class="bench-card attr-${unit.mainAttr}${isSelected ? ' is-selected' : ''}" data-action="pick-bench" data-unit-id="${escapeHtml(unit.id)}" title="${escapeHtml(`${unit.name} (${attrText}) — ${unit.skill.description}`)}">
                <div class="attr-split-bar"><span class="split-main bg-${unit.mainAttr}"></span>${subBar}</div>
                <div class="card-top-row"><span class="bench-name">${escapeHtml(unit.name)}</span><span class="roster-badge-group">${evoBadge}${renderCdBadge(cd, isRested)}</span></div>
                <div class="roster-skill-line">${escapeHtml(unit.skill.shortLabel)} · ${escapeHtml(attrText)}</div>
                <div class="scout-role-stack">
                  ${renderLeaderEffectRow(unit, false)}
                  <div class="scout-role-row is-sub-row"><span class="scout-role-caption">서브</span>${renderSubCounterBadges(unit, preview)}</div>
                </div>
              </button>
            `;
          })
          .join('')}</div>`
      : '<div class="bench-empty">보관함이 비어 있습니다 · 1층 돌파 후 3중 택1로 5번째 유닛을 영입하면 교체가 열립니다</div>';

  const hintText =
    benchUnits.length === 0
      ? '♛ 클릭으로 리더 지정 · 2층 정찰부터 보관함 교체 가능'
      : selectedActiveSlot !== null
        ? `${skillKeyLabels[selectedActiveSlot] ?? ''} 슬롯 선택됨 — 아래 보관함 유닛을 클릭해 교체하세요`
        : selectedBenchUnitId !== null
          ? '보관함 유닛 선택됨 — 교체할 출전 슬롯(Q/W/E/R)을 클릭하세요'
          : '슬롯과 보관함 유닛을 클릭해 교체 · ♛ 클릭으로 리더 지정';

  rootEl.innerHTML = `
    <div class="scout-shell">
      <section class="scout-panel scout-enemy-panel" aria-label="이번 층 적 정찰 정보">
        <div class="scout-panel-head">
          <span class="scout-floor-pill">${floor.floorNumber}F / ${floors.length}F</span>
          ${badgeHtml}
          <h2 class="scout-title">${escapeHtml(floor.title)}</h2>
        </div>
        <div class="scout-enemy-card">
          <div class="enemy-title-group">
            <span class="attr-pill bg-${enemy.attr}">${ATTR_LABEL[enemy.attr]}</span>
            <span class="scout-enemy-name">${escapeHtml(enemy.name)}</span>
          </div>
          <div class="scout-stat-grid">
            <div><span class="stat-k">HP</span><strong>${enemy.maxHp.toLocaleString()}</strong></div>
            <div><span class="stat-k">방어</span><strong>${enemy.defense}</strong></div>
            <div><span class="stat-k">공격 주기</span><strong>${enemy.attackIntervalTurns}턴</strong></div>
            <div><span class="stat-k">공격력</span><strong>${enemy.attackDamage}</strong></div>
          </div>
        </div>
        <div class="scout-section">
          <div class="scout-section-label">전투 기믹</div>
          <div class="scout-chip-row">${gimmicksHtml}</div>
        </div>
        <div class="scout-section">
          <div class="scout-section-label">초기 보드 방해 &amp; 예고 (출격 보드 동일)</div>
          <div class="scout-chip-row">${hazardsHtml}</div>
          ${buildMiniBoardHtml(preview)}
        </div>
      </section>
      <section class="scout-panel scout-deck-panel" aria-label="출전 덱과 보관함 편성">
        <div class="scout-panel-head space-between">
          <div class="scout-title-group"><h2 class="scout-title">출전 덱 편성</h2>${modChipHtml}</div>
          <div class="scout-hp-inline">
            <span class="player-label">HP</span>
            <div class="hp-bar player-hp scout-hp-bar">
              <div class="hp-fill" style="width:${hpPct}%"></div>
              <span class="hp-text">${state.playerHp} / ${state.maxPlayerHp}</span>
            </div>
          </div>
        </div>
        <p class="scout-hint${selectedActiveSlot !== null || selectedBenchUnitId !== null ? ' is-active' : ''}">${escapeHtml(hintText)}</p>
        ${noticeHtml}
        <div class="scout-section">
          <div class="scout-section-head">
            <div class="scout-section-label">출전 슬롯 (${activeUnits.length} / 4)</div>
            <div class="scout-role-legend">
              <span class="scout-role-tag is-leader-active">♛ 리더 효과</span>
              <span class="scout-counter-badge is-skill">서브 카운터</span>
            </div>
          </div>
          <div class="roster-grid">${activeCardsHtml}</div>
        </div>
        <div class="scout-section">
          <div class="scout-section-label">보관함 (${benchUnits.length}기)</div>
          ${benchBodyHtml}
        </div>
        <div class="scout-actions">
          <button type="button" class="ctrl-btn primary scout-launch-btn" data-action="start-battle">${floor.floorNumber}층 전투 출격 →</button>
        </div>
      </section>
    </div>
  `;

  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="select-leader"]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const slot = Number.parseInt(btn.dataset['slot'] ?? '', 10);
      if (Number.isInteger(slot)) handlers.callbacks.onSelectRunLeader(slot);
    });
  });
  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-active"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number.parseInt(btn.dataset['slot'] ?? '', 10);
      if (Number.isInteger(slot)) handlers.onSelectActive(slot);
    });
  });
  rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-bench"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unitId = btn.dataset['unitId'];
      if (unitId) handlers.onSelectBench(unitId);
    });
  });
  rootEl
    .querySelector<HTMLButtonElement>('[data-action="start-battle"]')
    ?.addEventListener('click', () => {
      handlers.onClearSelection();
      handlers.callbacks.onStartFloorBattle();
    });
}
