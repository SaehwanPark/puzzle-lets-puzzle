import * as THREE from 'three';

/** Two renders of the same lens. The alpha cutouts belong to the near arcade. */
export class GalleryPlates {
  private loaded = 0;
  private readonly loader = new THREE.TextureLoader();
  private readonly valley = this.load('valley');
  private readonly arcade = this.load('arcade');

  private load(name: string) {
    // Already graded display RGB. Keep both plates out of the scene's ACES pass.
    return this.loader.load(
      `/assets/gallery/${name}.webp`,
      () => this.loaded++,
      undefined,
      () => console.warn(`Gallery plate ${name} unavailable, using the procedural backdrop.`),
    );
  }

  get ready() {
    return this.loaded === 2;
  }

  private readonly aspect = new THREE.Uniform(5 / 6);
  private readonly time = new THREE.Uniform(0);
  readonly material = new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    uniforms: {
      valley: { value: this.valley },
      arcade: { value: this.arcade },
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
      uniform sampler2D valley;
      uniform sampler2D arcade;
      uniform float aspect, time;
      void main(){
        // Cover, keeping the horizon and paving perspective identical in both layers.
        float ratio = aspect * 1.2;
        vec2 uv = (frame - .5) * min(vec2(1.), vec2(ratio, 1./ratio)) + .5;
        vec2 farUV = .5 + (uv - .5) * .99;
        farUV.x += .003 * sin(time*.125);
        vec4 nearStone = texture2D(arcade, uv);
        vec3 distant = texture2D(valley, farUV).rgb;
        vec3 color = mix(distant * .78, nearStone.rgb, nearStone.a);
        // High window spill and cool atmospheric perspective, kept clear of the HUD.
        float u = uv.x + uv.y*.64;
        float shaft = smoothstep(.50,.77,u) * (1. - smoothstep(.78,.84,u));
        shaft += .35*smoothstep(.84,.89,u)*(1.-smoothstep(.89,.92,u));
        float mist = exp(-pow(abs(uv.y-.50)*6., 2.));
        color += vec3(.94,.89,.75) * shaft * .115 * smoothstep(.20, .72, uv.y);
        color += vec3(.045,.061,.072) * mist;
        float center = 1.-smoothstep(.29,.58,abs(frame.x-.5));
        float window = smoothstep(.07,.32,frame.y)*(1.-smoothstep(.80,.975,frame.y));
        float seam = 1.-smoothstep(.93,1.,frame.x);
        gl_FragColor = vec4(mix(vec3(.041,.052,.071), color, (.57+.43*center)*window*seam), 1.);
      }`,
  });

  update(aspect: number, seconds: number) {
    this.aspect.value = aspect;
    this.time.value = seconds;
  }

  dispose() {
    this.valley.dispose();
    this.arcade.dispose();
    this.material.dispose();
  }
}
