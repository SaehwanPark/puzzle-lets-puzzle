<script lang="ts">
  import { nextAttack } from '../../../domain/encounter';
  import type { EncounterState, EnemyState, TurnPhase } from '../../../domain/types';
  import type { RecentHit } from '../bridge.svelte';
  import { ATTR_LABEL } from '../formatters';

  interface Props {
    encounter: EncounterState;
    phase?: TurnPhase;
    recent?: readonly RecentHit[];
    onSelect?: (id: string) => void;
  }

  let { encounter, phase, recent = [], onSelect }: Props = $props();
  const remaining = $derived(encounter.enemies.filter((enemy) => enemy.hp > 0).length);
  const canSelect = $derived(phase?.kind === 'IDLE' && remaining > 1);

  function recap(enemy: EnemyState) {
    return recent.filter((hit) => hit.enemyId === enemy.id).map((hit) =>
      hit.type === 'ENEMY_ATTACKED' ? `내 HP −${hit.damage}` :
        `적 HP −${hit.amount.toLocaleString()}`
    ).join(' · ');
  }

  function forecast(enemy: EnemyState) {
    const { turns, rawDamage } = nextAttack(enemy);
    if (!phase) return `${enemy.attackIntervalTurns}턴마다 ${rawDamage} 피해`;
    if (phase.kind === 'ENEMY_ACTING') {
      const attack = phase.attacks.find((hit) => hit.enemyId === enemy.id);
      return attack ? `공격 중 · ${attack.damage} 피해` : '이번 턴 대기';
    }
    return `${turns === 1 ? '이번 턴' : turns + '턴 뒤'} · ${rawDamage} 피해`;
  }
</script>

{#snippet card(enemy: EnemyState)}
  {const selected = $derived(encounter.targetId === enemy.id)}
  {const last = $derived(recap(enemy))}
  <span class="name">
    <span class={`attr-pill bg-${enemy.attr}`}>{ATTR_LABEL[enemy.attr]}</span>
    <strong>{enemy.name}</strong>
    <b>{!enemy.hp ? '격파' : selected ? (phase ? '◎ 표적' : '첫 표적') : canSelect ? '선택' : ''}</b>
  </span>
  <span class="health" data-role="enemy-hp-text">
    <strong>{enemy.hp.toLocaleString()}</strong> / {enemy.maxHp.toLocaleString()} HP
    {#if !phase} · 방어 {enemy.defense}{/if}
  </span>
  <span class="track"><span style:width={`${100 * enemy.hp / enemy.maxHp}%`}></span></span>
  <span class={['forecast', phase && enemy.hp && nextAttack(enemy).turns === 1 && 'urgent']}>
    {enemy.hp ? forecast(enemy) : '공격 없음'}
  </span>
  {#if last}<span class="recap">{last}</span>{/if}
{/snippet}

<section class="formation" aria-label="일반 적 편대" data-role="formation" data-phase={phase?.kind ?? 'SCOUT'}>
  <div class="pair">
    {#each encounter.enemies as enemy, i (enemy.id)}
      {#if onSelect}
        <button type="button" class={['member', !enemy.hp && 'down', i === 0 && 'left']}
          aria-pressed={encounter.targetId === enemy.id}
          disabled={!canSelect || !enemy.hp}
          data-target={enemy.id}
          onclick={() => onSelect?.(enemy.id)}>
          {@render card(enemy)}
        </button>
      {:else}
        <div class="member">{@render card(enemy)}</div>
      {/if}
    {/each}
  </div>
  <p aria-live="polite">
    {#if !phase}
      조작 전에 표적을 고르세요. 격파 후 남은 타격은 다음 적에게 갑니다.
    {:else if !remaining}
      편대 전멸
    {:else if remaining === 1}
      남은 적에게 자동 집중 · 예고는 경감 전
    {:else}
      {canSelect ? '적이나 카드를 눌러 표적 변경' : '조작 중 표적 고정'} · 예고는 경감 전
    {/if}
  </p>
</section>

<style>
  .formation { width: 100%; margin-inline: auto; pointer-events: auto; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .member {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 12px;
    color: var(--text);
    font: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    background: rgba(14, 17, 24, 0.94);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-card);
    text-align: left;
  }
  button { cursor: pointer; }
  button:disabled { cursor: default; }
  button:enabled:hover, button:focus-visible { outline: 2px solid #c5e5eb; outline-offset: 2px; }
  button[aria-pressed="true"] { background: #14232d; border-color: #7acee4; box-shadow: inset 0 0 0 1px #7acee4; }
  /* Extend the native button onto its model. The containing block is the left HUD. */
  button:enabled::after { content: ''; position: absolute; top: 29%; bottom: 34%; width: 40%; right: 7%; }
  button.left:enabled::after { left: 7%; right: auto; }
  .name { display: flex; align-items: center; gap: 6px; }
  .name strong { font-size: 15px; }
  b { margin-left: auto; font-size: 12px; color: #9cdbea; }
  .health, .recap, p { color: #bbc5d3; font-size: 12px; }
  .health strong { color: var(--text); font-size: 14px; }
  .track { width: 100%; overflow: hidden; background: #354050; height: 5px; border-radius: 4px; }
  .track span { background: #ce8683; display: block; height: 100%; }
  .forecast { font-weight: 650; }
  .urgent { color: #ffb29d; }
  .down { border-style: dashed; color: var(--text-sub); background: #10151dcc; }
  .down b { color: #efcc8d; }
  p { margin: 6px 0 0; text-align: center; text-shadow: 0 1px 2px #000; }
</style>
