import * as THREE from 'three';
import { activeTimeScaleFactor } from '../../domain/resolution';
import type { GameState } from '../../domain/types';

/**
 * Lightweight single-quad orthographic vignette & cool time-stop tint overlay.
 * Avoids heavy multi-pass EffectComposer render targets and performs zero DOM mutations.
 */
export class TimeStopOverlay3D {
  readonly mesh: THREE.Mesh;
  private readonly mat: THREE.ShaderMaterial;
  private intensity = 0;
  private slowMoStrength = 0;

  constructor() {
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uIntensity: { value: 0 },
        uSlowMo: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: `
uniform float uIntensity;
uniform float uSlowMo;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 centered = (vUv - 0.5) * vec2(1.18, 1.0);
  float dist = length(centered);
  float vig = smoothstep(0.38, 0.88, dist);
  float edgeGlow = smoothstep(0.62, 0.94, dist);
  vec3 focusTint = vec3(0.06, 0.09, 0.16);
  vec3 chronoTint = vec3(0.24, 0.16, 0.42);
  vec3 col = mix(focusTint, chronoTint, uSlowMo);
  float pulse = 0.92 + 0.08 * sin(uTime * 6.0);
  float ring = smoothstep(0.56, 0.585, dist) * (1.0 - smoothstep(0.585, 0.61, dist)) * uSlowMo * 0.22;
  float alpha = clamp(vig * uIntensity * 0.56 + edgeGlow * uSlowMo * 0.22 * pulse + ring, 0.0, 0.62);
  vec3 outCol = mix(col, vec3(0.65, 0.55, 0.98), clamp(ring * 3.0, 0.0, 0.85));
  gl_FragColor = vec4(outCol, alpha);
}`,
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.position.set(0, 0, 420);
    this.mesh.renderOrder = 25;
    this.mesh.visible = false;
  }

  resize(width: number, height: number): void {
    this.mesh.scale.set(width, height, 1);
  }

  reset(): void {
    this.intensity = 0;
    this.slowMoStrength = 0;
    this.mesh.visible = false;
  }

  update(state: GameState, dtSec: number, elapsedSec: number): void {
    const dragging = state.phase.kind === 'HOLDING' || state.phase.kind === 'MOVING';
    const slowed = activeTimeScaleFactor(state.activeBuffs) < 1;
    const targetIntensity = slowed ? 1.0 : dragging ? 0.52 : 0.0;
    const targetSlowMo = slowed ? 1.0 : 0.0;
    const rate = Math.min(1, dtSec * 8);

    this.intensity += (targetIntensity - this.intensity) * rate;
    this.slowMoStrength += (targetSlowMo - this.slowMoStrength) * rate;

    if (this.intensity < 0.01 && this.slowMoStrength < 0.01) {
      this.mesh.visible = false;
      return;
    }

    this.mesh.visible = true;
    const uInt = this.mat.uniforms['uIntensity'];
    const uSlow = this.mat.uniforms['uSlowMo'];
    const uTime = this.mat.uniforms['uTime'];
    if (uInt) uInt.value = this.intensity;
    if (uSlow) uSlow.value = this.slowMoStrength;
    if (uTime) uTime.value = elapsedSec;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}
