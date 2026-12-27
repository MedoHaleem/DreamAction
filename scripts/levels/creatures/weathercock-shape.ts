import { blend, cross, FINE_STROKES, hex, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";

/**
 * The Weathercock's body, after `docs/campaign/reference/views/nightmare-weathercock/parts.json`: folded iron plate, narrow and long, on
 * one spike. Written in centimetres as measured: x to its left, y up, z ahead; the spike's tip is 0, 0, 0 and the arrow lies at 101.
 */

const IRON = { deep: hex("#1c1717"), dark: hex("#332b2a"), plain: hex("#4a3f3c"), light: hex("#6f6662"), edge: hex("#a29a92") } as const;
const RUST = { dark: hex("#54291a"), plain: hex("#87431f"), light: hex("#a85b2a") } as const;
export const AMBER = { light: hex("#ffcf72"), plain: hex("#ffb02e"), dark: hex("#d9760f") } as const;
export const EMBER = hex("#ff4a22");
export const SPARK = hex("#ffd9a0");

const cm = ([x, y, z]: Vec3): Vec3 => [x / 100, y / 100, z / 100];
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const middle = (...points: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as unknown as Vec3;
const between = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------- Joints, in centimetres ----------

export const AXLE = 101;
export const HIP: Vec3 = [0, 66, 0];
export const GLASS: Vec3 = [0, 100.5, 37.5];
const HUB: Vec3 = [0, 29, 0];
/** Its three toes: which way each points, from ahead towards its left. */
const TOES = [-0.42, 1.35, 3.55] as const;
export const TOE_NAMES = ["toe0", "toe1", "toe2"] as const;
const REACHES = [20, 18, 14.5] as const;
const outOf = (angle: number, far: number, up: number): Vec3 => [Math.sin(angle) * far, up, Math.cos(angle) * far];
/** Radians about which a toe opens and shuts, told as the axis across it. */
export const TOE_WAYS = TOES;
export const SIDES = [["L", 1], ["R", -1]] as const;
export const FEATHERS = ["plume0", "plume1", "plume2", "plume3", "plume4"] as const;
const ROOTS: readonly Vec3[] = [[0, 121, -30], [0, 119, -35], [0, 116, -38], [0, 113, -39], [0, 118, -36]];

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "frame", parent: "root", at: cm([0, AXLE, 0]) },
  { name: "arrow", parent: "frame", at: cm([0, AXLE, 0]) },
  { name: "body", parent: "frame", at: cm([0, AXLE, 0]) },
  { name: "neck", parent: "body", at: cm([0, 124, 22]) },
  { name: "head", parent: "neck", at: cm([0, 158, 31]) },
  { name: "beak", parent: "head", at: cm([0, 154, 45]) },
  { name: "wattle", parent: "head", at: cm([0, 153, 42]) },
  { name: "lidUp", parent: "body", at: cm(GLASS) },
  { name: "lidLow", parent: "body", at: cm(GLASS) },
  ...SIDES.flatMap(([name, side]): Bone[] => [
    { name: `wing${name}`, parent: "body", at: cm([side * 16, 112, 20]) },
    { name: `quills${name}`, parent: `wing${name}`, at: cm([side * 19, 100, -10]) },
  ]),
  { name: "tail", parent: "body", at: cm([0, 114, -31]) },
  ...FEATHERS.map((name, i): Bone => ({ name, parent: "tail", at: cm(ROOTS[i]!) })),
  { name: "leg", parent: "body", at: cm(HIP) },
  { name: "claw", parent: "leg", at: cm(HUB) },
  ...TOE_NAMES.flatMap((name, i): Bone[] => [
    { name, parent: "claw", at: cm([Math.sin(TOES[i]!) * 3, 29, Math.cos(TOES[i]!) * 3]) },
    { name: `${name}tip`, parent: name, at: cm(outOf(TOES[i]!, REACHES[i]! * 0.72, 25)) },
  ]),
];

// ---------- Rusty iron ----------

const cloud = ([x, y, z]: Vec3, wide: number, seed: number): number =>
  (Math.sin(x / wide + seed) + Math.sin(y / wide * 1.31 - z / wide * 0.7 + seed * 2.1) + Math.sin(z / wide * 1.17 + x / wide * 0.6 - seed) + Math.sin((y + z) / wide * 2.3 + seed * 3.7) * 0.7) / 3.7;
/** `rusty` 0 to 1 says how much of it is brown, `lift` how much lighter all of it is. */
interface Coat { rusty?: number; lift?: number; seed?: number; fine?: number }
function metal(p: Vec3, n: Vec3, shade: number, { rusty = 0.45, lift = 0, seed = 0 }: Coat): Rgb {
  const light = 0.42 + 0.3 * n[1] + 0.1 * n[2] + shade + lift + 0.14 * cloud(p, 9, seed + 4);
  const bare = light > 0.55 ? blend(IRON.plain, IRON.light, Math.min(1, (light - 0.55) * 1.8)) : blend(IRON.dark, IRON.plain, Math.max(0, light / 0.55));
  const eaten = cloud(p, 7.5, seed) * 0.62 + cloud(p, 2.9, seed + 9) * 0.38 + rusty * 1.5 - 0.6;
  const brown = light > 0.6 ? blend(RUST.plain, RUST.light, Math.min(1, (light - 0.6) * 2)) : blend(RUST.dark, RUST.plain, Math.max(0, light / 0.6));
  return blend(bare, brown, Math.max(0, Math.min(0.88, eaten * 2.6)));
}
const dice = (p: Vec3): number => {
  const v = Math.sin(p[0] * 12.9 + p[1] * 78.2 + p[2] * 37.7) * 43758.5;
  return v - Math.floor(v);
};
/** One flat facet that looks away from `from`, cut small enough for its rust to have a shape. */
function plate(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, from: Vec3, coat: Coat = {}): void {
  let n = cross(less(b, a), less(c, a));
  if (Math.hypot(...n) < 1e-4) return;
  n = norm(n);
  const m = middle(a, b, c);
  const out = less(m, from);
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) return plate(mesh, a, c, b, from, coat);
  const [shade, most] = [(dice(m) - 0.5) * 0.24, coat.fine ?? 9];
  const cut = (p: Vec3, q: Vec3, r: Vec3): void => {
    const long = [Math.hypot(...less(q, p)), Math.hypot(...less(r, q)), Math.hypot(...less(p, r))];
    const at = long.indexOf(Math.max(...long));
    if (long[at]! > most) {
      const [s, t, u] = [[p, q, r], [q, r, p], [r, p, q]][at]! as [Vec3, Vec3, Vec3];
      const half = between(s, t, 0.5);
      cut(s, half, u);
      cut(half, t, u);
      return;
    }
    for (const v of [p, q, r]) mesh.vertex(cm(v), n, { color: metal(v, n, shade, coat), skin: Skin.plaster, map: FINE_STROKES });
  };
  cut(a, b, c);
}
/** A closed skin over rings of points, each facet looking away from the middle of its two rings. */
function hull(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], coat: Coat | ((ring: number, side: number) => Coat) = {}, ends: "both" | "first" | "last" | "none" = "both"): void {
  const of = typeof coat === "function" ? coat : () => coat;
  const n = rings[0]!.length;
  for (let r = 0; r + 1 < rings.length; r++) {
    const [low, high] = [rings[r]!, rings[r + 1]!];
    const from = middle(...low, ...high);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      plate(mesh, low[i]!, low[j]!, high[j]!, from, of(r, i));
      plate(mesh, low[i]!, high[j]!, high[i]!, from, of(r, i));
    }
  }
  const whole = middle(...rings.flat());
  for (const [r, wanted] of [[0, "first"], [rings.length - 1, "last"]] as const) {
    if (ends !== "both" && ends !== wanted) continue;
    const ring = rings[r]!;
    const m = middle(...ring);
    for (let i = 0; i < n; i++) plate(mesh, ring[i]!, ring[(i + 1) % n]!, m, whole, of(r, i));
  }
}
/** A blade of folded plate, seen from its side: an outline of [z, y, nearest point of the fold], and the fold itself as [z, y, half as thick]. `to` leads it out of its plane. */
function blade(mesh: PaintMesh, outline: readonly (readonly [number, number, number])[], fold: readonly (readonly [number, number, number])[], coat: Coat = {}, { edge = 0.35, to = (_z: number, _y: number): number => 0, sides = [1, -1] as readonly number[] } = {}): void {
  const n = outline.length;
  for (const s of sides) {
    const rim = (i: number): Vec3 => {
      const [z, y] = outline[i % n]!;
      return [to(z, y) + s * edge, y, z];
    };
    const ridge = (i: number): Vec3 => {
      const [z, y, thick] = fold[outline[i % n]![2]]!;
      return [to(z, y) + s * thick, y, z];
    };
    for (let i = 0; i < n; i++) {
      const [a, b, p, q] = [rim(i), rim(i + 1), ridge(i), ridge(i + 1)];
      const from: Vec3 = [middle(a, b, p)[0] - s * 60, middle(a, b, p)[1], middle(a, b, p)[2]];
      plate(mesh, a, b, q, from, coat);
      if (outline[i]![2] !== outline[(i + 1) % n]![2]) plate(mesh, a, q, p, from, coat);
    }
  }
  if (sides.length < 2) return;
  const whole = middle(...outline.map(([z, y]): Vec3 => [to(z, y), y, z]));
  for (let i = 0; i < n; i++) {
    const [[z0, y0], [z1, y1]] = [outline[i]!, outline[(i + 1) % n]!];
    const [a, b, c, d]: Vec3[] = [[to(z0, y0) + edge, y0, z0], [to(z1, y1) + edge, y1, z1], [to(z1, y1) - edge, y1, z1], [to(z0, y0) - edge, y0, z0]];
    plate(mesh, a!, b!, c!, whole, { ...coat, lift: 0.35, rusty: 0.1 });
    plate(mesh, a!, c!, d!, whole, { ...coat, lift: 0.35, rusty: 0.1 });
  }
}
/** A bar along knots of [x, y, z, radius]. */
function rod(mesh: PaintMesh, knots: readonly (readonly [number, number, number, number])[], coat: Coat = {}, sides = 6): void {
  let u: Vec3 = [1, 0, 0];
  hull(mesh, knots.map(([x, y, z, r], i) => {
    const [p, q] = [knots[Math.max(0, i - 1)]!, knots[Math.min(knots.length - 1, i + 1)]!];
    const d = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    if (Math.abs(d[0]) > 0.9) u = [0, 0, 1];
    const v = norm(cross(d, u));
    u = norm(cross(v, d));
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const [c, s] = [Math.cos((k / sides) * Math.PI * 2) * r, Math.sin((k / sides) * Math.PI * 2) * r];
      return [x + u[0] * c + v[0] * s, y + u[1] * c + v[1] * s, z + u[2] * c + v[2] * s];
    });
  }), coat);
}
/** Two shades that shine or are black, without rust. */
function flat(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, from: Vec3, color: Rgb, glow = 0): void {
  const n = norm(cross(less(b, a), less(c, a)));
  const out = less(middle(a, b, c), from);
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) return flat(mesh, a, c, b, from, color, glow);
  for (const v of [a, b, c]) mesh.vertex(cm(v), n, { color, skin: Skin.plaster, map: FINE_STROKES, ...(glow && { glow }) });
}

// ---------- Its parts ----------

/** An eight-cornered slice of its trunk: from `ahead` to `behind`, `half` wide. */
const slice = (y: number, ahead: number, behind: number, half: number, lean = 0): Vec3[] => {
  const long = ahead - behind;
  return [[0, ahead], [half * 0.66, ahead - long * 0.13], [half, ahead - long * 0.42], [half * 0.72, behind + long * 0.2], [0, behind], [-half * 0.72, behind + long * 0.2], [-half, ahead - long * 0.42], [-half * 0.66, ahead - long * 0.13]]
    .map(([x, z]): Vec3 => [x!, y + lean * ((z! - behind) / long), z!]);
};
function trunk(mesh: PaintMesh): void {
  hull(mesh, [
    slice(61, 5.2, -5.4, 5.2), slice(73, 12, -11, 9.5), slice(80, 24, -20.5, 13.5), slice(88, 36, -28.5, 16), slice(97, 31, -35.5, 17), slice(111, 34, -40, 16.5), slice(120, 32, -36, 12), slice(122.5, 25, -31, 6),
  ], (ring) => ({ rusty: [0.5, 0.42, 0.5, 0.62, 0.55, 0.42, 0.5, 0.5][ring]!, seed: 1 + ring * 0.13 }));
  // The collar about its glass: torn plate, folded outwards.
  const [n, tooth] = [10, [13.2, 14.6, 12.6, 14, 13, 15, 12.8, 14.2, 13.4, 14.4]];
  const about = (i: number, r: number, z: number): Vec3 => [Math.sin((i / n) * Math.PI * 2) * r * 0.94, GLASS[1] + Math.cos((i / n) * Math.PI * 2) * r, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b, c, d] = [about(i, 9.4, 35.5), about(j, 9.4, 35.5), about(j, tooth[j]!, 30), about(i, tooth[i]!, 30)];
    for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) plate(mesh, p, q, r, [0, GLASS[1], 10], { rusty: 0.35, lift: 0.12, seed: 5 });
    plate(mesh, a, b, about(i, 8.4, 30), [0, GLASS[1], 60], { rusty: 0.6, lift: -0.5, seed: 5 });
  }
}
function throat(mesh: PaintMesh): void {
  const about = (y: number, ahead: number, behind: number, half: number, low?: readonly number[]): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => {
    const a = (i / 12) * Math.PI * 2;
    const [mid, deep] = [(ahead + behind) / 2, (ahead - behind) / 2];
    return [Math.sin(a) * half, low ? low[i < 7 ? i : 12 - i]! : y, mid + Math.cos(a) * deep];
  });
  hull(mesh, [
    // Its feathers are cut like a collar: long and short by turns.
    about(0, 46.5, 3.5, 17.5, [112.5, 119, 113, 124.5, 119.5, 127, 126]), about(130, 42, 6.5, 14.8), about(142, 39.5, 14.5, 11.8), about(158, 38.5, 22.5, 8.8),
  ], (ring, side) => ({ rusty: ring === 0 ? 0.35 : 0.44, lift: side % 2 ? 0.1 : -0.04, seed: 11 }), "last");
  // The hollow under the collar must not show the inside of a plate.
  hull(mesh, [about(109, 41.5, 7, 14.5), about(119, 43.5, 7, 15.4), about(129, 41, 7, 14)], { rusty: 0.4, lift: -0.45, seed: 11, fine: 14 });
}
function skull(mesh: PaintMesh): void {
  const cut = (y: number, ahead: number, behind: number, half: number): Vec3[] => [[0.34, 0], [1, 0.36], [0.86, 0.84], [0.3, 1], [-0.3, 1], [-0.86, 0.84], [-1, 0.36], [-0.34, 0]].map(([x, k]): Vec3 => [x! * half, y, ahead + (behind - ahead) * k!]);
  hull(mesh, [cut(151.5, 41, 31, 6), cut(156, 46, 24.5, 9.2), cut(163, 48.5, 24, 10), cut(168.2, 43.5, 26, 6.8)], { rusty: 0.5, seed: 21, fine: 6 });
  for (const s of [1, -1]) {
    // A heavy lid over a slit.
    const brow: Vec3[] = [[s * 4.6, 164.6, 50.2], [s * 11, 162.4, 40.5], [s * 11.2, 165.2, 32], [s * 6, 169.4, 35.5], [s * 3.6, 168.2, 45.5]];
    const under: Vec3 = [s * 6, 162, 40];
    brow.forEach((p, i) => plate(mesh, p, brow[(i + 1) % 5]!, [s * 7.6, 168.4, 40.5], [0, 158, 38], { rusty: 0.12, lift: 0.34, seed: 22 }));
    brow.forEach((p, i) => plate(mesh, p, brow[(i + 1) % 5]!, under, [s * 7.6, 172, 40.5], { rusty: 0.3, lift: -0.4, seed: 22 }));
    for (const [a, b, c] of [[[s * 10.35, 162.3, 43], [s * 10.7, 163, 34.5], [s * 10.4, 159.8, 37]], [[s * 10.35, 162.3, 43], [s * 10.4, 159.8, 37], [s * 10.1, 160.6, 42]]] as const) flat(mesh, a, b, c, [0, 160, 38], IRON.deep);
  }
  // The upper half of its beak, hooked.
  hull(mesh, [
    [[0, 165.2, 46], [4.6, 160, 45.5], [0, 154.8, 45], [-4.6, 160, 45.5]], [[0, 163.6, 55], [2.9, 160, 54], [0, 157.6, 52.5], [-2.9, 160, 54]], [[0, 157.3, 61.2], [0.4, 157, 61], [0, 156.6, 60.8], [-0.4, 157, 61]],
  ], { rusty: 0.12, lift: 0.22, seed: 23, fine: 6 });
}
const lowerBeak = (mesh: PaintMesh): void => hull(mesh, [
  [[0, 155.4, 45], [3.8, 153.6, 44], [0, 150, 43], [-3.8, 153.6, 44]], [[0, 151.8, 51.5], [2, 151, 51], [0, 149, 50.5], [-2, 151, 51]], [[0, 149.1, 56.2], [0.4, 148.8, 56], [0, 148.5, 55.8], [-0.4, 148.8, 56]],
], { rusty: 0.12, lift: 0.18, seed: 24, fine: 6 });
const comb = (mesh: PaintMesh): void => blade(mesh, [
  [49.6, 171.5, 0], [48.6, 165, 0], [37, 164.5, 1], [30, 162, 2], [25, 161, 3], [21.5, 166, 3], [15, 169.4, 3], [9.4, 173, 3], [16.5, 175.2, 3], [21.5, 174.6, 3], [15.6, 185, 2], [24.5, 182.2, 2], [31.6, 178.2, 2], [29.8, 189.8, 1], [36.8, 183, 1], [41.2, 176.8, 1], [43.6, 183.4, 0],
], [[45.5, 172, 2.5], [36.5, 174, 3], [28, 173.5, 2.8], [22, 170, 2.2]], { rusty: 0.5, seed: 31, fine: 7 });
const wattle = (mesh: PaintMesh): void => blade(mesh, [[45, 153.5, 0], [38.5, 153, 0], [39.6, 137.5, 1], [43, 132.6, 1], [47.2, 134.6, 1], [49.4, 138.8, 1], [45.6, 144.2, 0]], [[42.4, 147, 2.6], [43.6, 139, 3.2]], { rusty: 0.5, lift: -0.02, seed: 33, fine: 7 });

/** Its glass: smooth and deep, lighter where the sky lies on it. */
function glass(mesh: PaintMesh): void {
  const [rows, cols, r] = [7, 12, 9.3];
  const at = (i: number, j: number): Vec3 => {
    const [a, b] = [(i / rows) * Math.PI, (j / cols) * Math.PI * 2];
    return [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
  };
  const put = (n: Vec3): void => {
    const sky = Math.max(0, n[0] * 0.3 + n[1] * 0.72 + n[2] * 0.62);
    const color = sky > 0.75 ? blend(AMBER.plain, AMBER.light, (sky - 0.75) * 3.2) : blend(AMBER.dark, AMBER.plain, Math.min(1, 0.25 + sky));
    mesh.vertex(cm([GLASS[0] + n[0] * r, GLASS[1] + n[1] * r, GLASS[2] + n[2] * r]), n, { color, skin: Skin.plaster, map: FINE_STROKES });
  };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    if (i + 1 < rows) for (const n of [a, b, c]) put(n);
    if (i > 0) for (const n of [a, c, d]) put(n);
  }
}
/** A lid for its glass, a quarter of a shell. As modelled it is open and lies within its body; a quarter turn forward shuts it. */
function lid(mesh: PaintMesh, s: 1 | -1): void {
  const [r, n, m] = [10.6, 8, 3];
  const at = (i: number, j: number, size = r): Vec3 => {
    const [a, b] = [(i / n) * Math.PI, (0.51 + (j / m) * 0.49) * Math.PI];
    // Its rim has teeth, which close like those of a trap.
    const c = j === 0 ? b - (i % 2 ? 0.13 : -0.02) : b;
    return [Math.cos(a) * size, GLASS[1] + s * Math.sin(a) * Math.sin(c) * size, GLASS[2] + Math.sin(a) * Math.cos(c) * size];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    for (const [p, q, t] of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]] as const) plate(mesh, p, q, t, GLASS, { rusty: 0.25, lift: 0.1, seed: 41, fine: 12 });
  }
}

function wing(mesh: PaintMesh, s: number): void {
  // [z, y] of its shield, and a second, smaller one on top: folded plate.
  const rim = [[24.2, 104], [20.6, 116], [9.8, 120.4], [-9.6, 111.5], [-13, 93.2], [0, 82], [17.4, 93.4]] as const;
  const out = (k: number, x: number): Vec3[] => rim.map(([z, y]): Vec3 => [s * x, 101.4 + (y - 101.4) * k, 4.8 + (z - 4.8) * k]);
  const [back, edge, face] = [out(0.98, 15), out(1, 20.5), out(0.82, 25)];
  hull(mesh, [back, edge, face], (ring) => ({ rusty: ring === 1 ? 0.1 : 0.4, lift: ring === 1 ? 0.3 : -0.1, seed: 51 }), "first");
  const top: Vec3 = [s * 25.6, 102, 4];
  face.forEach((p, i) => plate(mesh, p, face[(i + 1) % face.length]!, top, [0, 101, 5], { rusty: 0.44, lift: 0.04, seed: 52 }));
}
/** Three long feathers behind its shield. */
function quills(mesh: PaintMesh, s: number): void {
  const long = [[[-8, 111, 0], [-27.8, 103, 0], [-12, 101, 0]], [[-10, 102.6, 0], [-37.8, 92, 0], [-24, 89.8, 0], [-11, 92.6, 0]], [[-10, 94.4, 0], [-19, 91.8, 0], [-40.2, 84.3, 0], [-25.6, 80.6, 0], [2, 82, 0]]] as const;
  const folds = [[-14.5, 104.4, 2.2], [-19, 95.6, 2.4], [-18, 86.4, 2.4]] as const;
  long.forEach((outline, i) => blade(mesh, outline, [folds[i]!], { rusty: 0.3, lift: 0.08, seed: 55 + i }, { to: (z) => s * (20.5 + (i - 1) * 1.4 + (z + 10) * -0.03) }));
}
/** Which way each of its five tail feathers leans out of the middle, for every centimetre of its length. */
const LEANS = [0.05, -0.13, 0.13, -0.05, 0.2] as const;
function plume(mesh: PaintMesh, i: number): void {
  // As the side view shows four of them; the fifth stands behind, between the second and the third.
  const line = ([
    [[-25.6, 112, 0], [-34, 112, 0], [-32.8, 151, 1], [-36.8, 153, 1], [-37.4, 157, 1], [-41.8, 182, 2], [-22.6, 157, 1]],
    [[-29, 114, 0], [-36, 109, 0], [-49.6, 150.4, 1], [-51.8, 154.2, 1], [-56, 153.4, 1], [-69.4, 175.2, 2], [-45.2, 160.4, 1]],
    [[-31, 111, 0], [-35, 105, 0], [-64, 137.4, 1], [-63.4, 140.6, 1], [-66.8, 140.4, 1], [-85.2, 152.6, 2], [-58, 149.6, 1]],
    [[-30, 111, 0], [-31, 105, 0], [-62.4, 120.2, 1], [-64.2, 123.4, 1], [-66.8, 120.2, 1], [-85.6, 122.4, 2], [-65, 132.2, 1]],
    [[-30, 113, 0], [-35, 108, 0], [-54, 142, 1], [-55.8, 145, 1], [-58.6, 144.4, 1], [-71, 158.6, 2], [-49.4, 152, 1]],
  ] as const)[i]!;
  const fold = ([
    [[-30, 118, 1.6], [-29.4, 152.6, 1.9], [-36, 169, 1]], [[-35, 116, 1.6], [-49, 153, 1.9], [-59.4, 165.4, 1]], [[-40, 115.6, 1.6], [-60.4, 143, 1.9], [-73.6, 147.4, 1]],
    [[-40, 112.6, 1.6], [-64, 126.4, 1.9], [-75, 124.6, 1]], [[-36, 116, 1.6], [-52.4, 145.6, 1.9], [-63, 152.4, 1]],
  ] as const)[i]!;
  const root = ROOTS[i]!;
  blade(mesh, line, fold, { rusty: 0.46, lift: 0.06, seed: 60 + i * 2 }, { edge: 0.45, to: (z, y) => LEANS[i]! * Math.hypot(z - root[2], y - root[1]) });
}

function arrow(mesh: PaintMesh, tip: PaintMesh): void {
  rod(mesh, [[0, AXLE, -92, 1.9], [0, AXLE, -40, 1.9], [0, AXLE, 28, 1.9], [0, AXLE, 66, 1.9]], { rusty: 0.62, lift: -0.02, seed: 71, fine: 18 }, 6);
  rod(mesh, [[0, AXLE, 65.5, 2.9], [0, AXLE, 72.6, 2.9]], { rusty: 0.4, lift: 0.1, seed: 72 }, 6);
  // Its head has four edges, so that one reads it from above as well: barbs up and down, and shorter ones to the sides.
  const barb = (up: number, across: number): Vec3 => [across, AXLE + up, 69];
  const [point, waist]: [Vec3, Vec3[]] = [[0, AXLE, 96], [[1.9, AXLE + 1.9, 74], [1.9, AXLE - 1.9, 74], [-1.9, AXLE - 1.9, 74], [-1.9, AXLE + 1.9, 74]]];
  const barbs = [barb(8.7, 0), barb(0, 7), barb(-8.7, 0), barb(0, -7)];
  const cheeks: Vec3[] = [[2.6, AXLE + 2.6, 78], [2.6, AXLE - 2.6, 78], [-2.6, AXLE - 2.6, 78], [-2.6, AXLE + 2.6, 78]];
  barbs.forEach((b, i) => {
    for (const k of [i, (i + 3) % 4]) {
      plate(mesh, point, b, cheeks[k]!, [0, AXLE, 74], { rusty: 0.14, lift: 0.26, seed: 73, fine: 7 });
      plate(mesh, b, cheeks[k]!, waist[k]!, [0, AXLE, 92], { rusty: 0.4, lift: -0.2, seed: 73 });
    }
    // Along each of its edges lies the ember that wakes as it takes aim.
    const [side, up] = [i % 2 ? Math.sign(b[0]) : 0, i % 2 ? 0 : Math.sign(b[1] - AXLE)];
    const [from, to]: [Vec3, Vec3] = [[point[0], point[1], point[2] - 1], [b[0] - side * 0.5, b[1] - up * 0.5, b[2] + 1.5]];
    const thick: Vec3 = i % 2 ? [0, 0.75, 0] : [0.75, 0, 0];
    const lifts: Vec3 = [side * 0.7, up * 0.7, 0.3];
    const [a, c, d]: Vec3[] = [[from[0], from[1], from[2] + 0.6], [to[0] + thick[0], to[1] + thick[1], to[2]], [to[0] - thick[0], to[1] - thick[1], to[2]]];
    const ridge: Vec3 = [to[0] + lifts[0], to[1] + lifts[1], to[2] + lifts[2]];
    for (const [p, q, r] of [[a!, c!, ridge], [a!, d!, ridge]] as const) flat(tip, p, q, r, [0, AXLE, 74], EMBER);
  });
  // Feathers of iron: upright ones as drawn, and shorter ones to the sides.
  for (const s of [1, -1]) {
    const fin = [[-61, 1.6, 0], [-67.8, 7.6, 0], [-81.6, 8.6, 0], [-83.2, 5.2, 0], [-85.6, 9, 0], [-96.6, 9.9, 0], [-88.2, 1.2, 0]] as const;
    blade(mesh, fin.map(([z, y]) => [z, AXLE + s * y, 0] as const), [[-79, AXLE + s * 4.6, 1.4]], { rusty: 0.4, lift: 0.05, seed: 75 });
    const rim = fin.map(([z, y]): Vec3 => [s * y * 0.72, AXLE, z]);
    for (const up of [1, -1]) rim.forEach((p, i) => plate(mesh, p, rim[(i + 1) % rim.length]!, [s * 3.2, AXLE + up * 1.2, -79], [s * 3.2, AXLE - up * 30, -79], { rusty: 0.4, lift: 0.05, seed: 76 }));
  }
}

function shank(mesh: PaintMesh): void {
  rod(mesh, [[0, 34, 0, 3.6], [0, 38, 0, 3], [0, 58, 0, 3.3], [0, 80, 0, 3.3]], { rusty: 0.56, seed: 81, fine: 13 }, 6);
  rod(mesh, [[0, 26, 0, 4.4], [0, 30.5, 0, 5], [0, 34.5, 0, 3.4]], { rusty: 0.4, lift: 0.04, seed: 82 }, 6);
  // The spike it stands on.
  hull(mesh, [[0.3, 0], [2.3, 16], [2.9, 27]].map(([r, y]) => Array.from({ length: 5 }, (_, i): Vec3 => [Math.sin((i / 5) * Math.PI * 2) * r!, y!, Math.cos((i / 5) * Math.PI * 2) * r!])), { rusty: 0.3, lift: 0.1, seed: 83 });
  // Its spur, behind.
  hull(mesh, [[[1.3, 44, -2.4], [-1.3, 44, -2.4], [0, 38, -2.4]], [[1, 45, -7.6], [-1, 45, -7.6], [0, 41.2, -7.6]], [[0.2, 45.6, -13], [-0.2, 45.6, -13], [0, 45.2, -13]]], { rusty: 0.24, lift: 0.14, seed: 84 });
}
function toe(near: PaintMesh, far: PaintMesh, i: number): void {
  const [way, long] = [TOES[i]!, REACHES[i]!];
  const knot = (out: number, up: number, r: number): [number, number, number, number] => [...outOf(way, out, up), r] as unknown as [number, number, number, number];
  rod(near, [knot(2, 29, 3), knot(long * 0.42, 30.5, 2.9), knot(long * 0.72, 25.4, 2.9)], { rusty: 0.42, lift: 0.03, seed: 86 + i }, 5);
  rod(far, [knot(long * 0.68, 26.4, 2.9), knot(long * 0.95, 16, 2.4), knot(long * 0.98, 12, 2), knot(long, 3.6, 0.35)], { rusty: 0.26, lift: 0.12, seed: 90 + i }, 5);
}

export function weathercockParts(): Part[] {
  const list: Part[] = [];
  const add = (bone: string, make: (mesh: PaintMesh) => void, lit?: Part["lit"]): void => {
    const mesh = new PaintMesh();
    make(mesh);
    list.push({ bone, mesh, ...(lit && { lit }) });
  };
  add("body", trunk);
  add("body", glass, "weak");
  add("lidUp", (mesh) => lid(mesh, 1));
  add("lidLow", (mesh) => lid(mesh, -1));
  add("neck", throat);
  add("head", skull);
  add("head", comb);
  add("beak", lowerBeak);
  add("wattle", wattle);
  for (const [name, s] of SIDES) {
    add(`wing${name}`, (mesh) => wing(mesh, s));
    add(`quills${name}`, (mesh) => quills(mesh, s));
  }
  FEATHERS.forEach((name, i) => add(name, (mesh) => plume(mesh, i)));
  const [iron, ember] = [new PaintMesh(), new PaintMesh()];
  arrow(iron, ember);
  list.push({ bone: "arrow", mesh: iron }, { bone: "arrow", mesh: ember, lit: "threat" });
  add("leg", shank);
  TOE_NAMES.forEach((name, i) => {
    const [near, far] = [new PaintMesh(), new PaintMesh()];
    toe(near, far, i);
    list.push({ bone: name, mesh: near }, { bone: `${name}tip`, mesh: far });
  });
  return list;
}
export const IRON_CHIP = scale(IRON.light, 1);
export const RUST_CHIP = RUST.light;
