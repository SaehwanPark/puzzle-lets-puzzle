import * as THREE from 'three';
import type { GameState } from '../../domain/types';
import type { AssetStore } from './assetLoader';
import { ATTR_HEX } from './constants';
import { cloneObjectMaterials, disposeObjectTree } from './materials';

export class EnemyView3D {
  readonly root = new THREE.Group();
  private readonly assets: AssetStore;
  private readonly pedestalSlot = new THREE.Group();
  private readonly golemPivot = new THREE.Group();
  private readonly auraGroup = new THREE.Group();
  private readonly voidRing: THREE.Mesh;
  private readonly absorbRing: THREE.Mesh;
  private readonly delayRing: THREE.Mesh;
  private readonly resolveRing: THREE.Mesh;

  private lastAttrTint = -1;

  constructor(assets: AssetStore) {
    this.assets = assets;

    // Gentle 3/4 miniature diorama angle facing RIGHT toward the puzzle board.
    this.root.rotation.set(0.32, 0.28, 0);
    this.root.add(this.pedestalSlot, this.golemPivot, this.auraGroup);

    this.voidRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.62, 6),
      new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      }),
    );
    this.voidRing.position.set(0, 1.35, -0.35);

    this.absorbRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.045, 6, 28, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.85 }),
    );
    this.absorbRing.position.set(0, 1.35, 0);

    this.delayRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.04, 6, 32),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 }),
    );
    this.delayRing.position.set(0, 0.25, 0);
    this.delayRing.rotation.x = Math.PI / 2;

    this.resolveRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.04, 6, 28, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.8 }),
    );
    this.resolveRing.position.set(0, 0.12, 0);
    this.resolveRing.rotation.x = Math.PI / 2;

    this.auraGroup.add(this.voidRing, this.absorbRing, this.delayRing, this.resolveRing);
    this.rebuildModels();
  }

  rebuildModels(): void {
    while (this.pedestalSlot.children.length > 0) {
      const c = this.pedestalSlot.children[0];
      if (c) this.pedestalSlot.remove(c);
    }
    while (this.golemPivot.children.length > 0) {
      const c = this.golemPivot.children[0];
      if (c) this.golemPivot.remove(c);
    }

    const ped = this.assets.instantiate('enemy_pedestal');
    this.pedestalSlot.add(ped);

    const golem = this.assets.instantiate('enemy_golem_proto');
    cloneObjectMaterials(golem);
    golem.position.set(0, 0.08, 0);
    this.golemPivot.add(golem);
    this.lastAttrTint = -1;
  }

  private applyAttributeAndFlash(state: GameState, hitFlash: number, telegraph: boolean): void {
    const attrColor = ATTR_HEX[state.enemy.attr];
    const defeat = state.phase.kind === 'VICTORY';
    const flashActive = hitFlash > 0.02;

    if (this.lastAttrTint !== attrColor || flashActive || defeat || telegraph) {
      this.lastAttrTint = attrColor;
      this.golemPivot.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mat = obj.material;
        if (!(mat instanceof THREE.MeshToonMaterial)) return;
        mat.transparent = defeat;
        mat.opacity = defeat ? 0.25 : 1.0;

        if (mat.name.includes('core')) {
          mat.emissive.setHex(flashActive ? 0xffffff : telegraph ? 0xef4444 : attrColor);
          mat.emissiveIntensity = flashActive ? 1.8 : telegraph ? 1.35 : 0.9;
        } else {
          mat.emissive.setHex(flashActive ? 0xffffff : telegraph ? 0x991b1b : 0x000000);
          mat.emissiveIntensity = flashActive ? 0.85 : telegraph ? 0.28 : 0.0;
        }
      });
    }
  }

  update(
    state: GameState,
    elapsedSec: number,
    hitFlash: number,
    shake: number,
    recoil: number,
  ): void {
    const delayed = state.enemy.delayTurns > 0;
    const telegraph = !delayed && state.enemy.turnCounter === 1 && state.enemy.hp > 0;
    const motionSec = delayed ? elapsedSec * 0.15 : elapsedSec;

    const bob = Math.sin(motionSec * (telegraph ? 5.2 : 2.6)) * (delayed ? 0.02 : 0.06);
    const sx = 1 + recoil * 0.12 - Math.sin(motionSec * 2.6) * 0.02;
    const sy = 1 - recoil * 0.1 + Math.sin(motionSec * 2.6) * 0.02;
    const shakeX = shake > 0 ? Math.sin(elapsedSec * 65) * 0.14 * shake : 0;

    this.golemPivot.position.set(shakeX - recoil * 0.18, bob, 0);
    this.golemPivot.scale.set(sx, sy, 1);
    this.golemPivot.rotation.z = telegraph ? Math.sin(elapsedSec * 6) * 0.04 : 0;

    this.applyAttributeAndFlash(state, hitFlash, telegraph);

    const alive = state.enemy.hp > 0 && state.phase.kind !== 'VICTORY';
    const hasVoid = alive && state.enemy.gimmicks.some((g) => g.kind === 'DAMAGE_VOID');
    const absorb = alive
      ? state.enemy.gimmicks.find(
          (g) =>
            (g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB') && g.remainingTurns > 0,
        )
      : undefined;
    const resolve = alive ? state.enemy.gimmicks.find((g) => g.kind === 'RESOLVE') : undefined;

    this.voidRing.visible = hasVoid;
    if (hasVoid) this.voidRing.rotation.z = elapsedSec * 0.35;

    this.absorbRing.visible = Boolean(absorb);
    if (absorb) {
      this.absorbRing.rotation.z = -elapsedSec * 1.1;
      const mat = this.absorbRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(absorb.kind === 'ATTRIBUTE_ABSORB' ? ATTR_HEX[absorb.attr] : 0xa78bfa);
    }

    this.delayRing.visible = alive && delayed;
    this.resolveRing.visible =
      Boolean(resolve) &&
      state.enemy.hp >= Math.ceil(state.enemy.maxHp * (resolve?.minHpRatio ?? 1));
  }

  dispose(): void {
    disposeObjectTree(this.root);
  }
}
