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

  function sameSources(tool: DeckComparison['counters'][number]) {
    return tool.before.length === tool.after.length && tool.before.every((s, i) =>
      s.unit.id === tool.after[i]?.unit.id && s.unit.name === tool.after[i]?.unit.name &&
      s.remainingCooldown === tool.after[i]?.remainingCooldown &&
      s.unit.skill.shortLabel === tool.after[i]?.unit.skill.shortLabel,
    );
  }

  function changed(before: Activation | null, after: Activation | null) {
    if (!before || !after) return '';
    return after.rawDamage > before.rawDamage ? 'up' : after.rawDamage < before.rawDamage ? 'down' : '';
  }
</script>

<section class="activation-guide" aria-label="리더 발동 기준 덱 비교" aria-live="polite" data-role="leader-activation-summary">
  <div class="power-column">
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
            <small>조건: {act.condition}</small>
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
  <p class="note">각 리더의 준비된 발동 예시 중 가장 작은 공격입니다. 원피해는 상성·방어·적 HP 상한 전의 주·부속성 합계이며 조건이 다르면 같은 퍼즐 난이도의 비교가 아닙니다. 현재 HP로 계산, 스킬·낙차·시간 보너스 제외. 같은 판은 상세 보기에서 확인하세요.</p>

  </div>
  <div class="coverage-column">
  <div class="coverage-head"><b>{view.floorNumber}층 기믹 대응 전후</b><span>편성 강제 없음 · 대체 공략 참고</span></div>
  {#each view.counters as tool (tool.label)}
    <div class="counter-row">
      <div class="counter-label">
        <b>{tool.threat ?? tool.label}</b>
        <small>{tool.label} · <em class={{ up: tool.status === '확보' || tool.status === 'B만', down: tool.status === '상실' || tool.status === 'A만' }}>{tool.status === '공백' ? '즉시 대응 없음' : tool.status === '양쪽 공백' ? '양쪽 즉시 대응 없음' : tool.status}</em>{#if !tool.before.length && tool.after.length} · 스킬 확보{:else if tool.before.length && !tool.after.length} · 스킬 상실{/if}</small>
      </div>
      {#if sameSources(tool)}
        <div class="counter-same">
          <b class={{ up: tool.before.some((s) => s.remainingCooldown === 0) }}>양쪽 · {counterReadiness(tool.before, tool.kind)}</b>
          {#if tool.before.length}<small>{tool.before.map(counterSourceText).join(' · ')}</small>{/if}
        </div>
      {:else}
        {#each [tool.before, tool.after] as sources, i}
          <div>
            <small>{i === 0 ? view.before.label : view.after.label}</small>
            <b class={{ up: sources.some((s) => s.remainingCooldown === 0) }}>{counterReadiness(sources, tool.kind)}</b>
            {#if sources.length}<small>{sources.map(counterSourceText).join(' · ')}</small>{/if}
          </div>
        {/each}
      {/if}
      <small class="alternative">스킬 외: {tool.alternative}</small>
    </div>
  {:else}
    <p class="note">공개된 특수 대응 필요 없음</p>
  {/each}
  </div>
</section>

<style>
  .activation-guide { min-width: 0; font-size: 13px; display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 16px; }
  .comparison-grid { display: grid; grid-template-columns: 86px repeat(2, minmax(0, 1fr)); column-gap: 12px; }
  .coverage-column { min-width: 0; padding: 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface-inset); align-self: start; }
  .counter-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; }
  .counter-label, .counter-same { grid-column: 1 / -1; }
  @media (max-width: 780px) { .activation-guide { grid-template-columns: 1fr; } }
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
  .coverage-head { display: flex; flex-direction: column; gap: 2px; color: #e4c691; padding-bottom: 5px; border-bottom: 1px solid var(--border); }
  .coverage-head span { color: #b4bfce; font-size: 12px; }
  .counter-row { font-size: 12px; }
  .counter-row > div { border-bottom: 0; padding: 4px 0 0; }
  .alternative { grid-column: 1 / -1; padding-bottom: 5px; border-bottom: 1px solid var(--border); }
  em { font-style: normal; font-weight: 700; }
</style>
