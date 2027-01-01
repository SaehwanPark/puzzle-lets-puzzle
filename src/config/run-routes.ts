import type { RunConfig } from '../domain/run/run-types';
import type { EnemyPresetConfig } from '../domain/types';
import { projectRunConfigForDifficulty } from './difficulty';
import { PROVISIONAL_RUN_CONFIG } from './floors';
import { assembleCampaign } from './campaign';
import { balanceSpire } from './balance-spire';
import { quietWaterway } from './quiet-waterway';
import { redFoundry } from './red-foundry';
import { engineRoom } from './engine-room';
import { galleryCampaign, galleryZone } from './gallery-campaign';
import type { DifficultyId } from './session-options';
import { type TrialVariant, withTrialOpener } from './trial-openers';

export type RunVariant = TrialVariant | 'gallery' | 'campaign';

export const DEFAULT_RUN_ROUTE = 'campaign';

/** Exact v0.23.0 route, for save validation and the historical 20-floor audits only. */
export function campaignThroughEngineRoom(level: DifficultyId) {
  return assembleCampaign(level, galleryZone, engineRoom);
}

/** Exact v0.24.0 route, including the old exit, for release checks. */
export function campaignThroughSpire(level: DifficultyId) {
  return assembleCampaign(level, galleryZone, engineRoom, balanceSpire);
}

/** Whole v0.25.0 route, including the original 40F exit. */
export function campaignThroughWaterway(level: DifficultyId) {
  return assembleCampaign(level, galleryZone, engineRoom, balanceSpire, quietWaterway);
}

/** Keep the legacy projection and bookmarks on their original 15-floor dataset. */
export function buildRunRoute(
  variant: RunVariant,
  difficulty: DifficultyId,
  presets: readonly EnemyPresetConfig[],
): RunConfig {
  if (variant === 'campaign')
    return assembleCampaign(
      difficulty,
      galleryZone,
      engineRoom,
      balanceSpire,
      quietWaterway,
      redFoundry,
    );
  if (variant === 'gallery') return galleryCampaign(difficulty);
  const legacy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, difficulty, presets);
  return withTrialOpener(legacy, variant, difficulty);
}
