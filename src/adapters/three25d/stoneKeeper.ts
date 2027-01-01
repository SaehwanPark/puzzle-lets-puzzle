import * as THREE from 'three';
import type { EnemyFigure } from '../../domain/types';
import { figureModels } from './enemyArchetype';
import type { EnemyAnimState } from './galleryMotion';
import type { EnemyArchetypeKey } from './constants';

/** Surface-local grain follows the hinged stones. Light this material, never the puzzle. */
function cutStone(mat: THREE.MeshStandardMaterial, instrument: boolean) {
  mat.customProgramCacheKey = () => (instrument ? 'cut-ashlar' : 'gallery-stone');
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vein;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvein = position;',
      );
    shader.fragmentShader =
      `
      varying vec3 vein;
      float grit(vec3 p){
        p = fract(p*.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x+p.y)*p.z);
      }
      ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float seam = vein.y*53. + vein.x*21. + vein.z*37.;
      float strata = sin(.51*seam + 2.*sin(vein.x*19.) + sin(vein.y*25.));
      float pore = grit(floor(vein*86.));
      float light = dot(normal, normalize(vec3(-.84, .77, .31)));
      float edge = pow(max(0.,1.-abs(normal.z)), 2.);
      outgoingLight *= .79 + .39*light + .04*strata + .095*(pore-.5);
      outgoingLight += vec3(.31,.37,.43)*edge*smoothstep(-.7,.4,light);
      ${
        instrument
          ? `
      // A cool return below the ridge, and a gradual falloff across each pier.
      float spill = .5 + .5*sin(vein.y*2.6 + vein.x*1.71 + .56*strata);
      outgoingLight *= mix(vec3(.57,.61,.69), vec3(1.03,.982,.88), smoothstep(-.46,.92,light+.28*spill));
      `
          : ''
      }
      #include <opaque_fragment>`,
      );
  };
}

function contact(uniforms: { spread: THREE.Uniform<number>; density: THREE.Uniform<number> }) {
  // Occlusion from the hanging point and both suspended stones falls across the paving.
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.35, 2.35),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec2 floorUV;
      void main(){
        floorUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec2 floorUV;
      uniform float spread, density;
      float penumbra(vec2 p, vec2 radii){
        vec2 q=p/radii;
        return exp(-dot(q,q));
      }
      void main(){
        vec2 p = floorUV-.5;
        p.y += p.x*.17;
        float occlusion = .49*penumbra(p-vec2(.065,0.),vec2(.222,.287));
        occlusion += .36*penumbra(p,vec2(.071,.112));
        p.x = abs(p.x-.044) - .239 - spread*.04;
        occlusion += .315*penumbra(p,vec2(.076,.186));
        gl_FragColor = vec4(.009,.018,.031,occlusion*density);
      }`,
    }),
  );
  mesh.position.set(0.05, -0.65, 0);
  mesh.rotation.x = -Math.PI / 2 + 0.15;
  mesh.renderOrder = -1;
  return mesh;
}

// The moving centre and contact shadow are properties of the rig, independent
// of the encounter role. A shield can be met alone or as a guarding boss.
const rigs = {
  enemy_golem_stone: 'stone',
  enemy_gallery_patrol: 'flying',
  enemy_engine_rotor: 'flying',
  enemy_spire_courier: 'flying',
  enemy_spire_balance: 'large',
  enemy_waterway_skimmer: 'flying',
  enemy_waterway_sluice: 'large',
  enemy_foundry_ladle: 'flying',
  enemy_foundry_mantle: 'large',
  enemy_foundry_crucible: 'large',
  enemy_library_folio: 'flying',
  enemy_library_indexer: 'large',
  enemy_orbit_skiff: 'flying',
  enemy_orbit_yoke: 'large',
  enemy_orbit_lance: 'large',
  enemy_alignment_wing: 'large',
  enemy_alignment_needle: 'large',
  enemy_alignment_axis: 'large',
  enemy_wave_reed: 'large',
  enemy_wave_resonator: 'large',
  enemy_wave_crest: 'large',
  enemy_origin_pinion: 'flying',
  enemy_origin_plumb: 'large',
  enemy_origin_portal: 'large',
  enemy_origin_zenith: 'large',
  enemy_pendulum: 'large',
  enemy_bulwark: 'large',
} as const satisfies Partial<Record<EnemyArchetypeKey, string>>;

type GalleryKey = keyof typeof rigs;

function hasRig(key: EnemyArchetypeKey): key is GalleryKey {
  return Object.hasOwn(rigs, key);
}

const singleSizes: Partial<Record<EnemyFigure, number>> = {
  crucible: 0.85,
  indexer: 0.85,
  yoke: 0.85,
  axis: 0.85,
  needle: 0.85,
  resonator: 0.85,
  crest: 0.84,
  pinion: 0.91,
  plumb: 0.83,
  portal: 0.83,
};

const pairSizes: Partial<Record<EnemyFigure, number>> = {
  gate: 0.574,
  pendulum: 0.532,
  mantle: 0.574,
  crucible: 0.6,
  yoke: 0.565,
  lance: 0.555,
  wing: 0.514,
  needle: 0.573,
  resonator: 0.55,
  crest: 0.56,
  plumb: 0.48,
  zenith: 0.63,
};

/** Keep feet on the same floor and reserve headroom for the fully raised die. */
export function galleryFootprint(figure: EnemyFigure | undefined, slots: number) {
  const key = figure && figureModels[figure];
  const rig = key && hasRig(key) ? rigs[key] : null;
  const single = (figure && singleSizes[figure]) ?? 1;
  const pair = (figure && pairSizes[figure]) ?? 0.62;
  const size = slots === 3 ? 0.46 : slots === 2 ? pair : single;
  // Both raised collectors must clear the two live forecasts and the leader strip.
  if (
    slots === 2 &&
    (figure === 'yoke' ||
      figure === 'lance' ||
      figure === 'resonator' ||
      figure === 'crest' ||
      figure === 'zenith' ||
      figure === 'plumb')
  )
    return { size, floor: 1.12 };
  if (rig === 'large') return { size, floor: slots === 1 ? 1.28 : 1.025 };
  return { size, floor: size * (rig === 'flying' ? 0.84 : 0.36) };
}

export function mountGalleryActor(model: THREE.Group, key: EnemyArchetypeKey) {
  return hasRig(key) ? new GalleryActor(model, key) : null;
}

/** Campaign instruments share the attribute core and contact shadow. */
export class GalleryActor {
  private readonly shading = { spread: new THREE.Uniform(0), density: new THREE.Uniform(1) };
  readonly shadow = contact(this.shading);
  private readonly shell = new Set<THREE.MeshStandardMaterial>();
  private readonly hinge: THREE.Object3D | undefined;
  private readonly center: THREE.Object3D | undefined;
  private strikeLeft = 0;
  private readonly fork: THREE.Object3D | undefined;
  private readonly register: THREE.Object3D | undefined;
  private readonly beam?: THREE.Object3D;
  private readonly pans: THREE.Object3D[] = [];
  private readonly shutters: THREE.Object3D[] = [];
  private readonly seams: { joint: THREE.Object3D; angle: number }[] = [];
  private reversal = 0;
  private tilt = 0.205;

  private readonly restHeight: number;
  readonly boss: boolean;

  constructor(model: THREE.Group, kind: GalleryKey) {
    this.boss = rigs[kind] === 'large';
    const flying = rigs[kind] === 'flying';
    if (kind === 'enemy_spire_balance') {
      const axis = model.getObjectByName('balance_axis');
      if (axis) {
        this.beam = axis;
        this.pans.push(...axis.children.filter((node) => node.name.startsWith('pan_')));
      }
    }
    if (
      kind === 'enemy_origin_zenith' ||
      kind === 'enemy_origin_plumb' ||
      kind === 'enemy_origin_portal'
    ) {
      const angle =
        kind === 'enemy_origin_zenith' ? -0.36 : kind === 'enemy_origin_plumb' ? -0.66 : 0.44;
      for (const side of ['west', 'east']) {
        const joint = model.getObjectByName('seam_' + side);
        if (joint) this.seams.push({ joint, angle: side === 'west' ? -angle : angle });
      }
    }
    if (kind === 'enemy_wave_resonator') this.fork = model.getObjectByName('tuning_fork');
    if (kind === 'enemy_alignment_axis') this.register = model.getObjectByName('register_axis');
    if (kind === 'enemy_library_indexer') {
      for (const side of ['west', 'east']) {
        const gate = model.getObjectByName('shutter_' + side);
        if (gate) this.shutters.push(gate);
      }
    }
    if (flying) {
      this.shadow.position.y = -0.055;
      this.shadow.scale.set(0.92, 0.65, 1);
    }
    if (this.boss) {
      this.shadow.position.y = -0.094;
      this.shadow.scale.set(1.14, 0.91, 1);
    }
    this.hinge = model.getObjectByName('west');
    const moving = flying
      ? 'span'
      : kind === 'enemy_pendulum'
        ? 'drop'
        : this.boss
          ? 'lock'
          : 'keystone';
    this.center = model.getObjectByName(moving);
    this.restHeight = this.center?.position.y ?? 0;
    model.traverse((part) => {
      if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial))
        return;
      const mat = part.material;
      this.shell.add(mat);
      const stone = mat.name === 'Calcite' || mat.name === 'Ashlar';
      mat.envMapIntensity = stone ? 0.34 : 1.38;
      part.receiveShadow = true;
      if (stone) cutStone(mat, kind !== 'enemy_golem_stone');
      else {
        // Use real bevels and the environment reflection instead of the global alert rim.
        mat.onBeforeCompile = THREE.Material.prototype.onBeforeCompile;
        mat.customProgramCacheKey = () => 'gallery-alloy';
      }
    });
  }

  strike() {
    this.strikeLeft = 0.32;
  }

  update(pivot: THREE.Group, dt: number, defeat: number, shifted: boolean) {
    if (this.beam) {
      // Independent of the blade's attack animation. Each pan hangs vertically.
      this.tilt = THREE.MathUtils.damp(this.tilt, shifted ? -0.205 : 0.205, 7, dt);
      this.beam.rotation.z = this.tilt;
      for (const pan of this.pans) pan.rotation.z = -this.tilt;
    }
    // A phase change opens the cage or fans out the vanes even during recoil.
    // Only the child joint is animated by the active attack clip.
    for (const { joint, angle } of this.seams) {
      joint.rotation.z = THREE.MathUtils.damp(joint.rotation.z, shifted ? angle : 0, 7, dt);
    }
    if (this.fork) {
      // The fork tips away from its upright position when the damper disengages.
      // Charge and recoil remain on the independent tines below this joint.
      this.fork.rotation.z = THREE.MathUtils.damp(
        this.fork.rotation.z,
        shifted ? -Math.PI / 2 : 0,
        8,
        dt,
      );
    }
    if (this.register || this.shutters.length) {
      this.reversal = THREE.MathUtils.damp(this.reversal, shifted ? 1 : 0, 8, dt);
      // Turn the white star over and stand the whole shaft on end. The children
      // can still charge and vent independently on either side of the switch.
      if (this.register) {
        this.register.rotation.set(
          Math.PI * this.reversal,
          0,
          Math.PI * 0.5 * this.reversal,
          'ZXY',
        );
        // Seat the vertical register farther back between the HUD and the leader strip.
        this.register.scale.setScalar(1 - 0.11 * this.reversal);
      }
      // The two index leaves rotate to expose their dark reverse. Their parent
      // carries the attack animation, so the turn persists across every clip.
      for (const shutter of this.shutters) {
        const sign = shutter.name.endsWith('west') ? -1 : 1;
        shutter.rotation.y = sign * Math.PI * this.reversal;
      }
    }
    this.strikeLeft = Math.max(0, this.strikeLeft - dt);
    const t = 1 - this.strikeLeft / 0.32;
    const dip = Math.sin(Math.PI * t) * (1 - t) * 1.7;
    pivot.position.y -= 0.26 * dip;
    pivot.rotation.x = 0.105 * dip;
    // The lift is the animated bone offset from the Blender rest pivot, in metres.
    const lift = (this.center?.position.y ?? 0) - this.restHeight;
    const spread = Math.abs(this.hinge?.rotation.z ?? 0);
    this.shading.density.value = (1 - defeat) * (0.86 + 0.14 * dip - lift * 0.4);
    this.shading.spread.value = spread;
  }

  shade(
    attrColor: number,
    warning: boolean,
    flash: number,
    opacity: number,
    animation: EnemyAnimState,
    guarding: boolean,
  ) {
    for (const mat of this.shell) {
      mat.transparent = opacity < 1;
      mat.opacity = opacity;
      if (mat.name === 'Witness') {
        // Only the narrow sight lines heat up. Jade keeps the attribute colour.
        const locked = animation === 'Aligned' || animation === 'Heavy';
        mat.emissive.setHex(locked ? 0xff5528 : 0xffae58);
        mat.emissiveIntensity = warning ? (locked ? 2.55 : 0.82) : 0;
      } else if (mat.name === 'Relay') {
        mat.emissive.setHex(0x68e4f2);
        mat.emissiveIntensity = guarding ? 1.38 : 0;
      } else if (mat.name === 'Heart_core') {
        mat.color.setHex(attrColor);
        mat.emissive.setHex(attrColor);
        mat.emissiveIntensity = (warning ? 0.71 : 0.14) + flash * 0.18;
      } else if (mat.name === 'Heart_slit') {
        mat.emissive.setHex(0xcaffee);
        mat.emissiveIntensity = warning ? 1.65 : 0.33;
      } else {
        mat.emissive.setHex(0xd8dfeb);
        mat.emissiveIntensity = 0.11 * flash;
      }
    }
  }

  dispose() {
    this.shadow.removeFromParent();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
  }
}
