import * as THREE from "three";
import { SHIFT } from "../../../src/levels/places/train-plan";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, NOISE, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { Mood } from "../mood";

/** The night around the train: a sky with one great whirl over the way ahead, and a sea of clouds that it runs across. */

export const MOOD: Mood = {
  air: "#282a59", haze: { clear: 26, each: 0.0062, most: 0.8 }, below: "#3f3664", above: "#4a4c7c", moon: "#8d85b2", from: [0.55, 0.72, -0.42],
  sky: { low: "#4a4684", high: "#171b52", pale: "#8e93c4", dark: "#14133f", whirls: 0.5, whirl: "#c9c7b8", stars: 20, star: "#e8ecff", moon: null },
};

// ---------- Sky ----------

const fract = (v: number): number => v - Math.floor(v);
const hash = (x: number, y: number): number => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (v: number): number => v * v * (3 - 2 * v);
  const [u, v] = [s(x - i), s(y - j)];
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const ramp = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Heading (0 is forward, above 0 to the left), height, size and the way each whirl turns. The first two hang over the engine, as in the concept. */
const WHIRLS = [[0.36, 0.42, 0.21, 1], [-0.17, 0.31, 0.105, 1], [2.1, 0.55, 0.26, 1], [3.55, 0.48, 0.25, -1], [4.75, 0.55, 0.2, 1]] as const;
const around = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Middle of the stream of light that runs around the whole sky: it comes down from the left and sweeps under the great whirl. */
const stream = (a: number): number => 0.5 + 0.1 * Math.sin(a * 2 - 0.9) + 0.06 * Math.sin(a * 3 + 1.4) - 0.17 * Math.exp(-((around(a, 0.36) / 0.4) ** 2));
/** How far a strand lies above the middle of the stream. Colours follow it and strokes run along it, whirls and all. The heading comes first: a column of the picture shares it. */
const strandAt = (a: number): ((up: number) => number) => {
  const [middle, turned] = [stream(a), WHIRLS.map(([x]) => around(a, x))];
  return (up) => {
    let off = up - middle + 0.014 * Math.sin(a * 11 + up * 9);
    for (let n = 0; n < WHIRLS.length; n++) {
      const [, y, size, turn] = WHIRLS[n]!;
      const [dx, dy] = [turned[n]!, up - y];
      off += turn * size * 1.75 * Math.exp((-(dx * dx + dy * dy) / (size * size)) * 1.1);
    }
    return off;
  };
};

export function paintSky({ shared }: TownView): void {
  const [w, h] = [1024, 384];
  const [colors, ways] = [new Uint16Array(w * h * 4), new Uint8Array(w * h * 4)];
  const [low, high, mid, deep, pale, cream, ochre, blue, rose] = ["#373467", "#0c0f33", "#1a1d50", "#090a26", "#8593c4", "#e2dcc0", "#ab9058", "#36509c", "#8a3048"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const c = [0, 0, 0];
  const over = (to: Rgb, k: number, bright = 1): void => {
    for (let i = 0; i < 3; i++) c[i] = c[i]! + (to[i]! * bright - c[i]!) * k;
  };
  const stars = Array.from({ length: 70 }, (_, i) => [((i + hash(i, 3)) / 70) * Math.PI * 2, 0.16 + hash(i, 7) * 1.05, 0.0075 + 0.008 * hash(i, 11) ** 2] as const);
  const columns = Array.from({ length: w }, (_, i) => {
    const a = ((i + 0.5) / w) * Math.PI * 2;
    return { a, strand: strandAt(a), beside: strandAt(a + 0.004), whirls: WHIRLS.map(([x]) => around(a, x)), stars: stars.map(([x]) => around(a, x)), flows: 1 - 0.85 * Math.exp(-((around(a, -0.95) / 0.5) ** 2)), behind: Math.exp(-((around(a, Math.PI) / 1.15) ** 4)), ahead: around(a, 0) };
  });
  for (let j = 0; j < h; j++) {
    const up = ((j + 0.5) / h) * 1.5 - 0.12;
    const close = stars.flatMap(([, y, size], n) => (Math.abs(up - y) / size < 3 ? [n] : []));
    for (let i = 0; i < w; i++) {
      const column = columns[i]!;
      const { a, flows, behind, ahead } = column;
      const [rx, ry] = [Math.cos(a), Math.sin(a)];
      const off = column.strand(up);
      let [fx, fy] = [(column.strand(up + 0.004) - off) / 0.004, (off - column.beside(up)) / 0.004];
      let [near, arm] = [0, 0];
      for (let n = 0; n < WHIRLS.length; n++) {
        const [, y, size, turn] = WHIRLS[n]!;
        const [dx, dy] = [column.whirls[n]!, up - y];
        const r = Math.hypot(dx, dy) / size;
        const k = Math.exp(-((r / 0.95) ** 4));
        if (k <= near) continue;
        [near, arm] = [k, 0.5 + 0.5 * Math.sin(r * 14 + Math.atan2(dy, dx) * turn + 1.9)];
        // Towards the middle strokes lean inwards.
        fx -= dx * k * 1.6;
        fy -= dy * k * 1.6;
      }
      const long = Math.max(1e-4, Math.hypot(fx, fy));
      [fx, fy] = [fx / long, fy / long];
      [c[0], c[1], c[2]] = low;
      over(mid, ramp(0.0, 0.2, up));
      over(high, ramp(0.2, 0.7, up));
      // Long strands along the flow, faint everywhere and bright in the stream.
      const strand = noise(rx * 3 + 20, off * 30 + ry * 2.4);
      const fine = noise(rx * 6 + ry * 5 + 50, off * 64 + ry * 3);
      over(deep, ramp(0.5, 0.95, strand) * 0.5);
      over(blue, ramp(0.6, 0.95, fine) * 0.2);
      // Right of the smaller whirl the stream runs out into the smoke.
      const bright = Math.max(Math.exp(-(((up - stream(a)) / 0.11) ** 2)) * flows, near * (0.25 + 0.75 * arm));
      over(blue, bright * (0.3 + 0.5 * strand));
      over(pale, bright * ramp(0.4, 0.8, strand) * 0.8);
      over(cream, bright * ramp(0.55, 0.85, fine) * 0.75);
      over(ochre, bright * ramp(0.6, 0.85, noise(rx * 4 + 9, off * 42 + ry * 3 + 30)) * 0.55);
      over(deep, Math.max(bright * ramp(0.6, 0.88, noise(rx * 4 + 70, off * 36 + ry * 2 + 10)) * 0.75, near * ramp(0.42, 0.1, arm) * 0.8));
      // Banks of cloud above the horizon, paler at their crests.
      const crest = 0.075 + 0.03 * Math.sin(a * 7) + 0.018 * Math.sin(a * 17 + 2);
      const bank = ramp(crest + 0.05, crest - 0.05, up);
      over(low, bank * 0.85);
      over(pale, Math.exp(-(((up - crest) / 0.014) ** 2)) * 0.5 * (0.4 + 0.6 * noise(rx * 9 + 3, ry * 9)));
      // Behind the train the last daylight lies low over the land: what falls back stands against it.
      const dusk = behind * Math.exp(-(((up - 0.1) / 0.085) ** 2));
      over(blue, dusk * (0.35 + 0.45 * strand));
      over(pale, dusk * ramp(0.42, 0.8, noise(rx * 3 + 40, up * 46 + ry * 2.2 + 0.6 * Math.sin(a * 5))) * 0.85);
      over(cream, dusk * ramp(0.6, 0.86, noise(rx * 5 + 60, up * 70 + ry * 3 + 0.6 * Math.sin(a * 5))) * 0.6);
      // The fire of the engine on the clouds in front.
      over(rose, Math.exp(-((ahead / 0.36) ** 2) - (Math.max(0, up - 0.02) / 0.17) ** 2) * (0.2 + 0.5 * strand));
      over(deep, Math.exp(-(((ahead - 0.02) / 0.24) ** 2) - ((up - 0.34) / 0.1) ** 2) * 0.35 * strand);
      for (const n of close) {
        const [, y, size] = stars[n]!;
        const r = Math.hypot(column.stars[n]! * Math.cos(up), up - y) / size;
        if (r < 3) over(cream, Math.exp(-r * r * 0.9), 1.25);
      }
      const at = (j * w + i) * 4;
      for (let n = 0; n < 3; n++) colors[at + n] = THREE.DataUtils.toHalfFloat(c[n]!);
      colors[at + 3] = THREE.DataUtils.toHalfFloat(1);
      ways[at] = Math.round((fx * 0.5 + 0.5) * 255);
      ways[at + 1] = Math.round((fy * 0.5 + 0.5) * 255);
      ways[at + 3] = 255;
    }
  }
  const made = (data: Uint16Array | Uint8Array, type: THREE.TextureDataType): THREE.DataTexture => {
    const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type);
    texture.wrapS = THREE.RepeatWrapping;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };
  shared.tSky!.value = made(colors, THREE.HalfFloatType);
  shared.tFlow!.value = made(ways, THREE.UnsignedByteType);
}

// ---------- Clouds, smoke and steam ----------

/** Where the fire is that colours smoke and clouds, and how far it reaches. */
const FIRE = { at: [0, 5, 206 + SHIFT], far: 58 } as const;

const PUFF_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position,normal;in vec2 lump;in vec4 at,form;in vec2 tone;
uniform mat4 uVP;uniform vec4 uTilt;out vec3 vP,vN,vL;flat out vec4 vForm;flat out vec2 vTone;flat out vec2 vLump;
void main(){
  float c=cos(form.y),s=sin(form.y);float bump=sin(position.x*5.+form.w)*sin(position.y*6.+form.w*2.)*sin(position.z*5.5+form.w*3.);vec3 p=(position+normal*bump*.11)*vec3(at.w*form.x,at.w*form.z,at.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  vec3 n=normal/vec3(form.x,form.z,1.);n=normalize(vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c));
  vP=p+at.xyz;vec2 r=vP.xy-uTilt.xy;vP.xy=uTilt.xy+vec2(r.x*uTilt.z-r.y*uTilt.w,r.x*uTilt.w+r.y*uTilt.z);
  vN=n;vL=normal;vForm=form;vTone=tone;vLump=vec2(lump.x*at.w,lump.y);gl_Position=uVP*vec4(vP,1.);}
`;
const PUFF_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}
in vec3 vP,vN,vL;flat in vec4 vForm;flat in vec2 vTone;flat in vec2 vLump;
uniform sampler2D tLong;uniform float uStroke,uDark;uniform vec4 uFire;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  vec3 N=normalize(vN),L=normalize(vL);float R=max(vLump.x,.2),seed=vForm.w*17.+vLump.y*3.;
  // Strokes run around each lump and wind up towards its top, as whoever paints clouds turns the wrist.
  float tc=cos(vForm.y),ts=sin(vForm.y);L=vec3(L.x*tc+L.z*ts,L.y,-L.x*ts+L.z*tc);
  // The middle of the winding looks back at whoever rides towards it, so that strokes follow the outline.
  vec3 A=normalize(vec3(-sign(vP.x)*(.25+.5*h1(vec2(seed,1.))),.15+.35*h1(vec2(seed,2.)),-.8)),U=normalize(cross(vec3(0.,1.,0.),A)),W=cross(A,U);L=vec3(dot(L,U),dot(L,A),dot(L,W));
  float az=atan(L.z,L.x),el=asin(clamp(L.y,-1.,1.)),ring=max(cos(el),.18);
  vec2 q=vec2(az*R*ring,el*R+az*R*.2);
  Stroke s=strokeAt(tLong,q,uStroke*1.5*length(vP-uEye),seed);
  float el2=clamp(s.centre.y/R-az*.2,-1.5,1.57),az2=s.centre.x/(R*ring);
  vec3 M=U*cos(az2)*cos(el2)+A*sin(el2)+W*sin(az2)*cos(el2);
  float light=.5+.5*dot(M,normalize(vec3(.35,.95,-.12)));
  float t=light*light*.98+(s.rnd-.5)*.36-.08;
  vec3 deep=vec3(.013,.011,.046),body=vec3(.034,.038,.128),pale=vec3(.092,.105,.262),crest=vec3(.37,.41,.66);
  if(vTone.x>.5){deep=vec3(.014,.011,.034);body=vec3(.045,.037,.088);pale=vec3(.115,.102,.195);crest=vec3(.27,.25,.40);}
  body=mix(body,vec3(.052,.036,.130),h1(vec2(seed,4.)));
  vec3 c=mix(deep,body,smoothstep(.05,.42,t));c=mix(c,pale,smoothstep(.42,.78,t));c=mix(c,crest,smoothstep(.80,1.08,t)*.9);
  vec3 to=uFire.xyz-vP;float far=length(to);
  float hot=max(vTone.y,exp(-far*far/(uFire.w*uFire.w)))*(.25+.75*smoothstep(-.35,.8,dot(M,to/max(far,.01))));
  c=mix(c,mix(vec3(.10,.010,.035),vec3(.66,.095,.085),clamp(t*1.05+hot*.12,0.,1.))*(.55+.8*s.rnd),clamp(hot,0.,1.)*.86);
  c*=1.-uDark;
  float a=air(vP);c=mix(c,HORIZON*1.05,a*(vTone.x>.5?.5:.86)*(1.-.6*clamp(hot,0.,1.)));
  o0=vec4(squash(c),1.);o1=vec4(octE(N),1.,s.height*.9);}
`;

const UNDER_VERTEX = /* glsl */ `
precision highp float;layout(location=0) in vec3 position;uniform mat4 uVP;uniform vec4 uTilt;out vec3 vP;
void main(){vP=position;vec2 r=vP.xy-uTilt.xy;vP.xy=uTilt.xy+vec2(r.x*uTilt.z-r.y*uTilt.w,r.x*uTilt.w+r.y*uTilt.z);gl_Position=uVP*vec4(vP,1.);}
`;
/** What lies between the lumps, and the whole sea further out: long low waves with pale crests. */
const UNDER_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}
in vec3 vP;uniform sampler2D tLong;uniform float uStroke,uDark,uRolled,uOpen;uniform vec4 uFire;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float sea(vec2 p){float a=vn(p*vec2(.07,.12)),b=vn(p*vec2(.17,.31)+7.);float r=1.-abs(a*2.-1.);return r*r*.72+b*.36;}
void main(){float far=length(vP-uEye);vec2 p=vec2(vP.z+uRolled,vP.x);
  // It opens over the river: first right beside the train, then further out.
  if(uOpen>0.){float edge=abs(vP.x)+(vn(p*.07)-.5)*46.+(vn(p*.3)-.5)*12.;if(edge<uOpen*250.)discard;}
  Stroke s=strokeAt(tLong,p,uStroke*2.6*sqrt(far*max(far*.25,6.)),3.);
  float h=sea(s.centre),d=h-sea(s.centre+vec2(0.,2.2));
  float t=(h*.75+d*1.4+(s.rnd-.5)*.3)*mix(.42,1.,smoothstep(30.,150.,far));
  vec3 c=mix(vec3(.013,.011,.046),vec3(.036,.040,.132),smoothstep(.2,.55,t));c=mix(c,vec3(.120,.138,.330),smoothstep(.55,.85,t));c=mix(c,vec3(.38,.40,.66),smoothstep(.88,1.15,t));
  vec3 to=uFire.xyz-vP;float hot=exp(-dot(to,to)/(uFire.w*uFire.w*1.8));c=mix(c,vec3(.52,.075,.10)*(.4+t),hot*.8);
  c*=1.-uDark;c=mix(c,HORIZON*1.05,air(vP)*.9);
  o0=vec4(squash(c),1.);o1=vec4(.5,.5,1.,s.height*.8);}
`;

/** Lumps of a ball that lie against one another: [x, y, z, r] each. */
const HEAPS = [
  [[0, 0, 0, 0.62], [0.52, -0.12, 0.2, 0.44], [-0.5, -0.1, -0.1, 0.46], [0.1, -0.16, 0.6, 0.4], [-0.12, -0.14, -0.58, 0.42], [0.26, 0.3, -0.12, 0.36], [-0.28, 0.24, 0.24, 0.34], [0.78, -0.26, -0.2, 0.28], [-0.8, -0.24, 0.24, 0.28]],
  [[0, 0, 0, 0.62], [0.55, -0.15, 0.1, 0.42], [-0.55, -0.12, 0.05, 0.44], [0.05, -0.1, 0.55, 0.4], [0.22, 0.26, -0.16, 0.36], [-0.26, 0.2, 0.18, 0.34]],
] as const;
function heapShape(lumps: readonly (readonly [number, number, number, number])[], fine: number): THREE.InstancedBufferGeometry {
  const ball = new THREE.SphereGeometry(1, fine, Math.round(fine * 0.62), 0, Math.PI * 2, 0, Math.PI * 0.72).toNonIndexed();
  const [from, normals] = [ball.getAttribute("position"), ball.getAttribute("normal")];
  const [position, normal, lump]: [number[], number[], number[]] = [[], [], []];
  lumps.forEach(([x, y, z, r], n) => {
    for (let i = 0; i < from.count; i++) {
      position.push(x + from.getX(i) * r, y + from.getY(i) * r, z + from.getZ(i) * r);
      normal.push(normals.getX(i), normals.getY(i), normals.getZ(i));
      lump.push(r, n);
    }
  });
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("lump", new THREE.BufferAttribute(new Float32Array(lump), 2));
  return geometry;
}
export interface Puffs {
  clear(): void;
  /** `form`: how wide and how high against its depth, turned by `turn`; `smoke` for darker colours, `hot` for the light of the fire from within. */
  add(x: number, y: number, z: number, size: number, wide: number, turn: number, high: number, seed: number, smoke?: boolean, hot?: number): void;
  show(): void;
}
function createPuffs(view: TownView, uniforms: Record<string, THREE.IUniform>, kind: 0 | 1, most: number, fine: number): Puffs {
  const geometry = heapShape(HEAPS[kind], fine);
  const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(most * 10), 10).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
  geometry.setAttribute("at", new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute("form", new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.setAttribute("tone", new THREE.InterleavedBufferAttribute(buffer, 2, 8));
  geometry.instanceCount = 1;
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PUFF_VERTEX, fragmentShader: PUFF_FRAGMENT, uniforms: { ...view.shared, ...uniforms }, blending: THREE.NoBlending });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  let count = 0;
  return {
    clear: () => void (count = 0),
    add(x, y, z, size, wide, turn, high, seed, smoke = false, hot = 0) {
      if (count >= most || size <= 0.02) return;
      buffer.array.set([x, y, z, size, wide, turn, high, seed, smoke ? 1 : 0, hot], count++ * 10);
    },
    show() {
      geometry.instanceCount = count;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * 10);
      buffer.needsUpdate = true;
      mesh.visible = count > 0;
    },
  };
}

export interface Air {
  /** How far the world leans in a curve, in radians, how dark it is (0 to 1), and how far the clouds have opened over the river. */
  tilt: number;
  dark: number;
  open: number;
  rolled: number;
  /** The place of the one who looks along the train, and seconds. */
  z: number;
  time: number;
  /** Where the train ends behind him: smoke hides what lies further back. */
  tail: number | null;
}
interface Cloud {
  x: number;
  y: number;
  z: number;
  size: number;
  wide: number;
  high: number;
  seed: number;
}
/** How long the piece of cloud sea is that comes round again and again. */
const ROUND = 440;
export const FUNNEL = { x: 0, y: 9.9, z: 211.6 + SHIFT } as const;

export function createNight(view: TownView): { show(air: Air): void } {
  paintSky(view);
  const uTilt = { value: new THREE.Vector4(0, -1.5, 1, 0) };
  const uDark = { value: 0 };
  const [uRolled, uOpen] = [{ value: 0 }, { value: 0 }];
  const uFire = { value: new THREE.Vector4(...FIRE.at, FIRE.far) };
  const [near, far] = [createPuffs(view, { uTilt, uDark, uFire }, 0, 420, 12), createPuffs(view, { uTilt, uDark, uFire }, 1, 620, 9)];
  const under = new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(under, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: UNDER_VERTEX.replace("vP=position", "vP=position+vec3(0.,0.,uAt)").replace("uniform vec4 uTilt;", "uniform vec4 uTilt;uniform float uAt;"), fragmentShader: UNDER_FRAGMENT, uniforms: { ...view.shared, uTilt, uDark, uFire, uRolled, uOpen, uAt: { value: 0 } }, blending: THREE.NoBlending }));
  sea.frustumCulled = false;
  view.scene.add(sea);
  under.translate(0, -13.5, 0);
  const rows = (n: number, x0: number, x1: number, size: readonly [number, number], y: (x: number, k: number) => number, salt: number): Cloud[] => Array.from({ length: n }, (_, i) => {
    const k = hash(i, salt);
    const x = (x0 + (x1 - x0) * hash(i, salt + 1)) * (i % 2 ? 1 : -1);
    const big = size[0] + (size[1] - size[0]) * k * k;
    return { x, y: y(Math.abs(x), k), z: ((i + hash(i, salt + 2)) / n) * ROUND, size: big, wide: 0.9 + hash(i, salt + 3) * 0.45, high: 0.78 + hash(i, salt + 4) * 0.34, seed: hash(i, salt + 5) * 40 };
  });
  // Close by they stay below the rails, further out they come up to them, and here and there one towers.
  const clouds = [...rows(64, 0, 11, [4, 7], (_, k) => -14.2 + k * 1.4, 81), ...rows(190, 10, 42, [3.6, 7.5], (x, k) => -11.5 + x * 0.075 + k * 1.6, 1), ...rows(34, 26, 70, [8, 14], (x, k) => -11 + x * 0.05 + k * 2, 21)];
  const waves = [...rows(330, 34, 150, [6, 15], (x, k) => -13 + x * 0.035 + k * 1.5, 41), ...rows(150, 110, 250, [14, 30], (x, k) => -14 + x * 0.028 + k * 3, 61)];
  const round = (z: number, middle: number): number => middle + ((((z - middle) % ROUND) + ROUND * 1.5) % ROUND) - ROUND / 2;
  return {
    show({ tilt, dark, open, rolled, z, time, tail }) {
      uTilt.value.set(0, -1.5, Math.cos(tilt), Math.sin(tilt));
      [uDark.value, uRolled.value, uOpen.value] = [dark, rolled, open];
      (sea.material as THREE.RawShaderMaterial).uniforms.uAt!.value = z;
      near.clear();
      far.clear();
      const middle = z + 60;
      for (const [list, to] of [[clouds, near], [waves, far]] as const) {
        for (const { x, y, z: at, size, wide, high, seed } of list) {
          const zz = round(at - rolled, middle);
          // At both ends of the round they sink away into the haze.
          const fade = Math.min(1, (ROUND / 2 - Math.abs(zz - middle)) / 36);
          const parted = Math.max(0, open * 260 - Math.abs(x)) * 0.16;
          if (parted > 9) continue;
          to.add(x + Math.sign(x) * parted, y - (1 - fade) * 12 - parted * 1.4 + 0.25 * Math.sin(time * 0.4 + seed), zz, size, wide, seed, high, seed);
        }
      }
      // The engine's smoke: out of the funnel in beats, back over the train, wider and paler as it goes.
      const beat = 0.21;
      const first = Math.floor(time / beat);
      for (let i = 0; i < 66; i++) {
        const n = first - i;
        const t = time - n * beat;
        if (n < 0 && time > 40) continue;
        const [r1, r2] = [hash(n, 5) - 0.5, hash(n, 9) - 0.5];
        const run = t * 10.5;
        const size = 1.15 + 3.5 * (1 - Math.exp(-t / 4.2)) * (0.8 + r1 * 0.5);
        const [x, y] = [FUNNEL.x + r1 * (0.6 + t * 0.7) - t * 0.75, FUNNEL.y + 1.1 + 5.4 * (1 - Math.exp(-t / 1.3)) + t * 0.62 + r2 * t * 0.35];
        const fade = Math.min(1, (66 * beat - t) / 2.5);
        near.add(x, y, FUNNEL.z - run, size * fade, 1.05, n, 0.86, n % 40, true, Math.exp(-t / 1.5) * 0.95);
      }
      // Red clouds that the fire tears up on both sides of the engine.
      for (let i = 0; i < 46; i++) {
        const side = i % 2 ? 1 : -1;
        const t = (time * 0.3 + i / 46 + hash(i, 2) * 0.03) % 1;
        const grow = Math.sin(Math.min(1, t * 1.15) * Math.PI);
        near.add(side * (6.8 + hash(i, 4) * 3.4 + t * 8), -3.4 + hash(i, 6) * 2.8 + t * 5, 219 + SHIFT - t * 48, (2 + hash(i, 8) * 2.6) * grow, 1.1, i, 0.85, i, true, 0.75 * (1 - t));
      }
      if (tail !== null) for (let i = 0; i < 24; i++) {
        const t = (time * 0.5 + i / 24) % 1;
        near.add(Math.sin(i * 2.4) * (3 + 5 * t), -1.5 + (i % 5) * 1.6 + t * 1.5, tail - 1.5 - t * 34, 3.2 + t * 4.5, 1.2, i, 0.85, i, true, 0);
      }
      near.show();
      far.show();
    },
  };
}
