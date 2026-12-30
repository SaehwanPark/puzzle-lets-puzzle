import * as THREE from 'three';
import { BOARD_PALETTE } from './constants';

let cachedGradientMap: THREE.DataTexture | null = null;
let cachedInkOutlineMat: THREE.MeshBasicMaterial | null = null;

export interface EnemyShaderHandle {
  readonly uRimColor: { value: THREE.Color };
  readonly uRimStrength: { value: number };
  readonly uHitTint: { value: number };
}

/**
 * Crisp 3-step cel-shading ramp used for calm board hazards and framing.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([72, 72, 72, 255, 178, 178, 178, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function getInkOutlineMaterial(): THREE.MeshBasicMaterial {
  if (cachedInkOutlineMat) return cachedInkOutlineMat;
  // Blender Inverse Hull already reverses face winding, so FrontSide culls near faces cleanly.
  cachedInkOutlineMat = new THREE.MeshBasicMaterial({
    color: BOARD_PALETTE.inkOutline,
    side: THREE.FrontSide,
  });
  cachedInkOutlineMat.name = 'Mat_ink_outline';
  return cachedInkOutlineMat;
}

export function disposeSharedMaterials(): void {
  if (cachedGradientMap) {
    cachedGradientMap.dispose();
    cachedGradientMap = null;
  }
  if (cachedInkOutlineMat) {
    cachedInkOutlineMat.dispose();
    cachedInkOutlineMat = null;
  }
}

/**
 * Injects a crisp Fresnel rim light into MeshToonMaterial (fallback/hazard meshes).
 */
export function applyToonRimShading(
  mat: THREE.MeshToonMaterial,
  rimColorHex: number,
  rimStrength: number,
): void {
  const rimCol = new THREE.Color(rimColorHex);
  const key = `toon-rim-${rimColorHex.toString(16)}-${Math.round(rimStrength * 100)}`;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms['uRimColor'] = { value: rimCol };
    shader.uniforms['uRimStrength'] = { value: rimStrength };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uRimColor;
uniform float uRimStrength;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec3 viewDir = normalize(vViewPosition);
  float ndotv = clamp(abs(dot(normalize(vNormal), viewDir)), 0.0, 1.0);
  float rimStep = smoothstep(0.56, 0.72, 1.0 - ndotv);
  outgoingLight += uRimColor * rimStep * uRimStrength;
}
#include <opaque_fragment>`,
      );
  };
}

/**
 * Sleek Fresnel rim + controlled hit-impact edge sheen for PBR enemy meshes.
 * Keeps shading, panel lines, and contours intact on hit instead of washing out to pure white.
 */
function attachEnemyRimUniforms(
  mat: THREE.MeshStandardMaterial,
  rimColorHex: number,
  rimStrength: number,
): void {
  const handle: EnemyShaderHandle = {
    uRimColor: { value: new THREE.Color(rimColorHex) },
    uRimStrength: { value: rimStrength },
    uHitTint: { value: 0 },
  };
  mat.userData['enemyShader'] = handle;
  mat.customProgramCacheKey = () => 'enemy-sleek-pbr-rim';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms['uRimColor'] = handle.uRimColor;
    shader.uniforms['uRimStrength'] = handle.uRimStrength;
    shader.uniforms['uHitTint'] = handle.uHitTint;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform float uHitTint;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec3 viewDir = normalize(vViewPosition);
  vec3 nrm = normalize(vNormal);
  float ndotv = clamp(abs(dot(nrm, viewDir)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.35);
  float edgeBoost = mix(uRimStrength, uRimStrength + 0.95, uHitTint);
  vec3 edgeCol = mix(uRimColor, vec3(0.95, 0.98, 1.0), uHitTint * 0.7);
  outgoingLight += edgeCol * fresnel * edgeBoost;
  // Subtle surface impact sheen preserves dark crevices and bevel highlights.
  outgoingLight = mix(outgoingLight, outgoingLight * 1.18 + vec3(0.14, 0.16, 0.20), uHitTint * 0.42);
}
#include <opaque_fragment>`,
      );
  };
}

/**
 * Convert faceted Blender gem GLBs into crisp, deep optical crystal materials.
 * Avoids heavy candy clearcoat and muddy metallic reflections so all 6 hues read cleanly.
 */
export function convertToGemMaterials(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const srcMat = child.material;
    if (!(srcMat instanceof THREE.MeshStandardMaterial)) return;
    child.castShadow = true;
    child.receiveShadow = false;
    const isPlus = srcMat.name.includes('plus');
    const isInk = srcMat.name.includes('ink');
    if (isInk) {
      const dark = new THREE.MeshStandardMaterial({
        color: srcMat.color.clone(),
        roughness: 0.78,
        metalness: 0.08,
      });
      dark.name = srcMat.name;
      srcMat.dispose();
      child.material = dark;
      return;
    }
    const isCrest = srcMat.name.includes('crest') || srcMat.name.includes('table');
    const isRim = srcMat.name.includes('rim') || srcMat.name.includes('ridge');
    const phys = new THREE.MeshPhysicalMaterial({
      color: srcMat.color.clone(),
      roughness: isPlus ? 0.24 : isCrest ? 0.19 : isRim ? 0.34 : 0.24,
      metalness: isPlus ? 0.54 : isCrest ? 0.08 : isRim ? 0.14 : 0.11,
      clearcoat: isPlus ? 0.2 : 0.34,
      clearcoatRoughness: 0.24,
      reflectivity: 0.65,
      ior: 1.56,
      envMapIntensity: isCrest ? 0.72 : 0.58,
      flatShading: !isPlus,
      emissive: srcMat.emissiveIntensity > 0 ? srcMat.emissive.clone() : srcMat.color.clone(),
      emissiveIntensity:
        srcMat.emissiveIntensity > 0
          ? Math.min(0.14, srcMat.emissiveIntensity)
          : isCrest
            ? 0.06
            : isRim
              ? 0.02
              : 0.04,
    });
    phys.name = srcMat.name;
    srcMat.dispose();
    child.material = phys;
  });
}

/**
 * Convert high-polygon enemy GLBs into sleek satin/metallic PBR materials with Fresnel rim.
 */
export function convertToEnemyMaterials(
  root: THREE.Object3D,
  options?: { readonly rimColorHex?: number; readonly rimStrength?: number },
): void {
  const inkMat = getInkOutlineMaterial();
  const rimColorHex = options?.rimColorHex ?? 0x7dd3fc;
  const rimStrength = options?.rimStrength ?? 0.34;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const srcMat = child.material;
    const matName = srcMat instanceof THREE.Material ? srcMat.name : '';
    const isOutline = child.name.endsWith('_outline') || matName.includes('ink_outline');

    if (isOutline) {
      if (srcMat instanceof THREE.Material && srcMat !== inkMat) srcMat.dispose();
      child.material = inkMat;
      child.castShadow = false;
      child.receiveShadow = false;
      return;
    }

    child.castShadow = true;
    child.receiveShadow = false;

    if (srcMat instanceof THREE.MeshStandardMaterial) {
      const isPrismGlass = matName.includes('prism');
      srcMat.envMapIntensity = isPrismGlass ? 1.65 : 1.25;
      if (isPrismGlass) {
        srcMat.transparent = true;
        srcMat.opacity = Math.min(srcMat.opacity, 0.82);
        srcMat.depthWrite = false;
        srcMat.userData['baseOpacity'] = srcMat.opacity;
      }
      const isEmissive =
        matName.includes('core') ||
        matName.includes('eye') ||
        matName.includes('spark') ||
        matName.includes('slit');
      if (!isEmissive) {
        attachEnemyRimUniforms(srcMat, rimColorHex, rimStrength);
      }
      srcMat.needsUpdate = true;
    }
  });
}

export function convertToToonMaterials(
  root: THREE.Object3D,
  options?: {
    readonly castShadow?: boolean;
    readonly receiveShadow?: boolean;
    readonly rimColorHex?: number;
    readonly rimStrength?: number;
  },
): void {
  const gradientMap = getToonGradientMap();
  const inkMat = getInkOutlineMaterial();
  const castShadow = options?.castShadow ?? false;
  const receiveShadow = options?.receiveShadow ?? false;
  const rimColorHex = options?.rimColorHex ?? 0xbae6fd;
  const rimStrength = options?.rimStrength ?? 0;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const srcMat = child.material;
    const matName = srcMat instanceof THREE.Material ? srcMat.name : '';
    const isOutline = child.name.endsWith('_outline') || matName.includes('ink_outline');

    if (isOutline) {
      if (srcMat instanceof THREE.Material && srcMat !== inkMat) srcMat.dispose();
      child.material = inkMat;
      child.castShadow = false;
      child.receiveShadow = false;
      return;
    }

    child.castShadow = castShadow;
    child.receiveShadow = receiveShadow;

    if (srcMat instanceof THREE.MeshStandardMaterial) {
      const toon = new THREE.MeshToonMaterial({
        color: srcMat.color.clone(),
        gradientMap,
        emissive: srcMat.emissive.clone(),
        emissiveIntensity: srcMat.emissiveIntensity,
        transparent: srcMat.transparent,
        opacity: srcMat.opacity,
      });
      toon.name = srcMat.name;
      if (rimStrength > 0 && !matName.includes('core') && !matName.includes('eye')) {
        applyToonRimShading(toon, rimColorHex, rimStrength);
      }
      srcMat.dispose();
      child.material = toon;
    }
  });
}

export function cloneObjectMaterials(root: THREE.Object3D): void {
  const sharedInk = getInkOutlineMaterial();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child.material === sharedInk) return;
    if (Array.isArray(child.material)) {
      child.material = child.material.map((m) => (m === sharedInk ? m : m.clone()));
    } else if (child.material instanceof THREE.Material) {
      const origHandle = child.material.userData['enemyShader'] as EnemyShaderHandle | undefined;
      const cloned = child.material.clone();
      if (cloned instanceof THREE.MeshStandardMaterial && origHandle !== undefined) {
        attachEnemyRimUniforms(
          cloned,
          origHandle.uRimColor.value.getHex(),
          origHandle.uRimStrength.value,
        );
      }
      child.material = cloned;
    }
  });
}

/**
 * Disposes only cloned materials on an instantiated model while leaving shared
 * geometries owned by AssetStore.templates intact (prevents GPU leaks on zone/enemy swaps).
 */
export function disposeClonedMaterials(root: THREE.Object3D): void {
  const sharedInk = getInkOutlineMaterial();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (Array.isArray(child.material)) {
      for (const m of child.material) {
        if (m !== sharedInk) m.dispose();
      }
    } else if (child.material instanceof THREE.Material && child.material !== sharedInk) {
      child.material.dispose();
    }
  });
}

export function disposeObjectTree(root: THREE.Object3D): void {
  const sharedInk = getInkOutlineMaterial();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    if (Array.isArray(child.material)) {
      for (const m of child.material) {
        if (m !== sharedInk) m.dispose();
      }
    } else if (child.material instanceof THREE.Material && child.material !== sharedInk) {
      child.material.dispose();
    }
  });
}

const badgeTextureCache = new Map<string, THREE.CanvasTexture>();

export function getBadgeTexture(
  text: string,
  fg: string,
  bg: string,
  border: string,
): THREE.CanvasTexture {
  const key = `${text}|${fg}|${bg}|${border}`;
  const existing = badgeTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 6, 52, 52, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 32, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  badgeTextureCache.set(key, tex);
  return tex;
}

export function disposeBadgeTextureCache(): void {
  for (const tex of badgeTextureCache.values()) {
    tex.dispose();
  }
  badgeTextureCache.clear();
}
