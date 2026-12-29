import * as THREE from 'three';
import type { ZoneTheme } from './zoneTheme';

/**
 * Zone 2 atmospheric backdrop: slowly counter-rotating brushed-brass precision rings
 * positioned behind the left enemy diorama at low opacity so silhouettes stay crisp.
 */
export class BackdropRings3D {
  readonly root = new THREE.Group();
  private readonly outerRing: THREE.Mesh;
  private readonly midRing: THREE.Mesh;
  private readonly innerRing: THREE.Mesh;
  private readonly outerTickLines: THREE.LineSegments;
  private readonly outerMat: THREE.MeshBasicMaterial;
  private readonly midMat: THREE.MeshBasicMaterial;
  private readonly innerMat: THREE.MeshBasicMaterial;
  private readonly tickMat: THREE.LineBasicMaterial;

  constructor() {
    this.outerMat = new THREE.MeshBasicMaterial({
      color: 0xc99b52,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.midMat = new THREE.MeshBasicMaterial({
      color: 0x8f542c,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.innerMat = new THREE.MeshBasicMaterial({
      color: 0x3f362c,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.tickMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.2,
    });

    this.outerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.38, 2.43, 72, 1, 0, Math.PI * 1.65),
      this.outerMat,
    );
    this.midRing = new THREE.Mesh(
      new THREE.RingGeometry(1.94, 1.985, 64, 1, 0, Math.PI * 1.35),
      this.midMat,
    );
    this.innerRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.55, 56), this.innerMat);

    // Precision compass degree tick marks along the outer perimeter
    const tickPts: number[] = [];
    const tickCount = 36;
    for (let i = 0; i < tickCount; i += 1) {
      const ang = (Math.PI * 2 * i) / tickCount;
      const len = i % 3 === 0 ? 0.14 : 0.06;
      const r0 = 2.46;
      const r1 = r0 + len;
      tickPts.push(
        Math.cos(ang) * r0,
        Math.sin(ang) * r0,
        0,
        Math.cos(ang) * r1,
        Math.sin(ang) * r1,
        0,
      );
    }
    const tickGeo = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(tickPts, 3),
    );
    this.outerTickLines = new THREE.LineSegments(tickGeo, this.tickMat);

    this.root.add(this.innerRing, this.midRing, this.outerRing, this.outerTickLines);
    this.root.visible = false;
  }

  applyTheme(theme: ZoneTheme): void {
    this.root.visible = theme.showBackdropRings;
    if (!theme.showBackdropRings) return;
    const [c0, c1, c2] = theme.backdropRingColors;
    this.outerMat.color.setHex(c0);
    this.outerMat.opacity = theme.backdropRingOpacity;
    this.midMat.color.setHex(c1);
    this.midMat.opacity = theme.backdropRingOpacity * 0.78;
    this.innerMat.color.setHex(c2);
    this.innerMat.opacity = theme.backdropRingOpacity * 0.9;
    this.tickMat.color.setHex(c0);
    this.tickMat.opacity = theme.backdropRingOpacity * 0.7;
  }

  update(elapsedSec: number): void {
    if (!this.root.visible) return;
    this.outerRing.rotation.z = elapsedSec * 0.08;
    this.outerTickLines.rotation.z = elapsedSec * 0.04;
    this.midRing.rotation.z = -elapsedSec * 0.12;
    this.innerRing.rotation.z = elapsedSec * 0.05;
  }

  dispose(): void {
    this.outerRing.geometry.dispose();
    this.midRing.geometry.dispose();
    this.innerRing.geometry.dispose();
    this.outerTickLines.geometry.dispose();
    this.outerMat.dispose();
    this.midMat.dispose();
    this.innerMat.dispose();
    this.tickMat.dispose();
  }
}
