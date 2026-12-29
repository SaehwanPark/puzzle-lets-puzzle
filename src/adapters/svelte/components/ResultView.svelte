<script lang="ts">
  import type { FloorDef, RunState } from '../../../domain/run/run-types';
  import type { GameState } from '../../../domain/types';

  interface Props {
    mode: 'run' | 'sandbox';
    runState?: RunState | null;
    floors?: readonly FloorDef[];
    battleState?: GameState | null;
    onRestartRun: () => void;
    onRestartSandbox: () => void;
  }

  let { mode, runState, floors = [], battleState, onRestartRun, onRestartSandbox }: Props =
    $props();

  const isRunVictory = $derived(runState?.phase === 'RUN_VICTORY');
  const currentFloor = $derived(runState ? floors[runState.floorIndex] : undefined);
  const atkPct = $derived(runState ? Math.round(runState.runModifiers.atkBonusRate * 100) : 0);
</script>

{#if mode === 'run' && runState}
  <div
    class="run-banner-card"
    class:is-victory={isRunVictory}
    class:is-defeat={!isRunVictory}
  >
    <div class="scout-floor-pill">{isRunVictory ? 'RUN VICTORY' : 'RUN DEFEAT'}</div>
    <h2 class="end-banner-title">
      {isRunVictory
        ? `${floors.length}층 보스 격파 · 런 승리!`
        : `${currentFloor?.floorNumber ?? runState.floorIndex + 1}층에서 쓰러졌습니다`}
    </h2>
    <div class="end-banner-sub">
      {isRunVictory
        ? `총 ${runState.totalTurnsPlayed}턴 · 남은 HP ${runState.playerHp} / ${runState.maxPlayerHp}`
        : `총 ${runState.totalTurnsPlayed}턴 진행`}
    </div>
    <div class="run-banner-note">
      {`영입 로스터 ${runState.roster.length}기${atkPct > 0 ? ` · 공격력 보너스 +${atkPct}%` : ''}`}
    </div>
    <button type="button" class="ctrl-btn primary" data-action="restart-run" onclick={onRestartRun}>
      새 런 시작
    </button>
  </div>
{:else if mode === 'sandbox' && battleState && (battleState.phase.kind === 'VICTORY' || battleState.phase.kind === 'DEFEAT')}
  <div class="end-banner" data-role="end-banner">
    <div class="end-banner-title" data-role="end-banner-title">
      {battleState.phase.kind === 'VICTORY'
        ? `${battleState.enemy.name} 격파!`
        : '체력이 모두 소진되었습니다'}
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
