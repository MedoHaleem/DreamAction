import * as THREE from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/** The brush strokes that the lights, strings, wind and dust of midnight are made of: each is a bent ribbon, laid anew for every picture. */

export type V = [number, number, number];
export const TAU = Math.PI * 2;
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const along = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** A number from 0 to 1 that is always the same for the same stroke. */
export function odd(k: number, more = 0): number {
  let t = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(more + 1, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}

/** Gold is his, ember the threat, crimson the strings. */
export const PAINTS = {
  gold: hex("#ffd75e"), honey: hex("#ffae34"), pale: hex("#fff0c2"), ember: hex("#ff4a22"), hot: hex("#ff8a5c"), crimson: hex("#d01030"), blood: hex("#8c0a24"),
  dust: hex("#9a92b8"), ash: hex("#5e5a80"), wind: hex("#a9b6e6"), lilac: hex("#8d7fc0"), rose: hex("#a8455c"), bronze: hex("#b07a34"), umber: hex("#b8701c"), shade: hex("#15112e"), dusk: hex("#2b2560"), slate: hex("#45519a"), haze: hex("#d8c4d4"),
} as const satisfies Record<string, Rgb>;

/** Light with the hairs of the brush in it, a string, and dust that only the night lights. */
export const [LIGHT, STRING, DUST] = [0, 1, 2];
const SIZE = 20;
export const PIECES = 6;
export const MOST = 1100;
/** What dries up below this width grows shorter as well, or a web of hairs would be left. */
const DRY = 0.05;

export class Strokes {
  readonly data = new Float32Array(MOST * SIZE);
  count = 0;
  /** Set for what is only there to be pretty: from this eye it thins out near by, so that it never covers the fight. */
  thins: V | null = null;
  /** Along a curve from `a` past `b` to `c`, `wide` metres to either side. `lies` keeps it flat on the floor; otherwise it faces whoever looks. */
  add(a: V, b: V, c: V, wide: number, color: Rgb, glow: number, seed: number, kind = LIGHT, taper = 1, lies = false): void {
    if (this.thins) {
      const far = Math.hypot(b[0] - this.thins[0], b[1] - this.thins[1], b[2] - this.thins[2]);
      wide *= 0.15 + 0.85 * Math.max(0, Math.min(1, (far - 3) / 6)) ** 1.5;
    }
    if (this.count >= MOST || !(wide > 0.004)) return;
    if (wide < DRY && kind !== STRING) {
      const middle: V = [a[0] / 4 + b[0] / 2 + c[0] / 4, a[1] / 4 + b[1] / 2 + c[1] / 4, a[2] / 4 + b[2] / 2 + c[2] / 4];
      const k = wide / DRY;
      [a, b, c] = [along(middle, a, k), along(middle, b, k), along(middle, c, k)];
    }
    this.data.set([...a, wide, ...b, glow, ...c, seed, 0, lies ? 1 : 0, taper, kind, ...color, 0], this.count++ * SIZE);
  }
  clear(): void {
    this.count = 0;
  }
}

const VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3,s4;uniform mat4 uVP;uniform vec3 uEye;
out vec3 vN;out vec2 vQ;flat out vec4 vC,vS;
void main(){float u=position.x,v=position.y;vec3 a=s0.xyz,b=s1.xyz,c=s2.xyz;
  // What comes close to the lens draws in, or it would lie across the whole picture.
  if(s3.w!=1.&&s3.y<.5){float close=smoothstep(1.2,3.4,distance(uEye,b));a=mix(b,a,close);c=mix(b,c,close);}
  vec3 p=mix(mix(a,b,u),mix(b,c,u),u),t=mix(b-a,c-b,u);
  t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);vec3 V=uEye-p;float far=length(V),w=s0.w*mix(1.,s3.z,u);
  vec3 side=cross(s3.y>.5?vec3(0.,1.,0.):V,t);side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);
  // A string is never thinner than a pixel or two; nothing hangs right before the lens.
  if(s3.w==1.)w=max(w,min(far*.0008,w*3.));w*=smoothstep(.5,s3.y>.5?1.2:s3.w==1.?2.:4.,far);
  p+=side*v*w;vN=normalize(cross(t,side));if(dot(vN,V)<0.)vN=-vN;vQ=vec2(u,v);vC=vec4(s4.xyz,s1.w);vS=vec4(s2.w,s3.w,length(c-a)/max(w,.001),0.);
  gl_Position=uVP*vec4(p,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vN;in vec2 vQ;flat in vec4 vC,vS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,seed=vS.x,k=h1(vec2(seed,3.)),high;vec3 c;
  if(vS.y==1.){ // wet red cord, twisted, with a light along one side
    float n=sqrt(max(0.,1.-v*v)),twist=.5+.5*sin(u*min(vS.z,400.)*.9+v*2.4+seed),worn=vn(vec2(u*vS.z*.06+seed,seed*3.));
    c=vC.rgb*(.35+vC.a)*(.25+.75*n)*(.6+.55*twist)*(.7+.5*worn)+vec3(1.,.42,.36)*smoothstep(.5,.95,1.-abs(v+.3))*(.05+.35*vC.a)*twist;high=.35+.5*n;
  }else{
    float x=u*2.-1.,belly=(.55+.45*smoothstep(0.,.3,u))*(1.-.35*smoothstep(.5,1.,u));
    float hairs=clamp(vS.z*.12,1.,7.),q=v/belly,bristle=vn(vec2(u*hairs*2.+seed*7.,q*4.5+seed)),hair=vn(vec2(u*hairs*.8+seed*3.,q*9.+seed*5.)),e=pow(abs(x),2.8)*.9+q*q*.78+(bristle-.5)*.6;
    if(e>.86||hair<.48*smoothstep(.45,1.,u))discard;
    float wet=bristle*.55+hair*.45;high=(.25+.75*wet)*(1.-smoothstep(.55,.88,e));
    float load=.5+.42*q*(k>.5?1.:-1.)+1.05*(wet-.5)+.3*(.42-u);
    if(vS.y==2.)c=vC.rgb*mix(.16,.95,smoothstep(.15,.95,load))*(.7+.5*k);
    else{vec3 dark=vC.rgb*vec3(.34,.16,.12),pale=mix(vC.rgb,vec3(1.,.90,.66),.45);load+=.35*(vC.a-1.);
      c=mix(dark,vC.rgb,smoothstep(.12,.5,load));c=mix(c,pale*1.25,smoothstep(.72,1.05,load));c*=vC.a*(.85+.3*k);}
  }
  c=max(c,0.);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(normalize(vN)),1.,high);}
`;

export function createStrokes(view: TownView): { strokes: Strokes; show(): void; dispose(): void } {
  const strokes = new Strokes();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, 0, i / PIECES, 1, 0]).flat(), 3));
  geometry.setIndex(Array.from({ length: PIECES }, (_, i) => [0, 1, 2, 1, 3, 2].map((at) => at + i * 2)).flat());
  const buffer = new THREE.InstancedInterleavedBuffer(strokes.data, SIZE).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < SIZE / 4; i++) geometry.setAttribute(`s${i}`, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4));
  // One of no size, so that the shader is finished before it is needed.
  geometry.instanceCount = 1;
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    strokes,
    show() {
      mesh.visible = strokes.count > 0;
      geometry.instanceCount = Math.max(1, strokes.count);
      if (!mesh.visible) return;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, strokes.count * SIZE);
      buffer.needsUpdate = true;
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
