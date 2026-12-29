import type { ControlIntent, GrabMode } from '../domain/types';
import type { PointerVisualState } from './renderer';

export interface InputTranslatorPort {
  setGrabMode(mode: GrabMode): void;
  getGrabMode(): GrabMode;
  getPointerVisual(): PointerVisualState;
  destroy(): void;
}

export type IntentListener = (intent: ControlIntent) => void;
