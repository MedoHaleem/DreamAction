import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { BACK, FRONT, INNER, LASH, OUTER, TOP } from "./swaddler-rig";
import { mix, SIDES, TURN } from "./terror-kit";

/** The frame of the Attic-Swaddler: hewn rafters with split ends, and what ties them together. */

/** A point with a colour of its own. */
export type Dot = readonly [Vec3, Rgb];
/** One triangle that faces `out`, whichever way round its corners were given: nothing here can be turned inside out. */
export function face(mesh: PaintMesh, a: Dot, b: Dot, c: Dot, out: Vec3, skin: SkinId = Skin.wood, glow = 0): void {
  const n = cross([b[0][0] - a[0][0], b[0][1] - a[0][1], b[0][2] - a[0][2]], [c[0][0] - a[0][0], c[0][1] - a[0][1], c[0][2] - a[0][2]]);
  if (Math.hypot(...n) < 1e-9) return;
  const turned = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
  const flat = norm(turned ? [-n[0], -n[1], -n[2]] : n);
  for (const [p, color] of turned ? [a, c, b] : [a, b, c]) mesh.vertex(p, flat, { color, skin, map: FINE_STROKES, glow });
}
export function four(mesh: PaintMesh, a: Dot, b: Dot, c: Dot, d: Dot, out: Vec3, skin?: SkinId, glow?: number): void {
  face(mesh, a, b, c, out, skin, glow);
  face(mesh, a, c, d, out, skin, glow);
}
/** Always the same for the same numbers, 0 to 1. */
export const dice = (a: number, b = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const tint = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

const [CRACK, DARK, OAK, WORN, HEART] = [hex("#241b15"), hex("#4a3829"), hex("#664d37"), hex("#836649"), hex("#a78a66")];
const [HEMP, HEMP_DARK] = [hex("#9a8560"), hex("#564630")];
const IRON = hex("#2a2526");

/** Round a hewn beam: edges taken off, and on each side a line along which it splits at its ends. */
const E = 0.76;
const ROUND = [[-E, 1], [0, 1], [E, 1], [1, E], [1, 0], [1, -E], [E, -1], [0, -1], [-E, -1], [-1, -E], [-1, 0], [-1, E]] as const;
interface Hewn { seed: number; grain?: number; rows?: readonly number[]; dim?: number; sag?: number; split?: readonly [number, number]; taper?: number }
/** A rafter from `a` to `b`, never quite straight, its ends split along the grain. */
export function beam(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, deep: number, { seed, rows = [0, 0.13, 0.36, 0.62, 0.86, 1], dim = 1, sag = 0.012, split = [1, 1], taper = 1, grain = 9 }: Hewn): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = norm(cross(d, Math.abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1])), v = cross(u, d);
  const to = (p: Vec3, x: number, z: number, y = 0): Vec3 => [0, 1, 2].map((k) => p[k]! + u[k]! * x + v[k]! * z + d[k]! * y) as unknown as Vec3;
  const last = rows.length - 1;
  const rings = rows.map((k, r) => {
    const end = r === 0 ? -1 : r === last ? 1 : 0;
    const middle = to(mix(a, b, k), sag * Math.sin(k * 5 + seed * 2) + 0.05 * wide * (dice(seed, r) - 0.5), sag * 0.7 * Math.sin(k * 4 + seed));
    const size = (1 + 0.1 * (dice(seed + 3, r) - 0.5)) * (1 + (taper - 1) * k);
    return ROUND.map(([x, z], i): Dot => {
      const crack = x === 0 || z === 0;
      const near = crack ? Math.max(0, 1 - Math.min(k, 1 - k) * 6) : 0;
      const open = crack ? 0.02 + 0.12 * near : 0;
      const [m, n] = [x + (x === 0 ? 0.5 * (dice(seed + i, r + 9) - 0.5) : 0), z + (z === 0 ? 0.5 * (dice(seed + i, r + 5) - 0.5) : 0)];
      // Two prongs of unlike length, and a notch between them.
      const out = end ? end * wide * split[end < 0 ? 0 : 1]! * (x === 0 ? -0.62 : (x < 0 ? 0.1 : 0.45) + 0.3 * dice(seed + x * 3, i) - 0.1) : 0;
      const shade = blend(blend(OAK, dice(seed + i * 7, r) > 0.5 ? WORN : DARK, (crack ? 0.9 : 0.6) * dice(seed + i, r + 2)), CRACK, 0.85 * near);
      return [to(middle, m * wide * size * (z === 0 ? 1 - open : 1), n * deep * size * (x === 0 ? 1 - open : 1), out), tint(shade, dim)];
    });
  });
  for (let r = 0; r < last; r++) for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    const out = to([0, 0, 0], (ROUND[i]![0] + ROUND[j]![0]) / 2, (ROUND[i]![1] + ROUND[j]![1]) / 2);
    four(mesh, rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!, out);
  }
  // Cracks along the grain, in front, behind and at the sides, each a long thin sliver of shadow.
  for (let i = 0; i < grain; i++) {
    const from = 0.04 + 0.8 * ((i + 0.6 * dice(seed, i)) / grain), long = (0.07 + 0.13 * dice(seed + 1, i)) * Math.min(1, 6 / grain);
    const side = i % 3 === 2 ? 0 : i % 3 === 0 ? 1 : -1;
    const x = 1.1 * (dice(seed + 2, i) - 0.5);
    const at = (k: number, off: number): Dot => {
      let r = 0;
      while (r < last - 1 && rows[r + 1]! < k) r++;
      const f = Math.min(1, Math.max(0, (k - rows[r]!) / (rows[r + 1]! - rows[r]!)));
      // It lies on the wood between the edge and the middle of that side.
      const [edge, mid] = side ? (side > 0 ? [x < 0 ? 0 : 2, 1] : [x < 0 ? 8 : 6, 7]) : i % 2 ? [x < 0 ? 5 : 3, 4] : [x < 0 ? 9 : 11, 10];
      const [p, q] = [rings[r]!, rings[r + 1]!].map((ring) => mix(ring[mid]![0], ring[edge]![0], Math.min(0.96, Math.abs(x) * 1.7 + off))) as [Vec3, Vec3];
      const s = mix(p, q, f);
      const lift = side ? [0, side * 0.0022] : [(i % 2 ? 1 : -1) * 0.0022, 0];
      return [to(s, lift[0]!, lift[1]!), tint(CRACK, dim)];
    };
    const out = side ? to([0, 0, 0], 0, side) : to([0, 0, 0], i % 2 ? 1 : -1, 0);
    face(mesh, at(from, 0.02), at(from + long * 0.45, 0.15), at(from + long, 0.04), out);
    face(mesh, at(from, 0.02), at(from + long * 0.6, -0.03), at(from + long, 0.04), out);
  }
  // The end grain, light where it broke.
  for (const [ring, way] of [[rings[0]!, -1], [rings[last]!, 1]] as const) {
    const out: Vec3 = [d[0] * way, d[1] * way, d[2] * way];
    const at = (i: number): Dot => [ring[i]![0], tint(blend(HEART, OAK, i % 5 ? 0.35 : 0.8), dim)];
    for (const [p, q, r, s] of [[0, 1, 7, 8], [1, 2, 6, 7]] as const) four(mesh, at(p), at(q), at(r), at(s), out);
    for (const [p, q, r, s, t] of [[2, 3, 4, 5, 6], [8, 9, 10, 11, 0]] as const) { face(mesh, at(p), at(q), at(r), out); face(mesh, at(p), at(r), at(t), out); face(mesh, at(r), at(s), at(t), out); }
  }
}

/** Rope wound about a line in one go, `ru` and `rv` wide across it, each turn lying a little differently. */
export function lashing(mesh: PaintMesh, a: Vec3, b: Vec3, ru: number, rv: number, turns: number, seed: number, thick = 0.025): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = norm(cross(d, Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const steps = Math.round(turns * 9);
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / 9) * TURN;
    const way = [Math.cos(angle), Math.sin(angle)] as const;
    // Round a square it runs flat along the sides.
    const square = 1 / (Math.abs(way[0]) ** 3.2 + Math.abs(way[1]) ** 3.2) ** (1 / 3.2);
    const middle = mix(a, b, i / steps);
    const slip = 0.02 * Math.sin(angle + Math.floor(i / 9) * 2.1 + seed) * (dice(seed, Math.floor(i / 9)) - 0.2);
    const at = (out: number, along: number): Vec3 => [0, 1, 2].map((k) => middle[k]! + u[k]! * way[0] * (ru * square + out) + v[k]! * way[1] * (rv * square + out) + d[k]! * (along + slip)) as unknown as Vec3;
    const light = i % 2 ? HEMP : blend(HEMP, HEMP_DARK, 0.55);
    return { out: [0, 1, 2].map((k) => u[k]! * way[0] + v[k]! * way[1]) as unknown as Vec3, dots: [[at(-0.004, -thick), HEMP_DARK], [at(thick * 1.5, -thick * 0.35), light], [at(thick * 1.3, thick * 0.6), tint(light, 0.86)], [at(-0.004, thick), HEMP_DARK]] as Dot[] };
  });
  for (let i = 0; i < steps; i++) for (let k = 0; k < 3; k++) {
    const { out } = rows[i]!;
    four(mesh, rows[i]!.dots[k]!, rows[i]!.dots[k + 1]!, rows[i + 1]!.dots[k + 1]!, rows[i + 1]!.dots[k]!, [out[0] + d[0] * (k - 1), out[1] + d[1] * (k - 1), out[2] + d[2] * (k - 1)]);
  }
}
/** A cord along a line, three-sided, twisted of light and dark. */
export function strand(mesh: PaintMesh, line: readonly Vec3[], r: number, light: Rgb = HEMP, dark: Rgb = HEMP_DARK, sides = 4): void {
  // Its cross-section is carried along the bends: turned anew at each of them, the skin would cross itself.
  let u: Vec3 = [1, 0.02, 0.14];
  const rows = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const along = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    if (Math.abs(along) > 0.97) u = [-d[1], d[0], 0.01];
    u = norm(cross(cross(d, u), d));
    const w = u, v = cross(w, d);
    return Array.from({ length: sides }, (_, s) => {
      const [c, n] = [Math.cos((s / sides) * TURN), Math.sin((s / sides) * TURN)];
      const out: Vec3 = [w[0] * c + v[0] * n, w[1] * c + v[1] * n, w[2] * c + v[2] * n];
      const thin = i === line.length - 1 ? 0.35 : 1;
      return { out, dot: [[p[0] + out[0] * r * thin, p[1] + out[1] * r * thin, p[2] + out[2] * r * thin], (i + s) % 2 ? light : dark] as Dot };
    });
  });
  for (let i = 0; i + 1 < rows.length; i++) for (let s = 0; s < sides; s++) {
    const t = (s + 1) % sides;
    const [m, n] = [rows[i]![s]!.out, rows[i]![t]!.out];
    four(mesh, rows[i]![s]!.dot, rows[i]![t]!.dot, rows[i + 1]![t]!.dot, rows[i + 1]![s]!.dot, [m[0] + n[0], m[1] + n[1], m[2] + n[2]]);
  }
}
/** The head of a nail, hammered in askew. */
function nail(mesh: PaintMesh, [x, y, z]: Vec3, r = 0.017): void {
  const round = Array.from({ length: 5 }, (_, i): Dot => [[x + Math.cos((i / 5) * TURN) * r, y + Math.sin((i / 5) * TURN) * r, z], IRON]);
  round.forEach((p, i) => face(mesh, p, round[(i + 1) % 5]!, [[x, y, z + 0.012], tint(IRON, 2.2)], [0, 0, 1]));
}

export function frame(list: Part[]): void {
  const ridge = piece(list, "ridge");
  beam(ridge, [-0.99, 2.42, 0], [0.95, 2.505, 0], 0.088, 0.08, { seed: 1, rows: [0, 0.1, 0.36, 0.66, 0.9, 1] });
  // Two rafters that have broken off behind.
  beam(ridge, [-0.47, 2.47, -0.13], [-0.2, 2.1, -0.24], 0.042, 0.036, { seed: 5, grain: 2, rows: [0, 0.5, 1], dim: 0.72 });
  beam(ridge, [0.44, 2.49, -0.13], [0.24, 2.16, -0.23], 0.04, 0.034, { seed: 8, grain: 2, rows: [0, 0.5, 1], dim: 0.72 });
  // Over the beam and down to the knot, spread out like fingers.
  for (let i = 0; i < 6; i++) {
    const x = -0.085 + i * 0.034;
    const lean = 0.05 * Math.sin(i * 2.3);
    strand(ridge, [[x * 0.25, 2.325, 0.03], [x * 0.75, 2.365, 0.125], [x + 0.01, 2.44, 0.195], [x + lean * 0.5, 2.545, 0.115], [x + lean, 2.562, 0], [x + lean * 0.6, 2.53, -0.1], [x * 0.6, 2.4, -0.105], [x * 0.2, 2.32, -0.02]], 0.0215);
  }
  lashing(ridge, [0, 2.345, 0.015], [0, 2.3, 0.01], 0.03, 0.03, 2, 4, 0.014);
  strand(ridge, [[0.02, 2.33, 0.05], [0.07, 2.27, 0.08], [0.055, 2.19, 0.085], [0.075, 2.12, 0.08]], 0.011);
  // The rope, thicker where it is spliced.
  const cord = piece(list, "cord");
  strand(cord, [[0, 2.42, 0], [0.004, 2.33, 0.004], [-0.004, 2.28, 0], [0.004, 2.22, -0.004], [0, 2.16, 0], [0, 2.1, 0], [0, 2.07, 0]], 0.021, HEMP, HEMP_DARK, 5);
  for (const s of SIDES) {
    const post = piece(list, `post${s}`), back = piece(list, `back${s}`), front = piece(list, `front${s}`), brace = piece(list, `brace${s}`);
    const [t, l] = [TOP(s), LASH(s)];
    beam(post, mix(t, l, -0.15), mix(t, l, 1.09), 0.084, 0.07, { seed: 11 + s, rows: [0, 0.11, 0.35, 0.65, 1] });
    lashing(ridge, [t[0] - 0.05, t[1] - 0.003, -0.005], [t[0] + 0.05, t[1] + 0.003, -0.005], 0.094, 0.087, 2, 6 + s, 0.0275);
    lashing(post, mix(t, l, 0.92), mix(t, l, 1.06), 0.108, 0.1, 5, 2 + s, 0.023);
    strand(post, [[l[0] - s * 0.08, l[1] + 0.12, l[2] + 0.13], [l[0] - s * 0.13, l[1] + 0.2, l[2] + 0.16], [l[0] - s * 0.17, l[1] + 0.17, l[2] + 0.18]], 0.008, HEMP, HEMP_DARK, 3);
    beam(back, mix(l, BACK(s), -0.08), mix(l, BACK(s), 0.965), 0.084, 0.07, { seed: 21 + s, rows: [0, 0.4, 0.87, 1] });
    beam(front, mix(l, FRONT(s), -0.1), mix(l, FRONT(s), 0.965), 0.066, 0.058, { seed: 31 + s * 2, rows: [0, 0.4, 0.87, 1], dim: 0.94 });
    // What is left of a third one sticks out behind.
    beam(back, [s * 1.08, 0.86, -0.2], [s * 1.4, 0.55, -0.34], 0.05, 0.04, { seed: 41 + s, grain: 2, rows: [0, 0.45, 1], dim: 0.85, split: [0.4, 1.4] });
    // One of the braces runs on over the beam into the sky.
    beam(brace, s < 0 ? [0.25, 2.655, 0.125] : INNER(s), mix(INNER(s), OUTER(s), 1.06), 0.062, 0.046, { seed: 51 + s, rows: s < 0 ? [0, 0.12, 0.32, 0.6, 1] : [0, 0.35, 0.7, 1], split: [s < 0 ? 1.1 : 0.2, 0.7] });
    for (const [k, off] of [[0.93, 0.02], [0.87, -0.022]] as const) { const p = mix(INNER(s), OUTER(s), k); nail(brace, [p[0] + off, p[1] + off, p[2] + 0.049]); }
    const p = mix(t, l, 0.02);
    nail(post, [p[0] + 0.02, p[1] + 0.055, p[2] + 0.075]);
  }
}
