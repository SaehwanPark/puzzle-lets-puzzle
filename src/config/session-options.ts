import type { BoardDimensions } from '../domain/types';
import type { ProvisionalConfig } from './types';

export const DIFFICULTY_IDS = ['easy', 'normal', 'hard'] as const;
export const BOARD_PRESET_IDS = ['5x6', '6x7'] as const;
export type DifficultyId = (typeof DIFFICULTY_IDS)[number];
export type BoardPresetId = (typeof BOARD_PRESET_IDS)[number];

export const DEFAULT_DIFFICULTY: DifficultyId = 'hard';
export const DEFAULT_BOARD_PRESET: BoardPresetId = '5x6';

export const BOARD_PRESETS: Readonly<Record<BoardPresetId, BoardDimensions>> = {
  '5x6': { rows: 5, cols: 6 },
  '6x7': { rows: 6, cols: 7 },
};

export const DIFFICULTY_LABELS: Readonly<Record<DifficultyId, string>> = {
  easy: '쉬움',
  normal: '보통',
  hard: '어려움',
};

export const BOARD_PRESET_LABELS: Readonly<Record<BoardPresetId, string>> = {
  '5x6': '5×6',
  '6x7': '6×7',
};

export function withBoardPreset(
  config: ProvisionalConfig,
  preset: BoardPresetId,
): ProvisionalConfig {
  const board = BOARD_PRESETS[preset];
  if (config.board.rows === board.rows && config.board.cols === board.cols) {
    return config;
  }
  return { ...config, board };
}

/** Tutorial drills use a longer base timer so the counter can be practiced without sprint pressure. */
export const TUTORIAL_MOVE_TIME_MULTIPLIER = 2;

export function withTutorialMoveTime(config: ProvisionalConfig): ProvisionalConfig {
  const turnDurationMs = Math.round(config.turnDurationMs * TUTORIAL_MOVE_TIME_MULTIPLIER);
  if (turnDurationMs === config.turnDurationMs) {
    return config;
  }
  return { ...config, turnDurationMs };
}
