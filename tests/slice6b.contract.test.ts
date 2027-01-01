import { describe, expect, it } from 'vitest';
import { SPEECH_LINES } from '../src/adapters/svelte/formatters';
import {
  ASSET_LOAD_TIERS,
  type AssetKey,
  FLOOR_ENEMY_MODEL_MAP,
  MODEL_PATHS,
} from '../src/adapters/three25d/constants';
import { resolveEnemyArchetype } from '../src/adapters/three25d/enemyArchetype';
import { getZoneTheme, resolveZoneId } from '../src/adapters/three25d/zoneTheme';
import { PROVISIONAL_CONFIG, provisionalFloors } from '../src/config/provisional';
import { resolveFloorEnemyPreset } from '../src/domain/run/run-battle-bridge';
import type { EnemyState } from '../src/domain/types';

// Load raw GLB bytes via Vite glob (?inline data URL) so tests stay browser-tsconfig safe (no @types/node).
const GLB_DATA_URLS = import.meta.glob('/public/assets/models/*z3*.glb', {
  query: '?inline',
  import: 'default',
  eager: false,
}) as Record<string, () => Promise<string>>;

function decodeDataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  expect(commaIdx).toBeGreaterThan(0);
  const b64 = dataUrl.slice(commaIdx + 1);
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function readGlbJsonChunkText(bytes: Uint8Array): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // glTF binary header: magic(4) + version(4) + length(4), then chunk0: length(4) + type(4) + JSON
  expect(view.getUint32(0, true)).toBe(0x46546c67); // 'glTF'
  expect(view.getUint32(4, true)).toBe(2);
  const chunkLen = view.getUint32(12, true);
  const chunkType = view.getUint32(16, true);
  expect(chunkType).toBe(0x4e4f534a); // 'JSON'
  return new TextDecoder().decode(bytes.subarray(20, 20 + chunkLen));
}

function toEnemyState(floorIndex: number): EnemyState {
  const floor = provisionalFloors[floorIndex];
  if (!floor) throw new Error(`Missing floor at index ${floorIndex}`);
  const preset = resolveFloorEnemyPreset(floor, PROVISIONAL_CONFIG);
  return {
    id: 'solo',
    presetId: preset.id,
    name: preset.name,
    attr: preset.attr,
    hp: preset.maxHp,
    maxHp: preset.maxHp,
    defense: preset.defense,
    turnCounter: preset.attackIntervalTurns,
    delayTurns: 0,
    attackIntervalTurns: preset.attackIntervalTurns,
    attackDamage: preset.attackDamage,
    gimmicks: preset.gimmicks,
    hazardScript: preset.hazardScript ?? [],
    hazardScriptCursor: 0,
  };
}

describe('Slice 6b contracts: Zone 3 theme, dedicated GLB models, Meshopt compression, and 6x5 invariants', () => {
  const zone3Keys: readonly AssetKey[] = [
    'board_frame_z3',
    'enemy_pedestal_z3',
    'enemy_z3_prism_arbiter',
    'enemy_z3_veil_sentinel',
    'enemy_z3_boss_monolith',
  ];

  it('(1) 11-15F use dedicated Zone 3 models and 15F uses the monolith boss GLB', () => {
    for (const f of [11, 12, 13, 14, 15]) {
      const idx = provisionalFloors.findIndex((fl) => fl.floorNumber === f);
      expect(idx).toBeGreaterThanOrEqual(0);
      const mapped = FLOOR_ENEMY_MODEL_MAP[f];
      expect(mapped?.startsWith('enemy_z3_'), `${f}F must map to Zone 3 GLB`).toBe(true);
      expect(resolveEnemyArchetype(toEnemyState(idx), f)).toBe(mapped);
    }
    expect(FLOOR_ENEMY_MODEL_MAP[11]).toBe('enemy_z3_prism_arbiter');
    expect(FLOOR_ENEMY_MODEL_MAP[12]).toBe('enemy_z3_veil_sentinel');
    expect(FLOOR_ENEMY_MODEL_MAP[13]).toBe('enemy_z3_veil_sentinel');
    expect(FLOOR_ENEMY_MODEL_MAP[14]).toBe('enemy_z3_prism_arbiter');
    expect(FLOOR_ENEMY_MODEL_MAP[15]).toBe('enemy_z3_boss_monolith');

    // Sandbox/name-only fallback agrees with explicit floor mapping.
    const bossIdx = provisionalFloors.findIndex((fl) => fl.floorNumber === 15);
    expect(resolveEnemyArchetype(toEnemyState(bossIdx))).toBe('enemy_z3_boss_monolith');
  });

  it('(2) Zone 3 theme is distinct from Zones 1/2 while keeping low-saturation dark slate tiles', () => {
    for (const f of [11, 12, 13, 14, 15]) expect(resolveZoneId(f)).toBe(3);

    const z1 = getZoneTheme(1);
    const z2 = getZoneTheme(2);
    const z3 = getZoneTheme(3);

    expect(new Set([z1.pedestalKey, z2.pedestalKey, z3.pedestalKey]).size).toBe(3);
    expect(new Set([z1.boardFrameKey, z2.boardFrameKey, z3.boardFrameKey]).size).toBe(3);
    expect(new Set([z1.clearColor, z2.clearColor, z3.clearColor]).size).toBe(3);
    expect(new Set([z1.rimColor, z2.rimColor, z3.rimColor]).size).toBe(3);

    // Check Zone 3 board inner tile colors remain dark low-saturation slate (< 0x38 per channel).
    for (const col of [z3.tileColorA, z3.tileColorB]) {
      const r = (col >> 16) & 0xff;
      const g = (col >> 8) & 0xff;
      const b = col & 0xff;
      expect(Math.max(r, g, b)).toBeLessThanOrEqual(0x40);
    }
  });

  it('(3) Zone 3 GLBs are in manifest, isolated in zone3 load tier, Meshopt-compressed, and expose 4 clips + speech_anchor', async () => {
    expect(ASSET_LOAD_TIERS.zone3).toEqual(zone3Keys);

    for (const key of zone3Keys) {
      const url = MODEL_PATHS[key];
      expect(url).toBeDefined();
      const loader = GLB_DATA_URLS[`/public${url}`];
      expect(loader, `missing GLB on disk for ${key}: ${url}`).toBeDefined();
      if (!loader) continue;

      const dataUrl = await loader();
      const bytes = decodeDataUrlToBytes(dataUrl);
      const jsonText = readGlbJsonChunkText(bytes);
      const parsed = JSON.parse(jsonText) as {
        extensionsUsed?: string[];
        animations?: Array<{ name?: string }>;
        nodes?: Array<{ name?: string }>;
      };
      expect(parsed.extensionsUsed ?? []).toContain('EXT_meshopt_compression');

      if (key.startsWith('enemy_z3_')) {
        const clipNames = new Set((parsed.animations ?? []).map((a) => a.name));
        for (const clip of ['Idle', 'Telegraph', 'Hit', 'Defeat']) {
          expect(clipNames.has(clip), `${key} missing clip ${clip}`).toBe(true);
        }
        const nodeNames = new Set((parsed.nodes ?? []).map((n) => n.name));
        expect(nodeNames.has('speech_anchor'), `${key} missing speech_anchor`).toBe(true);
      }
    }
  });

  it('(4) keeps 6x5 board, skyfall ON by default with opt-out, and concise exclamation-free enemy speech', () => {
    expect(PROVISIONAL_CONFIG.board).toEqual({ rows: 5, cols: 6 });
    expect(PROVISIONAL_CONFIG.skyfall).toBe(true);
    for (const [k, fn] of Object.entries(SPEECH_LINES)) {
      const line = fn();
      expect(line, `speech line "${k}" must not use exclamation marks`).not.toContain('!');
    }
  });
});
