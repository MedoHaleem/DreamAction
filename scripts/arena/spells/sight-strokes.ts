import * as THREE from "three";
import { AIR, NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { LID, SIZE, type Strokes } from "./sight-shape";

/** Draws a list of brush strokes in one call. `bent` curves their plane: how far it falls back at x = 1. They carry their own paint, so the painter leaves them as they are. */

/** Into how many pieces a stroke may bend: those in the sky are looked at longer. */
export const PIECES = { sky: 5, air: 4 } as const;

const VERTEX = /* glsl */ `
precision highp float;
in vec2 corner;in vec4 middle,along,across,paint;
uniform mat4 uVP,uPlace;uniform float uBent;out vec2 vS,vIn;out vec3 vP;flat out vec4 vPaint;flat out vec3 vOwn;
void main(){vec2 s=corner;float wide=across.w>2.5?pow(max(1.-s.x*s.x,0.),.75)+.06:across.w>1.5?mix(1.,.12,pow(.5+.5*s.x,1.3)):1.;
  vec3 p=middle.xyz+along.xyz*s.x+across.xyz*(s.y*wide+along.w*s.x*s.x);
  vS=s;vIn=p.xy;vPaint=paint;vOwn=vec3(middle.w,across.w,length(along.xyz)/max(length(across.xyz),1e-5));
  p.z-=uBent*p.x*p.x;vec4 w=uPlace*vec4(p,1.);vP=w.xyz;gl_Position=uVP*w;}
`;

const f = (v: number): string => v.toFixed(4);
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}${AIR}
in vec2 vS,vIn;in vec3 vP;flat in vec4 vPaint;flat in vec3 vOwn;uniform float uLids,uAir;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float seed=vOwn.x*91.7,slim=vOwn.z;
  if(vOwn.y>.5&&vOwn.y<1.5){ // behind the lids
    float u=vIn.x/${f(LID.half)},bow=max(0.,1.-u*u),mid=${f(LID.slant)}*u;
    if(abs(u)>1.||vIn.y>mid+bow*mix(-${f(LID.shut)},${f(LID.up)},uLids)||vIn.y<mid+bow*mix(-${f(LID.shut)},-${f(LID.low)},uLids))discard;}
  float hair=vn(vec2(vS.x*slim*.55+seed,vS.y*6.5+seed*3.)),broad=vn(vec2(vS.x*slim*.4+seed*2.,vS.y*2.+seed));
  // Straight sides and a ragged end, drier towards where the brush was lifted.
  float a=abs(vS.x),e=pow(a,slim>2.?3.5:2.)+vS.y*vS.y*(slim>2.?.92:1.)+(hair-.5)*(.25+.9*vPaint.w*smoothstep(-.4,1.,vS.x));
  if(e>.94)discard;
  float ridge=smoothstep(.45,.8,abs(vS.y))*(1.-smoothstep(.8,1.,abs(vS.y)));
  vec3 c=vPaint.rgb*(.62+.55*hair+.3*broad);c+=(h3(fract(vOwn.x*7.3))-.5)*vec3(.16,.12,.2)*(lum(c)+.03);
  c=max(c,0.);c=mix(c,HORIZON,air(vP)*uAir);
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,(.3+.55*hair+.25*ridge)*(1.-smoothstep(.7,.94,e)));}
`;

export interface StrokeMesh {
  /** Where the plane of the strokes lies in the world. */
  readonly place: THREE.Matrix4;
  show(strokes: Strokes, lids?: number): void;
  hide(): void;
  dispose(): void;
}

export function createStrokeMesh(view: TownView, strokes: Strokes, pieces: number, air: number, bent = 0): StrokeMesh {
  const geometry = new THREE.InstancedBufferGeometry();
  const corners = Array.from({ length: pieces + 1 }, (_, i) => [-1, 1].map((side) => [(i / pieces) * 2 - 1, side])).flat(2);
  geometry.setAttribute("corner", new THREE.BufferAttribute(new Float32Array(corners), 2));
  geometry.setIndex(Array.from({ length: pieces }, (_, i) => [i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3]).flat());
  const buffer = new THREE.InstancedInterleavedBuffer(strokes.data, SIZE).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
  ["middle", "along", "across", "paint"].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)));
  // One empty instance: without any, the warm-up leaves the shader unfinished and the first use halts the picture.
  geometry.instanceCount = 1;
  const place = new THREE.Matrix4();
  const lidsNow = { value: 1 };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide,
    uniforms: { ...view.shared, uPlace: { value: place }, uLids: lidsNow, uAir: { value: air }, uBent: { value: bent } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    place,
    show({ count }, lids = 1) {
      geometry.instanceCount = count;
      lidsNow.value = lids;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * SIZE);
      buffer.needsUpdate = true;
      mesh.visible = count > 0;
    },
    hide: () => void (mesh.visible = false),
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
