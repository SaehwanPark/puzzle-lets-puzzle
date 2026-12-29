<script lang="ts">
  import type { PartyUnit } from '../../../domain/types';
  import { formatAttrPair, ROLE_TAG_META } from '../formatters';
  import CardFrameOrnament from './CardFrameOrnament.svelte';

  interface DiffStat {
    readonly label: string;
    readonly before: string;
    readonly after: string;
  }

  interface Props {
    unit: PartyUnit;
    variant: 'draft' | 'evolve';
    branch?: 'A' | 'B';
    title?: string;
    tagline?: string;
    addedRoleTags?: readonly string[];
    baseLeaderName?: string;
    leaderChanged?: boolean;
    baseSkillCd?: number;
    skillChanged?: boolean;
    diffStats?: readonly DiffStat[];
    actionLabel: string;
    actionName: string;
    onAction: () => void;
  }

  let {
    unit,
    variant,
    branch,
    title,
    tagline,
    addedRoleTags = [],
    baseLeaderName,
    leaderChanged = false,
    baseSkillCd,
    skillChanged = false,
    diffStats = [],
    actionLabel,
    actionName,
    onAction,
  }: Props = $props();

  const role = $derived(unit.roleTag ? ROLE_TAG_META[unit.roleTag] : null);
  const attrText = $derived(formatAttrPair(unit.mainAttr, unit.subAttr));
  const isEvolveA = $derived(branch === 'A');
  const frameVariant = $derived<'evo-a' | 'evo-b'>(isEvolveA ? 'evo-a' : 'evo-b');
  const branchLabel = $derived(
    branch === 'A' ? 'A분기 · 고점 특화' : 'B분기 · 약점 보완·역할 전환',
  );

  function handleTiltMove(ev: PointerEvent): void {
    const el = ev.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    el.style.setProperty('--rx', `${((0.5 - ny) * 14).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((nx - 0.5) * 16).toFixed(2)}deg`);
    el.style.setProperty('--tz', '10px');
    el.style.setProperty('--gx', `${Math.round(nx * 100)}%`);
    el.style.setProperty('--gy', `${Math.round(ny * 100)}%`);
    el.style.setProperty('--glare-op', '0.62');
  }

  function handleTiltLeave(ev: PointerEvent): void {
    const el = ev.currentTarget as HTMLElement;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--tz', '0px');
    el.style.setProperty('--gx', '50%');
    el.style.setProperty('--gy', '28%');
    el.style.setProperty('--glare-op', '0.16');
  }
</script>

{#if variant === 'draft'}
  <article class={`draft-card attr-${unit.mainAttr}`}>
    <div class="attr-split-bar">
      <span class={`split-main bg-${unit.mainAttr}`}></span>
      {#if unit.subAttr}
        <span class={`split-sub bg-${unit.subAttr}`}></span>
      {/if}
    </div>
    <div class="draft-card-top">
      <span class={`draft-attr-chip bg-${unit.mainAttr}`}>{attrText}</span>
      {#if role}
        <span class={`draft-role-pill ${role.className}`}>{role.label}</span>
      {/if}
    </div>
    <h3 class="draft-unit-name">{unit.name}</h3>
    <div class="draft-stat-row">
      <span>ATK <strong>{unit.baseAtk}</strong></span>
      <span>RCV <strong>{unit.baseRcv}</strong></span>
      <span>CD <strong>{unit.skill.cooldownTurns}T</strong></span>
    </div>
    {#if unit.leaderSkill}
      <div class="draft-detail-block">
        <span class="draft-detail-k">리더 · {unit.leaderSkill.name}</span>
        <span class="draft-detail-v">{unit.leaderSkill.summary}</span>
      </div>
    {/if}
    <div class="draft-detail-block">
      <span class="draft-detail-k">스킬 · {unit.skill.name}</span>
      <span class="draft-detail-v">{unit.skill.description}</span>
    </div>
    <button
      type="button"
      class="ctrl-btn primary draft-pick-btn"
      data-action={actionName}
      data-unit-id={unit.id}
      onclick={onAction}
    >
      {actionLabel}
    </button>
  </article>
{:else}
  <article
    class={[
      'evolve-card',
      isEvolveA ? 'is-branch-a card-frame-evo-a' : 'is-branch-b card-frame-evo-b',
    ]}
    data-branch={branch}
    data-frame-variant={frameVariant}
    onpointermove={handleTiltMove}
    onpointerleave={handleTiltLeave}
  >
    <CardFrameOrnament variant={frameVariant} />
    <div class="attr-split-bar evolve-attr-bar">
      <span class={`split-main bg-${unit.mainAttr}`}></span>
      {#if unit.subAttr}
        <span class={`split-sub bg-${unit.subAttr}`}></span>
      {/if}
    </div>
    <div class="evolve-card-head">
      <span class={['evolve-branch-pill', isEvolveA ? 'is-branch-a' : 'is-branch-b']}>
        {branchLabel}
      </span>
      <div class="evolve-tag-row">
        {#each addedRoleTags as tag (tag)}
          <span class="evolve-role-tag">{tag}</span>
        {/each}
      </div>
    </div>
    <h3 class="evolve-branch-title">{title ?? unit.name}</h3>
    {#if tagline}
      <p class="evolve-tagline">{tagline}</p>
    {/if}
    <div class="evolve-stat-grid">
      {#each diffStats as stat (stat.label)}
        <div class="evolve-stat-item">
          <span class="evolve-k">{stat.label}</span>
          <span>
            {#if stat.before !== stat.after}
              <span class="evolve-before">{stat.before}</span>
              {' → '}
              <strong class="evolve-after">{stat.after}</strong>
            {:else}
              <span class="evolve-same">{stat.after}</span>
            {/if}
          </span>
        </div>
      {/each}
    </div>
    <div class={['evolve-diff-block', leaderChanged && 'is-changed']}>
      <span class="draft-detail-k">
        리더 · {baseLeaderName ?? '없음'} → <strong>{unit.leaderSkill?.name ?? '없음'}</strong>
      </span>
      <span class="draft-detail-v">{unit.leaderSkill?.summary ?? '없음'}</span>
    </div>
    <div class={['evolve-diff-block', skillChanged && 'is-changed']}>
      <span class="draft-detail-k">
        스킬 · <strong>{unit.skill.name}</strong>
        (CD {baseSkillCd ?? unit.skill.cooldownTurns}T → <strong>{unit.skill.cooldownTurns}T</strong>)
      </span>
      <span class="draft-detail-v">{unit.skill.description}</span>
    </div>
    <button
      type="button"
      class="ctrl-btn primary evolve-pick-btn"
      data-action={actionName}
      data-unit-id={unit.id}
      data-branch={branch}
      onclick={onAction}
    >
      {actionLabel}
    </button>
  </article>
{/if}

<style>
  .evolve-attr-bar {
    height: 5px;
    margin: 0 0 4px 0;
    border-radius: 3px;
    overflow: hidden;
  }

  /* Ensure Sheet 2 static frames take precedence over older border rules */
  :global(.evolve-card.card-frame-evo-a),
  :global(.evolve-card.card-frame-evo-b) {
    border: 5px solid transparent;
    border-radius: 10px;
  }
</style>
