import * as THREE from "three";
import { hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { HALO_FRAGMENT, HALO_VERTEX, LIGHT, NOISE, SKY, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * The night over the rooftops: one broad river of paint that rolls round the whole sky, great ringed stars, a bank of
 * clouds and the red moon in eclipse, dead ahead of almost every step he takes. Below it all lies the dark water.
 */

/** Where the moon hangs: heading from +z towards +x, height, and half its width, in radians. */
export const MOON = { heading: -0.2, up: 0.335, size: 0.145 } as const;
/** How deep the water lies under the first roof. */
export const SEA = -27;

const fract = (v: number): number => v - Math.floor(v);
const h1 = (x: number, y: number): number => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const soft = (v: number): number => v * v * (3 - 2 * v);
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [soft(x - i), soft(y - j)];
  return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v;
}
const step = (a: number, b: number, v: number): number => soft(Math.max(0, Math.min(1, (v - a) / (b - a))));
const around = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** The river of paint: how high it runs at each heading, and how steeply. */
const river = (on: number): number => 0.42 + 0.11 * Math.sin(on * 2 + 2.5) + 0.05 * Math.sin(on * 5 + 0.7);
const slope = (on: number): number => 0.22 * Math.cos(on * 2 + 2.5) + 0.25 * Math.cos(on * 5 + 0.7);
/** Where it curls: heading, height, size, and which way round. */
const CURLS = [
  [0.14, 0.33, 0.15, 1], [-0.72, 0.2, 0.1, -1], [0.98, 0.42, 0.17, -1], [1.75, 0.3, 0.15, 1], [2.6, 0.42, 0.18, -1], [-2.75, 0.33, 0.16, 1], [-1.9, 0.47, 0.18, -1], [-1.22, 0.55, 0.16, 1], [0.5, 0.86, 0.2, 1], [-0.9, 0.92, 0.2, -1],
] as const;
/** The great stars: heading, height, size, and how green their rings are. */
const STARS = [
  [0.62, 0.62, 0.034, 0], [0.4, 0.31, 0.052, 0], [0.56, 0.2, 0.03, 0.7], [0.12, 0.6, 0.036, 0], [0.02, 0.5, 0.032, 0.2], [-0.07, 0.68, 0.028, 0.8], [-0.44, 0.62, 0.042, 0.3], [-0.5, 0.3, 0.032, 0.8], [-0.02, 0.19, 0.026, 0.1],
  [0.2, 0.15, 0.024, 0.6], [-0.75, 0.52, 0.045, 0.5], [0.82, 0.28, 0.034, 0.2], [0.86, 0.68, 0.04, 0.4], [1.2, 0.24, 0.045, 0], [1.36, 0.55, 0.034, 0.6], [1.62, 0.7, 0.045, 0.1], [2, 0.5, 0.05, 0.4], [2.2, 0.22, 0.032, 0], [2.42, 0.7, 0.035, 0.8],
  [2.85, 0.62, 0.05, 0.1], [3.1, 0.3, 0.036, 0.5], [-2.4, 0.58, 0.045, 0], [-2.35, 0.24, 0.034, 0.6], [-2.05, 0.75, 0.034, 0.2], [-1.62, 0.3, 0.05, 0.1], [-1.5, 0.7, 0.036, 0.7], [-1.05, 0.33, 0.036, 0], [-1, 0.72, 0.034, 0.3],
  [0.3, 1.02, 0.045, 0.2], [-0.5, 1.05, 0.04, 0.6], [1.4, 1, 0.045, 0], [2.6, 1.02, 0.04, 0.4], [-2.6, 1, 0.045, 0.1], [-1.6, 1.05, 0.04, 0.5],
] as const;
/** Clouds are heaps of puffs, the farther ones first: heading, height, size. They leave the middle free, where the way leads. */
const PUFFS = Array.from({ length: 170 }, (_, i): readonly [number, number, number] => {
  const on = (h1(i, 3) - 0.5) * Math.PI * 2;
  const heap = 0.05 + 0.1 * noise(on * 2.4 + 20, 3) + 0.09 * step(0.35, 1.1, Math.abs(around(on, -0.1))) * noise(on * 1.3 + 9, 8);
  const row = Math.floor(i / 34) / 5;
  return [on, heap * (1.25 - row) + 0.015 * h1(i, 7), 0.035 + 0.055 * h1(i, 5)];
});

const INK = {
  high: "#091246", middle: "#112a7a", low: "#2f5596", rim: "#4a74a8", night: "#070c34", blue: "#2349a4", pale: "#6488bd", cream: "#c4c6a4", deep: "#0f2260",
  star: "#ffe08a", core: "#fff4c4", ring: "#d3b856", green: "#7db6a2",
  cloud: "#4a689c", crest: "#8fa3c2", under: "#223970", blush: "#cf7376",
  moon: "#8a0d10", crater: "#5a0710", fire: "#ff3a1c", edge: "#ff8a4a", glow: "#8e2a5c",
};
const C = Object.fromEntries(Object.entries(INK).map(([name, value]) => [name, hex(value)])) as Record<keyof typeof INK, Rgb>;

/** Paints the sky into the two maps that the painter reads: colour, and the way the strokes run. */
export function paintSky({ shared }: TownView): void {
  const [w, h] = [1536, 512];
  const [paint, flow] = [new Uint16Array(w * h * 4), new Uint8Array(w * h * 4)];
  const c = [0, 0, 0];
  const over = (to: Rgb, k: number, bright = 1): void => {
    if (k <= 0) return;
    for (let i = 0; i < 3; i++) c[i]! += (to[i]! * bright - c[i]!) * k;
  };
  const one = THREE.DataUtils.toHalfFloat(1);
  const [columns, rows] = [Array.from({ length: w }, (_, i) => around(((i + 0.5) / w) * Math.PI * 2, 0)), Array.from({ length: h }, (_, j) => ((j + 0.5) / h) * 1.5 - 0.12)];
  /** What lies near a column, so that no texel asks every star. */
  const near = <T extends readonly [number, number, number, ...number[]]>(all: readonly T[], on: number, reach: number): T[] => all.filter(([x, , size]) => Math.abs(around(on, x)) < size * reach);
  for (let i = 0; i < w; i++) {
    const on = columns[i]!;
    const [curls, stars, puffs] = [near(CURLS, on, 2.6), near(STARS, on, 4.2), near(PUFFS, on, 1)];
    const [bed, lean] = [river(on), slope(on)];
    // The noise closes on itself where the round of the sky begins again.
    const [rx, ry] = [Math.cos(on) * 3, Math.sin(on) * 3];
    for (let j = 0; j < h; j++) {
      const up = rows[j]!;
      const across = (up - bed) / 0.105;
      const inRiver = Math.exp(-(across * across));
      // Which way the paint runs here: along the river, round every curl, star and the moon.
      let [fx, fy] = [1, lean * inRiver + (1 - inRiver) * (0.22 * Math.sin(on * 6 + up * 9) + 0.12 * Math.sin(on * 14 - up * 7))];
      for (const [x, y, size, turn] of curls) {
        const [dx, dy] = [around(on, x), up - y];
        const k = 5 * Math.exp(-(dx * dx + dy * dy) / (size * size)) * turn;
        fx -= (dy / size) * k;
        fy += (dx / size) * k;
      }
      for (const [x, y, size] of stars) {
        const [dx, dy] = [around(on, x), up - y];
        const r = size * 2.4;
        const k = 8 * Math.exp(-(dx * dx + dy * dy) / (r * r));
        fx -= (dy / r) * k;
        fy += (dx / r) * k;
      }
      const [mx, my] = [around(on, MOON.heading), up - MOON.up];
      const far = Math.hypot(mx, my) / MOON.size;
      if (far < 3) {
        const k = 9 * Math.exp(-far * far * 0.45);
        fx -= (my / MOON.size) * k;
        fy += (mx / MOON.size) * k;
      }

      [c[0], c[1], c[2]] = C.middle;
      over(C.high, step(0.35, 1.1, up));
      over(C.low, Math.exp(-Math.max(0, up) * 9) * 0.85);
      over(C.rim, Math.exp(-Math.max(0, up) * 26) * 0.6);
      // Loose strokes of dark and light everywhere, longer than high.
      const streak = noise(rx * 5 + fy * 1.4 + 9, up * 62 + ry * 5);
      over(C.night, step(0.55, 0.9, streak) * 0.62);
      over(C.blue, step(0.55, 0.92, noise(rx * 6 + 40, up * 70 + ry * 6 + 11)) * 0.7);
      over(C.pale, step(0.76, 0.97, noise(rx * 8 + 71, up * 84 - ry * 8 + 5)) * 0.42);
      // The river: bands that run with it, light in its middle, dark along its banks.
      if (inRiver > 0.02) {
        const band = noise(on * 5 + across * 0.3 + 30, across * 7.5 + 60);
        over(C.deep, step(0.05, 0.5, inRiver) * 0.65);
        over(C.pale, step(0.42, 0.75, band) * inRiver * 0.95);
        over(C.cream, step(0.62, 0.9, noise(on * 7 + 3, across * 9 + 15)) * Math.exp(-across * across * 1.8) * 0.85);
        over(C.blue, step(0.62, 0.86, noise(on * 6 + 50, across * 8 + 90)) * inRiver * 0.8);
      }
      for (const [x, y, size, turn] of curls) {
        const [dx, dy] = [around(on, x), up - y];
        const r = Math.hypot(dx, dy) / size;
        if (r > 2.4) continue;
        const arm = 0.5 + 0.5 * Math.sin(r * 9.5 - Math.atan2(dy, dx) * turn - 0.6 + noise(dx * 60, dy * 60) * 1.4);
        const k = Math.exp(-r * r * 1.15) * 0.92;
        over(C.deep, k);
        over(C.pale, k * arm * arm);
        over(C.cream, k * arm ** 6 * 0.7);
      }
      for (const [x, y, size, green] of stars) {
        const r = Math.hypot(around(on, x), up - y) / size;
        if (r > 4) continue;
        const ring = 0.5 + 0.5 * Math.cos(r * 5.4 + noise(on * 90, up * 90) * 1.6);
        const k = Math.exp(-r * r * 0.32);
        over(C.deep, k * 0.75);
        over(green > 0.4 ? C.green : C.ring, k * ring * 0.95, 1.05);
        over(C.star, Math.exp(-r * r * 1.5) * 0.95, 1.25);
        over(C.core, Math.exp(-r * r * 4), 1.7);
      }
      if (far < 4.5) {
        const ring = 0.5 + 0.5 * Math.cos((far - 1) * 9);
        const halo = Math.exp(-Math.max(0, far - 1) * 1.7);
        over(C.glow, halo * (0.45 + 0.4 * ring));
        over(C.fire, Math.exp(-Math.max(0, far - 1) * 9) * 0.5, 0.75);
        if (far < 1) {
          over(C.moon, 1, 1.05);
          over(C.crater, step(0.45, 0.8, noise(mx * 26 + 4, my * 26 + 9)) * 0.85);
          over(C.fire, step(0.6, 0.9, noise(mx * 40 + 14, my * 34 + 2)) * 0.3, 0.6);
          // The shadow that bites into it leaves a burning sickle on its left.
          const bite = Math.hypot(mx + 0.3 * MOON.size, my - 0.1 * MOON.size) / MOON.size;
          over(C.fire, step(0.84, 0.95, bite), 1.5);
          over(C.edge, step(1.08, 1.22, bite) * 0.85, 1.6);
        }
      }
      // Clouds lie before stars and moon. The moon reddens whatever is near it.
      const blush = Math.exp(-(around(on, MOON.heading) ** 2) * 5);
      for (const [x, y, size] of puffs) {
        const [dx, dy] = [around(on, x), (up - y) * 1.25];
        const r = Math.hypot(dx, dy) / size;
        if (r > 1) continue;
        const lit = step(-0.35, 0.95, dy / size + 0.25 * noise(on * 70, up * 70) + (r - 0.7) * 0.6);
        const k = step(1, 0.86, r);
        over(C.under, k);
        over(C.cloud, k * step(0.15, 0.6, lit));
        over(C.crest, k * step(0.62, 0.95, lit) * 0.9);
        over(C.blush, k * step(0.45, 0.95, lit) * blush * 0.6);
        const turn = k * 6;
        fx = fx * (1 - k) - (dy / size) * turn;
        fy = fy * (1 - k) + (dx / size) * turn;
      }
      // Mist where the sky meets the water.
      over(C.low, step(0.07, -0.03, up) * 0.85, 0.72);
      const at = (j * w + i) * 4;
      const long = Math.hypot(fx, fy) || 1;
      flow[at] = Math.round((fx / long * 0.5 + 0.5) * 255);
      flow[at + 1] = Math.round((fy / long * 0.5 + 0.5) * 255);
      for (let n = 0; n < 3; n++) paint[at + n] = THREE.DataUtils.toHalfFloat(c[n]!);
      paint[at + 3] = one;
    }
  }
  const map = (data: Uint8Array | Uint16Array, type: THREE.TextureDataType): THREE.DataTexture => {
    const made = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type);
    made.wrapS = THREE.RepeatWrapping;
    made.minFilter = made.magFilter = THREE.LinearFilter;
    made.needsUpdate = true;
    return made;
  };
  shared.tSky!.value = map(paint, THREE.HalfFloatType);
  shared.tFlow!.value = map(flow, THREE.UnsignedByteType);
}

// ---------- The water ----------

const WATER_VERTEX = /* glsl */ `
precision highp float;
in vec3 position;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP;
void main(){vP=vec3(position.x+uEye.x,position.y,position.z+uEye.z);gl_Position=uVP*vec4(vP,1.);}
`;
/** It mirrors the painted sky in broken strokes, so that the red moon lays a road of embers on it. */
const WATER_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${SKY}
in vec3 vP;uniform sampler2D tLong;uniform float uStroke;
#define MOONWARD (${MOON.heading.toFixed(3)})
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec3 mirror(vec2 p){vec3 v=normalize(vec3(p.x,vP.y,p.y)-uEye);float far=length(p-uEye.xz);
  float wob=(vn(vec2(p.x*.10+uTime*.12,p.y*.34-uTime*.21))-.5)*.30+(vn(vec2(p.x*.035-uTime*.05,p.y*.09+uTime*.08))-.5)*.26;
  vec3 r=normalize(vec3(v.x+wob*.55,abs(v.y)*.9+.035+abs(wob)*.5,v.z));
  vec3 c=textureLod(tSky,skyUv(skyAt(r)),0.).rgb;
  float crest=vn(vec2(p.x*.16+3.,p.y*.62-uTime*.3));
  c=c*(.13+.30*smoothstep(.35,.85,crest))+vec3(.004,.013,.048)*(.7+.8*crest);
  // The road of the moon: broken embers, wider and looser towards him.
  float a=mod(atan(v.x,v.z)-MOONWARD+3.14159,6.28318)-3.14159,near=smoothstep(-.02,-.6,v.y),wide=.045+.085*near;
  float road=exp(-pow((a+wob*.22)/wide,2.))*smoothstep(.40,.66,vn(vec2(p.x*.11+9.,p.y*(.5-.25*near)+uTime*.35)));
  return c+vec3(.92,.085,.035)*road*(.66-.48*near);}
void main(){float far=length(vP-uEye);vec3 V=(vP-uEye)/far;
  float ideal=uStroke*far/sqrt(clamp(abs(V.y),.06,1.));
  Stroke s=strokeAt(tLong,vP.xz,ideal*.9,5.);
  vec3 c=mirror(s.hit?s.centre:vP.xz);
  c*=1.+(s.rnd-.5)*.5;
  c=mix(c,HORIZON*.8,smoothstep(60.,420.,far)*.85);
  o0=vec4(squash(c),1.);o1=vec4(.5,1.,1.,s.height);}
`;
export function layWater(view: TownView): void {
  const geometry = new THREE.CircleGeometry(640, 48);
  geometry.rotateX(-Math.PI / 2).translate(0, SEA, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT, uniforms: view.shared, blending: THREE.NoBlending }));
  mesh.frustumCulled = false;
  // It costs most, so it comes after all that may cover it.
  mesh.renderOrder = 1e6;
  view.scene.add(mesh);
}

// ---------- Rings of paint around the lamps ----------

export interface Halo {
  at: readonly [number, number, number];
  size: number;
  color: Rgb;
}
/** The town's halos belong to the town and go out with it: these are the roofs' own. */
/** The answer hangs them somewhere else, in the same order. */
export function hangHalos(view: TownView, halos: readonly Halo[]): (places: readonly Vec3[]) => void {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const centre = new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ at, size }) => [...at, size])), 4);
  geometry.setAttribute("centre", centre);
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ color }) => [...color])), 3));
  geometry.setAttribute("sway", new THREE.InstancedBufferAttribute(new Float32Array(halos.length), 1));
  geometry.instanceCount = halos.length;
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, uniforms: view.shared, blending: THREE.NoBlending, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  return (places) => {
    for (const [i, at] of places.entries()) centre.setXYZ(i, ...at);
    centre.needsUpdate = true;
  };
}
