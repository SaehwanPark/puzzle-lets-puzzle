import { describe, expect, it } from 'vitest';
import {
  MOVE_TIME_PERCENT_DEFAULT,
  MOVE_TIME_PERCENT_MAX,
  MOVE_TIME_PERCENT_MIN,
  clampMoveTimePercent,
  scaleTurnDurationMs,
  withMoveTimePercent,
} from '../src/config/move-time';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { startMovingPhase } from '../src/domain/movement';
import { createInitialState, reduce } from '../src/domain/reducer';

describe('move time percent scaling', () => {
  it('keeps the provisional base at 8000ms and defaults to 100%', () => {
    expect(PROVISIONAL_CONFIG.turnDurationMs).toBe(8000);
    expect(MOVE_TIME_PERCENT_DEFAULT).toBe(100);
    expect(MOVE_TIME_PERCENT_MIN).toBe(50);
    expect(MOVE_TIME_PERCENT_MAX).toBe(400);
    expect(withMoveTimePercent(PROVISIONAL_CONFIG, 100)).toBe(PROVISIONAL_CONFIG);
    expect(scaleTurnDurationMs(8000, 100)).toBe(8000);
  });

  it('maps 50% to 4s and 400% to 32s', () => {
    expect(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, 50)).toBe(4000);
    expect(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, 400)).toBe(32000);
    expect(clampMoveTimePercent(12)).toBe(50);
    expect(clampMoveTimePercent(999)).toBe(400);
    expect(clampMoveTimePercent(Number.NaN)).toBe(100);
  });

  it('adds leader and pending bonus time on top of the scaled base', () => {
    const scaled = withMoveTimePercent(PROVISIONAL_CONFIG, 50);
    const phase = startMovingPhase(null, scaled, 500, 1500);
    expect(phase.remainingMs).toBe(4000 + 500 + 1500);
    expect(phase.maxDurationMs).toBe(6000);
  });

  it('uses the scaled base when a turn actually starts moving', () => {
    const scaled = withMoveTimePercent(PROVISIONAL_CONFIG, 200);
    const start = createInitialState(scaled, 30, 'basic', 'default', 0);
    const holding = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      scaled,
    ).state;
    const moving = reduce(
      holding,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      scaled,
    ).state;

    expect(moving.phase.kind).toBe('MOVING');
    if (moving.phase.kind === 'MOVING') {
      expect(moving.phase.remainingMs).toBe(16000);
      expect(moving.phase.maxDurationMs).toBe(16000);
    }
  });
});
