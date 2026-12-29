import type { DomainEvent, ShapeTag } from '../../domain/types';
import type { AudioPort } from '../../ports/audio';

// C major pentatonic scale: C5, D5, E5, G5, A5, C6, D6, E6, G6, A6
const PENTATONIC_HZ: readonly number[] = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

function getAudioContextConstructor(): (new () => AudioContext) | null {
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Web Audio synthesizer adapter delivering distinct rising pentatonic
 * combo melodies, shape accents, and combat gimmick SFX.
 */
export class WebAudioAdapter implements AudioPort {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const Ctor = getAudioContextConstructor();
      if (!Ctor) return;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(options: {
    readonly freq: number;
    readonly type: OscillatorType;
    readonly duration: number;
    readonly gain: number;
    readonly delay?: number;
    readonly slideTo?: number;
  }): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + (options.delay ?? 0);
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
    env.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + options.duration + 0.02);
  }

  private playShapeLayer(shapes: readonly ShapeTag[]): void {
    for (const tag of shapes) {
      switch (tag) {
        case 'square_3x3':
          this.playTone({ freq: 880, type: 'sawtooth', duration: 0.16, gain: 0.06, delay: 0.02 });
          this.playTone({
            freq: 1318.5,
            type: 'triangle',
            duration: 0.24,
            gain: 0.08,
            delay: 0.04,
          });
          break;
        case 'vertical_heal':
          this.playTone({ freq: 783.99, type: 'sine', duration: 0.18, gain: 0.08, slideTo: 1568 });
          break;
        case 'cross':
          this.playTone({
            freq: 659.25,
            type: 'triangle',
            duration: 0.22,
            gain: 0.09,
            delay: 0.03,
          });
          this.playTone({ freq: 987.77, type: 'sine', duration: 0.25, gain: 0.07, delay: 0.05 });
          break;
        case 'l_shape':
          this.playTone({ freq: 440, type: 'sine', duration: 0.16, gain: 0.07, slideTo: 660 });
          break;
        case 'row':
          this.playTone({ freq: 392, type: 'triangle', duration: 0.18, gain: 0.06, slideTo: 784 });
          break;
        case 'two_way':
          this.playTone({ freq: 700, type: 'square', duration: 0.07, gain: 0.035, slideTo: 1050 });
          break;
      }
    }
  }

  private playComboNote(comboIndex: number): void {
    const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, comboIndex - 1));
    const baseHz = PENTATONIC_HZ[idx] ?? 523.25;

    this.playTone({ freq: baseHz, type: 'triangle', duration: 0.28, gain: 0.16 });
    this.playTone({ freq: baseHz * 2, type: 'sine', duration: 0.14, gain: 0.05 });

    if (comboIndex >= 6) {
      this.playTone({
        freq: baseHz * 1.25,
        type: 'sine',
        duration: 0.34,
        gain: 0.08,
        delay: 0.03,
      });
      this.playTone({
        freq: baseHz * 1.5,
        type: 'triangle',
        duration: 0.36,
        gain: 0.07,
        delay: 0.05,
      });
    }

    if (comboIndex >= 10) {
      this.playTone({ freq: 130.81, type: 'sine', duration: 0.35, gain: 0.14 });
      this.playTone({
        freq: baseHz * 2,
        type: 'triangle',
        duration: 0.42,
        gain: 0.09,
        delay: 0.08,
      });
    }
  }

  handleEvents(events: readonly DomainEvent[]): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    let playedVoid = false;
    let playedAbsorb = false;

    for (const event of events) {
      switch (event.type) {
        case 'ORB_GRABBED':
          this.playTone({ freq: 340, type: 'sine', duration: 0.06, gain: 0.06, slideTo: 520 });
          break;
        case 'ORB_SWAPPED':
          this.playTone({
            freq: 440,
            type: 'triangle',
            duration: 0.045,
            gain: 0.055,
            slideTo: 320,
          });
          break;
        case 'ORB_PAINTED':
          this.playTone({ freq: 620, type: 'sine', duration: 0.045, gain: 0.04, slideTo: 760 });
          break;
        case 'ORB_ROTATED_2X2':
          this.playTone({ freq: 300, type: 'triangle', duration: 0.06, gain: 0.08, slideTo: 580 });
          this.playTone({
            freq: 620,
            type: 'sine',
            duration: 0.07,
            gain: 0.06,
            delay: 0.05,
            slideTo: 780,
          });
          break;
        case 'LOCK_CRACKED':
          this.playTone({ freq: 520, type: 'square', duration: 0.05, gain: 0.04, slideTo: 360 });
          break;
        case 'LOCK_BROKEN':
          this.playTone({ freq: 780, type: 'triangle', duration: 0.09, gain: 0.08, slideTo: 1240 });
          this.playTone({ freq: 1180, type: 'sine', duration: 0.14, gain: 0.06, delay: 0.04 });
          break;
        case 'LOCKS_CLEARED_BY_L':
          this.playTone({ freq: 659.25, type: 'triangle', duration: 0.16, gain: 0.08 });
          this.playTone({ freq: 987.77, type: 'sine', duration: 0.22, gain: 0.07, delay: 0.05 });
          break;
        case 'DARK_CLEANSED_BY_CROSS':
          this.playTone({ freq: 783.99, type: 'sine', duration: 0.18, gain: 0.08 });
          this.playTone({
            freq: 1318.5,
            type: 'triangle',
            duration: 0.24,
            gain: 0.07,
            delay: 0.06,
          });
          break;
        case 'POISON_STEPPED':
          this.playTone({ freq: 190, type: 'sawtooth', duration: 0.1, gain: 0.06, slideTo: 110 });
          break;
        case 'HAZARD_CLEANSED':
          this.playTone({ freq: 700, type: 'sine', duration: 0.09, gain: 0.06, slideTo: 1050 });
          break;
        case 'ACTION_BLOCKED':
          this.playTone({
            freq: event.reason === 'tape' ? 190 : 240,
            type: 'square',
            duration: 0.06,
            gain: 0.035,
            slideTo: event.reason === 'tape' ? 130 : 180,
          });
          break;
        case 'WIRE_ZAPPED':
          this.playTone({ freq: 880, type: 'sawtooth', duration: 0.06, gain: 0.08, slideTo: 220 });
          this.playTone({
            freq: 1420,
            type: 'square',
            duration: 0.09,
            gain: 0.045,
            delay: 0.03,
            slideTo: 180,
          });
          break;
        case 'ENEMY_DELAYED':
          this.playTone({ freq: 660, type: 'triangle', duration: 0.14, gain: 0.08, slideTo: 440 });
          this.playTone({
            freq: 440,
            type: 'sine',
            duration: 0.2,
            gain: 0.07,
            delay: 0.08,
            slideTo: 330,
          });
          break;
        case 'HAZARD_PAUSED':
          this.playTone({ freq: 523.25, type: 'sine', duration: 0.12, gain: 0.07 });
          this.playTone({
            freq: 783.99,
            type: 'triangle',
            duration: 0.18,
            gain: 0.06,
            delay: 0.06,
          });
          break;
        case 'PHASE_HOVER_CHANGED':
          if (event.active) {
            this.playTone({ freq: 280, type: 'sine', duration: 0.12, gain: 0.06, slideTo: 660 });
          }
          break;
        case 'PHASE_LANDED':
          this.playTone({ freq: 220, type: 'triangle', duration: 0.09, gain: 0.11, slideTo: 120 });
          break;
        case 'SKILL_ACTIVATED':
          this.playTone({ freq: 523.25, type: 'triangle', duration: 0.12, gain: 0.09 });
          this.playTone({
            freq: 659.25,
            type: 'triangle',
            duration: 0.14,
            gain: 0.09,
            delay: 0.05,
          });
          this.playTone({ freq: 783.99, type: 'sine', duration: 0.18, gain: 0.09, delay: 0.1 });
          break;
        case 'TURN_ENDED':
          if (event.cleanFinish && event.bonusRatio > 0) {
            this.playTone({ freq: 880, type: 'sine', duration: 0.16, gain: 0.08 });
            this.playTone({ freq: 1174.66, type: 'sine', duration: 0.22, gain: 0.08, delay: 0.06 });
          }
          break;
        case 'COMBO_RESOLVED':
          this.playComboNote(event.comboIndex);
          if (event.cluster.shapes.length > 0) {
            this.playShapeLayer(event.cluster.shapes);
          }
          break;
        case 'ATTACK_PACKET_RESOLVED':
          if (event.packet.outcome === 'voided' && !playedVoid) {
            playedVoid = true;
            this.playTone({ freq: 210, type: 'square', duration: 0.1, gain: 0.05, slideTo: 140 });
          } else if (event.packet.outcome === 'absorbed' && !playedAbsorb) {
            playedAbsorb = true;
            this.playTone({ freq: 320, type: 'sine', duration: 0.18, gain: 0.08, slideTo: 640 });
          }
          break;
        case 'FOLLOW_UP_RESOLVED':
          this.playTone({
            freq: 1046.5,
            type: 'sawtooth',
            duration: 0.14,
            gain: 0.06,
            slideTo: 440,
          });
          break;
        case 'SHIELD_GAINED':
          this.playTone({ freq: 587.33, type: 'sine', duration: 0.18, gain: 0.07 });
          break;
        case 'ENEMY_DAMAGED':
          this.playTone({ freq: 150, type: 'sawtooth', duration: 0.14, gain: 0.08, slideTo: 65 });
          break;
        case 'ENEMY_ATTACKED':
          this.playTone({ freq: 125, type: 'sawtooth', duration: 0.2, gain: 0.11, slideTo: 55 });
          break;
        case 'LEADER_SLOT_CHANGED':
          this.playTone({
            freq: 587.33,
            type: 'triangle',
            duration: 0.09,
            gain: 0.06,
            slideTo: 783.99,
          });
          break;
        case 'LEADER_EVALUATED':
          if (event.evaluation.triggeredTier === 'full') {
            this.playTone({ freq: 659.25, type: 'triangle', duration: 0.14, gain: 0.07 });
            this.playTone({
              freq: 987.77,
              type: 'sine',
              duration: 0.2,
              gain: 0.06,
              delay: 0.05,
            });
          } else if (event.evaluation.triggeredTier === 'floor') {
            this.playTone({ freq: 523.25, type: 'sine', duration: 0.12, gain: 0.05 });
          }
          break;
        case 'BATTLE_WON':
          this.playTone({ freq: 523.25, type: 'triangle', duration: 0.2, gain: 0.12, delay: 0 });
          this.playTone({ freq: 659.25, type: 'triangle', duration: 0.2, gain: 0.12, delay: 0.09 });
          this.playTone({ freq: 783.99, type: 'triangle', duration: 0.2, gain: 0.12, delay: 0.18 });
          this.playTone({ freq: 1046.5, type: 'sine', duration: 0.45, gain: 0.14, delay: 0.27 });
          break;
        case 'BATTLE_LOST':
          this.playTone({ freq: 330, type: 'triangle', duration: 0.24, gain: 0.11, delay: 0 });
          this.playTone({ freq: 261.63, type: 'triangle', duration: 0.3, gain: 0.11, delay: 0.18 });
          break;
        default:
          break;
      }
    }
  }

  destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
