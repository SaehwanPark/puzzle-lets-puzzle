<script lang="ts">
  import {
    getUnitEvolutionBranch,
    type UnitEvolutionCatalog,
  } from '../../../domain/run/run-evolution';
  import type { FloorDef, FloorScoutPreview, RunState } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import type { RunOverlayCallbacks } from '../../../ports/overlay';
  import { ATTR_LABEL, formatEnemyGimmickChip, summarizeBoardHazards } from '../formatters';
  import MiniBoard from './MiniBoard.svelte';
  import ScoutRosterCard from './ScoutRosterCard.svelte';

  interface Props {
    runState: RunState;
    floors: readonly FloorDef[];
    preview: FloorScoutPreview;
    benchRestPrecharge: boolean;
    activeUnits: readonly PartyUnit[];
    benchUnits: readonly PartyUnit[];
    skillKeyLabels: readonly [string, string, string, string];
    leaderSelectable: boolean;
    evolutionCatalog: UnitEvolutionCatalog | null;
    bookmarkNotice: string | null;
    callbacks: RunOverlayCallbacks;
  }

  let {
    runState,
    floors,
    preview,
    benchRestPrecharge,
    activeUnits,
    benchUnits,
    skillKeyLabels,
    leaderSelectable,
    evolutionCatalog,
    bookmarkNotice,
    callbacks,
  }: Props = $props();

  let selectedActiveSlot = $state<number | null>(null);
  let selectedBenchUnitId = $state<string | null>(null);
  let lastFloorIndex = $state(-1);

  $effect(() => {
    if (lastFloorIndex !== runState.floorIndex) {
      lastFloorIndex = runState.floorIndex;
      selectedActiveSlot = null;
      selectedBenchUnitId = null;
    }
  });

  const floor = $derived(preview.floor);
  const enemy = $derived(preview.enemyPreset);
  const gimmickChips = $derived(enemy.gimmicks.map((g) => formatEnemyGimmickChip(g)));
  const hazardChips = $derived(summarizeBoardHazards(preview));
  const hpPct = $derived(Math.max(0, Math.min(100, (runState.playerHp / runState.maxPlayerHp) * 100)));
  const atkPct = $derived(Math.round(runState.runModifiers.atkBonusRate * 100));

  const hintText = $derived(
    benchUnits.length === 0
      ? '♛ 클릭으로 리더 지정 · 2층 정찰부터 보관함 교체 가능'
      : selectedActiveSlot !== null
        ? `${skillKeyLabels[selectedActiveSlot] ?? ''} 슬롯 선택됨 — 아래 보관함 유닛을 클릭해 교체하세요`
        : selectedBenchUnitId !== null
          ? '보관함 유닛 선택됨 — 교체할 출전 슬롯(Q/W/E/R)을 클릭하세요'
          : '슬롯과 보관함 유닛을 클릭해 교체 · ♛ 클릭으로 리더 지정',
  );

  function getEvoBadge(unitId: string) {
    if (!Object.prototype.hasOwnProperty.call(runState.evolvedUnits, unitId)) return null;
    const branch = runState.evolvedUnits[unitId];
    if (!branch) return null;
    const def = getUnitEvolutionBranch(unitId, branch, evolutionCatalog ?? undefined);
    return {
      branch,
      cls: branch === 'A' ? 'is-branch-a' : 'is-branch-b',
      tip: def ? `${def.title} (${branch}분기): ${def.tagline}` : `${branch}분기 진화`,
    };
  }

  function getCdInfo(unitId: string) {
    const isRested = benchRestPrecharge && runState.restedUnitIds.includes(unitId);
    if (isRested) return { cls: 'is-rested', label: '휴식 완충' };
    const cd = Math.max(0, runState.unitCooldowns[unitId] ?? 0);
    if (cd > 0) return { cls: 'is-cd', label: `${cd}T 대기` };
    return { cls: 'is-ready', label: '0T 준비' };
  }

  function handleSelectActive(slot: number): void {
    if (selectedBenchUnitId !== null) {
      const benchId = selectedBenchUnitId;
      selectedActiveSlot = null;
      selectedBenchUnitId = null;
      callbacks.onSwapRosterUnit(slot, benchId);
      return;
    }
    selectedActiveSlot = selectedActiveSlot === slot ? null : slot;
  }

  function handleSelectBench(unitId: string): void {
    if (selectedActiveSlot !== null) {
      const slot = selectedActiveSlot;
      selectedActiveSlot = null;
      selectedBenchUnitId = null;
      callbacks.onSwapRosterUnit(slot, unitId);
      return;
    }
    selectedBenchUnitId = selectedBenchUnitId === unitId ? null : unitId;
  }

  function handleStartBattle(): void {
    selectedActiveSlot = null;
    selectedBenchUnitId = null;
    callbacks.onStartFloorBattle();
  }
</script>

<div class="scout-shell">
  <section class="scout-panel scout-enemy-panel" aria-label="이번 층 적 정찰 정보">
    <div class="scout-panel-head">
      <span class="scout-floor-pill">{floor.floorNumber}F / {floors.length}F</span>
      {#if floor.badge === 'boss'}
        <span class="scout-tier-badge is-boss">BOSS</span>
      {:else if floor.badge === 'mid_boss'}
        <span class="scout-tier-badge is-mid">MID BOSS</span>
      {/if}
      <h2 class="scout-title">{floor.title}</h2>
    </div>

    <div class="scout-enemy-card">
      <div class="enemy-title-group">
        <span class={`attr-pill bg-${enemy.attr}`}>{ATTR_LABEL[enemy.attr]}</span>
        <span class="scout-enemy-name">{enemy.name}</span>
      </div>
      <div class="scout-stat-grid">
        <div><span class="stat-k">HP</span><strong>{enemy.maxHp.toLocaleString()}</strong></div>
        <div><span class="stat-k">방어</span><strong>{enemy.defense}</strong></div>
        <div><span class="stat-k">공격 주기</span><strong>{enemy.attackIntervalTurns}턴</strong></div>
        <div><span class="stat-k">공격력</span><strong>{enemy.attackDamage}</strong></div>
      </div>
    </div>

    <div class="scout-section">
      <div class="scout-section-label">전투 기믹</div>
      <div class="scout-chip-row">
        {#if gimmickChips.length > 0}
          {#each gimmickChips as chip, i (`${chip.label}-${i}`)}
            <span class={`gimmick-badge ${chip.className}`} title={chip.tip}>{chip.label}</span>
          {/each}
        {:else}
          <span class="scout-muted-chip">전투 기믹 없음</span>
        {/if}
      </div>
    </div>

    <div class="scout-section">
      <div class="scout-section-label">초기 보드 방해 &amp; 예고 (출격 보드 동일)</div>
      <div class="scout-chip-row">
        {#if hazardChips.length > 0}
          {#each hazardChips as chip, i (`${chip.label}-${i}`)}
            <span class={`scout-hz-chip ${chip.className}`} title={chip.tip}>{chip.label}</span>
          {/each}
        {:else}
          <span class="scout-muted-chip">초기 방해 없음 (클린 보드)</span>
        {/if}
      </div>
      <MiniBoard {preview} />
    </div>
  </section>

  <section class="scout-panel scout-deck-panel" aria-label="출전 덱과 보관함 편성">
    <div class="scout-panel-head space-between">
      <div class="scout-title-group">
        <h2 class="scout-title">출전 덱 편성</h2>
        {#if atkPct > 0}
          <span class="run-mod-pill">런 공격력 +{atkPct}%</span>
        {/if}
      </div>
      <div class="scout-hp-inline">
        <span class="player-label">HP</span>
        <div class="hp-bar player-hp scout-hp-bar">
          <div class="hp-fill" style={`width:${hpPct}%`}></div>
          <span class="hp-text">{runState.playerHp} / {runState.maxPlayerHp}</span>
        </div>
      </div>
    </div>

    <p
      class="scout-hint"
      class:is-active={selectedActiveSlot !== null || selectedBenchUnitId !== null}
    >
      {hintText}
    </p>
    {#if bookmarkNotice}
      <div class="bookmark-notice-pill" data-role="bookmark-notice">{bookmarkNotice}</div>
    {/if}

    <div class="scout-section">
      <div class="scout-section-head">
        <div class="scout-section-label">출전 슬롯 ({activeUnits.length} / 4)</div>
        <div class="scout-role-legend">
          <span class="scout-role-tag is-leader-active">♛ 리더 효과</span>
          <span class="scout-counter-badge is-skill">서브 카운터</span>
        </div>
      </div>
      <div class="roster-grid">
        {#each activeUnits as unit, slotIndex (`${slotIndex}:${unit.id}`)}
          <ScoutRosterCard
            {unit}
            variant="active"
            {slotIndex}
            keyLabel={skillKeyLabels[slotIndex] ?? unit.skill.keyLabel}
            isLeader={slotIndex === runState.leaderSlotIndex}
            isSelected={selectedActiveSlot === slotIndex}
            {leaderSelectable}
            cdInfo={getCdInfo(unit.id)}
            evoBadge={getEvoBadge(unit.id)}
            {preview}
            onSelect={() => handleSelectActive(slotIndex)}
            onSelectLeader={() => callbacks.onSelectRunLeader(slotIndex)}
          />
        {/each}
      </div>
    </div>

    <div class="scout-section">
      <div class="scout-section-label">보관함 ({benchUnits.length}기)</div>
      {#if benchUnits.length > 0}
        <div class="bench-grid">
          {#each benchUnits as unit (unit.id)}
            <ScoutRosterCard
              {unit}
              variant="bench"
              isSelected={selectedBenchUnitId === unit.id}
              cdInfo={getCdInfo(unit.id)}
              evoBadge={getEvoBadge(unit.id)}
              {preview}
              onSelect={() => handleSelectBench(unit.id)}
            />
          {/each}
        </div>
      {:else}
        <div class="bench-empty">
          보관함이 비어 있습니다 · 1층 돌파 후 3중 택1로 5번째 유닛을 영입하면 교체가 열립니다
        </div>
      {/if}
    </div>

    <div class="scout-actions">
      <button
        type="button"
        class="ctrl-btn primary scout-launch-btn"
        data-action="start-battle"
        onclick={handleStartBattle}
      >
        {`${floor.floorNumber}층 전투 출격 →`}
      </button>
    </div>
  </section>
</div>
