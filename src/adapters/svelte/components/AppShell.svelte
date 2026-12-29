<script lang="ts">
  import type { ProvisionalConfig } from '../../../config/provisional';
  import type { OverlayCallbacks, RunOverlayCallbacks } from '../../../ports/overlay';
  import type { RunScenarioBookmark } from '../../../sim/run/run-policy-types';
  import type { VulnerableScenarioEntry } from '../../../sim/types';
  import type { OverlayStore } from '../bridge.svelte';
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
</script>

<TopBar {store} {config} {vulnerableScenarios} {weakRunBookmarks} {callbacks} {onToggleGrab} />

<main class="stage-wrap" data-role="stage-wrap" bind:this={stageWrapEl}>
  <canvas class="stage-canvas" data-role="stage" bind:this={canvasEl}></canvas>
</main>
