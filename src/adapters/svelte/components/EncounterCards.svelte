<script lang="ts">
  import { PROVISIONAL_CONFIG } from '../../../config/provisional';
  import { nextAttack } from '../../../domain/encounter';
  import type { EncounterState, EnemyState, OwnedTelegraph, TurnPhase } from '../../../domain/types';
  import type { RecentHit } from '../bridge.svelte';
  import { formationCenter } from '../../formation';
  import { ATTR_LABEL, formatEnemyGimmickChip, formationStrikes } from '../formatters';
  import { defenseHint, formationRecap, warningText } from '../formation-info';

  interface Props {
    encounter: EncounterState;
    phase?: TurnPhase;
    telegraphs: readonly OwnedTelegraph[];
    boardStatus?: string;
    pauseTurns?: number;
    bypass?: boolean;
    recent?: readonly RecentHit[];
    onSelect?: (id: string) => void;
  }

  let { encounter, phase, telegraphs, boardStatus = '', pauseTurns = 0, bypass = false, recent = [], onSelect }: Props = $props();
  const guarded = $derived(telegraphs.length > 0 || !!boardStatus || encounter.enemies.some((e) => e.gimmicks.length || e.phaseTransition));
  const remaining = $derived(encounter.enemies.filter((enemy) => enemy.hp > 0).length);
  const canSelect = $derived(phase?.kind === 'IDLE' && remaining > 1);

  const count = $derived(encounter.enemies.length);
  const packets = $derived(recent.filter((hit) => hit.type === 'ATTACK_PACKET_RESOLVED').map((hit) => hit.packet));
  const strikes = $derived(formationStrikes(packets));
  // A KO between main and sub can leave three cards showing damage from two-target strikes.
  const redirects = $derived.by(() => {
    const pairs = new Map<number, string[]>();
    for (const packet of packets) {
      if (packet.targetMode !== 'two_way') continue;
      const enemy = encounter.enemies.find((e) => e.id === packet.targetId);
      if (!enemy) continue;
      const group = pairs.get(packet.attackIndex) ?? [];
      group.push(enemy.name);
      pairs.set(packet.attackIndex, group);
    }
    const aims = [...new Set([...pairs.values()].map((names) => names.join(' + ')))];
    return aims.length > 1 ? aims.join(' → ') : '';
  });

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
  {const last = $derived(formationRecap(recent, enemy.id))}
  {const frozen = $derived(enemy.delayTurns > 0 || (phase?.kind === 'ENEMY_ACTING' && phase.delayedEnemyIds.includes(enemy.id)))}
  {const pending = $derived(telegraphs.filter((t) => t.ownerId === enemy.id))}
  <span class="name">
    <span class={`attr-pill bg-${enemy.attr}`}>{ATTR_LABEL[enemy.attr]}</span>
    <strong>{enemy.name}</strong>
    <b>{!enemy.hp ? '격파' : selected ? (phase ? '◎ 표적' : '첫 표적') : canSelect ? '선택' : ''}</b>
  </span>
  <span class="health" data-role="enemy-hp-text">
    {#if phase}
      <strong>{enemy.hp.toLocaleString()}</strong> / {enemy.maxHp.toLocaleString()} HP
    {:else}
      HP <strong>{enemy.maxHp.toLocaleString()}</strong> · 방어 {enemy.defense}
    {/if}
  </span>
  <span class="track"><span style:width={`${100 * enemy.hp / enemy.maxHp}%`}></span></span>
  <span class={['forecast', phase && enemy.hp && nextAttack(enemy).turns === 1 && 'urgent']}>
    {enemy.hp ? forecast(enemy) : '공격 없음'}
    {#if frozen} · 지연 {Math.max(1, enemy.delayTurns)}턴{/if}
    {#if enemy.hp && enemy.phaseTransition}
      <span class="shift"> · {enemy.phaseTransitionTriggered ? '2페이즈' : `HP ${Math.round(enemy.phaseTransition.hpRatioThreshold * 100)}% 이하 전환`}</span>
    {/if}
  </span>
  {#if enemy.hp}
    {#each enemy.gimmicks as g}
      {const chip = $derived(formatEnemyGimmickChip(g))}
      <span class="defense" title={chip.tip}>{chip.label} · {defenseHint(g, bypass, enemy.hp / enemy.maxHp)}</span>
    {/each}
    {#each pending as t (t.id)}
      <span class="warning">{warningText(t)}{pauseTurns ? ` · 전체 정지 ${pauseTurns}턴` : frozen ? ' · 정지' : ''}</span>
    {/each}
  {/if}
  {#if last.changes}<span class="recap">{last.changes}</span>{/if}
  {#if last.effects}<span class="excess">{last.effects}</span>{/if}
{/snippet}

<section class={["formation", guarded && "guarded"]} aria-label="적 편대" data-role="formation" data-phase={phase?.kind ?? 'SCOUT'}>
  <div class={['members', count === 3 && 'trio']}>
    {#each encounter.enemies as enemy, i (enemy.id)}
      {#if onSelect}
        <button type="button" class={['member', !enemy.hp && 'down']}
          style:--center={formationCenter(i, count) * 100 + '%'}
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

  {#if !guarded || !phase || !strikes}
    <p class="rules">같은 공격색 한 묶음 · 3개 집중 · 4개 직선 2Way · 5개 이상 광역</p>
  {/if}
  <p aria-live="polite">
    {#if !phase}
      조작 전 적을 선택하세요. 2Way는 표적과 나머지 중 가장 왼쪽 적을 칩니다.<br />
      광역은 생존자 전원에게 적중합니다. 분산 시 표적 {PROVISIONAL_CONFIG.formationFocusWeight}몫 · 나머지 각 1몫<br />
      초과 피해는 사라지며 표적을 잃으면 다음 타격부터 맨 왼쪽 생존자를 겨냥합니다.
    {:else}
      {#if strikes || boardStatus}
        <strong class="previous">
          {#if boardStatus}<span class="shared" data-role="shared-board">공용 보드 · {boardStatus}</span>{/if}
          {#if strikes}{boardStatus ? '　|　' : ''}직전 · {strikes}{redirects ? ' · ' + redirects : ''}{/if}
        </strong>
      {/if}
      {#if !remaining}
        편대 전멸
      {:else if remaining === 1}
        남은 적에게 자동 집중 · 예고는 경감 전
      {:else}
        {canSelect ? '적이나 카드로 표적 변경' : '조작 중 표적 고정'} · 분산 시 표적 {PROVISIONAL_CONFIG.formationFocusWeight}몫, 그 외 각 1몫 · 예고는 경감 전
      {/if}
    {/if}
  </p>
</section>

<style>
  .formation { width: 100%; margin-inline: auto; pointer-events: auto; }
  .guarded .member { gap: 2px; padding: 8px 10px; line-height: 1.28; }
  .defense, .shift, .warning { font-size: 12px; }
  .defense { color: #f3cb8e; }
  .shift { color: #c6b0eb; font-weight: 500; }
  .warning { color: #9cdbea; font-weight: 600; }
  .shared { color: #b4ead4; }
  .members { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px; }
  .trio { gap: 7px; }
  .trio .member { padding: 9px 8px; gap: 4px; }
  .trio .name { gap: 4px; }
  .trio .name strong { font-size: 13px; }
  .trio .name b { font-size: 11px; }
  .trio button:enabled::after { width: 29%; }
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
  button:enabled::after {
    content: ''; position: absolute; top: 31%; bottom: 34%; width: 40%;
    left: var(--center); transform: translateX(-50%);
  }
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
  p { margin: 4px 0 0; text-align: center; line-height: 1.5; text-shadow: 0 1px 2px #000; }
  .rules { color: #e7eef5; font-weight: 600; margin-top: 7px; }
  .previous { display: block; color: #9cdbea; }
  .excess { color: #efcc8d; font-size: 12px; }
  .recap { color: #e0e5ed; }
</style>
