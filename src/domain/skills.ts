import { getOrbAt, replaceCellColor } from './board';
import { startMovingPhase } from './movement';
import type { GameConfig, GameState, GridCoord, TransitionResult } from './types';

function resolveConvertTarget(state: GameState): GridCoord {
  const phase = state.phase;
  if (phase.kind === 'HOLDING') {
    return phase.held;
  }
  if (phase.kind === 'MOVING') {
    if (phase.isHovering && phase.hoverAnchor) {
      return phase.hoverAnchor;
    }
    if (phase.held) {
      return phase.held;
    }
  }
  return {
    row: Math.floor(state.board.dims.rows / 2),
    col: Math.floor(state.board.dims.cols / 2),
  };
}

export function handleSkill(
  state: GameState,
  slotIndex: number,
  config: GameConfig,
): TransitionResult<GameState> {
  if (
    state.phase.kind !== 'IDLE' &&
    state.phase.kind !== 'HOLDING' &&
    state.phase.kind !== 'MOVING'
  ) {
    return { state, events: [] };
  }

  const slotConfig = config.skills.find((s) => s.slotIndex === slotIndex);
  const slotState = state.skills.find((s) => s.slotIndex === slotIndex);
  if (!slotConfig || !slotState || slotState.remainingCooldown > 0) {
    return { state, events: [] };
  }

  let board = state.board;
  let phase = state.phase;
  let turnDamageMultiplier = state.turnDamageMultiplier;

  switch (slotConfig.effect.kind) {
    case 'ADD_TIME_MS': {
      if (phase.kind !== 'MOVING' || slotConfig.effect.amountMs <= 0) {
        return { state, events: [] };
      }
      const nextRemaining = phase.remainingMs + slotConfig.effect.amountMs;
      phase = {
        ...phase,
        remainingMs: nextRemaining,
        maxDurationMs: Math.max(phase.maxDurationMs, nextRemaining),
      };
      break;
    }
    case 'REFILL_HOVER': {
      if (phase.kind !== 'MOVING' || phase.hoverGauge >= phase.maxHoverGauge) {
        return { state, events: [] };
      }
      phase = { ...phase, hoverGauge: phase.maxHoverGauge };
      break;
    }
    case 'CONVERT_HELD_COLOR': {
      const target = resolveConvertTarget(state);
      const targetOrb = getOrbAt(board, target);
      if (!targetOrb || targetOrb.color === slotConfig.effect.color) {
        return { state, events: [] };
      }
      board = replaceCellColor(board, target, slotConfig.effect.color);
      if (config.startTimerOnBoardMutation && (phase.kind === 'IDLE' || phase.kind === 'HOLDING')) {
        phase = startMovingPhase(phase.kind === 'HOLDING' ? phase.held : null, config);
      }
      break;
    }
    case 'BOOST_TURN_DAMAGE': {
      if (slotConfig.effect.multiplier <= 1) {
        return { state, events: [] };
      }
      turnDamageMultiplier = state.turnDamageMultiplier * slotConfig.effect.multiplier;
      break;
    }
  }

  const nextSkills = state.skills.map((s) =>
    s.slotIndex === slotIndex ? { ...s, remainingCooldown: slotConfig.cooldownTurns } : s,
  );

  return {
    state: {
      ...state,
      board,
      phase,
      turnDamageMultiplier,
      skills: nextSkills,
    },
    events: [
      {
        type: 'SKILL_ACTIVATED',
        slotIndex: slotConfig.slotIndex,
        keyLabel: slotConfig.keyLabel,
        skillName: slotConfig.name,
      },
      {
        type: 'ENEMY_SPEECH',
        tone: 'alert',
        textKey: 'skill',
      },
    ],
  };
}
