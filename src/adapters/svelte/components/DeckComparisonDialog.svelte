<script lang="ts">
  import { onMount } from 'svelte';
  import { ATTRIBUTES, type Attribute, type ResolutionPlan } from '../../../domain/types';
  import type { CompareDeck, DeckComparison } from '../deck-comparison';
  import { DECK_EXAMPLES, type DeckExample } from '../deck-examples';
  import { ATTR_LABEL, formatAttrPair, formatEnemyDisplayName, formatEnemyGimmickChip } from '../formatters';
  import DeckDetails from './DeckDetails.svelte';
  import OrbSilhouette from './OrbSilhouette.svelte';

  interface Props {
    compareDeck: CompareDeck;
    mode: 'draft' | 'swap';
    unitId: string;
    initialSlot: number;
    onCancel: () => void;
    onConfirm: (slot: number) => void;
  }
  let { compareDeck, mode, unitId, initialSlot, onCancel, onConfirm }: Props = $props();
  let dialog: HTMLDialogElement;
  let selected = $state<number>();
  let color = $state<Attribute>();
  const examples = Object.keys(DECK_EXAMPLES).filter((key): key is DeckExample => key in DECK_EXAMPLES);
  let example = $state<DeckExample>('three');
  let details = $state(false);
  const slot = $derived(selected ?? initialSlot);
  const view = $derived(compareDeck(unitId, slot, example, color));
  const draft = $derived(mode === 'draft');

  onMount(() => {
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  });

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

  function readiness(s: DeckComparison['outgoing']) {
    return s.rested ? '휴식 완충' : s.remainingCooldown ? `${s.remainingCooldown}턴 뒤` : '첫 턴 준비';
  }
  const relation = { advantage: '유리', neutral: '보통', disadvantage: '불리' };
</script>

<dialog bind:this={dialog} oncancel={onCancel} aria-labelledby="deck-compare-title" data-role="deck-comparison">
  {#if view}
    {const { before, after, outgoing, incoming, enemy } = $derived(view)}
    {const delta = $derived(after.plan.totalNetDamage - before.plan.totalNetDamage)}
    {const sides = $derived([before, after])}
    <header>
      <div>
        <h2 id="deck-compare-title">{draft ? '영입 전 덱 비교' : '출전 교체 미리보기'}</h2>
        <div class="enemy">
          <strong>{view.floorNumber}F · {formatEnemyDisplayName(enemy.name)} ({ATTR_LABEL[enemy.attr]})</strong>
          HP {enemy.maxHp.toLocaleString()} · 방어 {enemy.defense}
          {#each enemy.gimmicks as gimmick}
            <span>{formatEnemyGimmickChip(gimmick).label}</span>
          {/each}
        </div>
      </div>
      <span class="hp">내 HP <strong>{view.hp} / {view.maxHp}</strong></span>
    </header>

    <div class="slots">
      <span>교체 가정</span>
      {#each before.slots as s}
        <button type="button" class="ctrl-btn" aria-pressed={slot === s.slotIndex}
          data-action="compare-slot" data-slot={s.slotIndex} onclick={() => (selected = s.slotIndex)}>
          {s.unit.skill.keyLabel} · {s.unit.name}{before.leader?.id === s.unit.id ? ' (리더)' : ''}
        </button>
      {/each}
      <strong>→ {incoming.unit.name}</strong>
      <button class="ctrl-btn toggle" type="button" aria-expanded={details}
        data-action="comparison-details" onclick={() => (details = !details)}>
        {details ? '요약 보기' : '계산 상세'}
      </button>
    </div>

    <div class="content">
      <aside>
        <div class="samples" role="group" aria-label="예시 매치">
          {#each examples as id}
            <button type="button" aria-pressed={example === id} data-example={id}
              title={DECK_EXAMPLES[id]} onclick={() => (example = id)}>
              {id === 'double' ? '두 묶음' : DECK_EXAMPLES[id]}
            </button>
          {/each}
        </div>
        <div class="colors">
          {#each ATTRIBUTES as attr}
            <button type="button" aria-pressed={view.attr === attr}
              aria-label={`${ATTR_LABEL[attr]} 공격 예시`} data-attr={attr} onclick={() => (color = attr)}>
              <OrbSilhouette color={attr} size={20} />
              {ATTR_LABEL[attr]}
            </button>
          {/each}
        </div>
        <div class="board" aria-hidden="true" style:grid-template-columns={`repeat(${view.board.dims.cols}, 1fr)`}>
          {#each view.board.cells as cells, r}
            {#each cells as orb, c}
              {const matched = $derived(before.plan.clusters.some((m) => m.cells.some((p) => p.row === r && p.col === c)))}
              <div class={{ matched }} data-attr={orb.color}>
                <OrbSilhouette color={orb.color} size={24} />
              </div>
            {/each}
          {/each}
        </div>
        <strong class="matches" data-role="example-matches">
          {before.plan.clusters.map((m) => (m.color === 'heal' ? '회복' : ATTR_LABEL[m.color]) + m.cells.length).join(' + ')}
        </strong>
        <p>예시 판 · 낙차·스킬·시간 보너스 제외<br />진입 시 적과 내 HP 기준</p>
      </aside>

      {#if details}
        <DeckDetails {view} />
      {:else}
        <section aria-label="덱 교체 전후 요약" aria-live="polite">
          <div class="line columns">
            <span>출전</span>
            {#each [outgoing, incoming] as s, i}
              <div>
                <small>{i ? '교체 가정' : '현재'}</small>
                <b>{s.unit.name}</b>
                {formatAttrPair(s.unit.mainAttr, s.unit.subAttr)} · 주속성 {relation[s.relation]}
              </div>
            {/each}
          </div>
          <div class="line damage">
            <span>예상 피해</span>
            {#each sides as side, i}
              <div>
                <strong data-role={i ? 'after-damage' : 'before-damage'}>{side.plan.totalNetDamage.toLocaleString()}</strong>
                {#if i}
                  <b class={{ up: delta > 0, down: delta < 0 }}>
                    {delta ? (delta > 0 ? '▲ +' : '▼ −') + Math.abs(delta).toLocaleString() : '동일'}
                  </b>
                {/if}
                {#if outcome(side.plan)}<em>{outcome(side.plan)}</em>{/if}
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
            <span>스킬</span>
            {#each [outgoing, incoming] as s}
              <div>
                <b>{s.unit.skill.shortLabel}</b>
                <p>{readiness(s)} · 기본 {s.unit.skill.cooldownTurns}턴</p>
              </div>
            {/each}
          </div>
          <div class="line tools">
            <span>첫 턴 대응</span>
            <div>
              {#each view.counters as tool}
                <span class={{ up: tool.status === '확보', down: tool.status === '상실' }}>
                  {tool.label} {tool.status}
                </span>
              {:else}
                특수 기믹·예고 없음
              {/each}
            </div>
          </div>
        </section>
      {/if}
    </div>

    <footer>
      <span>
        {draft
          ? '영입하면 보관함에 들어갑니다. 출전 덱은 정찰에서 바꿀 수 있어요.'
          : `보관함 이동 · ${outgoing.unit.name}${view.benchRest ? ' · 한 층 쉬면 스킬이 완충됩니다.' : ''}`}
      </span>
      <button type="button" class="ctrl-btn" data-action="cancel-comparison" onclick={onCancel}>취소</button>
      <button type="button" class="ctrl-btn primary" data-action={draft ? 'confirm-draft' : 'confirm-swap'}
        onclick={() => onConfirm(slot)}>
        {draft ? `${incoming.unit.name} 보관함 영입` : `${incoming.unit.skill.keyLabel} · ${incoming.unit.name} 교체 확정`}
      </button>
    </footer>
  {:else}
    <h2 id="deck-compare-title">비교할 수 없는 편성입니다</h2>
    <button type="button" class="ctrl-btn" onclick={onCancel}>닫기</button>
  {/if}
</dialog>

<style>
  dialog {
    width: min(988px, 95vw);
    max-height: 94vh;
    padding: 0;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-modal);
    box-shadow: 0 24px 72px #0009;
    font-size: 13px;
    line-height: 1.45;
    font-variant-numeric: tabular-nums;
    word-break: keep-all;
  }
  dialog::backdrop { background: #060911c7; }
  header, footer, .slots, .colors, .enemy {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  header, footer, .slots { padding: 12px 20px; }
  header, .colors { justify-content: space-between; }
  h2 { margin: 0 0 6px; font-size: 20px; }
  .hp, .enemy, .slots, .line > span, p, footer span { color: #b4bfce; }
  .hp { white-space: nowrap; }
  .hp strong, .enemy strong { color: var(--text); }
  .enemy { flex-wrap: wrap; }
  .enemy span, .damage em { color: #f0c486; font-style: normal; font-size: 12px; }
  .slots, footer { background: var(--surface-inset); }
  .slots strong { color: #e5c387; }
  .toggle, footer span + button { margin-left: auto; }
  [aria-pressed="true"], .ctrl-btn.primary {
    color: #d1f7ff;
    border-color: #6bb8c9;
    background: #1e323d;
  }
  button:focus-visible { outline: 2px solid white; outline-offset: 2px; }
  .content {
    display: grid;
    grid-template-columns: 216px 1fr;
    gap: 24px;
    padding: 16px 20px;
  }
  .samples { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .samples button {
    color: #c4cedd;
    cursor: pointer;
    font: inherit;
    font-size: 12px;
    background: var(--surface-inset);
    border-radius: 4px;
    border: 1px solid var(--border);
    padding: 5px 1px;
  }
  .samples button:hover, .samples button[aria-pressed="true"] {
    background: #1e323d;
    border-color: var(--accent-cyan);
    color: #d1f7ff;
  }
  .colors { margin: 10px 0; gap: 4px; }
  .colors button {
    display: grid;
    place-items: center;
    flex: 1;
    padding: 3px;
    cursor: pointer;
    border: 1px solid var(--border);
    background: var(--surface-inset);
    border-radius: 4px;
  }
  .colors button[aria-pressed="true"], .colors button:hover { border-color: currentColor; background: #202b3a; }
  [data-attr="fire"] { color: #f58e75; }
  [data-attr="water"] { color: #80c5ff; }
  [data-attr="wood"] { color: #76d79d; }
  [data-attr="light"] { color: #efd886; }
  [data-attr="dark"] { color: #c09aef; }
  [data-attr="heal"] { color: #f2a2c8; }
  .board { display: grid; gap: 2px; background: #080b11; padding: 3px; border-radius: 5px; }
  .board div { display: grid; place-items: center; aspect-ratio: 1; opacity: 0.32; }
  .board .matched { opacity: 1; background: #212c3b; border-radius: 2px; }
  .matches { display: block; text-align: center; margin: 8px 0; }
  p { margin: 3px 0 0; font-size: 12px; }
  aside p { text-align: center; }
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
  footer { position: sticky; bottom: 0; border-top: 1px solid var(--border); }
</style>
