import * as THREE from 'three';
import { BOARD_PALETTE } from './constants';

let cachedGradientMap: THREE.DataTexture | null = null;
let cachedInkOutlineMat: THREE.MeshBasicMaterial | null = null;

/**
 * Crisp 3-step cel-shading ramp (Shadow / Midtone / Highlight) matching sheet1-art-bible.png.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([68, 68, 68, 255, 174, 174, 174, 255, 255, 255, 255, 255]);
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
 * Injects a crisp stepped Fresnel rim light and subtle MatCap-style top highlight
 * directly into MeshToonMaterial (single-pass, SwiftShader-safe).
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
  float matcapSpec = step(0.86, max(dot(normalize(vNormal), normalize(vec3(-0.35, 0.7, 0.62))), 0.0));
  outgoingLight += uRimColor * rimStep * uRimStrength;
  outgoingLight += vec3(0.24) * matcapSpec * min(1.0, uRimStrength * 1.4);
}
#include <opaque_fragment>`,
      );
  };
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
      child.material = child.material.clone();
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
