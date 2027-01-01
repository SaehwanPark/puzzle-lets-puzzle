import type { DomainEvent, ShapeTag } from '../../domain/types';
import { launchDelay } from '../strike-timing';
import { isOrbMoveCueEvent } from './orbMoveCue';
import type { ToneVoice, WebAudioGraph } from './webAudioGraph';

// C major pentatonic scale: C5, D5, E5, G5, A5, C6, D6, E6, G6, A6
const PENTATONIC_HZ: readonly number[] = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

function tone(
  g: WebAudioGraph,
  freq: number,
  type: OscillatorType,
  duration: number,
  gain: number,
  delay = 0,
  slideTo?: number,
  voice?: ToneVoice,
): void {
  if (slideTo === undefined && voice === undefined) {
    g.playTone({ freq, type, duration, gain, delay });
    return;
  }
  if (slideTo === undefined && voice !== undefined) {
    g.playTone({ freq, type, duration, gain, delay, voice });
    return;
  }
  if (slideTo !== undefined && voice === undefined) {
    g.playTone({ freq, type, duration, gain, delay, slideTo });
    return;
  }
  if (slideTo !== undefined && voice !== undefined) {
    g.playTone({ freq, type, duration, gain, delay, slideTo, voice });
  }
}

export function playShapeLayer(g: WebAudioGraph, shapes: readonly ShapeTag[]): void {
  for (const tag of shapes) {
    switch (tag) {
      case 'square_3x3':
        g.playNoiseBurst({ duration: 0.14, gain: 0.08, filterHz: 1800, delay: 0.01 });
        tone(g, 880, 'sawtooth', 0.16, 0.06, 0.02);
        tone(g, 1318.5, 'triangle', 0.24, 0.08, 0.04);
        break;
      case 'vertical_heal':
        tone(g, 783.99, 'sine', 0.18, 0.08, 0, 1568);
        break;
      case 'cross':
        tone(g, 659.25, 'triangle', 0.22, 0.09, 0.03);
        tone(g, 987.77, 'sine', 0.25, 0.07, 0.05);
        break;
      case 'l_shape':
        tone(g, 440, 'sine', 0.16, 0.07, 0, 660);
        break;
      case 'row':
        tone(g, 392, 'triangle', 0.18, 0.06, 0, 784);
        break;
      case 'two_way':
        tone(g, 700, 'square', 0.07, 0.035, 0, 1050);
        break;
    }
  }
}

export function playComboNote(g: WebAudioGraph, comboIndex: number): void {
  const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, comboIndex - 1));
  const baseHz = PENTATONIC_HZ[idx] ?? 523.25;
  tone(g, baseHz, 'triangle', 0.28, 0.16);
  tone(g, baseHz * 2, 'sine', 0.14, 0.05);
  if (comboIndex >= 6) {
    tone(g, baseHz * 1.25, 'sine', 0.34, 0.08, 0.03);
    tone(g, baseHz * 1.5, 'triangle', 0.36, 0.07, 0.05);
  }
  if (comboIndex >= 10) {
    tone(g, 130.81, 'sine', 0.35, 0.14);
    tone(g, baseHz * 2, 'triangle', 0.42, 0.09, 0.08);
  }
}

export function dispatchAudioEvent(
  g: WebAudioGraph,
  event: DomainEvent,
  flags: { playedVoid: boolean; playedAbsorb: boolean; lastHitIndex?: number },
): void {
  switch (event.type) {
    case 'ORB_GRABBED':
      tone(g, 340, 'sine', 0.06, 0.06, 0, 520, 'orb-grab');
      break;
    case 'ORB_SWAPPED':
      if (!isOrbMoveCueEvent(event)) break;
      g.releaseVoice('orb-grab');
      if (!g.claimOrbMoveCue()) break;
      tone(g, 440, 'triangle', 0.045, 0.055, 0, 320, 'orb-move');
      break;
    case 'ORB_PAINTED':
      tone(g, 620, 'sine', 0.045, 0.04, 0, 760, 'orb-paint');
      break;
    case 'ORB_ROTATED_2X2':
      tone(g, 300, 'triangle', 0.06, 0.08, 0, 580);
      tone(g, 620, 'sine', 0.07, 0.06, 0.05, 780);
      break;
    case 'LOCK_CRACKED':
      g.playNoiseBurst({ duration: 0.07, gain: 0.075, filterHz: 2400 });
      tone(g, 520, 'square', 0.05, 0.04, 0, 360);
      break;
    case 'LOCK_BROKEN':
      g.playNoiseBurst({ duration: 0.14, gain: 0.11, filterHz: 3200 });
      tone(g, 780, 'triangle', 0.09, 0.08, 0, 1240);
      tone(g, 1180, 'sine', 0.14, 0.06, 0.04);
      break;
    case 'LOCKS_CLEARED_BY_L':
      g.playNoiseBurst({ duration: 0.16, gain: 0.09, filterHz: 2600 });
      tone(g, 659.25, 'triangle', 0.16, 0.08);
      tone(g, 987.77, 'sine', 0.22, 0.07, 0.05);
      break;
    case 'DARK_CLEANSED_BY_CROSS':
      tone(g, 783.99, 'sine', 0.18, 0.08);
      tone(g, 1318.5, 'triangle', 0.24, 0.07, 0.06);
      break;
    case 'POISON_STEPPED':
      g.playNoiseBurst({ duration: 0.09, gain: 0.06, filterHz: 620 });
      tone(g, 190, 'sawtooth', 0.1, 0.06, 0, 110);
      break;
    case 'HAZARD_CLEANSED':
      tone(g, 700, 'sine', 0.09, 0.06, 0, 1050);
      break;
    case 'ACTION_BLOCKED': {
      const isTape = event.reason === 'tape';
      tone(g, isTape ? 190 : 240, 'square', 0.06, 0.035, 0, isTape ? 130 : 180);
      break;
    }
    case 'WIRE_ZAPPED':
      g.playNoiseBurst({ duration: 0.14, gain: 0.12, filterHz: 4200, filterType: 'highpass' });
      tone(g, 880, 'sawtooth', 0.06, 0.08, 0, 220);
      tone(g, 1420, 'square', 0.09, 0.045, 0.03, 180);
      break;
    case 'ENEMY_DELAYED':
      tone(g, 660, 'triangle', 0.14, 0.08, 0, 440);
      tone(g, 440, 'sine', 0.2, 0.07, 0.08, 330);
      break;
    case 'HAZARD_PAUSED':
      tone(g, 523.25, 'sine', 0.12, 0.07);
      tone(g, 783.99, 'triangle', 0.18, 0.06, 0.06);
      break;
    case 'PHASE_HOVER_CHANGED':
      if (event.active) tone(g, 280, 'sine', 0.12, 0.06, 0, 660);
      break;
    case 'PHASE_LANDED':
      if (!isOrbMoveCueEvent(event)) break;
      if (!g.claimOrbMoveCue()) break;
      tone(g, 220, 'triangle', 0.09, 0.11, 0, 120, 'orb-move');
      break;
    case 'SKILL_ACTIVATED':
      tone(g, 523.25, 'triangle', 0.12, 0.09);
      tone(g, 659.25, 'triangle', 0.14, 0.09, 0.05);
      tone(g, 783.99, 'sine', 0.18, 0.09, 0.1);
      break;
    case 'TURN_ENDED':
      g.setTimeStopMode('none');
      if (event.cleanFinish && event.bonusRatio > 0) {
        tone(g, 880, 'sine', 0.16, 0.08);
        tone(g, 1174.66, 'sine', 0.22, 0.08, 0.06);
      }
      break;
    case 'COMBO_RESOLVED':
      playComboNote(g, event.comboIndex);
      if (event.cluster.shapes.length > 0) playShapeLayer(g, event.cluster.shapes);
      break;
    case 'COUNTUP_FINALE':
      if (event.leaderEval.triggeredTier === 'full') {
        tone(g, 523.25, 'triangle', 0.16, 0.09);
        tone(g, 783.99, 'triangle', 0.18, 0.09, 0.06);
        tone(g, 1046.5, 'sine', 0.26, 0.1, 0.12);
      } else if (event.leaderEval.triggeredTier === 'floor') {
        tone(g, 440, 'triangle', 0.14, 0.07);
        tone(g, 659.25, 'sine', 0.2, 0.07, 0.06);
      } else {
        tone(g, 392, 'sine', 0.12, 0.05);
      }
      break;
    case 'ATTACK_PACKET_RESOLVED': {
      // Stagger light projectile impact chime to match 3D Bezier travel time.
      const { attackIndex } = event.packet;
      const hitDelay = Math.min(0.6, launchDelay(attackIndex) + 0.26);
      if (event.packet.outcome === 'voided' && !flags.playedVoid) {
        flags.playedVoid = true;
        tone(g, 210, 'square', 0.1, 0.05, hitDelay, 140);
      } else if (event.packet.outcome === 'absorbed' && !flags.playedAbsorb) {
        flags.playedAbsorb = true;
        tone(g, 320, 'sine', 0.18, 0.08, hitDelay, 640);
      } else if (event.packet.outcome === 'hit' && flags.lastHitIndex !== attackIndex) {
        flags.lastHitIndex = attackIndex;
        tone(g, 520 + (attackIndex % 4) * 90, 'triangle', 0.06, 0.04, hitDelay, 240);
      }
      break;
    }
    case 'FOLLOW_UP_RESOLVED':
      tone(g, 1046.5, 'sawtooth', 0.14, 0.06, 0, 440);
      break;
    case 'SHIELD_GAINED':
      tone(g, 587.33, 'sine', 0.18, 0.07);
      break;
    case 'ENEMY_DAMAGED': {
      const punch = Math.min(1.5, 0.9 + event.totalCombos * 0.07);
      g.playNoiseBurst({ duration: 0.11, gain: 0.08 * punch, filterHz: 950 });
      tone(g, 145, 'sawtooth', 0.15, 0.09 * punch, 0, 55);
      break;
    }
    case 'ENEMY_ATTACKED':
      if (event.action === 'heavy') {
        g.playNoiseBurst({ duration: 0.28, gain: 0.09, filterHz: 330 });
        tone(g, 105, 'sawtooth', 0.32, 0.11, 0, 38);
        break;
      }
      g.playNoiseBurst({ duration: 0.14, gain: 0.09, filterHz: 520 });
      tone(g, 125, 'sawtooth', 0.2, 0.11, 0, 55);
      // Only an A-cycle normal hit announces the start of a charge.
      if (event.action === 'normal') tone(g, 155, 'triangle', 0.35, 0.06, 0.15, 480);
      break;
    case 'LEADER_SLOT_CHANGED':
      tone(g, 587.33, 'triangle', 0.09, 0.06, 0, 783.99);
      break;
    case 'LEADER_EVALUATED':
      if (event.evaluation.triggeredTier === 'full') {
        tone(g, 659.25, 'triangle', 0.14, 0.07);
        tone(g, 987.77, 'sine', 0.2, 0.06, 0.05);
      } else if (event.evaluation.triggeredTier === 'floor') {
        tone(g, 523.25, 'sine', 0.12, 0.05);
      }
      break;
    case 'BATTLE_WON':
      g.setTimeStopMode('none');
      g.playNoiseBurst({ duration: 0.2, gain: 0.11, filterHz: 1100 });
      tone(g, 523.25, 'triangle', 0.2, 0.12, 0.06);
      tone(g, 659.25, 'triangle', 0.2, 0.12, 0.15);
      tone(g, 783.99, 'triangle', 0.2, 0.12, 0.24);
      tone(g, 1046.5, 'sine', 0.45, 0.14, 0.33);
      break;
    case 'BATTLE_LOST':
      g.setTimeStopMode('none');
      tone(g, 330, 'triangle', 0.24, 0.11, 0);
      tone(g, 261.63, 'triangle', 0.3, 0.11, 0.18);
      break;
    default:
      break;
  }
}
