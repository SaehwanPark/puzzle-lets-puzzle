<script lang="ts">
  import type { ProvisionalConfig } from '../../../config/provisional';
  import { resolveActiveLeader } from '../../../domain/leader';
  import type { BattleViewPayload } from '../bridge.svelte';
  import { ATTR_LABEL } from '../formatters';
  import { buildLeaderBadgeMap, type CountupEntryView } from '../view-models';

  interface Props {
    battle: BattleViewPayload;
    config: ProvisionalConfig;
    countups: Readonly<Record<number, CountupEntryView>>;
    onSelectLeader: (slotIndex: number) => void;
    onTriggerSkill: (slotIndex: number) => void;
  }

  let { battle, config, countups, onSelectLeader, onTriggerSkill }: Props = $props();

  const state = $derived(battle.state);
  const activeParty = $derived(battle.activeParty);
  const activeLeader = $derived(
    resolveActiveLeader(activeParty, state.leaderSlotIndex, config.leaderPolicy),
  );
  const activeSlotIndex = $derived(activeLeader?.slotIndex ?? -1);
  const leaderBadgeMap = $derived(buildLeaderBadgeMap(state, activeSlotIndex));
  const canSelectLeader = $derived(
    config.leaderPolicy.kind === 'SELECTABLE_SLOT' && state.phase.kind === 'IDLE',
  );
  const playerPct = $derived(
    Math.max(0, Math.min(100, (state.player.hp / state.player.maxHp) * 100)),
  );
</script>

<div class="party-dock">
  {#if activeLeader && activeLeader.leaderSkill}
    <div
      class="leader-summary-bar"
      data-role="leader-summary"
      title={`${activeLeader.leaderSkill.name} — ${activeLeader.leaderSkill.summary}`}
    >
      <span class="leader-summary-crown">♛</span>
      <strong>{activeLeader.name}</strong>
      <span class="leader-summary-sep">·</span>
      <span class="leader-summary-text">
        {`${activeLeader.leaderSkill.summary}${state.usedSkillThisTurn ? ' · 스킬턴' : ''}`}
      </span>
    </div>
  {:else if config.leaderPolicy.kind === 'NONE'}
    <div class="leader-summary-bar hidden" data-role="leader-summary"></div>
  {:else}
    <div class="leader-summary-bar" data-role="leader-summary">리더 없음</div>
  {/if}

  <div class="party-buff-row" data-role="party-buff-row">
    {#if battle.bypassAbsorb}
      <span class="party-buff-chip buff-bypass">흡수 무효 활성</span>
    {/if}
    {#if battle.hazardPauseTurns > 0}
      <span class="party-buff-chip buff-hazard-pause">{`방해정지 ${battle.hazardPauseTurns}T`}</span>
    {/if}
    {#if battle.shieldRate > 0}
      <span class="party-buff-chip buff-shield">{`방어막 -${Math.round(battle.shieldRate * 100)}%`}</span>
    {/if}
  </div>

  <div class="player-hp-row">
    <span class="player-label">HP</span>
    <div class="hp-bar player-hp">
      <div class="hp-fill" data-role="player-hp-fill" style={`width:${playerPct}%`}></div>
      <span class="hp-text" data-role="player-hp-text">{`${state.player.hp} / ${state.player.maxHp}`}</span>
    </div>
  </div>

  <div class="skill-row" data-role="skill-row">
    {#each activeParty as unit (`${unit.slotIndex}:${unit.id}`)}
      {@const isLeader = unit.slotIndex === activeSlotIndex}
      {@const sState = state.skills.find((s) => s.slotIndex === unit.slotIndex)}
      {@const onCd = (sState?.remainingCooldown ?? 0) > 0}
      {@const skillDisabled =
        onCd || state.phase.kind === 'VICTORY' || state.phase.kind === 'DEFEAT'}
      {@const leaderBadge = isLeader ? leaderBadgeMap[unit.slotIndex] : undefined}
      {@const countup = countups[unit.slotIndex]}
      {@const crownHidden =
        config.leaderPolicy.kind === 'NONE' ||
        (config.leaderPolicy.kind === 'FIXED_SLOT' && !isLeader)}
      {@const crownDisabled =
        config.leaderPolicy.kind === 'FIXED_SLOT' ? true : !canSelectLeader || isLeader}
      {@const attrPair = `${ATTR_LABEL[unit.mainAttr]}${unit.subAttr ? `/${ATTR_LABEL[unit.subAttr]}` : ''}`}
      <div class="unit-slot">
        <div class="slot-pop-stack">
          {#if leaderBadge}
            <div class={`leader-trigger-badge ${leaderBadge.className}`}>
              {leaderBadge.label}
            </div>
          {/if}
          {#if countup}
            {#key countup.seq}
              <div class="card-countup" class:pop={countup.contributed}>
                {#if countup.mainDamage > 0}
                  <span class={`cu-main text-${countup.mainAttr}`}>{countup.mainDamage}</span>
                {/if}
                {#if countup.subAttr && countup.subDamage > 0}
                  <span class={`cu-sub text-${countup.subAttr}`}>{countup.subDamage}</span>
                {/if}
              </div>
            {/key}
          {/if}
        </div>

        <button
          type="button"
          class="leader-crown-btn"
          class:hidden={crownHidden}
          class:is-active={isLeader}
          aria-label={`${unit.name} 리더 지정`}
          disabled={crownDisabled}
          title={isLeader
            ? unit.leaderSkill
              ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}`
              : '활성 리더'
            : canSelectLeader
              ? `클릭하여 리더로 전환 — ${unit.leaderSkill ? `${unit.leaderSkill.name}: ${unit.leaderSkill.summary}` : ''}`
              : 'IDLE 상태에서만 리더 변경 가능'}
          onclick={() => onSelectLeader(unit.slotIndex)}
        >
          {isLeader ? '♛ 리더' : '♛'}
        </button>

        <button
          type="button"
          class={`skill-card attr-${unit.mainAttr}`}
          class:is-leader={isLeader}
          class:on-cooldown={onCd}
          disabled={skillDisabled}
          title={`${unit.name} (${attrPair}) — ${unit.skill.description}`}
          onclick={() => onTriggerSkill(unit.slotIndex)}
        >
          <div class="attr-split-bar">
            <span class={`split-main bg-${unit.mainAttr}`}></span>
            {#if unit.subAttr}
              <span class={`split-sub bg-${unit.subAttr}`}></span>
            {/if}
          </div>
          <div class="card-top-row">
            <kbd>{unit.skill.keyLabel}</kbd>
            <span class="skill-cd" data-role="cd">
              {onCd ? `${sState?.remainingCooldown ?? 0}T` : '준비'}
            </span>
          </div>
          <span class="unit-name">{unit.name}</span>
          <span class="skill-label">{unit.skill.shortLabel}</span>
        </button>
      </div>
    {/each}
  </div>
</div>
