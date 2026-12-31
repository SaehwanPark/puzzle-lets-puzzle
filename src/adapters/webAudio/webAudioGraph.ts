import { shouldPlayMoveCueAt } from './orbMoveCue';

/**
 * Master Web Audio bus with low-pass filter for time-stop muffling,
 * mute gain gate, and reusable white-noise shatter/zap synthesis.
 */
export type TimeStopAudioMode = 'none' | 'drag' | 'slowmo';

export type ToneVoice = 'orb-grab' | 'orb-move' | 'orb-paint';

const LPF_CUTOFF_BY_MODE: Readonly<Record<TimeStopAudioMode, number>> = {
  none: 20000,
  drag: 1750,
  slowmo: 760,
};

const VOICE_RELEASE_SEC = 0.01;

type ActiveVoice = {
  readonly osc: OscillatorNode;
  readonly env: GainNode;
};

function getAudioContextConstructor(): (new () => AudioContext) | null {
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export class WebAudioGraph {
  ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timeStopMode: TimeStopAudioMode = 'none';
  private muted = false;
  private readonly voices = new Map<ToneVoice, ActiveVoice>();
  private lastOrbMoveCueAt: number | null = null;

  unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const Ctor = getAudioContextConstructor();
      if (!Ctor) return;
      const ctx = new Ctor();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = LPF_CUTOFF_BY_MODE[this.timeStopMode];
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.value = 1.0;

      filter.connect(gain);
      gain.connect(ctx.destination);

      this.ctx = ctx;
      this.filter = filter;
      this.masterGain = gain;
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.02);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setTimeStopMode(mode: TimeStopAudioMode): void {
    if (this.timeStopMode === mode) return;
    this.timeStopMode = mode;
    if (!this.filter || !this.ctx) return;
    const now = this.ctx.currentTime;
    const target = LPF_CUTOFF_BY_MODE[mode];
    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.setTargetAtTime(target, now, mode === 'none' ? 0.1 : 0.06);
  }

  isReady(): boolean {
    return !this.muted && this.ctx !== null && this.filter !== null && this.ctx.state === 'running';
  }

  /** One move tick per audio timestamp; later cells retrigger the same voice. */
  claimOrbMoveCue(): boolean {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    if (!shouldPlayMoveCueAt(this.lastOrbMoveCueAt, now)) return false;
    this.lastOrbMoveCueAt = now;
    return true;
  }

  releaseVoice(voice: ToneVoice): void {
    if (!this.ctx) return;
    this.stopVoice(voice, this.ctx.currentTime);
  }

  playTone(options: {
    readonly freq: number;
    readonly type: OscillatorType;
    readonly duration: number;
    readonly gain: number;
    readonly delay?: number;
    readonly slideTo?: number;
    readonly voice?: ToneVoice;
  }): void {
    if (!this.isReady() || !this.ctx || !this.filter) return;
    const now = this.ctx.currentTime + (options.delay ?? 0);
    if (options.voice !== undefined) {
      this.stopVoice(options.voice, now);
    }
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = options.type;
    osc.frequency.setValueAtTime(options.freq, now);
    if (options.slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, options.slideTo),
        now + options.duration,
      );
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(options.gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    osc.connect(env);
    env.connect(this.filter);
    osc.start(now);
    osc.stop(now + options.duration + 0.02);

    if (options.voice !== undefined) {
      const voice = options.voice;
      this.voices.set(voice, { osc, env });
      osc.onended = () => {
        const active = this.voices.get(voice);
        if (active?.osc === osc) this.voices.delete(voice);
      };
    }
  }

  private stopVoice(voice: ToneVoice, now: number): void {
    const active = this.voices.get(voice);
    if (!active) return;
    this.voices.delete(voice);
    try {
      active.env.gain.cancelScheduledValues(now);
      active.env.gain.setValueAtTime(Math.max(active.env.gain.value, 0.0001), now);
      active.env.gain.linearRampToValueAtTime(0.0001, now + VOICE_RELEASE_SEC);
      active.osc.stop(now + VOICE_RELEASE_SEC + 0.005);
    } catch {
      // The oscillator may already have stopped at the end of its envelope.
    }
  }

  playNoiseBurst(options: {
    readonly duration: number;
    readonly gain: number;
    readonly filterHz: number;
    readonly filterType?: BiquadFilterType;
    readonly delay?: number;
  }): void {
    if (!this.isReady() || !this.ctx || !this.filter || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + (options.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bpf = this.ctx.createBiquadFilter();
    bpf.type = options.filterType ?? 'bandpass';
    bpf.frequency.setValueAtTime(options.filterHz, now);
    bpf.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(options.gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    src.connect(bpf);
    bpf.connect(env);
    env.connect(this.filter);
    src.start(now);
    src.stop(now + options.duration + 0.02);
  }

  destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.filter = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      this.voices.clear();
      this.lastOrbMoveCueAt = null;
    }
  }
}
