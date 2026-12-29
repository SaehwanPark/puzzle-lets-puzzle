import type { FloorDef, FloorScoutPreview, RunState } from '../../domain/run/run-types';
import type { Attribute, EnemyGimmick, OrbColor, PartyUnit } from '../../domain/types';
import type { RunOverlayCallbacks } from '../../ports/overlay';

const ATTR_LABEL: Readonly<Record<Attribute, string>> = {
  fire: '불',
  water: '물',
  wood: '목',
  light: '빛',
  dark: '암',
};

const ORB_SYMBOL: Readonly<Record<OrbColor, string>> = {
  fire: '▲',
  water: '●',
  wood: '◆',
  light: '★',
  dark: '☾',
  heal: '♥',
};

function formatEnemyGimmickChip(g: EnemyGimmick): {
  readonly className: string;
  readonly label: string;
  readonly tip: string;
} {
  switch (g.kind) {
    case 'COMBO_ABSORB':
      return {
        className: 'gimmick-combo',
        label: `${g.threshold}C↓ 흡수 ${g.remainingTurns}T`,
        tip: `${g.threshold + 1}콤보 이상 또는 흡수 무효 스킬로 돌파`,
      };
    case 'DAMAGE_VOID':
      return {
        className: 'gimmick-void',
        label: `${g.threshold}↑ 무효${g.remainingTurns !== null ? ` ${g.remainingTurns}T` : ''}`,
        tip: `3×3 정사각형 관통 또는 ${g.threshold} 미만으로 타격`,
      };
    case 'ATTRIBUTE_ABSORB':
      return {
        className: `gimmick-attr attr-${g.attr}`,
        label: `${ATTR_LABEL[g.attr]} 흡수 ${g.remainingTurns}T`,
        tip: `${ATTR_LABEL[g.attr]} 속성 회피, 턴 대기, 또는 흡수 무효 스킬`,
      };
    case 'RESOLVE': {
      const pct = Math.round(g.minHpRatio * 100);
      return {
        className: 'gimmick-resolve',
        label: `근성 ${pct}%`,
        tip: `HP ${pct}% 이상에서 1로 생존 · 세로 회복 1줄(추가타)로 마무리`,
      };
    }
  }
}

function summarizeBoardHazards(preview: FloorScoutPreview): readonly {
  readonly label: string;
  readonly className: string;
  readonly tip: string;
}[] {
  const chips: { label: string; className: string; tip: string }[] = [];
  let lockCount = 0;
  let darkCount = 0;
  for (const row of preview.board.cells) {
    for (const orb of row) {
      if (orb.lockHp > 0) lockCount += 1;
      if (orb.blindTurns > 0) darkCount += 1;
    }
  }
  const poisonCount = Object.keys(preview.hazards.poisonByCell).length;
  const cloudCount = Object.keys(preview.hazards.cloudByCell).length;
  const tapeCount = Object.keys(preview.hazards.tapeByCell).length;
  const wireCount = Object.keys(preview.hazards.wireByEdge).length;

  if (lockCount > 0) {
    chips.push({
      label: `잠금 ${lockCount}칸`,
      className: 'hz-lock',
      tip: '우클릭 2×2 회전 2회 또는 L자로 해제',
    });
  }
  if (darkCount > 0) {
    chips.push({
      label: `초암흑 ${darkCount}칸`,
      className: 'hz-dark',
      tip: '십자 매칭으로 정화',
    });
  }
  if (cloudCount > 0) {
    chips.push({
      label: `구름 ${cloudCount}칸`,
      className: 'hz-cloud',
      tip: '커서 주변 3×3 투시',
    });
  }
  if (poisonCount > 0) {
    chips.push({
      label: `독 ${poisonCount}칸`,
      className: 'hz-poison',
      tip: 'Space 부유 회피 또는 붓질 정화',
    });
  }
  if (tapeCount > 0) {
    chips.push({
      label: `테이프 ${tapeCount}칸`,
      className: 'hz-tape',
      tip: 'Space 홀드 부유로 통과',
    });
  }
  if (wireCount > 0) {
    chips.push({
      label: `고압 전선 ${wireCount}선`,
      className: 'hz-wire',
      tip: 'Space 부유 통과(무감전) 또는 대각선 끝점 스침',
    });
  }
  for (const tg of preview.telegraphedHazards) {
    const count = tg.hazard.kind === 'wire' ? tg.hazard.edges.length : tg.hazard.coords.length;
    const unit = tg.hazard.kind === 'wire' ? '선' : '칸';
    const nameMap: Readonly<Record<string, string>> = {
      lock: '잠금',
      dark: '초암흑',
      cloud: '구름',
      poison: '독',
      tape: '테이프',
      wire: '전선',
    };
    chips.push({
      label: `예고(${tg.turnsUntilApply}T): ${nameMap[tg.hazard.kind] ?? tg.hazard.kind} ${count}${unit}`,
      className: 'hz-telegraph',
      tip: '점선 칸/경계로 다음 적 행동 후 생성',
    });
  }
  return chips;
}

function buildMiniBoardHtml(preview: FloorScoutPreview): string {
  const { rows, cols } = preview.board.dims;
  const telegraphedCells = new Set<string>();
  const wireRight = new Set<string>();
  const wireBottom = new Set<string>();

  for (const wire of Object.values(preview.hazards.wireByEdge)) {
    const keyA = `${wire.a.row},${wire.a.col}`;
    if (wire.a.row === wire.b.row && wire.b.col === wire.a.col + 1) {
      wireRight.add(keyA);
    } else if (wire.a.col === wire.b.col && wire.b.row === wire.a.row + 1) {
      wireBottom.add(keyA);
    }
  }
  for (const tg of preview.telegraphedHazards) {
    if (tg.hazard.kind === 'wire') continue;
    for (const coord of tg.hazard.coords) {
      telegraphedCells.add(`${coord.row},${coord.col}`);
    }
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
      const symbol = orb.blindTurns > 0 ? '?' : ORB_SYMBOL[orb.color];
      cells.push(`<span class="${classes.join(' ')}">${symbol}</span>`);
    }
  }
  return `<div class="mini-board" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">${cells.join('')}</div>`;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Vanilla DOM overlay for Slice 3a run phases (SCOUT / FLOOR_CLEAR / RUN_VICTORY / RUN_DEFEAT).
 * Hidden completely during BATTLE so there are zero overlay DOM updates per frame.
 */
export class RunDomOverlay {
  private readonly rootEl: HTMLDivElement;
  private readonly callbacks: RunOverlayCallbacks;
  private selectedActiveSlot: number | null = null;
  private selectedBenchUnitId: string | null = null;
  private lastFloorIndex = -1;

  constructor(container: HTMLElement, callbacks: RunOverlayCallbacks) {
    this.callbacks = callbacks;
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'run-overlay hidden';
    this.rootEl.setAttribute('data-role', 'run-overlay');
    container.appendChild(this.rootEl);
  }

  hide(): void {
    this.rootEl.classList.add('hidden');
  }

  sync(
    state: RunState,
    floors: readonly FloorDef[],
    preview: FloorScoutPreview | null,
    benchRestPrecharge: boolean,
    activeUnits: readonly PartyUnit[],
    benchUnits: readonly PartyUnit[],
    skillKeyLabels: readonly [string, string, string, string],
    leaderSelectable: boolean,
  ): void {
    if (state.phase === 'BATTLE') {
      this.hide();
      return;
    }

    if (this.lastFloorIndex !== state.floorIndex) {
      this.selectedActiveSlot = null;
      this.selectedBenchUnitId = null;
      this.lastFloorIndex = state.floorIndex;
    }

    this.rootEl.classList.remove('hidden');

    if (state.phase === 'SCOUT' && preview !== null) {
      this.renderScout(
        state,
        floors,
        preview,
        benchRestPrecharge,
        activeUnits,
        benchUnits,
        skillKeyLabels,
        leaderSelectable,
      );
      return;
    }

    if (state.phase === 'FLOOR_CLEAR') {
      this.renderFloorClear(state, floors, benchRestPrecharge);
      return;
    }

    this.renderRunEnd(state, floors);
  }

  private renderScout(
    state: RunState,
    floors: readonly FloorDef[],
    preview: FloorScoutPreview,
    benchRestPrecharge: boolean,
    activeUnits: readonly PartyUnit[],
    benchUnits: readonly PartyUnit[],
    skillKeyLabels: readonly [string, string, string, string],
    leaderSelectable: boolean,
  ): void {
    const floor = preview.floor;
    const enemy = preview.enemyPreset;
    const totalFloors = floors.length;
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

    const activeCardsHtml = activeUnits
      .map((unit, slotIndex) => {
        const keyLabel = skillKeyLabels[slotIndex] ?? unit.skill.keyLabel;
        const isLeader = slotIndex === state.leaderSlotIndex;
        const isSelected = this.selectedActiveSlot === slotIndex;
        const isRested = benchRestPrecharge && state.restedUnitIds.includes(unit.id);
        const cd = isRested ? 0 : Math.max(0, state.unitCooldowns[unit.id] ?? 0);
        const cdBadge =
          cd > 0
            ? `<span class="roster-cd-badge is-cd">${cd}T 대기</span>`
            : isRested
              ? '<span class="roster-cd-badge is-rested">휴식 완충</span>'
              : '<span class="roster-cd-badge is-ready">0T 준비</span>';
        const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
        const attrText = `${ATTR_LABEL[unit.mainAttr]}${unit.subAttr ? `/${ATTR_LABEL[unit.subAttr]}` : ''}`;
        return `
          <div class="roster-slot-wrap">
            <button
              type="button"
              class="leader-crown-btn${isLeader ? ' is-active' : ''}"
              data-action="select-leader"
              data-slot="${slotIndex}"
              ${!leaderSelectable || isLeader ? 'disabled' : ''}
              title="${escapeHtml(unit.leaderSkill ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}` : '리더 스킬 없음')}"
            >${isLeader ? '♛ 리더' : '♛'}</button>
            <button
              type="button"
              class="roster-card attr-${unit.mainAttr}${isLeader ? ' is-leader' : ''}${isSelected ? ' is-selected' : ''}"
              data-action="pick-active"
              data-slot="${slotIndex}"
              title="${escapeHtml(`${unit.name} (${attrText}) — ${unit.skill.description}`)}"
            >
              <div class="attr-split-bar"><span class="split-main bg-${unit.mainAttr}"></span>${subBar}</div>
              <div class="card-top-row"><kbd>${escapeHtml(keyLabel)}</kbd>${cdBadge}</div>
              <div class="unit-name">${escapeHtml(unit.name)}</div>
              <div class="roster-skill-line">${escapeHtml(unit.skill.shortLabel)}</div>
              <div class="roster-attr-line">${escapeHtml(attrText)}${unit.leaderSkill ? ` · ${escapeHtml(unit.leaderSkill.name)}` : ''}</div>
            </button>
          </div>
        `;
      })
      .join('');

    const benchCardsHtml = benchUnits
      .map((unit) => {
        const isSelected = this.selectedBenchUnitId === unit.id;
        const isRested = benchRestPrecharge && state.restedUnitIds.includes(unit.id);
        const cd = isRested ? 0 : Math.max(0, state.unitCooldowns[unit.id] ?? 0);
        const cdBadge = isRested
          ? '<span class="roster-cd-badge is-rested">휴식 완충</span>'
          : cd > 0
            ? `<span class="roster-cd-badge is-cd">${cd}T 대기</span>`
            : '<span class="roster-cd-badge is-ready">0T 준비</span>';
        const subBar = unit.subAttr ? `<span class="split-sub bg-${unit.subAttr}"></span>` : '';
        const attrText = `${ATTR_LABEL[unit.mainAttr]}${unit.subAttr ? `/${ATTR_LABEL[unit.subAttr]}` : ''}`;
        return `
          <button
            type="button"
            class="bench-card attr-${unit.mainAttr}${isSelected ? ' is-selected' : ''}"
            data-action="pick-bench"
            data-unit-id="${escapeHtml(unit.id)}"
            title="${escapeHtml(`${unit.name} (${attrText}) — ${unit.skill.description}`)}"
          >
            <div class="attr-split-bar"><span class="split-main bg-${unit.mainAttr}"></span>${subBar}</div>
            <div class="card-top-row"><span class="bench-name">${escapeHtml(unit.name)}</span>${cdBadge}</div>
            <div class="roster-skill-line">${escapeHtml(unit.skill.shortLabel)} · ${escapeHtml(attrText)}</div>
          </button>
        `;
      })
      .join('');

    const hintText =
      this.selectedActiveSlot !== null
        ? `${skillKeyLabels[this.selectedActiveSlot] ?? ''} 슬롯 선택됨 — 아래 보관함 유닛을 클릭해 교체하세요`
        : this.selectedBenchUnitId !== null
          ? '보관함 유닛 선택됨 — 교체할 출전 슬롯(Q/W/E/R)을 클릭하세요'
          : '슬롯과 보관함 유닛을 클릭해 교체 · ♛ 클릭으로 리더 지정';

    this.rootEl.innerHTML = `
      <div class="scout-shell">
        <section class="scout-panel scout-enemy-panel" aria-label="이번 층 적 정찰 정보">
          <div class="scout-panel-head">
            <span class="scout-floor-pill">${floor.floorNumber}F / ${totalFloors}F</span>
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
            <h2 class="scout-title">출전 덱 편성</h2>
            <div class="scout-hp-inline">
              <span class="player-label">HP</span>
              <div class="hp-bar player-hp scout-hp-bar">
                <div class="hp-fill" style="width:${hpPct}%"></div>
                <span class="hp-text">${state.playerHp} / ${state.maxPlayerHp}</span>
              </div>
            </div>
          </div>

          <p class="scout-hint${this.selectedActiveSlot !== null || this.selectedBenchUnitId !== null ? ' is-active' : ''}">${escapeHtml(hintText)}</p>

          <div class="scout-section">
            <div class="scout-section-label">출전 슬롯 (${activeUnits.length} / 4)</div>
            <div class="roster-grid">${activeCardsHtml}</div>
          </div>

          <div class="scout-section">
            <div class="scout-section-label">보관함 (${benchUnits.length}기)</div>
            <div class="bench-grid">${benchCardsHtml}</div>
          </div>

          <div class="scout-actions">
            <button type="button" class="ctrl-btn primary scout-launch-btn" data-action="start-battle">
              ${floor.floorNumber}층 전투 출격 →
            </button>
          </div>
        </section>
      </div>
    `;

    this.rootEl
      .querySelectorAll<HTMLButtonElement>('[data-action="select-leader"]')
      .forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const slot = Number.parseInt(btn.dataset['slot'] ?? '', 10);
          if (Number.isInteger(slot)) {
            this.callbacks.onSelectRunLeader(slot);
          }
        });
      });

    this.rootEl
      .querySelectorAll<HTMLButtonElement>('[data-action="pick-active"]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const slot = Number.parseInt(btn.dataset['slot'] ?? '', 10);
          if (!Number.isInteger(slot)) return;
          if (this.selectedBenchUnitId !== null) {
            const benchId = this.selectedBenchUnitId;
            this.selectedActiveSlot = null;
            this.selectedBenchUnitId = null;
            this.callbacks.onSwapRosterUnit(slot, benchId);
            return;
          }
          this.selectedActiveSlot = this.selectedActiveSlot === slot ? null : slot;
          this.renderScout(
            state,
            floors,
            preview,
            benchRestPrecharge,
            activeUnits,
            benchUnits,
            skillKeyLabels,
            leaderSelectable,
          );
        });
      });

    this.rootEl.querySelectorAll<HTMLButtonElement>('[data-action="pick-bench"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const unitId = btn.dataset['unitId'];
        if (!unitId) return;
        if (this.selectedActiveSlot !== null) {
          const slot = this.selectedActiveSlot;
          this.selectedActiveSlot = null;
          this.selectedBenchUnitId = null;
          this.callbacks.onSwapRosterUnit(slot, unitId);
          return;
        }
        this.selectedBenchUnitId = this.selectedBenchUnitId === unitId ? null : unitId;
        this.renderScout(
          state,
          floors,
          preview,
          benchRestPrecharge,
          activeUnits,
          benchUnits,
          skillKeyLabels,
          leaderSelectable,
        );
      });
    });

    this.rootEl
      .querySelector<HTMLButtonElement>('[data-action="start-battle"]')
      ?.addEventListener('click', () => {
        this.selectedActiveSlot = null;
        this.selectedBenchUnitId = null;
        this.callbacks.onStartFloorBattle();
      });
  }

  private renderFloorClear(
    state: RunState,
    floors: readonly FloorDef[],
    benchRestPrecharge: boolean,
  ): void {
    const floor = floors[state.floorIndex];
    const nextFloor = floors[state.floorIndex + 1];
    const healLine =
      state.lastFloorHealAmount > 0
        ? `자동 회복 +${state.lastFloorHealAmount} HP → ${state.playerHp} / ${state.maxPlayerHp}`
        : `최대 HP 유지 (${state.playerHp} / ${state.maxPlayerHp})`;
    const restLine = benchRestPrecharge
      ? `보관함 대기 ${state.restedUnitIds.length}기: 다음 층 출전 시 쿨타임 0T 완충`
      : '';

    this.rootEl.innerHTML = `
      <div class="run-banner-card">
        <div class="scout-floor-pill">${floor?.floorNumber ?? state.floorIndex + 1}F CLEAR</div>
        <h2 class="end-banner-title">${escapeHtml(floor?.title ?? '층')} 돌파!</h2>
        <div class="end-banner-sub">${state.lastBattleTurns}턴 클리어 · ${escapeHtml(healLine)}</div>
        ${restLine ? `<div class="run-banner-note">${escapeHtml(restLine)}</div>` : ''}
        <button type="button" class="ctrl-btn primary" data-action="advance-floor">
          ${nextFloor ? `${nextFloor.floorNumber}층 정찰하기 →` : '다음 층 정찰'}
        </button>
      </div>
    `;

    this.rootEl
      .querySelector<HTMLButtonElement>('[data-action="advance-floor"]')
      ?.addEventListener('click', () => this.callbacks.onAdvanceFloor());
  }

  private renderRunEnd(state: RunState, floors: readonly FloorDef[]): void {
    const isVictory = state.phase === 'RUN_VICTORY';
    const floor = floors[state.floorIndex];
    const title = isVictory
      ? `${floors.length}층 보스 격파 · 런 승리!`
      : `${floor?.floorNumber ?? state.floorIndex + 1}층에서 쓰러졌습니다`;
    const sub = isVictory
      ? `총 ${state.totalTurnsPlayed}턴 · 남은 HP ${state.playerHp} / ${state.maxPlayerHp}`
      : `총 ${state.totalTurnsPlayed}턴 진행`;

    this.rootEl.innerHTML = `
      <div class="run-banner-card${isVictory ? ' is-victory' : ' is-defeat'}">
        <div class="scout-floor-pill">${isVictory ? 'RUN VICTORY' : 'RUN DEFEAT'}</div>
        <h2 class="end-banner-title">${escapeHtml(title)}</h2>
        <div class="end-banner-sub">${escapeHtml(sub)}</div>
        <button type="button" class="ctrl-btn primary" data-action="restart-run">
          새 런 시작
        </button>
      </div>
    `;

    this.rootEl
      .querySelector<HTMLButtonElement>('[data-action="restart-run"]')
      ?.addEventListener('click', () => this.callbacks.onRestartRun());
  }

  destroy(): void {
    this.rootEl.remove();
  }
}
