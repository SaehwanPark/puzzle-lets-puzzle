import { PROVISIONAL_CONFIG, PROVISIONAL_VULNERABLE_SCENARIOS } from './config/provisional';
import { Canvas2DRenderer } from './adapters/canvas2d/canvasRenderer';
import { DomOverlay } from './adapters/dom/overlay';
import { BrowserInputAdapter } from './adapters/input/browserInput';
import { WebAudioAdapter } from './adapters/webAudio/webAudioAdapter';
import { createInitialState, reduce } from './domain/reducer';
import type { ControlIntent, DomainEvent, GameState } from './domain/types';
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

  let state = createInitialState(PROVISIONAL_CONFIG, PROVISIONAL_CONFIG.defaultSeed);
  const audio = new WebAudioAdapter();

  const dispatch = (intent: ControlIntent): void => {
    const prev = state;
    const result = reduce(state, intent, PROVISIONAL_CONFIG);
    state = result.state;

    if (result.events.length > 0) {
      renderer.onEvents(result.events);
      audio.handleEvents(result.events);
      overlay.onEvents(result.events);
    }

    if (shouldSyncDom(prev, state, result.events)) {
      overlay.syncState(state);
    }
  };

  const overlay = new DomOverlay(root, PROVISIONAL_CONFIG, PROVISIONAL_VULNERABLE_SCENARIOS, {
    onToggleGrabMode(mode) {
      input.setGrabMode(mode);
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
      overlay.clearSelectedScenario();
      dispatch({ type: 'RESET_RUN' });
      overlay.syncState(state);
    },
    onSwitchPreset(presetId) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      overlay.clearSelectedScenario();
      dispatch({ type: 'SWITCH_ENEMY_PRESET', presetId });
      overlay.syncState(state);
    },
    onSwitchPartyPreset(presetId) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      overlay.clearSelectedScenario();
      dispatch({ type: 'SWITCH_PARTY_PRESET', presetId });
      overlay.syncState(state);
    },
    onLoadVulnerableScenario(entry) {
      audio.unlock();
      renderer.reset();
      overlay.clearCountups();
      state = createInitialState(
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
      overlay.syncState(state);
    },
    onSelectLeader(slotIndex) {
      audio.unlock();
      dispatch({ type: 'SELECT_LEADER_SLOT', slotIndex });
    },
    onTriggerSkill(slotIndex) {
      audio.unlock();
      dispatch({ type: 'TRIGGER_SKILL_SLOT', slotIndex });
    },
  });

  const renderer = new Canvas2DRenderer(overlay.canvas, {
    cloudPeekRadius: PROVISIONAL_CONFIG.cloudPeekRadius,
  });
  const input = new BrowserInputAdapter({
    canvas: overlay.canvas,
    renderer,
    keyBindings: PROVISIONAL_CONFIG.keyBindings,
    initialGrabMode: PROVISIONAL_CONFIG.defaultGrabMode,
    getState: () => state,
    emit: dispatch,
    onUserGesture: () => audio.unlock(),
  });

  overlay.syncState(state);

  const handleResize = (): void => renderer.resize();
  window.addEventListener('resize', handleResize);

  let rafId = 0;
  let lastTs = performance.now();

  const loop = (now: number): void => {
    const dtMs = Math.min(50, Math.max(0, now - lastTs));
    lastTs = now;

    dispatch({ type: 'TICK', dtMs });
    renderer.render(state, input.getPointerVisual(), dtMs);
    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    input.destroy();
    renderer.destroy();
    audio.destroy();
  });
}

bootstrap();
