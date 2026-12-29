import * as THREE from 'three';

let cachedGradientMap: THREE.DataTexture | null = null;

/**
 * Crisp 3-step cel-shading ramp (Shadow / Midtone / Highlight) matching sheet1-art-bible.png.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([82, 82, 82, 255, 178, 178, 178, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function disposeSharedGradientMap(): void {
  if (cachedGradientMap) {
    cachedGradientMap.dispose();
    cachedGradientMap = null;
  }
}

export function convertToToonMaterials(
  root: THREE.Object3D,
  options?: { readonly castShadow?: boolean; readonly receiveShadow?: boolean },
): void {
  const gradientMap = getToonGradientMap();
  const castShadow = options?.castShadow ?? false;
  const receiveShadow = options?.receiveShadow ?? false;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = castShadow;
    child.receiveShadow = receiveShadow;

    const srcMat = child.material;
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
      srcMat.dispose();
      child.material = toon;
    }
  });
}

export function cloneObjectMaterials(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (Array.isArray(child.material)) {
      child.material = child.material.map((m) => m.clone());
    } else if (child.material instanceof THREE.Material) {
      child.material = child.material.clone();
    }
  });
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    if (Array.isArray(child.material)) {
      for (const m of child.material) m.dispose();
    } else if (child.material instanceof THREE.Material) {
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
