<script lang="ts">
  import { tick } from 'svelte';
  import {
    getUnitEvolutionBranch,
    type UnitEvolutionCatalog,
  } from '../../../domain/run/run-evolution';
  import type {
    FloorDef,
    FloorScoutPreview,
    RunState,
    UpcomingBossPreview,
  } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import { runSkillStatus } from '../../../domain/run/run-battle-bridge';
  import type { CompareDeck } from '../deck-comparison';
  import DeckComparisonDialog from './DeckComparisonDialog.svelte';
  import type { RunOverlayCallbacks } from '../../../ports/overlay';
  import ScoutEnemyPanel from './ScoutEnemyPanel.svelte';
  import ScoutCounterGuide from './ScoutCounterGuide.svelte';
  import ScoutRosterCard from './ScoutRosterCard.svelte';

  interface Props {
    compareDeck: CompareDeck;
    runState: RunState;
    floors: readonly FloorDef[];
    preview: FloorScoutPreview;
    upcomingBossPreview: UpcomingBossPreview | null;
    benchRestPrecharge: boolean;
    brushCleanses: boolean;
    activeUnits: readonly PartyUnit[];
    benchUnits: readonly PartyUnit[];
    skillKeyLabels: readonly [string, string, string, string];
    leaderSelectable: boolean;
    evolutionCatalog: UnitEvolutionCatalog | null;
    scoutNotice: string | null;
    callbacks: RunOverlayCallbacks;
  }

  let {
    compareDeck,
    runState,
    floors,
    preview,
    upcomingBossPreview,
    benchRestPrecharge,
    brushCleanses,
    activeUnits,
    benchUnits,
    skillKeyLabels,
    leaderSelectable,
    evolutionCatalog,
    scoutNotice,
    callbacks,
  }: Props = $props();

  let deckPanel: HTMLElement;
  let selectedActiveSlot = $state<number | null>(null);
  let selectedBenchUnitId = $state<string | null>(null);
  let leaderCandidate = $state<number | null>(null);
  let lastFloorIndex = $state(-1);

  $effect(() => {
    if (lastFloorIndex !== runState.floorIndex) {
      lastFloorIndex = runState.floorIndex;
      resetSelection();
    }
  });

  const floor = $derived(preview.floor);
  const hpPct = $derived(Math.max(0, Math.min(100, (runState.playerHp / runState.maxPlayerHp) * 100)));
  const hpTone = $derived(hpPct <= 20 ? 'is-crit' : hpPct <= 35 ? 'is-low' : '');
  const atkPct = $derived(Math.round(runState.runModifiers.atkBonusRate * 100));
  const firstFloorHint = $derived(
    floor.floorNumber !== 1 ? undefined
      : preview.encounter.enemies.some((enemy) => enemy.allyGuard)
        ? '수호자를 격파해 장벽을 없애거나, 진자를 노려 큰 강타를 막으세요.'
      : preview.enemyPreset.attackCycle
        ? '강타 전에 격파하거나 회복·경감으로 버틴 뒤 공세 창을 노리세요.'
      : preview.encounter.enemies.some((enemy) => enemy.gimmicks.length)
        ? '적을 쓰러뜨리면 그 적의 예고만 취소됩니다. 이미 생긴 방해는 남아요.'
        : activeUnits[runState.leaderSlotIndex]?.leaderSkill?.firstFloorHint,
  );

  const hintText = $derived(
    benchUnits.length === 0
      ? firstFloorHint
        ? `왕관으로 리더 비교 · ${firstFloorHint}`
        : '왕관으로 리더 비교 · 2층 정찰부터 보관함 교체 가능'
      : selectedActiveSlot !== null
        ? `${skillKeyLabels[selectedActiveSlot] ?? ''} 슬롯 선택됨 · 보관함에서 비교할 유닛을 고르세요`
        : selectedBenchUnitId !== null
          ? '보관함 유닛 선택됨 · 비교할 출전 슬롯을 고르세요'
          : '출전 슬롯과 보관함 유닛을 골라 비교 후 교체 · 왕관으로 리더 비교',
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
    const { rested, remainingCooldown: cd } = runSkillStatus(runState, benchRestPrecharge, unitId);
    if (rested) return { cls: 'is-rested', label: '휴식 완충' };
    if (cd > 0) return { cls: 'is-cd', label: `${cd}T 대기` };
    return { cls: 'is-ready', label: '0T 준비' };
  }

  function handleSelectActive(slot: number): void {
    selectedActiveSlot = selectedActiveSlot === slot ? null : slot;
  }

  function handleSelectBench(unitId: string): void {
    selectedBenchUnitId = selectedBenchUnitId === unitId ? null : unitId;
  }

  function resetSelection(): void {
    leaderCandidate = null;
    selectedActiveSlot = null;
    selectedBenchUnitId = null;
  }

  async function confirmSelection(slot: number): Promise<void> {
    const benchId = selectedBenchUnitId;
    const movingCrown = leaderCandidate !== null;
    resetSelection();
    if (movingCrown) callbacks.onSelectRunLeader(slot);
    else if (benchId !== null) callbacks.onSwapRosterUnit(slot, benchId);
    // The old card disappears on swap, and the new leader's crown becomes disabled.
    await tick();
    deckPanel?.querySelector<HTMLButtonElement>(`[data-action="pick-active"][data-slot="${slot}"]`)?.focus();
  }

  function handleStartBattle(): void {
    resetSelection();
    callbacks.onStartFloorBattle();
  }
</script>

<div class="scout-shell">
  <ScoutEnemyPanel playerHp={runState.playerHp} {preview} {upcomingBossPreview} floorsCount={floors.length} />

  <section bind:this={deckPanel} class="scout-panel scout-deck-panel" aria-label="출전 덱과 보관함 편성">
    <div class="scout-panel-head space-between">
      <div class="scout-title-group">
        <h2 class="scout-title">출전 덱 편성</h2>
        {#if atkPct > 0}
          <span class="run-mod-pill">런 공격력 +{atkPct}%</span>
        {/if}
      </div>
      <div class="scout-hp-inline">
        <span class="player-label">HP</span>
        <div class={['hp-bar', 'player-hp', 'scout-hp-bar', hpTone]}>
          <div class="hp-fill" style={`width:${hpPct}%`}></div>
        </div>
        <span class="hp-readout">
          <strong>{runState.playerHp.toLocaleString('en-US')}</strong>{` / ${runState.maxPlayerHp.toLocaleString('en-US')}`}
        </span>
      </div>
      <button
        type="button"
        class="ctrl-btn primary scout-launch-btn"
        data-action="start-battle"
        onclick={handleStartBattle}
      >
        {`${floor.floorNumber}층 전투 출격 →`}
      </button>
    </div>

    <p
      class={[
        'scout-hint',
        (selectedActiveSlot !== null || selectedBenchUnitId !== null) && 'is-active',
      ]}
    >
      {hintText}
    </p>
    {#if scoutNotice}
      <div class="bookmark-notice-pill" data-role="bookmark-notice">{scoutNotice}</div>
    {/if}

    <ScoutCounterGuide {preview} {runState} {activeUnits} {benchUnits} {benchRestPrecharge} {brushCleanses} />

    <div class="scout-section">
      <div class="scout-section-head">
        <div class="scout-section-label">출전 슬롯 ({activeUnits.length} / 4)</div>
        <div class="scout-role-legend" aria-label="역할 범례">
          <span class="scout-legend-item is-leader">
            <span class="scout-legend-dot" aria-hidden="true"></span>
            리더 효과
          </span>
          <span class="scout-legend-item is-counter">
            <span class="scout-legend-dot" aria-hidden="true"></span>
            서브 카운터
          </span>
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
            onSelectLeader={() => (leaderCandidate = slotIndex)}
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
  </section>
</div>

{#if leaderCandidate !== null}
  <DeckComparisonDialog
    {compareDeck}
    mode="leader"
    initialSlot={leaderCandidate}
    onCancel={() => (leaderCandidate = null)}
    onConfirm={confirmSelection}
  />
{:else if selectedBenchUnitId !== null && selectedActiveSlot !== null}
  <DeckComparisonDialog
    {compareDeck}
    mode="swap"
    unitId={selectedBenchUnitId}
    initialSlot={selectedActiveSlot}
    onCancel={resetSelection}
    onConfirm={confirmSelection}
  />
{/if}
