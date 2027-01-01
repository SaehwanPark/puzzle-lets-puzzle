<script lang="ts">
  import {
    DEFAULT_INPUT_STABILITY,
    INPUT_STABILITY_LABELS,
    INPUT_STABILITY_RANGES,
    clampInputStability,
    formatStabilityCellRatio,
    type InputStabilitySettings,
  } from '../../../config/input-stability';
  import {
    MOVE_TIME_PERCENT_DEFAULT,
    MOVE_TIME_PERCENT_MAX,
    MOVE_TIME_PERCENT_MIN,
    MOVE_TIME_PERCENT_STEP,
    clampMoveTimePercent,
    formatMoveTimeSeconds,
    scaleTurnDurationMs,
  } from '../../../config/move-time';
  import { PROVISIONAL_CONFIG } from '../../../config/provisional';
  import type { OverlayStore } from '../bridge.svelte';

  interface Props {
    store: OverlayStore;
    onSetMoveTimePercent: (percent: number) => void;
    onSetInputStability: (settings: InputStabilitySettings) => void;
    onToggleSkyfall: () => void;
    onToggleGrab: () => void;
    onToggleMute: () => void;
    onClose: () => void;
  }

  let {
    store,
    onSetMoveTimePercent,
    onSetInputStability,
    onToggleSkyfall,
    onToggleGrab,
    onToggleMute,
    onClose,
  }: Props = $props();

  const stabilityKeys: readonly (keyof InputStabilitySettings)[] = [
    'axisStepRatio',
    'reverseHysteresisRatio',
    'axisSwitchHysteresisRatio',
  ];

  const scaledMoveTimeMs = $derived(
    scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, store.moveTimePercent),
  );
  const moveTimeReadout = $derived(
    `${store.moveTimePercent}% · ${formatMoveTimeSeconds(scaledMoveTimeMs)}`,
  );
  const stabilityRows = $derived(
    stabilityKeys.map((key) => ({
      key,
      label: INPUT_STABILITY_LABELS[key],
      range: INPUT_STABILITY_RANGES[key],
      value: store.inputStability[key],
    })),
  );

  function handleMoveTimeInput(ev: Event): void {
    const target = ev.currentTarget as HTMLInputElement;
    onSetMoveTimePercent(clampMoveTimePercent(Number(target.value)));
  }

  function handleStabilityInput(key: keyof InputStabilitySettings, ev: Event): void {
    const target = ev.currentTarget as HTMLInputElement;
    onSetInputStability(
      clampInputStability({ ...store.inputStability, [key]: Number(target.value) }),
    );
  }

  function releaseFocus(ev: Event): void {
    (ev.currentTarget as HTMLInputElement).blur();
  }

  function resetToDefaults(): void {
    if (store.moveTimePercent !== MOVE_TIME_PERCENT_DEFAULT) {
      onSetMoveTimePercent(MOVE_TIME_PERCENT_DEFAULT);
    }
    onSetInputStability(DEFAULT_INPUT_STABILITY);
    if (!store.skyfallEnabled) {
      onToggleSkyfall();
    }
    if (store.grabMode !== 'toggle') {
      onToggleGrab();
    }
  }
</script>

<div class="settings-panel" data-role="settings-panel" role="dialog" aria-label="설정">
  <div class="settings-head">
    <span class="settings-title">설정</span>
    <button
      type="button"
      class="settings-close"
      data-role="settings-close"
      aria-label="설정 닫기"
      onclick={onClose}
    >
      닫기
    </button>
  </div>

  <section class="settings-section" aria-label="조작 시간">
    <label class="setting-row setting-slider-row">
      <span class="setting-label">조작 시간</span>
      <input
        class="setting-slider"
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
        oninput={handleMoveTimeInput}
        onchange={releaseFocus}
        onpointerup={releaseFocus}
      />
      <span class="setting-readout" data-role="move-time-readout">{moveTimeReadout}</span>
    </label>
  </section>

  <section class="settings-section" aria-label="마우스 안정화">
    <span class="settings-section-title">마우스 안정화</span>
    {#each stabilityRows as row (row.key)}
      <label class="setting-row setting-slider-row">
        <span class="setting-label">{row.label}</span>
        <input
          class="setting-slider"
          data-role={`stability-${row.key}`}
          type="range"
          min={row.range.min}
          max={row.range.max}
          step={row.range.step}
          value={row.value}
          aria-label={row.label}
          aria-valuemin={row.range.min}
          aria-valuemax={row.range.max}
          aria-valuenow={row.value}
          aria-valuetext={formatStabilityCellRatio(row.value)}
          oninput={(ev) => handleStabilityInput(row.key, ev)}
          onchange={releaseFocus}
          onpointerup={releaseFocus}
        />
        <span class="setting-readout setting-readout-num">
          {formatStabilityCellRatio(row.value)}
        </span>
      </label>
    {/each}
  </section>

  <section class="settings-section" aria-label="전투">
    <div class="setting-toggle-row">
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
      <button
        type="button"
        class="ctrl-btn"
        data-role="grab-mode"
        onclick={onToggleGrab}
      >
        {store.grabMode === 'toggle' ? '잡기: 클릭 토글' : '잡기: 드래그 홀드'}
      </button>
    </div>
  </section>

  <section class="settings-section settings-section-last" aria-label="소리와 초기화">
    <div class="setting-toggle-row">
      <button
        type="button"
        class={['ctrl-btn', store.muted && 'is-muted']}
        data-role="mute"
        onclick={onToggleMute}
      >
        {store.muted ? '소리 OFF' : '소리 ON'}
      </button>
      <button
        type="button"
        class="ctrl-btn"
        data-role="settings-reset"
        onclick={resetToDefaults}
      >
        기본값으로
      </button>
    </div>
  </section>
</div>

<style>
  .settings-panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 40;
    width: 318px;
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    background: rgba(15, 20, 30, 0.97);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    box-shadow: 0 14px 34px rgba(0, 0, 0, 0.45);
  }

  .settings-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .settings-title {
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--text);
  }

  .settings-close {
    cursor: pointer;
    font-family: inherit;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--muted);
    background: transparent;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 2px 7px;
  }

  .settings-close:hover {
    color: var(--text);
    border-color: var(--border-strong);
  }

  .settings-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }

  .settings-section-last {
    padding-bottom: 0;
  }

  .settings-section-title {
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--muted);
  }

  .setting-slider-row {
    display: grid;
    grid-template-columns: 104px 1fr 56px;
    align-items: center;
    gap: 7px;
  }

  .setting-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-sub);
    white-space: nowrap;
  }

  .setting-slider {
    appearance: none;
    width: 100%;
    height: 14px;
    margin: 0;
    background: transparent;
    cursor: pointer;
  }

  .setting-slider:focus-visible {
    outline: 1px solid var(--accent-cyan);
    outline-offset: 2px;
    border-radius: var(--radius-xs);
  }

  .setting-slider::-webkit-slider-runnable-track {
    height: 3px;
    border-radius: var(--radius-xs);
    background: var(--surface-inset);
    border: 1px solid var(--border);
  }

  .setting-slider::-webkit-slider-thumb {
    appearance: none;
    width: 11px;
    height: 11px;
    margin-top: -5px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--accent);
  }

  .setting-slider::-moz-range-track {
    height: 3px;
    border-radius: var(--radius-xs);
    background: var(--surface-inset);
    border: 1px solid var(--border);
  }

  .setting-slider::-moz-range-thumb {
    width: 11px;
    height: 11px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--accent);
  }

  .setting-readout {
    font-size: 10.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--accent);
    text-align: right;
    white-space: nowrap;
  }

  .setting-toggle-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .setting-toggle-row :global(.ctrl-btn) {
    font-size: 11px;
    padding: 4px 8px;
  }
</style>
