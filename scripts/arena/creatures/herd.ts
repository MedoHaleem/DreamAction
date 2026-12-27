import * as THREE from "three";
import { LIGHT, NOISE, TALK, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { cornerKey, type Creature, type Moment, type Part, Rig, type Skin, strike } from "./rig";

/** Draws all creatures of one kind in two calls: the paint and the dark line around it. The strokes stay on the body. */

/** What a creature with a rim has more than the others; without it these are empty, and the others keep their shaders to the letter. */
interface More { strokes: string; thin: string; grow: string; paint: string; threads: string; cracks: string; edge: string; line: string }
/** Every facet is flat, so its strokes lie flat on it. */
const FLAT = `  vec2 q=a.y>max(a.x,a.z)?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  Stroke s=strokeAt(tRound,q,uStroke*dist,floor(a.x*17.+a.y*31.+a.z*47.)+13.);
  float r=s.rnd;vec3 k=h3(r)-.5,alb=vC,c;
`;
const NONE: More = { strokes: FLAT, thin: "", grow: "", paint: "", threads: "", cracks: "", edge: "", line: "" };

/** One text for every creature, whatever the number of its bones: then the graphics card compiles it once and not once for each. */
const vertex = ({ thin, grow }: More, skinned: boolean): string => /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
in vec3 position,normal,soft;in vec4 color,joint;in vec4 state,burn;${skinned ? "in vec2 spot;out vec2 vT;" : ""}
uniform mat4 uVP;uniform vec3 uEye;uniform float uContour;uniform sampler2D tBones;
out vec3 vQ,vP,vN,vC;${thin ? "out vec3 vM;" : ""}flat out vec3 vR;flat out vec4 vState,vBurn;flat out vec2 vLit;
mat4 bone(float i){int x=int(i+.5)*3,y=gl_InstanceID;return transpose(mat4(texelFetch(tBones,ivec2(x,y),0),texelFetch(tBones,ivec2(x+1,y),0),texelFetch(tBones,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}
void main(){mat4 m=bone(joint.x);if(joint.z>0.)m=m*(1.-joint.z)+bone(joint.y)*joint.z;
  vec3 p=(m*vec4(position,1.)).xyz;mat3 r=transpose(inverse(mat3(m)));
${skinned ? "  vT=spot;\n" : ""}${thin}  vN=normalize(r*normal);vR=normal;if(uContour>0.)p+=normalize(r*soft)*uContour*length(p-uEye)${grow};
  vQ=position;vP=p;vC=color.rgb;vLit=vec2(color.a,joint.w);vState=state;vBurn=burn;gl_Position=uVP*vec4(p,1.);}
`;

/** Burning away: what is left of the body, with a bright edge where it goes. */
const GONE = /* glsl */ `
float left(vec3 q,vec4 state,vec4 burn){float h=(q.y-burn.x)/(burn.y-burn.x);
  return state.w<=0.?1.:h*.75+.25*vn(vec2(q.x*7.+q.z*5.,q.y*16.))-state.w*1.05;}
`;

const paint = ({ strokes, paint, threads, cracks, edge }: More, skinned: boolean): string => /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${TALK}${GONE}
in vec3 vQ,vP,vN,vC;flat in vec3 vR;flat in vec4 vState,vBurn;flat in vec2 vLit;
uniform sampler2D tRound;uniform float uStroke;uniform vec3 uRight,uUp;${edge ? "uniform float uRim;in vec3 vM;" : ""}${skinned ? "\nin vec2 vT;uniform sampler2D tSkin;uniform float uGain;" : ""}
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float rest=left(vQ,vState,vBurn);if(rest<0.)discard;
${paint}  vec3 V=normalize(uEye-vP),N=normalize(vN)${skinned ? "*(gl_FrontFacing?1.:-1.)" : ""},a=abs(vR);float dist=length(uEye-vP);
${skinned ? strokes.replace("alb=vC", "alb=min(texture(tSkin,vT).rgb*uGain,vec3(.95))") : strokes}${threads}  c=shade(alb,N,vP)*feet(vP+vec3(0.,.35,0.));
  vec3 key=normalize(uUp*.75-uRight*.55+V*.65);
  c+=alb*vec3(.215,.220,.262)*1.5*pow(.5+.5*dot(N,key),1.6);
  c+=vec3(.085,.150,.330)*pow(1.-max(dot(N,V),0.),3.)*(.35+.65*max(N.y+.3,0.));
  // Near-black cloth needs strokes of its own colours, or it would be a hole in the picture.
  c*=1.+(r-.5)*.62;c+=k*vec3(.30,.22,.42)*(lum(c)+.012)*1.1;
  float lit=vLit.x+(vLit.y>1.5?vState.y:vLit.y>.5?vState.x:0.);
  if(vLit.x+vLit.y>0.)c=mix(c*.6,alb*(.9+.5*r)*lit,smoothstep(0.,.35,lit));
${cracks}${edge}  c=mix(c,vec3(1.5,1.35,1.0),vState.z);
  if(vState.w>0.)c=mix(vec3(1.7,.88,.16)*(.55+.9*r),c,smoothstep(.03,.09,rest));
  c=mix(max(c,0.),HORIZON,air(vP)*.6)*dim(vP);
  o0=vec4(squash(c),1.);o1=vec4(octE(N),1.,s.height);}
`;

const line = ({ line }: More): string => /* glsl */ `
precision highp float;precision highp int;
${NOISE}${GONE}
in vec3 vQ;flat in vec4 vState,vBurn;
${line ? "in vec3 vN;flat in vec2 vLit;uniform vec3 uRight,uUp;uniform float uRim;\n" : ""}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float n=vn(vQ.xy*38.+vQ.z*20.);if(n<.16||left(vQ,vState,vBurn)<.06)discard;
  o0=vec4(vec3(.010,.016,.052)*(.8+.9*n),1.);o1=vec4(.5,.5,1.,.35+.5*n);${line}}
`;

const MORE: More = {
  // A sculpted surface has no facets to lay strokes on: they follow the way it faces, finer, and stay closer to its colour.
  strokes: `  bool sculpt=vLit.y<-.5;if(sculpt)a=abs(vM)*vec3(1.,1.,1.5);
  vec2 q=a.y>max(a.x,a.z)?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  Stroke s=strokeAt(tRound,q,uStroke*dist*(sculpt?.62:1.),sculpt?(a.y>max(a.x,a.z)?19.:a.x>a.z?31.:47.):floor(a.x*17.+a.y*31.+a.z*47.)+13.);
  float r=s.rnd;vec3 k=h3(r)-.5,alb=vC,c;
  if(sculpt){r=mix(.5,r,.42);k*=.4;s.height=mix(.5,s.height,.35);}
`,
  // Lit 3 is a crack, 4 a thread, 5 a cord. The way an outline grows is as long as a thread is thick, so it leads to its middle.
  thin: `  if(joint.w>3.5)p-=mat3(m)*soft*(joint.w>4.5?mix(.72,0.,smoothstep(3.5,9.,length(p-uEye))):mix(.36,0.,smoothstep(2.6,3.4,p.y)));
  vM=normal;
`,
  grow: "*(joint.w>3.5||joint.w<-.5?.5:1.)",
  paint: `  if(vLit.y>2.5&&vLit.y<3.5&&vBurn.z<vLit.x)discard;
`,
  threads: `  if(vLit.y>3.5&&vLit.y<4.5)alb*=mix(vec3(.42,.3,.62),vec3(1.12),step(.5,fract(vQ.y*8.+(vQ.x+vQ.z)*28.)));
`,
  cracks: `  if(vLit.y>2.5&&vLit.y<3.5)c=alb*(.85+.4*r)*mix(.6,1.7,smoothstep(1.,2.,vBurn.z));
  if(vLit.y>3.5&&vLit.y<4.5)c=alb*(.9+.5*r)*vLit.x;
`,
  edge: `  c+=vec3(.50,.72,1.15)*uRim*pow(1.-max(dot(N,V),0.),3.5)*smoothstep(-.75,.35,dot(N,uUp));
  if(sculpt){float near=max(dot(N,V),0.);c+=alb*vec3(.30,.11,.17)*pow(1.-near,2.);
    c+=vec3(1.,.95,1.08)*(.12+lum(alb))*(.11*pow(max(dot(N,normalize(key+V)),0.),42.)+.05*pow(max(dot(N,normalize(key+V)),0.),9.));
    c=mix(alb*.3,c,smoothstep(.002,.021,lum(alb)));} // a throat is black, whatever light grazes it
`,
  line: `
  if(vLit.y>2.5&&vLit.y<3.5)discard;
  float moon=uRim*(vLit.y>3.5?.3:1.)*smoothstep(-.15,.55,dot(normalize(vN),normalize(uUp+uRight*.35)));
  o0.rgb=mix(o0.rgb,vec3(.42,.58,.88)*(.75+.35*n),clamp(moon,0.,1.));`,
};

export interface Herd {
  clear(): void;
  /** `flash` whitens it for a moment after a hit, 0..1. */
  add(at: { x: number; y?: number; z: number; heading: number; scale?: number }, moment: Moment, flash?: number): void;
  /** The same, put anywhere by a matrix: for what a hand holds. */
  put(place: THREE.Matrix4, moment: Moment, flash?: number): void;
  /** Hands them over; call it after the last one. */
  show(): void;
  readonly meshes: readonly THREE.Mesh[];
  readonly triangles: number;
  dispose(): void;
}

const CONTOUR = 0.0019;

export function createHerd(view: TownView, creature: Creature, most = 16): Herd {
  const rig = new Rig(creature.bones);
  const geometry = new THREE.InstancedBufferGeometry();
  const { skin } = creature;
  const packed = skin ? skinned(skin.corners()) : pack(creature, rig, creature.parts());
  const picture = skin && pictureOf(skin);
  for (const [name, [data, size]] of Object.entries(packed.fields)) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  const state = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const burn = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
  const [from, to] = creature.burns ?? [0, creature.height];
  for (let i = 0; i < most; i++) burn.setXYZW(i, from, to, 0, 0);
  geometry.setAttribute("state", state);
  geometry.setAttribute("burn", burn);
  const wide = creature.bones.length * 3;
  const bones = new THREE.DataTexture(new Float32Array(wide * most * 4), wide, most, THREE.RGBAFormat, THREE.FloatType);
  bones.needsUpdate = true;
  const more = creature.rim === undefined ? NONE : MORE;
  const made = [0, CONTOUR].map((contour) => {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: vertex(more, Boolean(skin)), fragmentShader: contour ? line(more) : paint(more, Boolean(skin)), blending: THREE.NoBlending,
      side: contour ? THREE.BackSide : skin ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...view.shared, tBones: { value: bones }, uContour: { value: contour }, ...(skin && { tSkin: { value: picture }, uGain: { value: skin.gain } }), ...(creature.rim !== undefined && { uRim: { value: creature.rim } }) },
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    return { mesh, material };
  });
  let count = 0;
  /** The first drawing takes an eighth of a second. So it is done when the page opens, with one creature whose bones are all nothing, and not when the first one appears. */
  let warming = 2;
  const place = new THREE.Matrix4();
  const put: Herd["put"] = (where, moment, flash = 0) => {
    if (count >= most) return;
    strike(creature, rig, moment);
    rig.write(bones.image.data as Float32Array, count * wide * 4, where);
    const { weak, threat, gone, cracks } = creature.glow(moment.act, moment.t, moment);
    state.setXYZW(count, weak, threat, flash, gone);
    if (cracks !== undefined && burn.getZ(count) !== cracks) {
      burn.setZ(count, cracks);
      burn.needsUpdate = true;
    }
    count++;
  };
  return {
    meshes: made.map(({ mesh }) => mesh),
    triangles: packed.corners / 3,
    clear: () => (count = 0),
    put,
    add({ x, y = 0, z, heading, scale = 1 }, moment, flash) {
      put(place.makeRotationY(heading).scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y, z), moment, flash);
    },
    show() {
      const drawn = warming > 0 && count === 0 ? 1 : count;
      if (drawn > count) (bones.image.data as Float32Array).fill(0, 0, wide * 4);
      warming--;
      geometry.instanceCount = drawn;
      bones.needsUpdate = true;
      state.needsUpdate = true;
      for (const { mesh } of made) mesh.visible = drawn > 0;
    },
    dispose() {
      for (const { mesh, material } of made) {
        view.scene.remove(mesh);
        material.dispose();
      }
      geometry.dispose();
      bones.dispose();
    },
  };
}

const LITS: Readonly<Record<NonNullable<Part["lit"]>, number>> = { plain: 0, weak: 1, sculpt: -1, threat: 2, crack: 3, thread: 4, cord: 5 };
/** Parts as the graphics card takes them. Corners of one part that lie together share the way their outline grows. */
function pack(creature: Creature, rig: Rig, parts: readonly Part[]): { corners: number; fields: Record<string, [Float32Array, number]> } {
  const corners = parts.reduce((sum, { mesh }) => sum + mesh.data.length / 14, 0);
  if (corners === 0) throw new Error(`${creature.name} has no shape`);
  const field = (size: number): [Float32Array, number] => [new Float32Array(corners * size), size];
  const fields = { position: field(3), normal: field(3), soft: field(3), color: field(4), joint: field(4) };
  let n = 0;
  for (const { bone, lit = "plain", mesh, bend, thick } of parts) {
    const { data } = mesh;
    const round = new Map<number | string, [number, number, number]>();
    const key = (i: number): number | string => cornerKey(data[i]!, data[i + 1]!, data[i + 2]!, 2000);
    for (let i = 0; i < data.length; i += 14) {
      const sum = round.get(key(i)) ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) sum[k]! += data[i + 3 + k]!;
      round.set(key(i), sum);
    }
    for (let i = 0; i < data.length; i += 14, n++) {
      const p = [data[i]!, data[i + 1]!, data[i + 2]!] as const;
      const normal = [data[i + 3]!, data[i + 4]!, data[i + 5]!];
      const soft = round.get(key(i))!;
      const long = Math.hypot(...soft);
      const second = bend?.(p);
      fields.position[0].set(p, n * 3);
      fields.normal[0].set(normal, n * 3);
      fields.soft[0].set(long > 0.01 ? soft.map((v) => (v / long) * (thick ?? 1)) : normal, n * 3);
      fields.color[0].set([data[i + 6]!, data[i + 7]!, data[i + 8]!, data[i + 11]!], n * 4);
      fields.joint[0].set([rig.at(bone), rig.at(second?.bone ?? bone), second?.share ?? 0, LITS[lit]], n * 4);
    }
  }
  return { corners, fields };
}

/** One picture for all who wear the same skin. */
const pictures = new Map<Skin, THREE.Texture>();
function pictureOf(skin: Skin): THREE.Texture {
  const known = pictures.get(skin);
  if (known) return known;
  const texture = new THREE.Texture(skin.picture());
  pictures.set(skin, texture);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
/** The corners of a skin as the graphics card takes them. */
function skinned(all: Float32Array): { corners: number; fields: Record<string, [Float32Array, number]> } {
  const corners = all.length / 15;
  const field = (size: number): [Float32Array, number] => [new Float32Array(corners * size), size];
  const fields = { position: field(3), normal: field(3), soft: field(3), color: field(4), joint: field(4), spot: field(2) };
  for (let n = 0; n < corners; n++) {
    const at = n * 15;
    const take = (from: number, size: number): Float32Array => all.subarray(at + from, at + from + size);
    fields.position[0].set(take(0, 3), n * 3);
    fields.normal[0].set(take(3, 3), n * 3);
    fields.soft[0].set(take(6, 3), n * 3);
    fields.spot[0].set(take(9, 2), n * 2);
    fields.joint[0].set([...take(11, 3), all[at + 14]! > 0.5 ? LITS.weak : LITS.sculpt], n * 4);
  }
  return { corners, fields };
}
