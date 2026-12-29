import type { DomainEvent } from '../../domain/types';
import type { AudioPort } from '../../ports/audio';
import { dispatchAudioEvent } from './webAudioCues';
import { type TimeStopAudioMode, WebAudioGraph } from './webAudioGraph';

/**
 * Web Audio synthesizer adapter delivering pentatonic combo melodies,
 * shape accents, time-stop low-pass filtering, and 3D shatter/impact SFX.
 */
export class WebAudioAdapter implements AudioPort {
  private readonly graph = new WebAudioGraph();

  unlock(): void {
    this.graph.unlock();
  }

  setMuted(muted: boolean): void {
    this.graph.setMuted(muted);
  }

  isMuted(): boolean {
    return this.graph.isMuted();
  }

  setTimeStopState(mode: TimeStopAudioMode): void {
    this.graph.setTimeStopMode(mode);
  }

  handleEvents(events: readonly DomainEvent[]): void {
    if (!this.graph.isReady()) return;
    const flags = { playedVoid: false, playedAbsorb: false };
    for (const event of events) {
      dispatchAudioEvent(this.graph, event, flags);
    }
  }

  destroy(): void {
    this.graph.destroy();
  }
}
