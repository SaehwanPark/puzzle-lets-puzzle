<script lang="ts">
  import { computeHealByRatio, roundRate } from '../../../domain/run/run-rewards';
  import type {
    FloorDef,
    FloorScoutPreview,
    RunBonusOption,
    RunState,
    UpcomingBossPreview,
  } from '../../../domain/run/run-types';
  import NextFloorPreviewBar from './NextFloorPreviewBar.svelte';
  import UpcomingBossBanner from './UpcomingBossBanner.svelte';

  interface Props {
    runState: RunState;
    floors: readonly FloorDef[];
    nextFloorPreview: FloorScoutPreview | null;
    upcomingBossPreview: UpcomingBossPreview | null;
    benchRestPrecharge: boolean;
    onPickBonus: (bonusId: string) => void;
  }

  let {
    runState,
    floors,
    nextFloorPreview,
    upcomingBossPreview,
    benchRestPrecharge,
    onPickBonus,
  }: Props = $props();

  const floor = $derived(floors[runState.floorIndex]);
  const nextFloor = $derived(floors[runState.floorIndex + 1]);
  const healLine = $derived(
    runState.lastFloorHealAmount > 0
      ? `자동 회복 +${runState.lastFloorHealAmount} HP → 현재 ${runState.playerHp} / ${runState.maxPlayerHp}`
      : `현재 HP ${runState.playerHp} / ${runState.maxPlayerHp} (최대)`,
  );
  const restLine = $derived(
    benchRestPrecharge && runState.restedUnitIds.length > 0
      ? ` · 대기 ${runState.restedUnitIds.length}기 쿨타임 완충`
      : '',
  );

  function bonusMeta(option: RunBonusOption): {
    readonly icon: string;
    readonly badge: string;
    readonly preview: string;
    readonly cardClass: string;
  } {
    if (option.effect.kind === 'HEAL_RATIO') {
      const healAmt = computeHealByRatio(runState.playerHp, runState.maxPlayerHp, option.effect.ratio);
      const nextHp = Math.min(runState.maxPlayerHp, runState.playerHp + healAmt);
      return {
        icon: '♥',
        badge: '회복',
        cardClass: 'is-heal',
        preview:
          healAmt > 0
            ? `HP +${healAmt} (${runState.playerHp} → ${nextHp} / ${runState.maxPlayerHp})`
            : `이미 최대 HP (${runState.playerHp} / ${runState.maxPlayerHp})`,
      };
    }
    const curPct = Math.round(runState.runModifiers.atkBonusRate * 100);
    const nextPct = Math.round(
      roundRate(runState.runModifiers.atkBonusRate + option.effect.rate) * 100,
    );
    return {
      icon: '⚔',
      badge: '런 강화',
      cardClass: 'is-atk',
      preview: `런 파티 공격력 +${curPct}% → +${nextPct}%`,
    };
  }

  const bonusEntries = $derived(
    runState.pendingBonusOptions.map((option) => ({ option, meta: bonusMeta(option) })),
  );
</script>

<div class="reward-shell is-bonus">
  <header class="reward-header">
    <div class="reward-badges">
      <span class="scout-floor-pill">{floor?.floorNumber ?? runState.floorIndex + 1}F CLEAR</span>
      <span class="reward-summary-chip">{`${runState.lastBattleTurns}턴 · ${healLine}${restLine}`}</span>
    </div>
    <h2 class="reward-title">층 클리어 보상 (택 1)</h2>
    <NextFloorPreviewBar {nextFloorPreview} fallbackFloor={nextFloor} />
    {#if upcomingBossPreview && upcomingBossPreview.floorsRemaining > 1}
      <UpcomingBossBanner {upcomingBossPreview} compact />
    {/if}
  </header>
  <div class="bonus-grid">
    {#each bonusEntries as entry (entry.option.id)}
      <article class={`bonus-card ${entry.meta.cardClass}`}>
        <div class="bonus-card-top">
          <span class="bonus-icon" aria-hidden="true">{entry.meta.icon}</span>
          <span class="bonus-badge">{entry.meta.badge}</span>
        </div>
        <h3 class="bonus-label">{entry.option.label}</h3>
        <p class="bonus-desc">{entry.option.description}</p>
        <div class="bonus-preview">{entry.meta.preview}</div>
        <button
          type="button"
          class="ctrl-btn primary bonus-pick-btn"
          data-action="pick-bonus"
          data-bonus-id={entry.option.id}
          onclick={() => onPickBonus(entry.option.id)}
        >
          선택하기
        </button>
      </article>
    {/each}
  </div>
</div>
