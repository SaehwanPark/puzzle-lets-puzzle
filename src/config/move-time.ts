import type { ProvisionalConfig } from './types';

/** Player-facing scale of the provisional base move time. 100% keeps `turnDurationMs` unchanged. */
export const MOVE_TIME_PERCENT_MIN = 50;
export const MOVE_TIME_PERCENT_MAX = 400;
export const MOVE_TIME_PERCENT_DEFAULT = 100;
export const MOVE_TIME_PERCENT_STEP = 5;

export function clampMoveTimePercent(value: number): number {
  if (!Number.isFinite(value)) {
    return MOVE_TIME_PERCENT_DEFAULT;
  }
  const stepped = Math.round(value / MOVE_TIME_PERCENT_STEP) * MOVE_TIME_PERCENT_STEP;
  return Math.min(MOVE_TIME_PERCENT_MAX, Math.max(MOVE_TIME_PERCENT_MIN, stepped));
}

export function scaleTurnDurationMs(baseMs: number, percent: number): number {
  return Math.round((baseMs * clampMoveTimePercent(percent)) / 100);
}

/**
 * Returns a config whose `turnDurationMs` is the scaled base.
 * Leader/skill bonus milliseconds stay additive on top of this value.
 * At 100% the original config object is reused so simulations and default play stay identical.
 */
export function withMoveTimePercent(config: ProvisionalConfig, percent: number): ProvisionalConfig {
  const turnDurationMs = scaleTurnDurationMs(config.turnDurationMs, percent);
  if (turnDurationMs === config.turnDurationMs) {
    return config;
  }
  return { ...config, turnDurationMs };
}

export function formatMoveTimeSeconds(durationMs: number): string {
  const seconds = durationMs / 1000;
  return Number.isInteger(seconds) ? `${seconds}초` : `${seconds.toFixed(1)}초`;
}
