import type { DomainEvent, ShapeTag } from '../../domain/types';
import type { AudioPort } from '../../ports/audio';
import { type TimeStopAudioMode, WebAudioGraph } from './webAudioGraph';

// C major pentatonic scale: C5, D5, E5, G5, A5, C6, D6, E6, G6, A6
const PENTATONIC_HZ: readonly number[] = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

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

  private playShapeLayer(shapes: readonly ShapeTag[]): void {
    for (const tag of shapes) {
      switch (tag) {
        case 'square_3x3':
          this.graph.playNoiseBurst({ duration: 0.14, gain: 0.08, filterHz: 1800, delay: 0.01 });
          this.graph.playTone({
            freq: 880,
            type: 'sawtooth',
            duration: 0.16,
            gain: 0.06,
            delay: 0.02,
          });
          this.graph.playTone({
            freq: 1318.5,
            type: 'triangle',
            duration: 0.24,
            gain: 0.08,
            delay: 0.04,
          });
          break;
        case 'vertical_heal':
          this.graph.playTone({
            freq: 783.99,
            type: 'sine',
            duration: 0.18,
            gain: 0.08,
            slideTo: 1568,
          });
          break;
        case 'cross':
          this.graph.playTone({
            freq: 659.25,
            type: 'triangle',
            duration: 0.22,
            gain: 0.09,
            delay: 0.03,
          });
          this.graph.playTone({
            freq: 987.77,
            type: 'sine',
            duration: 0.25,
            gain: 0.07,
            delay: 0.05,
          });
          break;
        case 'l_shape':
          this.graph.playTone({
            freq: 440,
            type: 'sine',
            duration: 0.16,
            gain: 0.07,
            slideTo: 660,
          });
          break;
        case 'row':
          this.graph.playTone({
            freq: 392,
            type: 'triangle',
            duration: 0.18,
            gain: 0.06,
            slideTo: 784,
          });
          break;
        case 'two_way':
          this.graph.playTone({
            freq: 700,
            type: 'square',
            duration: 0.07,
            gain: 0.035,
            slideTo: 1050,
          });
          break;
      }
    }
  }

  private playComboNote(comboIndex: number): void {
    const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, comboIndex - 1));
    const baseHz = PENTATONIC_HZ[idx] ?? 523.25;
    this.graph.playTone({ freq: baseHz, type: 'triangle', duration: 0.28, gain: 0.16 });
    this.graph.playTone({ freq: baseHz * 2, type: 'sine', duration: 0.14, gain: 0.05 });

    if (comboIndex >= 6) {
      this.graph.playTone({
        freq: baseHz * 1.25,
        type: 'sine',
        duration: 0.34,
        gain: 0.08,
        delay: 0.03,
      });
      this.graph.playTone({
        freq: baseHz * 1.5,
        type: 'triangle',
        duration: 0.36,
        gain: 0.07,
        delay: 0.05,
      });
    }
    if (comboIndex >= 10) {
      this.graph.playTone({ freq: 130.81, type: 'sine', duration: 0.35, gain: 0.14 });
      this.graph.playTone({
        freq: baseHz * 2,
        type: 'triangle',
        duration: 0.42,
        gain: 0.09,
        delay: 0.08,
      });
    }
  }

  handleEvents(events: readonly DomainEvent[]): void {
    if (!this.graph.isReady()) return;

    let playedVoid = false;
    let playedAbsorb = false;

    for (const event of events) {
      switch (event.type) {
        case 'ORB_GRABBED':
          this.graph.playTone({
            freq: 340,
            type: 'sine',
            duration: 0.06,
            gain: 0.06,
            slideTo: 520,
          });
          break;
        case 'ORB_SWAPPED':
          this.graph.playTone({
            freq: 440,
            type: 'triangle',
            duration: 0.045,
            gain: 0.055,
            slideTo: 320,
          });
          break;
        case 'ORB_PAINTED':
          this.graph.playTone({
            freq: 620,
            type: 'sine',
            duration: 0.045,
            gain: 0.04,
            slideTo: 760,
          });
          break;
        case 'ORB_ROTATED_2X2':
          this.graph.playTone({
            freq: 300,
            type: 'triangle',
            duration: 0.06,
            gain: 0.08,
            slideTo: 580,
          });
          this.graph.playTone({
            freq: 620,
            type: 'sine',
            duration: 0.07,
            gain: 0.06,
            delay: 0.05,
            slideTo: 780,
          });
          break;
        case 'LOCK_CRACKED':
          this.graph.playNoiseBurst({ duration: 0.07, gain: 0.075, filterHz: 2400 });
          this.graph.playTone({
            freq: 520,
            type: 'square',
            duration: 0.05,
            gain: 0.04,
            slideTo: 360,
          });
          break;
        case 'LOCK_BROKEN':
          this.graph.playNoiseBurst({ duration: 0.14, gain: 0.11, filterHz: 3200 });
          this.graph.playTone({
            freq: 780,
            type: 'triangle',
            duration: 0.09,
            gain: 0.08,
            slideTo: 1240,
          });
          this.graph.playTone({
            freq: 1180,
            type: 'sine',
            duration: 0.14,
            gain: 0.06,
            delay: 0.04,
          });
          break;
        case 'LOCKS_CLEARED_BY_L':
          this.graph.playNoiseBurst({ duration: 0.16, gain: 0.09, filterHz: 2600 });
          this.graph.playTone({ freq: 659.25, type: 'triangle', duration: 0.16, gain: 0.08 });
          this.graph.playTone({
            freq: 987.77,
            type: 'sine',
            duration: 0.22,
            gain: 0.07,
            delay: 0.05,
          });
          break;
        case 'DARK_CLEANSED_BY_CROSS':
          this.graph.playTone({ freq: 783.99, type: 'sine', duration: 0.18, gain: 0.08 });
          this.graph.playTone({
            freq: 1318.5,
            type: 'triangle',
            duration: 0.24,
            gain: 0.07,
            delay: 0.06,
          });
          break;
        case 'POISON_STEPPED':
          this.graph.playNoiseBurst({ duration: 0.09, gain: 0.06, filterHz: 620 });
          this.graph.playTone({
            freq: 190,
            type: 'sawtooth',
            duration: 0.1,
            gain: 0.06,
            slideTo: 110,
          });
          break;
        case 'HAZARD_CLEANSED':
          this.graph.playTone({
            freq: 700,
            type: 'sine',
            duration: 0.09,
            gain: 0.06,
            slideTo: 1050,
          });
          break;
        case 'ACTION_BLOCKED':
          this.graph.playTone({
            freq: event.reason === 'tape' ? 190 : 240,
            type: 'square',
            duration: 0.06,
            gain: 0.035,
            slideTo: event.reason === 'tape' ? 130 : 180,
          });
          break;
        case 'WIRE_ZAPPED':
          this.graph.playNoiseBurst({
            duration: 0.14,
            gain: 0.12,
            filterHz: 4200,
            filterType: 'highpass',
          });
          this.graph.playTone({
            freq: 880,
            type: 'sawtooth',
            duration: 0.06,
            gain: 0.08,
            slideTo: 220,
          });
          this.graph.playTone({
            freq: 1420,
            type: 'square',
            duration: 0.09,
            gain: 0.045,
            delay: 0.03,
            slideTo: 180,
          });
          break;
        case 'ENEMY_DELAYED':
          this.graph.playTone({
            freq: 660,
            type: 'triangle',
            duration: 0.14,
            gain: 0.08,
            slideTo: 440,
          });
          this.graph.playTone({
            freq: 440,
            type: 'sine',
            duration: 0.2,
            gain: 0.07,
            delay: 0.08,
            slideTo: 330,
          });
          break;
        case 'HAZARD_PAUSED':
          this.graph.playTone({ freq: 523.25, type: 'sine', duration: 0.12, gain: 0.07 });
          this.graph.playTone({
            freq: 783.99,
            type: 'triangle',
            duration: 0.18,
            gain: 0.06,
            delay: 0.06,
          });
          break;
        case 'PHASE_HOVER_CHANGED':
          if (event.active) {
            this.graph.playTone({
              freq: 280,
              type: 'sine',
              duration: 0.12,
              gain: 0.06,
              slideTo: 660,
            });
          }
          break;
        case 'PHASE_LANDED':
          this.graph.playTone({
            freq: 220,
            type: 'triangle',
            duration: 0.09,
            gain: 0.11,
            slideTo: 120,
          });
          break;
        case 'SKILL_ACTIVATED':
          this.graph.playTone({ freq: 523.25, type: 'triangle', duration: 0.12, gain: 0.09 });
          this.graph.playTone({
            freq: 659.25,
            type: 'triangle',
            duration: 0.14,
            gain: 0.09,
            delay: 0.05,
          });
          this.graph.playTone({
            freq: 783.99,
            type: 'sine',
            duration: 0.18,
            gain: 0.09,
            delay: 0.1,
          });
          break;
        case 'TURN_ENDED':
          this.graph.setTimeStopMode('none');
          if (event.cleanFinish && event.bonusRatio > 0) {
            this.graph.playTone({ freq: 880, type: 'sine', duration: 0.16, gain: 0.08 });
            this.graph.playTone({
              freq: 1174.66,
              type: 'sine',
              duration: 0.22,
              gain: 0.08,
              delay: 0.06,
            });
          }
          break;
        case 'COMBO_RESOLVED':
          this.playComboNote(event.comboIndex);
          if (event.cluster.shapes.length > 0) this.playShapeLayer(event.cluster.shapes);
          break;
        case 'ATTACK_PACKET_RESOLVED': {
          // Stagger light projectile impact chime to match 3D Bezier travel time.
          const hitDelay = Math.min(0.6, event.packetIndex * 0.055 + 0.26);
          if (event.packet.outcome === 'voided' && !playedVoid) {
            playedVoid = true;
            this.graph.playTone({
              freq: 210,
              type: 'square',
              duration: 0.1,
              gain: 0.05,
              delay: hitDelay,
              slideTo: 140,
            });
          } else if (event.packet.outcome === 'absorbed' && !playedAbsorb) {
            playedAbsorb = true;
            this.graph.playTone({
              freq: 320,
              type: 'sine',
              duration: 0.18,
              gain: 0.08,
              delay: hitDelay,
              slideTo: 640,
            });
          } else if (event.packet.outcome === 'hit') {
            this.graph.playTone({
              freq: 520 + (event.packetIndex % 4) * 90,
              type: 'triangle',
              duration: 0.06,
              gain: 0.04,
              delay: hitDelay,
              slideTo: 240,
            });
          }
          break;
        }
        case 'FOLLOW_UP_RESOLVED':
          this.graph.playTone({
            freq: 1046.5,
            type: 'sawtooth',
            duration: 0.14,
            gain: 0.06,
            slideTo: 440,
          });
          break;
        case 'SHIELD_GAINED':
          this.graph.playTone({ freq: 587.33, type: 'sine', duration: 0.18, gain: 0.07 });
          break;
        case 'ENEMY_DAMAGED': {
          const punch = Math.min(1.5, 0.9 + event.totalCombos * 0.07);
          this.graph.playNoiseBurst({ duration: 0.11, gain: 0.08 * punch, filterHz: 950 });
          this.graph.playTone({
            freq: 145,
            type: 'sawtooth',
            duration: 0.15,
            gain: 0.09 * punch,
            slideTo: 55,
          });
          break;
        }
        case 'ENEMY_ATTACKED':
          this.graph.playNoiseBurst({ duration: 0.14, gain: 0.09, filterHz: 520 });
          this.graph.playTone({
            freq: 125,
            type: 'sawtooth',
            duration: 0.2,
            gain: 0.11,
            slideTo: 55,
          });
          break;
        case 'LEADER_SLOT_CHANGED':
          this.graph.playTone({
            freq: 587.33,
            type: 'triangle',
            duration: 0.09,
            gain: 0.06,
            slideTo: 783.99,
          });
          break;
        case 'LEADER_EVALUATED':
          if (event.evaluation.triggeredTier === 'full') {
            this.graph.playTone({ freq: 659.25, type: 'triangle', duration: 0.14, gain: 0.07 });
            this.graph.playTone({
              freq: 987.77,
              type: 'sine',
              duration: 0.2,
              gain: 0.06,
              delay: 0.05,
            });
          } else if (event.evaluation.triggeredTier === 'floor') {
            this.graph.playTone({ freq: 523.25, type: 'sine', duration: 0.12, gain: 0.05 });
          }
          break;
        case 'BATTLE_WON':
          this.graph.setTimeStopMode('none');
          this.graph.playNoiseBurst({ duration: 0.2, gain: 0.11, filterHz: 1100 });
          this.graph.playTone({
            freq: 523.25,
            type: 'triangle',
            duration: 0.2,
            gain: 0.12,
            delay: 0.06,
          });
          this.graph.playTone({
            freq: 659.25,
            type: 'triangle',
            duration: 0.2,
            gain: 0.12,
            delay: 0.15,
          });
          this.graph.playTone({
            freq: 783.99,
            type: 'triangle',
            duration: 0.2,
            gain: 0.12,
            delay: 0.24,
          });
          this.graph.playTone({
            freq: 1046.5,
            type: 'sine',
            duration: 0.45,
            gain: 0.14,
            delay: 0.33,
          });
          break;
        case 'BATTLE_LOST':
          this.graph.setTimeStopMode('none');
          this.graph.playTone({
            freq: 330,
            type: 'triangle',
            duration: 0.24,
            gain: 0.11,
            delay: 0,
          });
          this.graph.playTone({
            freq: 261.63,
            type: 'triangle',
            duration: 0.3,
            gain: 0.11,
            delay: 0.18,
          });
          break;
        default:
          break;
      }
    }
  }

  destroy(): void {
    this.graph.destroy();
  }
}
