<script lang="ts">
  import type { ProvisionalConfig } from '../../../config/provisional';
  import { resolveActiveLeader } from '../../../domain/leader';
  import type { EvolutionBranchId } from '../../../domain/run/run-evolution';
  import type { BattleViewPayload } from '../bridge.svelte';
  import { ATTR_LABEL } from '../formatters';
  import { starterSupplyHint } from '../starter-supply';
  import { buildLeaderBadgeMap, type CountupEntryView } from '../view-models';
  import CardFrameOrnament from './CardFrameOrnament.svelte';

  interface Props {
    battle: BattleViewPayload;
    config: ProvisionalConfig;
    evolvedUnits: Readonly<Record<string, EvolutionBranchId>>;
    countups: Readonly<Record<number, CountupEntryView>>;
    countupFinale?: boolean;
    onSelectLeader: (slotIndex: number) => void;
    onTriggerSkill: (slotIndex: number) => void;
  }

  let {
    battle,
    config,
    evolvedUnits,
    countups,
    countupFinale = false,
    onSelectLeader,
    onTriggerSkill,
  }: Props = $props();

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
  const supplyHint = $derived(
    canSelectLeader ? starterSupplyHint(state, activeParty) : null,
  );
  const playerPct = $derived(
    Math.max(0, Math.min(100, (state.player.hp / state.player.maxHp) * 100)),
  );
  const playerHpTone = $derived(playerPct <= 20 ? 'is-crit' : playerPct <= 35 ? 'is-low' : '');

  const partyCards = $derived(
    activeParty.map((unit) => {
      const isLeader = unit.slotIndex === activeSlotIndex;
      const sState = state.skills.find((s) => s.slotIndex === unit.slotIndex);
      const remainingCd = sState?.remainingCooldown ?? 0;
      const onCd = remainingCd > 0;
      const skillDisabled =
        onCd || state.phase.kind === 'VICTORY' || state.phase.kind === 'DEFEAT';
      const leaderBadge = isLeader ? leaderBadgeMap[unit.slotIndex] : undefined;
      const countup = countups[unit.slotIndex];
      const crownHidden =
        config.leaderPolicy.kind === 'NONE' ||
        (config.leaderPolicy.kind === 'FIXED_SLOT' && !isLeader);
      const crownDisabled =
        config.leaderPolicy.kind === 'FIXED_SLOT' ? true : !canSelectLeader || isLeader;
      const attrPair = `${ATTR_LABEL[unit.mainAttr]}${unit.subAttr ? `/${ATTR_LABEL[unit.subAttr]}` : ''}`;
      const evoBranch = Object.prototype.hasOwnProperty.call(evolvedUnits, unit.id)
        ? evolvedUnits[unit.id]
        : undefined;
      const frameVariant: 'default' | 'evo-a' | 'evo-b' =
        evoBranch === 'A' ? 'evo-a' : evoBranch === 'B' ? 'evo-b' : 'default';
      return {
        unit,
        isLeader,
        remainingCd,
        onCd,
        skillDisabled,
        leaderBadge,
        countup,
        crownHidden,
        crownDisabled,
        attrPair,
        frameVariant,
      };
    }),
  );
</script>

<div class="party-dock">
  {#if activeLeader && activeLeader.leaderSkill}
    <div
      class="leader-summary-bar"
      data-role="leader-summary"
      title={`${activeLeader.leaderSkill.name} — ${activeLeader.leaderSkill.summary}`}
    >
      <span class="leader-summary-tag">리더</span>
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
    {#if supplyHint}
      <span class="supply-hint" data-role="supply-hint">{supplyHint}</span>
    {/if}
  </div>

  <div class="player-hp-row">
    <div class="player-hp-header">
      <span class="player-label">HP</span>
      <span class="hp-readout" data-role="player-hp-text">
        <strong>{state.player.hp.toLocaleString('en-US')}</strong>{` / ${state.player.maxHp.toLocaleString('en-US')}`}
      </span>
    </div>
    <div class={['hp-bar', 'player-hp', playerHpTone]}>
      <div class="hp-fill" data-role="player-hp-fill" style={`width:${playerPct}%`}></div>
    </div>
  </div>

  <div class="skill-row" data-role="skill-row">
    {#each partyCards as card (`${card.unit.slotIndex}:${card.unit.id}`)}
      <div class="unit-slot">
        <div class="slot-pop-stack">
          {#if card.isLeader && countupFinale}
            <div class="leader-finale-tag" data-role="leader-finale">리더스킬</div>
          {/if}
          {#if card.leaderBadge}
            <div class={`leader-trigger-badge ${card.leaderBadge.className}`}>
              {card.leaderBadge.label}
            </div>
          {/if}
          {#if card.countup}
            {#key card.countup.seq}
              <div
                class={[
                  'card-countup',
                  card.countup.contributed && 'pop',
                  card.countup.isFinale && 'finale',
                ]}
              >
                {#if card.countup.mainDamage > 0}
                  <span class={`cu-main text-${card.countup.mainAttr}`}>
                    {card.countup.mainDamage.toLocaleString('en-US')}
                  </span>
                {/if}
                {#if card.countup.subAttr && card.countup.subDamage > 0}
                  <span class={`cu-sub text-${card.countup.subAttr}`}>
                    {card.countup.subDamage.toLocaleString('en-US')}
                  </span>
                {/if}
              </div>
            {/key}
          {/if}
        </div>

        {#if !card.crownHidden}
          <button
            type="button"
            class={['leader-crown-btn', 'card-leader-micro', card.isLeader && 'is-active']}
            aria-label={`${card.unit.name} 리더 지정`}
            disabled={card.crownDisabled}
            title={card.isLeader
              ? card.unit.leaderSkill
                ? `${card.unit.leaderSkill.name}: ${card.unit.leaderSkill.summary}`
                : '활성 리더'
              : canSelectLeader
                ? `클릭하여 리더로 전환 — ${card.unit.leaderSkill ? `${card.unit.leaderSkill.name}: ${card.unit.leaderSkill.summary}` : ''}`
                : 'IDLE 상태에서만 리더 변경 가능'}
            onclick={() => onSelectLeader(card.unit.slotIndex)}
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
        {:else}
          <div class="card-leader-slot-placeholder" aria-hidden="true"></div>
        {/if}

        <button
          type="button"
          class={[
            'skill-card',
            `attr-${card.unit.mainAttr}`,
            `card-frame-${card.frameVariant}`,
            card.isLeader && 'is-leader',
            card.onCd && 'on-cooldown',
            card.countup?.isFinale && 'is-finale-pop',
          ]}
          data-frame-variant={card.frameVariant}
          disabled={card.skillDisabled}
          title={`${card.unit.name} (${card.attrPair}) — ${card.unit.skill.description}`}
          onclick={() => onTriggerSkill(card.unit.slotIndex)}
        >
          <CardFrameOrnament variant={card.frameVariant} />
          <span class="card-attr-rail" aria-hidden="true">
            <span class={`rail-main bg-${card.unit.mainAttr}`}></span>
            {#if card.unit.subAttr}
              <span class={`rail-sub bg-${card.unit.subAttr}`}></span>
            {/if}
          </span>
          <div class="card-top-row">
            <kbd class="card-key-badge">{card.unit.skill.keyLabel}</kbd>
            <span class="card-top-right">
              {#if card.frameVariant !== 'default'}
                <span
                  class={[
                    'evolve-branch-badge',
                    card.frameVariant === 'evo-a' ? 'is-branch-a' : 'is-branch-b',
                  ]}
                >
                  {card.frameVariant === 'evo-a' ? 'A' : 'B'}
                </span>
              {/if}
              <span class={['skill-cd', !card.onCd && 'is-ready']} data-role="cd">
                {card.onCd ? `${card.remainingCd}T` : '준비'}
              </span>
            </span>
          </div>
          <span class="unit-name">{card.unit.name}</span>
          <span class="skill-label">{card.unit.skill.shortLabel}</span>
        </button>
      </div>
    {/each}
  </div>
</div>

<style>
  .supply-hint {
    padding: 0 8px;
    border-left: 2px solid var(--accent-gold);
    background: rgba(14, 17, 23, 0.88);
    color: #f5d9a3;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 16px;
    text-shadow: 0 1px 3px #080b10;
    word-break: keep-all;
  }

  .skill-row {
    margin-top: 8px;
  }
</style>
