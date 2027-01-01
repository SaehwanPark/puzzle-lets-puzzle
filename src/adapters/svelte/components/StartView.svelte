<script lang="ts">
  import {
    BOARD_PRESET_LABELS,
    DIFFICULTY_LABELS,
    type BoardPresetId,
    type DifficultyId,
  } from '../../../config/session-options';
  import type { RunVariant } from '../../../config/trial-openers';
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
            class={['ctrl-btn', store.difficulty === difficulty && 'is-active']}
            data-role={`difficulty-${difficulty}`}
            aria-pressed={store.difficulty === difficulty}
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
            class={['ctrl-btn', store.boardPreset === preset && 'is-active']}
            data-role={`board-${preset}`}
            aria-pressed={store.boardPreset === preset}
            onclick={() => onSetBoardPreset(preset)}
          >
            {BOARD_PRESET_LABELS[preset]}
          </button>
        {/each}
      </div>
    </div>

    <div class="start-actions">
      <button type="button" class="ctrl-btn primary" data-role="start-run" onclick={() => onStartRun('standard')}>
        런 시작
      </button>
      <button type="button" class="ctrl-btn tonal" data-role="open-tutorial" onclick={onOpenTutorial}>
        튜토리얼
      </button>
    </div>
    <div class="start-actions" role="group" aria-label="1층 전투 검증">
      <button type="button" class="ctrl-btn" data-role="start-pair"
        title="1층만 일반 적 두 기로 바꿉니다. 2층부터는 기존 런과 같습니다."
        onclick={() => onStartRun('pair')}>
        2체 검증 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-trio"
        title="1층에서 집중·2Way·광역을 시험합니다. 2층부터는 기존 런과 같습니다."
        onclick={() => onStartRun('trio')}>
        3체 검증 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-gimmick"
        title="1층에서 불 흡수와 피해 무효, 적별 예고와 공용 보드를 시험합니다. 2층부터는 기존 런과 같습니다."
        onclick={() => onStartRun('gimmick')}>
        기믹 2체 · 1층만
      </button>
    </div>
    <div class="start-actions" role="group" aria-label="1층 보스 검증">
      <button type="button" class="ctrl-btn" data-role="start-boss"
        title="선택한 난이도에서 황동 진자의 차지와 강타에 대응합니다. 2층부터는 기존 런과 같습니다."
        onclick={() => onStartRun('boss')}>
        보스 강타 · 1층만
      </button>
      <button type="button" class="ctrl-btn" data-role="start-twins"
        title="장벽 수호자와 황동 진자가 협력합니다. 선택한 난이도에서 첫 전투만 바꿉니다."
        onclick={() => onStartRun('twins')}>
        쌍보스 · 1층만
      </button>
    </div>
  </div>
</div>
