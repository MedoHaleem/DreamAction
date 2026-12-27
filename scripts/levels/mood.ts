import * as THREE from "three";
import type { Lamp } from "../../src/ui/campaign/town/layout";
import { hex, type Rgb } from "../../src/ui/campaign/town/mesh";
import { AIR, LIGHT } from "../../src/ui/campaign/town/shaders";
import type { TownView } from "../../src/ui/campaign/town/view";

/**
 * The air, the sky and the lamplight of a level. The town's shaders know one night; here every material in the scene
 * takes these from the level instead, and light may lie in storeys above one another.
 */

export interface Sky {
  /** At the horizon, overhead, and in the pale and the dark bands between them. */
  low: string;
  high: string;
  pale: string;
  dark: string;
  /** How far the whirls stand out, 0 to 1, and their light colour. */
  whirls: number;
  whirl: string;
  /** How many stars, up to 34, and their colour. */
  stars: number;
  star: string;
  /** Heading and height in radians, half its width in radians; `full` or a sickle. */
  moon: { heading: number; up: number; size: number; color: string; ring: string; full: boolean } | null;
}
export interface Mood {
  /** Into this colour everything far away fades. */
  air: string;
  /** How much of a thing is lost to it: a share for each metre beyond `clear`, and the most there can be. */
  haze: { clear: number; each: number; most: number };
  /** Light from everywhere, from below and from above, and that of the moon with the way it comes from. */
  below: string;
  above: string;
  moon: string;
  from: readonly [number, number, number];
  sky: Sky;
}

/** The town's own night, to begin from. */
export const NIGHT: Mood = {
  air: "#1f3e69", haze: { clear: 9, each: 0.012, most: 0.82 }, below: "#3e4770", above: "#4c6190", moon: "#8396c4", from: [-0.5, 0.74, 0.45],
  sky: {
    low: "#1f4a72", high: "#132b5a", pale: "#8fb3c4", dark: "#0c1a4a", whirls: 0.88, whirl: "#a8c0cf", stars: 34, star: "#ffe098",
    moon: { heading: 1.02, up: 0.4, size: 0.075, color: "#ffd96b", ring: "#e6c273", full: false },
  },
};

const MY_AIR = /* glsl */ `
uniform vec3 uEye,uAirTint,uAirHow;uniform float uLift;uniform vec4 uStorey;
#define HORIZON uAirTint
float air(vec3 P){return uAirHow.z*(1.-exp(-max(length(P-uEye)-uAirHow.x,0.)*uAirHow.y));}
vec3 distant(vec3 c,vec3 P){return mix(c,HORIZON,air(P));}
`;
const MY_LIGHT = /* glsl */ `
${MY_AIR}
uniform sampler2D tLamp,tLampDir;uniform vec4 uField;uniform vec4 uFeet[8];uniform vec3 uBelow,uAbove,uMoonlight,uMoonFrom;
#define MOON uMoonFrom
vec3 squash(vec3 c){return c/(1.+.35*c);}
float storey(vec3 N,vec3 P){return clamp(floor((P.y+uLift+N.y*.3-uStorey.x)/uStorey.y),0.,uStorey.z-1.);}
vec2 fieldAt(vec3 N,vec3 P){vec2 uv=clamp((P.xz+N.xz*.45-uField.xy)*uField.zw,.002,.998);return vec2(uv.x,(uv.y+storey(N,P))/uStorey.z);}
vec3 lamps(vec3 alb,vec3 N,vec3 P,float wrap){
  vec2 uv=fieldAt(N,P);vec4 L=texture(tLamp,uv);vec3 D=texture(tLampDir,uv).xyz;
  vec3 to=vec3(D.x*2.-1.,0.,D.y*2.-1.)*12.;to.y=L.a*8.-P.y-uLift;
  float up=1./(1.+.055*to.y*to.y);
  float face=max(dot(N,normalize(to+vec3(0.,.001,0.))),0.);
  return alb*L.rgb*4.*up*(wrap+(1.-wrap)*face)*2.5;}
vec3 shade(vec3 alb,vec3 N,vec3 P){
  float open=texture(tLampDir,fieldAt(N,P)).z;
  float ao=mix(open,1.,smoothstep(0.,3.4,P.y+uLift-uStorey.x-storey(N,P)*uStorey.y));
  vec3 sky=mix(uBelow,uAbove,.5+.5*N.y)*ao;
  vec3 c=alb*(sky+uMoonlight*max(dot(N,MOON),0.)*ao);
  return c+lamps(alb,N,P,.32);}
float feet(vec3 P){float k=1.;for(int i=0;i<8;i++){vec4 s=uFeet[i];vec2 d=P.xz-s.xy;float r=dot(d,d),z=s.z*s.z,h=P.y+uLift-s.w;
  if(r<3.*z&&h>-.6)k*=1.-.62*exp(-r/z*2.2)*smoothstep(.5,0.,h);}return k;}
`;

const vec = (color: string): THREE.Vector3 => new THREE.Vector3(...hex(color));
type Uniforms = Record<string, THREE.IUniform>;

/** Gives the shared uniforms what a mood needs. Call it before anything is added to the view. */
export function readyMood(view: TownView): void {
  const own: Uniforms = {
    uAirTint: { value: new THREE.Vector3() }, uAirHow: { value: new THREE.Vector3() }, uLift: { value: 0 }, uStorey: { value: new THREE.Vector4(0, 1000, 1, 0) },
    uBelow: { value: new THREE.Vector3() }, uAbove: { value: new THREE.Vector3() }, uMoonlight: { value: new THREE.Vector3() }, uMoonFrom: { value: new THREE.Vector3() },
  };
  for (const [name, uniform] of Object.entries(own)) view.shared[name] ??= uniform;
}

/** Turns every material in the scene over to the level's mood. Call it when everything is there, before `warmUp`. */
export function takeMood(view: TownView): void {
  const seen = new Set<THREE.RawShaderMaterial>();
  view.scene.traverse((thing) => {
    if (!(thing instanceof THREE.Mesh)) return;
    for (const material of [thing.material].flat() as THREE.RawShaderMaterial[]) {
      if (seen.has(material)) continue;
      seen.add(material);
      wearMood(view, material);
    }
  });
}

/** One material turned over to the level's mood. */
export function wearMood(view: TownView, material: THREE.RawShaderMaterial): void {
  for (const shader of ["vertexShader", "fragmentShader"] as const) {
    // LIGHT holds AIR, so the longer one goes first.
    material[shader] = material[shader].replace(LIGHT, () => MY_LIGHT).replace(AIR, () => MY_AIR);
  }
  for (const name of ["uAirTint", "uAirHow", "uLift", "uStorey", "uBelow", "uAbove", "uMoonlight", "uMoonFrom"]) material.uniforms[name] ??= view.shared[name]!;
}

/** The air and the light between a mood and another, `k` 0..1. What the other does not name stays. */
export function mixMood(from: Mood, to: Partial<Omit<Mood, "sky">>, k: number): Mood {
  const color = (a: string, b = a): string => {
    const [p, q] = [a, b].map((one) => [1, 3, 5].map((i) => parseInt(one.slice(i, i + 2), 16)));
    return `#${p!.map((v, i) => Math.round(v + (q![i]! - v) * k).toString(16).padStart(2, "0")).join("")}`;
  };
  const number = (a: number, b = a): number => a + (b - a) * k;
  const { haze } = from;
  return {
    air: color(from.air, to.air), below: color(from.below, to.below), above: color(from.above, to.above), moon: color(from.moon, to.moon), sky: from.sky,
    haze: { clear: number(haze.clear, to.haze?.clear), each: number(haze.each, to.haze?.each), most: number(haze.most, to.haze?.most) },
    from: [0, 1, 2].map((i) => number(from.from[i]!, to.from?.[i])) as [number, number, number],
  };
}
/** The colours of a mood; they may be changed at any time. */
export function setMood({ shared }: TownView, { air, haze, below, above, moon, from }: Mood): void {
  const put = (name: string, v: THREE.Vector3): void => void (shared[name]!.value as THREE.Vector3).copy(v);
  put("uAirTint", vec(air));
  put("uAirHow", new THREE.Vector3(haze.clear, haze.each, haze.most));
  put("uBelow", vec(below));
  put("uAbove", vec(above));
  put("uMoonlight", vec(moon));
  put("uMoonFrom", new THREE.Vector3(...from).normalize());
}

// ---------- The sky ----------

const WHIRLS = [
  [1.5, 0.345, 0.185, 1], [1.86, 0.25, 0.115, -1], [2.42, 0.4, 0.15, -1], [3.1, 0.35, 0.19, 1], [3.7, 0.3, 0.125, -1], [4.42, 0.33, 0.2, 1], [4.86, 0.225, 0.12, -1],
  [5.45, 0.38, 0.16, 1], [6.12, 0.33, 0.18, -1], [0.62, 0.34, 0.15, 1], [1.05, 0.82, 0.26, -1], [2.75, 0.86, 0.28, 1], [4.6, 0.84, 0.28, -1], [5.95, 0.86, 0.26, 1],
] as const;
const fract = (v: number): number => v - Math.floor(v);
function h1(x: number, y: number): number {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.1031), fract(x * 0.1031)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  [a, b, c] = [a + d, b + d, c + d];
  return fract((a + b) * c);
}
function vn(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (v: number): number => v * v * (3 - 2 * v);
  const [u, v] = [s(x - i), s(y - j)];
  return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v;
}
const step = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const around = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Paints a sky of its own for the level, like the town's: whirls, bands, stars and a moon. The strokes still flow as they do there. */
export function setSky({ shared }: TownView, sky: Sky): void {
  const [w, h] = [768, 256];
  const data = new Uint16Array(w * h * 4);
  const [low, high, pale, dark, whirl, star] = [sky.low, sky.high, sky.pale, sky.dark, sky.whirl, sky.star].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const moon = sky.moon && { ...sky.moon, tint: hex(sky.moon.color), halo: hex(sky.moon.ring) };
  const c = [0, 0, 0];
  const over = (to: Rgb, k: number, bright = 1): void => {
    for (let i = 0; i < 3; i++) c[i] = c[i]! + (to[i]! * bright - c[i]!) * k;
  };
  const stars = Array.from({ length: sky.stars }, (_, i) => {
    const s = h1(i, 44);
    return [((i + 0.15 + 0.7 * h1(i * 1.7 + 3, 8.1)) / sky.stars) * Math.PI * 2, 0.13 + h1(i * 2.3 + 5, 6.7) ** 1.15 * 0.95, 0.024 + 0.026 * s * s] as const;
  });
  // How far each column of the picture is turned away from a thing in the sky: once for all its rows.
  const turned = (x: number): Float64Array => Float64Array.from({ length: w }, (_, i) => around(((i + 0.5) / w) * Math.PI * 2, x));
  const [toWhirls, toStars, toMoon] = [WHIRLS.map(([x]) => turned(x)), stars.map(([x]) => turned(x)), turned(moon ? moon.heading : 0)];
  for (let j = 0; j < h; j++) {
    const up = ((j + 0.5) / h) * 1.5 - 0.12;
    const [whirls, near] = [WHIRLS.map((one, n) => [one, toWhirls[n]!] as const).filter(([[, y, size]]) => Math.abs(up - y) / size <= 2.4), stars.map((one, n) => [one, toStars[n]!] as const).filter(([[, y, size]]) => Math.abs(up - y) / size <= 4)];
    for (let i = 0; i < w; i++) {
      const on = ((i + 0.5) / w) * Math.PI * 2;
      [c[0], c[1], c[2]] = low;
      over(high, step(0, 0.75, Math.max(0, up) / 1.15));
      // The noise closes on itself where the round of the sky begins again.
      const [rx, ry] = [Math.cos(on) * 2.2, Math.sin(on) * 2.2];
      over(pale, step(0.5, 0.95, vn(rx + 9, up * 22 + ry * 1.5)) * 0.4);
      over(dark, step(0.55, 0.95, vn(rx * 1.4 + 31, up * 19 - ry * 1.3 + 40)) * 0.6);
      const wave = up - (0.205 + 0.045 * Math.sin(on * 2 + 0.8) + 0.02 * Math.sin(on * 5 + 2));
      over(pale, Math.exp(-wave * wave * 900) * 0.5);
      for (const [[, y, size, turn], to] of whirls) {
        const [dx, dy] = [to[i]!, up - y];
        const r = Math.hypot(dx, dy) / size;
        if (r > 2.4) continue;
        const band = (0.5 + 0.5 * Math.sin(r * 10.5 - Math.atan2(dy, dx) * turn - 0.6)) ** 2;
        const k = Math.exp(-r * r * 1.25) * sky.whirls;
        for (let n = 0; n < 3; n++) c[n] = c[n]! + (dark[n]! + (whirl[n]! - dark[n]!) * band - c[n]!) * k;
      }
      for (const [[, y, size], to] of near) {
        const r = Math.hypot(to[i]!, up - y) / size;
        if (r > 4) continue;
        over(star, Math.exp(-r * r * 0.34) * (0.45 + 0.3 * Math.cos(r * 5.2)), 0.75);
        over(star, Math.exp(-r * r * 2.6), 1.5);
      }
      if (moon) {
        const [dx, dy] = [toMoon[i]!, up - moon.up];
        const r = Math.hypot(dx, dy) / moon.size;
        if (r < 5) over(moon.halo, Math.exp(-r * r * 0.2) * (0.5 + 0.4 * Math.cos(r * 4.4 + 0.5)));
        const bite = moon.full ? 1 : step(0.5, 0.6, Math.hypot(dx - 0.3 * moon.size, dy - 0.12 * moon.size) / moon.size);
        over(moon.tint, step(moon.full ? 1 : 0.62, moon.full ? 0.92 : 0.52, r) * bite, moon.full ? 1.15 + 0.25 * vn(dx * 60 / moon.size / 12 + 5, dy * 60 / moon.size / 12) : 1.7);
      }
      const at = (j * w + i) * 4;
      for (let n = 0; n < 3; n++) data[at + n] = THREE.DataUtils.toHalfFloat(c[n]!);
      data[at + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  shared.tSky!.value = texture;
}

// ---------- Lamplight ----------

/** A lamp of a level: what the town calls one, though without a post; it lights its own storey only. */
export interface Glim {
  x: number;
  y: number;
  z: number;
  color: string;
  power: number;
  radius: number;
}
export const glim = (x: number, y: number, z: number, color = "#ffd9a0", power = 1, radius = 9): Glim => ({ x, y, z, color, power, radius });
/** What light does not pass, as seen from above, and between which heights. */
export interface Shade {
  x: number;
  z: number;
  hw: number;
  hd: number;
  low?: number;
  high?: number;
}
/** How levels lie above one another: the first one's floor, how high each is, and how many there are. */
export interface Storeys {
  from: number;
  each: number;
  count: number;
}
const CELL = 0.4;

export interface Field {
  lamp: THREE.DataTexture;
  toward: THREE.DataTexture;
  uField: THREE.Vector4;
  uStorey: THREE.Vector4;
}
/** Works out where lamplight falls over the whole level: seen from above, storey by storey. */
export function bakeField(lamps: readonly Glim[], shades: readonly Shade[], [x0, x1, z0, z1]: readonly [number, number, number, number], storeys: Storeys = { from: -1000, each: 4000, count: 1 }): Field {
  const [wide, deep] = [Math.ceil((x1 - x0) / CELL), Math.ceil((z1 - z0) / CELL)];
  const { from, each, count } = storeys;
  const [cells, half] = [wide * deep, THREE.DataUtils.toHalfFloat];
  // What the graphics card gets. The sums are kept for one storey at a time: a house of twenty would need a gigabyte.
  const [lit, led] = [new Uint16Array(cells * count * 4), new Uint16Array(cells * count * 4)];
  const [light, toward, weight] = [new Float32Array(cells * 4), new Float32Array(cells * 2), new Float32Array(cells)];
  const [none, middle, full] = [half(0), half(0.5), half(1)];
  for (let n = 0; n < count; n++) {
    const [low, high] = [from + n * each, from + (n + 1) * each];
    const first = n * cells * 4;
    // Most of a storey is dark and far from any wall.
    const dark = half((low + 3) / 8);
    for (let at = first; at < first + cells * 4; at += 4) {
      lit[at] = lit[at + 1] = lit[at + 2] = none;
      lit[at + 3] = dark;
      led[at] = led[at + 1] = middle;
      led[at + 2] = led[at + 3] = full;
    }
    let shone = false;
    const walls = shades.filter((wall) => (wall.low ?? -1e9) < (count > 1 ? low + 1.5 : 1e9) && (wall.high ?? 1e9) > (count > 1 ? low + 1.2 : -1e9));
    for (const lamp of lamps) {
      if (lamp.y < low || lamp.y >= high) continue;
      shone = true;
      const [r, g, b] = hex(lamp.color);
      const close = walls.filter((wall) => Math.abs(wall.x - lamp.x) < wall.hw + lamp.radius && Math.abs(wall.z - lamp.z) < wall.hd + lamp.radius);
      const span = (v: number, start: number, size: number): number => Math.max(0, Math.min(size - 1, Math.floor((v - start) / CELL)));
      for (let j = span(lamp.z - lamp.radius, z0, deep); j <= span(lamp.z + lamp.radius, z0, deep); j++) {
        for (let i = span(lamp.x - lamp.radius, x0, wide); i <= span(lamp.x + lamp.radius, x0, wide); i++) {
          const [x, z] = [x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL];
          const [dx, dz] = [lamp.x - x, lamp.z - z];
          const d2 = dx * dx + dz * dz;
          const edge = 1 - d2 / (lamp.radius * lamp.radius);
          if (edge <= 0 || close.some((wall) => isBetween(lamp.x, lamp.z, x, z, wall))) continue;
          const power = (lamp.power * edge * edge) / (1 + d2 * 0.09);
          const k = j * wide + i;
          light[k * 4]! += r * power;
          light[k * 4 + 1]! += g * power;
          light[k * 4 + 2]! += b * power;
          light[k * 4 + 3]! += lamp.y * power;
          toward[k * 2]! += dx * power;
          toward[k * 2 + 1]! += dz * power;
          weight[k]! += power;
        }
      }
    }
    // How open each place is. Only what lies within 4 m of a wall asks after it: a level of a kilometre has hundreds.
    if (walls.length > 0) {
      const open = new Float32Array(cells).fill(1);
      const cell = (v: number, start: number, size: number): number => Math.max(0, Math.min(size - 1, Math.floor((v - start) / CELL)));
      for (const wall of walls) {
        const [i0, i1] = [cell(wall.x - wall.hw - 4, x0, wide), cell(wall.x + wall.hw + 4, x0, wide)];
        const [j0, j1] = [cell(wall.z - wall.hd - 4, z0, deep), cell(wall.z + wall.hd + 4, z0, deep)];
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const [x, z] = [x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL];
          const gap = Math.hypot(Math.max(0, Math.abs(x - wall.x) - wall.hw), Math.max(0, Math.abs(z - wall.z) - wall.hd));
          if (gap < 4) open[j * wide + i]! *= 1 - 0.5 * Math.exp(-gap / 0.9);
        }
      }
      for (let k = 0; k < cells; k++) if (open[k]! < 1) led[first + k * 4 + 2] = half(open[k]!);
    }
    if (!shone) continue;
    const share = (sum: number, w: number): number => half(Math.fround(Math.max(0, Math.min(1, sum / w / 24 + 0.5))));
    for (let k = 0; k < cells; k++) {
      const w = weight[k]!;
      if (w <= 0) continue;
      const at = first + k * 4;
      for (let c = 0; c < 3; c++) lit[at + c] = half(Math.fround(light[k * 4 + c]! / 4));
      lit[at + 3] = half(Math.fround(light[k * 4 + 3]! / w / 8));
      led[at] = share(toward[k * 2]!, w);
      led[at + 1] = share(toward[k * 2 + 1]!, w);
    }
    for (const sums of [light, toward, weight]) sums.fill(0);
  }
  const texture = (packed: Uint16Array): THREE.DataTexture => {
    const made = new THREE.DataTexture(packed, wide, deep * count, THREE.RGBAFormat, THREE.HalfFloatType);
    made.minFilter = made.magFilter = THREE.LinearFilter;
    made.needsUpdate = true;
    return made;
  };
  return { lamp: texture(lit), toward: texture(led), uField: new THREE.Vector4(x0, z0, 1 / (wide * CELL), 1 / (deep * CELL)), uStorey: new THREE.Vector4(from, each, count, 0) };
}
function isBetween(ax: number, az: number, bx: number, bz: number, { x, z, hw, hd }: Shade): boolean {
  let [near, far] = [0, 1];
  for (const [o, v, c, h] of [[ax, bx - ax, x, hw], [az, bz - az, z, hd]] as const) {
    if (Math.abs(v) < 1e-9) {
      if (Math.abs(o - c) >= h) return false;
      continue;
    }
    const [a, b] = [(c - h - o) / v, (c + h - o) / v];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near < far - 1e-6;
}
/** Lets a baked field light the scene. */
export function setField({ shared }: TownView, { lamp, toward, uField, uStorey }: Field): void {
  shared.tLamp!.value = lamp;
  shared.tLampDir!.value = toward;
  (shared.uField!.value as THREE.Vector4).copy(uField);
  (shared.uStorey!.value as THREE.Vector4).copy(uStorey);
}
export type { Lamp };

// ---------- What only knows a floor at 0 ----------

export interface Raised<T> {
  made: T;
  /** How high the floor lies on which it stands now. */
  y: number;
}
/** Makes something that is drawn on a floor at height 0, as the arena's banisher and cards are, and lets it stand at any height. */
export async function raise<T>(view: TownView, make: () => T | Promise<T>): Promise<Raised<T>> {
  const known = new Set(view.scene.children);
  const raised: Raised<T> = { made: await make(), y: 0 };
  const [uVP, uEye, uLift] = [{ value: new THREE.Matrix4() }, { value: new THREE.Vector3() }, { value: 0 }];
  const up = new THREE.Matrix4();
  const done = new Set<THREE.RawShaderMaterial>();
  for (const thing of view.scene.children) {
    if (known.has(thing)) continue;
    thing.traverse((one) => {
      if (!(one instanceof THREE.Mesh)) return;
      for (const material of [one.material].flat() as THREE.RawShaderMaterial[]) {
        if (done.has(material)) continue;
        done.add(material);
        material.uniforms = { ...material.uniforms, uVP, uEye, uLift };
      }
      one.frustumCulled = false;
      const before = one.onBeforeRender;
      one.onBeforeRender = (...all) => {
        uVP.value.copy(view.shared.uVP!.value as THREE.Matrix4).multiply(up.makeTranslation(0, raised.y, 0));
        uEye.value.copy(view.shared.uEye!.value as THREE.Vector3);
        uEye.value.y -= raised.y;
        uLift.value = raised.y;
        before.apply(one, all);
      };
    });
  }
  return raised;
}
