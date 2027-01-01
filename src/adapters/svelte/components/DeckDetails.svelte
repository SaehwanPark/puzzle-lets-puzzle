<script lang="ts">
  import type { DeckComparison } from '../deck-comparison';
  import { ATTR_LABEL } from '../formatters';

  let { view }: { view: DeckComparison } = $props();

  function strikes(side: DeckComparison['before'], slot: number) {
    const packets = side.plan.packets.filter((p) => p.slotIndex === slot);
    return packets.map((p) => {
      const outcome = p.outcome === 'voided' ? '무효' : p.outcome === 'absorbed' ? '흡수' : '';
      const relation = p.attrRelation === 'advantage' ? '↑' : p.attrRelation === 'disadvantage' ? '↓' : '';
      const target = view.enemies.length > 1 ? ' → ' + view.enemies.find((e) => e.id === p.targetId)?.name : '';
      return `${p.isSub ? '부' : '주'} ${ATTR_LABEL[p.attr]}${relation} ${outcome} ${p.finalDamage.toLocaleString()}${target}`;
    }).join(' · ') || '공격 없음';
  }

  function tools(sources: DeckComparison['counters'][number]['before']) {
    if (!sources.length) return '없음';
    return sources.map((s) => s.unit.name + (s.remainingCooldown ? `(${s.remainingCooldown}턴 뒤)` : '')).join('·');
  }
</script>

<section aria-label="계산 상세" data-role="deck-details">
  <div class="sides">
    {#each [view.before, view.after] as side}
      {const ev = $derived(side.plan.leaderEval)}
      <div>
        <strong>{side.label} · 순피해 {side.plan.totalNetDamage.toLocaleString()}</strong>
        <p>리더 {side.leader?.name ?? '없음'} ×{ev.atkMultiplier} · 주속성 일치 +{Math.round(ev.matchingAttrBonusRate * 100)}%<br />
          조작 +{side.moveBonusMs / 1000}초 · 회전 대기 {side.rotateMs / 1000}초</p>
        {#each side.slots as s}
          <div class="slot">
            <b>{s.unit.skill.keyLabel} {s.unit.name}</b>
            {s.rested ? '휴식 완충' : s.remainingCooldown ? `${s.remainingCooldown}턴 대기` : '준비'}
            {#if s.afterLeader !== s.remainingCooldown}
              → 리더 충전 후 {s.afterLeader}턴
            {/if}
            · 기본 {s.unit.skill.cooldownTurns}턴
            <div>{strikes(side, s.slotIndex)}</div>
          </div>
        {/each}
        {#if view.kind !== 'leader'}
          <p>{side.focus.benched ? '보관함 · 미출전 · ' : ''}{side.focus.unit.name} · {side.focus.unit.skill.description}</p>
        {/if}
      </div>
    {/each}
  </div>
  <p>주·부속성별 타격은 적 HP 상한 적용 전입니다. ↑ 유리 · ↓ 불리 · 흡수는 적이 회복하려는 양입니다.
    순피해는 모든 타격 후 실제로 줄어든 적 HP입니다.</p>
  {#if view.before.leader?.leaderSkill?.tiers.some((t) => t.chargeBrushSubs) || view.after.leader?.leaderSkill?.tiers.some((t) => t.chargeBrushSubs)}
    <p>너울·거센너울은 가로줄·3×3으로 피해를 줄 때 대기 3턴 이상인 붓질 서브를 1턴 충전합니다. 일반 턴 경과 전 기준입니다.</p>
  {/if}
  {#each view.counters as tool}
    <div class="tool">
      <b>{tool.label} {tool.status}</b>
      {view.before.label} {tools(tool.before)} / {view.after.label} {tools(tool.after)} · {tool.alternative}
    </div>
  {/each}
</section>

<style>
  section { font-size: 12px; }
  .sides { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  strong { font-size: 15px; color: #9ad5e5; }
  b { margin-right: 6px; color: var(--text); }
  p { margin: 5px 0; color: #b4bfce; }
  .slot, .tool { padding: 4px 0; border-top: 1px solid var(--border); color: #bec9d7; }
  .slot div { color: var(--text); }
  .tool b { color: #f0c486; }
</style>
