import type { DomainEvent, GridCoord } from '../../domain/types';

function cellsDiffer(from: GridCoord, to: GridCoord): boolean {
  return from.row !== to.row || from.col !== to.col;
}

/** Move tick plays only when the held orb actually changes cell. */
export function isOrbMoveCueEvent(event: DomainEvent): boolean {
  if (event.type === 'ORB_SWAPPED' || event.type === 'PHASE_LANDED') {
    return cellsDiffer(event.from, event.to);
  }
  return false;
}

/**
 * Several swaps can land in one pointer handler while AudioContext time is frozen.
 * Keep the first tick and drop the rest so identical slides do not sum.
 */
export function shouldPlayMoveCueAt(lastPlayedAt: number | null, now: number): boolean {
  return lastPlayedAt === null || lastPlayedAt !== now;
}
