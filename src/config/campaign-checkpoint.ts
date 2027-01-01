import { version } from '../../package.json';
import { readZoneScout } from '../domain/run/run-checkpoint';
import type { RunConfig, RunState } from '../domain/run/run-types';
import { campaignRules, validateSettings, type CampaignRules } from './player-settings';
import { PROVISIONAL_CONFIG } from './rules';
import { buildRunRoute, campaignThroughEngineRoom, DEFAULT_RUN_ROUTE } from './run-routes';

const SCHEMA = 1;

// Captured on b9b60f2 before extending the campaign. Rebuilding that route from
// today's zone definitions must reproduce its complete configuration, including units.
const THROUGH_ENGINE = { easy: 1500470170, normal: 4711174, hard: 1264968515 };

export type SavedCampaign = {
  readonly kind: 'ready';
  readonly state: RunState;
  readonly rules: CampaignRules;
  readonly zone: string;
  readonly floor: number;
};

export type CheckpointRead = SavedCampaign | { readonly kind: 'invalid' | 'incompatible' };

// A small accidental-change check, not authentication. The release version gates
// code changes. Also detect edits to the route or rules within the same version.
function checksum(data: unknown) {
  const text = JSON.stringify(data);
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

export function encodeCheckpoint(
  state: RunState,
  rules: CampaignRules,
  run: RunConfig,
  saveId: string,
): string {
  const data = {
    schema: SCHEMA,
    version,
    route: DEFAULT_RUN_ROUTE,
    saveId,
    config: checksum([PROVISIONAL_CONFIG, run]),
    floorId: run.floors[state.floorIndex]?.id,
    rules: campaignRules(rules),
    scout: { ...state, roster: state.roster.map((u) => u.id) },
  };
  return JSON.stringify({ ...data, check: checksum(data) });
}

export function decodeCheckpoint(text: string): CheckpointRead {
  try {
    return validateCheckpoint(JSON.parse(text));
  } catch {
    return { kind: 'invalid' };
  }
}

function validateCheckpoint(raw: unknown): CheckpointRead {
  const invalid = { kind: 'invalid' } as const;
  if (
    raw === null ||
    typeof raw !== 'object' ||
    !('schema' in raw) ||
    !('version' in raw) ||
    !('route' in raw)
  )
    return invalid;
  const fromEngine = version === '0.24.0' && raw.version === '0.23.0';
  if (
    raw.schema !== SCHEMA ||
    (raw.version !== version && !fromEngine) ||
    raw.route !== DEFAULT_RUN_ROUTE
  )
    return { kind: 'incompatible' };
  if (
    !('rules' in raw) ||
    !('scout' in raw) ||
    !('config' in raw) ||
    !('saveId' in raw) ||
    typeof raw.saveId !== 'string' ||
    !raw.saveId ||
    !('floorId' in raw) ||
    !('check' in raw)
  )
    return invalid;
  const rules = campaignRules(validateSettings(raw.rules));
  // Never use silently repaired settings to play an existing run.
  if (JSON.stringify(rules) !== JSON.stringify(raw.rules)) return invalid;
  const run = buildRunRoute(DEFAULT_RUN_ROUTE, rules.difficulty, PROVISIONAL_CONFIG.enemyPresets);
  const source = fromEngine ? campaignThroughEngineRoom(rules.difficulty) : run;
  if (raw.config !== checksum([PROVISIONAL_CONFIG, source])) return { kind: 'incompatible' };
  if (fromEngine) {
    // Verify the live prefix too. The former exit moving to the next boss is the only exception.
    const prefix = run.floors.slice(0, source.floors.length);
    const last = prefix.at(-1);
    if (!last || last.exit || raw.config !== THROUGH_ENGINE[rules.difficulty])
      return { kind: 'incompatible' };
    prefix[prefix.length - 1] = { ...last, exit: 'checkpoint' };
    if (JSON.stringify({ ...run, floors: prefix }) !== JSON.stringify(source))
      return { kind: 'incompatible' };
  }
  // Read against the original boundaries. A v0.23.0 save cannot claim a new zone.
  const state = readZoneScout(raw.scout, source, PROVISIONAL_CONFIG);
  if (!state) return invalid;
  const next = run.floors[state.floorIndex];
  if (!next?.zone || raw.floorId !== next.id) return invalid;
  const { check, ...data } = raw;
  if (check !== checksum(data)) return invalid;
  return { kind: 'ready', state, rules, zone: next.zone.name, floor: next.floorNumber };
}
