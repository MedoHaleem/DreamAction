import { blend, cross, hex, type Look, type PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Place, REST, spineOf } from "../../../src/levels/foes/leviathan";
import { facet, lerp } from "../../arena/creatures/rig";

/**
 * The Leviathan's body: a tube of dark skin with belly plates in front, shields of scale around the flanks and the back,
 * and jagged fins down the spine. Everything is told as metres down from the joint of the head and a way around the
 * body, so the same scales clothe the neck, what follows it out of the water, and the coil. Numbers from `parts.json`.
 */

export const paint = (value: string): Look => ({ color: hex(value) });
export const C = {
  skin: hex("#16343b"), deep: hex("#122a33"), scale: [hex("#29675f"), hex("#245a58"), hex("#327a68"), hex("#20524f")], edge: hex("#0f262d"), bright: hex("#479680"),
  belly: hex("#7f9f99"), bellyLow: hex("#62857f"), bellyDark: hex("#3b5a59"), fin: hex("#a8331d"), finLight: hex("#cf4a27"), finDark: hex("#521612"),
} as const;

const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const less = (a: Vec3, b: Vec3): Vec3 => plus(a, b, -1);
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** One flat triangle that looks away from `from`, whichever way round it was told. */
export function away(mesh: PaintMesh, from: Vec3, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = cross(less(b, a), less(c, a));
  const out = less([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], from);
  if (dot(n, out) >= 0) facet(mesh, a, b, c, look);
  else facet(mesh, a, c, b, look);
}
/** A shield: flat facets from an outline up to its peak, and a rim that goes down by `sink`. `bare` lists edges without a rim. */
export function shield(mesh: PaintMesh, outline: readonly Vec3[], peak: Vec3, sink: Vec3, look: Look | ((side: number) => Look), rim: Look, bare: readonly number[] = []): void {
  const from = plus(peak, sink, 6);
  const middle = plus(peak, sink, 1);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    away(mesh, from, a, b, peak, typeof look === "function" ? look(i) : look);
    if (bare.includes(i)) return;
    const [c, d] = [plus(a, sink), plus(b, sink)];
    away(mesh, middle, a, b, d, rim);
    away(mesh, middle, a, d, c, rim);
  });
}

// ---------- The body's measure ----------

/** [metres down from the head's joint, half its width, half its depth], the scales included. */
const GIRTH = [
  [0, 0.4, 0.34], [0.35, 0.47, 0.4], [0.62, 0.5, 0.42], [0.95, 0.54, 0.45], [1.3, 0.555, 0.455], [1.65, 0.565, 0.46], [2, 0.59, 0.475], [2.35, 0.61, 0.5], [2.7, 0.625, 0.53], [3.05, 0.635, 0.56], [3.4, 0.645, 0.59],
  [3.75, 0.655, 0.61], [4.1, 0.67, 0.635], [4.45, 0.7, 0.66], [4.8, 0.735, 0.69], [5.2, 0.76, 0.7], [6.5, 0.78, 0.72], [9, 0.8, 0.74],
] as const;
export function girth(down: number): [wide: number, deep: number] {
  const i = Math.max(1, GIRTH.findIndex(([at]) => at >= down));
  const [a, b] = down >= 9 ? [GIRTH[GIRTH.length - 1]!, GIRTH[GIRTH.length - 1]!] : [GIRTH[i - 1]!, GIRTH[i]!];
  const k = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (down - a[0]) / (b[0] - a[0])));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
/** The middle line of the portrait, and where on it the water cuts. */
export const LINE = spineOf(REST);
export const NECK = ((): number => {
  let down = 4;
  while (LINE.at(down).p[1] > 0) down += 0.005;
  return down;
})();

/** Half of a section, from the back's ridge round to the belly's edge: share of the width, share of the depth to the front. */
export const ROUND = [[0, -1], [0.34, -0.95], [0.7, -0.74], [0.95, -0.36], [1, 0.06], [0.88, 0.36], [0.66, 0.5]] as const;
/** A place around the body: 0 the ridge of the back, 1 the left edge of the belly, -1 the right one. */
function around(turn: number): [side: number, front: number] {
  const at = Math.min(1, Math.abs(turn)) * (ROUND.length - 1);
  const i = Math.min(ROUND.length - 2, Math.floor(at));
  const [a, b] = [ROUND[i]!, ROUND[i + 1]!];
  return [lerp(a[0], b[0], at - i) * Math.sign(turn), lerp(a[1], b[1], at - i)];
}
/** The belly's front, from its left edge to its right one: wide and flat, and well ahead of the flanks. */
export const BELLY = [[0.6, 0.2], [0.58, 0.74], [0.32, 0.97], [0, 1], [-0.32, 0.97], [-0.58, 0.74], [-0.6, 0.2]] as const;

/** Where a place of the body is modelled: metres down, and metres to its left and its front. */
export type Lay = (down: number, left: number, front: number) => Vec3;
export const layNeck: Lay = (down, left, front) => {
  const { p, left: l, belly }: Place = LINE.at(down);
  const at = plus(plus(p, l, left), belly, front);
  // The portrait is cut level where the water is.
  return down > NECK - 0.02 ? [at[0], Math.max(0, at[1] * 0.02), at[2]] : [at[0], Math.max(0, at[1]), at[2]];
};

// ---------- Its clothes ----------

/** The dark skin under the scales, in steps of a few rings. */
export function tube(mesh: PaintMesh, lay: Lay, from: number, to: number, rings: number, cap: "none" | "low" | "high" | "both" = "none"): void {
  const look: Look = { color: C.skin, id: 1 };
  const outline = [...ROUND.map(([x, z]) => [x, z] as const), ...[...ROUND].reverse().slice(0, -1).map(([x, z]) => [-x, z] as const)].map(([x, z]) => [x * 0.93, z > 0.4 ? z : z * 0.93] as const);
  const ring = (n: number): Vec3[] => {
    const down = lerp(from, to, n / rings);
    const [wide, deep] = girth(down);
    return outline.map(([x, z]) => lay(down, x * wide, z * deep));
  };
  const middle = (n: number): Vec3 => lay(lerp(from, to, n / rings), 0, 0);
  for (let n = 0; n < rings; n++) {
    const [a, b, m] = [ring(n), ring(n + 1), lay(lerp(from, to, (n + 0.5) / rings), 0, 0)];
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      away(mesh, m, p, a[j]!, b[j]!, look);
      away(mesh, m, p, b[j]!, b[i]!, look);
    });
  }
  for (const [n, inner] of [[0, 1], [rings, rings - 1]] as const) {
    if (cap === "none" || (cap === "low" && n === 0) || (cap === "high" && n !== 0)) continue;
    const r = ring(n);
    r.forEach((p, i) => away(mesh, middle(inner), p, r[(i + 1) % r.length]!, middle(n), look));
  }
}

/** One shield of the belly, from the edge of one flank to the other, lapping over the next one down. */
export function plate(mesh: PaintMesh, lay: Lay, from: number, to: number, seed: number): void {
  const pale = blend(C.belly, C.bellyLow, 0.2 + 0.6 * random(seed + 5)());
  const [w0, d0] = girth(from);
  const [w1, d1] = girth(to);
  const middle = lay((from + to) / 2, 0, 0);
  const lap = Math.min(0.05, (to - from) * 0.16);
  // It bulges towards its lower lip, and the lip is drawn down in the middle; under the lip before it lies a dark seam.
  const across = (k: number, out: number): Vec3[] => BELLY.map(([x, z]) => lay(lerp(from, to, k), x * lerp(w0, w1, k) * 0.99, z * lerp(d0, d1, k) * out));
  const [top, seam, mid] = [across(0, 0.93), across(Math.min(0.3, 0.07 / (to - from) + 0.06), 0.945), across(0.6, 1)];
  const low = BELLY.map(([x, z]) => lay(to + lap + (1 - Math.abs(x) / 0.6) * lap * 0.8, x * w1 * 1.03, z * d1 * 1.045));
  const lip = BELLY.map(([x, z]) => lay(to - lap * 0.5, x * w1 * 0.96, z * d1 * 0.93));
  for (let i = 0; i < BELLY.length - 1; i++) {
    const light = i === 0 || i === BELLY.length - 2 ? 0.55 : i === 1 || i === BELLY.length - 3 ? 0.18 : 0;
    const look = (k: number): Look => ({ color: blend(pale, C.bellyDark, Math.max(0, Math.min(1, light + k))), id: 2 });
    for (const [a, b, k] of [[top, seam, 0.85], [seam, mid, 0.16], [mid, low, -0.04]] as const) {
      away(mesh, middle, a[i]!, a[i + 1]!, b[i + 1]!, look(k));
      away(mesh, middle, a[i]!, b[i + 1]!, b[i]!, look(k));
    }
    const under: Look = { color: C.bellyDark, id: 3 };
    const above = lay(from, 0, 0);
    away(mesh, above, low[i]!, low[i + 1]!, lip[i + 1]!, under);
    away(mesh, above, low[i]!, lip[i + 1]!, lip[i]!, under);
  }
  wear(mesh, lay, from, to, seed);
}
/** What an anchor has left on three of its plates: two long strokes side by side, a value darker than the rest. */
const SCARRED: Readonly<Record<number, readonly [side: number, slant: number]>> = { 4: [-0.3, 0.5], 10: [0.28, -0.42], 12: [-0.34, 0.34] };
function wear(mesh: PaintMesh, lay: Lay, from: number, to: number, seed: number): void {
  const scar = SCARRED[seed];
  if (!scar) return;
  const long = to - from;
  const middle = lay((from + to) / 2, 0, 0);
  // A little proud of the plate's own curve.
  const at = (down: number, side: number): Vec3 => {
    const x = side * 0.58;
    const i = BELLY.findIndex(([edge]) => edge <= x);
    const [a, b] = [BELLY[Math.max(0, i - 1)]!, BELLY[Math.max(1, i)]!];
    const z = lerp(a[1], b[1], a[0] === b[0] ? 0 : (x - a[0]) / (b[0] - a[0]));
    const [w, d] = girth(down);
    return lay(down, x * w, z * d * lerp(0.97, 1.04, Math.max(0, (down - from) / long - 0.3) / 0.7) + 0.008);
  };
  const [x, slant] = scar;
  const [wide] = girth((from + to) / 2);
  const thin = 0.012 / (wide * 0.58);
  for (const [n, size] of [[0, 0.36], [1, 0.27]] as const) {
    const most = Math.min(size, long * 0.66);
    const [k0, k1] = [from + long * 0.52 - most / 2 + n * 0.03, from + long * 0.52 + most / 2 + n * 0.03];
    const side = x + n * 0.2;
    const [a, b, c, d] = [at(k0, side), at((k0 + k1) / 2, side + slant * 0.25 + thin), at(k1, side + slant * 0.5), at((k0 + k1) / 2, side + slant * 0.25 - thin)];
    const look: Look = { color: blend(C.bellyLow, C.bellyDark, 0.6), id: 3 };
    away(mesh, middle, a, b, c, look);
    away(mesh, middle, a, c, d, look);
  }
}

/** One scale: a flat shield in one tone with a bevelled edge, dark above where the next one lies over it and worn light at its tail. */
export function scale(mesh: PaintMesh, lay: Lay, down: number, turn: number, long: number, wide: number, seed: number, thick = 1): void {
  const chance = random(seed * 7 + 3);
  const base = C.scale[Math.floor(chance() * C.scale.length)]!;
  const nearBack = 1 - Math.abs(turn);
  // Those beside the belly catch the light, those of the back are nearly as dark as the skin.
  const own = blend(blend(base, C.deep, chance() * 0.2 + nearBack * 0.3), C.bright, Math.max(0, 0.45 - nearBack) * 0.8);
  const at = (d: number, t: number, high: number): Vec3 => {
    const where = down + d * long;
    const [w, h] = girth(Math.max(0, where));
    const [x, z] = around(turn + t * wide);
    // Out from the middle by `high` metres.
    const out = Math.hypot(x * w, z * h) || 1;
    return lay(where, x * w * (0.95 + high / out), z * h * (0.95 + high / out));
  };
  const [lift, rise] = [0.03 * thick, 0.062 * thick];
  const [skew, chip] = [(chance() - 0.5) * 0.12, chance() < 0.16 ? 0.2 : 0];
  const shape = [[-0.44, -0.4], [-0.46, 0.4], [0.16, 0.5], [0.62 - chip, 0.2 + skew + chip * 0.4], [0.55, -0.24 + skew], [0.1, -0.5]] as const;
  const rim = shape.map(([d, t], i) => at(d, t, i < 2 ? 0.002 : i === 3 || i === 4 ? lift * 1.6 : lift));
  const top = shape.map(([d, t], i) => at(d * 0.76 + 0.02, t * 0.77, i < 2 ? rise * 0.75 : rise));
  const [foot, heart] = [lay(down, 0, 0), at(-0.1, 0, 0)];
  const tone = (color: Rgb): Look => ({ color, id: 4 + (seed % 40) });
  const [face, shade] = [tone(own), tone(blend(own, C.deep, 0.16))];
  away(mesh, foot, top[0]!, top[1]!, top[2]!, shade);
  away(mesh, foot, top[0]!, top[2]!, top[5]!, face);
  away(mesh, foot, top[5]!, top[2]!, top[3]!, face);
  away(mesh, foot, top[5]!, top[3]!, top[4]!, tone(blend(own, C.bright, 0.14)));
  const [worn, dark] = [tone(blend(own, C.bright, 0.5 + chance() * 0.3)), tone(blend(own, C.edge, 0.62))];
  rim.forEach((p, i) => {
    const j = (i + 1) % rim.length;
    const side = i === 0 ? tone(C.edge) : i === 2 || i === 3 ? worn : i === 4 ? face : dark;
    away(mesh, foot, p, rim[j]!, top[j]!, side);
    away(mesh, foot, p, top[j]!, top[i]!, side);
    if (i !== 2 && i !== 3 && i !== 4) return;
    // The tail end stands off, and has a dark edge underneath.
    const [q, r] = [p, rim[j]!].map((v): Vec3 => plus(v, less(foot, v), 0.12)) as [Vec3, Vec3];
    away(mesh, heart, p, rim[j]!, r, { color: C.edge, id: 3 });
    away(mesh, heart, p, r, q, { color: C.edge, id: 3 });
  });
}
/** A row of scales around the back and both flanks. */
export function row(mesh: PaintMesh, lay: Lay, down: number, long: number, count: number, odd: boolean, seed: number, thick = 1): void {
  const wide = 2 / (count - 0.5);
  for (let i = 0; i < count; i++) {
    const turn = -1 + wide * (i + (odd ? 0.5 : 0) + 0.05);
    if (turn > 1.02) continue;
    scale(mesh, lay, down, Math.max(-0.94, Math.min(0.94, turn)), long, wide, seed * 31 + i, thick);
  }
}

/**
 * One fin of a crest: a blade that rises slowly from its upper end and falls back steeply below its point. `turn` says
 * where around the body it stands, `out` how far its point is from the skin, `droop` how far down that lies.
 */
export function fin(mesh: PaintMesh, lay: Lay, from: number, to: number, turn: number, out: number, droop: number, seed: number, thick = 0.075): void {
  const at = (down: number, high: number, aside = 0): Vec3 => {
    const [w, d] = girth(Math.max(0, down));
    const [x, z] = around(turn);
    const far = Math.hypot(x * w, z * d);
    const [nx, nz] = [(x * w) / far, (z * d) / far];
    return lay(down, x * w * 0.95 + nx * high - nz * aside, z * d * 0.95 + nz * high + nx * aside);
  };
  const long = to - from;
  const tip = at(from + long * droop, out);
  // The big ones down the spine are one comb: each begins on the skin of the one before it.
  const web = thick > 0.06 ? 0.34 : 0;
  // Its roots go deep, so that a crest that bristles does not come off the skin.
  const [high, low, root] = [at(from, out * web), at(to, -0.14), at(from, -0.14)];
  const knee = at(from + long * 0.5, out * 0.55);
  const notch = at(to - long * 0.02, out * Math.max(0.36, web + 0.08));
  const warm = random(seed + 11)();
  const [light, dark] = [blend(C.fin, C.finLight, warm * 0.6), blend(C.fin, C.finDark, 0.45 + warm * 0.25)];
  const middle = at(from + long * 0.6, out * 0.25);
  for (const side of [1, -1]) {
    const foot = at(from + long * 0.62, -0.1, side * thick * 1.2);
    const rib = at(from + long * 0.72, out * 0.45, side * thick * 0.45);
    if (web) away(mesh, middle, root, foot, high, { color: C.finDark, id: 60 });
    away(mesh, middle, high, foot, knee, { color: dark, id: 60 });
    away(mesh, middle, knee, foot, rib, { color: light, id: 61 });
    away(mesh, middle, knee, rib, tip, { color: light, id: 61 });
    away(mesh, middle, rib, foot, notch, { color: blend(dark, C.finDark, 0.5), id: 60 });
    away(mesh, middle, tip, rib, notch, { color: blend(dark, C.finDark, 0.4), id: 60 });
    away(mesh, middle, notch, foot, low, { color: C.finDark, id: 60 });
  }
}
