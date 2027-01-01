<script lang="ts">
  import type { EncounterState, TurnPhase } from '../../../domain/types';
  import type { twinForecast } from '../twin-intent';

  interface Props {
    encounter: EncounterState;
    phase: TurnPhase | undefined;
    rows: ReturnType<typeof twinForecast>;
  }

  let { encounter, phase, rows }: Props = $props();
  const owner = $derived(encounter.enemies.find((e) => e.allyGuard));
  const guard = $derived(owner?.allyGuard);
  const target = $derived(encounter.enemies.find((e) => e.id === guard?.targetId));
  const releasing = $derived(phase?.kind === 'RESOLVING' && phase.plan.enemyResults.some((r) => r.hpAfter === 0));
  const basis = $derived(phase?.kind === 'ENEMY_ACTING' ? '확정'
    : phase?.kind === 'RESOLVING' ? '매치 반영' : phase ? '현재 기준' : '무대처 시');

  function action(row: (typeof rows)[number]) {
    const attacks = row.hits.map((hit) => hit.attack);
    const kind = attacks.every((a) => a.action === 'heavy') ? '강타'
      : attacks.some((a) => a.action === 'heavy') ? '혼합' : '평타';
    if (attacks.length > 1) return kind;
    const actor = encounter.enemies.find((e) => e.id === attacks[0]?.enemyId);
    return `${actor?.name ?? ''} ${kind}`;
  }
</script>

<div class="pressure" role="status" data-role="twin-forecast">
  <div class="headline">
    {#if guard && owner && target}
      <strong>{owner.name} → {target.name} 방어 +{guard.defenseBonus} · {releasing ? '해제 예정' : guard.remainingTurns + '턴'}</strong>
    {:else}
      <strong>장벽 해제</strong>
    {/if}
    <span>{basis} · 왼쪽부터 합산</span>
  </div>
  {#each rows as row (row.turn)}
    <div class={['damage', row.hpAfter === 0 && 'fatal']} data-turn={row.turn}>
      <strong>{row.turn}턴째 {action(row)}</strong>
      <span>
        경감 전 {row.raw} → 후 <b>{row.mitigated}</b>
        {#if row.damage !== row.mitigated}
          → 보호 {row.damage}
        {:else if row.hits.length > 1}
          ({row.hits.map(({attack}) => attack.damage).join(' + ')})
        {/if}
      </span>
      <span>내 HP {row.hp} → <b>{row.hpAfter}</b>{#if !row.hpAfter}&nbsp;(−{row.hp}) 치명{row.stoppedEarly ? " · 후속 중단" : ""}{/if}</span>
    </div>
  {:else}
    {phase?.kind === 'DEFEAT' ? '내 HP 0 · 패배' : phase?.kind === 'ENEMY_ACTING' ? '이번 턴 반격 없음' : '격파 · 예정 공격 취소'}
  {/each}
</div>

<style>
  .pressure {
    margin-top: 5px;
    padding: 6px 10px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-strong);
    background: rgb(15 21 32 / 95%);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--text);
    line-height: 1.6;
  }
  .headline, .damage {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px;
    flex-wrap: wrap;
  }
  .headline { color: #b7c8d9; }
  .headline strong { color: #f4ce93; }
  .damage { font-size: 13px; }
  .fatal { color: #ffad9b; font-weight: 650; }
</style>
