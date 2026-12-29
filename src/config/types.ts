import type { GameConfig, GrabMode } from '../domain/types';
import type { BalanceThresholds } from '../sim/types';

export interface KeyBindings {
  readonly diagonalLock: string;
  readonly phaseHover: string;
  readonly rotate: string;
  readonly skills: readonly [string, string, string, string];
}

export interface ProvisionalConfig extends GameConfig {
  readonly defaultSeed: number;
  readonly balanceSeeds: readonly number[];
  readonly defaultGrabMode: GrabMode;
  readonly keyBindings: KeyBindings;
  readonly balanceThresholds: BalanceThresholds;
}
