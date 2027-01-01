import * as THREE from 'three';
import type { liveGuard } from './galleryMotion';
import { enemyWorld, type StageLayout } from './layout';

/** Open-topped, folded ward. The provider feeds the nearer edge, the two
 * translucent returns meet under the recipient. No independent turn timer. */
export class GalleryWard {
  private readonly time = new THREE.Uniform(0);
  private readonly lane = new THREE.Uniform(0);
  readonly mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: { time: this.time, lane: this.lane },
      vertexShader: `
      varying vec2 p;
      void main() {
        // Distances in slot spacings. Source is (0,0), recipient is (1,0).
        p = vec2(uv.x*2. - .5, uv.y - .5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float time;
      uniform float lane;
      float band(float d, float w) {
        float feather = max(fwidth(d), .003);
        return 1. - smoothstep(w-.33*feather, w+.67*feather, abs(d));
      }
      void main(){
        float x = abs(p.x-1.);
        float y = p.y;
        // The cut edge slopes out then back in, like the gate's stone plates.
        float edge = min(.459-.108*abs(y+.006), (y+.386)*2.55);
        float d = edge-x;
        float above = smoothstep(-.398,-.371,y);
        float top = 1.-smoothstep(.16,.19, y+.58*(.452-x));
        float visor = above*top;
        float facet = smoothstep(-.001,.003,d)*(1.-smoothstep(.01,.146,d));
        float glass = (.30*facet + .055*step(.0,d))*visor;
        float seam = (band(d,.005) + .43*band(d-.038,.002))*visor;
        // A travelling broad arrow points away from the relay. In the gap the
        // channels on the two shutters merge into a narrow, doubled tongue.
        float q = p.y + lane;
        float line = (1.-smoothstep(.57,.59,p.x))*smoothstep(.245,.366,p.x);
        float feed = line*(.69*band(abs(q)-.009,.002)+.19*band(q,.026));
        float centre = .355+.207*fract(time*.79);
        float arrow = band(p.x-centre+abs(q)*.765,.010)*(1.-smoothstep(.028,.036,abs(q)))*line;
        float rim = max(max(seam, feed),arrow);
        vec3 cyan = mix(vec3(.185,.57,.655),vec3(.75,.97,1.),clamp(rim,0.,1.));
        gl_FragColor = vec4(cyan, min(.96,glass + rim));
      }`,
    }),
  );

  constructor() {
    this.mesh.visible = false;
    this.mesh.renderOrder = 1;
  }

  update(guard: ReturnType<typeof liveGuard>, layout: StageLayout, elapsed: number) {
    this.mesh.visible = !!guard;
    if (!guard) return;
    const source = enemyWorld(layout, guard.from);
    const target = enemyWorld(layout, guard.to);
    const spacing = target.x - source.x;
    this.mesh.position.set((source.x + target.x) * 0.5, source.y, 0);
    this.mesh.scale.set(2 * spacing, Math.abs(spacing), 1);
    // Opposite transfers use separate tracks even between the same slots.
    this.lane.value = spacing < 0 ? -0.077 : 0.022;
    this.time.value = elapsed;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
