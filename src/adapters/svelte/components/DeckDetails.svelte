<script lang="ts">
  import type { AttackPacket } from '../../../domain/types';
  import type { DeckComparison } from '../deck-comparison';
  import { strikeResult } from '../formation-info';
  import { ATTR_LABEL, STRIKE_LABEL } from '../formatters';

  let { view }: { view: DeckComparison } = $props();

  function source(p: AttackPacket) {
    const relation = p.attrRelation === 'advantage' ? '↑' : p.attrRelation === 'disadvantage' ? '↓' : '';
    return `${p.isSub ? '부' : '주'} ${ATTR_LABEL[p.attr]}${relation}`;
  }

  function soloStrike(p: AttackPacket) {
    const outcome = p.outcome === 'voided' ? '무효' : p.outcome === 'absorbed' ? '흡수' : '';
    return `${source(p)} ${outcome} ${p.finalDamage.toLocaleString()}`;
  }

  function tools(sources: DeckComparison['counters'][number]['before']) {
    if (!sources.length) return '없음';
    return sources.map((s) => s.unit.name + (s.remainingCooldown ? `(${s.remainingCooldown}턴 뒤)` : '')).join('·');
  }
</script>

<section class={{ group: view.enemies.length > 1 }} aria-label="계산 상세" data-role="deck-details">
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
            {const packets = $derived(side.plan.packets.filter((p) => p.slotIndex === s.slotIndex))}
            {#if view.enemies.length > 1}
              {#each packets as p}
                {const target = $derived(view.enemies.find((e) => e.id === p.targetId))}
                <div class="hit">
                  <span>{p.attackIndex + 1}. {source(p)} {STRIKE_LABEL[p.targetMode]}</span>
                  <span>{target?.name}</span>
                  <span class={{ blocked: p.outcome !== 'hit' }}>
                    {strikeResult(p)}
                    {#if p.outcome === 'hit' && !p.voidBroken && target?.gimmicks.some((g) => g.kind === 'DAMAGE_VOID')}
                      (분배 {p.rawDamage})
                    {/if}
                  </span>
                </div>
              {:else}
                <span> · 공격 없음</span>
              {/each}
            {:else}
              <div>{packets.map(soloStrike).join(' · ') || '공격 없음'}</div>
            {/if}
          </div>
        {/each}
        {#if view.kind !== 'leader'}
          <p>{side.focus.benched ? '보관함 · 미출전 · ' : ''}{side.focus.unit.name} · {side.focus.unit.skill.description}</p>
        {/if}
      </div>
    {/each}
  </div>
  {#if view.enemies.length > 1}
    <p>같은 번호는 동시 타격입니다. 표적 {view.focusWeight}몫, 나머지 각 1몫으로 나눠 상성(↑ 유리 · ↓ 불리)과 방어를 적용했습니다.
      무효는 분배 직후의 원피해로 판정합니다. −는 실제 HP 감소, 흡수 +는 회복입니다.
      초과분은 사라집니다. 4개 직선은 해당 색 방어 {Math.round(view.twoWayPierce * 100)}% 관통, 5개 이상은 전원 공격입니다.</p>
  {:else}
    <p>주·부속성별 타격은 적 HP 상한 적용 전입니다. ↑ 유리 · ↓ 불리 · 흡수는 적이 회복하려는 양입니다.
      순피해는 모든 타격 후 실제로 줄어든 적 HP입니다.</p>
  {/if}
  {#if view.before.leader?.leaderSkill?.tiers.some((t) => t.chargeBrushSubs) || view.after.leader?.leaderSkill?.tiers.some((t) => t.chargeBrushSubs)}
    <p>너울·거센너울은 가로줄·3×3으로 피해를 줄 때 대기 3턴 이상인 붓질 서브를 1턴 충전합니다. 일반 턴 경과 전 기준입니다.</p>
  {/if}
  {#if view.telegraphs.length && view.enemies.length > 1}
    <p>예고는 격파로 취소됩니다. 해제·정화 스킬은 방해가 생긴 뒤에 쓰세요.</p>
  {/if}
  {#each view.counters as tool}
    <div class="tool">
      <b>{tool.label} {tool.status}</b>
      {#if tool.before.length || tool.after.length}
        {view.before.label} {tools(tool.before)} / {view.after.label} {tools(tool.after)} ·
      {/if}
      {tool.alternative}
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
  .tool b, .blocked { color: #f0c486; }
  .group .tool { padding: 2px 0; }
  .hit { display: grid; grid-template-columns: 94px 82px 1fr; }
  .hit span:first-child { color: #b4bfce; }
</style>
