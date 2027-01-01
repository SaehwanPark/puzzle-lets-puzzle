<script lang="ts">
  import { getZoneIndex } from '../../../domain/run/run-battle-bridge';
  import type {
    FloorDef,
    FloorScoutPreview,
    UpcomingBossPreview,
  } from '../../../domain/run/run-types';
  import {
    ATTR_LABEL,
    formatEnemyDisplayName,
    formatEnemyGimmickChip,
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
  }

  let { preview, upcomingBossPreview, floorsCount }: Props = $props();

  const floor: FloorDef = $derived(preview.floor);
  const zoneIndex = $derived(getZoneIndex(floor.floorNumber));
  const enemy = $derived(preview.enemyPreset);
  const gimmickChips = $derived(enemy.gimmicks.map((g) => formatEnemyGimmickChip(g)));
  const hazardChips = $derived(summarizeBoardHazards(preview));
</script>

<section class="scout-panel scout-enemy-panel" aria-label="이번 층 적 정찰 정보">
  <div class="scout-panel-head">
    <span class="scout-floor-pill">{`${zoneIndex}구역 · ${floor.floorNumber}F / ${floorsCount}F`}</span>
    {#if floor.badge === 'boss'}
      <span class="scout-tier-badge is-boss">BOSS</span>
    {:else if floor.badge === 'mid_boss'}
      <span class="scout-tier-badge is-mid">MID BOSS</span>
    {/if}
    <h2 class="scout-title">{floor.title}</h2>
  </div>

  <UpcomingBossBanner {upcomingBossPreview} />

  {#if preview.encounter.enemies.length > 1}
    <EncounterCards encounter={preview.encounter} telegraphs={preview.telegraphedHazards} />
  {:else}
  <div class="scout-enemy-card">
    <div class="enemy-title-group">
      <span class={`attr-pill bg-${enemy.attr}`}>{ATTR_LABEL[enemy.attr]}</span>
      <span class="scout-enemy-name">{formatEnemyDisplayName(enemy.name)}</span>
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
          <span class={['gimmick-badge', chip.icon && 'has-icon', chip.className]} title={chip.tip}>
            {#if chip.icon}
              <GimmickIcon kind={chip.icon} size={14} />
            {/if}
            <span>{chip.label}</span>
          </span>
        {/each}
      {:else}
        <span class="scout-muted-chip">전투 기믹 없음</span>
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
