import * as THREE from 'three';
import type { StageContext } from '../../ports/renderer';

/** The moving far field and stationary cutout share a 5:6 camera and floor line. */
export class BattlePlates {
  private loaded = 0;
  private readonly aspect = new THREE.Uniform(5 / 6);
  private readonly time = new THREE.Uniform(0);
  private readonly far: THREE.Texture;
  private readonly near: THREE.Texture;
  readonly material: THREE.ShaderMaterial;

  get ready() {
    return this.loaded === 2;
  }

  constructor(pack: Exclude<StageContext['backdrop'], 'procedural'>) {
    const loader = new THREE.TextureLoader();
    const [far, near] = (
      {
        gallery: ['valley', 'arcade'],
        engine: ['spindle', 'gantry'],
        spire: ['dusk', 'meridian'],
        waterway: ['reservoir', 'basin'],
        foundry: ['stacks', 'tapping'],
        library: ['clerestory', 'catalogue'],
        orbit: ['viaduct', 'points'],
        alignment: ['meridian', 'baffles'],
        wave: ['organ', 'ribs'],
        origin: ['dawn', 'terrace'],
      } as const
    )[pack];
    // Both layers are display RGB. Keep them out of the scene's ACES pass.
    const load = (name: string) =>
      loader.load(
        `/assets/${pack}/${name}.webp`,
        () => this.loaded++,
        undefined,
        () => console.warn(`${pack}/${name} unavailable, using the procedural backdrop.`),
      );
    this.far = load(far);
    this.near = load(near);
    this.material = new THREE.ShaderMaterial({
      defines: { [pack.toUpperCase()]: 1 },
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        farPlate: { value: this.far },
        nearPlate: { value: this.near },
        aspect: this.aspect,
        time: this.time,
      },
      vertexShader: `
      varying vec2 frame;
      void main(){
        frame = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec2 frame;
      uniform sampler2D farPlate;
      uniform sampler2D nearPlate;
      uniform float aspect, time;
      void main(){
        // Cover, keeping the horizon and paving perspective identical in both layers.
        float ratio = aspect * 1.2;
        vec2 uv = (frame - .5) * min(vec2(1.), vec2(ratio, 1./ratio)) + .5;
        vec2 farUV = .5 + (uv - .5) * .99;
        farUV.x += .003 * sin(time*.125);
        vec4 cutout = texture2D(nearPlate, uv);
        vec3 distant = texture2D(farPlate, farUV).rgb;
        #ifdef SPIRE
        // Keep twilight behind the hanging masses and the meridian fixed under their shadow.
        vec3 color = mix(distant * .68, cutout.rgb * .81, cutout.a);
        color += vec3(.043,.023,.015)*exp(-pow(abs(uv.y-.544)*11.,2.))*(1.-cutout.a);
        #elif defined(ORIGIN)
        // Sunrise in the gap between the towers. Only the far sky breathes.
        float dawn = exp(-pow(abs(uv.y-.535)*12.,2.)) * (1.-smoothstep(.04,.54,abs(uv.x-.5)));
        vec3 sky = distant * .78 + vec3(.12,.062,.031) * dawn * (.72+.28*sin(time*.45));
        vec3 color = mix(sky, cutout.rgb * .85, cutout.a);
        #elif defined(WAVE)
        // A slow reflection follows the ribs of the sounding board. The
        // opening and the actors remain still against that pulse.
        vec3 color = mix(distant * .70, cutout.rgb * .84, cutout.a);
        float arc = uv.y - .12 * pow(abs(uv.x-.5)*2., 2.);
        float band = exp(-pow(abs(fract(arc*2.4-time*.19)-.5)*17.,2.));
        color += vec3(.048,.096,.10) * band * cutout.a * (1.-smoothstep(.24,.435,uv.y));
        #elif defined(ALIGNMENT)
        // An aperture behind the instruments lights their silhouettes, not the board.
        float aperture = 1.-smoothstep(.012,.24,abs(uv.x-.5));
        vec3 color = mix(distant * .66 + aperture * vec3(.065,.063,.06), cutout.rgb * .84, cutout.a);
        #elif defined(ORBIT)
        // A last band of sunlight grazes the far viaduct between the lanes.
        // A low reflection travels only along the bright metal rail inlays.
        vec3 color = mix(distant * .69, cutout.rgb * .85, cutout.a);
        color += vec3(.071,.04,.045) * (1.-cutout.a)*exp(-pow(abs(uv.y-.50)*13.,2.));
        float inlay = smoothstep(.41,.67,cutout.b)*cutout.a*(1.-smoothstep(.35,.50,uv.y));
        float wave = abs(fract(uv.y*1.35 + time*.16 + step(.5,uv.x)*.5)-.5);
        color += vec3(.125,.14,.18)*inlay*(1.-smoothstep(.0,.048,wave));
        #elif defined(LIBRARY)
        // Narrow beams pass behind the shelves. Neither the board nor the
        // foreground enemies are exposed to the far window's changing light.
        float cut = uv.x - uv.y*.54 + .022*sin(time*.16);
        float ray = smoothstep(.15,.18,cut)*(1. - smoothstep(.26,.29,cut));
        ray += .45*smoothstep(.29,.3,cut)*(1.-smoothstep(.31,.33,cut));
        vec3 color = mix(distant * .67, cutout.rgb * .92, cutout.a);
        color += vec3(.088,.123,.146)*ray*(1.-cutout.a)*smoothstep(.22,.74,uv.y);
        #elif defined(FOUNDRY)
        // Refract only the far stacks above the troughs, never the HUD, floor or actors.
        float heat = exp(-pow(abs(uv.y-.41)*8.,2.)) * smoothstep(.07,.23,abs(uv.x-.5));
        farUV.x += heat*.0023*sin(time*1.24+uv.y*74.+uv.x*33.);
        vec3 color = mix(texture2D(farPlate, farUV).rgb * .70, cutout.rgb * .88, cutout.a);
        color += vec3(.068,.029,.012)*heat*(1.-cutout.a);
        #elif defined(WATERWAY)
        // Cool atmospheric perspective behind the weir. Ripple only the submerged centre.
        float depth = 1. - smoothstep(.28, .345, uv.y);
        float channel = 1. - smoothstep(.15,.26,abs(uv.x-.5));
        vec2 flow = vec2(.0017*sin(uv.y*113.+time*.71), .0009*sin(uv.x*42.-time*.55));
        cutout = texture2D(nearPlate, uv + depth*channel*flow);
        vec3 color = mix(distant * .59, cutout.rgb * .88, cutout.a);
        color += vec3(.006,.038,.044)*exp(-pow(abs(uv.y-.46)*11.,2.));
        #elif defined(ENGINE)
        // Diffuse glass well behind the carrier. Keep the bright slits below the core.
        vec3 color = mix(distant * .54, cutout.rgb * .78, cutout.a);
        color += vec3(.028,.05,.064)*exp(-pow(abs(uv.y-.445)*9.,2.));
        #else
        vec3 color = mix(distant * .78, cutout.rgb, cutout.a);
        // High window spill and cool atmospheric perspective, kept clear of the HUD.
        float u = uv.x + uv.y*.64;
        float shaft = smoothstep(.50,.77,u) * (1. - smoothstep(.78,.84,u));
        shaft += .35*smoothstep(.84,.89,u)*(1.-smoothstep(.89,.92,u));
        float mist = exp(-pow(abs(uv.y-.50)*6., 2.));
        color += vec3(.94,.89,.75) * shaft * .115 * smoothstep(.20, .72, uv.y);
        color += vec3(.045,.061,.072) * mist;
        #endif
        float center = 1.-smoothstep(.29,.58,abs(frame.x-.5));
        float window = smoothstep(.07,.32,frame.y)*(1.-smoothstep(.80,.975,frame.y));
        float seam = 1.-smoothstep(.93,1.,frame.x);
        gl_FragColor = vec4(mix(vec3(.041,.052,.071), color, (.57+.43*center)*window*seam), 1.);
      }`,
    });
  }

  update(aspect: number, seconds: number) {
    this.aspect.value = aspect;
    this.time.value = seconds;
  }

  dispose() {
    this.far.dispose();
    this.near.dispose();
    this.material.dispose();
  }
}
