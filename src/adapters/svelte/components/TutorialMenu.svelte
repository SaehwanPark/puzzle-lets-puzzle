<script lang="ts">
  import { TUTORIAL_DRILLS, type TutorialDrillId } from '../../../config/tutorial';

  interface Props {
    onStartDrill: (drillId: TutorialDrillId) => void;
    onReturnToTitle: () => void;
  }

  let { onStartDrill, onReturnToTitle }: Props = $props();

  const boardDrills = TUTORIAL_DRILLS.filter((drill) => drill.group === 'board');
  const combatDrills = TUTORIAL_DRILLS.filter((drill) => drill.group === 'combat');
</script>

<div class="run-overlay start-overlay" data-role="tutorial-menu">
  <div class="start-card tutorial-card">
    <p class="start-kicker">튜토리얼</p>
    <h1 class="start-title">기믹 연습</h1>

    <div class="tutorial-group">
      <span class="start-label">보드</span>
      <div class="tutorial-grid">
        {#each boardDrills as drill (drill.id)}
          <button
            type="button"
            class="ctrl-btn tutorial-drill-btn"
            data-role={`tutorial-drill-${drill.id}`}
            onclick={() => onStartDrill(drill.id)}
          >
            <span>{drill.label}</span>
            <span class="tutorial-hint">{drill.hint}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="tutorial-group">
      <span class="start-label">전투</span>
      <div class="tutorial-grid">
        {#each combatDrills as drill (drill.id)}
          <button
            type="button"
            class="ctrl-btn tutorial-drill-btn"
            data-role={`tutorial-drill-${drill.id}`}
            onclick={() => onStartDrill(drill.id)}
          >
            <span>{drill.label}</span>
            <span class="tutorial-hint">{drill.hint}</span>
          </button>
        {/each}
      </div>
    </div>

    <button type="button" class="ctrl-btn" data-role="tutorial-back" onclick={onReturnToTitle}>
      시작 화면
    </button>
  </div>
</div>
