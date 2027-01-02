<script lang="ts">
  import {
    BOARD_PRESET_IDS,
    BOARD_PRESET_LABELS,
    DIFFICULTY_IDS,
    DIFFICULTY_LABELS,
    type BoardPresetId,
    type DifficultyId,
  } from '../../../config/session-options';
  import { CURRENT_EDITION, DEFAULT_RUN_ROUTE, type RunVariant } from '../../../config/run-routes';
  import { formatMoveTimeSeconds, scaleTurnDurationMs } from '../../../config/move-time';
  import { PROVISIONAL_CONFIG } from '../../../config/rules';
  import type { OverlayStore } from '../bridge.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';

  interface Props {
    store: OverlayStore;
    onSetDifficulty: (difficulty: DifficultyId) => void;
    onSetBoardPreset: (preset: BoardPresetId) => void;
    onStartRun: (variant: RunVariant) => void;
    onResumeCampaign: () => void;
    onDiscardInvalid: () => void;
    onOpenTutorial: () => void;
  }

  let {
    store, onSetDifficulty, onSetBoardPreset, onStartRun,
    onResumeCampaign, onDiscardInvalid, onOpenTutorial,
  }: Props = $props();

  const save = $derived(store.checkpoint);
  const startNote = $derived(
    save.kind === 'ready'
      ? '현재 규칙으로 1층부터 · 기존 기록은 확인 후 삭제'
      : save.kind === 'empty'
        ? '2층부터 각 층 정찰에서 자동 저장 · 패배하면 기록 삭제'
        : '1층부터 시작 · 저장 없이 진행',
  );
  let pending = $state<'new' | 'discard' | null>(null);
</script>

<div class="run-overlay start-overlay" data-role="start-screen">
  <div class={['start-card', save.kind !== 'empty' && 'has-record']}>
    <h1 class="start-title">출격 준비</h1>
    {#if save.kind === 'ready'}
      <button type="button" class="campaign-route resume" data-role="resume-campaign" onclick={onResumeCampaign}>
        <span class="stone-mark" aria-hidden="true"></span>
        <span>
          <strong>{save.floor}층 정찰 · {save.zone} <small>HP {save.state.playerHp}/{save.state.maxPlayerHp}</small></strong>
          <span>
            {DIFFICULTY_LABELS[save.rules.difficulty]} · {BOARD_PRESET_LABELS[save.rules.boardPreset]} ·
            기본 {formatMoveTimeSeconds(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, save.rules.moveTimePercent))} ·
            낙차 {save.rules.skyfallEnabled ? 'ON' : 'OFF'}
            {#if save.edition !== CURRENT_EDITION} · 이전 규칙 v{save.edition}{/if}
          </span>
        </span>
        <b>이어하기 →</b>
      </button>
      <p class="new-label">새 도전 설정</p>
    {:else if save.kind !== 'empty'}
      <div class="save-warning" role="status">
        {#if save.kind === 'debug'}
          디버그 모드 · 이어하기와 자동 저장이 꺼져 있습니다.
        {:else if save.kind === 'unavailable'}
          브라우저 저장소에 접근할 수 없습니다. 저장 없이 플레이할 수 있습니다.
        {:else}
          <span>
            {save.kind === 'invalid' ? '저장 기록이 손상되었습니다.' : '이 버전과 호환되지 않는 저장 기록입니다.'}
            <br />기록을 유지하면 새 도전은 저장되지 않습니다.
          </span>
          <button class="ctrl-btn" type="button" data-role="discard-invalid" onclick={() => (pending = 'discard')}>기록 삭제</button>
        {/if}
      </div>
    {/if}
    <div class="setup">
      <div class="start-group" role="group" aria-label="난이도">
        <span class="start-label">난이도</span>
        <div class="start-choice-row">
          {#each DIFFICULTY_IDS as difficulty (difficulty)}
            <button
              type="button"
              class={['ctrl-btn', store.settings.difficulty === difficulty && 'is-active']}
              data-role={`difficulty-${difficulty}`}
              aria-pressed={store.settings.difficulty === difficulty}
              onclick={() => onSetDifficulty(difficulty)}
            >
              {DIFFICULTY_LABELS[difficulty]}
            </button>
          {/each}
        </div>
      </div>

      <div class="start-group" role="group" aria-label="보드">
        <span class="start-label">보드</span>
        <div class="start-choice-row">
          {#each BOARD_PRESET_IDS as preset (preset)}
            <button
              type="button"
              class={['ctrl-btn', store.settings.boardPreset === preset && 'is-active']}
              data-role={`board-${preset}`}
              aria-pressed={store.settings.boardPreset === preset}
              onclick={() => onSetBoardPreset(preset)}
            >
              {BOARD_PRESET_LABELS[preset]}
            </button>
          {/each}
        </div>
      </div>
    </div>

    <p class="first-play"><strong>첫 플레이 추천 · 쉬움</strong> 노을로 불 3개를 맞추세요. 불이 부족하면 Q로 칠하세요.</p>

    <button
      type="button"
      class="campaign-route"
      data-role="start-run"
      onclick={() => (save.kind === 'ready' ? (pending = 'new') : onStartRun(DEFAULT_RUN_ROUTE))}
    >
      <span class="stone-mark" aria-hidden="true"></span>
      <span>
        <strong>새로 시작 <small>1–100층</small></strong>
        <span>{startNote}</span>
      </span>
      <b>출격 →</b>
    </button>

    <div class="start-actions">
      <button type="button" class="ctrl-btn" data-role="start-gallery" onclick={() => onStartRun('gallery')}>
        회랑 비교 · 10층
      </button>
      <button type="button" class="ctrl-btn" data-role="start-legacy" onclick={() => onStartRun('standard')}>
        레거시 · 15층
      </button>
      <button type="button" class="ctrl-btn tonal" data-role="open-tutorial" onclick={onOpenTutorial}>
        튜토리얼
      </button>
    </div>
    <div class="start-actions" role="group" aria-label="1층 전투 검증">
      <button type="button" class="ctrl-btn" data-role="start-pair"
        title="1층만 일반 적 두 기로 바꿉니다. 2층부터는 레거시 15층 경로입니다."
        onclick={() => onStartRun('pair')}>
        2체 검증 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-trio"
        title="1층에서 집중·2Way·광역을 시험합니다. 2층부터는 레거시 15층 경로입니다."
        onclick={() => onStartRun('trio')}>
        3체 검증 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-gimmick"
        title="1층에서 불 흡수와 피해 무효, 적별 예고와 공용 보드를 시험합니다. 2층부터는 레거시 15층 경로입니다."
        onclick={() => onStartRun('gimmick')}>
        기믹 2체 · 1층만
      </button>
    </div>
    <div class="start-actions" role="group" aria-label="1층 보스 검증">
      <button type="button" class="ctrl-btn" data-role="start-boss"
        title="선택한 난이도에서 황동 진자의 차지와 강타에 대응합니다. 2층부터는 레거시 15층 경로입니다."
        onclick={() => onStartRun('boss')}>
        보스 강타 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-twins"
        title="장벽 수호자와 황동 진자가 협력합니다. 2층부터는 레거시 15층 경로입니다."
        onclick={() => onStartRun('twins')}>
        쌍보스 · 1층만
      </button>
    </div>
  </div>
  {#if pending === 'new' && save.kind === 'ready'}
    <ConfirmDialog
      title="새로 시작할까요?"
      message={`${save.floor}층 정찰 저장 기록을 지우고 1층부터 시작할까요? 삭제하면 복구할 수 없습니다.`}
      confirmLabel="새로 시작"
      onCancel={() => (pending = null)}
      onConfirm={() => {
        pending = null;
        onStartRun(DEFAULT_RUN_ROUTE);
      }}
    />
  {:else if pending === 'discard'}
    <ConfirmDialog
      title="저장 기록을 삭제할까요?"
      message="불러올 수 없는 저장 기록을 삭제할까요? 삭제하면 복구할 수 없습니다."
      confirmLabel="기록 삭제"
      onCancel={() => (pending = null)}
      onConfirm={() => {
        pending = null;
        onDiscardInvalid();
      }}
    />
  {/if}
</div>

<style>
  .setup { display: flex; gap: 28px; flex-wrap: wrap; }
  .start-card { margin: auto; }
  .has-record { gap: 11px; }
  .first-play { margin: 0; font-size: 13px; line-height: 1.5; color: var(--text-sub); }
  .first-play strong { color: #aff0d9; margin-right: 6px; }
  .new-label {
    margin: 2px 0 0;
    border-top: 1px solid var(--border-strong);
    padding-top: 12px;
    color: var(--text-sub);
    font-size: 13px;
    font-weight: 650;
  }
  .save-warning {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-left: 3px solid #d4ac76;
    background: #302923;
    color: #f1d7ac;
    font-size: 13px;
    line-height: 1.6;
  }
  .campaign-route.resume {
    border-color: #498273;
    background: linear-gradient(108deg, #1e3935, #192934);
    color: #c3ded5;
  }
  .resume strong, .resume b { color: #aff0d9; }
  .resume small { color: #d2dfda; }
  .resume:hover, .resume:focus-visible { border-color: #a4e4cc; }
  .campaign-route {
    display: flex;
    gap: 16px;
    align-items: center;
    border: 1px solid #73674e;
    border-radius: var(--radius-card);
    padding: 14px 17px;
    background: linear-gradient(110deg, #282a2b, #181e27 72%);
    text-align: left;
    font: inherit;
    font-size: 12px;
    color: #c2cbd4;
    cursor: pointer;
  }
  .campaign-route:hover, .campaign-route:focus-visible { border-color: #e0c392; }
  .campaign-route strong { display: block; margin-bottom: 4px; font-size: 17px; color: #f0e9dc; }
  .campaign-route small { margin-left: 6px; font-size: 12px; color: #dbbf8c; font-weight: 500; }
  .campaign-route b { margin-left: auto; white-space: nowrap; color: #eed3a4; font-size: 14px; }
  .stone-mark {
    width: 26px; height: 38px;
    background: linear-gradient(90deg, #ece2cd 50%, #9a8c74 50%);
    clip-path: polygon(50% 0, 100% 31%, 50% 100%, 0 31%);
    display: grid; place-items: center;
  }
  .stone-mark::before {
    content: ''; width: 10px; height: 10px;
    background: #65c2a0; border: 3px solid #19252b;
    transform: translateY(-3px) rotate(45deg);
  }
</style>
