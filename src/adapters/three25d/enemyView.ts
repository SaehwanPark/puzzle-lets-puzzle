import * as THREE from 'three';
import type { DomainEvent, EnemyState, TurnPhase } from '../../domain/types';
import type { AssetStore } from './assetLoader';
import { ATTR_HEX, type EnemyArchetypeKey } from './constants';
import { resolveEnemyArchetype } from './enemyArchetype';
import {
  type EnemyShaderHandle,
  cloneObjectMaterials,
  disposeClonedMaterials,
  disposeObjectTree,
  getInkOutlineMaterial,
} from './materials';
import { bossPose, type EnemyAnimState, isEnemyClip } from './galleryMotion';
import { type GalleryActor, mountGalleryActor } from './stoneKeeper';
import { type PedestalKey, type ZoneTheme, getZoneTheme } from './zoneTheme';

export type { EnemyAnimState } from './galleryMotion';

const TELEGRAPH_SPEECH_KEYS: ReadonlySet<string> = new Set([
  'telegraph',
  'hazardTelegraph',
  'resolve',
]);

export class EnemyView3D {
  readonly root = new THREE.Group();
  private readonly assets: AssetStore;
  private gallery: GalleryActor | null = null;
  private readonly pedestalSlot = new THREE.Group();
  private readonly enemyPivot = new THREE.Group();
  private readonly auraGroup = new THREE.Group();
  private readonly voidRing: THREE.Mesh;
  private readonly absorbRing: THREE.Mesh;
  private readonly delayRing: THREE.Mesh;
  private readonly resolveRing: THREE.Mesh;
  private readonly fallbackAnchorLocal = new THREE.Vector3(0.95, 2.25, 0.2);

  private zoneTheme: ZoneTheme = getZoneTheme(1);
  private floorNumber: number | null = null;
  private activeArchetype: EnemyArchetypeKey = 'enemy_golem_stone';
  private activeModel: THREE.Group | null = null;
  private speechAnchorNode: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<EnemyAnimState, THREE.AnimationAction>();
  private currentAnim: EnemyAnimState = 'Idle';
  private telegraphPulseSec = 0;
  private hitHoldSec = 0;
  private strikeSec = 0;
  private defeatElapsedSec = 0;
  private defeatTriggered = false;
  private lastAttrTint = -1;
  private lastVisualKey = '';

  constructor(assets: AssetStore) {
    this.assets = assets;
    this.root.add(this.pedestalSlot, this.enemyPivot, this.auraGroup);

    this.voidRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.58, 6),
      new THREE.MeshBasicMaterial({
        color: 0xb8c2d1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.44,
      }),
    );
    this.voidRing.position.set(0, 1.35, -0.35);

    this.absorbRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.032, 6, 36, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: 0x8b74ba, transparent: true, opacity: 0.64 }),
    );
    this.absorbRing.position.set(0, 1.35, 0);

    this.delayRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.03, 6, 36),
      new THREE.MeshBasicMaterial({ color: 0x6bb8c9, transparent: true, opacity: 0.65 }),
    );
    this.delayRing.position.set(0, 0.25, 0);
    this.delayRing.rotation.x = Math.PI / 2;

    this.resolveRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.03, 6, 32, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x5e997a, transparent: true, opacity: 0.62 }),
    );
    this.resolveRing.position.set(0, 0.12, 0);
    this.resolveRing.rotation.x = Math.PI / 2;

    this.auraGroup.add(this.voidRing, this.absorbRing, this.delayRing, this.resolveRing);
    this.rebuildPedestal();
    this.mountArchetype(this.activeArchetype);
  }

  getActiveArchetype(): EnemyArchetypeKey {
    return this.activeArchetype;
  }

  getCurrentAnimState(): EnemyAnimState {
    return this.currentAnim;
  }

  getLoadedClipNames(): readonly string[] {
    return Array.from(this.actions.keys());
  }

  getActivePedestalKey(): PedestalKey | 'none' {
    return this.gallery ? 'none' : this.zoneTheme.pedestalKey;
  }

  setZoneTheme(theme: ZoneTheme, floorNumber: number | null): void {
    const pedestalChanged = this.zoneTheme.pedestalKey !== theme.pedestalKey;
    this.zoneTheme = theme;
    this.floorNumber = floorNumber;
    this.lastVisualKey = '';
    if (pedestalChanged) {
      this.rebuildPedestal();
    }
  }

  rebuildPedestal(): void {
    // Pedestal clones share geometries/materials owned by AssetStore.templates.
    while (this.pedestalSlot.children.length > 0) {
      const c = this.pedestalSlot.children[0];
      if (c) this.pedestalSlot.remove(c);
    }
    this.pedestalSlot.add(this.assets.instantiate(this.zoneTheme.pedestalKey));
  }

  rebuildArchetypeIfMatches(key: EnemyArchetypeKey): void {
    if (key === this.activeArchetype) {
      this.mountArchetype(key);
    }
  }

  private mountArchetype(key: EnemyArchetypeKey): void {
    this.activeArchetype = key;
    if (this.mixer) {
      this.mixer.stopAllAction();
      if (this.activeModel) this.mixer.uncacheRoot(this.activeModel);
      this.mixer = null;
    }
    this.actions.clear();
    if (this.activeModel) {
      this.enemyPivot.remove(this.activeModel);
      // Dispose only cloned materials; geometries stay owned by AssetStore.templates.
      disposeClonedMaterials(this.activeModel);
      this.activeModel = null;
    }

    const model = this.assets.instantiate(key);
    cloneObjectMaterials(model);
    this.gallery?.dispose();
    this.gallery = mountGalleryActor(model, key);
    this.pedestalSlot.visible = !this.gallery;
    if (this.gallery) this.root.add(this.gallery.shadow);
    this.enemyPivot.rotation.x = 0;
    const yaw = key === 'enemy_bulwark' ? -0.22 : this.gallery?.boss ? 0.15 : 0.23;
    this.root.rotation.set(this.gallery ? 0.12 : 0.32, this.gallery ? yaw : 0.28, 0);
    model.position.set(0, 0.06, 0);
    this.enemyPivot.add(model);
    this.activeModel = model;
    this.speechAnchorNode = model.getObjectByName('speech_anchor') ?? null;

    const clips = this.assets.getAnimations(key);
    if (clips.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      for (const clip of clips) {
        const name = clip.name;
        if (!isEnemyClip(name)) continue;
        const action = mixer.clipAction(clip);
        if (name === 'Hit' || name === 'Defeat' || name === 'Heavy' || name === 'Strike') {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = name !== 'Hit';
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        this.actions.set(name, action);
      }
      this.mixer = mixer;
    }

    this.currentAnim = 'Idle';
    this.hitHoldSec = 0;
    this.strikeSec = 0;
    this.telegraphPulseSec = 0;
    this.defeatElapsedSec = 0;
    this.defeatTriggered = false;
    this.lastAttrTint = -1;
    this.lastVisualKey = '';

    const idle = this.actions.get('Idle');
    if (idle) {
      idle.reset().play();
    }
  }

  private transitionTo(next: EnemyAnimState, forceRestart = false): void {
    if (this.currentAnim === next && !forceRestart) return;
    const prevAction = this.actions.get(this.currentAnim);
    const nextAction = this.actions.get(next);
    this.currentAnim = next;
    if (!nextAction) return;

    const fade =
      next === 'Hit' || next === 'Heavy' || next === 'Strike'
        ? 0.06
        : next === 'Defeat'
          ? 0.1
          : 0.18;
    nextAction.reset();
    nextAction.setEffectiveWeight(1);
    nextAction.play();
    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fade, false);
    }
  }

  private beginDefeat(): void {
    this.defeatTriggered = true;
    this.defeatElapsedSec = 0;
    this.transitionTo('Defeat', true);
  }

  onEvents(events: readonly DomainEvent[], memberId?: string): void {
    for (const ev of events) {
      if (memberId !== undefined) {
        // A shared victory or speech cue must not replay a dead member's animation.
        if (!('enemyId' in ev) || ev.enemyId !== memberId) continue;
        if (ev.type === 'ENEMY_DAMAGED' && ev.remainingHp === 0) {
          this.beginDefeat();
          continue;
        }
      }
      switch (ev.type) {
        case 'ENEMY_DAMAGED':
        case 'FOLLOW_UP_RESOLVED':
          // A late projectile reaction must not replace a committed strike.
          if (this.strikeSec > 0) break;
          this.hitHoldSec = 0.56;
          this.transitionTo('Hit', true);
          break;
        case 'ENEMY_ATTACKED':
          if (this.actions.has('Strike')) {
            const clip = ev.action === 'heavy' ? 'Heavy' : 'Strike';
            this.hitHoldSec = 0;
            this.strikeSec = this.actions.get(clip)?.getClip().duration ?? 0;
            this.transitionTo(clip, true);
          } else {
            this.gallery?.strike();
          }
          break;
        case 'ENEMY_PHASE_CHANGED':
          this.telegraphPulseSec = 1.8;
          break;
        case 'HAZARD_TELEGRAPHED':
          this.telegraphPulseSec = 1.6;
          break;
        case 'ENEMY_SPEECH':
          if (ev.tone === 'alert' || TELEGRAPH_SPEECH_KEYS.has(ev.textKey)) {
            this.telegraphPulseSec = 1.6;
          }
          break;
        case 'BATTLE_WON':
          this.beginDefeat();
          break;
        default:
          break;
      }
    }
  }

  getSpeechAnchorWorld(out: THREE.Vector3): THREE.Vector3 {
    this.root.updateWorldMatrix(true, true);
    if (this.speechAnchorNode) {
      return this.speechAnchorNode.getWorldPosition(out);
    }
    return out.copy(this.fallbackAnchorLocal).applyMatrix4(this.root.matrixWorld);
  }

  private applyAttributeAndFlash(
    enemy: EnemyState,
    hitFlash: number,
    telegraph: boolean,
    guarding: boolean,
  ): void {
    const attrColor = ATTR_HEX[enemy.attr];
    const stateDefeated = enemy.hp <= 0;
    const defeat = stateDefeated && this.defeatTriggered;
    const isMonolithBoss = this.activeArchetype === 'enemy_z3_boss_monolith';
    const phaseTwo = enemy.phaseTransitionTriggered === true;
    const defeatT = Math.min(1, this.defeatElapsedSec / 1.15);
    const defeatFlash = defeat ? Math.max(0, 1 - defeatT * 2.4) : 0;
    // Normalized smooth hit pulse (0..1) so shading/bevels stay readable instead of solid white.
    const flash = Math.min(1, Math.max(0, hitFlash / 0.24, defeatFlash));
    const defeatOpacity = defeat ? Math.max(0, 1 - Math.pow(defeatT, 1.35)) : 1.0;
    const vKey = `${attrColor}|${phaseTwo ? 1 : 0}|${Math.round(flash * 12)}|${telegraph ? 1 : 0}|${Math.round(defeatOpacity * 20)}|${this.currentAnim}|${guarding}`;
    if (this.lastVisualKey === vKey && this.lastAttrTint === attrColor) return;
    this.lastVisualKey = vKey;
    this.lastAttrTint = attrColor;

    if (this.gallery) {
      this.gallery.shade(attrColor, telegraph, flash, defeatOpacity, this.currentAnim, guarding);
      return;
    }

    const ink = getInkOutlineMaterial();
    const baseRimColor = defeat
      ? 0xf4f7fb
      : isMonolithBoss && phaseTwo
        ? 0xa78bfa
        : this.zoneTheme.enemyRimColor;
    const baseRimStrength = defeat
      ? 0.85
      : isMonolithBoss && phaseTwo
        ? 0.62
        : this.zoneTheme.enemyRimStrength;
    this.enemyPivot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.material === ink) return;
      const mat = obj.material;
      if (
        !(mat instanceof THREE.MeshStandardMaterial) &&
        !(mat instanceof THREE.MeshToonMaterial)
      ) {
        return;
      }
      const isPrismGlass = mat.name.includes('prism');
      const baseOpacity =
        typeof mat.userData['baseOpacity'] === 'number' ? mat.userData['baseOpacity'] : 1.0;
      const targetOpacity = isMonolithBoss && isPrismGlass ? (phaseTwo ? 0.62 : 0.56) : baseOpacity;
      mat.transparent = defeat || isPrismGlass;
      mat.opacity = defeat ? Math.min(targetOpacity, defeatOpacity) : targetOpacity;
      const shader = mat.userData['enemyShader'] as EnemyShaderHandle | undefined;
      if (shader) {
        shader.uHitTint.value = flash;
        const rimHex = isMonolithBoss && phaseTwo ? 0xa78bfa : telegraph ? 0xf87171 : baseRimColor;
        shader.uRimColor.value.setHex(rimHex);
        shader.uRimStrength.value = telegraph ? Math.max(0.58, baseRimStrength) : baseRimStrength;
      }
      const isEmissivePart =
        mat.name.includes('core') ||
        mat.name.includes('eye') ||
        mat.name.includes('spark') ||
        mat.name.includes('slit');
      if (isEmissivePart) {
        if (isMonolithBoss) {
          // 15F monolith core shifts cleanly from platinum/light cyan to deep amethyst/dark violet.
          // Preserve phase color even during telegraph pulse so Phase 2 stays unmistakably violet.
          const isInner = mat.name.includes('inner');
          const coreHex = phaseTwo
            ? isInner
              ? 0x7c3aed
              : 0xc084fc
            : isInner
              ? 0xe0f2fe
              : 0x67e8f9;
          mat.color.setHex(coreHex);
          mat.emissive.setHex(coreHex);
          mat.emissiveIntensity = (phaseTwo ? 2.1 : 1.55) + flash * 0.4 + (telegraph ? 0.25 : 0);
        } else {
          mat.emissive.setHex(telegraph ? 0xf43f5e : attrColor);
          mat.emissiveIntensity = 1.15 + flash * 0.45 + (telegraph ? 0.35 : 0);
        }
      } else if (isMonolithBoss && isPrismGlass) {
        // Retint translucent prism shell so the core clearly reads platinum/light -> deep amethyst/dark.
        mat.color.setHex(phaseTwo ? 0x6d28d9 : 0xbae6fd);
        mat.emissive.setHex(phaseTwo ? 0x4c1d95 : 0x38bdf8);
        mat.emissiveIntensity = phaseTwo ? 0.72 + flash * 0.2 : 0.24 + flash * 0.15;
      } else if (mat instanceof THREE.MeshStandardMaterial) {
        // Subtle edge/impact tint only — never flood albedo to pure white.
        const hitHex = isMonolithBoss && phaseTwo ? 0x9333ea : attrColor;
        const telHex = isMonolithBoss && phaseTwo ? 0x3b0764 : 0x7f1d1d;
        mat.emissive.setHex(flash > 0.01 ? hitHex : telegraph ? telHex : 0x000000);
        mat.emissiveIntensity = flash > 0.01 ? flash * 0.16 : telegraph ? 0.14 : 0.0;
      } else {
        mat.emissive.setHex(flash > 0.01 ? attrColor : telegraph ? 0x7f1d1d : 0x000000);
        mat.emissiveIntensity = flash > 0.01 ? flash * 0.16 : telegraph ? 0.18 : 0.0;
      }
    });
  }

  update(
    enemy: EnemyState,
    dtSec: number,
    elapsedSec: number,
    hitFlash: number,
    shake: number,
    recoil: number,
    inFormation: boolean,
    phase: TurnPhase,
    guarding = false,
  ): void {
    const desired = resolveEnemyArchetype(enemy, this.floorNumber);
    if (desired !== this.activeArchetype) {
      this.mountArchetype(desired);
    }

    const delayed = enemy.delayTurns > 0;
    const stateDefeated = enemy.hp <= 0;
    if (!stateDefeated) {
      this.defeatTriggered = false;
      // A restart can reuse the same actor and its contact shadow.
      this.defeatElapsedSec = 0;
    }
    const defeated = stateDefeated && this.defeatTriggered;
    // The clock has already advanced during the impact animation.
    const pose = bossPose(enemy, phase);
    const warning = enemy.attackCycle
      ? pose === 'Telegraph' ||
        pose === 'Aligned' ||
        (this.strikeSec > 0 && this.currentAnim === 'Heavy')
      : enemy.turnCounter === 1 ||
        (this.gallery
          ? phase.kind === 'ENEMY_ACTING' && phase.attacks.some((a) => a.enemyId === enemy.id)
          : this.telegraphPulseSec > 0);
    const telegraph = !defeated && !delayed && warning;

    if (this.telegraphPulseSec > 0)
      this.telegraphPulseSec = Math.max(0, this.telegraphPulseSec - dtSec);
    if (this.hitHoldSec > 0) this.hitHoldSec = Math.max(0, this.hitHoldSec - dtSec);

    this.strikeSec = Math.max(0, this.strikeSec - dtSec);
    if (defeated) {
      this.defeatElapsedSec += dtSec;
      this.transitionTo('Defeat');
    } else if (this.strikeSec <= 0) {
      if (this.hitHoldSec > 0) this.transitionTo('Hit');
      else if (this.gallery?.boss && enemy.attackCycle) this.transitionTo(pose);
      else this.transitionTo(telegraph ? 'Telegraph' : 'Idle');
    }

    if (this.mixer) {
      const held = this.currentAnim === 'Idle' || (this.gallery?.boss && this.currentAnim === pose);
      this.mixer.timeScale = delayed && held ? 0.2 : 1.0;
      this.mixer.update(dtSec);
    }

    this.root.visible = !inFormation || !defeated || this.defeatElapsedSec < 1.15;
    if (inFormation && this.hitHoldSec <= 0) {
      hitFlash = 0;
      shake = 0;
      recoil = 0;
    }
    const shakeX = shake > 0 ? Math.sin(elapsedSec * 65) * 0.12 * shake : 0;
    this.enemyPivot.position.set(shakeX - recoil * 0.14, 0, 0);
    if (defeated) {
      const t = Math.min(1, this.defeatElapsedSec / 1.15);
      const ease = t * t * (3 - 2 * t);
      this.enemyPivot.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.055 - ease * 0.26);
      this.enemyPivot.rotation.z = ease * 0.18;
      this.enemyPivot.position.y = ease * 0.14;
    } else {
      this.enemyPivot.scale.setScalar(1);
      this.enemyPivot.rotation.z = 0;
      this.enemyPivot.position.y = 0;
    }
    this.gallery?.update(
      this.enemyPivot,
      dtSec,
      Math.min(1, this.defeatElapsedSec / 1.15),
      enemy.phaseTransitionTriggered === true,
    );
    this.applyAttributeAndFlash(enemy, hitFlash, telegraph, guarding);

    const alive = !defeated;
    const hasVoid = alive && enemy.gimmicks.some((g) => g.kind === 'DAMAGE_VOID');
    const absorb = alive
      ? enemy.gimmicks.find(
          (g) =>
            (g.kind === 'COMBO_ABSORB' || g.kind === 'ATTRIBUTE_ABSORB') && g.remainingTurns > 0,
        )
      : undefined;
    const resolve = alive ? enemy.gimmicks.find((g) => g.kind === 'RESOLVE') : undefined;

    this.voidRing.visible = hasVoid;
    if (hasVoid) this.voidRing.rotation.z = elapsedSec * 0.35;
    this.absorbRing.visible = Boolean(absorb);
    if (absorb) {
      this.absorbRing.rotation.z = -elapsedSec * 1.1;
      const mat = this.absorbRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(absorb.kind === 'ATTRIBUTE_ABSORB' ? ATTR_HEX[absorb.attr] : 0x8b74ba);
    }
    this.delayRing.visible = alive && delayed;
    this.resolveRing.visible =
      Boolean(resolve) && enemy.hp >= Math.ceil(enemy.maxHp * (resolve?.minHpRatio ?? 1));
  }

  dispose(): void {
    if (this.mixer) {
      this.mixer.stopAllAction();
      if (this.activeModel) this.mixer.uncacheRoot(this.activeModel);
      this.mixer = null;
    }
    if (this.activeModel) {
      disposeClonedMaterials(this.activeModel);
      this.enemyPivot.remove(this.activeModel);
      this.activeModel = null;
    }
    this.gallery?.dispose();
    disposeObjectTree(this.auraGroup);
  }
}
