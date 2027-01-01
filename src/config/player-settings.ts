import type { GrabMode } from '../domain/types';
import {
  DEFAULT_INPUT_STABILITY,
  clampInputStability,
  type InputStabilitySettings,
} from './input-stability';
import { MOVE_TIME_PERCENT_DEFAULT, clampMoveTimePercent, withMoveTimePercent } from './move-time';
import { PROVISIONAL_CONFIG } from './rules';
import {
  DEFAULT_BOARD_PRESET,
  DEFAULT_DIFFICULTY,
  withBoardPreset,
  type BoardPresetId,
  type DifficultyId,
} from './session-options';
import { SKYFALL_DEFAULT_ENABLED, withSkyfallEnabled } from './skyfall';

export interface PlayerSettings {
  readonly difficulty: DifficultyId;
  readonly boardPreset: BoardPresetId;
  readonly grabMode: GrabMode;
  readonly moveTimePercent: number;
  readonly skyfallEnabled: boolean;
  readonly inputStability: InputStabilitySettings;
  readonly muted: boolean;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  difficulty: DEFAULT_DIFFICULTY,
  boardPreset: DEFAULT_BOARD_PRESET,
  grabMode: PROVISIONAL_CONFIG.defaultGrabMode,
  moveTimePercent: MOVE_TIME_PERCENT_DEFAULT,
  skyfallEnabled: SKYFALL_DEFAULT_ENABLED,
  inputStability: DEFAULT_INPUT_STABILITY,
  muted: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** A corrupt slider must not silently select an extreme or discard its valid siblings. */
export function validateSettings(raw: unknown): PlayerSettings {
  const defaults = DEFAULT_PLAYER_SETTINGS;
  if (!isRecord(raw)) return defaults;
  const {
    difficulty,
    boardPreset,
    grabMode,
    moveTimePercent,
    skyfallEnabled,
    inputStability,
    muted,
  } = raw;
  function ratio(key: keyof InputStabilitySettings): number {
    const value = isRecord(inputStability) ? inputStability[key] : undefined;
    return typeof value === 'number' && clampInputStability({ [key]: value })[key] === value
      ? value
      : defaults.inputStability[key];
  }
  return {
    difficulty:
      difficulty === 'easy' || difficulty === 'normal' || difficulty === 'hard'
        ? difficulty
        : defaults.difficulty,
    boardPreset:
      boardPreset === '5x6' || boardPreset === '6x7' ? boardPreset : defaults.boardPreset,
    grabMode: grabMode === 'toggle' || grabMode === 'hold' ? grabMode : defaults.grabMode,
    moveTimePercent:
      typeof moveTimePercent === 'number' &&
      clampMoveTimePercent(moveTimePercent) === moveTimePercent
        ? moveTimePercent
        : defaults.moveTimePercent,
    skyfallEnabled: typeof skyfallEnabled === 'boolean' ? skyfallEnabled : defaults.skyfallEnabled,
    inputStability: {
      axisStepRatio: ratio('axisStepRatio'),
      reverseHysteresisRatio: ratio('reverseHysteresisRatio'),
      axisSwitchHysteresisRatio: ratio('axisSwitchHysteresisRatio'),
    },
    muted: typeof muted === 'boolean' ? muted : defaults.muted,
  };
}

/** Only the replay uses the legacy difficulty and board, including after a restart. */
export function sessionSettings(
  player: PlayerSettings,
  source: 'player' | 'bookmark',
): PlayerSettings {
  return source === 'bookmark' ? { ...player, difficulty: 'hard', boardPreset: '5x6' } : player;
}

export function gameplayForSettings(settings: PlayerSettings) {
  const timed = withMoveTimePercent(PROVISIONAL_CONFIG, settings.moveTimePercent);
  const board = withBoardPreset(
    withSkyfallEnabled(timed, settings.skyfallEnabled),
    settings.boardPreset,
  );
  return { ...board, defaultGrabMode: settings.grabMode };
}
