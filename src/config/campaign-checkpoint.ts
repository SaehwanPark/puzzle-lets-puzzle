import { version } from '../../package.json';
import { readZoneScout } from '../domain/run/run-checkpoint';
import type { RunConfig, RunState } from '../domain/run/run-types';
import { campaignRules, validateSettings, type CampaignRules } from './player-settings';
import { PROVISIONAL_CONFIG } from './rules';
import {
  buildRunRoute,
  campaignThroughAlignment,
  campaignThroughEngineRoom,
  campaignThroughFoundry,
  campaignThroughLibrary,
  campaignThroughOrbit,
  campaignThroughSpire,
  campaignThroughWaterway,
  campaignThroughWave,
  DEFAULT_RUN_ROUTE,
} from './run-routes';

const SCHEMA = 1;

// Explicit review gate for each reader release. Never infer compatibility from
// semver or from a matching prefix alone. Source routes include their old exit.
const releases = [
  {
    version: '0.23.0', // b9b60f2
    route: campaignThroughEngineRoom,
    config: { easy: 1500470170, normal: 4711174, hard: 1264968515 },
  },
  {
    version: '0.24.0', // fd17f7a
    route: campaignThroughSpire,
    config: { easy: 1042602237, normal: 1943692230, hard: 1965460658 },
  },
  {
    version: '0.25.0', // 25d308e
    route: campaignThroughWaterway,
    config: { easy: 3585330066, normal: 3732166462, hard: 1122149814 },
  },
  {
    version: '0.26.0', // ec26102
    route: campaignThroughFoundry,
    config: { easy: 262032493, normal: 3178406498, hard: 4159670292 },
  },
  {
    version: '0.27.0', // 1e8620a
    route: campaignThroughLibrary,
    config: { easy: 4045596991, normal: 4122997048, hard: 2416685124 },
  },
  {
    version: '0.28.0', // b566c47
    route: campaignThroughOrbit,
    config: { easy: 996071715, normal: 3023660416, hard: 1283393881 },
  },
  {
    version: '0.29.0', // cbcd881
    route: campaignThroughAlignment,
    config: { easy: 671433050, normal: 147618090, hard: 3633506659 },
  },
  {
    version: '0.30.0', // 46d086c
    route: campaignThroughWave,
    config: { easy: 843048575, normal: 3879372977, hard: 190526948 },
  },
];

// 9f177c5 shipped the full 100 floors. This UI patch keeps the entire route.
const v031Config = { easy: 77283342, normal: 2940234704, hard: 2840405314 };

function extendsRelease(run: RunConfig, source: RunConfig) {
  const last = source.floors.at(-1);
  if (!last || run.floors.length <= source.floors.length) return false;
  // Remove only the old terminal marker. Restoring it at the end of the new
  // object would reorder fields added after exit (e.g. serviceOffer on 30F).
  const { exit, ...ongoing } = last;
  if (exit !== 'checkpoint') return false;
  const former = { ...source, floors: [...source.floors.slice(0, -1), ongoing] };
  const prefix = { ...run, floors: run.floors.slice(0, source.floors.length) };
  return JSON.stringify(prefix) === JSON.stringify(former);
}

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
  const reviewed = version === '0.31.1';
  const sameRoute = reviewed && raw.version === '0.31.0';
  const release = reviewed ? releases.find((entry) => entry.version === raw.version) : undefined;
  if (
    raw.schema !== SCHEMA ||
    (raw.version !== version && !release && !sameRoute) ||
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
  const source = release ? release.route(rules.difficulty) : run;
  if (sameRoute && raw.config !== v031Config[rules.difficulty]) return { kind: 'incompatible' };
  if (raw.config !== checksum([PROVISIONAL_CONFIG, source])) return { kind: 'incompatible' };
  if (
    release &&
    (raw.config !== release.config[rules.difficulty] || !extendsRelease(run, source))
  ) {
    return { kind: 'incompatible' };
  }
  // A save cannot claim a boundary that did not exist when it was written.
  const state = readZoneScout(raw.scout, source, PROVISIONAL_CONFIG);
  if (!state) return invalid;
  const next = run.floors[state.floorIndex];
  if (!next?.zone || raw.floorId !== next.id) return invalid;
  const { check, ...data } = raw;
  if (check !== checksum(data)) return invalid;
  return { kind: 'ready', state, rules, zone: next.zone.name, floor: next.floorNumber };
}
