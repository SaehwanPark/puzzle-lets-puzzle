import * as THREE from 'three';
import { ORB_HEX } from './constants';
import type { OrbColor } from '../../domain/types';

interface RouletteSlot {
  readonly group: THREE.Group;
  readonly metalRing: THREE.Mesh;
  readonly phaseArc: THREE.Mesh;
  readonly phaseMat: THREE.MeshBasicMaterial;
  readonly glowRing: THREE.Mesh;
  readonly glowMat: THREE.MeshBasicMaterial;
  readonly pip: THREE.Mesh;
  readonly pipMat: THREE.MeshBasicMaterial;
}

/**
 * Polished cell-top roulette indicator: thin brushed-metal bezel, orbiting phase pointer,
 * and subtle color-transition glow previewing the upcoming orb color without cluttering the gem.
 */
export class RouletteRingPool3D {
  private readonly items: RouletteSlot[] = [];
  private cursor = 0;

  private readonly bezelGeo = new THREE.RingGeometry(0.422, 0.452, 40);
  private readonly bezelMat = new THREE.MeshStandardMaterial({
    color: 0xd4b472,
    metalness: 0.88,
    roughness: 0.24,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
  });
  private readonly tickGeo = new THREE.PlaneGeometry(0.022, 0.058);
  private readonly tickMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
  });
  private readonly phaseGeo = new THREE.RingGeometry(0.39, 0.416, 36, 1, 0, Math.PI * 1.4);
  private readonly glowGeo = new THREE.RingGeometry(0.355, 0.455, 36);
  private readonly pipGeo = new THREE.CircleGeometry(0.036, 12);

  constructor(private readonly parent: THREE.Group) {}

  begin(): void {
    this.cursor = 0;
  }

  place(
    x: number,
    y: number,
    angleRad: number,
    progress01: number,
    nextColor: OrbColor,
    paused: boolean,
    elapsedSec: number,
  ): void {
    let slot = this.items[this.cursor];
    if (!slot) {
      const group = new THREE.Group();
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      });
      const glowRing = new THREE.Mesh(this.glowGeo, glowMat);
      glowRing.renderOrder = 13;

      const metalRing = new THREE.Mesh(this.bezelGeo, this.bezelMat);
      metalRing.renderOrder = 14;
      for (let i = 0; i < 4; i += 1) {
        const ang = Math.PI * 0.5 * i;
        const tick = new THREE.Mesh(this.tickGeo, this.tickMat);
        tick.position.set(Math.cos(ang) * 0.442, Math.sin(ang) * 0.442, 0.002);
        tick.rotation.z = ang + Math.PI * 0.5;
        tick.renderOrder = 15;
        metalRing.add(tick);
      }

      const phaseMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      });
      const phaseArc = new THREE.Mesh(this.phaseGeo, phaseMat);
      phaseArc.renderOrder = 15;

      const pipMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      });
      const pip = new THREE.Mesh(this.pipGeo, pipMat);
      pip.renderOrder = 16;

      group.add(glowRing, metalRing, phaseArc, pip);
      this.parent.add(group);
      slot = { group, metalRing, phaseArc, phaseMat, glowRing, glowMat, pip, pipMat };
      this.items.push(slot);
    }
    this.cursor += 1;

    const clamped = Math.max(0, Math.min(1, progress01));
    const accentHex = paused ? 0x64748b : ORB_HEX[nextColor].base;
    const pipHex = paused ? 0x94a3b8 : ORB_HEX[nextColor].light;
    // Glow swells smoothly as the cycle approaches transition to nextColor.
    const idlePulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.0);
    const transitionBoost = clamped > 0.72 ? (clamped - 0.72) / 0.28 : 0;

    slot.group.position.set(x, y, 0.42);
    slot.group.visible = true;
    slot.metalRing.rotation.z = paused ? 0 : angleRad * 0.22;
    slot.phaseArc.rotation.z = -angleRad;
    slot.phaseMat.color.setHex(accentHex);
    slot.phaseMat.opacity = paused ? 0.38 : 0.68 + transitionBoost * 0.26;
    slot.glowMat.color.setHex(accentHex);
    slot.glowMat.opacity = paused ? 0.08 : 0.14 + idlePulse * 0.08 + transitionBoost * 0.26;
    slot.glowRing.scale.setScalar(1.0 + transitionBoost * 0.05);

    const pipAngle = Math.PI * 0.5 - angleRad;
    slot.pip.position.set(Math.cos(pipAngle) * 0.435, Math.sin(pipAngle) * 0.435, 0.008);
    slot.pipMat.color.setHex(pipHex);
    slot.pipMat.opacity = paused ? 0.4 : 0.96;
  }

  end(): void {
    for (let i = this.cursor; i < this.items.length; i += 1) {
      const slot = this.items[i];
      if (slot) slot.group.visible = false;
    }
  }

  dispose(): void {
    for (const slot of this.items) {
      slot.phaseMat.dispose();
      slot.glowMat.dispose();
      slot.pipMat.dispose();
      slot.group.removeFromParent();
    }
    this.items.length = 0;
    this.bezelGeo.dispose();
    this.bezelMat.dispose();
    this.tickGeo.dispose();
    this.tickMat.dispose();
    this.phaseGeo.dispose();
    this.glowGeo.dispose();
    this.pipGeo.dispose();
  }
}
