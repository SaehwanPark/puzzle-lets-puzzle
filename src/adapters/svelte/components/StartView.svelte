<script lang="ts">
  import {
    BOARD_PRESET_LABELS,
    DIFFICULTY_LABELS,
    type BoardPresetId,
    type DifficultyId,
  } from '../../../config/session-options';
  import { DEFAULT_RUN_ROUTE, type RunVariant } from '../../../config/run-routes';
  import type { OverlayStore } from '../bridge.svelte';

  interface Props {
    store: OverlayStore;
    onSetDifficulty: (difficulty: DifficultyId) => void;
    onSetBoardPreset: (preset: BoardPresetId) => void;
    onStartRun: (variant: RunVariant) => void;
    onOpenTutorial: () => void;
  }

  let { store, onSetDifficulty, onSetBoardPreset, onStartRun, onOpenTutorial }: Props = $props();

  const difficulties: readonly DifficultyId[] = ['easy', 'normal', 'hard'];
  const boards: readonly BoardPresetId[] = ['5x6', '6x7'];
</script>

<div class="run-overlay start-overlay" data-role="start-screen">
  <div class="start-card">
    <p class="start-kicker">퍼즐좋아퍼즐</p>
    <h1 class="start-title">출격 준비</h1>

    <div class="start-group" role="group" aria-label="난이도">
      <span class="start-label">난이도</span>
      <div class="start-choice-row">
        {#each difficulties as difficulty (difficulty)}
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
        {#each boards as preset (preset)}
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

    <button type="button" class="campaign-route" data-role="start-run" onclick={() => onStartRun(DEFAULT_RUN_ROUTE)}>
      <span class="stone-mark" aria-hidden="true"></span>
      <span>
        <strong>캠페인 시작 <small>1–20층</small></strong>
        <span>석조 회랑 → 정밀 기관실 · 중간 저장 없이 진행</span>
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
</div>

<style>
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
