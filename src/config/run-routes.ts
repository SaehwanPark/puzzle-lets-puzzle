import type { RunConfig } from '../domain/run/run-types';
import type { EnemyPresetConfig } from '../domain/types';
import { projectRunConfigForDifficulty } from './difficulty';
import { PROVISIONAL_RUN_CONFIG } from './floors';
import { assembleCampaign } from './campaign';
import { balanceSpire } from './balance-spire';
import { quietWaterway } from './quiet-waterway';
import { redFoundry } from './red-foundry';
import { twinOrbit } from './twin-orbit';
import { originSpire } from './origin-spire';
import { waveGate } from './wave-gate';
import { alignmentHall } from './alignment-hall';
import { shadowLibrary } from './shadow-library';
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

const throughFoundry = [galleryZone, engineRoom, balanceSpire, quietWaterway, redFoundry] as const;

/** v0.26.0 used the same five zones but stopped after the foundry. */
export function campaignThroughFoundry(level: DifficultyId) {
  return assembleCampaign(level, ...throughFoundry);
}

const throughLibrary = [...throughFoundry, shadowLibrary] as const;

/** Published v0.27.0, including the original 60F terminal reward. */
export function campaignThroughLibrary(level: DifficultyId) {
  return assembleCampaign(level, ...throughLibrary);
}

const throughOrbit = [...throughLibrary, twinOrbit] as const;

/** Published v0.28.0 route including its terminal at 70F. */
export function campaignThroughOrbit(level: DifficultyId) {
  return assembleCampaign(level, ...throughOrbit);
}

const throughAlignment = [...throughOrbit, alignmentHall] as const;

/** Published v0.29.0 route. The old 80F victory is part of its fingerprint. */
export function campaignThroughAlignment(level: DifficultyId) {
  return assembleCampaign(level, ...throughAlignment);
}

const throughWave = [...throughAlignment, waveGate] as const;

/** v0.30.0 ended with an evolution at 90F. Its terminal marker belongs to the saved route. */
export function campaignThroughWave(level: DifficultyId) {
  return assembleCampaign(level, ...throughWave);
}

export const CURRENT_EDITION = '0.32';
export type CampaignEdition = '0.31' | typeof CURRENT_EDITION;

export function campaignForEdition(level: DifficultyId, edition: CampaignEdition) {
  const summit = originSpire(edition === '0.31' ? 2 : 1);
  return assembleCampaign(level, ...throughWave, summit);
}

/** Keep the legacy projection and bookmarks on their original 15-floor dataset. */
export function buildRunRoute(
  variant: RunVariant,
  difficulty: DifficultyId,
  presets: readonly EnemyPresetConfig[],
): RunConfig {
  if (variant === 'campaign') return campaignForEdition(difficulty, CURRENT_EDITION);
  if (variant === 'gallery') return galleryCampaign(difficulty);
  const legacy = projectRunConfigForDifficulty(PROVISIONAL_RUN_CONFIG, difficulty, presets);
  return withTrialOpener(legacy, variant, difficulty);
}
