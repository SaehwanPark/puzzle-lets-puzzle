<script lang="ts">
  import {
    MOVE_TIME_PERCENT_MAX,
    MOVE_TIME_PERCENT_MIN,
    MOVE_TIME_PERCENT_STEP,
    clampMoveTimePercent,
    formatMoveTimeSeconds,
    scaleTurnDurationMs,
  } from '../../../config/move-time';
  import type { ProvisionalConfig } from '../../../config/provisional';
  import type { RunScenarioBookmark } from '../../../sim/run/run-policy-types';
  import type { VulnerableScenarioEntry } from '../../../sim/types';
  import type { OverlayCallbacks } from '../../../ports/overlay';
  import type { OverlayStore } from '../bridge.svelte';
  import { isDebugUiEnabled } from '../debugUi';
  import { buildFloorSteps, groupFloorStepsByZone } from '../view-models';

  interface Props {
    store: OverlayStore;
    config: ProvisionalConfig;
    vulnerableScenarios: readonly VulnerableScenarioEntry[];
    weakRunBookmarks: readonly RunScenarioBookmark[];
    callbacks: OverlayCallbacks;
    onToggleGrab: () => void;
    onSetMoveTimePercent: (percent: number) => void;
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
    onToggleSkyfall,
  }: Props = $props();

  const scaledMoveTimeMs = $derived(scaleTurnDurationMs(config.turnDurationMs, store.moveTimePercent));
  const moveTimeReadout = $derived(
    `${store.moveTimePercent}% · ${formatMoveTimeSeconds(scaledMoveTimeMs)}`,
  );

  const floorSteps = $derived(
    store.runSnapshot
      ? buildFloorSteps(
          store.runSnapshot.floors,
          store.runSnapshot.state.floorIndex,
          store.runSnapshot.state.phase,
        )
      : [],
  );
  const floorZoneGroups = $derived(groupFloorStepsByZone(floorSteps));
  const currentFloorNumber = $derived(
    store.runSnapshot
      ? (store.runSnapshot.floors[store.runSnapshot.state.floorIndex]?.floorNumber ?? 1)
      : 1,
  );

  const activeEnemyPresetId = $derived(
    store.mode === 'sandbox' ? (store.battle?.state.enemy.presetId ?? '') : '',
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

  function handleMoveTimeInput(ev: Event): void {
    const target = ev.currentTarget as HTMLInputElement;
    onSetMoveTimePercent(clampMoveTimePercent(Number(target.value)));
  }

  function handleMoveTimeCommit(ev: Event): void {
    const target = ev.currentTarget as HTMLInputElement;
    target.blur();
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

<header class="topbar">
  <div class="topbar-title">
    <span class="brand-name">퍼즐좋아퍼즐</span>
    {#if debugUi}
      <span class="badge-provisional">0.4.0 · PROVISIONAL</span>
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
        런 모드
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
      class="run-floor-bar"
      data-role="run-floor-bar"
      aria-label={`${floorSteps.length}층 진행도`}
    >
      <span class="run-floor-readout">
        {`${currentFloorNumber}F`}<span>{` / ${floorSteps.length}F`}</span>
      </span>
      {#each floorZoneGroups as group, groupIdx (group.zoneIndex)}
        {#if groupIdx > 0}
          <span class="run-zone-divider" aria-hidden="true"></span>
        {/if}
        <div
          class="run-zone-group"
          data-zone={group.zoneIndex}
          aria-label={`${group.zoneIndex}구역`}
        >
          <span class="run-zone-tag">{`Z${group.zoneIndex}`}</span>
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
            ></span>
          {/each}
        </div>
      {/each}
    </div>
    {#if debugUi}
      <select
        class="scenario-select run-bookmark-select"
        data-role="weak-run-loader"
        aria-label="취약 런 로드"
        title="pnpm run sim:run에서 추출된 취약 런 북마크를 결정론적 의도 리플레이로 해당 층 SCOUT까지 불러옵니다"
        disabled={weakRunBookmarks.length === 0}
        value={store.selectedWeakRunId}
        onchange={handleBookmarkChange}
      >
        <option value="">취약 런 로드…</option>
        {#each weakRunBookmarks as bm (bm.bookmarkId)}
          <option value={bm.bookmarkId} title={`${bm.label} — ${bm.reason}`}>
            {`${bm.runPolicyId} · ${bm.battleProfile} · ${bm.targetFloor}F`}
          </option>
        {/each}
      </select>
    {/if}
  </div>

  <div class="topbar-controls">
    <label class="move-time-control" data-role="move-time">
      <span class="move-time-label">조작 시간</span>
      <input
        class="move-time-slider"
        data-role="move-time-slider"
        type="range"
        min={MOVE_TIME_PERCENT_MIN}
        max={MOVE_TIME_PERCENT_MAX}
        step={MOVE_TIME_PERCENT_STEP}
        value={store.moveTimePercent}
        aria-label="기본 조작 시간"
        aria-valuemin={MOVE_TIME_PERCENT_MIN}
        aria-valuemax={MOVE_TIME_PERCENT_MAX}
        aria-valuenow={store.moveTimePercent}
        aria-valuetext={moveTimeReadout}
        title={`기본 조작 시간 ${MOVE_TIME_PERCENT_MIN}%–${MOVE_TIME_PERCENT_MAX}% (현재 ${moveTimeReadout})`}
        oninput={handleMoveTimeInput}
        onchange={handleMoveTimeCommit}
        onpointerup={handleMoveTimeCommit}
      />
      <span class="move-time-readout" data-role="move-time-readout">{moveTimeReadout}</span>
    </label>
    <button
      type="button"
      class={['ctrl-btn', store.skyfallEnabled && 'is-active']}
      data-role="skyfall-toggle"
      aria-pressed={store.skyfallEnabled}
      title="낙차 콤보 ON이면 중력·리필로 새로 생긴 매칭도 같은 턴 콤보로 이어집니다. OFF면 잔여 매칭을 점수 없이 정리합니다"
      onclick={onToggleSkyfall}
    >
      {store.skyfallEnabled ? '낙차 콤보: ON' : '낙차 콤보: OFF'}
    </button>
    <button type="button" class="ctrl-btn" data-role="grab-mode" onclick={onToggleGrab}>
      {store.grabMode === 'toggle' ? '잡기: 클릭 토글' : '잡기: 드래그 홀드'}
    </button>
    <button
      type="button"
      class={['ctrl-btn', store.muted && 'is-muted']}
      data-role="mute"
      onclick={() => callbacks.onToggleMute()}
    >
      {store.muted ? '소리 OFF' : '소리 ON'}
    </button>
    <button type="button" class="ctrl-btn" data-role="restart" onclick={() => callbacks.onRestart()}>
      재시작
    </button>
  </div>
</header>
