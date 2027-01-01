import type { DomainEvent } from '../domain/types';

export const PROJECTILE_SECONDS = 0.3;
export const launchDelay = (attackIndex: number) => attackIndex * 0.055;

/** Shares launch together. A member reacts at its own last impact, victory after all of them. */
export function impactSchedule(events: readonly DomainEvent[]) {
  const byTarget = new Map<string, number>();
  let last = 0;
  for (const event of events) {
    if (event.type === 'ATTACK_PACKET_RESOLVED') {
      last = launchDelay(event.packet.attackIndex) + PROJECTILE_SECONDS;
      byTarget.set(event.packet.targetId, last);
    } else if (event.type === 'FOLLOW_UP_RESOLVED') {
      byTarget.set(event.enemyId, last);
    }
  }
  return { last, byTarget };
}
