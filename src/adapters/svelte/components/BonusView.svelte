<script lang="ts">
  import { computeHealByRatio, roundRate } from '../../../domain/run/run-rewards';
  import type {
    FloorDef,
    FloorScoutPreview,
    RunBonusOption,
    RunState,
  } from '../../../domain/run/run-types';
  import { formatNextFloorPreviewLine } from '../formatters';

  interface Props {
    state: RunState;
    floors: readonly FloorDef[];
    nextFloorPreview: FloorScoutPreview | null;
    benchRestPrecharge: boolean;
    onPickBonus: (bonusId: string) => void;
  }

  let { state, floors, nextFloorPreview, benchRestPrecharge, onPickBonus }: Props = $props();

  const floor = $derived(floors[state.floorIndex]);
  const healLine = $derived(
    state.lastFloorHealAmount > 0
      ? `자동 회복 +${state.lastFloorHealAmount} HP → 현재 ${state.playerHp} / ${state.maxPlayerHp}`
      : `현재 HP ${state.playerHp} / ${state.maxPlayerHp} (최대)`,
  );
  const restLine = $derived(
    benchRestPrecharge && state.restedUnitIds.length > 0
      ? ` · 대기 ${state.restedUnitIds.length}기 쿨타임 완충`
      : '',
  );
  const nextLine = $derived(
    nextFloorPreview
      ? formatNextFloorPreviewLine(nextFloorPreview)
      : floors[state.floorIndex + 1]
        ? `다음 ${floors[state.floorIndex + 1]?.floorNumber}F · ${floors[state.floorIndex + 1]?.title}`
        : '',
  );

  function bonusMeta(option: RunBonusOption): {
    readonly icon: string;
    readonly badge: string;
    readonly preview: string;
    readonly cardClass: string;
  } {
    if (option.effect.kind === 'HEAL_RATIO') {
      const healAmt = computeHealByRatio(state.playerHp, state.maxPlayerHp, option.effect.ratio);
      const nextHp = Math.min(state.maxPlayerHp, state.playerHp + healAmt);
      return {
        icon: '♥',
        badge: '회복',
        cardClass: 'is-heal',
        preview:
          healAmt > 0
            ? `HP +${healAmt} (${state.playerHp} → ${nextHp} / ${state.maxPlayerHp})`
            : `이미 최대 HP (${state.playerHp} / ${state.maxPlayerHp})`,
      };
    }
    const curPct = Math.round(state.runModifiers.atkBonusRate * 100);
    const nextPct = Math.round(
      roundRate(state.runModifiers.atkBonusRate + option.effect.rate) * 100,
    );
    return {
      icon: '⚔',
      badge: '런 강화',
      cardClass: 'is-atk',
      preview: `런 파티 공격력 +${curPct}% → +${nextPct}%`,
    };
  }
</script>

<div class="reward-shell is-bonus">
  <header class="reward-header">
    <div class="reward-badges">
      <span class="scout-floor-pill">{floor?.floorNumber ?? state.floorIndex + 1}F CLEAR</span>
      <span class="reward-summary-chip">{`${state.lastBattleTurns}턴 · ${healLine}${restLine}`}</span>
    </div>
    <h2 class="reward-title">층 클리어 보상 (택 1)</h2>
    {#if nextLine}
      <div class="next-floor-preview-bar">{nextLine}</div>
    {/if}
  </header>
  <div class="bonus-grid">
    {#each state.pendingBonusOptions as option (option.id)}
      {@const meta = bonusMeta(option)}
      <article class={`bonus-card ${meta.cardClass}`}>
        <div class="bonus-card-top">
          <span class="bonus-icon" aria-hidden="true">{meta.icon}</span>
          <span class="bonus-badge">{meta.badge}</span>
        </div>
        <h3 class="bonus-label">{option.label}</h3>
        <p class="bonus-desc">{option.description}</p>
        <div class="bonus-preview">{meta.preview}</div>
        <button
          type="button"
          class="ctrl-btn primary bonus-pick-btn"
          data-action="pick-bonus"
          data-bonus-id={option.id}
          onclick={() => onPickBonus(option.id)}
        >
          선택하기
        </button>
      </article>
    {/each}
  </div>
</div>
