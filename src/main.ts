import {
  PROVISIONAL_CONFIG,
  PROVISIONAL_RUN_CONFIG,
  PROVISIONAL_VULNERABLE_SCENARIOS,
  PROVISIONAL_WEAK_RUN_BOOKMARKS,
  createTutorialBattleState,
  tutorialCounterSucceeded,
} from './config/provisional';
import { DEFAULT_RUN_ROUTE, type RunVariant, buildRunRoute } from './config/run-routes';
import {
  gameplayForSettings,
  sessionSettings,
  type PlayerSettings,
  type SettingsSource,
} from './config/player-settings';
import type { TutorialDrillId } from './config/tutorial';
import type { RunConfig } from './domain/run/run-types';
import type { ProvisionalConfig } from './config/provisional';
import type { SavedCampaign } from './config/campaign-checkpoint';
import { browserCheckpoint } from './adapters/browserCheckpoint';
import { isDebugUiEnabled } from './adapters/svelte/debugUi';
import { browserSettings } from './adapters/browserSettings';
import { Three25DRenderer, isWebGL2Available } from './adapters/three25d/three25dRenderer';
import { stageForFloor } from './adapters/three25d/zoneTheme';
import { formatAutoService } from './adapters/svelte/formatters';
import { SvelteOverlay } from './adapters/svelte/svelteOverlay';
import { BrowserInputAdapter } from './adapters/input/browserInput';
import { WebAudioAdapter } from './adapters/webAudio/webAudioAdapter';
import { createInitialState, reduce } from './domain/reducer';
import { activeTimeScaleFactor } from './domain/resolution';
import {
  buildFloorBattleState,
  createFloorScoutPreview,
  createInitialRunState,
  reduceRun,
  resolveRunActiveUnits,
} from './domain/run/run-reducer';
import type { RunIntent } from './domain/run/run-types';
import type { ControlIntent, DomainEvent, GameState } from './domain/types';
import type { AppMode } from './ports/overlay';
import type { StageRendererPort } from './ports/renderer';
import { replayBookmarkToScout } from './sim/run/run-runner';
import './styles.css';

function shouldSyncHud(prev: GameState, next: GameState, events: readonly DomainEvent[]): boolean {
  if (prev.phase.kind !== next.phase.kind) return true;
  if (prev.turnNumber !== next.turnNumber) return true;
  if (prev.encounter !== next.encounter) return true;
  if (prev.partyPresetId !== next.partyPresetId) return true;
  if (prev.leaderSlotIndex !== next.leaderSlotIndex) return true;
  if (prev.usedSkillThisTurn !== next.usedSkillThisTurn) return true;
  if (prev.lastLeaderEval !== next.lastLeaderEval) return true;
  if (prev.player.hp !== next.player.hp) return true;
  if (prev.telegraphedHazards !== next.telegraphedHazards) return true;
  if (prev.skills !== next.skills && events.length > 0) return true;
  // Never sync Svelte overlay per-frame for timed buff remainingMs changes during sprint.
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
      (next.encounter.enemies.length > 1 &&
        (e.type === 'HAZARD_CLEANSED' || e.type === 'LOCK_BROKEN')) ||
      e.type === 'HAZARD_TELEGRAPHED' ||
      e.type === 'HAZARD_APPLIED',
  );
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) {
    throw new Error('Missing #app container element.');
  }

  const VICTORY_HOLD_MS = 2000;
  let mode: AppMode = 'title';
  let runScoutNotice: string | null = null;
  const player = browserSettings();
  const debug = isDebugUiEnabled();
  const checkpoint = browserCheckpoint(debug);
  let activeRoute: RunVariant | null = null;
  let source: SettingsSource = 'player';
  const currentSettings = () =>
    sessionSettings(
      player.value,
      mode === 'sandbox' && typeof source === 'object' ? 'player' : source,
    );
  const syncSettings = () =>
    overlay.setSettings(
      currentSettings(),
      player.temporary,
      mode === 'run' && typeof source === 'object',
    );
  let tutorialDrillId: TutorialDrillId | null = null;
  let tutorialCleared = false;
  let tutorialConfig: ProvisionalConfig | null = null;
  const buildRunConfig = (variant: RunVariant = DEFAULT_RUN_ROUTE): RunConfig =>
    buildRunRoute(variant, currentSettings().difficulty, PROVISIONAL_CONFIG.enemyPresets);
  let gameplayConfig = gameplayForSettings(player.value);
  let runConfig = buildRunConfig();
  let victoryHold: { battle: GameState; remainingMs: number } | null = null;
  let sandboxState = createInitialState(gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
  let tutorialState = createInitialState(gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
  let runState = createInitialRunState(runConfig, gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
  let cachedBackdropBattle: GameState = buildFloorBattleState(runState, runConfig, gameplayConfig);

  const audio = new WebAudioAdapter();
  audio.setMuted(player.value.muted); // Before mounting any UI or registering unlock gestures.
  let renderer: StageRendererPort | null = null;

  const updateSpeechAnchor = (): void => {
    const anchor = renderer?.getEnemySpeechAnchor?.() ?? null;
    overlay.setSpeechAnchor(anchor);
  };

  const getCurrentBattleState = (): GameState => {
    if (mode === 'sandbox') return sandboxState;
    if (mode === 'tutorial') return tutorialState;
    if (victoryHold) return victoryHold.battle;
    return runState.battle ?? cachedBackdropBattle;
  };

  const syncStageContext = (): void => {
    renderer?.setStageContext?.(
      stageForFloor(mode === 'run' ? runConfig.floors[runState.floorIndex] : undefined),
    );
  };

  function select<K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) {
    player.select(key, value);
    syncSettings();
  }

  function refreshGameplay(): void {
    gameplayConfig = gameplayForSettings(currentSettings());
    // A running drill keeps its own doubled timer until the next attempt.
    if (!tutorialDrillId) overlay.setGameplayConfig(gameplayConfig);
  }

  const rebuildSessionStates = (
    variant: RunVariant = DEFAULT_RUN_ROUTE,
    nextSource: SettingsSource = 'player',
    saved?: SavedCampaign,
  ): void => {
    source = saved?.rules ?? nextSource;
    syncSettings();
    gameplayConfig = gameplayForSettings(currentSettings());
    runConfig = saved?.run ?? buildRunConfig(variant);
    sandboxState = createInitialState(gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
    runState =
      saved?.state ??
      createInitialRunState(runConfig, gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
    cachedBackdropBattle = buildFloorBattleState(runState, runConfig, gameplayConfig);
    overlay.setGameplayConfig(gameplayConfig);
    overlay.setRunConfig(runConfig);
    if (tutorialDrillId) {
      const built = createTutorialBattleState(
        gameplayConfig,
        tutorialDrillId,
        PROVISIONAL_CONFIG.defaultSeed,
      );
      tutorialConfig = built.config;
      tutorialState = built.state;
    }
  };

  const syncRunUi = (): void => {
    overlay.setMode(mode);
    overlay.setRunConfig(runConfig);
    overlay.setScoutNotice(runScoutNotice);
    overlay.setTutorialDrill(tutorialDrillId);
    overlay.setTutorialCleared(tutorialCleared);
    syncStageContext();
    if (mode !== 'run') {
      updateSpeechAnchor();
      return;
    }
    const preview =
      runState.phase === 'SCOUT'
        ? createFloorScoutPreview(runState, runConfig, gameplayConfig)
        : null;
    if (runState.phase === 'SCOUT') {
      cachedBackdropBattle = buildFloorBattleState(runState, runConfig, gameplayConfig);
    }
    overlay.syncRunState(runState, runConfig.floors, preview, runConfig.benchRestPrecharge);
    updateSpeechAnchor();
  };

  const dispatchRun = (intent: RunIntent): void => {
    victoryHold = null;
    const prevRun = runState;
    const prevBattle = prevRun.battle;
    const result = reduceRun(runState, intent, runConfig, gameplayConfig);
    runState = result.state;

    const clear = result.runEvents.find((event) => event.type === 'FLOOR_CLEARED');
    if (clear?.autoService) {
      runScoutNotice = formatAutoService(clear, runConfig.floors[clear.floorIndex]?.reward.kind);
    }

    if (activeRoute === DEFAULT_RUN_ROUTE) {
      const notice = checkpoint.transition(prevRun, runState, runConfig, currentSettings());
      if (notice) runScoutNotice = [runScoutNotice, notice].filter(Boolean).join(' · ');
      showCheckpoint();
    }

    if (result.battleEvents.length > 0) {
      renderer?.onEvents(result.battleEvents);
      audio.handleEvents(result.battleEvents);
      if (overlay.onEvents(result.battleEvents)) {
        updateSpeechAnchor();
      }
    }

    const wonBattle = result.battleEvents.some((e) => e.type === 'BATTLE_WON');
    if (wonBattle) {
      const victoryBattle =
        runState.battle?.phase.kind === 'VICTORY' ? runState.battle : result.clearedBattle;
      if (victoryBattle) {
        victoryHold = { battle: victoryBattle, remainingMs: VICTORY_HOLD_MS };
        const activeUnits = resolveRunActiveUnits(runState, runConfig);
        overlay.syncBattleState(victoryBattle, activeUnits);
        return;
      }
    }

    const phaseChanged = prevRun.phase !== runState.phase;
    const rosterChanged =
      prevRun.activeUnitIds !== runState.activeUnitIds ||
      prevRun.leaderSlotIndex !== runState.leaderSlotIndex ||
      prevRun.floorIndex !== runState.floorIndex;

    if (phaseChanged || rosterChanged || result.runEvents.length > 0) {
      syncRunUi();

      if (import.meta.env.DEV && debug) {
        void import('./dev/runDebugHook').then(({ attachRunDebugHook }) => {
          attachRunDebugHook(
            () => runState,
            dispatchRun,
            runConfig,
            gameplayConfig,
            (next) => {
              runState = next;
              syncRunUi();
            },
          );
        });
      }
      return;
    }

    if (
      runState.phase === 'BATTLE' &&
      runState.battle !== null &&
      prevBattle !== null &&
      shouldSyncHud(prevBattle, runState.battle, result.battleEvents)
    ) {
      const activeUnits = resolveRunActiveUnits(runState, runConfig);
      overlay.syncBattleState(runState.battle, activeUnits);
    }
  };

  const dispatchSandbox = (intent: ControlIntent): void => {
    const prev = sandboxState;
    const result = reduce(sandboxState, intent, gameplayConfig);
    sandboxState = result.state;

    if (result.events.length > 0) {
      renderer?.onEvents(result.events);
      audio.handleEvents(result.events);
      if (overlay.onEvents(result.events)) {
        updateSpeechAnchor();
      }
    }

    if (shouldSyncHud(prev, sandboxState, result.events)) {
      overlay.syncBattleState(sandboxState);
    }
  };

  const dispatchTutorial = (intent: ControlIntent): void => {
    const prev = tutorialState;
    const result = reduce(tutorialState, intent, tutorialConfig ?? gameplayConfig);
    tutorialState = result.state;

    if (result.events.length > 0) {
      renderer?.onEvents(result.events);
      audio.handleEvents(result.events);
      if (overlay.onEvents(result.events)) {
        updateSpeechAnchor();
      }
      if (
        tutorialDrillId &&
        tutorialCounterSucceeded(tutorialDrillId, result.events, tutorialState)
      ) {
        tutorialCleared = true;
        overlay.setTutorialCleared(true);
      }
    }

    if (shouldSyncHud(prev, tutorialState, result.events)) {
      overlay.syncBattleState(tutorialState);
    }
  };

  const dispatchInputIntent = (intent: ControlIntent): void => {
    if (mode === 'sandbox') {
      dispatchSandbox(intent);
      return;
    }
    if (mode === 'tutorial' && tutorialDrillId) {
      dispatchTutorial(intent);
      return;
    }
    if (mode !== 'run' || runState.phase !== 'BATTLE') return;
    dispatchRun({ type: 'BATTLE_INTENT', intent });
  };

  function showCheckpoint() {
    overlay.store.checkpoint = checkpoint.read();
  }

  const acceptConfirmed = () => true;

  function startRun(variant: RunVariant, saved?: SavedCampaign) {
    const notice = variant === DEFAULT_RUN_ROUTE && !saved ? checkpoint.start(acceptConfirmed) : '';
    if (notice === null) {
      showCheckpoint();
      return;
    }
    showCheckpoint();
    if (variant !== DEFAULT_RUN_ROUTE) checkpoint.leave();
    audio.unlock();
    victoryHold = null;
    tutorialDrillId = null;
    tutorialCleared = false;
    tutorialConfig = null;
    mode = 'run';
    activeRoute = variant;
    rebuildSessionStates(variant, 'player', saved);
    runScoutNotice = saved
      ? saved.floor + '층 정찰부터 이어갑니다. 전투 중 나가도 이 정찰 시점으로 돌아옵니다.'
      : notice || null;
    renderer?.reset();
    overlay.clearCountups();
    syncRunUi();
  }

  function restartRun() {
    const notice = activeRoute === DEFAULT_RUN_ROUTE ? checkpoint.start(acceptConfirmed, true) : '';
    if (notice === null) return;
    showCheckpoint();
    audio.unlock();
    renderer?.reset();
    overlay.clearCountups();
    runScoutNotice = notice || null;
    overlay.clearSelectedWeakRun();
    // A confirmed restart is a new challenge with the same difficulty and board.
    if (activeRoute === DEFAULT_RUN_ROUTE) runConfig = buildRunConfig();
    dispatchRun({ type: 'RESTART_RUN' });
  }

  const overlay = new SvelteOverlay({
    container: root,
    config: gameplayConfig,
    settings: player.value,
    temporarySettings: player.temporary,
    runConfig,
    vulnerableScenarios: PROVISIONAL_VULNERABLE_SCENARIOS,
    weakRunBookmarks: PROVISIONAL_WEAK_RUN_BOOKMARKS,
    callbacks: {
      onToggleMode(nextMode) {
        if (nextMode !== 'run' && nextMode !== 'sandbox') return;
        if (mode === nextMode) return;
        if (nextMode === 'run' && activeRoute === null) {
          startRun(DEFAULT_RUN_ROUTE);
          return;
        }
        audio.unlock();
        victoryHold = null;
        tutorialDrillId = null;
        tutorialCleared = false;
        tutorialConfig = null;
        mode = nextMode;
        if (typeof source === 'object') {
          syncSettings();
          refreshGameplay();
        }
        renderer?.reset();
        overlay.clearCountups();
        overlay.setMode(mode);
        if (mode === 'sandbox') {
          sandboxState = createInitialState(gameplayConfig, PROVISIONAL_CONFIG.defaultSeed);
          overlay.setGameplayConfig(gameplayConfig);
          syncStageContext();
          overlay.onEvents([{ type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'intro' }]);
          overlay.syncBattleState(sandboxState);
          updateSpeechAnchor();
        } else {
          syncRunUi();
        }
      },
      onToggleGrabMode(nextGrab) {
        select('grabMode', nextGrab);
        input.setGrabMode(player.value.grabMode);
        refreshGameplay();
      },
      onSetMoveTimePercent(percent) {
        if (mode === 'run' && typeof source === 'object') return;
        select('moveTimePercent', percent);
        refreshGameplay();
      },
      onSetSkyfallEnabled(enabled) {
        if (mode === 'run' && typeof source === 'object') return;
        select('skyfallEnabled', enabled);
        refreshGameplay();
      },
      onSetInputStability(settings) {
        select('inputStability', settings);
        input.setInputStability(player.value.inputStability);
      },
      onSetDifficulty(next) {
        select('difficulty', next);
        if (mode === 'title') {
          rebuildSessionStates();
          overlay.syncBattleState(cachedBackdropBattle);
        }
      },
      onSetBoardPreset(next) {
        select('boardPreset', next);
        if (mode === 'title' || mode === 'tutorial') {
          rebuildSessionStates();
          overlay.syncBattleState(
            mode === 'tutorial' && tutorialDrillId ? tutorialState : cachedBackdropBattle,
          );
        } else {
          refreshGameplay();
        }
      },
      onStartRun: startRun,
      onResumeCampaign() {
        const saved = checkpoint.resume();
        if (saved) startRun(DEFAULT_RUN_ROUTE, saved);
        else {
          showCheckpoint();
          window.alert('저장 기록이 변경되었거나 불러올 수 없습니다. 시작 화면을 확인해 주세요.');
        }
      },
      onDiscardInvalid() {
        if (!checkpoint.discardInvalid(acceptConfirmed))
          window.alert('저장 기록을 삭제하지 못했습니다.');
        showCheckpoint();
      },
      onOpenTutorial() {
        audio.unlock();
        victoryHold = null;
        tutorialDrillId = null;
        tutorialCleared = false;
        tutorialConfig = null;
        mode = 'tutorial';
        renderer?.reset();
        overlay.clearCountups();
        overlay.setMode(mode);
        overlay.setTutorialDrill(null);
        overlay.setTutorialCleared(false);
        syncStageContext();
        updateSpeechAnchor();
      },
      onStartTutorialDrill(drillId) {
        audio.unlock();
        tutorialDrillId = drillId;
        tutorialCleared = false;
        const built = createTutorialBattleState(
          gameplayConfig,
          drillId,
          PROVISIONAL_CONFIG.defaultSeed,
        );
        tutorialConfig = built.config;
        tutorialState = built.state;
        mode = 'tutorial';
        renderer?.reset();
        overlay.clearCountups();
        overlay.setMode(mode);
        overlay.setGameplayConfig(built.config);
        overlay.setTutorialDrill(drillId);
        overlay.setTutorialCleared(false);
        overlay.syncBattleState(tutorialState);
        syncStageContext();
        updateSpeechAnchor();
      },
      onRetryTutorialDrill() {
        if (!tutorialDrillId) return;
        audio.unlock();
        tutorialCleared = false;
        const built = createTutorialBattleState(
          gameplayConfig,
          tutorialDrillId,
          PROVISIONAL_CONFIG.defaultSeed,
        );
        tutorialConfig = built.config;
        tutorialState = built.state;
        renderer?.reset();
        overlay.clearCountups();
        overlay.setGameplayConfig(built.config);
        overlay.setTutorialCleared(false);
        overlay.syncBattleState(tutorialState);
        updateSpeechAnchor();
      },
      onReturnToTitle() {
        audio.unlock();
        victoryHold = null;
        tutorialDrillId = null;
        tutorialCleared = false;
        tutorialConfig = null;
        mode = 'title';
        activeRoute = null;
        checkpoint.leave();
        showCheckpoint();
        if (source !== 'player') {
          runScoutNotice = null;
          overlay.clearSelectedWeakRun();
          rebuildSessionStates();
          overlay.syncBattleState(cachedBackdropBattle);
        }
        overlay.setGameplayConfig(gameplayConfig);
        renderer?.reset();
        overlay.clearCountups();
        overlay.setMode(mode);
        overlay.setTutorialDrill(null);
        overlay.setTutorialCleared(false);
        syncStageContext();
        updateSpeechAnchor();
      },
      onToggleMute() {
        select('muted', !audio.isMuted());
        audio.setMuted(player.value.muted);
        if (!player.value.muted) audio.unlock();
      },
      onRestart() {
        if (mode === 'run') return restartRun();
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        if (mode === 'tutorial' && tutorialDrillId) {
          tutorialCleared = false;
          const built = createTutorialBattleState(
            gameplayConfig,
            tutorialDrillId,
            PROVISIONAL_CONFIG.defaultSeed,
          );
          tutorialConfig = built.config;
          tutorialState = built.state;
          overlay.setGameplayConfig(built.config);
          overlay.setTutorialCleared(false);
          overlay.syncBattleState(tutorialState);
          updateSpeechAnchor();
          return;
        }
        if (mode !== 'sandbox') return;
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'RESET_RUN' });
        overlay.syncBattleState(sandboxState);
        updateSpeechAnchor();
      },
      onSwitchPreset(presetId) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'SWITCH_ENEMY_PRESET', presetId });
        overlay.syncBattleState(sandboxState);
      },
      onSwitchPartyPreset(presetId) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        overlay.clearSelectedScenario();
        dispatchSandbox({ type: 'SWITCH_PARTY_PRESET', presetId });
        overlay.syncBattleState(sandboxState);
      },
      onLoadVulnerableScenario(entry) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        sandboxState = createInitialState(
          gameplayConfig,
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
        overlay.syncBattleState(sandboxState);
        updateSpeechAnchor();
      },
      onLoadWeakRunBookmark(bookmark) {
        audio.unlock();
        victoryHold = null;
        renderer?.reset();
        overlay.clearCountups();
        // Replays retain their 15-floor rules through restart and sandbox round trips.
        checkpoint.leave();
        activeRoute = 'standard';
        rebuildSessionStates('standard', 'bookmark');
        mode = 'run';
        const replayed = replayBookmarkToScout(
          bookmark,
          PROVISIONAL_RUN_CONFIG,
          gameplayConfig,
          PROVISIONAL_CONFIG.balanceThresholds.maxTurns,
        );
        runState = replayed.state;
        runScoutNotice = `북마크 리플레이됨: ${bookmark.runPolicyId} · ${bookmark.battleProfile} · ${bookmark.targetFloor}F (seed ${bookmark.seed}) — ${bookmark.reason}`;
        syncRunUi();
      },
      onSelectTarget(enemyId) {
        dispatchInputIntent({ type: 'SELECT_TARGET', enemyId });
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
    runCallbacks: {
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
        renderer?.reset();
        overlay.clearCountups();
        runScoutNotice = null;
        dispatchRun({ type: 'START_FLOOR_BATTLE' });
      },
      onPickDraftUnit(unitId) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        dispatchRun({ type: 'PICK_DRAFT_UNIT', unitId });
      },
      onSkipDraft() {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        dispatchRun({ type: 'SKIP_DRAFT' });
      },
      onPickRunBonus(bonusId) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        dispatchRun({ type: 'PICK_RUN_BONUS', bonusId });
      },
      onPickEvolution(unitId, branch) {
        audio.unlock();
        renderer?.reset();
        overlay.clearCountups();
        dispatchRun({ type: 'PICK_EVOLUTION', unitId, branch });
      },
      onRestartRun: restartRun,
    },
  });

  const canvas = overlay.getCanvas();
  if (!isWebGL2Available()) {
    const notice = document.createElement('div');
    notice.setAttribute('role', 'alert');
    notice.style.cssText =
      'position:absolute;inset:0;display:grid;place-items:center;padding:24px;background:#141a24;color:#f8fafc;font-size:15px;text-align:center;z-index:20;';
    notice.textContent =
      '이 게임은 WebGL2가 필요합니다. 브라우저의 하드웨어 가속을 켜거나 최신 Chrome/Edge/Firefox를 사용해 주세요.';
    overlay.getStageWrapEl().appendChild(notice);
    return;
  }
  const threeRenderer = new Three25DRenderer(canvas, {
    cloudPeekRadius: PROVISIONAL_CONFIG.cloudPeekRadius,
    onAssetLoadStatus: (status) => overlay.setAssetLoadStatus(status),
  });
  renderer = threeRenderer;

  if (import.meta.env.DEV && debug) {
    (window as unknown as Record<string, unknown>)['__PUZZLE_RENDERER_DEBUG__'] = () =>
      threeRenderer.getDebugSnapshot();
  }

  const input = new BrowserInputAdapter({
    canvas,
    renderer,
    keyBindings: PROVISIONAL_CONFIG.keyBindings,
    initialGrabMode: gameplayConfig.defaultGrabMode,
    getState: getCurrentBattleState,
    emit: dispatchInputIntent,
    onUserGesture: () => audio.unlock(),
  });
  input.setInputStability(player.value.inputStability);

  showCheckpoint();
  overlay.setMode('title');
  overlay.setGameplayConfig(gameplayConfig);
  overlay.setRunConfig(runConfig);
  overlay.setTutorialDrill(null);
  overlay.setTutorialCleared(false);
  overlay.syncBattleState(cachedBackdropBattle);
  syncStageContext();
  updateSpeechAnchor();

  if (import.meta.env.DEV && debug) {
    void import('./dev/runDebugHook').then(({ attachRunDebugHook }) => {
      attachRunDebugHook(
        () => runState,
        dispatchRun,
        runConfig,
        gameplayConfig,
        (next) => {
          runState = next;
          syncRunUi();
        },
      );
    });
  }

  const handleResize = (): void => {
    renderer?.resize();
    updateSpeechAnchor();
  };
  window.addEventListener('resize', handleResize);

  let rafId = 0;
  let lastTs = performance.now();

  const loop = (now: number): void => {
    const dtMs = Math.min(50, Math.max(0, now - lastTs));
    lastTs = now;

    if (mode === 'sandbox') {
      dispatchSandbox({ type: 'TICK', dtMs });
    } else if (mode === 'tutorial' && tutorialDrillId) {
      dispatchTutorial({ type: 'TICK', dtMs });
    } else if (victoryHold) {
      victoryHold.remainingMs -= dtMs;
      if (victoryHold.remainingMs <= 0) {
        victoryHold = null;
        syncRunUi();
      }
    } else if (mode === 'run' && runState.phase === 'BATTLE') {
      dispatchRun({ type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs } });
    }
    const activeBattle = getCurrentBattleState();
    const isSlowMo = activeTimeScaleFactor(activeBattle.activeBuffs) < 1;
    const isDragging =
      activeBattle.phase.kind === 'HOLDING' || activeBattle.phase.kind === 'MOVING';
    audio.setTimeStopState(isSlowMo ? 'slowmo' : isDragging ? 'drag' : 'none');

    renderer?.render(activeBattle, input.getPointerVisual(), dtMs);
    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    input.destroy();
    renderer?.destroy();
    audio.destroy();
    overlay.destroy();
  });
}

bootstrap();
