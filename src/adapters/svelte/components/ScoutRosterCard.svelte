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
      cls: m.kind === 'skill' ? 'is-skill' : m.label === '흡수 주의' ? 'is-warn' : 'is-attr',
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
      class="leader-crown-btn"
      class:is-active={isLeader}
      data-action="select-leader"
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
      {isLeader ? '♛ 리더' : '♛'}
    </button>
    <button
      type="button"
      class={`roster-card attr-${unit.mainAttr}`}
      class:is-leader={isLeader}
      class:is-selected={isSelected}
      data-action="pick-active"
      data-slot={slotIndex}
      title={`${unit.name} (${attrText}) — ${unit.skill.description}`}
      onclick={onSelect}
    >
      <div class="attr-split-bar">
        <span class={`split-main bg-${unit.mainAttr}`}></span>
        {#if unit.subAttr}<span class={`split-sub bg-${unit.subAttr}`}></span>{/if}
      </div>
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
              class="scout-role-tag"
              class:is-leader-active={isLeader}
              class:is-leader-muted={!isLeader}
            >
              {isLeader ? `♛ 적용중 · ${unit.leaderSkill.name}` : `♛ ${unit.leaderSkill.name}`}
            </span>
            {#if isLeader}
              <span class="scout-leader-brief">{unit.leaderSkill.summary}</span>
            {/if}
          </div>
        {:else}
          <div class="scout-role-row is-leader-row">
            <span class="scout-role-tag is-leader-muted">♛ 리더 없음</span>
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
    class={`bench-card attr-${unit.mainAttr}`}
    class:is-selected={isSelected}
    data-action="pick-bench"
    data-unit-id={unit.id}
    title={`${unit.name} (${attrText}) — ${unit.skill.description}`}
    onclick={onSelect}
  >
    <div class="attr-split-bar">
      <span class={`split-main bg-${unit.mainAttr}`}></span>
      {#if unit.subAttr}<span class={`split-sub bg-${unit.subAttr}`}></span>{/if}
    </div>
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
    <div class="scout-role-stack">
      <div
        class="scout-role-row is-leader-row"
        title={unit.leaderSkill
          ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`
          : '리더 스킬 없음'}
      >
        <span class="scout-role-tag is-leader-muted">
          {unit.leaderSkill ? `♛ ${unit.leaderSkill.name}` : '♛ 리더 없음'}
        </span>
      </div>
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
{/if}
