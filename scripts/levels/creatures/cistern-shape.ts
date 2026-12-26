import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";

/** The Cistern's bones and shape. The numbers are in docs/campaign/reference/views/nightmare-cistern/parts.json. */

/**
 * Its legs, a quarter turn apart: front left, front right, back left, back right. As modelled they stand a little turned
 * about the middle, because only so does every flat view show two feet near and two feet far; it stands straight in its acts.
 */
export const LEGS = ["FL", "FR", "BL", "BR"] as const;
export type Leg = (typeof LEGS)[number];
const quarter: Readonly<Record<Leg, (x: number, z: number) => readonly [number, number]>> = {
  FL: (x, z) => [x, z], FR: (x, z) => [-z, x], BL: (x, z) => [z, -x], BR: (x, z) => [-x, -z],
};
const onLeg = (leg: Leg, [x, y, z]: Vec3): Vec3 => {
  const [a, b] = quarter[leg](x, z);
  return [a, y, b];
};
const [HIP, KNEE, ANKLE] = [[0.8, 2.33, 1.08], [1.6, 1.55, 2.207], [1.85, 0.16, 2.5]] as const satisfies readonly Vec3[];
export const hipOf = (leg: Leg): Vec3 => onLeg(leg, HIP);
export const ankleOf = (leg: Leg): Vec3 => onLeg(leg, ANKLE);
const long = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The whole leg, almost straight. */
export const LEG = (long(HIP, KNEE) + long(KNEE, ANKLE)) * 0.985;

/** The joints of a pipe on its left: flange, elbow, collar; where the water leaves it, and which way it looks there. */
export const SHOULDER: Vec3 = [1.257, 3.91, 0];
export const ELBOW: Vec3 = [2.07, 3.89, 0];
export const COLLAR: Vec3 = [2.08, 3.4, 0];
export const NOZZLE: Vec3 = [2.08, 2.9, 0.33];
export const SPOUTS: Vec3 = norm([0, -0.72, 0.7]);
/** The middle of the round hatch, and of the crack in its belly. */
export const HATCH: Vec3 = [0, 3.57, 1.3];
export const CRACK: Vec3 = [0.1, 2.14, 0.98];
/** Where the broken piece of the lower rail still holds on, and the rivet from which a patch of the tank hangs. */
const LOOSE_RAIL: Vec3 = [Math.sin((5 / 16) * Math.PI * 2) * 1.603, 2.87, Math.cos((5 / 16) * Math.PI * 2) * 1.603];
const LOOSE_PATCH: Vec3 = [-1.285, 4.04, 0.1];
export const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

/** Where its wall tears open at each mark on its bar: the side of the tank, and the middle of the hole. */
export const TORN = ([[11, 3.98, 0.08], [1, 3.86, -0.08]] as const).map(([side, up, aside]) => {
  const a = (side / 12) * Math.PI * 2;
  const out: Vec3 = [Math.sin(a), 0, Math.cos(a)];
  return { side, out, at: [out[0] * 1.257 + out[2] * aside, up, out[2] * 1.257 - out[0] * aside] as Vec3 };
}) as unknown as readonly [Torn, Torn];
/** Two steel hoops hold its barrel together, each drawn tight by a clasp: how high it lies, and where round it its clasp sits, from straight ahead towards its left. */
export const HOOPS = { upper: { up: 4.13, turn: 0.72 }, lower: { up: 3.1, turn: -0.72 } } as const;
export type Hoop = keyof typeof HOOPS;
const CLASP_OUT = 1.42;
/** The middle of a clasp. */
export const claspOf = (hoop: Hoop): Vec3 => [Math.sin(HOOPS[hoop].turn) * CLASP_OUT, HOOPS[hoop].up, Math.cos(HOOPS[hoop].turn) * CLASP_OUT];
interface Torn {
  side: number;
  out: Vec3;
  at: Vec3;
}

export const BONES: readonly Bone[] = [
  { name: "all", at: [0, 0, 0] },
  { name: "base", parent: "all", at: [0, 2.32, 0] },
  { name: "gape", parent: "base", at: CRACK },
  { name: "lips", parent: "base", at: CRACK },
  { name: "halo", parent: "base", at: CRACK },
  { name: "vein1", parent: "base", at: CRACK },
  { name: "vein2", parent: "base", at: CRACK },
  { name: "tank", parent: "base", at: [0, 2.6, 0] },
  { name: "rail", parent: "tank", at: [0, 2.64, 0] },
  { name: "hang", parent: "rail", at: LOOSE_RAIL },
  { name: "patch", parent: "tank", at: LOOSE_PATCH },
  { name: "piece-upper", parent: "tank", at: claspOf("upper") },
  { name: "piece-lower", parent: "tank", at: claspOf("lower") },
  { name: "torn1", parent: "tank", at: TORN[0].at },
  { name: "torn2", parent: "tank", at: TORN[1].at },
  { name: "lid", parent: "tank", at: [0, 4.38, 0] },
  { name: "hatch", parent: "tank", at: [0.44, 3.57, 1.29] },
  { name: "eye", parent: "hatch", at: [0, 3.57, 1.33] },
  ...(["L", "R"] as const).flatMap((side): Bone[] => {
    const at = (p: Vec3): Vec3 => (side === "L" ? p : mirror(p));
    return [
      { name: `arm${side}`, parent: "tank", at: at(SHOULDER) },
      { name: `wheel${side}`, parent: `arm${side}`, at: at([1.607, 4.17, 0]) },
      { name: `fore${side}`, parent: `arm${side}`, at: at(ELBOW) },
      { name: `nose${side}`, parent: `fore${side}`, at: at(COLLAR) },
    ];
  }),
  ...LEGS.flatMap((leg): Bone[] => [
    { name: `thigh${leg}`, parent: "base", at: hipOf(leg) },
    { name: `shin${leg}`, parent: `thigh${leg}`, at: onLeg(leg, KNEE) },
    { name: `foot${leg}`, parent: `shin${leg}`, at: ankleOf(leg) },
  ]),
];

// ---------- Paint ----------

/** Lighter than on the sheet, where the page is white: it walks at night. */
const C = {
  brown: hex("#7b5342"), rust: hex("#b45c30"), grey: hex("#97877c"), dark: hex("#4a322d"), deep: hex("#2a1b1e"), bowl: hex("#5c403a"), bruise: hex("#4b4350"),
  roof: hex("#845f4b"), roofLit: hex("#a58468"), deck: hex("#6a4938"), rail: hex("#7a6056"), iron: hex("#6d4636"), ironLit: hex("#936049"), steel: hex("#968b80"), steelDark: hex("#665b58"),
  wheel: hex("#a3303a"), black: hex("#120c12"), ember: hex("#f02c0e"), hot: hex("#ff4a1c"), amber: hex("#ff7208"), core: hex("#ff9418"), burnt: hex("#241113"), spark: hex("#ff7a48"), glint: hex("#ffd9c4"), blaze: hex("#ffb02e"), rusty: hex("#a4522b"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** Lighter and darker facets of one colour, some of them leaning to another, as a painter lays them. */
const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.35): Paint => (r, i) => {
  const [a, b] = [dice(r, i, seed), dice(i, r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.7 : b * 0.25), 0.74 + a * 0.5) };
};

// ---------- Forms ----------

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);
/** Two ways across a direction, so that u, v and d are a right hand. */
const across = (d: Vec3, hint: Vec3): readonly [Vec3, Vec3] => {
  const v = norm(cross(d, hint));
  return [norm(cross(v, d)), v];
};
const UP: Vec3 = [0, 1, 0];

/** Rounds of `sides` corners along an axis: [metres along it, radius]. */
function drum(mesh: PaintMesh, from: Vec3, axis: Vec3, rows: readonly (readonly [number, number])[], sides: number, look: Paint | Look, ends: "both" | "none" | "first" | "last" = "both"): void {
  const d = norm(axis);
  const [u, v] = across(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0] : UP);
  loft(mesh, rows.map(([at, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return add(add(add(from, d, at), u, Math.cos(a) * r), v, Math.sin(a) * r);
  })), look, ends);
}
/** A pipe through several places, each with its radius. */
function pipe(mesh: PaintMesh, places: readonly (readonly [Vec3, number])[], sides: number, look: Paint, ends: "both" | "none" | "first" | "last" = "none", hint: Vec3 = [0, 0, 1]): void {
  loft(mesh, places.map(([p, r], i) => {
    const d = norm(sub(places[Math.min(i + 1, places.length - 1)]![0], places[Math.max(i - 1, 0)]![0]));
    const [u, v] = across(d, hint);
    return Array.from({ length: sides }, (_, n): Vec3 => {
      const a = ((n + 0.5) / sides) * Math.PI * 2;
      return add(add(p, u, Math.cos(a) * r), v, Math.sin(a) * r);
    });
  }), look, ends);
}
/** A square bar without ends. */
function beam(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, look: Look, hint: Vec3 = UP, thick = wide): void {
  const d = norm(sub(b, a));
  const [u, v] = across(d, Math.abs(d[0] * hint[0] + d[1] * hint[1] + d[2] * hint[2]) > 0.95 ? [1, 0, 0] : hint);
  const ring = (p: Vec3): Vec3[] => ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([k, l]) => add(add(p, u, (k * thick) / 2), v, (l * wide) / 2));
  const [p, q] = [ring(a), ring(b)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const own = { ...look, color: scale(look.color, [1.12, 1, 0.78, 0.95][i]!) };
    facet(mesh, p[i]!, p[j]!, q[j]!, own);
    facet(mesh, p[i]!, q[j]!, q[i]!, own);
  }
}
/** A block along two ways of its own. */
function block(mesh: PaintMesh, at: Vec3, x: Vec3, y: Vec3, z: Vec3, look: Paint | Look, taper = 1): void {
  const ring = (k: number, t: number): Vec3[] => ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([a, b]) => add(add(add(at, y, k), x, a * t), z, b * t));
  loft(mesh, [ring(-1, 1), ring(1, taper)], look);
}
/** The head of a rivet: a small cut stone. */
function rivet(mesh: PaintMesh, at: Vec3, out: Vec3, r: number, look: Look): void {
  const [u, v] = across(out, Math.abs(out[1]) > 0.8 ? [1, 0, 0] : UP);
  const top = add(at, out, r * 0.7);
  const rim = [0, 1, 2, 3, 4].map((i) => add(add(at, u, Math.cos((i / 5) * Math.PI * 2) * r), v, Math.sin((i / 5) * Math.PI * 2) * r));
  rim.forEach((p, i) => facet(mesh, p, rim[(i + 1) % 5]!, top, { ...look, color: scale(look.color, [1.25, 0.9, 0.65, 0.75, 1.1][i]!) }));
}

/** A flat pane whose corners each have their own colour: the rust runs down it. */
function pane(mesh: PaintMesh, corners: readonly [Vec3, Vec3, Vec3, Vec3], colors: readonly [Rgb, Rgb, Rgb, Rgb]): void {
  const n = norm(cross(sub(corners[1], corners[0]), sub(corners[2], corners[0])));
  for (const i of [0, 1, 2, 0, 2, 3]) mesh.vertex(corners[i]!, n, { color: colors[i]! });
}

// ---------- Tank and belly: twelve sides, a flat one in front ----------

const SIDES = 12;
/** A corner of a twelve-sided ring whose flat sides are `apothem` from the middle. */
const corner = (i: number, apothem: number, up: number): Vec3 => {
  const a = ((i - 0.5) / SIDES) * Math.PI * 2;
  const r = apothem / Math.cos(Math.PI / SIDES);
  return [Math.sin(a) * r, up, Math.cos(a) * r];
};
const outOf = (i: number): Vec3 => [Math.sin((i / SIDES) * Math.PI * 2), 0, Math.cos((i / SIDES) * Math.PI * 2)];
const mid = (a: Vec3, b: Vec3, k: number): Vec3 => add(a, sub(b, a), k);
const WALL = 1.257;

/** Up and apothem of the belly, lowest first. */
const BELLY = [[1.707, 0], [1.75, 0.26], [1.85, 0.585], [2.0, 0.83], [2.18, 1.0], [2.38, 1.12], [2.6, 1.19]] as const;
const bellyAt = (height: number): number => {
  const up = Math.max(1.71, Math.min(2.6, height));
  const i = Math.max(1, BELLY.findIndex(([y]) => y >= up));
  const [[y0, r0], [y1, r1]] = [BELLY[i - 1]!, BELLY[i]!];
  return r0 + ((r1 - r0) * (up - y0)) / (y1 - y0);
};
/** The point of the belly's front at a height and so far aside, `off` its skin. */
const onBelly = (x: number, up: number, off: number): Vec3 => {
  const r = bellyAt(up);
  let [z, side] = [Infinity, 0];
  for (const i of [-2, -1, 0, 1, 2]) {
    const a = (i / SIDES) * Math.PI * 2;
    const here = (r - x * Math.sin(a)) / Math.cos(a);
    if (here < z) [z, side] = [here, i];
  }
  const slope = (bellyAt(Math.min(2.59, up + 0.03)) - bellyAt(Math.max(1.71, up - 0.03))) / 0.06;
  return add([x, up, z], norm(add(outOf(side), [0, -slope, 0])), off);
};

/** The upright straps lie over the joints of the plates, on every second side, off its middle. */
const strapAt = (side: number): number => ((side - 1) % 4 ? -0.17 : 0.17);
const SEAM = 3.44;
function wall(mesh: PaintMesh): void {
  const ups = [2.62, 2.9, SEAM, 3.95, 4.4];
  const half = WALL * Math.tan(Math.PI / SIDES);
  /** One quiet tone to a plate, which goes round a corner and ends under the next strap; a little rustier at its foot, a little darker under the eaves. */
  const tone = (plate: number, row: number, corner: number): Rgb => {
    const above = row > 1 ? 1 : 0;
    const [a, b, c] = [dice(plate, above, 5), dice(plate, above, 6), dice(plate, above, 8)];
    const wet = [0.4, 0.14, 0.26, 0.05, 0.16][row + (corner > 1 ? 1 : 0)]! * (0.5 + b);
    return scale(blend(blend(C.brown, C.grey, a * 0.25), C.rust, wet), 0.9 + c * 0.15);
  };
  for (let i = 0; i < SIDES; i++) {
    const out = outOf(i);
    const along: Vec3 = [out[2], 0, -out[0]];
    const at = (k: number, up: number): Vec3 => add(add([0, up, 0], out, WALL), along, k);
    const cuts = i % 2 ? [-half, strapAt(i), half] : [-half, half];
    for (let n = 0; n < cuts.length - 1; n++) {
      const plate = i % 2 ? ((i + (n ? 1 : -1)) / 2 + 6) % 6 : i / 2;
      for (let row = 0; row < ups.length - 1; row++) {
        const own = (corner: number): Rgb => tone(plate, row, corner);
        pane(mesh, [at(cuts[n]!, ups[row]!), at(cuts[n + 1]!, ups[row]!), at(cuts[n + 1]!, ups[row + 1]!), at(cuts[n]!, ups[row + 1]!)], [own(0), own(1), own(2), own(3)]);
      }
    }
  }
}

/** Rust and wet that ran down from the eaves, the seam and the hatch: narrow tongues that end in a point. */
function tears(mesh: PaintMesh): void {
  const tongue = (i: number, k: number, top: number, long: number, wide: number, color: Rgb): void => {
    const out = outOf(i);
    const along: Vec3 = [out[2], 0, -out[0]];
    const at = (side: number, up: number): Vec3 => add(add([0, up, 0], out, WALL + 0.009), along, k + side);
    // It loses its colour on the way down, and wanders a little.
    const [low, faint] = [Math.max(2.69, top - long), blend(color, C.brown, 0.75)];
    const [bend, sway] = [top - (top - low) * 0.55, (dice(i, k * 9, 1) - 0.5) * wide * 0.5];
    pane(mesh, [at(sway - wide * 0.4, bend), at(sway + wide * 0.34, bend), at(wide * 0.5, top), at(-wide * 0.5, top)], [blend(color, faint, 0.5), blend(color, faint, 0.5), color, color]);
    pane(mesh, [at(sway - wide * 0.14, low), at(sway + wide * 0.16, low), at(sway + wide * 0.34, bend), at(sway - wide * 0.4, bend)], [faint, faint, blend(color, faint, 0.5), blend(color, faint, 0.5)]);
  };
  for (let i = 0; i < SIDES; i++) {
    for (let n = 0; n < 1 + Math.round(dice(i, 4, 64)); n++) {
      const [a, b, c] = [dice(i, n, 61), dice(n, i, 62), dice(i, n, 63)];
      const k = (n ? 0.2 : -0.2) + (a - 0.5) * 0.16;
      if (i === 0 && Math.abs(k) < 0.2) continue;
      tongue(i, k, (i + n) % 2 ? 4.355 : SEAM - 0.035, 0.2 + b * 0.25, 0.07 + c * 0.08, scale(blend([C.rusty, C.dark][Math.round(c)]!, C.brown, 0.45), 0.9 + a * 0.15));
    }
  }
  for (const [k, long, wide] of [[-0.13, 0.4, 0.09], [0.15, 0.3, 0.07]] as const) tongue(0, k, 3.2, long, wide, scale(blend(C.rusty, C.brown, 0.4), 0.85));
}

/** The straps over the joints between its plates, and their rivets. */
function straps(mesh: PaintMesh): void {
  const strap = facets(blend(C.dark, C.brown, 0.3), 11, C.rust, 0.2);
  const bolt = (at: Vec3, out: Vec3): void => rivet(mesh, at, out, 0.04, { color: blend(C.steel, C.brown, 0.25) });
  for (let i = 1; i < SIDES; i += 2) {
    const out = outOf(i);
    const along: Vec3 = [out[2], 0, -out[0]];
    const at = (k: number, up: number, off = 0.01): Vec3 => add(add([0, up, 0], out, WALL + off), along, k);
    const k = strapAt(i);
    const plate = (x0: number, x1: number, y0: number, y1: number, n: number): void => {
      const look = strap(n, i);
      const corners: [Vec3, Vec3, Vec3, Vec3] = [at(x0, y0, 0.018), at(x1, y0, 0.018), at(x1, y1, 0.018), at(x0, y1, 0.018)];
      pane(mesh, corners, [scale(look.color, 1.1), look.color, scale(look.color, 1.25), look.color]);
      const back = [at(x0, y0, 0), at(x1, y0, 0), at(x1, y1, 0), at(x0, y1, 0)] as const;
      for (let e = 0; e < 4; e++) {
        const f = (e + 1) % 4;
        pane(mesh, [corners[f]!, corners[e]!, back[e]!, back[f]!], [C.deep, C.deep, C.deep, C.deep]);
      }
    };
    plate(k - 0.05, k + 0.05, 2.7, 4.36, 0);
    // A row of rivets on either plate, close to the strap.
    for (let n = 0; n < 8; n++) for (const side of [-0.1, 0.1]) if (Math.abs(2.86 + n * 0.2 - SEAM) > 0.05) bolt(at(k + side, 2.86 + n * 0.2, 0.002), out);
  }
  // The seam that runs round it, except where the hatch sits.
  for (let i = 1; i < SIDES; i++) {
    const out = outOf(i);
    const [a, b] = [corner(i, WALL + 0.02, SEAM), corner(i + 1, WALL + 0.02, SEAM)];
    beam(mesh, a, b, 0.07, strap(2, i), UP, 0.035);
    for (const k of [0.17, 0.5, 0.83]) for (const up of [-0.085, 0.085]) bolt(add(add(mid(a, b, k), out, -0.018), UP, up), out);
  }
}

/** A patch, put on badly: all but one of its rivets are gone, and it claps. */
function patchOf(mesh: PaintMesh, under: PaintMesh): void {
  const out = outOf(9);
  const along: Vec3 = [out[2], 0, -out[0]];
  block(mesh, add(add([0, 3.88, 0], out, WALL + 0.024), along, 0.03), add([0, 0, 0], add(along, UP, 0.12), 0.24), add([0, 0, 0], add(UP, along, -0.12), 0.18), add([0, 0, 0], out, 0.014), (r, i) => ({ color: scale(r ? C.rusty : C.grey, 0.85 + dice(r, i, 5) * 0.3) }));
  rivet(mesh, add(add([0, 4.02, 0], out, WALL + 0.036), along, 0.18), out, 0.028, { color: C.dark });
  // What it was to cover: a hole eaten by rust.
  const rim = Array.from({ length: 7 }, (_, i): Vec3 => add(add([0, 3.87 + Math.sin((i / 7) * Math.PI * 2) * (0.1 + 0.04 * dice(i, 2, 2)), 0], out, WALL + 0.008), along, 0.03 - Math.cos((i / 7) * Math.PI * 2) * (0.12 + 0.05 * dice(i, 1, 2))));
  const middle = add(add([0, 3.87, 0], out, WALL + 0.008), along, 0.03);
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 7]!;
    const n = cross(sub(q, p), sub(middle, p));
    if (n[0] * out[0] + n[2] * out[2] > 0) facet(under, p, q, middle, { color: C.black });
    else facet(under, q, p, middle, { color: C.black });
  });
}

/** What tears open at a mark on its bar: a ragged black hole, a glint of red water low in it, plates bent outwards round it, and the wet below. */
function tornOpen(n: 0 | 1): Part[] {
  const [iron, water] = [new PaintMesh(), new PaintMesh()];
  const { out, at: middle } = TORN[n];
  const along: Vec3 = [out[2], 0, -out[0]];
  const on = (aside: number, up: number, off: number): Vec3 => add(add(add(middle, along, aside), UP, up), out, off);
  const both = (p: Vec3, q: Vec3, o: Vec3, front: Rgb, back: Rgb): void => {
    facet(iron, p, q, o, { color: front });
    facet(iron, p, o, q, { color: back });
  };
  // Torn along a slant, wide above and narrow below; the second one is its mirror, and longer.
  const rim = ([[-0.1, 0.33], [0.03, 0.2], [0.17, 0.3], [0.16, 0.12], [0.25, 0.03], [0.12, -0.07], [0.13, -0.24], [0.02, -0.17], [-0.05, -0.35], [-0.11, -0.13], [-0.22, -0.09], [-0.17, 0.06], [-0.26, 0.19], [-0.13, 0.2]] as const)
    .map(([x, y]): readonly [number, number] => (n ? [-x, y * 1.15 - 0.02] : [x, y]));
  if (n) rim.reverse();
  const count = rim.length;
  const flat = (mesh: PaintMesh, k: number, off: number, color: (i: number) => Rgb): void => rim.forEach(([x, y], i) => {
    const [x1, y1] = rim[(i + 1) % count]!;
    facet(mesh, on(x1 * k, y1 * k, off), on(x * k, y * k, off), on(0, 0, off), { color: color(i) });
  });
  flat(iron, 1.16, 0.03, () => C.burnt);
  flat(iron, 1, 0.034, () => C.black);
  // The water stands low in it: a sliver, so that nobody takes the hole for another eye.
  const shine = (x: number, y: number): Vec3 => on(n ? -x : x, y, 0.038);
  for (const [x0, y0, x1, y1] of [[-0.09, -0.13, 0.02, -0.11], [0.02, -0.11, 0.1, -0.13]] as const) {
    const corners = [shine(x0, y0 - 0.035), shine(x1, y1 - 0.035), shine(x1, y1), shine(x0, y0)] as const;
    pane(water, n ? [corners[1], corners[0], corners[3], corners[2]] : [...corners], [scale(C.ember, 0.35), scale(C.ember, 0.35), scale(C.ember, 0.75), scale(C.ember, 0.75)]);
  }
  // The torn plate: tongues of iron that stand out from its rim.
  rim.forEach(([x, y], i) => {
    if (dice(i, n, 103) < 0.3) return;
    const [x1, y1] = rim[(i + 1) % count]!;
    const [mx, my] = [(x + x1) / 2, (y + y1) / 2];
    const long = 1.35 + 0.6 * dice(i, n, 104);
    both(on(x1, y1, 0.03), on(x, y, 0.03), on(mx * long + 0.04 * (dice(i, n, 107) - 0.5), my * long, 0.1 + 0.14 * dice(i, n, 105)), scale(blend(C.steel, C.brown, 0.35), 0.85 + 0.3 * dice(i, n, 106)), scale(C.rust, 0.6));
  });
  // Dark and wet below it, down to the walkway.
  const low = 2.7 - middle[1];
  for (const [k, wide, long] of [[-0.09, 0.09, 0.8], [0.03, 0.12, 1], [0.14, 0.07, 0.65]] as const) {
    const [top, wet] = [scale(C.dark, 0.6), blend(C.dark, C.bruise, 0.6)];
    pane(iron, [on(k - wide * 0.35, low * long, 0.024), on(k + wide * 0.35, low * long, 0.024), on(k + wide, -0.2, 0.024), on(k - wide, -0.2, 0.024)], [wet, wet, top, top]);
  }
  return [{ bone: `torn${n + 1}`, mesh: stowed(iron, middle, out) }, { bone: `torn${n + 1}`, lit: "threat", mesh: stowed(water, middle, out) }];
}

/** A hoop round the barrel with its clasp: jaws of steel, and between them the glowing bolt that takes all the strain. */
function hoopOf(name: Hoop): Part[] {
  const [iron, bolt] = [new PaintMesh(), new PaintMesh()];
  const { up, turn } = HOOPS[name];
  const steel = facets(C.steel, name === "upper" ? 111 : 112, C.steelDark, 0.4);
  const half = 0.062;
  const ring = (off: number, high: number): Vec3[] => Array.from({ length: SIDES }, (_, i) => corner(i, WALL + off, up + high));
  loft(iron, [ring(0.012, -half), ring(0.052, -half), ring(0.058, 0), ring(0.052, half), ring(0.012, half)], (r, i) => (r === 0 ? { color: C.deep } : steel(r, i)), "none");
  const at = claspOf(name);
  const out: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
  const along: Vec3 = [out[2], 0, -out[0]];
  const on = (aside: number, high: number, off: number): Vec3 => add(add(add(at, along, aside * 1.22), UP, high * 1.22), out, off);
  const grip = facets(C.steelDark, 113, C.steel, 0.5);
  // The plate under it, and two jaws that the bolt draws together.
  block(iron, on(0, 0, -0.1), add([0, 0, 0], along, 0.33), [0, 0.16, 0], add([0, 0, 0], out, 0.035), grip, 0.94);
  for (const s of [-1, 1]) {
    block(iron, on(s * 0.215, 0, 0), add([0, 0, 0], along, 0.067), [0, 0.232, 0], add([0, 0, 0], out, 0.115), steel, 0.86);
    for (const high of [-0.12, 0.12]) rivet(iron, on(s * 0.215, high, 0.11), out, 0.04, { color: C.steel });
  }
  // Its lever, thrown shut over the middle.
  block(iron, on(0, 0.175, 0.03), add([0, 0, 0], along, 0.205), [0, 0.026, 0], add([0, 0, 0], out, 0.05), steel, 0.9);
  drum(bolt, on(-0.17, 0, 0.02), along, [[0, 0.1], [0.06, 0.15], [0.207, 0.17], [0.354, 0.15], [0.414, 0.1]], 8, (r, i) => ({ color: blend(C.amber, C.blaze, 0.35 + 0.5 * dice(r, i, 114)) }));
  return [{ bone: `piece-${name}`, mesh: iron }, { bone: `piece-${name}`, lit: "weak", mesh: bolt }];
}

function deck(mesh: PaintMesh): void {
  const round = (r: number, up: number): Vec3[] => Array.from({ length: 16 }, (_, i): Vec3 => [Math.sin((i / 16) * Math.PI * 2) * r, up, Math.cos((i / 16) * Math.PI * 2) * r]);
  const look = facets(C.deck, 21, C.rust, 0.35);
  loft(mesh, [round(1.05, 2.575), round(1.6, 2.575), round(1.629, 2.6), round(1.629, 2.67), round(1.1, 2.675)], (r, i) => (r === 0 ? { color: scale(C.dark, 0.7 + dice(i, 1, 2) * 0.3) } : look(r, i)), "none");
  // Struts under it, as many as it has posts.
  for (let i = 0; i < 16; i += 2) {
    const a = ((i + 1) / 16) * Math.PI * 2;
    const at = (r: number, up: number): Vec3 => [Math.sin(a) * r, up, Math.cos(a) * r];
    beam(mesh, at(1.0, 2.36), at(1.5, 2.58), 0.05, { color: C.dark });
  }
  // Bolts along its edge, and rust that hangs from it in drops.
  for (let i = 0; i < 16; i++) {
    for (const k of [0.25, 0.75]) {
      const a = ((i + 0.5) / 16) * Math.PI * 2;
      const [p, q] = [round(1.629, 2.635)[i]!, round(1.629, 2.635)[(i + 1) % 16]!];
      rivet(mesh, mid(p, q, k), [Math.sin(a), 0, Math.cos(a)], 0.02, { color: C.steelDark });
      if (dice(i, k * 8, 14) < 0.35) continue;
      const [l, r] = [round(1.618, 2.602)[i]!, round(1.618, 2.602)[(i + 1) % 16]!];
      const at = k + (dice(i, k * 4, 12) - 0.5) * 0.3;
      const long = 0.05 + 0.09 * dice(i, k * 4, 13);
      const [c, d, tip] = [mid(l, r, at - 0.05), mid(l, r, at + 0.05), add(mid(l, r, at), UP, -long)];
      facet(mesh, c, tip, d, { color: C.rusty });
      facet(mesh, d, tip, c, { color: C.dark });
    }
  }
}
function railing(mesh: PaintMesh, hanging: PaintMesh): void {
  const look = { color: C.rail };
  // Bent by storms: how high each post still is, and how far it leans out.
  const bent = [2.99, 3.06, 3.05, 3.03, 3.06, 3.04, 3.06, 3.0, 2.985, 3.06, 3.05, 3.02, 3.06, 3.05, 3.04, 3.06];
  const at = (i: number, k: number, out = 0): Vec3 => {
    const a = (i / 16) * Math.PI * 2;
    const r = 1.585 + 0.035 * k + out;
    return [Math.sin(a) * r, 2.66 + (bent[i % 16]! - 2.66) * k, Math.cos(a) * r];
  };
  for (let i = 0; i < 16; i++) {
    beam(mesh, at(i, 0), at(i, 1), 0.032, look, at(i, 0));
    beam(mesh, at(i, 1), at(i + 1, 1), 0.036, { color: scale(C.rail, 0.85 + dice(i, 3, 3) * 0.4) });
    // The lower rail is gone in one place.
    if (i !== 5) beam(mesh, at(i, 0.52), at(i + 1, 0.5), 0.024, { color: scale(C.rail, 0.75) });
  }
  // Its end still hangs on the post, and swings.
  const [held, middle, end] = [LOOSE_RAIL, add(mid(at(5, 0.5), at(6, 0.5), 0.45), UP, -0.07), add(mid(at(5, 0.5), at(6, 0.5), 0.86), UP, -0.17)];
  beam(hanging, held, middle, 0.026, { color: C.rail });
  beam(hanging, middle, end, 0.026, { color: C.rusty });
}

function roof(mesh: PaintMesh, glow: PaintMesh, inside: PaintMesh): void {
  const ring = (r: number, up: number): Vec3[] => Array.from({ length: SIDES }, (_, i) => corner(i, r, up));
  const rows: readonly (readonly [number, number])[] = [[1.1, 4.4], [1.36, 4.36], [1.392, 4.375], [1.392, 4.435], [0.95, 4.655], [0.52, 4.86], [0.1, 5.065]];
  const lit = facets(C.roof, 31, C.rust, 0.25);
  loft(mesh, rows.map(([r, up]) => ring(r, up)), (r, i) => {
    if (r === 0) return { color: C.deep };
    if (r < 3) return { color: scale(C.roof, 0.7 + dice(i, r, 4) * 0.3) };
    const { color } = lit(1, i);
    return { color: scale(blend(color, C.roofLit, dice(i, r, 9) > 0.6 ? 0.5 : 0.1), 1 + (r - 4) * 0.06) };
  }, "none");
  for (let i = 0; i < SIDES; i++) {
    beam(mesh, corner(i, 1.395, 4.438), corner(i, 0.1, 5.07), 0.034, { color: scale(i % 3 ? C.roofLit : C.roof, 0.82 + dice(i, 7, 7) * 0.25) });
  }
  // Rust eats its way up from the eaves, in ragged patches.
  const slope = (i: number, k: number, up: number): Vec3 => {
    const [low, high] = [mid(corner(i, 1.392, 4.435), corner(i + 1, 1.392, 4.435), k), mid(corner(i, 0.1, 5.065), corner(i + 1, 0.1, 5.065), k)];
    return add(mid(low, high, up), norm(add(outOf(i), UP, 2)), 0.012);
  };
  for (let i = 0; i < SIDES; i++) {
    const [from, to] = [0.06 + dice(i, 1, 71) * 0.35, 0.6 + dice(i, 2, 71) * 0.34];
    const steps = 5;
    const color = blend(dice(i, 3, 71) > 0.45 ? C.rusty : C.dark, C.roof, 0.35);
    const top = Array.from({ length: steps + 1 }, (_, n) => (n === 0 || n === steps ? 0.03 : 0.06 + 0.2 * dice(i, n, 72)));
    for (let n = 0; n < steps; n++) {
      const [k0, k1] = [from + ((to - from) * n) / steps, from + ((to - from) * (n + 1)) / steps];
      const look = { color: scale(color, 0.85 + dice(i, n, 73) * 0.3) };
      facet(mesh, slope(i, k0, 0.004), slope(i, k1, 0.004), slope(i, k1, top[n + 1]!), look);
      facet(mesh, slope(i, k0, 0.004), slope(i, k1, top[n + 1]!), slope(i, k0, top[n]!), look);
    }
  }
  // Its inner rim, which closes the gap when it lifts on one side.
  loft(mesh, [ring(1.2, 4.14), ring(1.215, 4.41)], (_, i) => ({ color: scale(C.deep, 1 + dice(i, 4, 8) * 0.12) }), "none");
  drum(mesh, [0, 5.03, 0], UP, [[0, 0.087], [0.085, 0.087]], 8, facets(C.dark, 33), "none");
  drum(mesh, [0, 5.1, 0], UP, [[0, 0.09], [0.012, 0.139], [0.066, 0.139], [0.1, 0.08]], 8, facets(C.roofLit, 34, C.rust));
  loft(mesh, [ring(1.2, 4.4), ring(1.185, 4.15)], (_, i) => ({ color: scale(C.deep, 0.8 + dice(i, 5, 8) * 0.1) }), "none");
  // Its lower side, dark, with the shine of the water on it.
  for (let i = 0; i < SIDES; i++) facet(mesh, corner(i + 1, 1.3, 4.405), corner(i, 1.3, 4.405), [0, 4.405, 0], { color: blend(C.deep, C.ember, 0.1 + dice(i, 6, 8) * 0.15) });
  // What shows as soon as the lid is not quite shut: the inner side of the wall, and red water that stands high in it.
  loft(inside, [ring(1.235, 4.4), ring(1.235, 4.16)], (_, i) => ({ color: scale(C.deep, 0.8 + dice(i, 7, 8) * 0.1) }), "none");
  for (let i = 0; i < SIDES; i++) {
    const [a, b, c, d] = [corner(i, 1.23, 4.19), corner(i + 1, 1.23, 4.19), corner(i + 1, 0.8, 4.2), corner(i, 0.8, 4.2)];
    const [rim, deep] = [blend(C.ember, C.hot, dice(i, 8, 8)), scale(C.ember, 0.4 + dice(i, 9, 8) * 0.25)];
    facet(glow, a, b, c, { color: rim });
    facet(glow, a, c, d, { color: rim });
    facet(glow, d, c, [0, 4.2, 0], { color: deep });
  }
}

// ---------- The hatch, which is its eye and its mouth ----------

function hatch(): Part[] {
  const [frame, glass, spark, mouth, teeth] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const Z: Vec3 = [0, 0, 1];
  const at: Vec3 = [0, 3.57, 0];
  const iron = facets(C.steelDark, 41, C.dark, 0.4);
  drum(frame, at, Z, [[1.262, 0.3], [1.262, 0.375], [1.29, 0.39], [1.335, 0.385], [1.365, 0.345], [1.352, 0.285]], 12, (r, i) => (r <= 0 ? { color: scale(blend(C.steelDark, C.iron, dice(i, 5, 2)), 0.6 + 0.35 * dice(i, 9, 4)) } : r === 4 ? { color: scale(C.steelDark, 0.6) } : iron(r, i)), "first");
  for (let i = 0; i < 12; i += 1) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    rivet(frame, [Math.sin(a) * 0.35, 3.57 + Math.cos(a) * 0.35, 1.352], Z, 0.024, { color: C.steel });
  }
  // Its inner side, which shows when it stands open: two bars across, and the nut that holds them.
  block(frame, [0, 3.57, 1.245], [0.24, 0.05, 0], [-0.008, 0.036, 0], [0, 0, 0.022], { color: C.steel });
  block(frame, [0, 3.57, 1.247], [-0.05, 0.24, 0], [0.036, 0.008, 0], [0, 0, 0.02], { color: scale(C.steel, 0.82) });
  drum(frame, [0, 3.57, 0], [0, 0, -1], [[-1.25, 0.075], [-1.2, 0.055]], 6, facets(C.rust, 44));
  // The hinge on its left, and the latch on its right.
  drum(frame, [0.44, 3.43, 1.29], UP, [[0, 0.036], [0.28, 0.036]], 6, facets(C.steel, 43));
  for (const up of [3.49, 3.65]) block(frame, [0.39, up, 1.3], [0.06, 0, 0], [0, 0.026, 0], [0, 0, 0.03], iron(3, 1));
  block(frame, [-0.42, 3.57, 1.32], [0.075, 0, 0], [0, 0.035, 0], [0, 0, 0.03], { color: C.steel });
  const dome: readonly (readonly [number, number])[] = [[1.35, 0.287], [1.385, 0.255], [1.415, 0.17], [1.427, 0.07]];
  drum(glass, at, Z, dome, 12, (r, i) => ({ color: blend(r === 0 ? scale(C.ember, 0.55) : C.ember, C.hot, r * 0.12 + dice(r, i, 3) * 0.2) }), "last");
  // The bright middle, which looks at him, and the light that falls on the glass.
  drum(spark, [0, 3.57, 0], Z, [[1.38, 0.135], [1.434, 0.09], [1.445, 0.03]], 8, (r, i) => ({ color: blend(C.hot, C.spark, r * 0.4 + dice(r, i, 5) * 0.2) }), "last");
  drum(glass, [-0.115, 3.68, 0], Z, [[1.405, 0.058], [1.42, 0.04]], 6, { color: C.glint }, "last");
  // The throat behind it: a furnace seen through a hole, and the iron teeth that the closed hatch covers.
  const ring = (r: number, z: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => [Math.sin(((i + 0.5) / 12) * Math.PI * 2) * r, 3.57 + Math.cos(((i + 0.5) / 12) * Math.PI * 2) * r, z]);
  const colors: readonly Rgb[] = [scale(C.ember, 0.06), scale(C.ember, 0.35), C.ember, C.hot];
  const rings = [ring(0.33, 1.2605), ring(0.24, 1.261), ring(0.13, 1.262), ring(0.04, 1.263)];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    pane(mouth, [rings[r]![j]!, rings[r]![i]!, rings[r + 1]![i]!, rings[r + 1]![j]!], [colors[r]!, colors[r]!, colors[r + 1]!, colors[r + 1]!]);
  }
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const p = (r: number, t: number, z: number): Vec3 => [s * r + c * t, 3.57 + c * r - s * t, z];
    const tip = p(0.17, 0, 1.33);
    const [l, r, o] = [p(0.34, 0.07, 1.262), p(0.34, -0.07, 1.262), p(0.33, 0, 1.33)];
    facet(teeth, l, tip, o, { color: C.steel });
    facet(teeth, o, tip, r, { color: scale(C.steel, 0.75) });
    facet(teeth, tip, l, r, { color: C.deep });
    facet(teeth, l, o, r, { color: C.steelDark });
  }
  return [
    { bone: "hatch", mesh: frame }, { bone: "hatch", lit: "threat", mesh: glass }, { bone: "eye", lit: "threat", mesh: spark },
    { bone: "tank", lit: "threat", mesh: mouth }, { bone: "tank", mesh: teeth },
  ];
}

// ---------- The belly and its crack ----------

type Vein = readonly (readonly [x: number, up: number, wide: number])[];
const VEINS: readonly Vein[] = [
  [[0.41, 2.52, 0.012], [0.37, 2.4, 0.03], [0.335, 2.31, 0.032], [0.226, 2.225, 0.042], [0.137, 2.142, 0.085], [0.16, 2.02, 0.05], [0.077, 1.93, 0.034], [0.05, 1.88, 0.03], [0.018, 1.8, 0.008]],
  [[0.17, 2.15, 0.06], [0.04, 2.17, 0.05], [-0.06, 2.185, 0.036], [-0.12, 2.27, 0.026], [-0.22, 2.36, 0.006]],
  [[-0.03, 2.18, 0.03], [-0.1, 2.13, 0.028], [-0.18, 2.1, 0.006]],
  [[0.15, 2.03, 0.04], [0.21, 1.98, 0.03], [0.27, 1.92, 0.006]],
];
/** How far the crack has run after the first mark on its bar, and after the second. */
const LATER: readonly (readonly Vein[])[] = [
  [[[-0.21, 2.35, 0.03], [-0.33, 2.38, 0.036], [-0.42, 2.49, 0.026], [-0.55, 2.52, 0.006]], [[0.26, 1.93, 0.028], [0.38, 1.99, 0.036], [0.45, 2.12, 0.026], [0.58, 2.15, 0.006]]],
  [[[0.33, 2.31, 0.036], [0.47, 2.25, 0.042], [0.57, 2.36, 0.034], [0.72, 2.35, 0.006]], [[-0.17, 2.1, 0.034], [-0.32, 2.04, 0.044], [-0.44, 2.15, 0.034], [-0.6, 2.1, 0.006]], [[0.02, 1.82, 0.03], [-0.1, 1.86, 0.036], [-0.2, 1.93, 0.024], [-0.3, 1.9, 0.006]]],
];
/** Ribbons that lie on the belly, `wider` than the crack as it was drawn. */
function veins(mesh: PaintMesh, wider: number, off: number, color: (k: number) => Rgb, more = 0, which = VEINS): void {
  for (const vein of which) {
    const steps: [number, number, number][] = [];
    vein.slice(1).forEach(([x, up, wide], i) => {
      const [x0, up0, wide0] = vein[i]!;
      const n = Math.max(2, Math.ceil(Math.hypot(x - x0, up - up0) / 0.07));
      for (let s = i ? 1 : 0; s <= n; s++) steps.push([x0 + ((x - x0) * s) / n, up0 + ((up - up0) * s) / n, wide0 + ((wide - wide0) * s) / n]);
    });
    const edges = steps.map(([x, up, wide], i) => {
      const [[ax, ay], [bx, by]] = [steps[Math.max(0, i - 1)]!, steps[Math.min(steps.length - 1, i + 1)]!];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const half = (wide * wider) / 2 + more * (0.7 + 0.6 * dice(i, Math.round(x * 50), 1));
      const [nx, ny] = [(-(by - ay) / l) * half, ((bx - ax) / l) * half];
      return [onBelly(x + nx, up + ny, off), onBelly(x - nx, up - ny, off), onBelly(x, up, off + 0.004)] as const;
    });
    edges.slice(1).forEach(([l1, r1, m1], i) => {
      const [l0, r0, m0] = edges[i]!;
      const face = (corners: [Vec3, Vec3, Vec3, Vec3], colors: [Rgb, Rgb, Rgb, Rgb]): void => {
        const n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
        if (n[2] >= 0) pane(mesh, corners, colors);
        else pane(mesh, [corners[3], corners[2], corners[1], corners[0]], [colors[3], colors[2], colors[1], colors[0]]);
      };
      face([l0, m0, m1, l1], [color(0), color(1), color(1), color(0)]);
      face([m0, r0, r1, m1], [color(1), color(0), color(0), color(1)]);
    });
  }
}
/** What shows only while the belly is open, or once it is worn, lies small behind its place until then. */
export const STOWED = { size: 1 / 8, deep: 0.2 } as const;
function stowed(mesh: PaintMesh, at: Vec3 = CRACK, out: Vec3 = [0, 0, 1]): PaintMesh {
  const { data } = mesh;
  for (let i = 0; i < data.length; i += 14) for (let k = 0; k < 3; k++) data[i + k] = at[k]! + (data[i + k]! - at[k]!) * STOWED.size - out[k]! * STOWED.deep;
  return mesh;
}
function belly(): Part[] {
  const [mesh, crack, gape, lips, burnt, halo] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const look = facets(C.bowl, 51, C.rust, 0.25);
  loft(mesh, BELLY.slice(1).map(([up, r]) => Array.from({ length: SIDES }, (_, i) => corner(i, r, up))), (r, i) => {
    const { color } = look(r, i);
    return { color: blend(color, C.bruise, Math.max(0, 0.75 - r * 0.2)) };
  }, "none");
  for (let i = 0; i < SIDES; i++) facet(mesh, corner(i + 1, 0.26, 1.75), corner(i, 0.26, 1.75), [0, 1.707, 0], { color: scale(C.bruise, 0.8 + dice(i, 1, 1) * 0.3) });
  veins(mesh, 1.7, 0.007, (k) => (k ? C.black : C.burnt), 0.018);
  veins(crack, 1, 0.016, (k) => (k ? C.core : C.amber));
  // The same, burst open: it lies inside the belly until it is full. Burnt iron, then amber, then the brightest in the middle.
  veins(burnt, 4.4, -0.11, () => C.black, 0.035);
  veins(gape, 3.5, -0.1, (k) => (k ? C.core : C.amber), 0.012);
  veins(gape, 1.5, -0.086, (k) => (k ? C.blaze : C.core), 0.004);
  // Torn iron at its edges, bent outwards. It has no size until the belly gives.
  const torn: readonly (readonly [number, number, number, number])[] = [[0.5, 2.44, 0.64, 2.5], [0.4, 2.16, 0.56, 2.12], [0.04, 2.36, 0.0, 2.5], [-0.17, 2.02, -0.28, 1.95], [-0.08, 1.95, -0.15, 1.86], [0.35, 2.0, 0.47, 1.93], [-0.27, 2.3, -0.36, 2.38]];
  torn.forEach(([x0, up0, x1, up1], i) => {
    const [dx, dy] = [(up1 - up0) * 0.8, -(x1 - x0) * 0.8];
    const [a, b] = [onBelly(x1 + dx, up1 + dy, 0.0), onBelly(x1 - dx, up1 - dy, 0.0)];
    const tip = onBelly(x0, up0, 0.17);
    const color = scale(i % 2 ? C.brown : C.grey, 0.9);
    for (const [p, q] of [[a, b], [b, a]] as const) facet(lips, p, q, tip, { color: p === a ? color : scale(C.rust, 0.7) });
  });
  // Light that falls on the belly round it: strokes that point away from the crack.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + dice(i, 1, 91) * 0.2;
    const [r0, r1, wide] = [0.24 + 0.1 * dice(i, 2, 91), 0.5 + 0.3 * dice(i, 3, 91), 0.05 + 0.03 * dice(i, 4, 91)];
    const at = (r: number, side: number): Vec3 => onBelly(CRACK[0] + Math.sin(a) * r + Math.cos(a) * side, Math.max(1.73, Math.min(2.55, CRACK[1] + Math.cos(a) * r * 0.75 - Math.sin(a) * side)), 0.022);
    const [p, q, tip] = [at(r0, -wide), at(r0, wide), at(r1, 0)];
    const n = cross(sub(q, p), sub(tip, p));
    const look = { color: blend(C.amber, C.bowl, 0.35 + 0.35 * dice(i, 5, 91)) };
    if (n[2] > 0) facet(halo, p, q, tip, look);
    else facet(halo, q, p, tip, look);
  }
  const later = LATER.flatMap((which, i): Part[] => {
    const [edge, light] = [new PaintMesh(), new PaintMesh()];
    veins(edge, 1.7, 0.009, (k) => (k ? C.black : C.burnt), 0.018, which);
    veins(light, 1, 0.018, (k) => (k ? C.core : C.amber), 0, which);
    return [{ bone: `vein${i + 1}`, mesh: stowed(edge) }, { bone: `vein${i + 1}`, lit: "weak", mesh: stowed(light) }];
  });
  // Where the legs hang on it.
  for (const leg of LEGS) {
    const hip = hipOf(leg);
    const out = norm([hip[0], 0, hip[2]]);
    const along = norm([out[2], 0, -out[0]]);
    const iron = facets(C.dark, 55, C.rust, 0.25);
    const r = Math.hypot(hip[0], hip[2]);
    block(mesh, add([0, 2.36, 0], out, r - 0.3), add([0, 0, 0], along, 0.25), [0, 0.2, 0], add([0, 0, 0], out, 0.2), iron, 1.05);
    for (const k of [-1, 1]) block(mesh, add(add([0, 2.35, 0], out, r - 0.03), along, k * 0.215), add([0, 0, 0], along, 0.035), [0, 0.19, 0], add([0, 0, 0], out, 0.17), iron, 0.85);
  }
  return [{ bone: "base", mesh }, { bone: "base", lit: "weak", mesh: crack }, { bone: "gape", lit: "weak", mesh: gape }, { bone: "gape", mesh: burnt }, { bone: "lips", mesh: stowed(lips) }, { bone: "halo", lit: "weak", mesh: stowed(halo) }, ...later];
}

// ---------- Pipes ----------

function mirrored(mesh: PaintMesh): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < mesh.data.length; i += 42) {
    for (const at of [0, 2, 1]) {
      const p = mesh.data.slice(i + at * 14, i + at * 14 + 14);
      p[0] = -p[0]!;
      p[3] = -p[3]!;
      out.data.push(...p);
    }
  }
  return out;
}
function pipes(): Part[] {
  const [arm, wheel, fore, nose] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const X: Vec3 = [1, 0, 0];
  const steel = facets(C.steel, 61, C.rust, 0.3);
  const flange = facets(C.iron, 62, C.ironLit, 0.4);
  drum(arm, [1.2, 3.91, 0], X, [[0, 0.187], [0.06, 0.187], [0.06, 0.16], [0.085, 0.16], [0.085, 0.187], [0.15, 0.187]], 10, flange);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    rivet(arm, [1.35, 3.91 + Math.cos(a) * 0.165, Math.sin(a) * 0.165], X, 0.02, { color: C.steelDark });
  }
  drum(arm, [1.34, 3.91, 0], X, [[0, 0.135], [0.13, 0.135], [0.14, 0.158], [0.4, 0.158], [0.41, 0.148], [0.7, 0.148]], 8, steel);
  drum(arm, [1.607, 4.0, 0], UP, [[0, 0.1], [0.085, 0.09], [0.09, 0.05], [0.16, 0.045]], 6, flange);
  // A ball behind the flange, for when it swings forward.
  drum(arm, [1.257, 3.91, 0], X, [[-0.14, 0.05], [-0.1, 0.12], [-0.02, 0.17]], 8, flange, "none");
  drum(arm, ELBOW, [1, 0.0001, 0], [[-0.168, 0.05], [-0.11, 0.14], [0, 0.17], [0.11, 0.135], [0.166, 0.05]], 8, steel);
  // The wheel of its valve.
  const rim = (i: number): Vec3 => [1.607 + Math.sin((i / 8) * Math.PI * 2) * 0.155, 4.18, Math.cos((i / 8) * Math.PI * 2) * 0.155];
  for (let i = 0; i < 8; i++) beam(wheel, rim(i), rim(i + 1), 0.04, { color: scale(C.wheel, 0.85 + dice(i, 1, 7) * 0.4) }, UP, 0.035);
  for (let i = 0; i < 4; i++) beam(wheel, [1.607, 4.175, 0], rim(i * 2), 0.028, { color: C.wheel });
  drum(wheel, [1.607, 4.13, 0], UP, [[0, 0.035], [0.075, 0.045], [0.09, 0.02]], 6, { color: C.steelDark });

  const down: Vec3 = [0, -1, 0];
  drum(fore, ELBOW, down, [[0, 0.15], [0.12, 0.158], [0.13, 0.148], [0.46, 0.148]], 8, steel);
  drum(fore, [2.08, 3.45, 0], down, [[0, 0.14], [0.005, 0.195], [0.045, 0.195]], 10, flange);
  drum(nose, [2.08, 3.4, 0], down, [[0, 0.195], [0.045, 0.195], [0.05, 0.14]], 10, flange);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    rivet(nose, [2.08 + Math.cos(a) * 0.17, 3.352, Math.sin(a) * 0.17], down, 0.02, { color: C.steelDark });
  }
  pipe(nose, [[[2.08, 3.4, 0], 0.13], [[2.08, 3.24, 0.005], 0.14], [[2.08, 3.12, 0.07], 0.142], [add(NOZZLE, SPOUTS, -0.05), 0.142]], 8, steel, "none", X);
  drum(nose, add(NOZZLE, SPOUTS, -0.06), SPOUTS, [[0, 0.142], [0.005, 0.166], [0.06, 0.166], [0.062, 0.112], [0, 0.1]], 8, (r, i) => (r > 2 ? { color: C.black } : steel(r, i)), "none");
  drum(nose, add(NOZZLE, SPOUTS, -0.02), SPOUTS, [[0, 0.115], [0.001, 0.02]], 8, { color: C.black }, "last");
  const all = { arm, wheel, fore, nose };
  return Object.entries(all).flatMap(([bone, mesh]): Part[] => [{ bone: `${bone}L`, mesh }, { bone: `${bone}R`, mesh: mirrored(mesh) }]);
}

// ---------- Legs ----------

/** Four posts with crosses between them, from one end to the other. */
function lattice(mesh: PaintMesh, a: Vec3, b: Vec3, side: Vec3, halfA: number, halfB: number, bays: number, seed: number): void {
  const d = norm(sub(b, a));
  const face = norm(cross(side, d));
  const at = (post: number, k: number): Vec3 => {
    const half = halfA + (halfB - halfA) * k;
    const [s, f] = ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const)[post % 4]!;
    return add(add(mid(a, b, k), side, s * half), face, f * half);
  };
  const tone = (i: number, light = 1): Look => ({ color: scale(blend(C.iron, dice(i, 2, seed) > 0.6 ? C.ironLit : C.rust, dice(i, 1, seed) * 0.6), light * (0.85 + dice(i, 3, seed) * 0.35)) });
  for (let post = 0; post < 4; post++) {
    beam(mesh, at(post, 0), at(post, 1), 0.056, tone(post, 1.12), side);
    for (let bay = 0; bay < bays; bay++) {
      const [k0, k1] = [bay / bays, (bay + 1) / bays];
      beam(mesh, at(post, k0), at(post + 1, k1), 0.03, tone(10 + bay + post, 0.9), side);
      beam(mesh, at(post + 1, k0), at(post, k1), 0.03, tone(20 + bay + post, 0.8), side);
      if (bay > 0) beam(mesh, at(post, k0), at(post + 1, k0), 0.03, tone(30 + bay + post), d);
    }
  }
}
function leg(name: Leg, n: number): Part[] {
  const [thigh, shin, foot] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const [hip, knee, ankle] = [hipOf(name), onLeg(name, KNEE), ankleOf(name)];
  const out = norm([knee[0], 0, knee[2]]);
  const along = norm([out[2], 0, -out[0]]);
  const iron = facets(C.iron, 71 + n, C.ironLit, 0.35);
  const steel = facets(C.steelDark, 75 + n, C.rust, 0.3);
  const pin = (mesh: PaintMesh, at: Vec3, rows: readonly (readonly [number, number])[], sides: number, look: Paint): void => drum(mesh, at, along, rows, sides, look);
  const down = norm(sub(knee, hip));
  lattice(thigh, add(hip, down, 0.02), add(knee, down, -0.08), along, 0.155, 0.125, 4, 81 + n);
  pin(thigh, hip, [[-0.19, 0.1], [-0.185, 0.13], [0.185, 0.13], [0.19, 0.1]], 8, steel);
  // The outer cheeks of the knee belong to the thigh, its drum to the shin.
  for (const k of [-1, 1]) pin(thigh, add(knee, along, k * 0.165), [[-0.045, 0.2], [-0.035, 0.225], [0.035, 0.225], [0.045, 0.2]], 8, iron);
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    const [u, v] = [down, norm(cross(along, down))];
    rivet(thigh, add(add(add(knee, along, k * 0.21), u, Math.cos(a) * 0.155), v, Math.sin(a) * 0.155), add([0, 0, 0], along, k), 0.028, { color: C.steelDark });
  }
  const low = norm(sub(ankle, knee));
  pin(shin, knee, [[-0.115, 0.23], [-0.1, 0.262], [0.1, 0.262], [0.115, 0.23]], 10, steel);
  pin(shin, knee, [[-0.25, 0.07], [-0.24, 0.1], [0.24, 0.1], [0.25, 0.07]], 6, steel);
  lattice(shin, add(knee, low, 0.12), add(ankle, low, -0.1), along, 0.18, 0.1, 5, 91 + n);
  block(shin, add(ankle, low, -0.06), add([0, 0, 0], along, 0.1), add([0, 0, 0], low, 0.075), add([0, 0, 0], norm(cross(along, low)), 0.1), iron);
  pin(shin, ankle, [[-0.2, 0.045], [-0.19, 0.062], [0.19, 0.062], [0.2, 0.045]], 6, steel);
  // The plate it stands on, square to its body.
  const [x, , z] = ankle;
  loft(foot, [[0.335, 0], [0.335, 0.05], [0.29, 0.078]].map(([half, up]) => ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([a, b]): Vec3 => [x + a * half!, up!, z + b * half! * 0.95])), iron);
  for (const k of [-1, 1]) block(foot, add(add(ankle, along, k * 0.145), UP, -0.015), add([0, 0, 0], along, 0.03), [0, 0.085, 0], add([0, 0, 0], out, 0.1), iron, 0.7);
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) rivet(foot, [x + a * 0.235, 0.075, z + b * 0.22], UP, 0.034, { color: C.steelDark });
  return [{ bone: `thigh${name}`, mesh: thigh }, { bone: `shin${name}`, mesh: shin }, { bone: `foot${name}`, mesh: foot }];
}

export function cisternParts(): Part[] {
  const [body, rails, lid, glow, hanging, patch] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  wall(body);
  tears(body);
  patchOf(patch, body);
  straps(body);
  deck(body);
  railing(rails, hanging);
  roof(lid, glow, body);
  return [
    ...belly(), { bone: "tank", mesh: body }, { bone: "rail", mesh: rails }, { bone: "hang", mesh: hanging }, { bone: "patch", mesh: patch }, { bone: "lid", mesh: lid }, { bone: "tank", lit: "threat", mesh: glow },
    ...hoopOf("upper"), ...hoopOf("lower"), ...tornOpen(0), ...tornOpen(1), ...hatch(), ...pipes(), ...LEGS.flatMap((name, i) => leg(name, i)),
  ];
}
