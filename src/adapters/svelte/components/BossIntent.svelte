<script lang="ts">
  import { focusEnemy } from '../../../domain/encounter';
  import type { GameConfig, GameState } from '../../../domain/types';
  import type { RecentHit } from '../bridge.svelte';
  import { bossIntent } from '../boss-intent';

  interface Props {
    state: GameState;
    config: GameConfig;
    recent: readonly RecentHit[];
  }

  let { state, config, recent }: Props = $props();
  const enemy = $derived(focusEnemy(state));
  const intent = $derived(bossIntent(state, config));
  const last = $derived(recent.find((e) => e.type === 'ENEMY_ATTACKED'));
  const opening = $derived(intent?.kind === 'forecast' && intent.stage === 'opening');
  const charging = $derived(intent?.kind === 'forecast' && intent.stage === 'charge');
  const fatal = $derived(intent && intent.kind !== 'rest' && intent.hpAfter === 0);
</script>

<div class={['intent', charging && 'charging', opening && 'opening', fatal && 'fatal']}
  data-role="boss-intent" data-phase={state.phase.kind} role="status">
  {#if !intent}
    {state.player.hp > 0 ? '격파 · 예정 공격 취소' : '전투 종료'}
  {:else if intent.kind === 'rest'}
    {intent.delayed ? '지연 중' : '이번 턴'} · 반격 없음
  {:else}
    <div class="line">
      <strong>
        {#if intent.kind === 'impact'}
          {intent.attack.action === 'heavy' ? '강타' : '평타'} · 피격 중
        {:else if opening}
          공세 창 · {enemy.turnCounter + enemy.delayTurns}턴 반격 없음
        {:else}
          {charging ? '차지' : '평타'}{enemy.delayTurns ? ' 정지' : ''}
          {#if charging} · {intent.dueTurn}턴째 강타{/if}
          · {intent.turns === 1 ? '이번 턴' : '이번 턴 포함 ' + intent.turns + '턴'}
        {/if}
      </strong>
      <span class="risk">
        {#if intent.kind === 'impact'}확정{:else if state.phase.kind === 'RESOLVING'}매치 반영{:else}현재 기준{/if}
        · {intent.risk}
      </span>
    </div>
    <div class="line">
      <span>
        {#if intent.kind === 'forecast' && opening}{intent.dueTurn}턴째 평타 · {/if}
        경감 전 {intent.attack.rawDamage} → 경감 후 <b>{intent.attack.beforeSurvivalCap ?? intent.attack.damage}</b>
        {#if intent.attack.beforeSurvivalCap !== undefined} → 보호 후 <b>{intent.attack.damage}</b>{/if}
      </span>
      <span>내 HP {intent.hp} → <b>{intent.hpAfter}</b></span>
    </div>
    {#if last && last.enemyId === enemy.id && state.turnNumber > 1}
      <div class="note">직전 {last.action === 'heavy' ? '강타' : '평타'} · {last.rawDamage} → {last.damage} 피해 · 피격 후 HP {last.playerHp}</div>
    {:else if charging}
      <div class="note">
        {#if enemy.attackCycle?.heavyLeavesOneHp}
          강타는 HP를 최소 1 남겨요.
        {:else if state.phase.kind === 'RESOLVING'}
          이번 매치의 회복과 경감을 반영한 예상입니다.
        {:else if fatal}
          먼저 격파하거나 회복·경감으로 버티세요.
        {:else}
          회복 드롭을 맞추면 강타 전에 HP가 채워집니다.
        {/if}
      </div>
    {:else if intent.kind === 'forecast' && !opening && enemy.attackCycle}
      <div class="note">평타 후 {enemy.attackCycle.chargeTurns}턴째 강타 · 경감 전 {enemy.attackCycle.heavyDamage} 피해</div>
    {/if}
  {/if}
</div>

<style>
  .intent {
    --cue: #9ed9f2;
    color: var(--text);
    border: 1px solid var(--border-strong);
    border-left: 3px solid var(--cue);
    border-radius: var(--radius-md);
    background: rgb(15 21 32 / 94%);
    padding: 7px 11px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    line-height: 1.5;
  }
  .charging { --cue: #f7cb82; }
  .fatal:not(.opening) { --cue: #ff9e92; }
  .opening { --cue: #89dfbf; }
  .line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }
  strong, .risk { color: var(--cue); font-weight: 700; }
  strong { font-size: 15px; }
  .risk { font-size: 12px; }
  .fatal .risk { color: #ff9e92; }
  .note { font-size: 12px; color: var(--text-sub); }
</style>
