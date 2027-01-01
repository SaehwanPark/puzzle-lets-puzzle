import * as THREE from 'three';
import type { StageContext } from '../../ports/renderer';
import { BattlePlates } from './galleryPlates';
import type { ZoneId } from './zoneTheme';

/**
 * Architectural atmospheric backdrop strictly confined to the left enemy battlefield zone.
 * Keep the procedural stage as a fallback until both renders are ready.
 */
export class ZoneBackdrop3D {
  readonly root = new THREE.Group();
  private readonly plane: THREE.Mesh;
  private readonly mat: THREE.ShaderMaterial;
  private readonly plates = new Map<StageContext['backdrop'], BattlePlates>();
  private active: BattlePlates | undefined;

  constructor() {
    this.mat = new THREE.ShaderMaterial({
      transparent: false,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uZone: { value: 1.0 },
        uTime: { value: 0.0 },
        uAspect: { value: 0.85 },
      },
      vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: `
uniform float uZone;
uniform float uTime;
uniform float uAspect;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// Smooth architectural silhouette helpers for all 3 zones
float band(float x, float center, float halfW, float feather) {
  return 1.0 - smoothstep(halfW - feather, halfW + feather, abs(x - center));
}

void main() {
  vec2 uv = vUv;
  float x = uv.x;
  float y = uv.y;
  vec2 p = vec2((x - 0.5) * uAspect, y - 0.42);
  float radial = length(p * vec2(1.0, 1.15));

  vec3 col = vec3(0.043, 0.051, 0.078); // #0b0d14 base obsidian

  if (uZone < 1.5) {
    // Zone 1: Stone Colonnade (석조 회랑) — flanking basalt pillars, recessed arch, cool floor mist, diagonal shaft
    vec3 skyTop = vec3(0.052, 0.064, 0.094);
    vec3 midWall = vec3(0.086, 0.102, 0.132);
    vec3 floorTone = vec3(0.070, 0.086, 0.116);
    col = mix(floorTone, skyTop, smoothstep(0.18, 0.92, y));

    // Distant horizon recess behind pedestal
    float horizon = smoothstep(0.14, 0.27, y) * (1.0 - smoothstep(0.27, 0.85, y));
    col = mix(col, midWall, horizon * 0.65);

    // Subtle stone course lines on distant back wall
    float masonry = smoothstep(0.94, 1.0, sin(y * 125.0)) * 0.018;
    col += vec3(0.58, 0.66, 0.78) * masonry * horizon * (1.0 - smoothstep(0.26, 0.5, abs(x - 0.5)));

    // Central recessed Romanesque/Gothic bay arch
    vec2 ap = vec2((x - 0.5) * 1.45, (y - 0.48) * 1.15);
    float archDist = length(ap);
    float archInner = step(y, 0.48) * band(x, 0.5, 0.28, 0.01) + step(0.48, y) * (1.0 - smoothstep(0.39, 0.415, archDist));
    archInner = clamp(archInner, 0.0, 1.0);
    float archEdge = band(archDist, 0.41, 0.018, 0.008) * step(0.46, y);
    col = mix(col, col * 0.76, archInner * 0.48);
    col += vec3(0.12, 0.145, 0.185) * archEdge * 0.85;

    // Foreground & midground paired basalt colonnade pillars
    float pL1 = band(x, 0.085, 0.048, 0.008);
    float pR1 = band(x, 0.915, 0.048, 0.008);
    float pL2 = band(x, 0.215, 0.030, 0.006);
    float pR2 = band(x, 0.785, 0.030, 0.006);
    float fluted = 0.85 + 0.15 * sin(x * 260.0);
    col = mix(col, vec3(0.048, 0.058, 0.080) * fluted, max(pL1, pR1) * 0.90);
    col = mix(col, vec3(0.068, 0.080, 0.106) * fluted, max(pL2, pR2) * 0.78);
    // Subtle inner rim catchlight facing the enemy pedestal
    col += vec3(0.26, 0.32, 0.40) * (band(x, 0.132, 0.004, 0.004) + band(x, 0.868, 0.004, 0.004)) * 0.72;
    col += vec3(0.22, 0.27, 0.34) * (band(x, 0.244, 0.003, 0.003) + band(x, 0.756, 0.003, 0.003)) * 0.58;
    // Pillar capitals & lintel band
    float lintel = band(y, 0.80, 0.022, 0.008);
    float capL = band(x, 0.215, 0.045, 0.006) * band(y, 0.74, 0.016, 0.005);
    float capR = band(x, 0.785, 0.045, 0.006) * band(y, 0.74, 0.016, 0.005);
    col += vec3(0.10, 0.12, 0.155) * max(lintel * 0.55, max(capL, capR) * 0.9);

    // Diagonal cool volumetric spotlight shaft from upper-left
    float beamCoord = (x - 0.18) - (1.0 - y) * 0.42;
    float shaft = band(beamCoord, 0.0, 0.16, 0.12) * smoothstep(0.12, 0.75, y);
    float shaft2 = band(beamCoord - 0.22, 0.0, 0.07, 0.06) * smoothstep(0.18, 0.82, y);
    col += vec3(0.11, 0.135, 0.165) * (shaft * 0.45 + shaft2 * 0.28);

    // Cool slate floor mist pooling behind the pedestal
    float mist = exp(-pow((y - 0.28) * 4.0, 2.0)) * (1.0 - smoothstep(0.14, 0.62, abs(x - 0.5)));
    float mistWave = 0.88 + 0.12 * sin(x * 8.0 + uTime * 0.18);
    col += vec3(0.11, 0.14, 0.18) * mist * mistWave * 1.15;
    float fogBand = exp(-pow((y - 0.34) * 3.2, 2.0)) * (1.0 - smoothstep(0.18, 0.70, abs(x - 0.5)));
    col += vec3(0.09, 0.115, 0.15) * fogBand * 0.85;
  } else if (uZone < 2.5) {
    // Zone 2: Precision Engine Bay (정밀 기관실) — dark steel vault arches, structural ribs, restrained amber under-glow
    vec3 topDark = vec3(0.048, 0.046, 0.056);
    vec3 midMetal = vec3(0.078, 0.072, 0.078);
    col = mix(vec3(0.064, 0.054, 0.050), topDark, smoothstep(0.18, 0.90, y));

    // Brushed vault bay walls
    float bay = smoothstep(0.18, 0.52, y) * (1.0 - smoothstep(0.75, 0.96, y));
    col = mix(col, midMetal, bay * 0.42);

    // Vertical dark steel frame ribs
    float rib = max(
      max(band(x, 0.06, 0.024, 0.005), band(x, 0.94, 0.024, 0.005)),
      max(band(x, 0.18, 0.014, 0.004), band(x, 0.82, 0.014, 0.004))
    );
    col = mix(col, vec3(0.038, 0.035, 0.040), rib * 0.85);
    // Faint antique brass pinstripe edges
    float brassPin = max(band(x, 0.194, 0.0025, 0.0025), band(x, 0.806, 0.0025, 0.0025));
    col += vec3(0.24, 0.185, 0.105) * brassPin * 0.55;

    // Large concentric background dark brass turbine arch silhouette
    vec2 cp = vec2((x - 0.5) * uAspect, y - 0.50);
    float cd = length(cp);
    float archBand1 = band(cd, 0.40, 0.014, 0.005);
    float archBand2 = band(cd, 0.52, 0.008, 0.004);
    col += vec3(0.16, 0.125, 0.075) * (archBand1 * 0.55 + archBand2 * 0.35);

    // Subtle horizontal deck datum line
    float datum = band(y, 0.27, 0.003, 0.003) * (1.0 - smoothstep(0.32, 0.50, abs(x - 0.5)));
    col += vec3(0.22, 0.17, 0.10) * datum * 0.5;

    // Muted amber under-glow rising gently behind pedestal base
    float underGlow = exp(-pow((y - 0.27) * 5.0, 2.0)) * exp(-pow((x - 0.5) * 3.4, 2.0));
    col += vec3(0.21, 0.135, 0.068) * underGlow * 0.72;
  } else {
    // Zone 3: Balance Spire (천칭 첨탑) — deep indigo monolith spires, vertical platinum/cyan shafts
    vec3 skyTop = vec3(0.036, 0.044, 0.088);
    vec3 midIndigo = vec3(0.060, 0.068, 0.132);
    vec3 botSlate = vec3(0.046, 0.050, 0.098);
    col = mix(botSlate, skyTop, smoothstep(0.14, 0.94, y));
    col = mix(col, midIndigo, exp(-pow((y - 0.52) * 2.8, 2.0)) * 0.55);

    // Flanking tall tapered monolith spires leaning subtly inward
    float leanL = x - (0.14 + (y - 0.15) * 0.055);
    float leanR = x - (0.86 - (y - 0.15) * 0.055);
    float spireL = (1.0 - smoothstep(0.032, 0.042, abs(leanL))) * smoothstep(0.10, 0.16, y) * (1.0 - smoothstep(0.86, 0.94, y));
    float spireR = (1.0 - smoothstep(0.032, 0.042, abs(leanR))) * smoothstep(0.10, 0.16, y) * (1.0 - smoothstep(0.86, 0.94, y));
    float farL = (1.0 - smoothstep(0.024, 0.032, abs(x - 0.25))) * smoothstep(0.22, 0.30, y) * (1.0 - smoothstep(0.76, 0.86, y));
    float farR = (1.0 - smoothstep(0.024, 0.032, abs(x - 0.75))) * smoothstep(0.22, 0.30, y) * (1.0 - smoothstep(0.76, 0.86, y));
    col = mix(col, vec3(0.030, 0.035, 0.068), max(spireL, spireR) * 0.88);
    col = mix(col, vec3(0.044, 0.050, 0.092), max(farL, farR) * 0.65);

    // Crisp cold platinum-cyan edge highlights along monolith inner faces
    float edgeL = band(leanL, 0.034, 0.0028, 0.0025) * smoothstep(0.16, 0.24, y) * (1.0 - smoothstep(0.82, 0.90, y));
    float edgeR = band(leanR, -0.034, 0.0028, 0.0025) * smoothstep(0.16, 0.24, y) * (1.0 - smoothstep(0.82, 0.90, y));
    col += vec3(0.24, 0.34, 0.42) * max(edgeL, edgeR) * 0.62;

    // Vertical cold platinum & ice-cyan zenith light shafts
    float centerBeam = exp(-pow((x - 0.5) * 6.5, 2.0)) * smoothstep(0.16, 0.92, y);
    float fineBeam = band(x, 0.5, 0.003, 0.004) * smoothstep(0.24, 0.95, y);
    col += vec3(0.085, 0.125, 0.165) * centerBeam * 0.7;
    col += vec3(0.18, 0.24, 0.30) * fineBeam * 0.35;

    // Subtle deep-indigo & amethyst horizon mist below pedestal
    float haze = exp(-pow((y - 0.27) * 4.6, 2.0)) * exp(-pow((x - 0.5) * 2.6, 2.0));
    col += vec3(0.095, 0.082, 0.165) * haze * 0.85;
  }

  // Soft edge vignette & gentle transition toward app obsidian at borders/right divider
  float vig = smoothstep(0.42, 0.96, radial);
  vec3 edgeObsidian = vec3(0.043, 0.051, 0.071); // #0b0d12
  col = mix(col, edgeObsidian, vig * 0.72);
  float rightFade = smoothstep(0.86, 1.0, x);
  col = mix(col, edgeObsidian, rightFade * 0.9);
  float botFade = 1.0 - smoothstep(0.0, 0.22, y);
  col = mix(col, edgeObsidian, botFade * 0.85);
  float topFade = smoothstep(0.86, 1.0, y);
  col = mix(col, edgeObsidian, topFade * 0.65);

  // Subtle anti-banding dither
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.006;
  gl_FragColor = vec4(col, 1.0);
}`,
    });

    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.plane.position.set(0, 0, -290);
    this.plane.renderOrder = -20;
    this.root.add(this.plane);
  }

  setZone(zoneId: ZoneId, backdrop: StageContext['backdrop']): void {
    if (backdrop !== 'procedural' && !this.plates.has(backdrop)) {
      this.plates.set(backdrop, new BattlePlates(backdrop));
    }
    this.active = this.plates.get(backdrop);
    const uZone = this.mat.uniforms['uZone'];
    if (uZone) uZone.value = zoneId;
  }

  layout(leftWidth: number, stageWidth: number, stageHeight: number): void {
    const cx = leftWidth * 0.5 - stageWidth * 0.5;
    this.plane.position.set(cx, 0, -290);
    this.plane.scale.set(Math.max(1, leftWidth), Math.max(1, stageHeight), 1);
    const uAspect = this.mat.uniforms['uAspect'];
    if (uAspect) uAspect.value = leftWidth / Math.max(1, stageHeight);
  }

  update(elapsedSec: number): void {
    if (this.active?.ready) {
      this.plane.material = this.active.material;
      this.active.update(this.plane.scale.x / this.plane.scale.y, elapsedSec);
      return;
    }
    this.plane.material = this.mat;
    const uTime = this.mat.uniforms['uTime'];
    if (uTime) uTime.value = elapsedSec;
  }

  dispose(): void {
    this.plane.geometry.dispose();
    this.mat.dispose();
    this.plates.forEach((pair) => pair.dispose());
  }
}
