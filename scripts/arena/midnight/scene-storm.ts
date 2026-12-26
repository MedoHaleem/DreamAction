import * as THREE from "three";
import { MIDNIGHT } from "../../../src/arena/waves";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { smooth } from "./scene-cameras";
import { closesAt } from "./scene-dome";
import { odd } from "./scene-strokes";

/**
 * The storm over the arena: strokes of cloud that turn around the middle of the floor, lower and faster towards the
 * middle, and a second wreath of them below the edge of the floor. Where every stroke is, the graphics card works out.
 */

/** In the violets of the Marionette's card, as its own storm has them, so that one can take over from the other. */
const PAINT = ["#0e0a26", "#2a1f57", "#54428c", "#8b78bd", "#c9b6e2", "#c01a34"];
export const [CLOUDS, WREATH, BENDS] = [1560, 380, 4];

/** How high the clouds hang, `r` metres from the middle, and how far a finger of them reaches down there. The same is in the shader. */
export const cloudAt = (r: number, dips = 0): number => 17 + 8 * smooth(1, 22, r) - 8.4 * dips * Math.exp(-((r / 5.5) ** 2));

export interface Sky {
  /** How far they have closed in from the rim to the middle, 0..1; how far they have turned; how red they burn; how wide the hole in the middle is; how far they are blown away. */
  much: number;
  /** The wreath below the floor, and the finger that reaches down out of the clouds, 0..1. */
  wreath: number;
  dips: number;
  turned: number;
  red: number;
  hole: number;
  blown: number;
  /** How dark the held breath makes them, 0..1. */
  dims: number;
}
const { strikes: S, opens, rises, lands, ends } = MIDNIGHT;
export function skyAt(t: number): Sky {
  let turned = 0.16 * t + 0.5 * Math.max(0, t - S[2]) * 0.4;
  // It holds its breath as well, and then it whips round.
  const still = Math.max(0, Math.min(t, opens) - S[10]);
  turned -= still * 0.32;
  turned += 1.5 * Math.max(0, t - opens) ** 1.25 * 0.42;
  const beat = S.reduce((sum, when, i) => (t < when ? sum : Math.max(sum, (0.12 + 0.02 * i) * Math.exp(-(t - when) * 6))), 0);
  return {
    // The one camera that looks down on the floor stands among them: they are not there for it.
    much: t >= S[2] && t < S[4] ? 0 : 0.2 + 0.36 * smooth(0.8, S[6], t) + 0.24 * smooth(S[6], S[10], t) + 0.25 * smooth(opens + 0.1, opens + 0.55, t),
    wreath: smooth(0.6, S[2], t), dips: smooth(opens + 0.35, rises, t) * (1 - smooth(rises - 0.05, rises + 0.8, t)), turned,
    red: beat + 0.75 * smooth(opens, opens + 0.25, t) * (1 - 0.4 * smooth(rises, lands, t)),
    hole: 2.9 * smooth(rises - 0.12, rises + 0.12, t), blown: t < lands ? 0 : smooth(ends - 0.75, ends - 0.06, t),
    dims: 0.88 * closesAt(t),
  };
}

const VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uSky;uniform vec4 uMore;uniform float uTime;
out vec3 vN;out vec2 vQ;flat out vec4 vS;
void main(){float u=position.x-.5,v=position.y,r=s0.x,low=s0.z,seed=s1.x;
  // They close in from the rim; each comes in its own time, and goes when the ring of the landing reaches it.
  float uBlown=uMore.x,comes=.12+.88*(1.-smoothstep(2.,27.,r)),there=low>.5?smoothstep(seed*.8,seed*.8+.2,uMore.y):smoothstep(comes*.72-.02,comes*.72+.16,uSky.x*1.02+.03*seed);
  float gone=smoothstep(.0,.55,uBlown-.42*smoothstep(2.,26.,r)-.03*seed);
  float ang=s0.y-uSky.y*(low>.5?.55:7./(r+4.)+.25),len=s1.y*mix(.55,1.,there)*(1.-.6*gone);
  float rr=r*(1.+.9*gone)+(low>.5?0.:-2.2*(1.-there)),turn=u*len/max(rr,1.2),R=rr*(1.-.24*turn);
  float a=ang-turn,h=low>.5?-1.6-s0.w*3.2-.10*(r-15.):17.+8.*smoothstep(1.,22.,R)-8.4*uMore.z*exp(-R*R/30.25)+s0.w*(1.1+.05*r);
  // The hole in the middle, through which it falls, is a throat: what was in it stands high above, and dark.
  float throat=low>.5?0.:1.-smoothstep(uSky.w*.7,uSky.w+.6,r)*step(.01,uSky.w)-step(uSky.w,.01);h+=throat*(6.+5.*s1.w);
  h+=.35*sin(uTime*.7+seed*40.+u*3.)+2.5*gone;
  vec3 p=vec3(sin(a)*R,h,cos(a)*R+.6);float da=.02;float R2=rr*(1.-.24*(turn+da));
  vec3 q=vec3(sin(a-da)*R2,low>.5?h-.10*(R2-R):h+8.*(smoothstep(1.,22.,R2)-smoothstep(1.,22.,R))-8.4*uMore.z*(exp(-R2*R2/30.25)-exp(-R*R/30.25)),cos(a-da)*R2+.6),t=normalize(q-p),V=uEye-p;float far=length(V);
  float w=s1.z*(1.+1.1*throat)*there*(1.-gone)*smoothstep(1.5,6.,far);
  vec3 side=cross(V,t);side=dot(side,side)>1e-8?normalize(side):vec3(1.,0.,0.);p+=side*v*w;vN=V/far;
  // Two arms wind round it: the light lies along them.
  float arm=.5+.5*sin(2.*ang+5.2*log(max(rr,1.))+uSky.y*.6);vQ=position.xy;vS=vec4(seed,low>.5?.25+.4*arm*s1.w:(arm*.72+s1.w*.42-.12)*(1.-.75*throat),s1.w,s1.y/max(s1.z,.01));gl_Position=uVP*vec4(p,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vN;in vec2 vQ;flat in vec4 vS;uniform vec3 uPaint[6];uniform vec4 uSky,uMore;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,seed=vS.x*61.,x=u*2.-1.,belly=(.6+.4*smoothstep(0.,.3,u))*(1.-.3*smoothstep(.5,1.,u)),q=v/belly;
  float hairs=clamp(vS.w*.3,1.,6.),bristle=vn(vec2(u*hairs*2.+seed*7.,q*5.+seed)),hair=vn(vec2(u*hairs+seed*3.,q*10.+seed*5.)),e=pow(abs(x),2.6)*.9+q*q*.8+(bristle-.5)*.55;
  if(e>.88||hair<.42*smoothstep(.5,1.,u))discard;
  float wet=bristle*.55+hair*.45,k=h1(vec2(seed,5.)),l=clamp(vS.y+.55*(wet-.5)+.24*q*(k>.5?1.:-1.),0.,1.);
  vec3 c=mix(uPaint[0],uPaint[1],smoothstep(.04,.30,l));c=mix(c,uPaint[2],smoothstep(.28,.52,l));c=mix(c,uPaint[3],smoothstep(.55,.80,l));c=mix(c,uPaint[4],smoothstep(.84,1.02,l));
  // Some strokes are of the red of its strings, and all of them glow with it when it burns.
  if(k>.94)c=uPaint[5]*(.12+.62*l)*(.75+.7*uSky.z);
  // More than half of the strokes take the red light, from wine in the dark to coral.
  vec3 lit=mix(uPaint[0],vec3(.075,.008,.040),smoothstep(.05,.25,l));lit=mix(lit,vec3(.200,.009,.036),smoothstep(.25,.55,l));lit=mix(lit,vec3(.47,.020,.040),smoothstep(.58,.88,l));lit=mix(lit,vec3(.80,.10,.075),smoothstep(.92,1.10,l));
  float much=smoothstep(.04,.5,uSky.z);c*=1.-.3*much;c=mix(c,lit*(.7+.6*uSky.z),much*mix(.10,.97,step(.42,h1(vec2(seed,8.)))));
  c*=(.85+.3*vS.z)*(1.-uMore.w);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(normalize(vN)),1.,(.3+.7*wet)*(1.-smoothstep(.6,.9,e)));}
`;

export function createSky(view: TownView): { show(sky: Sky | null): void; dispose(): void } {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: BENDS + 1 }, (_, i) => [i / BENDS, -1, 0, i / BENDS, 1, 0]).flat(), 3));
  geometry.setIndex(Array.from({ length: BENDS }, (_, i) => [0, 1, 2, 1, 3, 2].map((at) => at + i * 2)).flat());
  const [s0, s1]: [number[], number[]] = [[], []];
  for (let i = 0; i < CLOUDS + WREATH; i++) {
    const low = i >= CLOUDS;
    // As many to a square metre everywhere, but closer in the middle, where one looks up into it.
    const r = low ? 15.6 + 17 * odd(i, 1) ** 1.3 : 0.7 + 28 * odd(i, 1) ** 0.72;
    const long = low ? 3.4 + 3 * odd(i, 4) : 1.3 + 0.2 * r + 1.3 * odd(i, 4);
    s0.push(r, odd(i, 2) * Math.PI * 2, low ? 1 : 0, low ? odd(i, 3) : odd(i, 3) * 2 - 1);
    s1.push(odd(i, 5), long, low ? 0.5 + 0.35 * odd(i, 6) : 0.17 + 0.021 * r + 0.12 * odd(i, 6), odd(i, 7));
  }
  geometry.setAttribute("s0", new THREE.InstancedBufferAttribute(new Float32Array(s0), 4));
  geometry.setAttribute("s1", new THREE.InstancedBufferAttribute(new Float32Array(s1), 4));
  geometry.instanceCount = CLOUDS + WREATH;
  const own = { uSky: { value: new THREE.Vector4() }, uMore: { value: new THREE.Vector4() }, uPaint: { value: PAINT.map((color) => new THREE.Vector3(...hex(color))) } };
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, ...own } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(sky) {
      mesh.visible = sky !== null && sky.blown < 1;
      if (!sky) return;
      own.uSky.value.set(sky.much, sky.turned, sky.red, sky.hole);
      own.uMore.value.set(sky.blown, sky.wreath, sky.dips, sky.dims);
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
