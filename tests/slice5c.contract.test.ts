import { describe, expect, it } from 'vitest';
import {
  ASSET_LOAD_TIERS,
  type AssetKey,
  ENEMY_ARCHETYPE_KEYS,
  FLOOR_ENEMY_MODEL_MAP,
  MODEL_PATHS,
} from '../src/adapters/three25d/constants';
import { resolveEnemyArchetype } from '../src/adapters/three25d/enemyArchetype';
import { getZoneTheme, resolveZoneId } from '../src/adapters/three25d/zoneTheme';
import { PROVISIONAL_CONFIG, provisionalFloors } from '../src/config/provisional';
import { resolveFloorEnemyPreset } from '../src/domain/run/run-battle-bridge';
import type { EnemyState } from '../src/domain/types';

// Enumerate committed GLBs via Vite glob (no @types/node needed under strict browser tsconfig).
const DISK_GLBS = import.meta.glob('/public/assets/models/*.glb', { eager: false });
const DISK_MODEL_PATHS = new Set(Object.keys(DISK_GLBS).map((raw) => raw.replace(/^\/public/, '')));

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

describe('Slice 5c contracts: asset manifest, zone themes, and floor-to-GLB mapping', () => {
  it('(1) every MODEL_PATHS asset exists on disk and load tiers partition the manifest cleanly', () => {
    const manifestKeys = Object.keys(MODEL_PATHS) as AssetKey[];
    for (const key of manifestKeys) {
      const modelUrl = MODEL_PATHS[key];
      expect(DISK_MODEL_PATHS.has(modelUrl), `missing GLB for ${key}: ${modelUrl}`).toBe(true);
    }

    const tiered = [
      ...ASSET_LOAD_TIERS.core,
      ...ASSET_LOAD_TIERS.zone1Extra,
      ...ASSET_LOAD_TIERS.zone2,
      ...ASSET_LOAD_TIERS.zone3,
    ];
    expect(new Set(tiered).size).toBe(tiered.length);
    expect(new Set(tiered)).toEqual(new Set(manifestKeys));

    // Core tier includes the 1F starter enemy and excludes heavy Zone 2/3 assets.
    expect(ASSET_LOAD_TIERS.core).toContain('enemy_golem_stone');
    expect(ASSET_LOAD_TIERS.core).not.toContain('enemy_z2_boss_astrolabe');
    expect(ASSET_LOAD_TIERS.core).not.toContain('enemy_z3_boss_monolith');
    expect(ASSET_LOAD_TIERS.zone2).toContain('board_frame_z2');
    expect(ASSET_LOAD_TIERS.zone2).toContain('enemy_pedestal_z2');
    expect(ASSET_LOAD_TIERS.zone2).toContain('enemy_z2_phase_prism');
    expect(ASSET_LOAD_TIERS.zone2).toContain('enemy_z2_circuit_warden');
    expect(ASSET_LOAD_TIERS.zone2).toContain('enemy_z2_boss_astrolabe');
  });

  it('(2) floors 1-15F map explicitly to valid GLBs; each zone uses its dedicated models', () => {
    const validEnemies = new Set<string>(ENEMY_ARCHETYPE_KEYS);
    for (let i = 0; i < provisionalFloors.length; i += 1) {
      const floor = provisionalFloors[i];
      if (!floor) continue;
      const mapped = FLOOR_ENEMY_MODEL_MAP[floor.floorNumber];
      expect(mapped, `missing mapping for ${floor.floorNumber}F`).toBeDefined();
      expect(validEnemies.has(mapped ?? '')).toBe(true);

      const resolved = resolveEnemyArchetype(toEnemyState(i), floor.floorNumber);
      expect(resolved).toBe(mapped);

      if (floor.floorNumber >= 11) {
        expect(mapped?.startsWith('enemy_z3_'), `${floor.floorNumber}F must use Zone 3 model`).toBe(
          true,
        );
      } else if (floor.floorNumber >= 6 && floor.floorNumber <= 10) {
        expect(mapped?.startsWith('enemy_z2_'), `${floor.floorNumber}F must use Zone 2 model`).toBe(
          true,
        );
      } else if (floor.floorNumber <= 5) {
        expect(
          mapped?.startsWith('enemy_z2_') || mapped?.startsWith('enemy_z3_'),
          `${floor.floorNumber}F must use Zone 1 model`,
        ).toBe(false);
      }
    }
    expect(FLOOR_ENEMY_MODEL_MAP[10]).toBe('enemy_z2_boss_astrolabe');
    expect(FLOOR_ENEMY_MODEL_MAP[15]).toBe('enemy_z3_boss_monolith');
  });

  it('(3) resolveZoneId and getZoneTheme differentiate Zone 1 (1-5F), Zone 2 (6-10F), and Zone 3 (11-15F)', () => {
    for (const f of [1, 2, 3, 4, 5]) expect(resolveZoneId(f)).toBe(1);
    for (const f of [6, 7, 8, 9, 10]) expect(resolveZoneId(f)).toBe(2);
    for (const f of [11, 12, 13, 14, 15]) expect(resolveZoneId(f)).toBe(3);

    const z1 = getZoneTheme(1);
    const z2 = getZoneTheme(2);
    const z3 = getZoneTheme(3);
    expect(z1.pedestalKey).toBe('enemy_pedestal');
    expect(z2.pedestalKey).toBe('enemy_pedestal_z2');
    expect(z3.pedestalKey).toBe('enemy_pedestal_z3');
    expect(z1.boardFrameKey).toBe('board_frame');
    expect(z2.boardFrameKey).toBe('board_frame_z2');
    expect(z3.boardFrameKey).toBe('board_frame_z3');
    expect(z1.showBackdropRings).toBe(false);
    expect(z2.showBackdropRings).toBe(true);
    expect(z3.showBackdropRings).toBe(true);
    expect(z1.rimColor).not.toBe(z2.rimColor);
    expect(z2.rimColor).not.toBe(z3.rimColor);
    expect(z1.enemyRimColor).not.toBe(z2.enemyRimColor);
    expect(z2.enemyRimColor).not.toBe(z3.enemyRimColor);
  });
});
