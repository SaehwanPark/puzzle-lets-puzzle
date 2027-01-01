import { describe, expect, it } from 'vitest';
import { scaleTurnDurationMs, withMoveTimePercent } from '../src/config/move-time';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { startMovingPhase } from '../src/domain/movement';

describe('move time percent scaling', () => {
  it('defaults to 100% of the 15000ms base and clamps to 50%–400%', () => {
    expect(PROVISIONAL_CONFIG.turnDurationMs).toBe(15000);
    expect(withMoveTimePercent(PROVISIONAL_CONFIG, 100)).toBe(PROVISIONAL_CONFIG);
    expect(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, 100)).toBe(15000);
    expect(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, 50)).toBe(7500);
    expect(scaleTurnDurationMs(PROVISIONAL_CONFIG.turnDurationMs, 400)).toBe(60000);
  });

  it('adds leader and skill bonus time on top of the scaled base', () => {
    const scaled = withMoveTimePercent(PROVISIONAL_CONFIG, 50);
    const phase = startMovingPhase(null, scaled, 500, 1500);
    expect(phase.remainingMs).toBe(7500 + 500 + 1500);
  });
});
