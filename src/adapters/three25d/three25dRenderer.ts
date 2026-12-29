import * as THREE from 'three';
import type { BoardDimensions, DomainEvent, GameState, GridCoord } from '../../domain/types';
import type { BoardRect, PointerVisualState, StageRendererPort } from '../../ports/renderer';
import { AssetStore } from './assetLoader';
import { BoardBanner3D } from './boardBanner';
import { BoardView3D } from './boardView';
import { EffectsView3D } from './effectsView';
import { EnemyView3D } from './enemyView';
import { HazardView3D } from './hazardView';
import {
  type StageLayout,
  boardPointToWorld,
  clientToCellFromRect,
  computeStageLayout,
} from './layout';
import { disposeBadgeTextureCache, disposeSharedGradientMap } from './materials';
import { Rotate2x2Animator } from './rotateAnim';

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
  private readonly banner = new BoardBanner3D();
  private readonly rotator = new Rotate2x2Animator();
  private readonly boardContainer = new THREE.Group();
  private readonly dividerLine: THREE.Line;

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
    this.renderer.setClearColor(0x11192b, 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.camera = new THREE.OrthographicCamera(-640, 640, 360, -360, -1000, 2000);
    this.camera.position.set(0, 0, 600);
    this.camera.lookAt(0, 0, 0);

    // Lightweight stylized lighting: directional shadow light + ambient fill + subtle rim.
    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(-220, 340, 520);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 50;
    keyLight.shadow.camera.far = 1400;
    keyLight.shadow.camera.left = -760;
    keyLight.shadow.camera.right = 760;
    keyLight.shadow.camera.top = 520;
    keyLight.shadow.camera.bottom = -520;
    keyLight.shadow.bias = -0.001;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
    rimLight.position.set(360, -200, 320);
    this.scene.add(rimLight);

    this.boardView = new BoardView3D(this.assets);
    this.hazardView = new HazardView3D(this.assets, options?.cloudPeekRadius ?? 1);
    this.enemyView = new EnemyView3D(this.assets);

    this.boardContainer.add(this.boardView.root, this.hazardView.root);
    this.scene.add(
      this.boardContainer,
      this.enemyView.root,
      this.effectsView.root,
      this.banner.sprite,
    );

    this.dividerLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 }),
    );
    this.scene.add(this.dividerLine);

    this.layout = computeStageLayout(1280, 720, { rows: 5, cols: 6 });
    this.resize();

    void this.assets.loadAll((key) => {
      if (key === 'board_frame') this.boardView.rebuildFrame();
      else if (key.startsWith('gem_')) this.boardView.rebuildGemTemplates();
      else if (key === 'enemy_pedestal' || key === 'enemy_golem_proto') {
        this.enemyView.rebuildModels();
      }
    });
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
    this.applyScenePlacement();
  }

  private applyScenePlacement(): void {
    const { width, height, leftWidth, boardRect, enemyCenterX, enemyCenterY } = this.layout;
    const bx = boardRect.x + boardRect.width / 2 - width / 2;
    const by = height / 2 - (boardRect.y + boardRect.height / 2);
    this.boardContainer.position.set(bx, by, 0);
    this.boardContainer.scale.setScalar(boardRect.cellSize);

    // Position miniature diorama slightly lower than center so the golem stands squarely in frame.
    const ew = boardPointToWorld(this.layout, enemyCenterX, enemyCenterY);
    const dioScale = Math.max(58, Math.min(108, Math.min(leftWidth * 0.19, height * 0.145)));
    this.enemyView.root.position.set(ew.x, ew.y - dioScale * 0.72, 0);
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
  }

  getBoardRect(): BoardRect {
    return this.layout.boardRect;
  }

  clientToBoardPoint(clientX: number, clientY: number): { readonly x: number; readonly y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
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
    this.effectsView.handleEvents(events, this.layout);
  }

  render(state: GameState, pointer: PointerVisualState, dtMs: number): void {
    const dtSec = Math.min(0.05, Math.max(0.001, dtMs / 1000));
    this.elapsedSec += dtSec;

    this.layout = computeStageLayout(this.layout.width, this.layout.height, state.board.dims);
    this.applyScenePlacement();

    this.rotator.step(dtSec);
    this.effectsView.step(dtSec, state, pointer, this.layout);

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
    this.hazardView.update(state, pointer, this.elapsedSec);
    this.enemyView.update(
      state,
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
    this.boardView.dispose();
    this.hazardView.dispose();
    this.enemyView.dispose();
    this.banner.dispose();
    this.assets.dispose();
    disposeBadgeTextureCache();
    disposeSharedGradientMap();
    this.dividerLine.geometry.dispose();
    (this.dividerLine.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
