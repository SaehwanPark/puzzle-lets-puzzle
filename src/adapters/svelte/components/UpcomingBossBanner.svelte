<script lang="ts">
  import type { UpcomingBossPreview } from '../../../domain/run/run-types';
  import { buildUpcomingBossSummary } from '../formatters';
  import GimmickIcon from './GimmickIcon.svelte';

  interface Props {
    upcomingBossPreview: UpcomingBossPreview | null;
    compact?: boolean;
  }

  let { upcomingBossPreview, compact = false }: Props = $props();

  const summary = $derived(
    upcomingBossPreview ? buildUpcomingBossSummary(upcomingBossPreview) : null,
  );
</script>

{#if summary}
  <aside
    class={['upcoming-boss-banner', compact && 'is-compact']}
    data-role="upcoming-boss-preview"
    aria-label={summary.headline}
  >
    <div class="upcoming-boss-head">
      <span class="upcoming-boss-label">{summary.headline}</span>
      <span class="upcoming-boss-meta">{summary.subline}</span>
    </div>
    <div class="upcoming-boss-chips">
      {#each summary.chips as chip, i (`${chip.label}-${i}`)}
        <span class={['upcoming-boss-chip', chip.icon && 'has-icon']}>
          {#if chip.icon}
            <GimmickIcon kind={chip.icon} size={15} />
          {/if}
          <span>{chip.label}</span>
        </span>
      {/each}
    </div>
  </aside>
{/if}

<style>
  .upcoming-boss-banner {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 8px 11px;
    border-radius: 4px;
    background: rgba(184, 74, 82, 0.08);
    border: 1px solid rgba(184, 74, 82, 0.3);
    text-align: left;
  }

  .upcoming-boss-banner.is-compact {
    width: 100%;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 6px 12px;
    padding: 6px 12px;
  }

  .upcoming-boss-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }

  .upcoming-boss-label {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #e0a3a8;
  }

  .upcoming-boss-meta {
    font-size: 10.5px;
    font-weight: 500;
    color: var(--text-sub, #9aa5b5);
  }

  .upcoming-boss-chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  .upcoming-boss-chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 10px;
    font-weight: 600;
    color: var(--text, #e5eaf2);
    background: rgba(14, 17, 24, 0.88);
    border: 1px solid rgba(184, 74, 82, 0.28);
  }

  .upcoming-boss-chip.has-icon {
    padding-left: 4px;
  }
</style>
