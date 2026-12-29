<script lang="ts">
  import type { ProvisionalConfig } from '../../../config/provisional';
  import type { OverlayCallbacks, RunOverlayCallbacks } from '../../../ports/overlay';
  import type { RunScenarioBookmark } from '../../../sim/run/run-policy-types';
  import type { VulnerableScenarioEntry } from '../../../sim/types';
  import type { OverlayStore } from '../bridge.svelte';
  import BattleHud from './BattleHud.svelte';
  import BonusView from './BonusView.svelte';
  import DraftView from './DraftView.svelte';
  import EvolveView from './EvolveView.svelte';
  import ResultView from './ResultView.svelte';
  import ScoutView from './ScoutView.svelte';
  import TopBar from './TopBar.svelte';

  interface Props {
    store: OverlayStore;
    config: ProvisionalConfig;
    vulnerableScenarios: readonly VulnerableScenarioEntry[];
    weakRunBookmarks: readonly RunScenarioBookmark[];
    callbacks: OverlayCallbacks;
    runCallbacks: RunOverlayCallbacks;
    onToggleGrab: () => void;
    onMountCanvas: (canvas: HTMLCanvasElement, stageWrap: HTMLElement) => void;
  }

  let {
    store,
    config,
    vulnerableScenarios,
    weakRunBookmarks,
    callbacks,
    runCallbacks,
    onToggleGrab,
    onMountCanvas,
  }: Props = $props();

  let stageWrapEl: HTMLElement | undefined = $state();
  let canvasEl: HTMLCanvasElement | undefined = $state();

  $effect(() => {
    if (canvasEl && stageWrapEl) {
      onMountCanvas(canvasEl, stageWrapEl);
    }
  });

  const runSnap = $derived(store.runSnapshot);
  const inRunBattle = $derived(
    store.mode === 'run' && runSnap?.state.phase === 'BATTLE' && runSnap.state.battle !== null,
  );
  const showBattleHud = $derived(store.mode === 'sandbox' || inRunBattle);
  const showRunOverlay = $derived(
    store.mode === 'run' && runSnap !== null && runSnap.state.phase !== 'BATTLE',
  );
</script>

<TopBar {store} {config} {vulnerableScenarios} {weakRunBookmarks} {callbacks} {onToggleGrab} />

<main class="stage-wrap" data-role="stage-wrap" bind:this={stageWrapEl}>
  <canvas class="stage-canvas" data-role="stage" bind:this={canvasEl}></canvas>

  <BattleHud
    {store}
    {config}
    visible={showBattleHud}
    onSelectLeader={(slot) => callbacks.onSelectLeader(slot)}
    onTriggerSkill={(slot) => callbacks.onTriggerSkill(slot)}
  />

  {#if showRunOverlay && runSnap}
    <div class="run-overlay" data-role="run-overlay">
      {#if runSnap.state.phase === 'SCOUT' && runSnap.preview}
        <ScoutView
          state={runSnap.state}
          floors={runSnap.floors}
          preview={runSnap.preview}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          activeUnits={runSnap.activeUnits}
          benchUnits={runSnap.benchUnits}
          skillKeyLabels={runSnap.skillKeyLabels}
          leaderSelectable={runSnap.leaderSelectable}
          evolutionCatalog={runSnap.evolutionCatalog}
          bookmarkNotice={runSnap.bookmarkNotice}
          callbacks={runCallbacks}
        />
      {:else if runSnap.state.phase === 'DRAFT_REWARD'}
        <DraftView
          state={runSnap.state}
          floors={runSnap.floors}
          candidates={runSnap.draftCandidates}
          nextFloorPreview={runSnap.nextFloorPreview}
          allowDraftSkip={runSnap.allowDraftSkip}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          onPickUnit={(unitId) => runCallbacks.onPickDraftUnit(unitId)}
          onSkipDraft={() => runCallbacks.onSkipDraft()}
        />
      {:else if runSnap.state.phase === 'BONUS_REWARD'}
        <BonusView
          state={runSnap.state}
          floors={runSnap.floors}
          nextFloorPreview={runSnap.nextFloorPreview}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          onPickBonus={(bonusId) => runCallbacks.onPickRunBonus(bonusId)}
        />
      {:else if runSnap.state.phase === 'EVOLVE_REWARD' && runSnap.evolutionCatalog}
        <EvolveView
          state={runSnap.state}
          floors={runSnap.floors}
          eligibleUnits={runSnap.eligibleEvolveUnits}
          evolutionCatalog={runSnap.evolutionCatalog}
          nextFloorPreview={runSnap.nextFloorPreview}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          onPickEvolution={(unitId, branch) => runCallbacks.onPickEvolution(unitId, branch)}
        />
      {:else}
        <ResultView
          mode="run"
          runState={runSnap.state}
          floors={runSnap.floors}
          onRestartRun={() => runCallbacks.onRestartRun()}
          onRestartSandbox={() => callbacks.onRestart()}
        />
      {/if}
    </div>
  {/if}

  {#if store.mode === 'sandbox' && store.battle}
    <ResultView
      mode="sandbox"
      battleState={store.battle.state}
      onRestartRun={() => runCallbacks.onRestartRun()}
      onRestartSandbox={() => callbacks.onRestart()}
    />
  {/if}
</main>
