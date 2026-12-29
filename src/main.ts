import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  PROVISIONAL_VULNERABLE_SCENARIOS,
  PROVISIONAL_WEAK_RUN_BOOKMARKS,
} from './config/provisional';
import { Canvas2DRenderer } from './adapters/canvas2d/canvasRenderer';
import { Three25DRenderer } from './adapters/three25d/three25dRenderer';
import { DomOverlay } from './adapters/dom/overlay';
import { RunDomOverlay } from './adapters/dom/overlay-shell';
import { BrowserInputAdapter } from './adapters/input/browserInput';
import { WebAudioAdapter } from './adapters/webAudio/webAudioAdapter';
import { createInitialState, reduce } from './domain/reducer';
import { resolveDraftCandidateUnits } from './domain/run/run-draft';
import {
  buildFloorBattleState,
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
  resolveRunActiveUnits,
  resolveRunBenchUnits,
} from './domain/run/run-reducer';
import type { RunIntent } from './domain/run/run-types';
import type { ControlIntent, DomainEvent, GameState } from './domain/types';
import type { AppMode } from './ports/overlay';
import type { StageRendererPort } from './ports/renderer';
import { replayBookmarkToScout } from './sim/run/run-runner';
import './styles.css';

function shouldSyncDom(prev: GameState, next: GameState, events: readonly DomainEvent[]): boolean {
  if (prev.phase.kind !== next.phase.kind) return true;
  if (prev.turnNumber !== next.turnNumber) return true;
  if (
    prev.enemy.hp !== next.enemy.hp ||
    prev.enemy.turnCounter !== next.enemy.turnCounter ||
    prev.enemy.delayTurns !== next.enemy.delayTurns ||
    prev.enemy.presetId !== next.enemy.presetId ||
    prev.enemy.gimmicks.length !== next.enemy.gimmicks.length
  ) {
    return true;
  }
  if (prev.partyPresetId !== next.partyPresetId) return true;
  if (prev.leaderSlotIndex !== next.leaderSlotIndex) return true;
  if (prev.usedSkillThisTurn !== next.usedSkillThisTurn) return true;
  if (prev.lastLeaderEval !== next.lastLeaderEval) return true;
  if (prev.player.hp !== next.player.hp) return true;
  if (prev.telegraphedHazards !== next.telegraphedHazards) return true;
  if (prev.skills !== next.skills && events.length > 0) return true;
  // Never sync DOM per-frame for timed buff remainingMs changes during sprint.
  return events.some(
    (e) =>
      e.type === 'ENEMY_SPEECH' ||
      e.type === 'SKILL_ACTIVATED' ||
      e.type === 'SHIELD_GAINED' ||
      e.type === 'ENEMY_DELAYED' ||
      e.type === 'HAZARD_PAUSED' ||
      e.type === 'ENEMY_PRESET_CHANGED' ||
      e.type === 'PARTY_PRESET_CHANGED' ||
      e.type === 'LEADER_SLOT_CHANGED' ||
      e.type === 'LEADER_EVALUATED' ||
      e.type === 'HAZARD_TELEGRAPHED' ||
      e.type === 'HAZARD_APPLIED',
  );
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) {
    throw new Error('Missing #app container element.');
  }

  let mode: AppMode = 'run';
  let runBookmarkNotice: string | null = null;
  let sandboxState = createInitialState(PROVISIONAL_CONFIG, PROVISIONAL_CONFIG.defaultSeed);
  let runState = createInitialRunState(
    PROVISIONAL_RUN_CONFIG,
    PROVISIONAL_CONFIG,
    PROVISIONAL_CONFIG.defaultSeed,
  );
  let cachedBackdropBattle: GameState = buildFloorBattleState(
    runState,
    PROVISIONAL_RUN_CONFIG,
    PROVISIONAL_CONFIG,
  );

  const audio = new WebAudioAdapter();

  const getCurrentBattleState = (): GameState => {
    if (mode === 'sandbox') return sandboxState;
    return runState.battle ?? cachedBackdropBattle;
  };

  const syncRunUi = (): void => {
    overlay.setMode(mode);
    if (mode !== 'run') {
      runOverlay.hide();
      return;
    }
    overlay.syncRunFloorBar(PROVISIONAL_RUN_CONFIG.floors, runState.floorIndex, runState.phase);
    const inBattle = runState.phase === 'BATTLE' && runState.battle !== null;
    overlay.setRunHudVisible(inBattle);
    if (inBattle && runState.battle !== null) {
      runOverlay.hide();
      const activeUnits = resolveRunActiveUnits(runState, PROVISIONAL_RUN_CONFIG);
      overlay.syncState(runState.battle, activeUnits);
      return;
    }
    const preview =
      runState.phase === 'SCOUT'
        ? createFloorScoutPreview(runState, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG)
        : null;
    const hasNextFloor = runState.floorIndex + 1 < PROVISIONAL_RUN_CONFIG.floors.length;
    const nextFloorPreview =
      (runState.phase === 'DRAFT_REWARD' ||
        runState.phase === 'BONUS_REWARD' ||
        runState.phase === 'EVOLVE_REWARD') &&
      hasNextFloor
        ? createFloorScoutPreview(
            { ...runState, floorIndex: runState.floorIndex + 1 },
            PROVISIONAL_RUN_CONFIG,
            PROVISIONAL_CONFIG,
          )
        : null;
    const draftCandidates =
      runState.phase === 'DRAFT_REWARD'
        ? resolveDraftCandidateUnits(runState.pendingDraftUnitIds, PROVISIONAL_RUN_CONFIG.unitPool)
        : [];
    if (runState.phase === 'SCOUT') {
      cachedBackdropBattle = buildFloorBattleState(
        runState,
        PROVISIONAL_RUN_CONFIG,
        PROVISIONAL_CONFIG,
      );
    }
    runOverlay.sync({
      state: runState,
      floors: PROVISIONAL_RUN_CONFIG.floors,
      preview,
      nextFloorPreview,
      draftCandidates,
      allowDraftSkip: PROVISIONAL_RUN_CONFIG.allowDraftSkip,
      benchRestPrecharge: PROVISIONAL_RUN_CONFIG.benchRestPrecharge,
      activeUnits: resolveRunActiveUnits(runState, PROVISIONAL_RUN_CONFIG),
      benchUnits: resolveRunBenchUnits(runState, PROVISIONAL_RUN_CONFIG),
      skillKeyLabels: PROVISIONAL_RUN_CONFIG.skillKeyLabels,
      leaderSelectable: PROVISIONAL_CONFIG.leaderPolicy.kind === 'SELECTABLE_SLOT',
      ...(PROVISIONAL_RUN_CONFIG.evolutionCatalog !== undefined
        ? { evolutionCatalog: PROVISIONAL_RUN_CONFIG.evolutionCatalog }
        : {}),
      bookmarkNotice: runBookmarkNotice,
    });
  };

  const dispatchRun = (intent: RunIntent): void => {
    const prevRun = runState;
    const prevBattle = prevRun.battle;
    const result = reduceRun(runState, intent, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    runState = result.state;

    if (result.battleEvents.length > 0) {
      renderer.onEvents(result.battleEvents);
      audio.handleEvents(result.battleEvents);
      overlay.onEvents(result.battleEvents);
    }

    const phaseChanged = prevRun.phase !== runState.phase;
    const rosterChanged =
      prevRun.activeUnitIds !== runState.activeUnitIds ||
      prevRun.leaderSlotIndex !== runState.leaderSlotIndex ||
      prevRun.floorIndex !== runState.floorIndex;

    if (phaseChanged || rosterChanged || result.runEvents.length > 0) {
      syncRunUi();

      if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug')) {
        void import('./dev/runDebugHook').then(({ attachRunDebugHook }) => {
          attachRunDebugHook(
            () => runState,
            dispatchRun,
            PROVISIONAL_RUN_CONFIG,
            PROVISIONAL_CONFIG,
          );
        });
      }
      return;
    }

    if (
      runState.phase === 'BATTLE' &&
      runState.battle !== null &&
      prevBattle !== null &&
      shouldSyncDom(prevBattle, runState.battle, result.battleEvents)
    ) {
      const activeUnits = resolveRunActiveUnits(runState, PROVISIONAL_RUN_CONFIG);
      overlay.syncState(runState.battle, activeUnits);
    }
  };

  const dispatchSandbox = (intent: ControlIntent): void => {
    const prev = sandboxState;
    const result = reduce(sandboxState, intent, PROVISIONAL_CONFIG);
    sandboxState = result.state;

    if (result.events.length > 0) {
      renderer.onEvents(result.events);
      audio.handleEvents(result.events);
      overlay.onEvents(result.events);
    }

    if (shouldSyncDom(prev, sandboxState, result.events)) {
      overlay.syncState(sandboxState);
    }
  };

  const dispatchInputIntent = (intent: ControlIntent): void => {
    if (mode === 'sandbox') {
      dispatchSandbox(intent);
      return;
    }
    if (runState.phase !== 'BATTLE') return;
    dispatchRun({ type: 'BATTLE_INTENT', intent });
  };

  const overlay = new DomOverlay(
    root,
    PROVISIONAL_CONFIG,
    PROVISIONAL_VULNERABLE_SCENARIOS,
    PROVISIONAL_WEAK_RUN_BOOKMARKS,
    {
      onToggleMode(nextMode) {
        if (mode === nextMode) return;
        audio.unlock();
        mode = nextMode;
        renderer.reset();
        overlay.clearCountups();
        overlay.setMode(mode);
        if (mode === 'sandbox') {
          runOverlay.hide();
          overlay.onEvents([{ type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' }]);
          overlay.syncState(sandboxState);
        } else {
          syncRunUi();
        }
      },
      onToggleGrabMode(nextGrab) {
        input.setGrabMode(nextGrab);
      },
      onToggleMute() {
        const nextMuted = !audio.isMuted();
        audio.setMuted(nextMuted);
        overlay.setMuted(nextMuted);
        if (!nextMuted) audio.unlock();
      },
      onRestart() {
        audio.unlock();
        renderer.reset();
        overlay.clearCountups();
        if (mode === 'run') {
          runBookmarkNotice = null;
          overlay.clearSelectedWeakRun();
          dispatchRun({ type: 'RESTART_RUN' });
          return;
        }
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'RESET_RUN' });
        overlay.syncState(sandboxState);
      },
      onSwitchPreset(presetId) {
        audio.unlock();
        renderer.reset();
        overlay.clearCountups();
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'SWITCH_ENEMY_PRESET', presetId });
        overlay.syncState(sandboxState);
      },
      onSwitchPartyPreset(presetId) {
        audio.unlock();
        renderer.reset();
        overlay.clearCountups();
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'SWITCH_PARTY_PRESET', presetId });
        overlay.syncState(sandboxState);
      },
      onLoadVulnerableScenario(entry) {
        audio.unlock();
        renderer.reset();
        overlay.clearCountups();
        sandboxState = createInitialState(
          PROVISIONAL_CONFIG,
          entry.seed,
          entry.enemyPresetId,
          entry.partyPresetId,
          entry.leaderSlotIndex,
        );
        overlay.onEvents([
          { type: 'ENEMY_PRESET_CHANGED', presetId: entry.enemyPresetId },
          { type: 'PARTY_PRESET_CHANGED', presetId: entry.partyPresetId },
          { type: 'TURN_STARTED', turnNumber: 1 },
        ]);
        overlay.setScenarioNotice(`${entry.enemyPresetId} · ${entry.reason} (seed ${entry.seed})`);
        overlay.syncState(sandboxState);
      },
      onLoadWeakRunBookmark(bookmark) {
        audio.unlock();
        renderer.reset();
        overlay.clearCountups();
        const replayed = replayBookmarkToScout(
          bookmark,
          PROVISIONAL_RUN_CONFIG,
          PROVISIONAL_CONFIG,
          PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
        );
        runState = replayed.state;
        runBookmarkNotice = `북마크 리플레이됨: ${bookmark.runPolicyId} · ${bookmark.battleProfile} · ${bookmark.targetFloor}F (seed ${bookmark.seed}) — ${bookmark.reason}`;
        syncRunUi();
      },
      onSelectLeader(slotIndex) {
        audio.unlock();
        dispatchInputIntent({ type: 'SELECT_LEADER_SLOT', slotIndex });
      },
      onTriggerSkill(slotIndex) {
        audio.unlock();
        dispatchInputIntent({ type: 'TRIGGER_SKILL_SLOT', slotIndex });
      },
    },
  );

  const runOverlay = new RunDomOverlay(overlay.stageWrapEl, {
    onSwapRosterUnit(activeSlotIndex, benchUnitId) {
      audio.unlock();
      dispatchRun({ type: 'SWAP_ROSTER_UNIT', activeSlotIndex, benchUnitId });
    },
    onSelectRunLeader(slotIndex) {
      audio.unlock();
      dispatchRun({ type: 'SELECT_RUN_LEADER', slotIndex });
    },
    onStartFloorBattle() {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      runBookmarkNotice = null;
      dispatchRun({ type: 'START_FLOOR_BATTLE' });
    },
    onPickDraftUnit(unitId) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      dispatchRun({ type: 'PICK_DRAFT_UNIT', unitId });
    },
    onSkipDraft() {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      dispatchRun({ type: 'SKIP_DRAFT' });
    },
    onPickRunBonus(bonusId) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      dispatchRun({ type: 'PICK_RUN_BONUS', bonusId });
    },
    onPickEvolution(unitId, branch) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      dispatchRun({ type: 'PICK_EVOLUTION', unitId, branch });
    },
    onRestartRun() {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      runBookmarkNotice = null;
      overlay.clearSelectedWeakRun();
      dispatchRun({ type: 'RESTART_RUN' });
    },
  });

  const useCanvas2D = new URLSearchParams(window.location.search).get('renderer') === '2d';
  const renderer: StageRendererPort = useCanvas2D
    ? new Canvas2DRenderer(overlay.canvas, {
        cloudPeekRadius: PROVISIONAL_CONFIG.cloudPeekRadius,
      })
    : new Three25DRenderer(overlay.canvas, {
        cloudPeekRadius: PROVISIONAL_CONFIG.cloudPeekRadius,
      });
  const input = new BrowserInputAdapter({
    canvas: overlay.canvas,
    renderer,
    keyBindings: PROVISIONAL_CONFIG.keyBindings,
    initialGrabMode: PROVISIONAL_CONFIG.defaultGrabMode,
    getState: getCurrentBattleState,
    emit: dispatchInputIntent,
    onUserGesture: () => audio.unlock(),
  });

  syncRunUi();

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug')) {
    void import('./dev/runDebugHook').then(({ attachRunDebugHook }) => {
      attachRunDebugHook(() => runState, dispatchRun, PROVISIONAL_RUN_CONFIG, PROVISIONAL_CONFIG);
    });
  }

  const handleResize = (): void => renderer.resize();
  window.addEventListener('resize', handleResize);

  let rafId = 0;
  let lastTs = performance.now();

  const loop = (now: number): void => {
    const dtMs = Math.min(50, Math.max(0, now - lastTs));
    lastTs = now;

    if (mode === 'sandbox') {
      dispatchSandbox({ type: 'TICK', dtMs });
    } else if (runState.phase === 'BATTLE') {
      dispatchRun({ type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs } });
    }
    renderer.render(getCurrentBattleState(), input.getPointerVisual(), dtMs);
    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    input.destroy();
    renderer.destroy();
    audio.destroy();
    runOverlay.destroy();
  });
}

bootstrap();
