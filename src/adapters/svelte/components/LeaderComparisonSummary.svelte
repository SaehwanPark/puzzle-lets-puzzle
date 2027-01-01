<script lang="ts">
  import type { DeckComparison } from '../deck-comparison';
  import { counterReadiness, counterSourceText } from '../deck-counters';
  import { ATTR_LABEL } from '../formatters';

  let { view }: { view: DeckComparison } = $props();
  const sides = $derived([view.before, view.after]);
  const rows = [
    { key: 'minimum', label: '최소 발동' },
    { key: 'full', label: '주력 발동' },
  ] as const;
  type Activation = NonNullable<DeckComparison['before']['activations']['minimum']>;

  function pattern(activation: Activation) {
    const shapes = { two_way: '4직선', row: '가로줄', l_shape: 'L자', cross: '십자', square_3x3: '3×3', vertical_heal: '세로줄' };
    return activation.plan.clusters.map((g) => {
      const name = g.color === 'heal' ? '회복' : ATTR_LABEL[g.color];
      return name + ' ' + g.cells.length + '개' + (g.shapes.length ? ' (' + g.shapes.map((shape) => shapes[shape]).join('·') + ')' : '');
    }).join(' + ');
  }

  function deltaLabel(before: Activation | null, after: Activation | null) {
    if (!before || !after) return '';
    const delta = after.rawDamage - before.rawDamage;
    return delta === 0 ? '동일' : delta > 0 ? '+' + delta.toLocaleString() : '−' + Math.abs(delta).toLocaleString();
  }

  function changed(before: Activation | null, after: Activation | null) {
    if (!before || !after) return '';
    return after.rawDamage > before.rawDamage ? 'up' : after.rawDamage < before.rawDamage ? 'down' : '';
  }
</script>

<section class="activation-guide" aria-label="리더 발동 기준 덱 비교" aria-live="polite" data-role="leader-activation-summary">
  <div class="comparison-grid">
    <span class="caption">비교할 덱</span>
    {#each sides as side}
      <div class="deck-name">
        <small>{side.label}</small>
        <b>{side.leader?.name ?? '리더 없음'} 리더</b>
        <span>{side.focus.unit.name}{side.focus.benched ? ' (보관함)' : ''} · {side.focus.unit.skill.shortLabel}</span>
      </div>
    {/each}
    {#each rows as row}
      <div class="label">
        <b>{row.label}</b>
        <small>원피해</small>
        {#if view.baseline?.activations[row.key]}
          <small>진화 전 {view.baseline.activations[row.key]?.rawDamage.toLocaleString()}</small>
        {:else if view.before.activations[row.key] && view.after.activations[row.key]}
          <small class={changed(view.before.activations[row.key], view.after.activations[row.key])}>{deltaLabel(view.before.activations[row.key], view.after.activations[row.key])}</small>
        {/if}
      </div>
      {#each sides as side, i}
        {const act = $derived(side.activations[row.key])}
        {#if act}
          <div class="activation" data-activation={row.key} data-side={i ? 'after' : 'before'}>
            <strong>{act.rawDamage.toLocaleString()}</strong>
            {#if view.baseline?.activations[row.key]}
              <small class={changed(view.baseline.activations[row.key], act)}>진화 전 대비 {deltaLabel(view.baseline.activations[row.key], act)}</small>
            {/if}
            <span class="condition">{act.plan.baseCombos}콤보{act.plan.leaderEval.bonusCombos ? ' +' + act.plan.leaderEval.bonusCombos : ''} · ×{act.plan.leaderEval.atkMultiplier}</span>
            <span class="pattern">{pattern(act)}</span>
            <small>이 층 순피해 {act.plan.totalNetDamage.toLocaleString()}{act.plan.absorbedAny ? ' · 흡수 발생' : ''}{act.plan.voidedAny ? ' · 무효 발생' : ''}{act.plan.resolveTriggered ? ' · 근성' : ''}</small>
            <small>회복 +{act.healed} · 리더 경감 {Math.round(act.plan.leaderEval.damageReductionRate * 100)}%</small>
            {#if act.charged.length}
              <small class="up">{act.charged.map((s) => s.name + ' ' + s.before + '→' + s.after + 'T').join(' · ')} 충전</small>
            {/if}
          </div>
        {:else}
          <div class="activation"><span>현재 HP·예시에서 발동 확인 안 됨</span></div>
        {/if}
      {/each}
    {/each}
    <span class="caption">스킬·조작</span>
    {#each sides as side}
      <div>
        <b>{side.focus.unit.skill.shortLabel}</b>
        <small>{side.focus.benched ? '보관함 · ' : ''}{side.focus.remainingCooldown ? side.focus.remainingCooldown + 'T 대기' : '준비'} · 기본 {side.focus.unit.skill.cooldownTurns}T</small>
        <small>조작 +{side.moveBonusMs / 1000}초 · 회전 대기 {side.rotateMs / 1000}초</small>
      </div>
    {/each}
  </div>
  <p class="note">각 리더의 실제 발동 예시입니다. 원피해는 상성·방어·적 HP 상한 전의 주·부속성 합계이며 조건이 다르면 같은 퍼즐 난이도의 비교가 아닙니다. 현재 HP로 계산, 스킬·낙차·시간 보너스 제외. 같은 판은 상세 보기에서 확인하세요.</p>

  <div class="coverage-head"><b>{view.floorNumber}층 기믹 대응 전후</b><span>편성 강제 없음 · 대체 공략 참고</span></div>
  {#each view.counters as tool (tool.label)}
    <div class="counter-row">
      <div>
        <b>{tool.threat ?? tool.label}</b>
        <small>{tool.label} · <em class={{ up: tool.status === '확보' || tool.status === 'B만', down: tool.status === '상실' || tool.status === 'A만' }}>{tool.status === '공백' ? '즉시 대응 없음' : tool.status === '양쪽 공백' ? '양쪽 즉시 대응 없음' : tool.status}</em>{#if !tool.before.length && tool.after.length} · 스킬 확보{:else if tool.before.length && !tool.after.length} · 스킬 상실{/if}</small>
      </div>
      {#each [tool.before, tool.after] as sources}
        <div>
          <b class={{ up: sources.some((s) => s.remainingCooldown === 0) }}>{counterReadiness(sources, tool.kind)}</b>
          {#if sources.length}<small>{sources.map(counterSourceText).join(' · ')}</small>{/if}
        </div>
      {/each}
      <small class="alternative">스킬 외: {tool.alternative}</small>
    </div>
  {:else}
    <p class="note">공개된 특수 대응 필요 없음</p>
  {/each}
</section>

<style>
  .activation-guide { min-width: 0; font-size: 13px; }
  .comparison-grid, .counter-row { display: grid; grid-template-columns: minmax(80px, 0.65fr) repeat(2, minmax(0, 1fr)); column-gap: 14px; }
  .comparison-grid > *, .counter-row > div { border-bottom: 1px solid var(--border); padding: 8px 0; min-width: 0; }
  .comparison-grid > .caption, .label { color: #c3cbd5; }
  .activation strong { display: block; font-size: 24px; font-weight: 700; color: #f3e1b9; }
  .deck-name b { display: block; font-size: 16px; color: #9ad5e5; }
  small, .deck-name span, .pattern { display: block; font-size: 12px; color: #b4bfce; overflow-wrap: anywhere; }
  .condition { color: #c9e8ee; font-weight: 600; }
  .pattern { color: #ebd2a2; margin: 2px 0; }
  .up { color: #91ddb5; }
  .down { color: #ffa598; }
  .note { font-size: 12px; color: #b4bfce; margin: 8px 0 10px; }
  .coverage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; border-top: 1px solid var(--border); padding-top: 8px; color: #e4c691; }
  .coverage-head span { color: #b4bfce; font-size: 12px; }
  .counter-row { font-size: 12px; }
  .counter-row > div { border-bottom: 0; padding: 5px 0 0; }
  .alternative { grid-column: 1 / -1; padding-bottom: 5px; border-bottom: 1px solid var(--border); }
  em { font-style: normal; font-weight: 700; }
</style>
