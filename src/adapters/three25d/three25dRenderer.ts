import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  BoardDimensions,
  DomainEvent,
  EnemyState,
  GameState,
  GridCoord,
} from '../../domain/types';
import type {
  AssetLoadStatus,
  BoardRect,
  PointerVisualState,
  ScreenPoint,
  StageContext,
  StageRendererPort,
} from '../../ports/renderer';
import { impactSchedule } from '../strike-timing';
import { AssetStore } from './assetLoader';
import { BackdropRings3D } from './backdropRings';
import { BoardBanner3D } from './boardBanner';
import { BoardView3D } from './boardView';
import { type AssetKey, ENEMY_ARCHETYPE_KEYS, type EnemyArchetypeKey } from './constants';
import { EffectsView3D } from './effectsView';
import { EnemyView3D } from './enemyView';
import { liveGuard } from './galleryMotion';
import { GalleryWard } from './galleryWard';
import { HazardView3D } from './hazardView';
import {
  type StageLayout,
  boardPointToWorld,
  clientToCellFromRect,
  computeStageLayout,
  enemyWorld,
} from './layout';
import { disposeBadgeTextureCache, disposeSharedMaterials } from './materials';
import { Rotate2x2Animator } from './rotateAnim';
import { TimeStopOverlay3D } from './timeStopOverlay';
import { ZoneBackdrop3D } from './zoneBackdrop';
import { type ZoneId, type ZoneTheme, getZoneTheme, stageTheme } from './zoneTheme';

export function isWebGL2Available(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2');
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * Three.js 2.5D orthographic renderer (WebGL2 default) behind StageRendererPort.
 * Board input stays purely 2D math against BoardRect — zero raycasting.
 */
export class Three25DRenderer implements StageRendererPort {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.OrthographicCamera;
  private readonly assets = new AssetStore();
  private readonly boardView: BoardView3D;
  private readonly hazardView: HazardView3D;
  private readonly enemyViews: [EnemyView3D, ...EnemyView3D[]];
  private readonly zoneBackdrop = new ZoneBackdrop3D();
  private readonly ward = new GalleryWard();
  private readonly backdropRings = new BackdropRings3D();
  private readonly effectsView = new EffectsView3D();
  private readonly timeStopOverlay = new TimeStopOverlay3D();
  private readonly banner = new BoardBanner3D();
  private readonly rotator = new Rotate2x2Animator();
  private readonly boardContainer = new THREE.Group();
  private readonly dividerLine: THREE.Line;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly bounceLight: THREE.DirectionalLight;
  private readonly anchorScratch = new THREE.Vector3();
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly onAssetLoadStatus?: (status: AssetLoadStatus) => void;
  private readonly enemySet = new Set<string>(ENEMY_ARCHETYPE_KEYS);

  private activeZone: ZoneId = 1;
  private backdrop: StageContext['backdrop'] = 'gallery';
  private activeFloorNumber: number | null = 1;
  private activeTheme: ZoneTheme = getZoneTheme(1);
  private layout: StageLayout;
  private boardDims = { rows: 5, cols: 6 };
  private elapsedSec = 0;
  private readonly delayedEnemyEvents: { delaySec: number; event: DomainEvent }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    options?: {
      readonly cloudPeekRadius?: number;
      readonly onAssetLoadStatus?: (status: AssetLoadStatus) => void;
    },
  ) {
    this.canvas = canvas;
    if (options?.onAssetLoadStatus) {
      this.onAssetLoadStatus = options.onAssetLoadStatus;
    }
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(this.activeTheme.clearColor, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // One-time studio PMREM environment for crisp gem facet reflections and satin enemy metals.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.28;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.OrthographicCamera(-640, 640, 360, -360, -1000, 2000);
    this.camera.position.set(0, 0, 600);
    this.camera.lookAt(0, 0, 0);

    // Zone-driven lighting rig: Zone 1 keeps cool cyan-white rim; Zone 2 shifts warm amber/copper.
    this.hemiLight = new THREE.HemisphereLight(
      this.activeTheme.hemiSky,
      this.activeTheme.hemiGround,
      this.activeTheme.hemiIntensity,
    );
    this.ambientLight = new THREE.AmbientLight(0xffffff, this.activeTheme.ambientIntensity);
    this.scene.add(this.hemiLight, this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(
      this.activeTheme.keyColor,
      this.activeTheme.keyIntensity,
    );
    this.keyLight.position.set(-340, 440, 460);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 50;
    this.keyLight.shadow.camera.far = 1400;
    this.keyLight.shadow.camera.left = -760;
    this.keyLight.shadow.camera.right = 760;
    this.keyLight.shadow.camera.top = 520;
    this.keyLight.shadow.camera.bottom = -520;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.08;
    this.keyLight.shadow.radius = 2.5;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(
      this.activeTheme.rimColor,
      this.activeTheme.rimIntensity,
    );
    this.rimLight.position.set(380, 120, 260);
    this.scene.add(this.rimLight);

    this.bounceLight = new THREE.DirectionalLight(
      this.activeTheme.bounceColor,
      this.activeTheme.bounceIntensity,
    );
    this.bounceLight.position.set(220, -320, 240);
    this.scene.add(this.bounceLight);

    this.boardView = new BoardView3D(this.assets);
    this.hazardView = new HazardView3D(this.assets, options?.cloudPeekRadius ?? 1);
    this.enemyViews = [new EnemyView3D(this.assets)];

    this.boardContainer.add(this.boardView.root, this.hazardView.root);
    this.scene.add(
      this.zoneBackdrop.root,
      this.backdropRings.root,
      this.boardContainer,
      this.enemyViews[0].root,
      this.ward.mesh,
      this.effectsView.root,
      this.timeStopOverlay.mesh,
      this.banner.sprite,
    );

    this.dividerLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: this.activeTheme.dividerColor,
        transparent: true,
        opacity: 0.55,
      }),
    );
    this.scene.add(this.dividerLine);

    this.layout = computeStageLayout(1280, 720, this.boardDims);
    this.resize();
    this.applyZoneTheme(this.activeTheme, this.activeFloorNumber);

    void this.assets.loadInitialThenPrefetch(
      (key) => this.handleAssetLoaded(key),
      (status) => this.onAssetLoadStatus?.(status),
    );
  }

  private handleAssetLoaded(key: AssetKey): void {
    if (key === 'board_frame' || key === 'board_frame_z2' || key === 'board_frame_z3') {
      if (key === this.activeTheme.boardFrameKey) this.boardView.rebuildFrame();
    } else if (key.startsWith('gem_')) {
      this.boardView.rebuildGemTemplates();
    } else if (
      key === 'enemy_pedestal' ||
      key === 'enemy_pedestal_z2' ||
      key === 'enemy_pedestal_z3'
    ) {
      if (key === this.activeTheme.pedestalKey)
        this.enemyViews.forEach((view) => view.rebuildPedestal());
    } else if (this.enemySet.has(key)) {
      this.enemyViews.forEach((view) => view.rebuildArchetypeIfMatches(key as EnemyArchetypeKey));
    } else if (key.startsWith('hazard_')) {
      this.hazardView.rebuildAsset(key);
    }
  }

  private applyZoneTheme(theme: ZoneTheme, floorNumber: number | null): void {
    this.activeTheme = theme;
    this.renderer.setClearColor(theme.clearColor, 1);
    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.ambientLight.intensity = theme.ambientIntensity;
    this.keyLight.color.setHex(theme.keyColor);
    this.keyLight.intensity = theme.keyIntensity;
    this.rimLight.color.setHex(theme.rimColor);
    this.rimLight.intensity = theme.rimIntensity;
    this.bounceLight.color.setHex(theme.bounceColor);
    this.bounceLight.intensity = theme.bounceIntensity;
    const divMat = this.dividerLine.material;
    if (divMat instanceof THREE.LineBasicMaterial) {
      divMat.color.setHex(theme.dividerColor);
    }
    this.zoneBackdrop.setZone(theme.id, this.backdrop);
    this.backdropRings.applyTheme(theme);
    this.boardView.setZoneTheme(theme);
    this.enemyViews.forEach((view) => view.setZoneTheme(theme, floorNumber));
  }

  setStageContext(context: StageContext): void {
    if (
      this.activeZone === context.zone &&
      this.activeFloorNumber === context.floorNumber &&
      this.backdrop === context.backdrop
    ) {
      return;
    }
    const zoneChanged = this.activeZone !== context.zone;
    this.activeZone = context.zone;
    this.backdrop = context.backdrop;
    this.activeFloorNumber = context.floorNumber;
    const theme = stageTheme(context);
    this.applyZoneTheme(theme, context.floorNumber);
    if (zoneChanged || context.zone !== 1) {
      void this.assets.ensureZoneLoaded(
        context.zone,
        (key) => this.handleAssetLoaded(key),
        (status) => this.onAssetLoadStatus?.(status),
      );
    }
  }

  getDebugSnapshot(): {
    readonly isWebGL2: boolean;
    readonly zone: ZoneId;
    readonly floorNumber: number | null;
    readonly frameKey: string;
    readonly pedestalKey: string;
    readonly enemyArchetype: string;
    readonly enemyAnimState: string;
    readonly enemyClips: readonly string[];
    readonly activeProjectiles: number;
    readonly loadedAssets: readonly string[];
    readonly memory: { readonly geometries: number; readonly textures: number };
  } {
    return {
      isWebGL2: this.renderer.capabilities.isWebGL2,
      zone: this.activeZone,
      floorNumber: this.activeFloorNumber,
      frameKey: this.boardView.getActiveFrameKey(),
      pedestalKey: this.enemyViews[0].getActivePedestalKey(),
      enemyArchetype: this.enemyViews[0].getActiveArchetype(),
      enemyAnimState: this.enemyViews[0].getCurrentAnimState(),
      enemyClips: this.enemyViews[0].getLoadedClipNames(),
      activeProjectiles: this.effectsView.activeProjectiles,
      loadedAssets: this.assets.getLoadedAssetKeys(),
      memory: {
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
      },
    };
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const cssWidth = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const cssHeight = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));

    this.renderer.setSize(cssWidth, cssHeight, false);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    this.camera.left = -cssWidth / 2;
    this.camera.right = cssWidth / 2;
    this.camera.top = cssHeight / 2;
    this.camera.bottom = -cssHeight / 2;
    this.camera.updateProjectionMatrix();

    this.layout = computeStageLayout(cssWidth, cssHeight, this.boardDims, this.layout.enemyIds);
    this.timeStopOverlay.resize(cssWidth, cssHeight);
    this.applyScenePlacement();
  }

  private applyScenePlacement(actors?: readonly EnemyState[]): void {
    const { width, height, leftWidth, boardRect, enemyCenterX, enemyCenterY } = this.layout;
    const bx = boardRect.x + boardRect.width / 2 - width / 2;
    const by = height / 2 - (boardRect.y + boardRect.height / 2);
    this.boardContainer.position.set(bx, by, 0);
    this.boardContainer.scale.setScalar(boardRect.cellSize);

    const ew = boardPointToWorld(this.layout, enemyCenterX, enemyCenterY);
    const dioScale = Math.max(54, Math.min(92, Math.min(leftWidth * 0.168, height * 0.126)));
    const ids = this.layout.enemyIds;
    while (ids.length > this.enemyViews.length) {
      const partner = new EnemyView3D(this.assets);
      partner.setZoneTheme(this.activeTheme, this.activeFloorNumber);
      this.enemyViews.push(partner);
      this.scene.add(partner.root);
    }
    this.enemyViews.forEach((view, i) => {
      const slot = enemyWorld(this.layout, ids[i]);
      // Rig proportions, never target IDs, determine the footprint. Fallen slots stay put.
      const figure = actors?.[i]?.figure;
      const instrument =
        figure === 'gate' ||
        figure === 'pendulum' ||
        figure === 'balance' ||
        figure === 'sluice' ||
        figure === 'mantle' ||
        figure === 'crucible';
      const pairScale =
        figure === 'gate' || figure === 'mantle'
          ? 0.574
          : figure === 'pendulum'
            ? 0.532
            : figure === 'crucible'
              ? 0.6
              : 0.62;
      const scale = dioScale * (ids.length === 3 ? 0.46 : ids.length === 2 ? pairScale : 1);
      const floor = instrument
        ? dioScale * (ids.length === 1 ? 1.28 : 1.025)
        : figure === 'patrol' ||
            figure === 'rotor' ||
            figure === 'courier' ||
            figure === 'skimmer' ||
            figure === 'ladle'
          ? scale * 0.84
          : scale * 0.36;
      view.root.visible = i === 0 || i < ids.length;
      view.root.position.set(slot.x, slot.y - floor, 0);
      view.root.scale.setScalar(scale);
    });
    this.zoneBackdrop.layout(leftWidth, width, height);
    this.backdropRings.root.position.set(ew.x, ew.y + dioScale * 0.65, -220);
    this.backdropRings.root.scale.setScalar(dioScale * 1.1);

    const divX = leftWidth - width / 2;
    this.dividerLine.geometry.dispose();
    this.dividerLine.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [divX, height / 2 - 24, -40, divX, -height / 2 + 24, -40],
        3,
      ),
    );
  }

  reset(): void {
    this.rotator.reset();
    this.effectsView.reset();
    this.timeStopOverlay.reset();
    this.delayedEnemyEvents.length = 0;
  }

  getBoardRect(): BoardRect {
    return this.layout.boardRect;
  }

  getEnemySpeechAnchor(): ScreenPoint {
    this.enemyViews[0].getSpeechAnchorWorld(this.anchorScratch);
    this.anchorScratch.project(this.camera);
    return {
      x: (this.anchorScratch.x * 0.5 + 0.5) * this.layout.width,
      y: (-this.anchorScratch.y * 0.5 + 0.5) * this.layout.height,
    };
  }

  clientToBoardPoint(clientX: number, clientY: number): { readonly x: number; readonly y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  clientToCell(clientX: number, clientY: number, dims: BoardDimensions): GridCoord | null {
    const pt = this.clientToBoardPoint(clientX, clientY);
    return clientToCellFromRect(pt.x, pt.y, this.layout.boardRect, dims);
  }

  private sendEnemyEvents(events: readonly DomainEvent[]): void {
    const { enemyIds } = this.layout;
    if (enemyIds.length <= 1) this.enemyViews[0].onEvents(events);
    else enemyIds.forEach((id, i) => this.enemyViews[i]?.onEvents(events, id));
  }

  onEvents(events: readonly DomainEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'ORB_ROTATED_2X2') {
        this.rotator.trigger(ev.anchor);
      }
    }
    const timing = impactSchedule(events);
    const immediateForEnemy: DomainEvent[] = [];
    for (const ev of events) {
      if (timing.last && (ev.type === 'ENEMY_DAMAGED' || ev.type === 'FOLLOW_UP_RESOLVED')) {
        this.delayedEnemyEvents.push({
          delaySec: timing.byTarget.get(ev.enemyId) ?? timing.last,
          event: ev,
        });
        continue;
      }
      if (timing.last && ev.type === 'BATTLE_WON') {
        this.delayedEnemyEvents.push({ delaySec: timing.last + 0.14, event: ev });
        continue;
      }
      immediateForEnemy.push(ev);
    }
    this.sendEnemyEvents(immediateForEnemy);
    this.effectsView.handleEvents(events, this.layout, timing);
  }

  render(state: GameState, pointer: PointerVisualState, dtMs: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    this.elapsedSec += dtSec;

    this.boardDims = state.board.dims;
    this.layout = computeStageLayout(
      this.layout.width,
      this.layout.height,
      state.board.dims,
      state.encounter.enemies.map((enemy) => enemy.id),
    );
    this.applyScenePlacement(state.encounter.enemies);

    this.rotator.step(dtSec);
    this.zoneBackdrop.update(this.elapsedSec);
    this.backdropRings.update(this.elapsedSec);
    this.effectsView.step(dtSec, state, pointer, this.layout);
    this.timeStopOverlay.update(state, dtSec, this.elapsedSec);

    if (this.effectsView.screenShake > 0.25) {
      this.camera.position.x = (Math.random() - 0.5) * this.effectsView.screenShake;
      this.camera.position.y = (Math.random() - 0.5) * this.effectsView.screenShake;
    } else {
      this.camera.position.x = 0;
      this.camera.position.y = 0;
    }

    for (let i = this.delayedEnemyEvents.length - 1; i >= 0; i -= 1) {
      const pending = this.delayedEnemyEvents[i];
      if (!pending) continue;
      pending.delaySec -= dtSec;
      if (pending.delaySec <= 0) {
        this.sendEnemyEvents([pending.event]);
        this.delayedEnemyEvents.splice(i, 1);
      }
    }

    const covered = this.hazardView.update(
      state,
      pointer,
      this.elapsedSec,
      this.effectsView.wireZapFlash,
    );
    this.boardView.update(
      state,
      pointer,
      this.layout.boardRect,
      this.rotator,
      this.effectsView.wireZapFlash,
      covered,
    );
    const guard = liveGuard(state.encounter);
    this.ward.update(guard, this.layout, this.elapsedSec);
    state.encounter.enemies.forEach((enemy, i) => {
      this.enemyViews[i]?.update(
        enemy,
        dtSec,
        this.elapsedSec,
        this.effectsView.enemyHitFlash,
        this.effectsView.enemyShake,
        this.effectsView.enemyRecoil,
        state.encounter.enemies.length > 1,
        state.phase,
        guard?.from === enemy.id,
      );
    });

    const { boardRect } = this.layout;
    const bannerCenter = boardPointToWorld(
      this.layout,
      boardRect.x + boardRect.width / 2,
      boardRect.y - 12,
    );
    this.banner.update(state, boardRect.width, bannerCenter.x, bannerCenter.y);

    this.renderer.render(this.scene, this.camera);
  }

  destroy(): void {
    this.ward.dispose();
    this.zoneBackdrop.dispose();
    this.backdropRings.dispose();
    this.effectsView.dispose();
    this.timeStopOverlay.dispose();
    this.boardView.dispose();
    this.hazardView.dispose();
    this.enemyViews.forEach((view) => view.dispose());
    this.banner.dispose();
    this.assets.dispose();
    disposeBadgeTextureCache();
    disposeSharedMaterials();
    this.scene.environment = null;
    this.envRT.dispose();
    this.dividerLine.geometry.dispose();
    (this.dividerLine.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
