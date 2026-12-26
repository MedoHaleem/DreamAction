import * as THREE from "three";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { smooth } from "./camera";
import { bowlAt, SINKS } from "./street-seat";
import { CHAIR as T, HIM } from "./street-way";

/** The breath of nobody: thin smoke curls up from the pipe, and as the seat gives way it is blown forward, as by somebody who sits down and breathes out. */

const [WISPS, STEPS] = [3, 40];
const VERTEX = /* glsl */ `
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec3 uEye,uBowl,uOut;uniform float uSecond;out vec3 vQ;
vec3 at(float u,float i){float curl=sin(u*(8.5+1.7*i)+i*2.4-uSecond*2.6)*(.004+.085*u*(1.2-.5*u))+.05*(i-1.)*u,deep=cos(u*7.+i*1.3-uSecond*2.)*.07*u;
  vec3 side=vec3(-uOut.z,0.,uOut.x);float blown=length(uOut);
  return uBowl+vec3(0.,(.62+.06*i-.22*blown)*u,0.)+(blown>0.?normalize(side):vec3(0.))*curl+uOut*(u*sqrt(u)*(.8+.1*i)+deep);}
void main(){float u=position.x,i=position.z;vec3 p=at(u,i),along=at(u+.02,i)-p;
  p+=normalize(cross(uEye-p,along))*position.y*(.0055+.016*u);vQ=position;gl_Position=uVP*vec4(p,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vQ;uniform float uMuch,uSecond;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,i=vQ.z;
  // It thins out to its edges, and tears where it is old.
  float hair=vn(vec2(v*3.+i*7.,u*5.-uSecond*1.3)),a=sqrt(1.-v*v)*smoothstep(0.,.06,u)*pow(1.-u,.8);
  a*=mix(1.,smoothstep(.25,.7,hair),smoothstep(.1,.8,u))*uMuch*(1.-.2*i);if(a<.01)discard;
  vec3 c=mix(vec3(.10,.15,.40),vec3(.24,.32,.60),hair);
  o0=vec4(c/(1.+.35*c),a);o1=vec4(.5,.5,1.,a*.3);}
`;

export function createSmoke(view: TownView): { show(t: number | null): void } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: WISPS }, (_, i) => Array.from({ length: STEPS + 1 }, (_v, n) => [n / STEPS, -1, i, n / STEPS, 1, i])).flat(2), 3));
  geometry.setIndex(Array.from({ length: WISPS }, (_, i) => Array.from({ length: STEPS }, (_v, n) => [0, 1, 2, 1, 3, 2].map((at) => at + 2 * (n + i * (STEPS + 1))))).flat(2));
  const own = { uBowl: { value: new THREE.Vector3() }, uOut: { value: new THREE.Vector3() }, uMuch: { value: 0 }, uSecond: { value: 0 } };
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared, ...own }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    // The height of the paint in the second picture stays what it was.
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(t) {
      mesh.visible = t !== null && t >= T.seat && t < T.boots;
      if (t === null || !mesh.visible) return;
      const since = t - SINKS - 0.1;
      const out = -(0.03 + (since > 0 ? 0.62 * (1 - Math.exp(-since * 4.5)) : 0));
      own.uBowl.value.set(...bowlAt(t));
      own.uOut.value.set(Math.sin(HIM.heading) * out, 0, Math.cos(HIM.heading) * out);
      own.uMuch.value = 1 - 0.7 * smooth(T.boots - 0.35, T.boots, t);
      own.uSecond.value = t;
    },
  };
}
