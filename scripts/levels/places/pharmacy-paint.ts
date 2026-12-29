import * as THREE from "three";
import type { Halo, Sign } from "../../../src/ui/campaign/town/kit";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { HALO_FRAGMENT, HALO_VERTEX, LIGHT, NOISE, SIGN_FRAGMENT, SIGN_VERTEX, TILE } from "../../../src/ui/campaign/town/shaders";
import { drawSigns } from "../../../src/ui/campaign/town/signs";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * What the pharmacy has painters of its own for: the ceiling, which is a slow storm of green paint, the wet floor that
 * mirrors the tubes, light that can fail, mist, letters and the rings of paint around bulbs.
 */

/** x and z between which there is anything. */
export const BOUNDS = [-58, 56, -36, 221] as const;

const add = (view: TownView, geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform> = {}, side: THREE.Side = THREE.FrontSide): THREE.Mesh => {
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...view.shared, ...own }, side, blending: THREE.NoBlending }));
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  return mesh;
};
const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error(`The town's shader has changed: ${from.slice(0, 60)}`);
  return text.replace(from, () => to);
};

// ---------- Which way the paint of the ceiling runs ----------

const fract = (v: number): number => v - Math.floor(v);
const h1 = (x: number, y: number): number => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const soft = (v: number): number => v * v * (3 - 2 * v);
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [soft(x - i), soft(y - j)];
  return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v;
}
/** Eddies of the ceiling: x, z, size, which way round. In pairs that turn against each other, never two alike. */
const EDDIES = Array.from({ length: 46 }, (_, i): readonly [number, number, number, number] => {
  const side = i % 2 ? 1 : -1;
  const wide = i * 3.7 > 40 && i * 3.7 < 92 ? 2 : 3.9;
  return [side * wide * (0.62 + 0.6 * h1(i, 1)), i * 3.7 + (h1(i, 2) - 0.5) * 3.4 + (side > 0 ? 1.1 : 0), 1.25 + 1.55 * h1(i, 3), h1(i, 4) > 0.24 ? side : -side];
});
/** The same in the rooms beside the way through the middle: x, z, size. */
const ASIDE = [[17, 95, 2.4], [22, 90, 1.9], [27, 98, 2.6], [33, 91.5, 2.4], [38, 98, 1.8], [44, 98, 2.4], [49, 91, 2.6], [43, 84, 2.2], [49, 78, 2.4], [42, 66, 2.6], [50, 66, 2.2], [46, 58, 2.9], [41, 53, 1.8], [51, 54, 2.2], [46, 44, 1.6], [42, 33, 2.4], [50, 31, 2.7], [46, 24, 2.4], [40, 24, 1.6], [33, 24, 2], [24, 28, 2.4], [18, 21, 2.3], [23, 18, 1.7], [17, 29, 1.7], [21, 12, 1.3], [12, 14, 1.3], [11.4, 22, 1.2], [12, 31, 1.3], [-49, 138, 2.5], [-43, 143, 2.2], [-33, 144, 2.2], [-22, 144, 2.4], [-32, 154, 2.6], [-22, 153, 2.7], [-12, 156, 1.4], [-12, 149, 1.3], [-8, 145, 1.3]] as const;
EDDIES.push(...ASIDE.map(([x, z, size], i): readonly [number, number, number, number] => [x, z, size, i % 2 ? 1 : -1]));
const SWIRL_CELL = 0.25;

/** Red and green say which way the paint runs, blue how pale it is. */
function bakeSwirls(): THREE.DataTexture {
  const [x0, x1, z0, z1] = BOUNDS;
  const [w, h] = [Math.round((x1 - x0) / SWIRL_CELL), Math.round((z1 - z0) / SWIRL_CELL)];
  const [fx, fz, grain, arms] = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
  for (let j = 0; j < h; j++) {
    const z = z0 + (j + 0.5) * SWIRL_CELL;
    const close = EDDIES.filter(([, at, size]) => Math.abs(at - z) < size * 2.6);
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * SWIRL_CELL;
      const k = j * w + i;
      const lean = (noise(x * 0.16 + 4, z * 0.13 + 8) - 0.5) * 3.4;
      let [vx, vz] = [Math.sin(lean) * 0.9, Math.cos(lean) * 0.9];
      let arm = 0;
      for (const [ex, ez, size, turn] of close) {
        const [dx, dz] = [(x - ex) / size, (z - ez) / size];
        const r2 = dx * dx + dz * dz;
        const much = Math.exp(-r2 * 0.9);
        // Round it, and a little inwards: paint that is sucked down.
        vx += (-dz * turn - dx * 0.22) * much * 6;
        vz += (dx * turn - dz * 0.22) * much * 6;
        const r = Math.sqrt(r2);
        arm += (0.5 + 0.5 * Math.sin(r * 8.5 - Math.atan2(dz, dx) * turn * 2)) * Math.exp(-r2 * 1.1) * 0.75 + Math.exp(-r2 * 14) * 0.6;
      }
      const long = Math.hypot(vx, vz) || 1;
      [fx[k], fz[k], grain[k], arms[k]] = [vx / long, vz / long, noise(x * 2.6 + 50, z * 2.6), arm];
    }
  }
  const data = new Uint8Array(w * h * 4);
  // Streaks: every place takes the mean of what lies along its stream.
  const reach = 9;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      let sum = grain[k]!;
      for (const way of [-1, 1]) {
        let [px, pz] = [i, j];
        for (let n = 0; n < reach; n++) {
          const at = Math.max(0, Math.min(h - 1, Math.round(pz))) * w + Math.max(0, Math.min(w - 1, Math.round(px)));
          px += fx[at]! * way * 1.1;
          pz += fz[at]! * way * 1.1;
          sum += grain[Math.max(0, Math.min(h - 1, Math.round(pz))) * w + Math.max(0, Math.min(w - 1, Math.round(px)))]!;
        }
      }
      const streak = (sum / (reach * 2 + 1) - 0.5) * 3.1 + 0.36;
      const tone = Math.max(0, Math.min(1, streak * 0.8 + arms[k]! * 0.62 - 0.1));
      data.set([Math.round((fx[k]! * 0.5 + 0.5) * 255), Math.round((fz[k]! * 0.5 + 0.5) * 255), Math.round(tone * 255), 255], k * 4);
    }
  }
  const made = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  made.minFilter = made.magFilter = THREE.LinearFilter;
  made.needsUpdate = true;
  return made;
}

/** A piece of ceiling: seen from below only. `arch` is how much higher its middle hangs. */
export interface Roof {
  x: readonly [number, number];
  z: readonly [number, number];
  y: number;
  arch: number;
  dark: string;
  pale: string;
}
const ROOF_VERTEX = /* glsl */ `
precision highp float;layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec3 dark;layout(location=3) in vec3 pale;
uniform mat4 uVP;out vec3 vP,vN,vDark,vPale;void main(){vP=position;vN=normal;vDark=dark;vPale=pale;gl_Position=uVP*vec4(position,1.);}
`;
/** Strokes that lie along the stream, drift with it and dry up again, of about one size on the screen. */
const ROOF_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec3 vP,vN,vDark,vPale;uniform sampler2D tSwirl;uniform vec4 uSwirl;uniform float uStroke,uTime,uRage;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec4 swirl(vec2 p){return textureLod(tSwirl,(p-uSwirl.xy)*uSwirl.zw,0.);}
float bz=-1.,bh=0.,bk=.5;vec2 bc;
void lay(vec2 q,float C,float seed,float lo,float hi){
  vec2 cell=floor(q/C-1.5);
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    vec2 c=cell+vec2(i,j),k=c+seed;float z=h1(k+31.7),pick=h1(k+2.2);if(z<=bz||pick<lo||pick>hi)continue;
    vec2 ctr=(c+h2(k))*C,d=q-ctr;if(dot(d,d)>5.6*C*C)continue;
    vec2 f=swirl(ctr).rg*2.-1.;f=normalize(f+1e-4);
    float life=fract(uTime*(.10+.12*uRage)+h1(k+3.3));ctr+=f*(life-.5)*C*1.5;d=q-ctr;
    d/=max(smoothstep(0.,.2,life)*smoothstep(1.,.8,life),.05);if(dot(d,d)>5.6*C*C)continue;
    f=normalize(swirl(ctr).rg*2.-1.+1e-4);float t=(h1(k+5.3)-.5)*.2;vec2 D=mat2(cos(t),sin(t),-sin(t),cos(t))*f;
    float u=dot(d,D),v=dot(d,vec2(-D.y,D.x));u+=v*v*.25/C;
    float L=C*(1.35+.85*h1(k+9.1)),B=C*(.32+.17*h1(k+2.9)),e=u*u/(L*L)+v*v/(B*B)-.225;if(e>=1.)continue;
    float br=vn(vec2(u/C*1.6,v/C*12.)+k*17.);e+=br*.45;if(e>=1.)continue;
    bz=z;bc=ctr;bk=h1(k+7.7);float rim=abs(v)/B;bh=(.35+.65*br)*(1.-smoothstep(.75,1.,e))+.25*smoothstep(.5,.85,rim)*(1.-smoothstep(.85,1.,e));}}
void main(){vec3 V=vP-uEye,N=normalize(vN);float far=length(V),facing=clamp(abs(dot(N,V))/far,.14,1.);
  float lv=log2(max(uStroke*far*1.25/sqrt(facing),.045)),k0=floor(lv),f=smoothstep(.3,.7,lv-k0);bc=vP.xz;
  if(f<.99)lay(vP.xz,exp2(k0),k0*7.,f,2.);
  if(f>.01)lay(vP.xz,exp2(k0+1.),k0*7.+7.,-1.,f);
  vec4 s=swirl(bc);float tone=s.b;
  vec3 alb=mix(vDark,vPale,tone*tone*(1.5-.5*tone));alb=mix(alb,vec3(.42,.035,.018)*(.3+tone),uRage*smoothstep(.35,.8,tone+.25*bk)*.8);
  vec3 P=vec3(bc.x,vP.y,bc.y),c=shade(alb,N,P)+alb*uAbove*.7;
  c*=1.+(bk-.5)*.56;c=max(c+(h3(bk)-.5)*vec3(.16,.26,.22)*(.02+.5*lum(c)),0.);
  o0=vec4(squash(distant(c,vP)),1.);o1=vec4(.5,.5,1.,bh);}
`;
export interface Ceiling {
  /** 0 is as always, 1 is red and wild. */
  rage(much: number): void;
}
export function hangCeiling(view: TownView, roofs: readonly Roof[]): Ceiling {
  const [position, normal, dark, pale]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const { x: [x0, x1], z: [z0, z1], y, arch, dark: low, pale: high } of roofs) {
    const steps = 8;
    const at = (i: number): readonly [number, number] => {
      const k = i / steps;
      return [x0 + (x1 - x0) * k, y + arch * Math.sin(k * Math.PI)];
    };
    const [d, p] = [hex(low), hex(high)];
    for (let i = 0; i < steps; i++) {
      const [[ax, ay], [bx, by]] = [at(i), at(i + 1)];
      const long = Math.hypot(bx - ax, by - ay);
      const n = [(by - ay) / long, -(bx - ax) / long, 0];
      for (const [px, py, pz] of [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z0], [bx, by, z1], [ax, ay, z1]] as const) {
        position.push(px, py, pz);
        normal.push(...n);
        dark.push(...d);
        pale.push(...p);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, data] of [["position", position], ["normal", normal], ["dark", dark], ["pale", pale]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  const [x0, x1, z0, z1] = BOUNDS;
  const uRage = { value: 0 };
  const mesh = add(view, geometry, ROOF_VERTEX, ROOF_FRAGMENT, { tSwirl: { value: bakeSwirls() }, uSwirl: { value: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) }, uRage });
  mesh.renderOrder = 9e5;
  return { rage: (much) => void (uRage.value = much) };
}

// ---------- The floor ----------

/** What a floor is made of. */
export const GROUND = { wet: 0, tiles: 1, slabs: 2, frost: 3, round: 4, paving: 5, road: 6 } as const;
export interface Patch {
  x: readonly [number, number];
  z: readonly [number, number];
  y?: number;
  color: string;
  kind: (typeof GROUND)[keyof typeof GROUND];
  /** How much of the tubes it mirrors. */
  wet: number;
  /** Round instead of square: its middle is that of the box, and its radius half its width. */
  disc?: boolean;
  /** Metres it has risen at its northern end. */
  rise?: number;
  /** It rises towards larger x instead of north. */
  across?: boolean;
  /** The radius of a hole in the middle of a round one. */
  hole?: number;
}
/** A tube under the ceiling, for its mirror image. */
export interface Tube {
  x: number;
  z: number;
  /** Half its size across and along. */
  hw: number;
  hd: number;
  color: Rgb;
}
const SHINE_CELL = 0.25;
function bakeShine(tubes: readonly Tube[]): THREE.DataTexture {
  const [x0, x1, z0, z1] = BOUNDS;
  const [w, h] = [Math.round((x1 - x0) / SHINE_CELL), Math.round((z1 - z0) / SHINE_CELL)];
  const data = new Uint8Array(w * h * 4);
  const reach = 0.55;
  for (const { x, z, hw, hd, color } of tubes) {
    for (let j = Math.floor((z - hd - reach - z0) / SHINE_CELL); j <= (z + hd + reach - z0) / SHINE_CELL; j++) {
      for (let i = Math.floor((x - hw - reach - x0) / SHINE_CELL); i <= (x + hw + reach - x0) / SHINE_CELL; i++) {
        if (i < 0 || j < 0 || i >= w || j >= h) continue;
        const gap = Math.hypot(Math.max(0, Math.abs(x0 + (i + 0.5) * SHINE_CELL - x) - hw), Math.max(0, Math.abs(z0 + (j + 0.5) * SHINE_CELL - z) - hd));
        const k = Math.max(0, 1 - gap / reach) ** 2;
        for (let n = 0; n < 3; n++) data[(j * w + i) * 4 + n] = Math.min(255, data[(j * w + i) * 4 + n]! + color[n]! * k * 255);
      }
    }
  }
  const made = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  made.minFilter = made.magFilter = THREE.LinearFilter;
  made.needsUpdate = true;
  return made;
}
const GROUND_VERTEX = /* glsl */ `
precision highp float;layout(location=0) in vec3 position;layout(location=1) in vec3 tint;layout(location=2) in vec4 how;
uniform mat4 uVP;out vec3 vP;flat out vec3 vTint;flat out vec4 vHow;void main(){vP=position;vTint=tint;vHow=how;gl_Position=uVP*vec4(position,1.);}
`;
const TILE_WIDE = 0.9;
const GROUND_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}
in vec3 vP;flat in vec3 vTint;flat in vec4 vHow;uniform sampler2D tGround,tShine;uniform vec4 uSwirl,uCold;uniform float uStroke,uTime;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec3 made(vec2 p,vec2 q){float big=vn(p*.42+3.),mid=vn(p*1.9+9.);vec3 a=vTint*(.70+.40*big+.24*mid);int kind=int(vHow.x+.5);
  if(kind==0)a=mix(a,a*vec3(.66,.74,.76),smoothstep(.58,.86,vn(p*vec2(1.1,.5)+31.))*.7);
  if(kind==0||kind==2){vec2 t=floor(q/${TILE_WIDE});a*=(mod(t.x+t.y,2.)<.5?.74:1.16)*(.90+.20*h1(t+3.));if(h1(t+71.)>.95)a*=vec3(.62,.66,.70);}
  else if(kind==1){vec2 t=floor(q/.55);a*=mod(t.x+t.y,2.)<.5?.60:1.22;}
  else if(kind==2){a=mix(a,a*vec3(.50,.56,.58),smoothstep(.60,.82,vn(p*.9+17.))*.8);}
  else if(kind==3)a=mix(a,vTint*vec3(1.22,1.25,1.25),smoothstep(.46,.78,vn(p*1.3+5.)*.6+vn(p*5.+2.)*.4)*.75);
  else if(kind==4){vec2 d=q-vHow.zw;float r=length(d),n=atan(d.x,d.y)/6.2831853*24.+(mod(floor(r/1.6),2.)*.5);
    a*=(mod(floor(r/1.6)+floor(n),2.)<.5?.80:1.12);a*=1.-.45*smoothstep(.455,.49,abs(fract(r/1.6)-.5));if(r>12.2)a*=.7;}
  else if(kind==5){vec2 t=q*1.5;t.x+=floor(t.y)*.5;vec2 j=abs(fract(t)-.5);a*=.72+.6*h1(floor(t));a*=1.-.4*smoothstep(.45,.49,max(j.x,j.y));}
  else a*=mix(vec3(.66,.80,1.16),vec3(1.30,1.06,.90),mid);
  return a;}
// Joints between the tiles. They fade with the distance, before they could flicker.
float joints(vec2 q,float far){int kind=int(vHow.x+.5);if(kind>4)return 0.;float w=kind==1?.55:kind==3?1.2:${TILE_WIDE},thin=.011+far*.0011,line;
  if(kind==4){vec2 d=q-vHow.zw;float r=length(d),n=atan(d.x,d.y)/6.2831853*24.+(mod(floor(r/1.6),2.)*.5);line=min((.5-abs(fract(r/1.6)-.5))*1.6,(.5-abs(fract(n)-.5))*r*.2618);}
  else{vec2 j=(.5-abs(fract(q/w)-.5))*w;line=min(j.x,j.y);}
  return (1.-smoothstep(thin*.5,thin*1.5,line))*(1.-smoothstep(9.,30.,far));}
void main(){vec3 V=vP-uEye;float far=length(V),down=clamp(-V.y/far,.10,1.);
  Stroke s=strokeAt(tGround,vP.xz,uStroke*far*(vHow.x>.5&&vHow.x<1.5?.72:1.)/sqrt(down),5.);vec2 p=s.hit?s.centre:vP.xz;
  vec2 q=vP.xz+(vec2(vn(vP.xz*5.+2.),vn(vP.xz*5.+41.))-.5)*.05;q=mix(q,p,.12);vec3 P=vec3(p.x,vP.y,p.y),alb=made(p,q)*(1.-.55*joints(q,far)),c=shade(alb,vec3(0.,1.,0.),P)*feet(vP);
  if(vHow.y>0.){
    // The tubes lie in the wet floor as pale dabs, pulled long and torn by what was wiped over it.
    vec3 d=normalize(P-uEye);float a=vn(p*vec2(1.3,1.1)+4.)-.5,b=vn(p*vec2(1.5,.8)+19.)-.5;
    vec3 r=normalize(vec3(d.x+a*.34,-d.y+.03,d.z+b*.30));vec2 m=p+r.xz*min(6./max(r.y,.05),15.);
    vec3 g=textureLod(tShine,(m-uSwirl.xy)*uSwirl.zw,0.).rgb;if(m.y>uCold.x&&m.y<uCold.y)g*=uCold.z;
    float fres=.16+.84*pow(1.-max(r.y,0.),2.6),torn=.35+.9*smoothstep(.30,.62,vn(p*vec2(2.6,2.1)+7.));
    c=c*(1.-.30*fres*vHow.y)+HORIZON*.20*fres*vHow.y+g*fres*torn*vHow.y*.95*feet(vP);
    // And some strokes simply hold more light than others.
    c+=alb*step(.86,s.rnd)*(.10+1.5*lum(c))*vHow.y;}
  c*=1.+(s.rnd-.5)*.44;c=max(c+(h3(s.rnd)-.5)*vec3(.22,.24,.26)*(.015+.5*lum(c)),0.);
  o0=vec4(squash(distant(c,vP)),1.);o1=vec4(.5,1.,1.,s.height);}
`;
export function layGround(view: TownView, patches: readonly Patch[], tubes: readonly Tube[], cold: { value: THREE.Vector4 }): void {
  const [position, tint, how]: [number[], number[], number[]] = [[], [], []];
  for (const { x: [x0, x1], z: [z0, z1], y = 0, color, kind, wet, disc, rise = 0, across = false, hole = 0 } of patches) {
    const [cx, cz, r] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2];
    const corners = disc
      ? Array.from({ length: 48 }, (_, i) => [0, 1].map((n) => ((i + n) / 48) * Math.PI * 2)).flatMap(([a, b]) => {
          const p = (t: number, out: number): readonly [number, number] => [cx + Math.sin(t) * out, cz + Math.cos(t) * out];
          return hole > 0 ? [p(a!, hole), p(a!, r), p(b!, r), p(a!, hole), p(b!, r), p(b!, hole)] : [p(a!, 0), p(a!, r), p(b!, r)];
        })
      : ([[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]] as const);
    const c = hex(color);
    for (const [px, pz] of corners) {
      position.push(px!, y + rise * (across ? (px! - x0) / (x1 - x0) : (pz! - z0) / (z1 - z0)), pz!);
      tint.push(...c);
      how.push(kind, wet, cx, cz);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("tint", new THREE.Float32BufferAttribute(tint, 3));
  geometry.setAttribute("how", new THREE.Float32BufferAttribute(how, 4));
  const [x0, x1, z0, z1] = BOUNDS;
  add(view, geometry, GROUND_VERTEX, GROUND_FRAGMENT, { tShine: { value: bakeShine(tubes) }, uSwirl: { value: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) }, uCold: cold }).renderOrder = 8e5;
}

// ---------- Light that changes ----------

/** A light that moves, or comes and goes. */
export interface Spark {
  x: number;
  z: number;
  radius: number;
  power: number;
  color: Rgb;
}
export interface Lights {
  /** Every light that is not always there, in every picture; `left` is how much of the light in each room that can go dark is left. */
  show(sparks: readonly Spark[], left: readonly number[]): void;
}
/** Changes the lamplight that was worked out for the level. Call it after the page has laid it. */
export function wakeLights({ shared }: TownView, rooms: readonly (readonly [z0: number, z1: number, x0?: number, x1?: number])[]): Lights {
  const texture = shared.tLamp!.value as THREE.DataTexture;
  const { data, width, height } = texture.image as { data: Uint16Array; width: number; height: number };
  const field = shared.uField!.value as THREE.Vector4;
  const [cellX, cellZ] = [1 / (field.z * width), 1 / (field.w * height)];
  const base = Float32Array.from(data, (v) => THREE.DataUtils.fromHalfFloat(v));
  const dims = rooms.map((room) => ({
    from: Math.round((room[0] - field.y) / cellZ), to: Math.round((room[1] - field.y) / cellZ), was: 1,
    left: room[2] === undefined ? 0 : Math.round((room[2] - field.x) / cellX), right: room[3] === undefined ? width : Math.round((room[3] - field.x) / cellX),
  }));
  let dirty: (readonly [number, number, number, number])[] = [];
  const share = (row: number, column: number): number => dims.find(({ from, to, left, right }) => row >= from && row < to && column >= left && column < right)?.was ?? 1;
  const lay = ([i0, i1, j0, j1]: readonly [number, number, number, number]): void => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let n = 0; n < 3; n++) data[(j * width + i) * 4 + n] = THREE.DataUtils.toHalfFloat(base[(j * width + i) * 4 + n]! * share(j, i));
  };
  const box = ({ x, z, radius }: Spark): readonly [number, number, number, number] => {
    const fit = (v: number, most: number): number => Math.max(0, Math.min(most - 1, Math.floor(v)));
    return [fit((x - radius - field.x) / cellX, width), fit((x + radius - field.x) / cellX, width), fit((z - radius - field.y) / cellZ, height), fit((z + radius - field.y) / cellZ, height)];
  };
  return {
    show(sparks, left) {
      for (const one of dirty) lay(one);
      for (const [i, dim] of dims.entries()) {
        if (Math.abs(left[i]! - dim.was) <= 0.01) continue;
        dim.was = left[i]!;
        lay([0, width - 1, Math.max(0, dim.from), Math.min(height - 1, dim.to - 1)]);
      }
      dirty = sparks.map(box);
      sparks.forEach(({ x, z, radius, power, color }, n) => {
        const [i0, i1, j0, j1] = dirty[n]!;
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const [dx, dz] = [field.x + (i + 0.5) * cellX - x, field.y + (j + 0.5) * cellZ - z];
            const edge = 1 - (dx * dx + dz * dz) / (radius * radius);
            if (edge <= 0) continue;
            const k = (j * width + i) * 4;
            for (let c = 0; c < 3; c++) data[k + c] = THREE.DataUtils.toHalfFloat(THREE.DataUtils.fromHalfFloat(data[k + c]!) + (color[c]! * power * edge * edge) / 4);
          }
        }
      });
      texture.needsUpdate = true;
    },
  };
}

// ---------- Rings of paint, letters, mist ----------

export function hangHalos(view: TownView, halos: readonly Halo[]): void {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("centre", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ at, size }) => [...at, size])), 4));
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ color }) => [...color])), 3));
  geometry.setAttribute("sway", new THREE.InstancedBufferAttribute(new Float32Array(halos.length), 1));
  geometry.instanceCount = halos.length;
  // The town's lamps are all golden; here a ring takes the colour of its lamp.
  const tinted = ([["vec3(2.1,1.72,.86)", "(vT*1.5+vec3(.45))"], ["vT*vec3(1.75,1.35,.42)", "vT*1.15"], ["vec3(.42,.44,.16)", "vT*vec3(.22,.34,.30)"]] as const).reduce((text, [a, b]) => swap(text, a, b), HALO_FRAGMENT);
  add(view, geometry, HALO_VERTEX, tinted, {}, THREE.DoubleSide);
}

/** One sheet of letters holds about so many. */
const SHEET = 16;
export function hangSigns(view: TownView, signs: readonly Sign[]): void {
  for (let i = 0; i < signs.length; i += SHEET) hangSheet(view, signs.slice(i, i + SHEET));
}
function hangSheet(view: TownView, signs: readonly Sign[]): void {
  const sheet = drawSigns(signs);
  if (!sheet || signs.length === 0) return;
  const texture = new THREE.CanvasTexture(sheet.canvas);
  texture.anisotropy = 8;
  const [position, normal, uvGlow]: [number[], number[], number[]] = [[], [], []];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  signs.forEach(({ corners, glow }, i) => {
    const [u0, v0, u1, v1] = sheet.areas[i]!;
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const;
    a.set(...corners[0]);
    b.set(...corners[1]).sub(a);
    c.set(...corners[3]).sub(a);
    b.cross(c).normalize();
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[k]!);
      normal.push(b.x, b.y, b.z);
      uvGlow.push(...uv[k]!, glow);
    }
  });
  const geometry = new THREE.BufferGeometry();
  for (const [name, data] of [["position", position], ["normal", normal], ["uvGlow", uvGlow]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  add(view, geometry, SIGN_VERTEX, SIGN_FRAGMENT, { tSigns: { value: texture } });
}

/** Cold breath: broad thin strokes that creep over the floor, and flakes that sink. x, z between which it lies. */
export interface Mist {
  x: readonly [number, number];
  z: readonly [number, number];
  count: number;
  /** How high its floor lies. */
  y?: number;
}
const MIST_VERTEX = /* glsl */ `
precision highp float;precision highp int;layout(location=0) in vec2 corner;layout(location=1) in vec4 seed;layout(location=2) in vec4 room;layout(location=3) in float low;
${NOISE}${LIGHT}
uniform mat4 uVP;uniform vec3 uRight,uUp;uniform float uTime;flat out vec4 vSeed;out vec2 vQ;out vec3 vC;
void main(){bool flake=seed.w>.72;float t=uTime*(.035+.05*seed.x)+seed.y,life=fract(t),k=floor(t);
  vec2 r=vec2(h1(vec2(seed.x*91.+k,3.)),h1(vec2(seed.z*77.+k,9.)));
  vec3 at=vec3(mix(room.x,room.y,r.x),0.,mix(room.z,room.w,r.y));vec2 drift=vec2(sin(uTime*.3+seed.x*9.),cos(uTime*.23+seed.z*8.));
  at.xz+=drift*.5+vec2(.6,.9)*(life-.5)*1.6;at.y=low+(flake?mix(4.6,0.05,life):.20+.42*seed.z*seed.z+.06*sin(uTime*.5+seed.y*20.));
  float grow=smoothstep(0.,.25,life)*smoothstep(1.,.7,life),size=flake?.022+.02*seed.x:(.55+.75*seed.x)*grow;
  float far=length(at-uEye);size*=flake?1.:smoothstep(.8,2.6,far);
  vec3 p=at+uRight*corner.x*size+(flake?uUp*corner.y*size:vec3(0.,1.,0.)*corner.y*size*.13);
  vSeed=vec4(seed.xyz,flake?1.:0.);vQ=corner;
  vC=distant(shade(vec3(.50,.70,.74),vec3(0.,1.,0.),vec3(at.x,low+.3,at.z)),at);gl_Position=uVP*vec4(p,1.);}
`;
const MIST_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}in vec2 vQ;flat in vec4 vSeed;in vec3 vC;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float br=vn(vec2(vQ.x*3.,vQ.y*5.)+vSeed.xy*50.);float e=dot(vQ,vQ)*(vSeed.w>.5?1.:1.1)+(br-.5)*1.1;
  if(e>.62||(vSeed.w<.5&&vn(vec2(vQ.x*4.+vQ.y*2.,vQ.y*9.)+vSeed.zx*70.)>.46-.2*dot(vQ,vQ)))discard;
  vec3 c=vC*(.62+.36*br);o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,.3+.6*br);}
`;
export function layMist(view: TownView, rooms: readonly Mist[]): void {
  const total = rooms.reduce((sum, { count }) => sum + count, 0);
  const [seed, room, low] = [new Float32Array(total * 4), new Float32Array(total * 4), new Float32Array(total)];
  let n = 0;
  for (const { x, z, count, y = 0 } of rooms) {
    for (let i = 0; i < count; i++, n++) {
      seed.set([h1(n, 1), h1(n, 2), h1(n, 3), h1(n, 4)], n * 4);
      room.set([...x, ...z], n * 4);
      low[n] = y;
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
  geometry.setAttribute("room", new THREE.InstancedBufferAttribute(room, 4));
  geometry.setAttribute("low", new THREE.InstancedBufferAttribute(low, 1));
  geometry.instanceCount = total;
  add(view, geometry, MIST_VERTEX, MIST_FRAGMENT, {}, THREE.DoubleSide);
}
