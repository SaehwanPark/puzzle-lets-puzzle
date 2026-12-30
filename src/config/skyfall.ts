import type { ProvisionalConfig } from './types';

/** Player-facing default: skyfall cascades are on, with an option to play without them. */
export const SKYFALL_DEFAULT_ENABLED = true;

export function withSkyfallEnabled(config: ProvisionalConfig, enabled: boolean): ProvisionalConfig {
  if (config.skyfall === enabled) {
    return config;
  }
  return { ...config, skyfall: enabled };
}
