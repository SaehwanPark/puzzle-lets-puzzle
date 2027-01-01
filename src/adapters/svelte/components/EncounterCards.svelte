<script lang="ts">
  import { PROVISIONAL_CONFIG } from '../../../config/provisional';
  import { nextAttack } from '../../../domain/encounter';
  import type { EncounterState, EnemyState, GameConfig, GameState, OwnedTelegraph } from '../../../domain/types';
  import type { RecentHit } from '../bridge.svelte';
  import { twinForecast } from '../twin-intent';
  import TwinIntent from './TwinIntent.svelte';
  import { formationCenter } from '../../formation';
  import { ATTR_LABEL, formatEnemyGimmickChip, formationStrikes, phaseWarning } from '../formatters';
  import { defenseHint, formationRecap, warningText } from '../formation-info';

  interface Props {
    encounter: EncounterState;
    source: GameState | { readonly scoutHp: number };
    config?: GameConfig;
    telegraphs: readonly OwnedTelegraph[];
    boardStatus?: string;
    pauseTurns?: number;
    bypass?: boolean;
    recent?: readonly RecentHit[];
    onSelect?: (id: string) => void;
  }

  let { encounter, source, config = PROVISIONAL_CONFIG, telegraphs, boardStatus = '', pauseTurns = 0, bypass = false, recent = [], onSelect }: Props = $props();
  const phase = $derived('phase' in source ? source.phase : undefined);
  const twins = $derived(encounter.enemies.some((e) => e.attackCycle));
  // Spent links become null. Keep their release visible after either member falls.
  const linked = $derived(twins || encounter.enemies.some((e) => e.allyGuard !== undefined));
  const rows = $derived(linked ? twinForecast(encounter, config, source) : []);
  const guarded = $derived(linked || telegraphs.length > 0 || !!boardStatus || encounter.enemies.some((e) => e.gimmicks.length || e.phaseTransition));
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

  function forecast(enemy: EnemyState, cancelled: boolean) {
    const { turns, rawDamage } = nextAttack(enemy);
    const cycle = enemy.attackCycle;
    if (!phase) return cycle
      ? `${turns}턴째 평타 ${rawDamage} → ${turns + cycle.chargeTurns}턴째 강타 ${cycle.heavyDamage} · ${cycle.openingTurns}턴 쉼`
      : `${enemy.attackIntervalTurns}턴마다 ${rawDamage} 피해`;
    if (cancelled) return '격파 예정 · 공격 취소';
    if (phase.kind === 'ENEMY_ACTING') {
      const attack = linked
        ? rows[0]?.hits.find((hit) => hit.attack.enemyId === enemy.id)?.attack
        : phase.attacks.find((hit) => hit.enemyId === enemy.id);
      return attack ? `공격 중 · ${attack.damage} 피해` : '이번 턴 대기';
    }
    if (cycle) {
      if (cycle.stage === 'opening') return `공세 창 ${enemy.turnCounter + enemy.delayTurns}턴 · 다음 평타 ${rawDamage} (경감 전)`;
      const due = turns === 1 ? '이번 턴' : '이번 포함 ' + turns + '턴';
      if (cycle.stage === 'charge') return `차지 · 강타 ${rawDamage} (경감 전) · ${due}`;
      return `${due} 평타 ${rawDamage} → ${cycle.chargeTurns}턴 뒤 강타 ${cycle.heavyDamage} (경감 전)`;
    }
    return `${turns === 1 ? '이번 턴' : '이번 포함 ' + turns + '턴'} · ${rawDamage} 피해`;
  }
</script>

{#snippet card(enemy: EnemyState)}
  {const selected = $derived(encounter.targetId === enemy.id)}
  {const last = $derived(formationRecap(recent, enemy.id))}
  {const frozen = $derived(enemy.delayTurns > 0 || (phase?.kind === 'ENEMY_ACTING' && phase.delayedEnemyIds.includes(enemy.id)))}
  {const pending = $derived(telegraphs.filter((t) => t.ownerId === enemy.id))}
  {const cancelled = $derived(linked && phase?.kind === 'RESOLVING' && phase.plan.enemyResults.some((r) => r.enemyId === enemy.id && !r.hpAfter))}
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
    {enemy.hp ? forecast(enemy, cancelled) : '공격 없음'}
    {#if frozen} · 지연 {Math.max(1, enemy.delayTurns)}턴{/if}
    {#if enemy.hp && enemy.phaseTransition}
      <span class="shift"> · {enemy.phaseTransitionTriggered ? '2페이즈' : enemy.allyGuard && enemy.phaseTransition.releaseGuard ? phaseWarning(enemy.phaseTransition) : `HP ${Math.round(enemy.phaseTransition.hpRatioThreshold * 100)}% 이하 전환`}</span>
    {/if}
  </span>
  {#if enemy.hp}
    {#each enemy.gimmicks as g}
      {const chip = $derived(formatEnemyGimmickChip(g))}
      <span class="defense" title={chip.tip}>{chip.label} · {defenseHint(g, bypass, enemy.hp / enemy.maxHp)}</span>
    {/each}
    {#each pending as t (t.id)}
      <span class="warning">{warningText(t)}{cancelled ? ' · 취소 예정' : pauseTurns ? ` · 전체 정지 ${pauseTurns}턴` : frozen ? ' · 정지' : ''}</span>
    {/each}
  {/if}
  {#if last.changes || last.effects}
    <span class="recap">{last.changes}{#if last.effects}<span class="excess">{last.changes ? ' · ' : ''}{last.effects}</span>{/if}</span>
  {/if}
{/snippet}

<section class={["formation", guarded && "guarded", linked && "twins"]} aria-label="적 편대" data-role="formation" data-phase={phase?.kind ?? 'SCOUT'}>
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

  {#if linked}
    <TwinIntent {encounter} {phase} {rows} />
  {/if}
  {#if !linked && (!guarded || !phase || !strikes)}
    <p class="rules">같은 공격색 한 묶음 · 3개 집중 · 4개 직선 2Way · 5개 이상 광역</p>
  {/if}
  <p aria-live="polite">
    {#if !phase && linked}
      {#if !twins}장벽 제공자 또는 받는 적이 쓰러지면 즉시 해제됩니다.<br />
      {:else}
      {#if encounter.enemies.some((e) => e.attackCycle?.heavyLeavesOneHp)}강타만 HP 1 보호 · {/if}
      강타를 쓴 적만 쉽니다 · 회복과 경감은 피격 전 적용<br />
      {/if}
      조작 전 표적 선택 · 같은 공격색 3개 집중, 4직선 2Way, 5개 이상 광역
    {:else if !phase}
      조작 전 적을 선택하세요. 2Way는 표적과 나머지 중 가장 왼쪽 적을 칩니다.<br />
      광역은 생존자 전원에게 적중합니다. 분산 시 표적 {PROVISIONAL_CONFIG.formationFocusWeight}몫 · 나머지 각 1몫<br />
      초과 피해는 사라지며 표적을 잃으면 다음 타격부터 맨 왼쪽 생존자를 겨냥합니다.
    {:else}
      {#if strikes || boardStatus}
        <strong class={['previous', linked && !boardStatus && 'inline']}>
          {#if boardStatus}<span class="shared" data-role="shared-board">공용 보드 · {boardStatus}</span>{/if}
          {#if strikes}{boardStatus ? '　|　' : ''}직전 · {strikes}{redirects ? ' · ' + redirects : ''}{/if}
        </strong>
      {/if}
      {#if !remaining}
        편대 전멸
      {:else if twins}
        {#if remaining === 1}남은 적에게 자동 집중{:else}{canSelect ? '적이나 카드로 표적 변경' : '조작 중 표적 고정'} · 분산 시 표적 {config.formationFocusWeight}몫, 그 외 1몫{/if}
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
  .twins .member { padding: 6px 9px; }
  .formation:not([data-phase="SCOUT"]) p, .twins p {
    line-height: 1.35; background: rgb(15 21 32 / 88%); border-radius: var(--radius-md); padding: 3px;
  }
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
  .trio .defense { word-break: keep-all; text-wrap: balance; }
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
  .formation[data-phase="SCOUT"] .forecast { text-wrap: balance; }
  .forecast, .recap { word-break: keep-all; }
  .forecast { font-weight: 650; }
  .urgent { color: #ffb29d; }
  .down { border-style: dashed; color: var(--text-sub); background: #10151dcc; }
  .down b { color: #efcc8d; }
  p { margin: 4px 0 0; text-align: center; line-height: 1.5; text-shadow: 0 1px 2px #000; }
  .rules { color: #e7eef5; font-weight: 600; margin-top: 7px; }
  .previous { display: block; color: #9cdbea; }
  .previous.inline { display: inline; margin-right: 8px; }
  .excess { color: #efcc8d; font-size: 12px; }
  .recap { color: #e0e5ed; }
</style>
