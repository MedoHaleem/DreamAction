import { blend, FINE_STROKES, hex, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";

/** The Blister's bones and shape, in metres. Numbers are in docs/campaign/reference/views/nightmare-blister/parts.json. */

export const PACKS = [0, 1, 2, 3, 4] as const;
export const SIDES = [["L", 1], ["R", -1]] as const;
export const HIGH = 0.56;
const LINK = 0.28;
/** The middle of a pack, along its length. */
export const middleOf = (pack: number): number => -LINK * pack;
export const HIP: Vec3 = [0.14, 0.525, 0];
export const KNEE: Vec3 = [0.33, 0.64, 0];
const HUB: Vec3 = [0.43, 0.205, 0];
export const POINT: Vec3 = [0.475, 0, 0];
/** A point of the left leg of the first pack, on any other. */
export const onLeg = (pack: number, way: number, [x, y, z]: Vec3): Vec3 => [x * way, y, z + middleOf(pack)];

const AXIS = 0.552;
const NECK = 0.14;
const TAIL = -1.26;
const HUB_ENDS = -1.327;
/** The curled needle: a joint at the first of every pair, and its point. */
const CURL: readonly Vec3[] = [[0, 0.564, HUB_ENDS], [0, 0.584, -1.393], [0, 0.637, -1.434], [0, 0.677, -1.428], [0, 0.7, -1.38]];
export const NEEDLES = ["needleA", "needleB", "needleC", "needleD"] as const;
/** By how much each of them is bent against the one before. */
export const CURLS = CURL.slice(1).map((p, i) => Math.atan2(p[1] - CURL[i]![1], CURL[i]![2] - p[2])).map((a, i, all) => a - (all[i - 1] ?? 0));
export const TIP: Vec3 = CURL[4]!;
/** As modelled its rod is only a stub: it is drawn out by its size. */
export const STUB = 0.01;
export const LID: Vec3 = [0, AXIS + 0.067, 0.55];

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "pack0", parent: "root", at: [0, HIGH, 0] },
  { name: "head", parent: "pack0", at: [0, HIGH, NECK] },
  { name: "lid", parent: "head", at: LID },
  // A joint never changes its size; the pack that hangs on it does when it has burst.
  ...PACKS.slice(1).flatMap((i): Bone[] => {
    const at: Vec3 = [0, HIGH, middleOf(i) + LINK / 2];
    return [{ name: `hinge${i}`, parent: i === 1 ? "pack0" : `hinge${i - 1}`, at }, { name: `pack${i}`, parent: `hinge${i}`, at }];
  }),
  { name: "tail", parent: "hinge4", at: [0, HIGH, TAIL] },
  { name: "rod", parent: "tail", at: [0, 0.564, HUB_ENDS + 0.004] },
  { name: "slide", parent: "tail", at: CURL[0]! },
  ...NEEDLES.map((name, i): Bone => ({ name, parent: i ? NEEDLES[i - 1]! : "slide", at: CURL[i]! })),
  ...PACKS.flatMap((i) => SIDES.flatMap(([side, way]): Bone[] => [
    { name: `thigh${i}${side}`, parent: `pack${i}`, at: onLeg(i, way, HIP) },
    { name: `shin${i}${side}`, parent: `thigh${i}${side}`, at: onLeg(i, way, KNEE) },
  ])),
];

// ---------- Paint ----------

export const C = {
  foil: hex("#8f979f"), foilLight: hex("#c9cfd3"), foilDark: hex("#565e69"), seam: hex("#a9b0b6"), rust: hex("#7d6a58"),
  pill: hex("#ab2a2c"), pillLight: hex("#d8685a"), pillDark: hex("#6d161d"),
  glass: hex("#9db3b5"), glassLight: hex("#dbe6e2"), glassDark: hex("#5b7178"), amberGlass: hex("#97795a"),
  steel: hex("#747c84"), steelLight: hex("#b4bbc0"), steelDark: hex("#3b414b"), ink: hex("#23262e"),
  brown: hex("#74380f"), brownLight: hex("#a85d1e"), brownDark: hex("#371708"), gloss: hex("#f0d3a8"),
  amber: hex("#ffb02e"), amberLight: hex("#ffd274"), amberDeep: hex("#d97a14"), amberDark: hex("#a4530f"),
  cap: hex("#d5d2c6"), capLight: hex("#f0ede2"), capDark: hex("#8f918d"),
  ember: hex("#ff4a22"), hot: hex("#ff8040"), throat: hex("#2a0f08"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const worn = (color: Rgb, a: number, b: number, c: number, much = 0.18): Rgb => scale(color, 1 - much / 2 + dice(a, b, c) * much);

/** A round thing along a line: at each place its middle, the way it goes there, and how thick it is. Side 0 lies on top. */
type Station = readonly [at: Vec3, r: number];
function tube(mesh: PaintMesh, stations: readonly Station[], sides: number, look: (piece: number, side: number, up: number) => Rgb, ends: "both" | "first" | "last" | "none" = "both", id = mesh.freshId()): void {
  const rings = stations.map(([p, r], i): Vec3[] => {
    const [a, b] = [stations[Math.max(0, i - 1)]![0], stations[Math.min(stations.length - 1, i + 1)]![0]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = Math.hypot(...d) || 1;
    const [dx, dy, dz] = d.map((v) => v / long) as [number, number, number];
    // Up, as far as it lies across the line; for a line that stands upright, forwards.
    const steep = Math.abs(dy) > 0.98;
    const [ux0, uy0, uz0] = steep ? [0, 0, 1] : [0, 1, 0];
    const on = ux0 * dx + uy0 * dy + uz0 * dz;
    const u = [ux0 - dx * on, uy0 - dy * on, uz0 - dz * on];
    const size = Math.hypot(...u);
    const [ux, uy, uz] = u.map((v) => v / size) as [number, number, number];
    const [vx, vy, vz] = [dy * uz - dz * uy, dz * ux - dx * uz, dx * uy - dy * ux];
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const t = ((k - 0.5) / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(t) * r, Math.sin(t) * r];
      return [p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s];
    });
  });
  loft(mesh, rings, (piece, side) => ({ color: look(piece, side, Math.cos((side / sides) * Math.PI * 2)), id, map: FINE_STROKES }), ends);
}
const lit = (base: Rgb, light: Rgb, dark: Rgb, up: number, k = 1): Rgb => (up > 0.3 ? blend(base, light, Math.min(1, up * k)) : up < -0.3 ? blend(base, dark, Math.min(1, -up * k)) : base);

// ---------- A pack ----------

/** Rings of a plate with its corners cut, from below upwards. */
const plate = (rows: readonly (readonly [up: number, wide: number, long: number])[], z: number, cut = 0.026): Vec3[][] => rows.map(([y, w, l]) => ([
  [w - cut, l], [w, l - cut], [w, -l + cut], [w - cut, -l], [-w + cut, -l], [-w, -l + cut], [-w, l - cut], [-w + cut, l],
] as const).map(([x, dz]): Vec3 => [x, y, z + dz]));
const DOMES = [[0.068, 0.068], [-0.068, 0.068], [0.068, -0.068], [-0.068, -0.068]] as const;
function disc(mesh: PaintMesh, rows: readonly (readonly [up: number, r: number])[], x: number, z: number, sides: number, look: (row: number, side: number) => Rgb): void {
  const id = mesh.freshId();
  const rings = rows.map(([y, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  }));
  loft(mesh, rings, (row, side) => ({ color: look(row, side), id, map: FINE_STROKES }), "last");
}
/** A red dome: its sides turned away from the moon are darker. */
export function dome(mesh: PaintMesh, x: number, y: number, z: number, seed: number): void {
  disc(mesh, [[y - 0.004, 0.0355], [y + 0.02, 0.0345], [y + 0.0305, 0.025]], x, z, 9, (row, side) => (
    row === 2 ? worn(blend(C.pill, C.pillLight, 0.75), side, seed, 1, 0.16) : row === 1 ? worn(blend(C.pill, C.pillLight, 0.45), side, seed, 2, 0.25) : worn(side > 2 && side < 6 ? blend(C.pill, C.pillDark, 0.7) : C.pill, side, seed, 3, 0.3)
  ));
}
export function pack(mesh: PaintMesh, z: number, seed: number, top: number = HIGH): void {
  const up = top - HIGH;
  const id = mesh.freshId();
  const rows = [[0.534, 0.116, 0.12], [0.546, 0.128, 0.132], [0.564, 0.128, 0.132], [0.57, 0.136, 0.1385], [0.59, 0.136, 0.1385], [0.6, 0.129, 0.132]] as const;
  loft(mesh, plate(rows.map(([y, w, l]) => [y + up, w, l] as const), z), (row, side) => {
    const base = row === 0 ? C.foilDark : row === 2 ? blend(C.foil, C.foilDark, 0.8) : row === 3 ? C.foilLight : row === 4 ? blend(C.foilLight, C.foil, 0.35) : blend(C.foil, C.foilDark, 0.35);
    return { color: worn(base, side, row, seed, 0.24), id, map: FINE_STROKES };
  }, "first");
  // Its top: four fields around the domes, each with a value of its own, as beaten foil has.
  const y = 0.6 + up;
  const [w, l, cut] = [0.129, 0.132, 0.026];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const field = mesh.freshId();
    const at = (x: number, dz: number): Vec3 => [x * sx, y, z + dz * sz];
    const corners = [at(0, 0), at(0, l), at(w - cut, l), at(w, l - cut), at(w, 0)];
    const heart = at(0.068, 0.068);
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length]!;
      const color = worn(blend(C.foil, dice(i, seed, sx + sz * 3) > 0.5 ? C.foilLight : C.foilDark, 0.16 + 0.3 * dice(seed, i, sx * 5 + sz)), i, seed, sx + 2 * sz);
      if (sx * sz > 0) facet(mesh, a, b, heart, { color, id: field, map: FINE_STROKES });
      else facet(mesh, b, a, heart, { color, id: field, map: FINE_STROKES });
    });
  }
  mesh.box(0, y - 0.002, z, 0.014, 0.008, 0.236, { color: worn(C.seam, seed, 1, 1), map: FINE_STROKES });
  mesh.box(0, y - 0.002, z, 0.24, 0.0055, 0.01, { color: worn(blend(C.foil, C.foilDark, 0.4), seed, 2, 1), map: FINE_STROKES });
  DOMES.forEach(([x, dz], i) => {
    disc(mesh, [[y - 0.001, 0.047], [y + 0.006, 0.043]], x, z + dz, 9, (row, side) => worn(row ? blend(C.foil, C.foilDark, 0.55) : C.foilLight, side, seed, i, 0.25));
    dome(mesh, x, y + 0.006, z + dz, seed * 5 + i);
  });
}
function knuckles(mesh: PaintMesh, z: number): void {
  for (const x of [-0.108, 0, 0.108]) {
    const half = x ? 0.024 : 0.05;
    tube(mesh, [[[x - half, HIGH, z], 0.017], [[x + half, HIGH, z], 0.017]], 6, (_, side, up) => worn(lit(C.steel, C.steelLight, C.steelDark, up), side, 1, 1));
  }
}

// ---------- A leg ----------

const on = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Glass: a stripe of light along its whole upper edge, dark below, and near its pack the brown of the bottle in it. */
const glassy = (seed: number, brown = 0) => (piece: number, side: number, up: number): Rgb => {
  if (up > 0.8) return worn(C.glassLight, side, piece, seed, 0.06);
  const color = up > 0.2 ? blend(C.glass, C.glassLight, 0.35) : up > -0.6 ? blend(C.glass, C.glassDark, 0.4) : C.glassDark;
  return worn(up < 0.2 ? blend(color, C.amberGlass, brown) : color, side, piece, seed, 0.1);
};
const metal = (seed: number) => (piece: number, side: number, up: number): Rgb => worn(lit(C.steel, C.steelLight, C.steelDark, up), side, piece, seed, 0.2);
/** Half as thick as the glass of a leg is. */
const BARREL = 0.025;
/** The rod of a plunger, which shows in the glass as a dark core on both sides. */
function core(mesh: PaintMesh, a: Vec3, b: Vec3): void {
  for (const side of [1, -1]) mesh.bar(...([a, b].map(([x, y, z]): Vec3 => [x, y, z + side * (BARREL - 0.0035)]) as [Vec3, Vec3]), 0.0062, { color: C.steelDark, map: FINE_STROKES }, 3);
}
function thigh(mesh: PaintMesh, pack_: number, way: number, seed: number): void {
  const at = (p: Vec3): Vec3 => onLeg(pack_, way, p);
  const [hip, knee] = [at(HIP), at(KNEE)];
  // The collar by which it hangs on its pack.
  tube(mesh, [[at([0.106, 0.506, 0]), 0.027], [on(hip, knee, 0.02), 0.0315], [on(hip, knee, 0.13), 0.031]], 7, metal(seed));
  tube(mesh, [[on(hip, knee, 0.11), BARREL], [on(hip, knee, 0.5), BARREL], [on(hip, knee, 0.93), BARREL]], 7, (piece, side, up) => glassy(seed, piece ? 0.1 : 0.45)(piece, side, up), "none");
  core(mesh, on(hip, knee, 0.2), on(hip, knee, 0.86));
  tube(mesh, [[on(hip, knee, 0.87), 0.0295], [on(hip, knee, 0.95), 0.0295]], 7, metal(seed + 1));
}
function shin(mesh: PaintMesh, pack_: number, way: number, seed: number): void {
  const at = (p: Vec3): Vec3 => onLeg(pack_, way, p);
  const [knee, hub, tip] = [at(KNEE), at(HUB), at(POINT)];
  // The knee is the thumb piece of the next syringe: a flat round disc.
  tube(mesh, [[on(knee, hub, -0.065), 0.022], [on(knee, hub, -0.045), 0.0335], [on(knee, hub, 0.022), 0.0335], [on(knee, hub, 0.042), 0.026]], 7, metal(seed));
  // What it has drawn up lies in the lower half, under the plunger.
  tube(mesh, [[on(knee, hub, 0.03), BARREL], [on(knee, hub, 0.56), BARREL], [on(knee, hub, 0.92), BARREL]], 7, (piece, side, up) => (
    piece === 0 ? glassy(seed, 0.08)(piece, side, up) : blend(glassy(seed)(piece, side, up), C.pillDark, up > 0.8 ? 0.1 : 0.32)
  ), "none");
  core(mesh, on(knee, hub, 0.08), on(knee, hub, 0.52));
  tube(mesh, [[on(knee, hub, 0.52), BARREL + 0.0012], [on(knee, hub, 0.575), BARREL + 0.0012]], 7, (_, side) => worn(C.ink, side, 1, seed), "none");
  for (const k of [0.66, 0.74, 0.82]) print(mesh, on(knee, hub, k), on(knee, hub, k + 0.013), way);
  tube(mesh, [[on(knee, hub, 0.905), 0.0265], [on(knee, hub, 0.945), 0.0265], [on(hub, tip, 0.02), 0.0155], [on(hub, tip, 0.2), 0.0115]], 7, metal(seed + 2));
  tube(mesh, [[on(hub, tip, 0.17), 0.0076], [on(hub, tip, 0.78), 0.0062], [tip, 0.001]], 4, (piece, side, up) => blend(metal(seed + 3)(piece, side, up), C.steelLight, 0.45), "none");
}
/** A measuring mark: ink on the outer half of the glass, from its front to its back. */
function print(mesh: PaintMesh, a: Vec3, b: Vec3, way: number): void {
  const r = BARREL + 0.0007;
  const d = [b[0] - a[0], b[1] - a[1]] as const;
  const long = Math.hypot(...d);
  // Across the barrel, outwards.
  const [ox, oy] = [(-d[1] / long) * way, (d[0] / long) * way];
  const rim = (p: Vec3): Vec3[] => [-1.35, -0.45, 0.45, 1.35].map((t): Vec3 => [p[0] + ox * Math.cos(t) * r, p[1] + oy * Math.cos(t) * r, p[2] + Math.sin(t) * r]);
  const [up, low] = [rim(a), rim(b)];
  const look: Look = { color: C.ink, id: mesh.freshId(), map: FINE_STROKES };
  for (let i = 0; i < 3; i++) {
    const [p, q, r_, s_] = [up[i]!, up[i + 1]!, low[i + 1]!, low[i]!];
    for (const [u, v, w] of [[p, q, r_], [p, r_, s_]] as const) way > 0 ? facet(mesh, u, v, w, look) : facet(mesh, u, w, v, look);
  }
}

// ---------- The head ----------

/** Front, radius. */
const BOTTLE = [[0.14, 0.12], [0.146, 0.138], [0.156, 0.148], [0.185, 0.148], [0.225, 0.148], [0.265, 0.148], [0.305, 0.148], [0.345, 0.148], [0.372, 0.148], [0.415, 0.131], [0.444, 0.102], [0.462, 0.073], [0.484, 0.067]] as const;
/** Its edges, in degrees from its top down to its right side, and up again on the left. One of them is the line on which the liquid stands, 4.5 cm above the axis. */
const EDGES = [12, 21, 36, 56, 72, 92, 113, 135, 158] as const;
const ROUND = [12, ...EDGES.map((v) => -v), ...EDGES.slice(1).reverse()].map((v) => (v * Math.PI) / 180);
/** What the glass is, from the top round to the floor (rows) and from its floor to its neck (pieces): a window of liquid on each flank, framed in dark amber, and one on the brow. All else is brown. */
type Paint = readonly [Rgb, lit: boolean];
function paintOf(piece: number, i: number): Paint {
  const row = Math.min(i, ROUND.length - i);
  const left = i > ROUND.length / 2;
  if (row >= 5 && row <= 7 && piece >= 3 && piece <= 6) {
    return [row === 5 ? blend(C.amber, C.amberLight, 0.35) : row === 6 ? blend(C.amber, C.amberDeep, 0.35) : C.amberDeep, true];
  }
  if (row >= 4 && row <= 8 && piece >= 2 && piece <= 7) return [row === 8 ? blend(C.amberDark, C.brown, 0.4) : C.amberDark, false];
  if (row === 0 && (piece === 8 || piece === 9)) return [piece === 8 ? blend(C.amber, C.amberDeep, 0.5) : C.amberDeep, true];
  if (row <= 2 && piece >= 7 && piece <= 10) return [blend(C.amberDark, C.brown, row * 0.3), false];
  // The night in the glass: one long stroke on his left, a thin one on the other side.
  if (row === 1 && left && piece >= 2 && piece <= 6) return [blend(C.gloss, C.brownLight, 0.35), false];
  if (row === 1 && !left && piece >= 4 && piece <= 6) return [blend(C.brownLight, C.gloss, 0.3), false];
  if (row >= 3 && row <= 5 && (piece === 8 || piece === 9)) return [C.brownDark, false];
  if (piece === 1) return [row <= 5 ? blend(C.brownLight, C.gloss, 0.12) : C.brown, false];
  if (row === 9 || piece === 0) return [blend(C.brown, C.brownDark, 0.75), false];
  if (row >= 6) return [blend(C.brown, C.brownDark, 0.45), false];
  return [blend(C.brown, C.brownLight, row === 0 ? 0.6 : row <= 2 ? 0.4 : 0.1), false];
}
/** The lower corners of the window are cut, so that its edge does not run in stairs: the half of the glass that is dark there. */
const cutOf = (piece: number, i: number): "front" | "back" | null => (Math.min(i, ROUND.length - i) !== 7 ? null : piece === 3 ? "back" : piece === 6 ? "front" : null);
function bottle(glass: PaintMesh, light: PaintMesh): void {
  const count = ROUND.length;
  // From the top towards its right: counter-clockwise as seen from the front.
  const rings = BOTTLE.map(([z, r]) => ROUND.map((a): Vec3 => [Math.sin(a) * r, AXIS + Math.cos(a) * r, z]));
  const [dull, bright] = [glass.freshId(), light.freshId()];
  for (let piece = 0; piece < rings.length - 1; piece++) for (let i = 0; i < count; i++) {
    const [a, b, j] = [rings[piece]!, rings[piece + 1]!, (i + 1) % count];
    const [color, shines] = paintOf(piece, i);
    const look: Look = { color: worn(color, piece, i, 3, shines ? 0.06 : 0.1), id: shines ? bright : dull, map: FINE_STROKES };
    const mesh = shines ? light : glass;
    const cut = cutOf(piece, i);
    if (!cut) {
      facet(mesh, a[i]!, a[j]!, b[j]!, look);
      facet(mesh, a[i]!, b[j]!, b[i]!, look);
      continue;
    }
    const frame: Look = { ...look, color: C.amberDark, id: dull };
    // On its right side the next edge is the lower one, on its left side this one.
    const low = i < count / 2 ? j : i;
    const high = low === j ? i : j;
    const lights = cut === "back" ? [a[high]!, b[low]!, b[high]!] as const : [a[high]!, a[low]!, b[high]!] as const;
    const shades = cut === "back" ? [a[high]!, a[low]!, b[low]!] as const : [a[low]!, b[low]!, b[high]!] as const;
    for (const [into, [p, q, r], how] of [[light, lights, look], [glass, shades, frame]] as const) low === j ? facet(into, p, q, r, how) : facet(into, p, r, q, how);
  }
  // Its floor, behind.
  const back = rings[0]!;
  back.forEach((p, i) => facet(glass, back[(i + 1) % back.length]!, p, [0, AXIS, 0.15], { color: worn(C.brownDark, i, 2, 2), id: dull, map: FINE_STROKES }));
}
function cap(white: PaintMesh, throat: PaintMesh): void {
  const ribs = 24;
  const round = (z: number, r: number, deep = 0): Vec3[] => Array.from({ length: ribs * (deep ? 2 : 1) }, (_, i): Vec3 => {
    const a = -(i / (ribs * (deep ? 2 : 1))) * Math.PI * 2;
    const own = r - (deep && i % 4 > 1 ? deep : 0);
    return [Math.sin(a) * own, AXIS + Math.cos(a) * own, z];
  });
  const id = white.freshId();
  const light = (i: number, count: number): number => Math.cos((i / count) * Math.PI * 2);
  loft(white, [round(0.472, 0.07, 0.004), round(0.476, 0.079, 0.0055), round(0.543, 0.079, 0.0055), round(0.549, 0.074, 0.001)], (piece, i) => ({
    color: worn(blend(i % 4 === 2 ? blend(C.cap, C.capDark, 0.75) : i % 2 ? blend(C.cap, C.capDark, 0.3) : C.cap, light(i, 48) > 0.4 ? C.capLight : C.capDark, piece === 2 ? 0.1 : 0.3), i, piece, 5, 0.1), id, map: FINE_STROKES,
  }), "first");
  // Its rim, and the way in: all of it glows, so that it is seen from the side as well.
  const [outer, rim, lip, deep] = [round(0.549, 0.073), round(0.5555, 0.071), round(0.553, 0.063), round(0.522, 0.055)];
  loft(white, [outer, rim, lip], (_, i) => ({ color: worn(blend(C.cap, C.capLight, light(i, ribs) > 0 ? 0.7 : 0.1), i, 1, 6, 0.1), id: white.freshId(), map: FINE_STROKES }), "none");
  loft(throat, [lip, deep], (_, i) => ({ color: worn(blend(C.ember, C.throat, 0.5), i, 2, 6, 0.1), id: 7, map: FINE_STROKES }), "none");
  deep.forEach((p, i) => facet(throat, p, deep[(i + 1) % ribs]!, [0, AXIS, 0.53], { color: worn(C.ember, i, 1, 1, 0.1), id: 7, map: FINE_STROKES }));
}
function lid(mesh: PaintMesh): void {
  const sides = 14;
  const round = (z: number, r: number): Vec3[] => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = -(i / sides) * Math.PI * 2;
    return [Math.sin(a) * r, AXIS + Math.cos(a) * r, z];
  });
  const id = mesh.freshId();
  loft(mesh, [round(0.5555, 0.0665), round(0.56, 0.0675), round(0.563, 0.06), round(0.5605, 0.049)], (piece, i) => ({ color: worn(piece === 3 ? blend(C.cap, C.capDark, 0.18) : piece === 2 ? blend(C.cap, C.capDark, 0.5) : C.capLight, i, piece, 8, 0.14), id, map: FINE_STROKES }));
  mesh.box(0, LID[1] - 0.003, 0.553, 0.044, 0.013, 0.014, { color: C.capDark, map: FINE_STROKES }, "");
}
/** On the shoulder of the bottle: an ember slit under a brow of dark glass that comes down to the middle. */
function eye(mesh: PaintMesh, brow: PaintMesh, way: number): void {
  // As seen from the front: so far out from the middle of the bottle and up from its axis, and so far before the glass.
  const at = (x: number, y: number, out: number): Vec3 => {
    const r = Math.hypot(x, y);
    const place = (own: number, z: number): Vec3 => [(way * x * own) / r, AXIS + (y * own) / r, z];
    const [z8, r8] = BOTTLE[8]!;
    // Beyond the shoulder it lies on the side of the bottle.
    if (r > r8) return place(r8 + out, z8 - (r - r8));
    const i = [8, 9, 10].find((n) => r >= BOTTLE[n + 1]![1]) ?? 10;
    const [[z0, r0], [z1, r1]] = [BOTTLE[i]!, BOTTLE[i + 1]!];
    return place(r + out * 0.7, z0 + ((r0 - r) / (r0 - r1)) * (z1 - z0) + out * 0.71);
  };
  const [cx, cy] = [0.098, 0.078];
  const look = (color: Rgb, id: number): Look => ({ color, id, map: FINE_STROKES });
  // Counter-clockwise on his left side.
  const fan = (into: PaintMesh, points: readonly (readonly [number, number])[], out: number, color: Rgb): void => {
    const id = into.freshId();
    const heart = at(cx + points.reduce((sum, [x]) => sum + x, 0) / points.length, cy + points.reduce((sum, [, y]) => sum + y, 0) / points.length, out);
    points.forEach(([x, y], i) => {
      const [u, v] = points[(i + 1) % points.length]!;
      const [p, q] = [at(cx + x, cy + y, out), at(cx + u, cy + v, out)];
      if (way > 0) facet(into, p, q, heart, look(color, id));
      else facet(into, q, p, heart, look(color, id));
    });
  };
  const large = (points: readonly (readonly [number, number])[], by: number) => points.map(([x, y]) => [x * by, y * by] as const);
  fan(brow, large([[-0.03, -0.004], [-0.012, -0.018], [0.014, -0.012], [0.032, 0.012], [0.03, 0.028], [-0.002, 0.018]], 1.55), 0.006, C.brownDark);
  fan(mesh, large([[-0.024, -0.004], [-0.009, -0.0125], [0.01, -0.008], [0.025, 0.011], [0.018, 0.017], [-0.002, 0.0105]], 1.4), 0.0105, C.ember);
  fan(mesh, large([[-0.004, -0.0065], [0.006, -0.005], [0.011, 0.003], [0.005, 0.0095], [-0.003, 0.006]], 1.4), 0.0145, C.hot);
  const id = brow.freshId();
  const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, color: Rgb): void => (way > 0 ? brow.quad(p, q, r, s, look(color, id)) : brow.quad(s, r, q, p, look(color, id)));
  const [inner, outer, innerUp, outerUp] = [at(cx - 0.05, cy - 0.002, 0.024), at(cx + 0.04, cy + 0.032, 0.012), at(cx - 0.042, cy + 0.018, 0.003), at(cx + 0.036, cy + 0.05, 0.003)];
  const [innerIn, outerIn] = [at(cx - 0.047, cy - 0.002, 0.002), at(cx + 0.039, cy + 0.028, 0.002)];
  quad(inner, outer, outerUp, innerUp, C.brownLight);
  quad(innerIn, outerIn, outer, inner, C.brownDark);
}

// ---------- The tail ----------

function hub(mesh: PaintMesh): void {
  tube(mesh, [[[0, HIGH, TAIL + 0.012], 0.024], [[0, HIGH, TAIL - 0.008], 0.024]], 8, metal(41));
  tube(mesh, [[[0, HIGH, TAIL - 0.004], 0.0185], [[0, 0.562, TAIL - 0.043], 0.0185]], 8, glassy(42), "none");
  tube(mesh, [[[0, 0.562, TAIL - 0.041], 0.0215], [[0, 0.563, TAIL - 0.053], 0.0215], [[0, 0.564, HUB_ENDS], 0.0125]], 8, metal(43));
}
/** Points of the needle in between its joints, on a smooth bow. */
function bow(i: number, k: number): Vec3 {
  const p = (n: number): Vec3 => CURL[Math.max(0, Math.min(CURL.length - 1, n))]!;
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return [0, 1, 2].map((n) => 0.5 * (2 * b[n]! + (c[n]! - a[n]!) * k + (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - d[n]!) * k * k + (3 * b[n]! - a[n]! - 3 * c[n]! + d[n]!) * k ** 3)) as unknown as Vec3;
}
const THICK = [0.0105, 0.0088, 0.0074, 0.0052, 0.0006] as const;

export function blisterParts(): Part[] {
  const parts: Part[] = [];
  const part = (bone: string, build: (mesh: PaintMesh) => void, more: Partial<Part> = {}): void => {
    const mesh = new PaintMesh();
    build(mesh);
    parts.push({ bone, mesh, ...more });
  };
  for (const i of PACKS) {
    part(`pack${i}`, (mesh) => {
      pack(mesh, middleOf(i), i + 1);
      if (i > 0) knuckles(mesh, middleOf(i) + LINK / 2);
    });
    for (const [side, way] of SIDES) {
      part(`thigh${i}${side}`, (mesh) => thigh(mesh, i, way, i * 7 + way));
      part(`shin${i}${side}`, (mesh) => shin(mesh, i, way, i * 11 + way));
    }
  }
  const [glass, light, white, throat, eyes] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  bottle(glass, light);
  cap(white, throat);
  for (const [, way] of SIDES) eye(eyes, glass, way);
  parts.push({ bone: "head", mesh: glass }, { bone: "head", lit: "weak", mesh: light }, { bone: "head", mesh: white }, { bone: "head", lit: "threat", mesh: throat }, { bone: "head", lit: "threat", mesh: eyes });
  part("lid", lid);
  part("tail", hub);
  part("rod", (mesh) => tube(mesh, [[[0, 0.564, HUB_ENDS + 0.004], 0.0095], [[0, 0.564, HUB_ENDS + 0.004 - STUB], 0.0095]], 6, metal(44)));
  NEEDLES.forEach((name, i) => {
    const [from, to] = [THICK[i]!, THICK[i + 1]!];
    const end = CURL[i + 1]!;
    const next = NEEDLES[i + 1];
    part(name, (mesh) => tube(mesh, [[bow(i, 0), from], [bow(i, 0.5), (from + to) / 2], [bow(i, 1), to]], 6, metal(45 + i), i === 0 ? "first" : "none"), {
      // Both sides of a joint go the same way, so that the needle bends without a gap.
      bend: (p) => ({ bone: next && p[2] !== undefined && Math.hypot(p[1] - end[1], p[2] - end[2]) < 0.0106 ? next : i > 0 && Math.hypot(p[1] - CURL[i]![1], p[2] - CURL[i]![2]) < 0.0106 ? NEEDLES[i - 1]! : name, share: 0.5 }),
      ...(i === 3 && { lit: "plain" }),
    });
  });
  // The last of the needle glows when it is about to sting.
  part("needleD", (mesh) => tube(mesh, [[bow(3, 0.35), 0.0062], [bow(3, 0.7), 0.0046], [TIP, 0.0012]], 4, () => C.ember, "both"), { lit: "threat" });
  return parts;
}
