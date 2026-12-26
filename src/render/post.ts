/** Light-weight selective bloom + filmic shoulder, vignette and grain. */
import * as THREE from "three";

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Post {
  private rt: THREE.WebGLRenderTarget;
  private small: THREE.WebGLRenderTarget[] = [];
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private bright: THREE.ShaderMaterial;
  private blur: THREE.ShaderMaterial;
  private comp: THREE.ShaderMaterial;
  bloom: boolean;

  constructor(private renderer: THREE.WebGLRenderer, samples: number, bloom: boolean) {
    this.bloom = bloom;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { samples, type: THREE.UnsignedByteType });
    for (let i = 0; i < 4; i++) this.small.push(new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }));
    const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.bright = mat(
      `uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
       void main(){
         vec3 c = vec3(0.0);
         for (int x=0; x<2; x++) for (int y=0; y<2; y++) {
           vec3 s = texture2D(tMap, vUv + (vec2(x,y)-0.5)*uTexel*2.0).rgb;
           float l = max(s.r, max(s.g, s.b));
           c += s * smoothstep(0.52, 1.0, l);
         }
         gl_FragColor = vec4(c*0.25, 1.0);
       }`,
      { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } },
    );
    this.blur = mat(
      `uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
       void main(){
         vec3 c = texture2D(tMap, vUv).rgb * 0.227;
         c += (texture2D(tMap, vUv + uDir*1.385).rgb + texture2D(tMap, vUv - uDir*1.385).rgb) * 0.316;
         c += (texture2D(tMap, vUv + uDir*3.231).rgb + texture2D(tMap, vUv - uDir*3.231).rgb) * 0.070;
         gl_FragColor = vec4(c, 1.0);
       }`,
      { tMap: { value: null }, uDir: { value: new THREE.Vector2() } },
    );
    this.comp = mat(
      `uniform sampler2D tScene, tA, tB; uniform float uTime, uBloom, uDim; varying vec2 vUv;
       void main(){
         vec3 c = texture2D(tScene, vUv).rgb;
         vec3 b = texture2D(tA, vUv).rgb * 0.55 + texture2D(tB, vUv).rgb * 0.75;
         c += b * uBloom * (1.0 - c * 0.6);
         // soft filmic shoulder: only highlights are compressed
         c = mix(c, 1.0 - 0.2 * exp(-(c - 0.8) / 0.2), step(vec3(0.8), c));
         vec2 q = vUv - 0.5;
         c *= 1.0 - dot(q, q) * 0.62;
         c *= uDim;
         float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime*7.0)*91.0, vec2(12.9898,78.233))) * 43758.5453);
         c += (g - 0.5) * 0.022;
         gl_FragColor = vec4(c, 1.0);
       }`,
      { tScene: { value: null }, tA: { value: null }, tB: { value: null }, uTime: { value: 0 }, uBloom: { value: 0.5 }, uDim: { value: 1 } },
    );
  }

  setSize(w: number, h: number) {
    this.rt.setSize(w, h);
    const hw = Math.max(2, w >> 2),
      hh = Math.max(2, h >> 2);
    this.small[0].setSize(hw, hh);
    this.small[1].setSize(hw, hh);
    this.small[2].setSize(Math.max(2, hw >> 1), Math.max(2, hh >> 1));
    this.small[3].setSize(Math.max(2, hw >> 1), Math.max(2, hh >> 1));
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.cam);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, time: number, dim: number) {
    const r = this.renderer;
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    const [a, a2, b, b2] = this.small;
    if (this.bloom) {
      this.bright.uniforms.tMap.value = this.rt.texture;
      this.bright.uniforms.uTexel.value.set(1 / this.rt.width, 1 / this.rt.height);
      this.pass(this.bright, a);
      const blur = (src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget, x: number, y: number) => {
        this.blur.uniforms.tMap.value = src.texture;
        this.blur.uniforms.uDir.value.set(x / dst.width, y / dst.height);
        this.pass(this.blur, dst);
      };
      blur(a, a2, 1, 0);
      blur(a2, a, 0, 1);
      blur(a, b2, 1, 0);
      blur(b2, b, 0, 1);
      blur(b, b2, 1.5, 0);
      blur(b2, b, 0, 1.5);
    }
    const u = this.comp.uniforms;
    u.tScene.value = this.rt.texture;
    u.tA.value = a.texture;
    u.tB.value = b.texture;
    u.uBloom.value = this.bloom ? 0.5 : 0;
    u.uTime.value = time;
    u.uDim.value = dim;
    this.pass(this.comp, null);
  }

  dispose() {
    this.rt.dispose();
    this.small.forEach((t) => t.dispose());
    [this.bright, this.blur, this.comp].forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
