<script lang="ts">
  import { onMount } from 'svelte';
  import type { EvolutionBranchId } from '../../../domain/run/run-evolution';
  import { ATTRIBUTES, type Attribute } from '../../../domain/types';
  import type { DeckChoice } from '../deck-choices';
  import type { CompareDeck } from '../deck-comparison';
  import { DECK_EXAMPLES, type DeckExample } from '../deck-examples';
  import { warningText } from '../formation-info';
  import { ATTR_LABEL, formatEnemyDisplayName, formatEnemyGimmickChip } from '../formatters';
  import DeckDetails from './DeckDetails.svelte';
  import DeckSummary from './DeckSummary.svelte';
  import LeaderComparisonSummary from './LeaderComparisonSummary.svelte';
  import OrbSilhouette from './OrbSilhouette.svelte';

  type Props = { compareDeck: CompareDeck; onCancel: () => void } & (
    | { mode: 'evolution'; unitId: string; onEvolve: (branch: EvolutionBranchId) => void }
    | ({ initialSlot: number; onConfirm: (slot: number) => void } & (
        | { mode: 'leader' }
        | { mode: 'draft' | 'swap'; unitId: string }
      ))
  );
  let props: Props = $props();
  let dialog: HTMLDialogElement;
  let selected = $state<number>();
  let color = $state<Attribute>();
  const examples = Object.keys(DECK_EXAMPLES).filter((key): key is DeckExample => key in DECK_EXAMPLES);
  let example = $state<DeckExample>('three');
  let details = $state(false);
  const choice = $derived.by((): DeckChoice => {
    if (props.mode === 'evolution') {
      const { unitId } = props;
      return selected === undefined
        ? { kind: 'evolution', unitId }
        : { kind: 'evolution', unitId, trialSlot: selected };
    }
    const slot = selected ?? props.initialSlot;
    return props.mode === 'leader'
      ? { kind: 'leader', slot }
      : { kind: 'roster', unitId: props.unitId, slot };
  });
  const view = $derived(props.compareDeck(choice, example, color));
  const titles = {
    draft: '영입 전 덱 비교',
    swap: '출전 교체 미리보기',
    leader: '리더 변경 미리보기',
    evolution: 'A/B 진화 비교',
  };

  function confirm() {
    if (props.mode !== 'evolution' && choice.kind !== 'evolution') props.onConfirm(choice.slot);
  }

  function evolve(branch: EvolutionBranchId) {
    if (props.mode === 'evolution') props.onEvolve(branch);
  }

  onMount(() => {
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  });
</script>

<dialog bind:this={dialog} oncancel={props.onCancel} aria-labelledby="deck-compare-title" data-role="deck-comparison">
  {#if view}
    {const { before, after, enemy } = $derived(view)}
    {const moving = $derived(choice.kind === 'leader')}
    {const evolving = $derived(choice.kind === 'evolution')}
    {const fromBench = $derived(evolving && !view.party.some((u) => u.id === view.original?.id))}
    {const slot = $derived(choice.kind === 'evolution' ? choice.trialSlot : choice.slot)}
    <header>
      <div>
        <h2 id="deck-compare-title">{view.original ? view.original.name + ' · ' : ''}{titles[props.mode]}</h2>
        <div class="enemy">
          {#if view.enemies.length > 1}
            <strong>{view.floorNumber}F</strong>
            <div class="threats">
              {#each view.enemies as e (e.id)}
                <div>
                  <strong>{e.name}</strong> ({ATTR_LABEL[e.attr]}) HP {e.hp.toLocaleString()} · 방어 {e.defense}
                  {#if e.id === enemy.id}<span class="warning"> · 첫 표적</span>{/if}
                  {#if e.allyGuard}
                    <span class="warning"> · {view.enemies.find((ally) => ally.id === e.allyGuard?.targetId)?.name} 방어 +{e.allyGuard.defenseBonus} ({e.allyGuard.remainingTurns}턴)</span>
                  {/if}
                  {#each e.gimmicks as g}
                    <span title={formatEnemyGimmickChip(g).tip}> · {formatEnemyGimmickChip(g).label}</span>
                  {/each}
                  {#each view.telegraphs.filter((t) => t.ownerId === e.id) as tg (tg.id)}
                    <span class="warning"> · {warningText(tg)}</span>
                  {/each}
                </div>
              {/each}
            </div>
          {:else}
          <strong>{view.floorNumber}F · {formatEnemyDisplayName(enemy.name)} ({ATTR_LABEL[enemy.attr]})</strong>
          HP {enemy.maxHp.toLocaleString()} · 방어 {enemy.defense}
          {#each enemy.gimmicks as gimmick}
            <span>{formatEnemyGimmickChip(gimmick).label}</span>
          {/each}
          {/if}
        </div>
      </div>
      <span class="hp">
        {#if view.attackBonus}런 공격 +{Math.round(view.attackBonus * 100)}% · {/if}
        내 HP <strong>{view.hp} / {view.maxHp}</strong>
      </span>
    </header>

    <div class="slots">
      {#if evolving && !fromBench}
        <strong>{before.focus.unit.skill.keyLabel} · {before.leader?.id === before.focus.unit.id ? '출전 리더' : '출전 서브'}</strong>
        <span>두 분기 모두 현재 슬롯과 이월 대기를 유지합니다.</span>
      {:else}
        <span>{moving ? '새 리더' : fromBench ? '출전 가정' : '교체 가정'}</span>
        {#if fromBench}
          <button type="button" class="ctrl-btn" aria-pressed={slot === undefined}
            data-action="compare-bench" onclick={() => (selected = undefined)}>보관함 유지</button>
        {/if}
        {#each view.party as unit}
          {const isLeader = $derived(before.leader?.slotIndex === unit.slotIndex)}
          <button type="button" class="ctrl-btn" aria-pressed={slot === unit.slotIndex}
            disabled={moving && isLeader}
            data-action="compare-slot" data-slot={unit.slotIndex} onclick={() => (selected = unit.slotIndex)}>
            {unit.skill.keyLabel} · {unit.name}{isLeader ? ' (리더)' : ''}
          </button>
        {/each}
        {#if !moving && !evolving}<strong>→ {after.focus.unit.name}</strong>{/if}
      {/if}
      <button class="ctrl-btn toggle" type="button" aria-expanded={details}
        data-action="comparison-details" onclick={() => (details = !details)}>
        {details ? '리더 발동 요약' : '동일 판 계산 상세'}
      </button>
    </div>

    {#if details}
      <div class="content">
      <aside>
        <div class={['samples', view.enemies.length > 1 && 'formation']} role="group" aria-label="예시 매치">
          {#each examples.filter((id) => view.enemies.length > 1 || (id !== 'four' && id !== 'line5')) as id}
            <button type="button" aria-pressed={example === id} data-example={id}
              title={DECK_EXAMPLES[id]} onclick={() => (example = id)}>
              {id === 'double' ? '두 묶음' : id === 'four' ? '4직선' : id === 'line5' ? '5직선' : DECK_EXAMPLES[id]}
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
        <p>예시 판 · 낙차·스킬·시간 보너스 제외<br />{view.inReward ? '층간 회복 후 HP · 초기 기믹 기준' : '진입 시 적과 내 HP 기준'}</p>
      </aside>

        <div class="board-comparison">
          <DeckSummary {view} />
          <DeckDetails {view} />
        </div>
      </div>
    {:else}
      <div class="activation-content"><LeaderComparisonSummary {view} /></div>
    {/if}

    <footer>
      <span>
        {#if props.mode === 'draft'}
          영입하면 보관함에 들어갑니다. 출전 덱은 정찰에서 바꿀 수 있어요.
        {:else if moving}
          왕관만 이동합니다. 네 유닛의 위치와 스킬 대기는 그대로입니다.
        {:else if fromBench}
          {slot === undefined ? '출전 덱은 그대로입니다. 슬롯을 골라 비교하세요.' : '출전은 가정입니다. 진화 후에도 보관함에 남습니다.'}
        {:else if evolving}
          한 분기를 확정하면 {view.floorNumber}층 정찰로 이동합니다.
        {:else}
          보관함 이동 · {before.focus.unit.name}{view.benchRest ? ' · 한 층 쉬면 스킬이 완충됩니다.' : ''}
        {/if}
      </span>
      <button type="button" class="ctrl-btn" data-action="cancel-comparison" onclick={props.onCancel}>취소</button>
      {#if evolving}
        <button type="button" class="ctrl-btn primary" data-action="pick-evolution" data-branch="A"
          data-unit-id={view.original?.id} onclick={() => evolve('A')}>A · {before.focus.unit.name} 진화 확정</button>
        <button type="button" class="ctrl-btn primary" data-action="pick-evolution" data-branch="B"
          data-unit-id={view.original?.id} onclick={() => evolve('B')}>B · {after.focus.unit.name} 진화 확정</button>
      {:else}
        <button type="button" class="ctrl-btn primary"
          data-action={moving ? 'confirm-leader' : props.mode === 'draft' ? 'confirm-draft' : 'confirm-swap'}
          onclick={confirm}>
          {#if moving}{after.focus.unit.name} 리더 확정
          {:else if props.mode === 'draft'}{after.focus.unit.name} 보관함 영입
          {:else}{after.focus.unit.skill.keyLabel} · {after.focus.unit.name} 교체 확정{/if}
        </button>
      {/if}
    </footer>
  {:else}
    <h2 id="deck-compare-title">비교할 수 없는 편성입니다</h2>
    <button type="button" class="ctrl-btn" onclick={props.onCancel}>닫기</button>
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
  dialog:has(.threats) :is(header, footer, .slots) { padding-block: 8px; }
  dialog:has(.threats) .content { padding-block: 11px; }
  header, .colors { justify-content: space-between; }
  h2 { margin: 0 0 6px; font-size: 20px; }
  .hp, .enemy, .slots, p, footer span { color: #b4bfce; }
  .hp { white-space: nowrap; }
  .hp strong, .enemy strong { color: var(--text); }
  .enemy { flex-wrap: wrap; }
  .threats { font-size: 12px; }
  .enemy span.warning { color: #9ad5e5; }
  .enemy span { color: #f0c486; font-style: normal; font-size: 12px; }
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
  .activation-content { padding: 10px 20px; }
  .board-comparison { min-width: 0; }
  .samples { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .samples.formation { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .samples.formation button { font-size: 11px; letter-spacing: -0.5px; }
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
  footer { position: sticky; bottom: 0; border-top: 1px solid var(--border); }
</style>
