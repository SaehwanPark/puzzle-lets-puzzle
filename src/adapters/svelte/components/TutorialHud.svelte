<script lang="ts">
  import { getTutorialDrill, type TutorialDrillId } from '../../../config/tutorial';

  interface Props {
    drillId: TutorialDrillId;
    cleared: boolean;
    onRetry: () => void;
    onOpenMenu: () => void;
  }

  let { drillId, cleared, onRetry, onOpenMenu }: Props = $props();
  const drill = $derived(getTutorialDrill(drillId));
</script>

<div class="tutorial-hud" data-role="tutorial-hud">
  <div class="tutorial-hud-card">
    <span class="start-kicker">연습</span>
    <strong>{drill.label}</strong>
    <span class="tutorial-hint">{drill.hint}</span>
    {#if cleared}
      <span data-role="tutorial-cleared">대응 확인</span>
    {/if}
  </div>
  <div class="start-choice-row">
    <button
      type="button"
      class={['ctrl-btn', cleared && 'primary']}
      data-role="tutorial-retry"
      onclick={onRetry}
    >
      다시
    </button>
    <button type="button" class="ctrl-btn" data-role="tutorial-menu" onclick={onOpenMenu}>목록</button>
  </div>
</div>
