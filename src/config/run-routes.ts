import type { RunConfig } from '../domain/run/run-types';
import type { EnemyPresetConfig } from '../domain/types';
import { projectRunConfigForDifficulty } from './difficulty';
import { PROVISIONAL_RUN_CONFIG } from './floors';
import { assembleCampaign } from './campaign';
import { engineRoom } from './engine-room';
import { galleryCampaign, galleryZone } from './gallery-campaign';
import type { DifficultyId } from './session-options';
import { type TrialVariant, withTrialOpener } from './trial-openers';

export type RunVariant = TrialVariant | 'gallery' | 'campaign';

export const DEFAULT_RUN_ROUTE = 'campaign';

/** Keep the legacy projection and bookmarks on their original 15-floor dataset. */
export function buildRunRoute(
  variant: RunVariant,
  difficulty: DifficultyId,
  presets: readonly EnemyPresetConfig[],
): RunConfig {
  if (variant === 'campaign') return assembleCampaign(difficulty, galleryZone, engineRoom);
  if (variant === 'gallery') return galleryCampaign(difficulty);
  const legacy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, difficulty, presets);
  return withTrialOpener(legacy, variant, difficulty);
}
