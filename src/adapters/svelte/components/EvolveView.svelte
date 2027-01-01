<script lang="ts">
  import {
    getUnitEvolutionDef,
    resolveEvolvedUnit,
    type EvolutionBranchId,
    type UnitEvolutionBranchDef,
    type UnitEvolutionCatalog,
  } from '../../../domain/run/run-evolution';
  import type { FloorDef, FloorScoutPreview, RunState } from '../../../domain/run/run-types';
  import type { PartyUnit } from '../../../domain/types';
  import type { CompareDeck } from '../deck-comparison';
  import DeckComparisonDialog from './DeckComparisonDialog.svelte';
  import { formatAttrPair, ROLE_TAG_META } from '../formatters';
  import NextFloorPreviewBar from './NextFloorPreviewBar.svelte';
  import UnitCard from './UnitCard.svelte';

  interface Props {
    compareDeck: CompareDeck;
    runState: RunState;
    floors: readonly FloorDef[];
    eligibleUnits: readonly PartyUnit[];
    evolutionCatalog: UnitEvolutionCatalog;
    nextFloorPreview: FloorScoutPreview | null;
    benchRestPrecharge: boolean;
    onPickEvolution: (unitId: string, branch: EvolutionBranchId) => void;
  }

  let {
    compareDeck,
    runState,
    floors,
    eligibleUnits,
    evolutionCatalog,
    nextFloorPreview,
    benchRestPrecharge,
    onPickEvolution,
  }: Props = $props();

  let comparing = $state(false);
  let selectedUnitId = $state<string | null>(null);

  const floor = $derived(floors[runState.floorIndex]);
  const isFinalFloor = $derived(runState.floorIndex >= floors.length - 1);
  const nextFloor = $derived(floors[runState.floorIndex + 1]);
  const activeSet = $derived(new Set(runState.activeUnitIds));
  const selectedUnit = $derived(
    eligibleUnits.find((unit) => unit.id === selectedUnitId) ?? eligibleUnits[0] ?? null,
  );
  const evoDef = $derived(
    selectedUnit ? getUnitEvolutionDef(selectedUnit.id, evolutionCatalog) : null,
  );

  const healLine = $derived(
    runState.lastFloorHealAmount > 0
      ? `자동 회복 +${runState.lastFloorHealAmount} HP → ${runState.playerHp} / ${runState.maxPlayerHp}`
      : runState.playerHp < runState.maxPlayerHp
        ? `현재 HP ${runState.playerHp} / ${runState.maxPlayerHp}`
        : `최대 HP 유지 (${runState.playerHp} / ${runState.maxPlayerHp})`,
  );
  const restLine = $derived(
    benchRestPrecharge && runState.restedUnitIds.length > 0
      ? ` · 대기 ${runState.restedUnitIds.length}기 완충`
      : '',
  );

  const unitChipEntries = $derived(
    eligibleUnits.map((unit) => ({
      unit,
      isSelected: selectedUnit?.id === unit.id,
      where: activeSet.has(unit.id) ? '출전' : '보관함',
      attrText: formatAttrPair(unit.mainAttr, unit.subAttr),
    })),
  );

  function buildBranchCardProps(baseUnit: PartyUnit, branchDef: UnitEvolutionBranchDef) {
    const evolved = resolveEvolvedUnit(baseUnit, branchDef.branch, evolutionCatalog);
    const baseRole = baseUnit.roleTag ? ROLE_TAG_META[baseUnit.roleTag].label : '기본';
    const nextRole = evolved.roleTag ? ROLE_TAG_META[evolved.roleTag].label : '기본';
    return {
      unit: evolved,
      branch: branchDef.branch,
      title: branchDef.title,
      tagline: branchDef.tagline,
      addedRoleTags: branchDef.addedRoleTags ?? [],
      baseLeaderName: baseUnit.leaderSkill?.name ?? '없음',
      leaderChanged:
        baseUnit.leaderSkill?.name !== evolved.leaderSkill?.name ||
        baseUnit.leaderSkill?.summary !== evolved.leaderSkill?.summary,
      baseSkillCd: baseUnit.skill.cooldownTurns,
      skillChanged:
        baseUnit.skill.cooldownTurns !== evolved.skill.cooldownTurns ||
        baseUnit.skill.description !== evolved.skill.description,
      diffStats: [
        {
          label: '속성',
          before: formatAttrPair(baseUnit.mainAttr, baseUnit.subAttr),
          after: formatAttrPair(evolved.mainAttr, evolved.subAttr),
        },
        { label: 'ATK', before: String(baseUnit.baseAtk), after: String(evolved.baseAtk) },
        { label: 'RCV', before: String(baseUnit.baseRcv), after: String(evolved.baseRcv) },
        { label: '역할', before: baseRole, after: nextRole },
      ],
    };
  }

  function chooseBranch(unitId: string, branch: EvolutionBranchId) {
    // A terminal reward has no next enemy or scout to compare.
    if (isFinalFloor || !nextFloorPreview) onPickEvolution(unitId, branch);
    else comparing = true;
  }

  const branchCards = $derived(
    selectedUnit && evoDef
      ? {
          unitId: selectedUnit.id,
          propsA: buildBranchCardProps(selectedUnit, evoDef.A),
          propsB: buildBranchCardProps(selectedUnit, evoDef.B),
        }
      : null,
  );
</script>

<div class="reward-shell is-evolve">
  <header class="reward-header">
    <div class="reward-badges">
      <span class="scout-floor-pill">{floor?.floorNumber ?? runState.floorIndex + 1}F CLEAR</span>
      <span class="reward-summary-chip">{`${runState.lastBattleTurns}턴 · ${healLine}${restLine}`}</span>
    </div>
    <h2 class="reward-title">
      {isFinalFloor ? '최종 진화 분기 선택 (A / B)'
        : nextFloor?.zone && nextFloor.zone.index !== floor?.zone?.index
          ? `진화 후 ${nextFloor.zone.name} 진입 (A / B)`
          : '유닛 진화 분기 선택 (A / B)'}
    </h2>
    {#if isFinalFloor}
      <div class="next-floor-preview-bar" data-role="next-floor-preview">
        {floor?.exit === 'checkpoint'
          ? `${floor.zone?.name} ${floor.floorNumber}층 · 마지막 진화 후 캠페인이 종료됩니다. 진행은 저장되지 않습니다.`
          : `${floor?.floorNumber ?? floors.length}F 보스 격파 · 진화 선택 후 런 완료`}
      </div>
    {:else}
      <NextFloorPreviewBar {nextFloorPreview} fallbackFloor={nextFloor} />
    {/if}
  </header>

  <div class="evolve-unit-strip" role="group" aria-label="진화 대상 유닛 선택">
    {#each unitChipEntries as entry (entry.unit.id)}
      <button
        type="button"
        class={[
          'evolve-unit-chip',
          `attr-${entry.unit.mainAttr}`,
          entry.isSelected && 'is-selected',
        ]}
        data-action="select-evolve-unit"
        aria-pressed={entry.isSelected}
        data-unit-id={entry.unit.id}
        onclick={() => (selectedUnitId = entry.unit.id)}
      >
        <span class={`evolve-unit-dot bg-${entry.unit.mainAttr}`}></span>
        <span class="evolve-unit-name">{entry.unit.name}</span>
        <span class="evolve-unit-meta">{`${entry.where} · ${entry.attrText}`}</span>
      </button>
    {/each}
  </div>

  <div class="evolve-grid">
    {#if branchCards}
      {#each [branchCards.propsA, branchCards.propsB] as card}
        <UnitCard
          variant="evolve"
          {...card}
          actionLabel={nextFloorPreview ? 'A/B 덱 비교 후 선택' : `${card.branch}분기 진화 확정 →`}
          actionName={nextFloorPreview ? 'compare-evolution' : 'pick-evolution'}
          onAction={() => chooseBranch(branchCards.unitId, card.branch)}
        />
      {/each}
    {:else}
      <div class="bench-empty">진화 가능한 미진화 유닛이 없습니다</div>
    {/if}
  </div>

  <footer class="reward-footer">
    <span class="reward-foot-note">
      {isFinalFloor
        ? '보유 미진화 유닛 1기를 선택해 진화하면 런 승리로 마무리됩니다'
        : '보유 미진화 유닛 1기를 선택해 진화하면 다음 층 정찰로 이동합니다 (중복 진화 불가)'}
    </span>
  </footer>
</div>

{#if comparing && selectedUnit}
  <DeckComparisonDialog
    {compareDeck}
    mode="evolution"
    unitId={selectedUnit.id}
    onCancel={() => (comparing = false)}
    onEvolve={(branch) => onPickEvolution(selectedUnit.id, branch)}
  />
{/if}
