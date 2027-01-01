<script lang="ts">
  import type {
    FloorDef,
    FloorScoutPreview,
    RunState,
    UpcomingBossPreview,
  } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import type { CompareDeck } from '../deck-comparison';
  import DeckComparisonDialog from './DeckComparisonDialog.svelte';
  import NextFloorPreviewBar from './NextFloorPreviewBar.svelte';
  import UnitCard from './UnitCard.svelte';
  import UpcomingBossBanner from './UpcomingBossBanner.svelte';

  interface Props {
    compareDeck: CompareDeck;
    runState: RunState;
    floors: readonly FloorDef[];
    candidates: readonly PartyUnit[];
    nextFloorPreview: FloorScoutPreview | null;
    upcomingBossPreview: UpcomingBossPreview | null;
    allowDraftSkip: boolean;
    benchRestPrecharge: boolean;
    onPickUnit: (unitId: string) => void;
    onSkipDraft: () => void;
  }

  let {
    compareDeck,
    runState,
    floors,
    candidates,
    nextFloorPreview,
    upcomingBossPreview,
    allowDraftSkip,
    benchRestPrecharge,
    onPickUnit,
    onSkipDraft,
  }: Props = $props();

  const floor = $derived(floors[runState.floorIndex]);
  let comparing = $state<string | null>(null);
  const healLine = $derived(
    runState.lastFloorHealAmount > 0
      ? `자동 회복 +${runState.lastFloorHealAmount} HP → ${runState.playerHp} / ${runState.maxPlayerHp}`
      : `최대 HP 유지 (${runState.playerHp} / ${runState.maxPlayerHp})`,
  );
  const restLine = $derived(
    benchRestPrecharge && runState.restedUnitIds.length > 0
      ? ` · 대기 ${runState.restedUnitIds.length}기 쿨타임 완충`
      : '',
  );
  const nextFloor = $derived(floors[runState.floorIndex + 1]);
</script>

<div class="reward-shell">
  <header class="reward-header">
    <div class="reward-badges">
      <span class="scout-floor-pill">{floor?.floorNumber ?? runState.floorIndex + 1}F CLEAR</span>
      <span class="reward-summary-chip">{`${runState.lastBattleTurns}턴 · ${healLine}${restLine}`}</span>
    </div>
    <h2 class="reward-title">새 유닛 영입 {candidates.length === 1 ? '(마지막 1기)' : `(${candidates.length}중 택1)`}</h2>
    <NextFloorPreviewBar {nextFloorPreview} fallbackFloor={nextFloor} />
    {#if upcomingBossPreview && upcomingBossPreview.floorsRemaining > 1}
      <UpcomingBossBanner {upcomingBossPreview} compact />
    {/if}
  </header>
  <div class="draft-grid" style:--choices={candidates.length} role="list" aria-label={`영입 후보 ${candidates.length}기`}>
    {#each candidates as unit (unit.id)}
      <UnitCard
        {unit}
        variant="draft"
        actionLabel="보관함 영입"
        actionName="pick-draft"
        onCompare={() => (comparing = unit.id)}
        onAction={() => onPickUnit(unit.id)}
      />
    {/each}
  </div>
  <footer class="reward-footer">
    <span class="reward-foot-note">
      영입한 유닛은 보관함으로 합류하며 다음 층 정찰에서 바로 교체할 수 있습니다
    </span>
    {#if allowDraftSkip}
      <button
        type="button"
        class="ctrl-btn draft-skip-btn"
        data-action="skip-draft"
        onclick={onSkipDraft}
      >
        이번 영입 건너뛰기
      </button>
    {/if}
  </footer>
</div>

{#if comparing && nextFloorPreview}
  <DeckComparisonDialog
    {compareDeck}
    mode="draft"
    unitId={comparing}
    initialSlot={runState.leaderSlotIndex}
    onCancel={() => (comparing = null)}
    onConfirm={() => {
      if (comparing) onPickUnit(comparing);
    }}
  />
{/if}
