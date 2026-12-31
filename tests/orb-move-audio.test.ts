import { describe, expect, it } from 'vitest';
import { isOrbMoveCueEvent, shouldPlayMoveCueAt } from '../src/adapters/webAudio/orbMoveCue';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { createInitialState, reduce } from '../src/domain/reducer';

describe('orb move audio gate', () => {
  it('plays a move cue only when the orb changes cell', () => {
    expect(
      isOrbMoveCueEvent({
        type: 'ORB_SWAPPED',
        from: { row: 1, col: 1 },
        to: { row: 1, col: 2 },
      }),
    ).toBe(true);
    expect(
      isOrbMoveCueEvent({
        type: 'ORB_SWAPPED',
        from: { row: 1, col: 1 },
        to: { row: 1, col: 1 },
      }),
    ).toBe(false);
    expect(
      isOrbMoveCueEvent({
        type: 'PHASE_LANDED',
        from: { row: 0, col: 0 },
        to: { row: 0, col: 2 },
      }),
    ).toBe(true);
    expect(
      isOrbMoveCueEvent({
        type: 'PHASE_LANDED',
        from: { row: 2, col: 2 },
        to: { row: 2, col: 2 },
      }),
    ).toBe(false);
    expect(isOrbMoveCueEvent({ type: 'ORB_GRABBED', at: { row: 0, col: 0 } })).toBe(false);
    expect(
      isOrbMoveCueEvent({
        type: 'PHASE_HOVER_CHANGED',
        active: true,
        at: { row: 0, col: 0 },
      }),
    ).toBe(false);
  });

  it('keeps only the first move cue when several swaps share one audio timestamp', () => {
    expect(shouldPlayMoveCueAt(null, 1.25)).toBe(true);
    expect(shouldPlayMoveCueAt(1.25, 1.25)).toBe(false);
    expect(shouldPlayMoveCueAt(1.25, 1.266)).toBe(true);
  });

  it('does not emit a swap when the held orb stays on its cell or is released unmoved', () => {
    const initial = createInitialState(PROVISIONAL_CONFIG, 11);
    const grabbed = reduce(
      initial,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    expect(grabbed.events).toEqual([{ type: 'ORB_GRABBED', at: { row: 1, col: 1 } }]);

    const sameCell = reduce(
      grabbed.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 1 },
        diagonalLock: false,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(sameCell.events).toEqual([]);
    expect(sameCell.state.board).toEqual(grabbed.state.board);

    const released = reduce(
      grabbed.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 1, col: 1 } },
      PROVISIONAL_CONFIG,
    );
    expect(released.events).toEqual([]);
    expect(released.state.phase.kind).toBe('IDLE');

    const blockedOrtho = reduce(
      grabbed.state,
      {
        type: 'MOVE_CURSOR',
        at: { row: 1, col: 2 },
        diagonalLock: true,
        phaseHover: false,
      },
      PROVISIONAL_CONFIG,
    );
    expect(blockedOrtho.events).toEqual([]);
  });
});
