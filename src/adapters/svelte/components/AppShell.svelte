<script lang="ts">
  import type { OverlayCallbacks, RunOverlayCallbacks } from '../../../ports/overlay';
  import type { RunScenarioBookmark } from '../../../sim/run/run-policy-types';
  import type { VulnerableScenarioEntry } from '../../../sim/types';
  import type { OverlayStore } from '../bridge.svelte';
  import type { InputStabilitySettings } from '../../../config/input-stability';
  import BattleHud from './BattleHud.svelte';
  import BonusView from './BonusView.svelte';
  import DraftView from './DraftView.svelte';
  import EvolveView from './EvolveView.svelte';
  import ResultView from './ResultView.svelte';
  import ScoutView from './ScoutView.svelte';
  import StartView from './StartView.svelte';
  import TopBar from './TopBar.svelte';
  import TutorialHud from './TutorialHud.svelte';
  import TutorialMenu from './TutorialMenu.svelte';

  interface Props {
    store: OverlayStore;
    vulnerableScenarios: readonly VulnerableScenarioEntry[];
    weakRunBookmarks: readonly RunScenarioBookmark[];
    callbacks: OverlayCallbacks;
    runCallbacks: RunOverlayCallbacks;
    onToggleGrab: () => void;
    onSetMoveTimePercent: (percent: number) => void;
    onSetInputStability: (settings: InputStabilitySettings) => void;
    onToggleSkyfall: () => void;
  }

  let {
    store,
    vulnerableScenarios,
    weakRunBookmarks,
    callbacks,
    runCallbacks,
    onToggleGrab,
    onSetMoveTimePercent,
    onSetInputStability,
    onToggleSkyfall,
  }: Props = $props();

  const runSnap = $derived(store.runSnapshot);
  const inRunBattle = $derived(
    store.mode === 'run' && runSnap?.state.phase === 'BATTLE' && runSnap.state.battle !== null,
  );
  const showBattleHud = $derived(
    store.mode === 'sandbox' ||
      (store.mode === 'tutorial' && store.tutorialDrillId !== null) ||
      inRunBattle,
  );
  const showRunOverlay = $derived(
    store.mode === 'run' && runSnap !== null && runSnap.state.phase !== 'BATTLE',
  );
  const showTutorialHud = $derived(store.mode === 'tutorial' && store.tutorialDrillId !== null);
  const config = $derived(store.gameplayConfig);
</script>

<TopBar
  {store}
  {config}
  {vulnerableScenarios}
  {weakRunBookmarks}
  {callbacks}
  {onToggleGrab}
  {onSetMoveTimePercent}
  {onSetInputStability}
  {onToggleSkyfall}
/>

<main class="stage-wrap" data-role="stage-wrap">
  <canvas class="stage-canvas" data-role="stage"></canvas>

  {#if store.assetLoad && store.assetLoad.phase === 'loading'}
    <div class="asset-load-pill" data-role="asset-load-badge" role="status" aria-live="polite">
      <span class="asset-load-dot" aria-hidden="true"></span>
      <span>{`${store.assetLoad.zone}구역 불러오는 중 ${store.assetLoad.loaded}/${store.assetLoad.total}`}</span>
    </div>
  {/if}

  <BattleHud
    {store}
    {config}
    visible={showBattleHud}
    onSelectTarget={(id) => callbacks.onSelectTarget(id)}
    onSelectLeader={(slot) => callbacks.onSelectLeader(slot)}
    onTriggerSkill={(slot) => callbacks.onTriggerSkill(slot)}
  />

  {#if store.mode === 'title'}
    <StartView
      {store}
      onSetDifficulty={(difficulty) => callbacks.onSetDifficulty(difficulty)}
      onSetBoardPreset={(preset) => callbacks.onSetBoardPreset(preset)}
      onStartRun={(variant) => callbacks.onStartRun(variant)}
      onResumeCampaign={callbacks.onResumeCampaign}
      onDiscardInvalid={callbacks.onDiscardInvalid}
      onOpenTutorial={() => callbacks.onOpenTutorial()}
    />
  {/if}

  {#if store.mode === 'tutorial' && store.tutorialDrillId === null}
    <TutorialMenu
      onStartDrill={(drillId) => callbacks.onStartTutorialDrill(drillId)}
      onReturnToTitle={() => callbacks.onReturnToTitle()}
    />
  {/if}

  {#if showTutorialHud && store.tutorialDrillId}
    <TutorialHud
      drillId={store.tutorialDrillId}
      cleared={store.tutorialCleared}
      onRetry={() => callbacks.onRetryTutorialDrill()}
      onOpenMenu={() => callbacks.onOpenTutorial()}
    />
  {/if}

  {#if showRunOverlay && runSnap}
    <div class="run-overlay" data-role="run-overlay">
      {#if runSnap.state.phase === 'SCOUT' && runSnap.preview}
        <ScoutView
          compareDeck={runSnap.compareDeck}
          runState={runSnap.state}
          floors={runSnap.floors}
          preview={runSnap.preview}
          upcomingBossPreview={runSnap.upcomingBossPreview}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          brushCleanses={runSnap.brushCleanses}
          activeUnits={runSnap.activeUnits}
          benchUnits={runSnap.benchUnits}
          skillKeyLabels={runSnap.skillKeyLabels}
          leaderSelectable={runSnap.leaderSelectable}
          evolutionCatalog={runSnap.evolutionCatalog}
          scoutNotice={runSnap.scoutNotice}
          callbacks={runCallbacks}
        />
      {:else if runSnap.state.phase === 'DRAFT_REWARD'}
        <DraftView
          compareDeck={runSnap.compareDeck}
          runState={runSnap.state}
          floors={runSnap.floors}
          candidates={runSnap.draftCandidates}
          nextFloorPreview={runSnap.nextFloorPreview}
          upcomingBossPreview={runSnap.upcomingBossPreview}
          allowDraftSkip={runSnap.allowDraftSkip}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          onPickUnit={(unitId) => runCallbacks.onPickDraftUnit(unitId)}
          onSkipDraft={() => runCallbacks.onSkipDraft()}
        />
      {:else if runSnap.state.phase === 'BONUS_REWARD'}
        <BonusView
          growthExample={runSnap.growthExample}
          runState={runSnap.state}
          floors={runSnap.floors}
          nextFloorPreview={runSnap.nextFloorPreview}
          upcomingBossPreview={runSnap.upcomingBossPreview}
          benchRestPrecharge={runSnap.benchRestPrecharge}
          skillKeyLabels={runSnap.skillKeyLabels}
          onPickBonus={(bonusId) => runCallbacks.onPickRunBonus(bonusId)}
        />
      {:else if runSnap.state.phase === 'EVOLVE_REWARD' && runSnap.evolutionCatalog}
        <EvolveView
          compareDeck={runSnap.compareDeck}
          runState={runSnap.state}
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
          checkpointNotice={runSnap.scoutNotice}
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

<style>
  .asset-load-pill {
    position: absolute;
    top: 12px;
    right: 14px;
    z-index: 12;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 10px;
    border-radius: 999px;
    border: 1px solid rgba(201, 155, 82, 0.45);
    background: rgba(15, 20, 30, 0.84);
    color: #e2e8f0;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    pointer-events: none;
  }

  .asset-load-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #fbbf24;
  }
</style>
