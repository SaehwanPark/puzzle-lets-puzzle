<script lang="ts">
  import type { ResolutionPlan } from '../../../domain/types';
  import type { DeckComparison } from '../deck-comparison';
  import { hpChange } from '../formation-info';
  import { formatAttrPair, formationStrikes } from '../formatters';

  let { view }: { view: DeckComparison } = $props();
  const { before, after } = $derived(view);
  const sides = $derived([before, after]);
  const moving = $derived(view.kind === 'leader');
  const delta = $derived(after.plan.totalNetDamage - before.plan.totalNetDamage);

  function chargeLine(side: DeckComparison['before']) {
    const changed = side.slots.filter((s) => s.afterLeader < s.remainingCooldown);
    return changed.map((s) => `${s.unit.skill.keyLabel} 대기 ${s.remainingCooldown} → ${s.afterLeader}턴`).join(' · ') || '이 예시에서 추가 충전 없음';
  }

  function outcome(plan: ResolutionPlan) {
    return [
      !plan.packets.length && '공격색 없음',
      plan.absorbedAny && '흡수',
      plan.voidedAny && '무효',
      plan.piercedVoidAny && '관통',
      plan.resolveTriggered && '근성',
      plan.enemyHpAfter === 0 && '격파',
    ].filter(Boolean).join(' · ');
  }

  function readiness(s: DeckComparison['before']['focus']) {
    if (s.benched) return '보관함 · 미출전';
    return s.rested ? '휴식 완충' : s.remainingCooldown ? `${s.remainingCooldown}턴 뒤` : '첫 턴 준비';
  }
  const relation = { advantage: '유리', neutral: '보통', disadvantage: '불리' };
</script>

<section aria-label="덱 비교 요약" aria-live="polite">
  <div class="line columns">
    <span>{before.focus.benched ? '보관함' : moving ? '왕관' : '출전'}</span>
    {#each sides as side}
      {const s = $derived(side.focus)}
      <div>
        <small>{side.label}</small>
        <b>{s.benched ? '' : s.unit.skill.keyLabel + ' '}{s.unit.name}</b>
        {formatAttrPair(s.unit.mainAttr, s.unit.subAttr)} · {view.enemies.length > 1 ? '첫 표적에' : '주속성'} {relation[s.relation]}
      </div>
    {/each}
  </div>
  <div class="line damage">
    <span>{view.enemies.length > 1 ? '합산 피해' : '예상 피해'}</span>
    {#each sides as side, i}
      <div>
        <strong data-role={i ? 'after-damage' : 'before-damage'}>{side.plan.totalNetDamage.toLocaleString()}</strong>
        {#if i}
          <b class={{ up: delta > 0, down: delta < 0 }}>
            {view.kind === 'evolution' ? 'A 대비 ' : ''}{delta ? (delta > 0 ? '▲ +' : '▼ −') + Math.abs(delta).toLocaleString() : '동일'}
          </b>
        {/if}
        {#if outcome(side.plan) && view.enemies.length === 1}<em>{outcome(side.plan)}</em>{/if}
        {#if view.enemies.length > 1}
          <p class="spread">{formationStrikes(side.plan.packets)}</p>
          <p>{side.plan.enemyResults.map((r) => {
            const target = view.enemies.find((e) => e.id === r.enemyId);
            if (!target) return '';
            const shots = side.plan.packets.filter((p) => p.targetId === target.id);
            const voidCount = shots.filter((p) => p.outcome === 'voided').length;
            const tags = [
              shots.some((p) => p.outcome === 'absorbed') && '흡수',
              voidCount && `무효 ${voidCount}회`,
              shots.some((p) => p.voidBroken) && '관통',
              shots.some((p) => p.resolveTriggered) && '근성',
              r.hpAfter === 0 && '격파',
            ].filter(Boolean).join('·');
            return `${target.name} ${hpChange(r.hpAfter - target.hp)}${tags ? ' (' + tags + ')' : ''}`;
          }).join(' · ')}</p>
        {/if}
      </div>
    {/each}
  </div>
  <div class="line">
    <span>리더</span>
    {#each sides as side}
      {const ev = $derived(side.plan.leaderEval)}
      <div>
        <b>{side.leader?.name ?? '없음'} · {ev.triggeredTier === 'none' ? '미발동' : '×' + ev.atkMultiplier}</b>
        {side.plan.baseCombos}콤보{ev.bonusCombos ? ` +${ev.bonusCombos}` : ''}
        <p>{side.leader?.leaderSkill?.summary ?? '리더 스킬 없음'}</p>
      </div>
    {/each}
  </div>
  <div class="line">
    <span>회복·경감</span>
    {#each sides as side}
      <div>
        HP +{side.healed} (최대 {side.plan.totalHeal}) · {Math.round(side.plan.leaderEval.damageReductionRate * 100)}% 경감
      </div>
    {/each}
  </div>
  <div class="line">
    <span>{moving ? '조작·충전' : '스킬'}</span>
    {#each sides as side}
      {const s = $derived(side.focus)}
      <div>
        {#if moving}
          조작 +{side.moveBonusMs / 1000}초 · 회전 대기 {side.rotateMs / 1000}초
          <p>{chargeLine(side)}</p>
        {:else}
          <b>{s.unit.skill.shortLabel}</b>
          <p>{readiness(s)} · 기본 {s.unit.skill.cooldownTurns}턴</p>
        {/if}
      </div>
    {/each}
  </div>
  <div class="line tools">
    <span>{view.enemies.length > 1 ? '진입 시 준비' : '첫 턴 대응'}</span>
    <div>
      {#each view.counters as tool}
        <span class={{ up: tool.status === '확보', down: tool.status === '상실' }}>
          {tool.label} {tool.status}
        </span>
      {:else}
        {view.inReward ? '공개된 초기 기믹 없음' : '특수 기믹·예고 없음'}
      {/each}
    </div>
  </div>
</section>

<style>
  .line > span, p { color: #b4bfce; }
  .spread { color: #9ad5e5; }
  .damage em { color: #f0c486; font-style: normal; font-size: 12px; }
  p { margin: 3px 0 0; font-size: 12px; }
  .line {
    display: grid;
    grid-template-columns: 86px repeat(2, minmax(0, 1fr));
    align-items: center;
    column-gap: 14px;
    padding: 10px 0;
    border-bottom: 1px solid var(--border);
  }
  .line b, .line small, .damage strong { margin-right: 6px; }
  .columns { padding-top: 0; }
  .columns b { font-size: 16px; }
  .columns small { font-size: 12px; color: #9ad5e5; }
  .damage strong { font-size: 24px; }
  .damage b, .tools span { font-size: 13px; }
  .tools { border: none; padding-bottom: 0; }
  .tools div { grid-column: span 2; display: flex; gap: 10px; flex-wrap: wrap; }
  .up { color: #83dfb1; }
  .down { color: #ff998f; }
</style>
