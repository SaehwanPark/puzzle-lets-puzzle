<script lang="ts">
  import type { FloorDef, FloorScoutPreview } from '../../../domain/run/run-types';
  import { buildNextFloorPreviewData } from '../formatters';
  import GimmickIcon from './GimmickIcon.svelte';

  interface Props {
    nextFloorPreview: FloorScoutPreview | null;
    fallbackFloor: FloorDef | undefined;
  }

  let { nextFloorPreview, fallbackFloor }: Props = $props();

  const data = $derived(nextFloorPreview ? buildNextFloorPreviewData(nextFloorPreview) : null);
</script>

{#if data}
  <div class="next-floor-preview-bar" data-role="next-floor-preview">
    <span class="next-floor-headline">{data.headline}</span>
    <span class="next-floor-tags">
      {#if data.tags.length === 0}
        <span class="next-floor-tag is-clean">초기 방해 없음</span>
      {:else}
        {#each data.tags as tag, i (`${tag.label}-${i}`)}
          <span class="next-floor-tag">
            {#if tag.icon}
              <GimmickIcon kind={tag.icon} size={14} />
            {/if}
            <span>{tag.label}</span>
          </span>
        {/each}
      {/if}
    </span>
  </div>
{:else if fallbackFloor}
  <div class="next-floor-preview-bar" data-role="next-floor-preview">
    {`다음 ${fallbackFloor.floorNumber}F · ${fallbackFloor.title}`}
  </div>
{/if}

<style>
  .next-floor-preview-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 6px 10px;
  }

  .next-floor-tags {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 5px;
  }

  .next-floor-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px 2px 4px;
    border-radius: 3px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text, #e5eaf2);
    background: var(--surface, #131720);
    border: 1px solid rgba(220, 227, 238, 0.14);
  }

  .next-floor-tag.is-clean {
    padding: 2px 8px;
    color: var(--text-sub, #9aa5b5);
    border-style: dashed;
  }
</style>
