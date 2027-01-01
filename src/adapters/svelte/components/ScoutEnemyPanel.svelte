<script lang="ts">
  import { floorZoneIndex } from '../../../domain/run/run-battle-bridge';
  import type {
    FloorDef,
    FloorScoutPreview,
    UpcomingBossPreview,
  } from '../../../domain/run/run-types';
  import {
    ATTR_LABEL,
    formatEnemyDisplayName,
    formatEnemyGimmickChip,
    phaseWarning,
    summarizeBoardHazards,
  } from '../formatters';
  import EncounterCards from './EncounterCards.svelte';
  import GimmickIcon from './GimmickIcon.svelte';
  import MiniBoard from './MiniBoard.svelte';
  import UpcomingBossBanner from './UpcomingBossBanner.svelte';

  interface Props {
    preview: FloorScoutPreview;
    upcomingBossPreview: UpcomingBossPreview | null;
    floorsCount: number;
    playerHp: number;
  }

  let { preview, upcomingBossPreview, floorsCount, playerHp }: Props = $props();

  const floor: FloorDef = $derived(preview.floor);
  const zoneIndex = $derived(floorZoneIndex(floor));
  const enemy = $derived(preview.enemyPreset);
  const cycle = $derived(enemy.attackCycle);
  const gimmickChips = $derived(enemy.gimmicks.map((g) => formatEnemyGimmickChip(g)));
  const hazardChips = $derived(summarizeBoardHazards(preview));
</script>

<section class="scout-panel scout-enemy-panel" aria-label="이번 층 적 정찰 정보">
  <div class="scout-panel-head">
    <span class="scout-floor-pill">{`${floor.zone?.name ?? zoneIndex + '구역'} · ${floor.floorNumber}F / ${floorsCount}F`}</span>
    {#if floor.badge === 'boss'}
      <span class="scout-tier-badge is-boss">BOSS</span>
    {:else if floor.badge === 'mid_boss'}
      <span class="scout-tier-badge is-mid">MID BOSS</span>
    {:else if floor.badge === 'rest' || floor.badge === 'elite'}
      <span class="scout-tier-badge is-mid">{floor.badge === 'rest' ? '정비' : '정예'}</span>
    {/if}
    <h2 class="scout-title">{floor.title}</h2>
  </div>

  {#if floor.briefing}
    <div class="briefing">{floor.briefing}</div>
  {/if}
  <UpcomingBossBanner {upcomingBossPreview} />

  {#if preview.encounter.enemies.length > 1}
    <EncounterCards encounter={preview.encounter} source={{ scoutHp: playerHp }} telegraphs={preview.telegraphedHazards} />
  {:else}
  <div class="scout-enemy-card">
    <div class="enemy-title-group">
      <span class={`attr-pill bg-${enemy.attr}`}>{ATTR_LABEL[enemy.attr]}</span>
      <span class="scout-enemy-name">{formatEnemyDisplayName(enemy.name)}</span>
    </div>
    <div class="scout-stat-grid">
      <div><span class="stat-k">HP</span><strong>{enemy.maxHp.toLocaleString()}</strong></div>
      <div><span class="stat-k">방어</span><strong>{enemy.defense}</strong></div>
      {#if cycle}
        <div><span class="stat-k">{enemy.attackIntervalTurns}턴째 · 평타</span><strong>{enemy.attackDamage} 피해</strong></div>
        <div><span class="stat-k">{enemy.attackIntervalTurns + cycle.chargeTurns}턴째 · 강타</span><strong>{cycle.heavyDamage} 피해</strong></div>
      {:else}
        <div><span class="stat-k">공격 주기</span><strong>{enemy.attackIntervalTurns}턴</strong></div>
        <div><span class="stat-k">공격력</span><strong>{enemy.attackDamage}</strong></div>
      {/if}
    </div>
    {#if cycle}
      <div class="rhythm">
        평타 → {cycle.chargeTurns}턴 차지 끝에 강타 → 반격 없는 공세 창 {cycle.openingTurns}턴 → 반복
        <span>
          경감 전 합계 {enemy.attackDamage + cycle.heavyDamage} · 내 HP {playerHp}
          {#if cycle.heavyLeavesOneHp}
            · 강타로는 HP가 1 아래로 내려가지 않습니다.
          {:else if enemy.attackDamage + cycle.heavyDamage >= playerHp}
            <b> · 회복이나 경감 없이 둘 다 맞으면 치명적입니다.</b>
          {/if}
        </span>
      </div>
    {/if}
  </div>

  <div class="scout-section">
    <div class="scout-section-label">전투 기믹</div>
    <div class="scout-chip-row">
      {#if gimmickChips.length > 0}
        {#each gimmickChips as chip, i (`${chip.label}-${i}`)}
          <span class={['gimmick-badge', chip.icon && 'has-icon', chip.className]} title={chip.tip}>
            {#if chip.icon}
              <GimmickIcon kind={chip.icon} size={14} />
            {/if}
            <span>{chip.label}</span>
          </span>
        {/each}
      {:else if !enemy.phaseTransition}
        <span class="scout-muted-chip">전투 기믹 없음</span>
      {/if}
      {#if enemy.phaseTransition}
        <span class="gimmick-badge gimmick-phase">{phaseWarning(enemy.phaseTransition)}</span>
      {/if}
    </div>
  </div>

  {/if}
  <div class="scout-section">
    <div class="scout-section-label">초기 보드 방해 &amp; 예고 (출격 보드 동일)</div>
    <div class="scout-chip-row">
      {#if hazardChips.length > 0}
        {#each hazardChips as chip, i (`${chip.label}-${i}`)}
          <span class={['scout-hz-chip', chip.icon && 'has-icon', chip.className]} title={chip.tip}>
            {#if chip.icon}
              <GimmickIcon kind={chip.icon} size={14} />
            {/if}
            <span>{chip.label}</span>
          </span>
        {/each}
      {:else}
        <span class="scout-muted-chip">초기 방해 없음 (클린 보드)</span>
      {/if}
    </div>
    <MiniBoard {preview} />
  </div>
</section>

<style>
  .briefing { color: #d6c6aa; font-size: 12px; line-height: 1.5; }
  .rhythm {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    line-height: 1.55;
  }
  .rhythm b { color: #ff9e92; }
  .rhythm span {
    display: block;
    font-size: 11px;
    color: var(--text-sub);
  }
</style>
