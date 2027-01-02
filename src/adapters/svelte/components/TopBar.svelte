<script lang="ts">
  import type { ProvisionalConfig } from '../../../config/provisional';
  import type { InputStabilitySettings } from '../../../config/input-stability';
  import type { RunScenarioBookmark } from '../../../sim/run/run-policy-types';
  import type { VulnerableScenarioEntry } from '../../../sim/types';
  import type { OverlayCallbacks } from '../../../ports/overlay';
  import type { OverlayStore } from '../bridge.svelte';
  import { isDebugUiEnabled } from '../debugUi';
  import { buildFloorSteps, visibleFloorGroups } from '../view-models';
  import SettingsPanel from './SettingsPanel.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';

  interface Props {
    store: OverlayStore;
    config: ProvisionalConfig;
    vulnerableScenarios: readonly VulnerableScenarioEntry[];
    weakRunBookmarks: readonly RunScenarioBookmark[];
    callbacks: OverlayCallbacks;
    onToggleGrab: () => void;
    onSetMoveTimePercent: (percent: number) => void;
    onSetInputStability: (settings: InputStabilitySettings) => void;
    onToggleSkyfall: () => void;
  }

  let {
    store,
    config,
    vulnerableScenarios,
    weakRunBookmarks,
    callbacks,
    onToggleGrab,
    onSetMoveTimePercent,
    onSetInputStability,
    onToggleSkyfall,
  }: Props = $props();

  let settingsOpen = $state(false);
  let confirmRestart = $state(false);
  let settingsWrap: HTMLDivElement | undefined = $state();

  const floorSteps = $derived(
    store.runSnapshot
      ? buildFloorSteps(
          store.runSnapshot.floors,
          store.runSnapshot.state.floorIndex,
          store.runSnapshot.state.phase,
        )
      : [],
  );
  const progress = $derived(visibleFloorGroups(floorSteps, store.runSnapshot?.state.floorIndex ?? 0));
  const currentFloor = $derived(
    store.runSnapshot ? store.runSnapshot.floors[store.runSnapshot.state.floorIndex] : undefined,
  );

  const activeEnemyPresetId = $derived(
    store.mode === 'sandbox' ? (store.battle?.state.encounter.enemies[0]?.presetId ?? '') : '',
  );
  const activePartyPresetId = $derived(
    store.mode === 'sandbox' ? (store.battle?.state.partyPresetId ?? '') : '',
  );
  const debugUi = isDebugUiEnabled();

  function handleScenarioChange(ev: Event): void {
    const target = ev.currentTarget as HTMLSelectElement;
    const picked = vulnerableScenarios.find((entry) => entry.scenarioId === target.value);
    store.setScenarioId(target.value);
    if (picked) {
      callbacks.onLoadVulnerableScenario(picked);
    }
  }

  function handleWindowPointerDown(ev: PointerEvent): void {
    if (!settingsOpen) return;
    const target = ev.target;
    if (target instanceof Node && settingsWrap?.contains(target)) return;
    settingsOpen = false;
  }

  function handleWindowKeyDown(ev: KeyboardEvent): void {
    if (settingsOpen && ev.key === 'Escape') {
      settingsOpen = false;
    }
  }

  function handleBookmarkChange(ev: Event): void {
    const target = ev.currentTarget as HTMLSelectElement;
    const picked = weakRunBookmarks.find((bm) => bm.bookmarkId === target.value);
    store.setWeakRunId(target.value);
    if (picked) {
      callbacks.onLoadWeakRunBookmark(picked);
    }
  }
</script>

<svelte:window onpointerdown={handleWindowPointerDown} onkeydown={handleWindowKeyDown} />

<header class="topbar">
  <div class="topbar-title">
    <span class="brand-name">퍼즐좋아퍼즐</span>
    {#if debugUi}
      <span class="badge-provisional">0.34.0 · PROVISIONAL</span>
    {/if}
    <div class="mode-switch" role="group" aria-label="게임 모드 전환">
      <button
        type="button"
        class={['mode-btn', store.mode === 'title' && 'is-active']}
        data-role="mode-title"
        onclick={() => callbacks.onReturnToTitle()}
      >
        시작
      </button>
      <button
        type="button"
        class={['mode-btn', store.mode === 'run' && 'is-active']}
        data-role="mode-run"
        onclick={() => callbacks.onToggleMode('run')}
      >
        도전 모드
      </button>
      <button
        type="button"
        class={['mode-btn', store.mode === 'sandbox' && 'is-active']}
        data-role="mode-sandbox"
        onclick={() => callbacks.onToggleMode('sandbox')}
      >
        샌드박스
      </button>
    </div>
  </div>

  <div class={['topbar-presets', store.mode !== 'sandbox' && 'hidden']} data-role="sandbox-bar">
    <div class="preset-bar" data-role="preset-bar" aria-label="테스트용 적 프리셋">
      {#each config.enemyPresets as preset (preset.id)}
        <button
          type="button"
          class={['preset-btn', preset.id === activeEnemyPresetId && 'is-active']}
          title={`${preset.name} 프리셋으로 전환`}
          onclick={() => callbacks.onSwitchPreset(preset.id)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
    <span class="preset-divider" aria-hidden="true"></span>
    <div
      class="preset-bar party-preset-bar"
      data-role="party-preset-bar"
      aria-label="테스트용 파티 프리셋"
    >
      <span class="preset-group-label">파티</span>
      {#each config.partyPresets ?? [] as partyPreset (partyPreset.id)}
        <button
          type="button"
          class={[
            'preset-btn',
            'party-preset-btn',
            partyPreset.id === activePartyPresetId && 'is-active',
          ]}
          title={`${partyPreset.label} 테스트 파티 프리셋으로 전환`}
          onclick={() => callbacks.onSwitchPartyPreset(partyPreset.id)}
        >
          {partyPreset.label}
        </button>
      {/each}
    </div>
    <span class="preset-divider" aria-hidden="true"></span>
    <select
      class="scenario-select"
      data-role="vulnerable-loader"
      aria-label="취약 조합 로드"
      title="pnpm run sim:balance에서 발견된 취약/실패 시나리오를 바로 불러옵니다"
      disabled={vulnerableScenarios.length === 0}
      value={store.selectedScenarioId}
      onchange={handleScenarioChange}
    >
      <option value="">취약 조합 로드…</option>
      {#each vulnerableScenarios as entry (entry.scenarioId)}
        <option
          value={entry.scenarioId}
          title={`${entry.label} — ${entry.reason} (seed ${entry.seed})`}
        >
          {`${entry.enemyPresetId} · ${entry.partyPresetId} · L${entry.leaderSlotIndex} (${entry.outcome})`}
        </option>
      {/each}
    </select>
  </div>

  <div class={['run-bar', store.mode !== 'run' && 'hidden']} data-role="run-bar">
    <div
      class={['run-floor-bar', progress.count > 3 && 'chapter']}
      data-role="run-floor-bar"
      aria-label={`${floorSteps.length}층 진행도`}
    >
      <span class="run-floor-readout">
        {#if currentFloor?.zone}{currentFloor.zone.name} · {/if}
        {`${currentFloor?.floorNumber ?? 1}F`}<span>{` / ${floorSteps.length}F`}</span>
      </span>
      {#each progress.groups as group, groupIdx (group.zoneIndex)}
        {#if groupIdx > 0}
          <span class="run-zone-divider" aria-hidden="true"></span>
        {/if}
        <div
          class={['run-zone-group', group.steps.some((step) => step.isCurrent) && 'active-zone']}
          data-zone={group.zoneIndex}
          aria-label={`${group.zoneIndex}구역`}
        >
          <span class="run-zone-tag">{progress.count > 3
            ? `구역 ${group.zoneIndex}/${progress.count}` : `Z${group.zoneIndex}`}</span>
          {#each group.steps as step (step.floorNumber)}
            <span
              class={[
                'floor-tick',
                step.isCleared && 'is-cleared',
                step.isCurrent && 'is-current',
                step.badge === 'boss' && 'is-boss',
                step.badge === 'mid_boss' && 'is-mid',
              ]}
              aria-label={`${step.floorNumber}F ${step.isCurrent ? '현재' : step.isCleared ? '완료' : '예정'}`}
              title={`${group.zoneIndex}구역 ${step.floorNumber}F · ${step.title}`}
            >{progress.count > 3 ? step.floorNumber : ''}</span>
          {/each}
        </div>
      {/each}
    </div>
    {#if debugUi}
      <select
        class="scenario-select run-bookmark-select"
        data-role="weak-run-loader"
        aria-label="레거시 15층 취약 런 북마크 로드"
        title="레거시 15층 검증용입니다. 선택하면 현재 런을 교체하고 북마크의 정찰 화면으로 이동합니다."
        disabled={weakRunBookmarks.length === 0}
        value={store.selectedWeakRunId}
        onchange={handleBookmarkChange}
      >
        <option value="">취약 런 로드…</option>
        {#each weakRunBookmarks as bm (bm.bookmarkId)}
          <option value={bm.bookmarkId} title={`${bm.label} — ${bm.reason}`}>
            {`레거시 · ${bm.runPolicyId} · ${bm.battleProfile} · ${bm.targetFloor}F`}
          </option>
        {/each}
      </select>
    {/if}
  </div>

  <div class="topbar-controls">
    <div class="settings-anchor" bind:this={settingsWrap}>
      <button
        type="button"
        class={['ctrl-btn', settingsOpen && 'is-active']}
        data-role="settings-toggle"
        aria-haspopup="dialog"
        aria-expanded={settingsOpen}
        title="조작·마우스 안정화·소리 설정"
        onclick={() => (settingsOpen = !settingsOpen)}
      >
        설정
      </button>
      {#if settingsOpen}
        <SettingsPanel
          {store}
          {onSetMoveTimePercent}
          {onSetInputStability}
          {onToggleSkyfall}
          {onToggleGrab}
          onToggleMute={() => callbacks.onToggleMute()}
          onClose={() => (settingsOpen = false)}
        />
      {/if}
    </div>
    <button type="button" class="ctrl-btn" data-role="restart" onclick={() => (confirmRestart = true)}>
      재시작
    </button>
  </div>
  {#if confirmRestart}
    <ConfirmDialog
      title="다시 시작할까요?"
      message={store.checkpoint.kind === 'ready'
        ? `${store.checkpoint.floor}층 정찰 저장 기록을 지우고 지금 도전을 1층부터 다시 시작할까요?`
        : '지금 도전을 1층부터 다시 시작할까요?'}
      confirmLabel="다시 시작"
      onCancel={() => (confirmRestart = false)}
      onConfirm={() => {
        confirmRestart = false;
        callbacks.onRestart();
      }}
    />
  {/if}
</header>
