import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BoardDimensions, DomainEvent, GameState, GridCoord } from '../../domain/types';
import type {
  BoardRect,
  PointerVisualState,
  ScreenPoint,
  StageRendererPort,
} from '../../ports/renderer';
import { AssetStore } from './assetLoader';
import { BoardBanner3D } from './boardBanner';
import { BoardView3D } from './boardView';
import { BOARD_PALETTE, ENEMY_ARCHETYPE_KEYS, type EnemyArchetypeKey } from './constants';
import { EffectsView3D } from './effectsView';
import { EnemyView3D } from './enemyView';
import { HazardView3D } from './hazardView';
import {
  type StageLayout,
  boardPointToWorld,
  clientToCellFromRect,
  computeStageLayout,
} from './layout';
import { disposeBadgeTextureCache, disposeSharedMaterials } from './materials';
import { Rotate2x2Animator } from './rotateAnim';
import { TimeStopOverlay3D } from './timeStopOverlay';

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
  private readonly enemyView: EnemyView3D;
  private readonly effectsView = new EffectsView3D();
  private readonly timeStopOverlay = new TimeStopOverlay3D();
  private readonly banner = new BoardBanner3D();
  private readonly rotator = new Rotate2x2Animator();
  private readonly boardContainer = new THREE.Group();
  private readonly dividerLine: THREE.Line;
  private readonly anchorScratch = new THREE.Vector3();
  private readonly envRT: THREE.WebGLRenderTarget;

  private layout: StageLayout;
  private elapsedSec = 0;

  constructor(canvas: HTMLCanvasElement, options?: { readonly cloudPeekRadius?: number }) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x0f1520, 1);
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

    // Sleek studio lighting: cool sky fill + upper-left key + crisp cyan rim + subtle warm bounce.
    // Kept restrained so the PMREM environment adds crisp facet glints without washing out gems/stone.
    this.scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.58));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.14));

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.05);
    keyLight.position.set(-340, 440, 460);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 50;
    keyLight.shadow.camera.far = 1400;
    keyLight.shadow.camera.left = -760;
    keyLight.shadow.camera.right = 760;
    keyLight.shadow.camera.top = 520;
    keyLight.shadow.camera.bottom = -520;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.08;
    keyLight.shadow.radius = 2.5;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.92);
    rimLight.position.set(380, 120, 260);
    this.scene.add(rimLight);

    const bounceLight = new THREE.DirectionalLight(0xfde68a, 0.28);
    bounceLight.position.set(220, -320, 240);
    this.scene.add(bounceLight);

    this.boardView = new BoardView3D(this.assets);
    this.hazardView = new HazardView3D(this.assets, options?.cloudPeekRadius ?? 1);
    this.enemyView = new EnemyView3D(this.assets);

    this.boardContainer.add(this.boardView.root, this.hazardView.root);
    this.scene.add(
      this.boardContainer,
      this.enemyView.root,
      this.effectsView.root,
      this.timeStopOverlay.mesh,
      this.banner.sprite,
    );

    this.dividerLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({
        color: BOARD_PALETTE.midSlate,
        transparent: true,
        opacity: 0.55,
      }),
    );
    this.scene.add(this.dividerLine);

    this.layout = computeStageLayout(1280, 720, { rows: 5, cols: 6 });
    this.resize();

    const enemySet = new Set<string>(ENEMY_ARCHETYPE_KEYS);
    void this.assets.loadAll((key) => {
      if (key === 'board_frame') this.boardView.rebuildFrame();
      else if (key.startsWith('gem_')) this.boardView.rebuildGemTemplates();
      else if (key === 'enemy_pedestal') this.enemyView.rebuildPedestal();
      else if (enemySet.has(key)) {
        this.enemyView.rebuildArchetypeIfMatches(key as EnemyArchetypeKey);
      } else if (key.startsWith('hazard_')) {
        this.hazardView.rebuildAsset(key);
      }
    });
  }

  getDebugSnapshot(): {
    readonly isWebGL2: boolean;
    readonly enemyArchetype: string;
    readonly enemyAnimState: string;
    readonly enemyClips: readonly string[];
    readonly activeProjectiles: number;
  } {
    return {
      isWebGL2: this.renderer.capabilities.isWebGL2,
      enemyArchetype: this.enemyView.getActiveArchetype(),
      enemyAnimState: this.enemyView.getCurrentAnimState(),
      enemyClips: this.enemyView.getLoadedClipNames(),
      activeProjectiles: this.effectsView.activeProjectiles,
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

    this.layout = computeStageLayout(cssWidth, cssHeight, { rows: 5, cols: 6 });
    this.timeStopOverlay.resize(cssWidth, cssHeight);
    this.applyScenePlacement();
  }

  private applyScenePlacement(): void {
    const { width, height, leftWidth, boardRect, enemyCenterX, enemyCenterY } = this.layout;
    const bx = boardRect.x + boardRect.width / 2 - width / 2;
    const by = height / 2 - (boardRect.y + boardRect.height / 2);
    this.boardContainer.position.set(bx, by, 0);
    this.boardContainer.scale.setScalar(boardRect.cellSize);

    const ew = boardPointToWorld(this.layout, enemyCenterX, enemyCenterY);
    const dioScale = Math.max(54, Math.min(92, Math.min(leftWidth * 0.168, height * 0.126)));
    this.enemyView.root.position.set(ew.x, ew.y - dioScale * 0.36, 0);
    this.enemyView.root.scale.setScalar(dioScale);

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
  }

  getBoardRect(): BoardRect {
    return this.layout.boardRect;
  }

  getEnemySpeechAnchor(): ScreenPoint {
    this.enemyView.getSpeechAnchorWorld(this.anchorScratch);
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

  onEvents(events: readonly DomainEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'ORB_ROTATED_2X2') {
        this.rotator.trigger(ev.anchor);
      }
    }
    this.enemyView.onEvents(events);
    this.effectsView.handleEvents(events, this.layout);
  }

  render(state: GameState, pointer: PointerVisualState, dtMs: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    this.elapsedSec += dtSec;

    this.layout = computeStageLayout(this.layout.width, this.layout.height, state.board.dims);
    this.applyScenePlacement();

    this.rotator.step(dtSec);
    this.effectsView.step(dtSec, state, pointer, this.layout);
    this.timeStopOverlay.update(state, dtSec, this.elapsedSec);

    if (this.effectsView.screenShake > 0.25) {
      this.camera.position.x = (Math.random() - 0.5) * this.effectsView.screenShake;
      this.camera.position.y = (Math.random() - 0.5) * this.effectsView.screenShake;
    } else {
      this.camera.position.x = 0;
      this.camera.position.y = 0;
    }

    this.boardView.update(
      state,
      pointer,
      this.layout.boardRect,
      this.rotator,
      this.effectsView.wireZapFlash,
    );
    this.hazardView.update(state, pointer, this.elapsedSec, this.effectsView.wireZapFlash);
    this.enemyView.update(
      state,
      dtSec,
      this.elapsedSec,
      this.effectsView.enemyHitFlash,
      this.effectsView.enemyShake,
      this.effectsView.enemyRecoil,
    );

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
    this.effectsView.dispose();
    this.timeStopOverlay.dispose();
    this.boardView.dispose();
    this.hazardView.dispose();
    this.enemyView.dispose();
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
