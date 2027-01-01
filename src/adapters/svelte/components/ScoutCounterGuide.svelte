<script lang="ts">
  import { runSkillStatus } from '../../../domain/run/run-battle-bridge';
  import type { FloorScoutPreview, RunState } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import { compareCounters, counterReadiness, counterSourceText, poolCounterTools } from '../deck-counters';

  let { preview, runState, activeUnits, benchUnits, benchRestPrecharge, brushCleanses }: {
    preview: FloorScoutPreview;
    runState: RunState;
    activeUnits: readonly PartyUnit[];
    benchUnits: readonly PartyUnit[];
    benchRestPrecharge: boolean;
    brushCleanses: boolean;
  } = $props();

  const sources = (units: readonly PartyUnit[]) =>
    units.map((unit) => ({ unit, ...runSkillStatus(runState, benchRestPrecharge, unit.id) }));
  const active = $derived(sources(activeUnits));
  const bench = $derived(sources(benchUnits));
  const guides = $derived(compareCounters(preview, active, bench, brushCleanses));
  const pool = $derived(poolCounterTools([...active, ...bench], brushCleanses));
  const activeIds = $derived(new Set(activeUnits.map((u) => u.id)));
</script>

<section class="counter-guide" aria-label="이번 층 기믹 대응 현황" data-role="scout-counter-guide">
  <div class="guide-head">
    <strong>{preview.floor.floorNumber}층 기믹 대응</strong>
    <span>편성 자유 · 퍼즐 공략도 가능</span>
  </div>
  {#if guides.length}
    <div class="guide-grid">
      {#each guides as guide (guide.label)}
        <div class="guide-row" title={guide.label}>
          <b>{guide.threat ?? guide.label}</b>
          <span class={{ ready: guide.before.some((s) => s.remainingCooldown === 0), waiting: guide.before.length > 0 && guide.before.every((s) => s.remainingCooldown > 0) }}>
            {counterReadiness(guide.before, guide.kind)}
          </span>
          {#if guide.before.length}<small>{guide.before.map(counterSourceText).join(' · ')}</small>{/if}
          {#if guide.after.length}<small class="bench">보관함: {guide.after.map(counterSourceText).join(' · ')}</small>{/if}
        </div>
      {/each}
    </div>
    <details>
      <summary>기믹별 퍼즐·전략 대안</summary>
      {#each guides as guide (guide.label)}
        <div class="pool-row">
          <b>{guide.label}</b><span>{guide.alternative}</span>
        </div>
      {/each}
    </details>
  {:else}
    <p>공개된 특수 대응 필요 없음 · 공격 시너지 중심으로 골라도 좋아요.</p>
  {/if}
  <details>
    <summary>보유 덱 전체 기믹 대응 스킬 ({pool.length}종)</summary>
    {#each pool as tool (tool.label)}
      <div class="pool-row">
        <b>{tool.label}{tool.kind === 'support' ? ' 보조' : ''}</b>
        <span>{tool.sources.map((s) => counterSourceText(s) + (activeIds.has(s.unit.id) ? ' (출전)' : ' (보관함)')).join(' · ')}</span>
      </div>
    {:else}
      <p>보유 대응 스킬 없음</p>
    {/each}
  </details>
</section>

<style>
  .counter-guide {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--surface-inset);
    padding: 8px 10px;
    font-size: 12px;
    line-height: 1.45;
  }
  .guide-head { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; align-items: baseline; }
  .guide-head strong { color: #e4c691; font-size: 13px; }
  .guide-head span, small, p { color: #b4bfce; }
  .guide-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px 8px; margin-top: 5px; }
  .guide-row { min-width: 0; border: 1px solid var(--border); border-radius: 4px; padding: 4px 6px; display: grid; gap: 1px; }
  .guide-row b { display: block; color: #e4d5bd; }
  .guide-row small { display: block; font-size: 11px; overflow-wrap: anywhere; }
  .guide-row span { color: #d6c8ae; font-size: 11px; }
  .guide-row span.ready { color: #90d9b1; }
  .guide-row span.waiting, .bench { color: #e9be82; }
  p { margin: 4px 0; }
  details { margin-top: 5px; border-top: 1px solid var(--border); padding-top: 5px; }
  summary { cursor: pointer; color: #9ad5e5; }
  .pool-row { display: grid; grid-template-columns: 105px 1fr; gap: 8px; margin-top: 4px; }
  .pool-row span { color: #b4bfce; }
</style>
