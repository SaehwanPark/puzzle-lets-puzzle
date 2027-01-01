<script lang="ts">
  import type { FloorScoutPreview } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import { getFloorCounterMatches } from '../../../sim/run/run-scout-eval';
  import { formatAttrPair } from '../formatters';

  interface Props {
    unit: PartyUnit;
    variant: 'active' | 'bench';
    slotIndex?: number;
    keyLabel?: string;
    isLeader?: boolean;
    isSelected: boolean;
    leaderSelectable?: boolean;
    cdInfo: { readonly cls: string; readonly label: string };
    evoBadge: { readonly branch: 'A' | 'B'; readonly cls: string; readonly tip: string } | null;
    preview: FloorScoutPreview;
    onSelect: () => void;
    onSelectLeader?: () => void;
  }

  let {
    unit,
    variant,
    slotIndex,
    keyLabel,
    isLeader = false,
    isSelected,
    leaderSelectable = false,
    cdInfo,
    evoBadge,
    preview,
    onSelect,
    onSelectLeader,
  }: Props = $props();

  const attrText = $derived(formatAttrPair(unit.mainAttr, unit.subAttr));
  const counters = $derived(
    getFloorCounterMatches(unit, preview).map((m) => ({
      label: m.label,
      tip: m.tip,
      cls: m.kind === 'skill' ? 'is-skill' : m.label.endsWith('흡수 주의') ? 'is-warn' : 'is-attr',
    })),
  );
  const skillLine = $derived(
    variant === 'active'
      ? `${unit.skill.shortLabel} · ${attrText} · ATK ${unit.baseAtk}`
      : `${unit.skill.shortLabel} · ${attrText}`,
  );
</script>

{#if variant === 'active'}
  <div class="roster-slot-wrap">
    <button
      type="button"
      class={['leader-crown-btn', 'card-leader-micro', isLeader && 'is-active']}
      data-action="select-leader"
      aria-label={isLeader ? `현재 리더 ${unit.name}` : `${unit.name} 리더 비교`}
      data-slot={slotIndex}
      disabled={!leaderSelectable || isLeader}
      title={unit.leaderSkill
        ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`
        : '리더 스킬 없음'}
      onclick={(ev) => {
        ev.stopPropagation();
        onSelectLeader?.();
      }}
    >
      <svg class="leader-crown-glyph" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M2.4 11.6 L3.3 5.4 L6.2 8.1 L8 3.6 L9.8 8.1 L12.7 5.4 L13.6 11.6 Z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linejoin="round"
        />
        <path d="M3.1 12.6 H12.9" fill="none" stroke="currentColor" stroke-width="1.3" />
      </svg>
      리더
    </button>
    <button
      type="button"
      class={['roster-card', `attr-${unit.mainAttr}`, isLeader && 'is-leader', isSelected && 'is-selected']}
      data-action="pick-active"
      aria-pressed={isSelected}
      data-slot={slotIndex}
      title={`${unit.name} (${attrText}) — ${unit.skill.description}`}
      onclick={onSelect}
    >
      <span class="card-attr-rail" aria-hidden="true">
        <span class={`rail-main bg-${unit.mainAttr}`}></span>
        {#if unit.subAttr}<span class={`rail-sub bg-${unit.subAttr}`}></span>{/if}
      </span>
      <div class="card-top-row">
        <kbd>{keyLabel}</kbd>
        <span class="roster-badge-group">
          {#if evoBadge}
            <span class={`evolve-branch-badge ${evoBadge.cls}`} title={evoBadge.tip}>
              {`진화 ${evoBadge.branch}`}
            </span>
          {/if}
          <span class={`roster-cd-badge ${cdInfo.cls}`}>{cdInfo.label}</span>
        </span>
      </div>
      <div class="unit-name">{unit.name}</div>
      <div class="roster-skill-line">{skillLine}</div>
      <div class="scout-role-stack">
        {#if unit.leaderSkill}
          <div
            class="scout-role-row is-leader-row"
            title={`${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`}
          >
            <span
              class={['scout-role-tag', isLeader ? 'is-leader-active' : 'is-leader-muted']}
            >
              {isLeader ? `적용중 · ${unit.leaderSkill.name}` : unit.leaderSkill.name}
            </span>
            {#if isLeader}
              <span class="scout-leader-brief">{unit.leaderSkill.summary}</span>
            {/if}
          </div>
        {:else}
          <div class="scout-role-row is-leader-row">
            <span class="scout-role-tag is-leader-muted">리더 없음</span>
          </div>
        {/if}
        <div class="scout-role-row is-sub-row">
          <span class="scout-role-caption">서브</span>
          {#if counters.length === 0}
            <span class="scout-counter-badge is-neutral">범용 서브</span>
          {:else}
            {#each counters as badge, bi (`${badge.label}-${bi}`)}
              <span class={`scout-counter-badge ${badge.cls}`} title={badge.tip}>
                {badge.label}
              </span>
            {/each}
          {/if}
        </div>
      </div>
    </button>
  </div>
{:else}
  <button
    type="button"
    class={['bench-card', `attr-${unit.mainAttr}`, isSelected && 'is-selected']}
    data-action="pick-bench"
    aria-pressed={isSelected}
    data-unit-id={unit.id}
    title={`${unit.name} (${attrText}) — ${unit.skill.description}`}
    onclick={onSelect}
  >
    <span class="card-attr-rail" aria-hidden="true">
      <span class={`rail-main bg-${unit.mainAttr}`}></span>
      {#if unit.subAttr}<span class={`rail-sub bg-${unit.subAttr}`}></span>{/if}
    </span>
    <div class="card-top-row">
      <span class="bench-name">{unit.name}</span>
      <span class="roster-badge-group">
        {#if evoBadge}
          <span class={`evolve-branch-badge ${evoBadge.cls}`} title={evoBadge.tip}>
            {`진화 ${evoBadge.branch}`}
          </span>
        {/if}
        <span class={`roster-cd-badge ${cdInfo.cls}`}>{cdInfo.label}</span>
      </span>
    </div>
    <div class="roster-skill-line">{skillLine}</div>
    <div class="scout-role-row is-bench-inline">
      <span
        class="scout-role-tag is-leader-muted"
        title={unit.leaderSkill
          ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`
          : '리더 스킬 없음'}
      >
        {unit.leaderSkill ? unit.leaderSkill.name : '리더 없음'}
      </span>
      <span class="scout-role-sep" aria-hidden="true">·</span>
      <span class="scout-role-caption">서브</span>
      {#if counters.length === 0}
        <span class="scout-counter-badge is-neutral">범용 서브</span>
      {:else}
        {#each counters as badge, bi (`${badge.label}-${bi}`)}
          <span class={`scout-counter-badge ${badge.cls}`} title={badge.tip}>
            {badge.label}
          </span>
        {/each}
      {/if}
    </div>
  </button>
{/if}
