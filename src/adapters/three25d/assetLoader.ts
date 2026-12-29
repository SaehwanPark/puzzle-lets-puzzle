import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { OrbColor } from '../../domain/types';
import {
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

function makeFallbackFrame(): THREE.Group {
  const g = new THREE.Group();
  const slate = new THREE.MeshToonMaterial({
    color: BOARD_PALETTE.midSlate,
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
      return makeFallbackFrame();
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
    case 'enemy_golem_stone':
      return makeFallbackBox(0x64748b, 1.0, 1.8, 0.7);
    case 'enemy_gear_hazard':
      return makeFallbackBox(0xd4943a, 1.1, 1.9, 0.8);
    case 'enemy_boss_colossus':
      return makeFallbackBox(0x312e81, 1.3, 2.3, 0.9);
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
  private disposed = false;

  constructor() {
    for (const key of Object.keys(MODEL_PATHS) as AssetKey[]) {
      this.templates.set(key, createFallbackAsset(key));
    }
  }

  async loadAll(onAssetLoaded: (key: AssetKey) => void): Promise<void> {
    const keys = Object.keys(MODEL_PATHS) as AssetKey[];
    const enemySet = new Set<string>(ENEMY_ARCHETYPE_KEYS);
    await Promise.all(
      keys.map(async (key) => {
        const url = MODEL_PATHS[key];
        try {
          const gltf = await this.loader.loadAsync(url);
          if (this.disposed) {
            disposeObjectTree(gltf.scene);
            return;
          }
          const isGem = key.startsWith('gem_');
          const isEnemy = enemySet.has(key);
          const isPedestal = key === 'enemy_pedestal';
          if (isGem) {
            convertToGemMaterials(gltf.scene);
          } else if (isEnemy) {
            convertToEnemyMaterials(gltf.scene, {
              rimColorHex: 0x7dd3fc,
              rimStrength: 0.34,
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
              receiveShadow: key === 'board_frame' || key === 'hazard_poison',
              rimColorHex: 0xe0f2fe,
              rimStrength: 0,
            });
          }
          const prev = this.templates.get(key);
          this.templates.set(key, gltf.scene);
          this.animations.set(key, gltf.animations);
          if (prev) disposeObjectTree(prev);
          onAssetLoaded(key);
        } catch (err) {
          console.error(
            `[three25d] Failed to load GLB "${key}" from ${url}; using fallback mesh.`,
            err,
          );
        }
      }),
    );
  }

  instantiate(key: AssetKey): THREE.Group {
    const tpl = this.templates.get(key) ?? createFallbackAsset(key);
    return tpl.clone(true);
  }

  getAnimations(key: AssetKey): readonly THREE.AnimationClip[] {
    return this.animations.get(key) ?? [];
  }

  dispose(): void {
    this.disposed = true;
    for (const tpl of this.templates.values()) {
      disposeObjectTree(tpl);
    }
    this.templates.clear();
    this.animations.clear();
  }
}
