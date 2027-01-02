<script lang="ts">
  import { focusEnemy } from '../../../domain/encounter';
  import type { FloorDef, RunState } from '../../../domain/run/run-types';
  import type { GameState } from '../../../domain/types';
  import { formatEnemyDisplayName } from '../formatters';
  import ConfirmDialog from './ConfirmDialog.svelte';

  interface Props {
    mode: 'run' | 'sandbox';
    runState?: RunState | null;
    checkpointNotice?: string | null;
    floors?: readonly FloorDef[];
    battleState?: GameState | null;
    onRestartRun: () => void;
    onRestartSandbox: () => void;
  }

  let { mode, runState, checkpointNotice, floors = [], battleState, onRestartRun, onRestartSandbox }: Props =
    $props();

  const isRunVictory = $derived(runState?.phase === 'RUN_VICTORY');
  const currentFloor = $derived(runState ? floors[runState.floorIndex] : undefined);
  const checkpoint = $derived(isRunVictory && currentFloor?.exit === 'checkpoint');
  // Short comparison routes end on an evolution. A direct campaign finish
  // celebrates the last fight without advertising another choice or a save.
  const finale = $derived(checkpoint && currentFloor?.reward.kind === 'none');
  const atkPct = $derived(runState ? Math.round(runState.runModifiers.atkBonusRate * 100) : 0);
  let confirmRestart = $state(false);
</script>

{#if mode === 'run' && runState}
  <div class={['run-banner-card', isRunVictory ? 'is-victory' : 'is-defeat', { finale }]}>
    {#if finale}
      <div class="sunrise" aria-hidden="true"></div>
    {/if}
    <div class="scout-floor-pill">{finale ? '도전 완주' : checkpoint ? '도전 완료' : isRunVictory ? 'RUN VICTORY' : 'RUN DEFEAT'}</div>
    <h2 class="end-banner-title">
      {checkpoint
        ? `${currentFloor?.zone?.name} · ${currentFloor?.floorNumber}층 돌파`
        : isRunVictory ? `${floors.length}층 클리어 · 도전 완료`
        : `${currentFloor?.floorNumber ?? runState.floorIndex + 1}층에서 패배`}
    </h2>
    <div class="end-banner-sub">
      {isRunVictory
        ? `총 ${runState.totalTurnsPlayed}턴 · 남은 HP ${runState.playerHp} / ${runState.maxPlayerHp}`
        : `총 ${runState.totalTurnsPlayed}턴 진행`}
    </div>
    <div class="run-banner-note">
      {`영입 로스터 ${runState.roster.length}기${atkPct > 0 ? ` · 공격력 보너스 +${atkPct}%` : ''}`}
    </div>
    {#if finale}
      <div class="finale-stats">{currentFloor?.zone?.index}개 구역 돌파 · 진화 {Object.keys(runState.evolvedUnits).length}기 · 마지막 전투 {runState.lastBattleTurns}턴</div>
    {:else if checkpoint}
      <div class="run-banner-note">진화 {Object.keys(runState.evolvedUnits).length}기 · 마지막 구역을 돌파했습니다.</div>
    {/if}
    {#if checkpointNotice}
      <div class="run-banner-note" role="status">{checkpointNotice}</div>
    {/if}
    <button
      type="button"
      class="ctrl-btn primary"
      data-action="restart-run"
      onclick={() => (confirmRestart = true)}
    >
      {currentFloor?.zone ? '같은 도전 다시 시작' : '새 도전 시작'}
    </button>
    {#if confirmRestart}
      <ConfirmDialog
        title="다시 시작할까요?"
        message="현재 도전을 1층부터 다시 시작할까요?"
        confirmLabel="다시 시작"
        onCancel={() => (confirmRestart = false)}
        onConfirm={() => {
          confirmRestart = false;
          onRestartRun();
        }}
      />
    {/if}
  </div>
{:else if mode === 'sandbox' && battleState && (battleState.phase.kind === 'VICTORY' || battleState.phase.kind === 'DEFEAT')}
  <div class="end-banner" data-role="end-banner">
    <div class="end-banner-title" data-role="end-banner-title">
      {battleState.phase.kind === 'VICTORY'
        ? `${formatEnemyDisplayName(focusEnemy(battleState).name)} 격파`
        : '체력이 소진되었습니다'}
    </div>
    <div class="end-banner-sub" data-role="end-banner-sub">
      {battleState.phase.kind === 'VICTORY'
        ? `총 ${battleState.turnNumber}턴 · 마지막 ${battleState.lastComboCount}콤보 / ${battleState.lastDamageDealt} 대미지`
        : `${battleState.turnNumber}턴 만에 종료`}
    </div>
    <button
      type="button"
      class="ctrl-btn primary"
      data-role="banner-restart"
      onclick={onRestartSandbox}
    >
      새 보드로 다시 플레이
    </button>
  </div>
{/if}

<style>
  .run-banner-card.finale {
    width: min(440px, 92%);
    padding-top: 0;
    overflow: hidden;
    border-color: #b49372;
    background: linear-gradient(180deg, #302738, #161a28 62%, #101420);
  }

  .sunrise {
    height: 130px;
    width: calc(100% + 80px);
    margin-bottom: -24px;
    background: linear-gradient(180deg, transparent 58%, #24202f),
      url('/assets/origin/dawn.webp') center 33% / cover;
  }

  .finale .scout-floor-pill {
    position: relative;
    background: #322734;
    color: #ffd49c;
    letter-spacing: .2em;
  }

  .finale-stats {
    color: #eed1ae;
    font-size: 13px;
    margin-bottom: 10px;
  }
</style>
