<script lang="ts">
  import { focusEnemy } from '../../../domain/encounter';
  import { DIFFICULTY_LABELS } from '../../../config/session-options';
  import type { ProvisionalConfig } from '../../../config/provisional';
  import type { OverlayStore } from '../bridge.svelte';
  import {
    ATTR_LABEL,
    formatEnemyDisplayName,
    formatEnemyGimmickChip,
    phaseWarning,
    TELEGRAPH_CHIP_META,
  } from '../formatters';
  import { sharedBoardStatus } from '../formation-info';
  import GimmickIcon from './GimmickIcon.svelte';
  import BossIntent from './BossIntent.svelte';
  import EncounterCards from './EncounterCards.svelte';
  import PartyDock from './PartyDock.svelte';
  import SpeechBubble from './SpeechBubble.svelte';

  interface Props {
    store: OverlayStore;
    config: ProvisionalConfig;
    visible: boolean;
    onSelectTarget: (id: string) => void;
    onSelectLeader: (slotIndex: number) => void;
    onTriggerSkill: (slotIndex: number) => void;
  }

  let { store, config, visible, onSelectLeader, onSelectTarget, onTriggerSkill }: Props = $props();

  const battle = $derived(store.battle);
  const enemy = $derived(battle ? focusEnemy(battle.state) : null);
  const inFormation = $derived((battle?.state.encounter.enemies.length ?? 0) > 1);
  const boardStatus = $derived(battle && !inFormation ? sharedBoardStatus(battle.state) : '');
  const isDelayed = $derived((enemy?.delayTurns ?? 0) > 0);
  const isUrgent = $derived(!isDelayed && enemy?.turnCounter === 1);
  const enemyPct = $derived(
    enemy ? Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100)) : 100,
  );
  const resolveGimmick = $derived(enemy?.gimmicks.find((g) => g.kind === 'RESOLVE') ?? null);
  const phaseTransition = $derived(enemy?.phaseTransition ?? null);
  const phaseTriggered = $derived(enemy?.phaseTransitionTriggered === true);
  const gimmickChips = $derived(
    enemy ? enemy.gimmicks.slice(0, 3).map((g) => formatEnemyGimmickChip(g)) : [],
  );
  const nextTelegraph = $derived(battle?.state.telegraphedHazards[0] ?? null);
  const telegraphChip = $derived.by(() => {
    if (!nextTelegraph) return null;
    const meta = TELEGRAPH_CHIP_META[nextTelegraph.hazard.kind];
    const count =
      nextTelegraph.hazard.kind === 'wire'
        ? nextTelegraph.hazard.edges.length
        : nextTelegraph.hazard.coords.length;
    const unitLabel = nextTelegraph.hazard.kind === 'wire' ? '선' : '칸';
    const isPaused = isDelayed || (battle?.hazardPauseTurns ?? 0) > 0;
    return {
      className: meta.className,
      tooltip: meta.tooltip,
      label: `${meta.label} ${count}${unitLabel}${isPaused ? ' · 정지' : ''}`,
      icon: meta.icon,
      isPaused,
    };
  });
  const rotateLabel = $derived(
    config.keyBindings.rotate === 'RightClick' ? '우클릭' : config.keyBindings.rotate,
  );
</script>

{#if visible && battle && enemy}
  {#if !inFormation && !enemy.attackCycle}<SpeechBubble speech={store.speech} anchor={store.speechAnchor} />{/if}
  {#if store.battleCleared}
    <div class="battle-clear-flash" data-role="victory-banner" role="status">
      <span class="battle-clear-stroke" aria-hidden="true"></span>
      <span class="battle-clear-label">격파</span>
      <span class="battle-clear-stroke" aria-hidden="true"></span>
    </div>
  {/if}

  <section class="left-hud" data-role="left-hud">
    {#if inFormation}
      <EncounterCards encounter={battle.state.encounter} source={battle.state} {config}
        telegraphs={battle.state.telegraphedHazards} boardStatus={sharedBoardStatus(battle.state)}
        pauseTurns={battle.hazardPauseTurns} bypass={battle.bypassAbsorb}
        recent={store.recentHits} onSelect={onSelectTarget} />
    {:else}
    <div class="enemy-header">
      <div class="enemy-meta">
        <div class="enemy-title-group">
          <span class={`attr-pill bg-${enemy.attr}`} data-role="enemy-attr">
            {ATTR_LABEL[enemy.attr]}
          </span>
          <span class="enemy-name" data-role="enemy-name">{formatEnemyDisplayName(enemy.name)}</span>
        </div>
        <div class="enemy-meta-right">
          <span class="hp-readout" data-role="enemy-hp-text">
            <strong>{enemy.hp.toLocaleString('en-US')}</strong>{` / ${enemy.maxHp.toLocaleString('en-US')}`}
          </span>
          {#if enemy.attackCycle}
            <span class="turn-badge" data-role="enemy-turn">
              {DIFFICULTY_LABELS[store.settings.difficulty]} · {battle.state.turnNumber}턴째
            </span>
          {:else}
            <span
              class={['turn-badge', isDelayed && 'delayed', isUrgent && 'urgent']}
              data-role="enemy-turn"
            >
              {isDelayed ? `턴 ${enemy.turnCounter} (지연)` : `턴 ${enemy.turnCounter}`}
            </span>
          {/if}
        </div>
      </div>
      <div class="hp-bar-wrap">
        <div class="hp-bar enemy-hp">
          <div class="hp-fill" data-role="enemy-hp-fill" style={`width:${enemyPct}%`}></div>
          {#if resolveGimmick}
            <div
              class="resolve-pin"
              data-role="resolve-pin"
              title="근성 발동 임계선"
              style={`left:${resolveGimmick.minHpRatio * 100}%`}
            ></div>
          {:else}
            <div class="resolve-pin hidden" data-role="resolve-pin" title="근성 발동 임계선"></div>
          {/if}
          {#if phaseTransition}
            <div
              class={['phase-pin-line', phaseTriggered && 'is-triggered']}
              style={`left:${phaseTransition.hpRatioThreshold * 100}%`}
              aria-hidden="true"
            ></div>
          {/if}
        </div>
        {#if phaseTransition}
          <div
            class={['phase-pin', phaseTriggered && 'is-triggered']}
            data-role="phase-pin"
            title={`페이즈 전환 임계선 (${Math.round(phaseTransition.hpRatioThreshold * 100)}%)`}
            style={`left:${phaseTransition.hpRatioThreshold * 100}%`}
          ></div>
        {/if}
      </div>
      {#if enemy.attackCycle}
        <BossIntent state={battle.state} {config} recent={store.recentHits} />
      {/if}
      <div class="gimmick-row" data-role="gimmick-row">
        {#if boardStatus}
          <span class="gimmick-badge">보드 · {boardStatus}</span>
        {/if}
        {#if phaseTriggered}
          <span
            class="gimmick-badge gimmick-phase"
            data-role="enemy-phase-badge"
            title="임계선 이하 페이즈 전환 활성화됨"
          >
            2페이즈
            {#if enemy.pendingVoid && enemy.hp > 0}
              · 다음 턴부터 {formatEnemyGimmickChip(enemy.pendingVoid).label}
            {/if}
          </span>
        {:else if phaseTransition && enemy.hp > 0}
          <span class="gimmick-badge gimmick-phase" data-role="phase-warning">{phaseWarning(phaseTransition)}</span>
        {/if}
        {#if isDelayed}
          <span
            class="gimmick-badge gimmick-delayed"
            title="적 공격 카운터와 보드 방해 예고 카운트다운이 정지됨"
          >
            {`지연 ${enemy.delayTurns}T`}
          </span>
        {/if}
        {#each gimmickChips as chip, i (`${chip.label}-${i}`)}
          <span class={`gimmick-badge has-icon ${chip.className}`} title={chip.tip}>
            {#if chip.icon}
              <GimmickIcon kind={chip.icon} size={14} />
            {/if}
            <span>{chip.label}</span>
          </span>
        {/each}
        {#if telegraphChip}
          <span
            class={[
              'gimmick-badge',
              'has-icon',
              'gimmick-telegraph',
              telegraphChip.className,
              telegraphChip.isPaused && 'is-paused',
            ]}
            title={telegraphChip.tooltip}
          >
            {#if telegraphChip.icon}
              <GimmickIcon kind={telegraphChip.icon} size={14} />
            {/if}
            <span>{telegraphChip.label}</span>
          </span>
        {/if}
      </div>
    </div>
    {/if}

    <PartyDock
      {battle}
      {config}
      evolvedUnits={store.evolvedUnits}
      countups={store.countups}
      countupFinale={store.countupFinale}
      {onSelectLeader}
      {onTriggerSkill}
    />
  </section>

  <div class="control-legend" data-role="control-legend">
    <span class="key-chip"><kbd>좌클릭</kbd> {store.settings.grabMode === 'hold' ? '드래그' : '잡기/놓기'}</span>
    <span class="key-chip"><kbd>{rotateLabel}</kbd> 2×2 회전</span>
    <span class="key-chip"><kbd>{config.keyBindings.diagonalLock}</kbd> 대각선</span>
    <span class="key-chip"><kbd>{config.keyBindings.phaseHover}</kbd> 부유</span>
    <span class="key-chip"><kbd>Q/W/E/R</kbd> 실시간 스킬</span>
  </div>
{/if}
