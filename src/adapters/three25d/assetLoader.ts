import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { OrbColor } from '../../domain/types';
import type { AssetLoadStatus } from '../../ports/renderer';
import {
  ASSET_LOAD_TIERS,
  type AssetKey,
  BOARD_PALETTE,
  ENEMY_ARCHETYPE_KEYS,
  MODEL_PATHS,
  ORB_HEX,
} from './constants';
import {
  applyToonRimShading,
  convertToEnemyMaterials,
  convertToGemMaterials,
  convertToToonMaterials,
  disposeObjectTree,
  getToonGradientMap,
} from './materials';
import type { ZoneId } from './zoneTheme';

function makeFallbackGem(color: OrbColor): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({
    color: ORB_HEX[color].base,
    gradientMap: getToonGradientMap(),
  });
  applyToonRimShading(mat, ORB_HEX[color].light, 0.34);
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
  mesh.scale.set(1, 1, 0.55);
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}

function makeFallbackFrame(color: number = BOARD_PALETTE.midSlate): THREE.Group {
  const g = new THREE.Group();
  const slate = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
  });
  const bars: readonly [number, number, number, number, number][] = [
    [6.56, 0.28, 0.3, 0, 2.64],
    [6.56, 0.28, 0.3, 0, -2.64],
    [0.28, 5.04, 0.3, -3.14, 0],
    [0.28, 5.04, 0.3, 3.14, 0],
  ];
  for (const [w, h, d, x, y] of bars) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), slate);
    m.position.set(x, y, -0.08);
    g.add(m);
  }
  return g;
}

function makeFallbackBox(color: number, sx: number, sy: number, sz: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: getToonGradientMap() });
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  g.add(m);
  return g;
}

function createFallbackAsset(key: AssetKey): THREE.Group {
  switch (key) {
    case 'gem_fire':
      return makeFallbackGem('fire');
    case 'gem_water':
      return makeFallbackGem('water');
    case 'gem_wood':
      return makeFallbackGem('wood');
    case 'gem_light':
      return makeFallbackGem('light');
    case 'gem_dark':
      return makeFallbackGem('dark');
    case 'gem_heal':
      return makeFallbackGem('heal');
    case 'board_frame':
      return makeFallbackFrame(BOARD_PALETTE.midSlate);
    case 'board_frame_z2':
      return makeFallbackFrame(0x4a3d28);
    case 'board_frame_z3':
      return makeFallbackFrame(0x3a4864);
    case 'enemy_pedestal': {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.45, 0.7, 16),
        new THREE.MeshToonMaterial({ color: 0x7c7a72, gradientMap: getToonGradientMap() }),
      );
      cyl.position.y = -0.35;
      g.add(cyl);
      return g;
    }
    case 'enemy_pedestal_z2': {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.45, 0.7, 16),
        new THREE.MeshToonMaterial({ color: 0x2a2620, gradientMap: getToonGradientMap() }),
      );
      cyl.position.y = -0.35;
      g.add(cyl);
      return g;
    }
    case 'enemy_pedestal_z3': {
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.45, 0.7, 16),
        new THREE.MeshToonMaterial({ color: 0x1d2340, gradientMap: getToonGradientMap() }),
      );
      cyl.position.y = -0.35;
      g.add(cyl);
      return g;
    }
    case 'enemy_origin_pinion':
    case 'enemy_wave_reed':
    case 'enemy_orbit_skiff':
    case 'enemy_library_folio':
    case 'enemy_foundry_ladle':
    case 'enemy_waterway_skimmer':
    case 'enemy_spire_courier':
    case 'enemy_engine_rotor':
    case 'enemy_gallery_patrol':
      return makeFallbackBox(0x64748b, 2.52, 0.83, 0.7);
    case 'enemy_origin_plumb':
    case 'enemy_wave_resonator':
    case 'enemy_alignment_needle':
    case 'enemy_pendulum':
      return makeFallbackBox(0x405064, 1.3, 2.85, 0.54);
    case 'enemy_foundry_mantle':
    case 'enemy_origin_portal':
    case 'enemy_origin_zenith':
    case 'enemy_wave_crest':
    case 'enemy_alignment_wing':
    case 'enemy_alignment_axis':
    case 'enemy_orbit_yoke':
    case 'enemy_orbit_lance':
    case 'enemy_library_indexer':
    case 'enemy_foundry_crucible':
    case 'enemy_waterway_sluice':
    case 'enemy_spire_balance':
    case 'enemy_bulwark':
      return makeFallbackBox(0x948e80, 2.78, 1.5, 0.8);
    case 'enemy_golem_stone':
      return makeFallbackBox(0x64748b, 1.0, 1.8, 0.7);
    case 'enemy_gear_hazard':
      return makeFallbackBox(0xd4943a, 1.1, 1.9, 0.8);
    case 'enemy_boss_colossus':
      return makeFallbackBox(0x312e81, 1.3, 2.3, 0.9);
    case 'enemy_z2_phase_prism':
      return makeFallbackBox(0x475569, 1.0, 1.9, 0.8);
    case 'enemy_z2_circuit_warden':
      return makeFallbackBox(0x7c5c32, 1.15, 2.1, 0.85);
    case 'enemy_z2_boss_astrolabe':
      return makeFallbackBox(0xc99b52, 1.4, 2.4, 1.0);
    case 'enemy_z3_prism_arbiter':
      return makeFallbackBox(0x697990, 1.0, 2.0, 0.8);
    case 'enemy_z3_veil_sentinel':
      return makeFallbackBox(0x323b52, 1.18, 2.2, 0.86);
    case 'enemy_z3_boss_monolith':
      return makeFallbackBox(0x94a3b8, 1.45, 2.5, 1.0);
    case 'hazard_lock_intact':
      return makeFallbackBox(0x94a3b8, 0.84, 0.84, 0.14);
    case 'hazard_lock_cracked':
      return makeFallbackBox(0xfbbf24, 0.84, 0.84, 0.14);
    case 'hazard_wire_post':
      return makeFallbackBox(0xfacc15, 0.18, 0.18, 0.34);
    case 'hazard_tape':
      return makeFallbackBox(0xf59e0b, 0.94, 0.94, 0.05);
    case 'hazard_cloud':
      return makeFallbackBox(0xe2e8f0, 0.86, 0.8, 0.22);
    case 'hazard_poison':
      return makeFallbackBox(0x7e22ce, 0.9, 0.9, 0.04);
  }
}

export class AssetStore {
  private readonly loader = new GLTFLoader();
  private readonly templates = new Map<AssetKey, THREE.Group>();
  private readonly animations = new Map<AssetKey, THREE.AnimationClip[]>();
  private readonly loadedKeys = new Set<AssetKey>();
  private readonly inFlight = new Map<AssetKey, Promise<void>>();
  private readonly enemySet = new Set<string>(ENEMY_ARCHETYPE_KEYS);
  private prefetchTimerId: number | null = null;
  private disposed = false;

  constructor() {
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    for (const key of Object.keys(MODEL_PATHS) as AssetKey[]) {
      this.templates.set(key, createFallbackAsset(key));
    }
  }

  hasLoaded(key: AssetKey): boolean {
    return this.loadedKeys.has(key);
  }

  getLoadedCount(keys: readonly AssetKey[]): number {
    let count = 0;
    for (const k of keys) {
      if (this.loadedKeys.has(k)) count += 1;
    }
    return count;
  }

  private async loadOne(key: AssetKey, onAssetLoaded: (key: AssetKey) => void): Promise<void> {
    if (this.disposed || this.loadedKeys.has(key)) return;
    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const url = MODEL_PATHS[key];
    const task = (async () => {
      try {
        const gltf = await this.loader.loadAsync(url);
        if (this.disposed) {
          disposeObjectTree(gltf.scene);
          return;
        }
        const isGem = key.startsWith('gem_');
        const isEnemy = this.enemySet.has(key);
        const isPedestal =
          key === 'enemy_pedestal' || key === 'enemy_pedestal_z2' || key === 'enemy_pedestal_z3';
        const isFrame =
          key === 'board_frame' || key === 'board_frame_z2' || key === 'board_frame_z3';
        if (isGem) {
          convertToGemMaterials(gltf.scene);
        } else if (isEnemy) {
          const isZ2 = key.startsWith('enemy_z2_');
          const isZ3 = key.startsWith('enemy_z3_');
          convertToEnemyMaterials(gltf.scene, {
            rimColorHex: isZ3 ? 0xa2bfd4 : isZ2 ? 0xbfa36f : 0x9ab3c7,
            rimStrength: 0.42,
          });
        } else if (isPedestal) {
          gltf.scene.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = false;
              child.receiveShadow = true;
            }
          });
        } else {
          convertToToonMaterials(gltf.scene, {
            castShadow: false,
            receiveShadow: isFrame || key === 'hazard_poison',
            rimColorHex: 0xe0f2fe,
            rimStrength: 0,
          });
        }
        const prev = this.templates.get(key);
        this.templates.set(key, gltf.scene);
        this.animations.set(key, gltf.animations);
        this.loadedKeys.add(key);
        if (prev) disposeObjectTree(prev);
        onAssetLoaded(key);
      } catch (err) {
        console.error(
          `[three25d] Failed to load GLB "${key}" from ${url}; using fallback mesh.`,
          err,
        );
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, task);
    return task;
  }

  async loadKeys(
    keys: readonly AssetKey[],
    zone: ZoneId,
    onAssetLoaded: (key: AssetKey) => void,
    onStatus?: (status: AssetLoadStatus) => void,
  ): Promise<void> {
    const missing = keys.filter((k) => !this.loadedKeys.has(k));
    if (missing.length === 0) {
      onStatus?.({ phase: 'ready', zone, loaded: keys.length, total: keys.length });
      return;
    }

    onStatus?.({
      phase: 'loading',
      zone,
      loaded: this.getLoadedCount(keys),
      total: keys.length,
    });

    await Promise.all(
      keys.map((key) =>
        this.loadOne(key, (loadedKey) => {
          onAssetLoaded(loadedKey);
          onStatus?.({
            phase: this.getLoadedCount(keys) >= keys.length ? 'ready' : 'loading',
            zone,
            loaded: this.getLoadedCount(keys),
            total: keys.length,
          });
        }),
      ),
    );
    if (!this.disposed) {
      onStatus?.({
        phase: 'ready',
        zone,
        loaded: this.getLoadedCount(keys),
        total: keys.length,
      });
    }
  }

  /**
   * Loads Zone 1 core assets first for fast 1F entry, then streams remaining Zone 1
   * models and chains Zone 2 -> Zone 3 prefetch cleanly in the background.
   */
  async loadInitialThenPrefetch(
    onAssetLoaded: (key: AssetKey) => void,
    onStatus?: (status: AssetLoadStatus) => void,
  ): Promise<void> {
    await this.loadKeys(ASSET_LOAD_TIERS.core, 1, onAssetLoaded, onStatus);
    if (this.disposed) return;

    await this.loadKeys(ASSET_LOAD_TIERS.zone1Extra, 1, onAssetLoaded);
    if (this.disposed) return;

    this.prefetchTimerId = window.setTimeout(() => {
      this.prefetchTimerId = null;
      if (this.disposed) return;
      void this.loadKeys(ASSET_LOAD_TIERS.zone2, 2, onAssetLoaded).then(() => {
        if (this.disposed) return;
        this.prefetchTimerId = window.setTimeout(() => {
          this.prefetchTimerId = null;
          if (this.disposed) return;
          void this.loadKeys(ASSET_LOAD_TIERS.zone3, 3, onAssetLoaded);
        }, 400);
      });
    }, 350);
  }

  ensureZoneLoaded(
    zone: ZoneId,
    onAssetLoaded: (key: AssetKey) => void,
    onStatus?: (status: AssetLoadStatus) => void,
  ): Promise<void> {
    if (zone !== 1) {
      return this.loadKeys(ASSET_LOAD_TIERS[`zone${zone}`], zone, onAssetLoaded, onStatus);
    }
    return this.loadKeys(
      [...ASSET_LOAD_TIERS.core, ...ASSET_LOAD_TIERS.zone1Extra],
      1,
      onAssetLoaded,
      onStatus,
    );
  }

  instantiate(key: AssetKey): THREE.Group {
    const tpl = this.templates.get(key) ?? createFallbackAsset(key);
    return tpl.clone(true);
  }

  getAnimations(key: AssetKey): readonly THREE.AnimationClip[] {
    return this.animations.get(key) ?? [];
  }

  getLoadedAssetKeys(): readonly AssetKey[] {
    return [...this.loadedKeys];
  }

  dispose(): void {
    this.disposed = true;
    if (this.prefetchTimerId !== null) {
      window.clearTimeout(this.prefetchTimerId);
      this.prefetchTimerId = null;
    }
    for (const tpl of this.templates.values()) {
      disposeObjectTree(tpl);
    }
    this.templates.clear();
    this.animations.clear();
    this.loadedKeys.clear();
    this.inFlight.clear();
  }
}
