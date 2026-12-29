import type { DomainEvent } from '../domain/types';

export interface AudioPort {
  unlock(): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  handleEvents(events: readonly DomainEvent[]): void;
  destroy(): void;
}
