import { COAL } from "../../../src/levels/places/train-plan";
import { FINE_STROKES, type Look, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, deco, type Flat, INK, look, shine } from "./train-brush";
import { CAR, outer, SIDES, underframe } from "./train-cars";
import { heap } from "./train-furniture";

/** The tender he fights on, and the engine that shines in front of it. */

const PLATE = [look("#565276"), look("#605c82"), look("#4d4a6c")];
const ASH = shine("#4a1420", 0.55);
/** The arched mouth of the engine's fire, in the wall in front of the tender. */
const MOUTH = { r: 1.35, y: 1.35 } as const;

export function tender(b: Brush, z0: number, z1: number): void {
  const [zc, long, half] = [(z0 + z1) / 2, z1 - z0, 5];
  // Steel plates, riveted along their seams; the seams near the engine glow.
  const [nx, nz] = [4, 7];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const [x0, x1, za, zb] = [-half + (i * 2 * half) / nx, -half + ((i + 1) * 2 * half) / nx, z0 + (j * long) / nz, z0 + ((j + 1) * long) / nz];
      b.quad([x0, 0, zb], [x1, 0, zb], [x1, 0, za], [x0, 0, za], PLATE[(i + j * 2) % 3]!);
      const f = b.in({ x: (x0 + x1) / 2, z: (za + zb) / 2, nod: -Math.PI / 2 });
      const [w, h] = [(x1 - x0) / 2 - 0.09, (zb - za) / 2 - 0.09];
      f.band([[-w, -h], [w, -h], [w, h], [-w, h]], 0.025, INK.ironLight, 0.008, true);
      for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 1]) {
        b.lathe((x0 + x1) / 2 + u * (w - 0.1), 0, (za + zb) / 2 + v * (h - 0.1), [[0.04, 0], [0.025, 0.012], [0, 0.014]], INK.steel, 5);
      }
    }
  }
  tread(b, half, z0, long, nx, nz);
  for (let j = 4; j < nz; j++) b.box(0, 0, z0 + (j * long) / nz, half * 1.8, 0.012, 0.035, INK.ironDeep, "b");
  // The bunkers: plates with ribs, and coal behind and on them.
  for (const s of SIDES) {
    b.box(s * (COAL.side + 0.05), 0, zc, 0.1, COAL.sideHigh, long, INK.iron);
    b.box(s * (COAL.side + 0.06), COAL.sideHigh - 0.05, zc, 0.2, 0.09, long, INK.ironLight);
    const f = b.in({ x: s * COAL.side, z: zc, turn: -s * Math.PI / 2 });
    for (let i = 0; i <= 10; i++) f.box(-long / 2 + (i * long) / 10, 0, 0.004, 0.09, COAL.sideHigh - 0.05, 0.03, INK.ironLight, "n");
    for (let i = 0; i < 10; i++) if (i % 2) deco(f.in({ x: -long / 2 + ((i + 0.5) * long) / 10, y: 0.52 }), 1.7, 0.7, INK.giltDark, 1, 0.03);
    const g = outer(b, s, zc).in({ z: 1.35 });
    g.plate(-long / 2, long / 2, CAR.sill, 1.08, [], INK.body);
    for (let i = 0; i < 7; i++) deco(g.in({ x: -long / 2 + ((i + 0.5) * long) / 7, y: 0.5 }), long / 7 - 0.4, 1, INK.gilt, i % 2);
    b.box(s * 5.55, 1.04, zc, 0.12, 0.1, long, INK.edge);
    b.quad(...((s > 0 ? [[4.6, 0.98, z1], [5.5, 1.04, z1], [5.5, 1.04, z0], [4.6, 0.98, z0]] : [[-5.5, 1.04, z1], [-4.6, 0.98, z1], [-4.6, 0.98, z0], [-5.5, 1.04, z0]]) as [Vec3, Vec3, Vec3, Vec3]), INK.coal);
    for (let i = 0; i < 70; i++) {
      const k = (i * 13) % 23;
      const size = 0.14 + 0.016 * (k % 7);
      b.in({ x: s * (4.76 + 0.2 * ((i * 7) % 4)), y: 0.9 + 0.02 * (k % 4), z: z0 + 0.3 + (i * (long - 0.6)) / 69, turn: k }).slab(0, 0, 0, size * 1.4, size * 0.9, size * 1.1, size * 0.25, i % 3 ? INK.coal : INK.coalLight, INK.coalLight);
    }
  }
  COAL.heaps.forEach(([x, z], i) => {
    heap(b.in({ x, z }), COAL.r, COAL.high, i, 240);
    // Crumbs around it, flat enough to run over.
    for (let k = 0; k < 7; k++) b.in({ x: x + Math.cos(k * 2.1 + i) * (1.02 + 0.07 * k), z: z + Math.sin(k * 2.1 + i) * (1.02 + 0.07 * k), turn: k }).slab(0, 0, 0, 0.09, 0.05, 0.08, 0.015, INK.coalLight);
  });
  underframe(b, z0, z1, 4.9);
}

/** What the plates carry so that boots hold on them: rows of small ridges that lean to and fro, worn away where most have walked, and a grating for the ash down the middle. All of it flat. */
function tread(b: Brush, half: number, z0: number, long: number, nx: number, nz: number): void {
  const next = random(611);
  const [w, d] = [(half * 2) / nx, long / nz];
  const bright = [look("#6d6788", 0, { id: 21, map: FINE_STROKES }), look("#747090", 0, { id: 58, map: FINE_STROKES })] as const;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < 10; k++) for (let m = 0; m < 10; m++) {
    const [x, z] = [-half + i * w + 0.26 + (k * (w - 0.52)) / 9, z0 + j * d + 0.26 + (m * (d - 0.52)) / 9];
    if (Math.abs(x) < 0.5 || next() < 0.12) continue;
    const [lean, l, t] = [(k + m) % 2 ? 0.75 : -0.75, 0.075, 0.017];
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    const at = (u: number, v: number): Vec3 => [x + u * c - v * s, 0.009, z + u * s + v * c];
    b.quad(at(-l, t), at(l, t), at(l, -t), at(-l, -t), bright[(i + j) % 2]!);
  }
  const [pit, rim, rod] = [look("#1d1930", 0, { id: 90, map: FINE_STROKES }), look("#8f88ab", 0, { id: 91, map: FINE_STROKES }), look("#6f6890", 0, { id: 92, map: FINE_STROKES })];
  const strip = (x: number, z: number, hw: number, hd: number, up: number, one: Look): void => b.quad([x - hw, up, z + hd], [x + hw, up, z + hd], [x + hw, up, z - hd], [x - hw, up, z - hd], one);
  for (let j = 0; j < nz; j++) {
    const z = z0 + (j + 0.5) * d;
    strip(0, z, 0.4, d / 2 - 0.08, 0.01, pit);
    for (const s of SIDES) {
      strip(s * 0.4, z, 0.035, d / 2 - 0.05, 0.016, rim);
      strip(0, z + s * (d / 2 - 0.08), 0.43, 0.03, 0.017, rim);
    }
    const bars = Math.floor((d - 0.3) / 0.15);
    for (let i = 0; i < bars; i++) strip(0, z - d / 2 + 0.2 + i * 0.15, 0.37, 0.032, 0.014, rod);
  }
  // Coal dust has blown into the corners.
  for (let i = 0; i < 26; i++) {
    const [x, z, r] = [(i % 2 ? 1 : -1) * (3.4 + next() * 1.4), z0 + 0.6 + next() * (long - 1.2), 0.25 + next() * 0.5];
    for (let k = 0; k < 9; k++) {
      const [a, q] = [next() * 6.28, r * Math.sqrt(next())];
      strip(x + Math.cos(a) * q * 0.7, z + Math.sin(a) * q * 1.5, 0.03 + next() * 0.05, 0.03 + next() * 0.05, 0.012, pit);
    }
  }
}

/** The fire itself, looking back over the tender from the origin. While its stoker is out it only smoulders; what burns in his own belly is what is to be shot. */
export function fire(b: Brush, blazes: boolean): void {
  const f = b.in({ turn: Math.PI });
  const [back, front, heart] = blazes ? [INK.fire, INK.fireHeart, shine("#ffe2a8", 2.4)] : [shine("#6e1a18", 0.62), shine("#8c2a1c", 0.7), null];
  for (const [row, one, tall] of [[-1.4, back, 2.1], [-1.05, front, 1.3], ...(heart ? [[-0.75, heart, 0.75] as const] : [])] as const) {
    for (let i = 0; i < 9; i++) {
      const [x, high] = [-1.2 + i * 0.3, tall * (blazes ? 1 : 0.6) * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.3 + row * 5)))];
      // A tongue of flame: broad low down, thin at its tip, and bent one way and then the other.
      const at = (k: number, side: number): Vec3 => [x + 0.13 * Math.sin(k * 4.2 + i * 2) * k + side * 0.25 * (0.75 + 0.5 * Math.sin(k * 2.6)) * (1 - k) ** 0.8, 0.33 + high * k, row + i * 0.004];
      const n = 6;
      for (let k = 0; k < n - 1; k++) f.quad(at(k / n, -1), at(k / n, 1), at((k + 1) / n, 1), at((k + 1) / n, -1), one);
      f.tri(at((n - 1) / n, -1), at((n - 1) / n, 1), at(1, 0), one);
    }
  }
  for (let i = 0; i < 26; i++) f.in({ x: -1.2 + ((i * 7) % 13) * 0.2, y: 0.3, z: -0.25 - 0.11 * (i % 8), turn: i }).slab(0, 0, 0, 0.25, 0.17, 0.2, 0.04, blazes ? (i % 3 ? shine("#c23a2a", 1) : INK.fire) : i % 4 ? INK.coal : shine("#7a2018", 0.7));
}
/** One half of the grating before the fire: bars in a frame that follows the arch. It hangs at its hinge, which is the frame's origin, and closes towards the middle. */
export function grating(b: Brush, side: 1 | -1): void {
  const s = -side as 1 | -1;
  const { r, y } = MOUTH;
  const topAt = (x: number): number => y + Math.sqrt(Math.max(0, r * r - (r - x) ** 2));
  for (let i = 0; i <= 5; i++) {
    const x = 0.05 + (i * (r - 0.09)) / 5;
    b.box(s * x, 0.3, 0, i % 5 ? 0.085 : 0.12, topAt(Math.max(0.06, x)) - 0.33, 0.07, i % 5 ? INK.ironDeep : INK.iron);
  }
  for (const h of [0.3, 1.02, 1.74]) {
    const x0 = h > y ? r - Math.sqrt(r * r - (h - y) ** 2) : 0;
    b.box(s * ((x0 + r) / 2), h, 0.01, r - x0, 0.13, 0.1, INK.iron);
  }
  b.wire(Array.from({ length: 8 }, (_, i): Vec3 => [s * 0.02 + s * (i / 7) * (r - 0.04), topAt((i / 7) * r) - 0.05, 0]), 0.055, INK.iron, 5);
  b.lathe(s * (r - 0.16), 1.2, 0.08, [[0.05, 0], [0.07, 0.05], [0.05, 0.1]], INK.brass, 7);
}

/** Everything in front of the tender, from the wall with the fire in it to the lamp at the very front. */
export function engine(b: Brush, z: number): void {
  const f = b.in({ z, turn: Math.PI });
  const [w, h] = [5.1, 4.2];
  const mouth = MOUTH;
  const arch = (r: number, n = 14): Flat[] => Array.from({ length: n + 1 }, (_, i): Flat => [Math.cos((i / n) * Math.PI) * r, mouth.y + Math.sin((i / n) * Math.PI) * r]);
  // The wall around an arched mouth.
  f.plate(-w, w, 0, h, [{ x0: -mouth.r, x1: mouth.r, y0: 0.3, y1: mouth.y + mouth.r }], INK.iron);
  const ring = arch(mouth.r);
  for (let i = 0; i < ring.length - 1; i++) {
    const [p, q] = [ring[i]!, ring[i + 1]!];
    const side = i < ring.length / 2 - 0.5 ? mouth.r : -mouth.r;
    f.tri([p[0], p[1], 0], [side, mouth.y + mouth.r, 0], [q[0], q[1], 0], INK.iron);
  }
  // Behind it a deep hollow of glowing brick. The fire in it and the two gratings in front are drawn by themselves: `fire`, `grating`.
  f.quad([-1.7, 0.3, -1.6], [1.7, 0.3, -1.6], [1.7, 3, -1.6], [-1.7, 3, -1.6], ASH);
  f.quad([-1.7, 0.3, 0], [1.7, 0.3, 0], [1.7, 0.3, -1.6], [-1.7, 0.3, -1.6], ASH);
  for (const s of SIDES) f.sheet([s * 1.42, 0.3, 0], [s * 1.42, 0.3, -1.6], [s * 1.42, 3, -1.6], [s * 1.42, 3, 0], ASH);
  f.sheet([-1.7, 2.72, 0], [1.7, 2.72, 0], [1.7, 2.72, -1.6], [-1.7, 2.72, -1.6], ASH);
  // A riveted ring around the mouth, .
  const rim = [[mouth.r + 0.13, 0.3] as Flat, ...arch(mouth.r + 0.13, 16), [-mouth.r - 0.13, 0.3] as Flat];
  f.wire(rim.map(([x, y]): Vec3 => [x, y, 0.05]), 0.13, INK.ironLight, 7);
  for (const [x, y] of rim) f.in({ x, y, z: 0.17, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.045, 0], [0.03, 0.03], [0, 0.04]], INK.steel, 6);
  for (const s of SIDES) {
    // Gauges, pipes and wheels of valves.
    for (const [x, y, r] of [[3.4, 3.05, 0.36], [4.35, 2.55, 0.28], [3.55, 2.1, 0.24]] as const) {
      const g = f.in({ x: s * x, y, z: 0.02, nod: Math.PI / 2 });
      g.lathe(0, 0, 0, [[r, 0], [r, 0.12], [r * 0.86, 0.15]], INK.brass, 14);
      g.lathe(0, 0.1, 0, [[r * 0.88, 0], [0, 0.005]], look("#c9bfd0"), 14);
      f.in({ x: s * x, y, z: 0.15, roll: s * (0.6 + r * 3) }).box(0, -0.02, 0, 0.03, r * 0.72, 0.012, INK.ironDeep);
      for (let i = 0; i < 7; i++) f.in({ x: s * x, y, z: 0.14, roll: -2 + i * 0.66 }).box(0, r * 0.62, 0, 0.018, r * 0.17, 0.012, INK.ironDeep);
    }
    f.wire([[s * 4.8, 0, 0.16], [s * 4.8, 1.7, 0.16], [s * 4.1, 1.75, 0.16], [s * 4.1, 3.6, 0.16], [s * 2.3, 3.75, 0.16], [s * 2.3, 4.2, 0.16]], 0.09, INK.brass, 7);
    f.wire([[s * 2.95, 0, 0.12], [s * 2.95, 2.45, 0.12], [s * 2.3, 3.1, 0.12], [s * 1, 3.35, 0.12], [s * 1, 4.2, 0.12]], 0.06, INK.ironLight, 6);
    const valve = f.in({ x: s * 4.1, y: 1.3, z: 0.2 });
    valve.wire(Array.from({ length: 13 }, (_, i): Vec3 => [Math.cos((i / 6) * Math.PI) * 0.26, Math.sin((i / 6) * Math.PI) * 0.26, 0]), 0.035, look("#8f3040"), 5);
    for (const a of [0, 1.05, 2.1]) valve.bar([Math.cos(a) * -0.25, Math.sin(a) * -0.25, 0], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0], 0.02, look("#8f3040"), 4);
    f.box(s * 4.1, 1.2, 0.09, 0.12, 0.2, 0.18, INK.brass);
    f.slab(s * (w - 0.16), 0, 0.02, 0.34, h, 0.2, 0.05, INK.body, INK.edge);
  }
  f.slab(0, h - 0.28, 0.04, w * 2, 0.28, 0.24, 0.05, INK.body, INK.edge);
  deco(f.in({ y: 3.42, z: 0.02 }), 3.2, 0.62, INK.gilt, 0, 0.05);

  // The roof of the cab, bowed, with its edge hanging out over the tender.
  const bow = (r: number, up: number): Flat[] => Array.from({ length: 13 }, (_, i): Flat => [r - (i / 12) * 2 * r, h + up * Math.sin((i / 12) * Math.PI)]);
  const [low, high] = [bow(5.3, 1.25), bow(5.55, 1.5)];
  b.prism([...high, ...low.slice().reverse()], z - 1.5, z + 3.6, INK.roof, false);
  for (let i = 0; i < 12; i++) {
    const [p, q, r, t] = [high[i]!, high[i + 1]!, low[i + 1]!, low[i]!];
    b.quad([...q, z - 1.5], [...p, z - 1.5], [...t, z - 1.5], [...r, z - 1.5], INK.edge);
  }
  for (let i = 0; i < 12; i++) b.tri([...low[i]!, z], [...low[i + 1]!, z], [0, h - 0.1, z], INK.iron);
  for (const s of SIDES) {
    const g = b.in({ x: s * w, z: z + 1.8, turn: s * Math.PI / 2 });
    g.plate(-1.8, 1.8, CAR.sill, h, [{ x0: -0.8, x1: 0.8, y0: 1.5, y1: 3 }], INK.body);
    g.quad([-0.8, 1.5, -0.1], [0.8, 1.5, -0.1], [0.8, 3, -0.1], [-0.8, 3, -0.1], shine("#d86a3c", 0.9));
    deco(g.in({ y: 0.6 }), 3.2, 1.2, INK.gilt, 1);
  }
  boiler(b, z + 3.4);
}
function boiler(b: Brush, z0: number): void {
  const [r, y, long] = [2.75, 3.1, 19];
  const lying = b.in({ y, z: z0, nod: Math.PI / 2 });
  lying.lathe(0, 0, 0, [[0, -0.02], [r + 0.4, -0.02], [r + 0.4, 2.4], [r, 2.9], [r, long], [r * 0.95, long + 0.2], [r * 0.55, long + 0.45], [0, long + 0.5]], INK.iron, 22);
  for (const t of [2.4, 6, 9.5, 13, 16.5]) lying.lathe(0, t, 0, [[r + 0.02, 0], [r + 0.08, 0.04], [r + 0.08, 0.26], [r + 0.02, 0.3]], INK.gilt, 22);
  lying.lathe(0, long - 2.2, 0, [[r + 0.02, 0], [r + 0.16, 0.05], [r + 0.16, 2.2], [r, 2.3]], INK.ironDeep, 22);
  const top = y + r;
  b.lathe(0, top - 0.25, z0 + 4.6, [[0.95, 0], [0.85, 0.35], [0.85, 0.95], [0.5, 1.4], [0, 1.5]], INK.brass, 14);
  b.lathe(0, top - 0.25, z0 + 10, [[0.8, 0], [0.7, 0.3], [0.7, 0.8], [0.42, 1.15], [0, 1.25]], INK.ironLight, 14);
  b.lathe(0, top - 0.3, z0 + 16.6, [[1.15, 0], [0.82, 0.5], [0.78, 2.6], [1, 3.1], [1.5, 3.9], [1.55, 4.2], [1.2, 4.25], [0.9, 3.6]], INK.ironDeep, 16);
  b.lathe(0, top + 3.5, z0 + 16.6, [[1.05, 0], [0, 0.02]], INK.fireDeep, 12);
  b.lathe(0, top + 1.2, z0 + 16.6, [[0.85, 0], [0.92, 0.05], [0.92, 0.3], [0.85, 0.35]], INK.gilt, 16);
  b.lathe(0, top - 0.1, z0 + 7.4, [[0.13, 0], [0.13, 0.5], [0.2, 0.6], [0.1, 0.95], [0, 1]], INK.brass, 8);
  for (const s of SIDES) {
    // The boards along the boiler, rails on them, cylinders in front and great wheels below.
    b.slab(s * 3.6, 1, z0 + long / 2, 2.2, 0.18, long, 0.05, INK.body, INK.edge);
    b.bar([s * 2.95, y + 1.7, z0], [s * 2.95, y + 1.7, z0 + long - 2], 0.055, INK.brass, 6);
    for (let i = 0; i < 4; i++) {
      const wheel = b.in({ x: s * 3.7, y: CAR.rail + 1.35, z: z0 + 2.2 + i * 3.1, roll: s * -Math.PI / 2 });
      wheel.lathe(0, 0, 0, [[1.3, -0.12], [1.3, 0.12], [1.12, 0.14], [1.1, 0.02]], INK.ironLight, 22);
      for (let k = 0; k < 10; k++) wheel.bar([0, 0.05, 0], [Math.cos(k * 0.628) * 1.12, 0.05, Math.sin(k * 0.628) * 1.12], 0.05, INK.iron, 4);
      wheel.lathe(0, 0, 0, [[0.28, 0], [0.26, 0.2], [0, 0.22]], INK.brass, 10);
    }
    b.box(s * 3.98, CAR.rail + 0.85, z0 + 6.9, 0.12, 0.26, 10.4, INK.steel);
    b.in({ x: s * 3.7, y: 0, z: z0 + 15.2, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0, -0.02], [0.75, 0], [0.75, 2.8], [0, 2.82]], INK.body, 14);
    b.lathe(s * 2.6, top - 1.05, z0 + long - 0.6, [[0.2, 0], [0.2, 0.3], [0.28, 0.35], [0.28, 0.75], [0.12, 0.95], [0, 1]], INK.brass, 9);
    for (let i = 0; i < 7; i++) deco(b.in({ x: s * 4.71, y: 0.5, z: z0 + 1.5 + i * 2.65, turn: s * Math.PI / 2 }), 2.2, 0.8, INK.giltDark, i % 2);
    b.box(s * 4.66, 0.02, z0 + long / 2, 0.08, 1, long, INK.bodyDeep);
  }
  b.slab(0, top - 0.35, z0 + long + 0.2, 1.1, 1.15, 0.9, 0.12, INK.ironLight, INK.brass);
  b.in({ y: top + 0.24, z: z0 + long + 0.62, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.42, 0], [0.48, 0.12], [0.4, 0.14], [0, 0.02]], INK.lamp, 14);
  // The plough in front.
  for (let i = -5; i <= 5; i++) b.bar([i * 0.75, 0.6, z0 + long + 0.6], [i * 0.42, CAR.rail + 0.2, z0 + long + 3.1 - Math.abs(i) * 0.42], 0.09, INK.ironLight, 5);
  b.box(0, 0.45, z0 + long + 0.7, 8.6, 0.4, 0.5, INK.body);
}
