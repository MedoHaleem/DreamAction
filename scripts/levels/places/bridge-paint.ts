import * as THREE from "three";
import { type PaintMesh, type Rgb, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { HALO_FRAGMENT, HALO_VERTEX, LIGHT, NOISE, SKY, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/** Three ways of painting what moves on the Storm Bridge: big things that are carried, loose dabs of foam and rain, and halos round lamps. */

const materialOf = (view: TownView, vertexShader: string, fragmentShader: string, more: Record<string, THREE.IUniform> = {}, side: THREE.Side = THREE.FrontSide): THREE.RawShaderMaterial =>
  new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...view.shared, ...more }, side, blending: THREE.NoBlending });

// ---------- What is carried ----------

/**
 * Looks like what the level's still mesh is made of, but its strokes stay on it when it moves. Unlike a `Thing` it has no dark
 * outline, takes shadows of feet on its own floors, and knows the skins.
 */
const CARRIED_VERTEX = /* glsl */ `
precision highp float;
in vec3 position,normal;in vec3 color;in vec4 info;
uniform mat4 uVP,uPlace;out vec3 vQ,vP,vN,vC;flat out vec3 vR;flat out vec4 vI;
void main(){vQ=position;vP=(uPlace*vec4(position,1.)).xyz;vR=normal;vN=mat3(uPlace)*normal;vC=color;vI=info;gl_Position=uVP*vec4(vP,1.);}
`;
const CARRIED_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}
in vec3 vQ,vP,vN,vC;flat in vec3 vR;flat in vec4 vI;
uniform sampler2D tWall,tGround;uniform float uStroke;uniform vec4 uGaze;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 N=normalize(vN),a=abs(vR);float dist=length(uEye-vP);bool flat_=a.y>max(a.x,a.z);
  vec2 q=flat_?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  float ideal=uStroke*dist*(vI.y>200.?.55:1.)/sqrt(clamp(abs(dot(N,normalize(vP-uEye))),.14,1.));
  Stroke s;if(flat_)s=strokeAt(tGround,q,ideal,vI.x*3.17);else s=strokeAt(tWall,q,ideal,vI.x*3.17);
  // Whatever hangs between the eye and him opens up, stroke by stroke.
  if(uGaze.w>0.){vec3 to=uGaze.xyz-uEye,p=vP-uEye;float far=length(to);to/=far;float on=dot(p,to);
    if(on<far-.45&&vP.y>uGaze.y-.75&&length(p-to*on)+(s.rnd-.5)*.34<mix(.8,1.15,on/far))discard;}
  vec2 f=s.centre;vec3 alb=vC;int skin=int(vI.w+.5);float big=vn(f*.55+vI.x),mid=vn(f*2.3+vI.x*3.);
  if(skin==3){alb*=mix(vec3(.66,.80,1.16),vec3(1.30,1.06,.90),mid);alb*=.86+.50*big;}
  else if(skin==6)alb*=mix(vec3(.74,.78,.96),vec3(1.2,1.06,.9),vn(f*vec2(7.,1.6)+vI.x));
  else if(skin==8)alb*=mix(vec3(.80,.86,1.08),vec3(1.16,1.06,.94),vn(f*vec2(1.5,3.)+vI.x));
  else alb*=.88+.26*mid;
  vec3 c;if(vI.z>0.)c=alb*vI.z;else{if(N.y>.6)alb*=feet(vP);c=shade(alb,N,vP);}
  float L=lum(c);vec3 k=h3(s.rnd)-.5;c*=1.+(s.rnd-.5)*.52;c+=k*vec3(.34,.26,.46)*(.02+.62*L);
  o0=vec4(squash(distant(max(c,0.),vP)),1.);o1=vec4(octE(N),1.,s.height);}
`;
export interface Carried {
  /** Puts it somewhere, or, with null, out of the picture. */
  put(place: THREE.Matrix4 | null): void;
}
/** `gaze` is his breast, for what must not hide him: with a `w` of 0 it hides him all the same. */
export function createCarried(view: TownView, mesh: PaintMesh, gaze: THREE.Vector4 = new THREE.Vector4()): Carried {
  const count = mesh.data.length / STRIDE;
  const field = (size: number, from: readonly number[]): THREE.BufferAttribute => {
    const out = new Float32Array(count * size);
    for (let i = 0; i < count; i++) from.forEach((at, k) => (out[i * size + k] = mesh.data[i * STRIDE + at]!));
    return new THREE.BufferAttribute(out, size);
  };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", field(3, [0, 1, 2]));
  geometry.setAttribute("normal", field(3, [3, 4, 5]));
  geometry.setAttribute("color", field(3, [6, 7, 8]));
  geometry.setAttribute("info", field(4, [9, 10, 11, 12]));
  const uPlace = { value: new THREE.Matrix4() };
  const body = new THREE.Mesh(geometry, materialOf(view, CARRIED_VERTEX, CARRIED_FRAGMENT, { uPlace, uGaze: { value: gaze } }));
  body.frustumCulled = false;
  view.scene.add(body);
  return {
    put(place) {
      body.visible = place !== null;
      if (place) uPlace.value.copy(place);
    },
  };
}

// ---------- Dabs of paint ----------

const DAB_VERTEX = /* glsl */ `
precision highp float;
in vec2 corner;in vec4 at,along,tint;
uniform mat4 uVP;uniform vec3 uEye,uRight,uUp;out vec2 vQ;out vec3 vP;flat out vec4 vT;flat out float vK;
void main(){vec3 to=normalize(uEye-at.xyz),way=along.xyz;float fast=length(way);
  vec3 u=fast>.001?way/fast:uUp;vec3 r=cross(u,to);float l=length(r);r=l>.02?r/l:uRight;
  // Seen along its flight a dab is short, not a line.
  float size=at.w,far=size*mix(1.,along.w,smoothstep(0.,.6,l));vQ=corner;
  vK=fract(sin(dot(vec2(float(gl_InstanceID),tint.x*31.),vec2(12.9,78.2)))*43758.5);
  vP=at.xyz+r*corner.x*size+u*corner.y*far;vT=tint;gl_Position=uVP*vec4(vP,1.);}
`;
const DAB_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec2 vQ;in vec3 vP;flat in vec4 vT;flat in float vK;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float br=vn(vec2(vQ.x*5.+vK*90.,vQ.y*1.3+vK*31.));
  float e=vQ.x*vQ.x*1.05+vQ.y*vQ.y+(br-.5)*.7;if(e>.82)discard;
  vec3 alb=vT.rgb*(.72+.5*br);vec3 c=vT.a>0.?alb*vT.a:shade(alb,normalize(vec3(.15,1.,.1)),vP)*1.12;
  o0=vec4(squash(distant(c,vP)),1.);o1=vec4(.5,.5,1.,(.35+.6*br)*(1.-smoothstep(.6,.82,e)));}
`;
export interface Dabs {
  clear(): void;
  /** One dab; it lies along `way` and is `long` times as long as it is wide. */
  add(x: number, y: number, z: number, size: number, way: Vec3, long: number, color: Rgb, glow?: number): void;
  show(): void;
}
export function createDabs(view: TownView, most: number): Dabs {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(most * 12), 12).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
  ["at", "along", "tint"].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)));
  geometry.instanceCount = 1;
  const body = new THREE.Mesh(geometry, materialOf(view, DAB_VERTEX, DAB_FRAGMENT, {}, THREE.DoubleSide));
  body.frustumCulled = false;
  view.scene.add(body);
  let count = 0;
  const { array } = buffer;
  return {
    clear: () => (count = 0),
    add(x, y, z, size, [vx, vy, vz], long, color, glow = 0) {
      if (count >= most) return;
      const i = count++ * 12;
      array[i] = x;
      array[i + 1] = y;
      array[i + 2] = z;
      array[i + 3] = size;
      array[i + 4] = vx;
      array[i + 5] = vy;
      array[i + 6] = vz;
      array[i + 7] = long;
      array[i + 8] = color[0];
      array[i + 9] = color[1];
      array[i + 10] = color[2];
      array[i + 11] = glow;
    },
    show() {
      geometry.instanceCount = count;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * 12);
      buffer.needsUpdate = true;
      body.visible = count > 0;
    },
  };
}

// ---------- Halos ----------

export interface Halos {
  clear(): void;
  add(at: Vec3, size: number, color: Rgb): void;
  show(): void;
}
/** The rings of loose strokes that the town has round its lamps, for lamps that go out or are carried about. */
export function createHalos(view: TownView, most: number): Halos {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const [centre, tint, sway] = [4, 3, 1].map((size) => new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geometry.setAttribute("centre", centre);
  geometry.setAttribute("tint", tint);
  geometry.setAttribute("sway", sway);
  geometry.instanceCount = 1;
  const body = new THREE.Mesh(geometry, materialOf(view, HALO_VERTEX, HALO_FRAGMENT, {}, THREE.DoubleSide));
  body.frustumCulled = false;
  view.scene.add(body);
  let count = 0;
  return {
    clear: () => (count = 0),
    add([x, y, z], size, [r, g, b]) {
      if (count >= most || size < 0.05) return;
      centre.setXYZW(count, x, y, z, size);
      tint.setXYZ(count++, r, g, b);
    },
    show() {
      geometry.instanceCount = count;
      centre.needsUpdate = tint.needsUpdate = true;
      body.visible = count > 0;
    },
  };
}

// ---------- Water on the road ----------

const MIRRORED = 14;
const POOL_VERTEX = /* glsl */ `
precision highp float;
in vec3 position;in float wet;uniform mat4 uVP;out vec3 vP;flat out float vWet;
void main(){vP=position;vWet=wet;gl_Position=uVP*vec4(position,1.);}
`;
const POOL_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${SKY}
in vec3 vP;flat in float vWet;uniform sampler2D tGround;uniform float uStroke;uniform vec4 uMirrored[${MIRRORED}];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 to=vP-uEye;float dist=length(to);
  float slope=sqrt(clamp(abs(to.y/dist),.12,1.));Stroke s=strokeAt(tGround,vP.xz,uStroke*dist*.8/slope,7.);
  vec2 c=s.centre;if(length(c-vP.xz)>dist*.2+2.)c=vP.xz;
  float n=vn(c*vec2(.42,.36)+3.)+.42*vn(c*1.25+11.)+.12*vn(c*4.1),deep=n-vWet;
  vec3 at=vec3(c.x,vP.y,c.y),V=normalize(at-uEye);
  // Lamps stand in the wet road on their heads, drawn out towards whoever looks.
  float gold=0.;vec3 side=normalize(vec3(V.z,0.,-V.x));float ripple=.05*(vn(c*3.+uTime*1.3)-.5);
  for(int i=0;i<${MIRRORED};i++){vec4 l=uMirrored[i];if(l.w<=0.)continue;
    vec3 d=vec3(l.x,2.*vP.y-l.y,l.z)-uEye;float far=length(d);d/=far;if(dot(d,V)<.3)continue;
    float across=dot(d,side)+ripple,along=asin(clamp(d.y,-1.,1.))-asin(clamp(V.y,-1.,1.));
    gold+=l.w*exp(-across*across/(.0011+.05/(far*far)))*exp(-along*along/(along<0.?.05:.016))*min(1.4,15./far);}
  gold*=.45+.9*vn(c*2.7+s.rnd*3.);
  bool pool=deep>0.;if(!pool&&gold<.34+.5*s.rnd)discard;
  vec3 N=vec3(0.,1.,0.),R=reflect(V,normalize(vec3(ripple*1.6,1.,ripple)));
  vec3 sky=textureLod(tSky,skyUv(skyAt(normalize(vec3(R.x,abs(R.y)+.12,R.z)))),0.).rgb;
  float glance=mix(.32,.85,pow(1.-clamp(-V.y,0.,1.),2.));
  vec3 bed=shade(vec3(.10,.17,.19),N,at),col=mix(bed,sky*.8,glance);
  col=mix(bed*.72,col,smoothstep(.0,.07,deep));
  if(!pool)col=shade(vec3(.20,.24,.25),N,at);
  col*=mix(.55,1.,feet(vP));
  col+=vec3(1.,.50,.10)*min(gold,1.3)*(pool?.72:.5);
  float L=lum(col);col*=1.+(s.rnd-.5)*.34;col+=(h3(s.rnd)-.5)*vec3(.16,.2,.24)*(.01+.4*L);
  o0=vec4(squash(distant(max(col,0.),vP)),1.);o1=vec4(.5,.5,1.,s.height*(pool?.6:1.));}
`;
export interface Pools {
  /** The lamps that are seen in it, the nearest first: place and strength. */
  mirror(lamps: readonly { at: Vec3; strong: number }[]): void;
  /** Whether they are there at all: some lie on a floor that goes. */
  stand(on: boolean): void;
}
/** Rain that stands on level floors. `wet` is where it begins: at 0.6 most is under water, at 1.1 hardly anything. */
export function createPools(view: TownView, floors: readonly { x0: number; x1: number; z0: number; z1: number; y: number; wet: number }[]): Pools {
  const [points, wets]: [number[], number[]] = [[], []];
  for (const { x0, x1, z0, z1, y, wet } of floors) {
    points.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
    wets.push(wet, wet, wet, wet, wet, wet);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("wet", new THREE.Float32BufferAttribute(wets, 1));
  const uMirrored = { value: Array.from({ length: MIRRORED }, () => new THREE.Vector4()) };
  const body = new THREE.Mesh(geometry, materialOf(view, POOL_VERTEX, POOL_FRAGMENT, { uMirrored }, THREE.DoubleSide));
  body.frustumCulled = false;
  view.scene.add(body);
  return {
    stand: (on) => void (body.visible = on),
    mirror: (lamps) => uMirrored.value.forEach((one, i) => {
      const lamp = lamps[i];
      if (lamp) one.set(...lamp.at, lamp.strong);
      else one.set(0, 0, 0, 0);
    }),
  };
}
