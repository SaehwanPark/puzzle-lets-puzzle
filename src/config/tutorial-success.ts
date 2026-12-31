import type { DomainEvent, GameState } from '../domain/types';
import type { TutorialDrillId } from './tutorial';

export function tutorialCounterSucceeded(
  drillId: TutorialDrillId,
  events: readonly DomainEvent[],
  state: GameState,
): boolean {
  if (state.phase.kind === 'VICTORY') return true;

  switch (drillId) {
    case 'lock':
      return events.some((e) => e.type === 'LOCK_BROKEN' || e.type === 'LOCKS_CLEARED_BY_L');
    case 'dark':
      return events.some((e) => e.type === 'DARK_CLEANSED_BY_CROSS');
    case 'cloud':
      return events.some((e) => e.type === 'COMBO_RESOLVED');
    case 'poison':
      return events.some(
        (e) =>
          e.type === 'HAZARD_CLEANSED' ||
          (e.type === 'PHASE_HOVER_CHANGED' && e.active) ||
          (e.type === 'PHASE_LANDED' && e.from !== e.to),
      );
    case 'tape':
    case 'wire':
      return events.some((e) => e.type === 'PHASE_HOVER_CHANGED' && e.active);
    case 'roulette':
      return events.some((e) => e.type === 'ORB_GRABBED' || e.type === 'ORB_SWAPPED');
    case 'combo_absorb':
      return events.some((e) => e.type === 'ENEMY_DAMAGED' && e.amount > 0 && e.totalCombos >= 4);
    case 'damage_void':
      return events.some(
        (e) =>
          (e.type === 'COMBO_RESOLVED' && e.cluster.shapes.includes('square_3x3')) ||
          (e.type === 'ENEMY_DAMAGED' && e.amount > 0),
      );
    case 'attr_absorb':
      return events.some((e) => e.type === 'ENEMY_DAMAGED' && e.amount > 0);
    case 'resolve':
      return events.some(
        (e) => e.type === 'COMBO_RESOLVED' && e.cluster.shapes.includes('vertical_heal'),
      );
    default:
      return false;
  }
}
