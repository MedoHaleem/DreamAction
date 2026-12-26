import * as THREE from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { add, type V } from "../../arena/midnight/scene-strokes";

/**
 * Water in the air, of two kinds that let light through: mist, in soft round clouds, and sheets, which hang and fall along a bent
 * line and tear into threads at their end. Both are laid over the picture from the farthest to the nearest.
 */

const [SIZE, MOST] = [16, 520];
export class Spray {
  readonly data = new Float32Array(MOST * SIZE);
  count = 0;
  /** `thick` 0..1 is how much of what lies behind it a cloud of `r` metres hides. */
  mist(at: V, r: number, thick: number, seed: number, color: Rgb = MIST): void {
    if (this.count < MOST && thick > 0.01 && r > 0.05) this.data.set([...at, r, ...at, thick, ...at, seed, ...color, 0], this.count++ * SIZE);
  }
  /** Runs from `a` past `b` to its torn end `c`, `wide` metres to either side and wider below. */
  sheet(a: V, b: V, c: V, wide: number, thick: number, seed: number, color: Rgb = FOAM): void {
    if (this.count < MOST && thick > 0.01 && wide > 0.02) this.data.set([...a, wide, ...b, thick, ...c, seed, ...color, 1], this.count++ * SIZE);
  }
  thins(i: number, k: number): void {
    this.data[i * SIZE + 7]! *= k;
  }
  /** The nearest comes last. */
  sort([x, y, z]: readonly [number, number, number]): Float32Array {
    const far = (i: number): number => (this.data[i * SIZE + 4]! - x) ** 2 + (this.data[i * SIZE + 5]! - y) ** 2 + (this.data[i * SIZE + 6]! - z) ** 2;
    const order = Array.from({ length: this.count }, (_, i) => ({ i, far: far(i) })).sort((p, q) => q.far - p.far);
    const out = new Float32Array(this.count * SIZE);
    order.forEach(({ i }, n) => out.set(this.data.subarray(i * SIZE, (i + 1) * SIZE), n * SIZE));
    return out;
  }
}
export const [MIST, FOAM]: Rgb[] = [hex("#8fcabd"), hex("#c4ebdf")];
/** Where water is that was thrown from `from` with the speed `v`, `t` seconds ago. */
export const thrownAt = (from: V, v: V, t: number, g = 11): V => add([from[0] + v[0] * t, from[1] + v[1] * t, from[2] + v[2] * t], [0, -(g / 2) * t * t, 0]);

const VERTEX = /* glsl */ `
precision highp float;
in vec3 position;in vec4 s0,s1,s2,s3;uniform mat4 uVP;uniform vec3 uEye,uRight,uUp;
out vec2 vQ;out vec3 vP;flat out vec4 vS,vC;
void main(){float u=position.x,v=position.y;vec3 p;
  if(s3.w<.5)p=s1.xyz+(uRight*(u*2.-1.)+uUp*v)*s0.w;
  else{vec3 a=s0.xyz,b=s1.xyz,c=s2.xyz;p=mix(mix(a,b,u),mix(b,c,u),u);vec3 t=mix(b-a,c-b,u),side=cross(uEye-p,t+vec3(0.,1e-4,0.));
    p+=normalize(side+vec3(1e-6))*v*s0.w*(.7+.8*u);}
  float far=distance(uEye,s1.xyz);
  // Right before the lens it is only breath.
  vS=vec4(s2.w,s1.w*smoothstep(.8,s3.w<.5?3.+s0.w*.6:3.2,far),length(s2.xyz-s0.xyz)/s0.w,s3.w);vC=vec4(s3.rgb,1.);vQ=vec2(u,v);vP=p;gl_Position=uVP*vec4(p,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec2 vQ;in vec3 vP;flat in vec4 vS,vC;uniform float uTime,uLit;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float seed=vS.x,a,light;
  if(vS.w<.5){vec2 q=vec2(vQ.x*2.-1.,vQ.y);float r=length(q);if(r>1.)discard;
    // It curls, and shows the brush only at its rim.
    float turn=(h1(vec2(seed,4.))-.5)*3.+r*1.6,c=cos(turn),s=sin(turn);vec2 w=mat2(c,s,-s,c)*q;
    float n=vn(w*vec2(2.1,3.2)+seed*3.1+uTime*.15)*.6+vn(w*vec2(4.,11.)+seed*7.)*.4;
    a=smoothstep(.12,.75,(1.-r*r)*(.45+n*.95));a*=a;light=.50+.42*q.y+.85*(n-.5);
  }else{float u=vQ.x,v=vQ.y,run=u*vS.z*.45;
    // Threads run down it, faster than it falls itself; towards its end only they are left.
    float thread=vn(vec2(v*2.3+seed*5.,run*.5-uTime*2.6+seed)),fine=vn(vec2(v*7.+seed*9.,run*1.3-uTime*4.+seed*2.));
    float whole=.62*thread+.38*fine,torn=mix(.18,.66,smoothstep(.15,1.,u))+.42*pow(abs(v),2.4);
    a=smoothstep(torn-.16,torn+.22,whole)*smoothstep(0.,.10,u)*(1.-smoothstep(.86,1.,u));light=.30+1.1*smoothstep(.35,.85,whole)-.2*u;}
  a*=vS.y;if(a<.008)discard;
  vec3 c=mix(vC.rgb*vec3(.18,.42,.46),vC.rgb,clamp(light,0.,1.))*uLit;
  o0=vec4(c/(1.+.35*c),a);o1=vec4(octE(vec3(0.,.3,.95)),1.,a*.7);}
`;

export function createSpray(view: TownView): { spray: Spray; show(eye: readonly [number, number, number], lit?: number): void } {
  const spray = new Spray();
  const [pieces, data] = [8, new Float32Array(MOST * SIZE)];
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: pieces + 1 }, (_, i) => [i / pieces, -1, 0, i / pieces, 1, 0]).flat(), 3));
  geometry.setIndex(Array.from({ length: pieces }, (_, i) => [0, 1, 2, 1, 3, 2].map((at) => at + i * 2)).flat());
  const buffer = new THREE.InstancedInterleavedBuffer(data, SIZE).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < SIZE / 4; i++) geometry.setAttribute(`s${i}`, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4));
  geometry.instanceCount = 1;
  const own = { uLit: { value: 1 } };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared, ...own }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    // The height of the paint in the second picture stays what it was.
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    spray,
    show(eye, lit = 1) {
      mesh.visible = spray.count > 0;
      geometry.instanceCount = Math.max(1, spray.count);
      own.uLit.value = lit;
      if (!mesh.visible) return;
      data.set(spray.sort(eye));
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, spray.count * SIZE);
      buffer.needsUpdate = true;
    },
  };
}
