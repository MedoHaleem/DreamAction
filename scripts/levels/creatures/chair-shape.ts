import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ball, cloud, dice, type Flat, mirrored, type Paint, rivet, share, sheet, surfaceOf, tone, whole } from "../../arena/creatures/marionette-forms";
import { type Bone, facet, lerp, loft, type Part, smooth } from "../../arena/creatures/rig";

/** The Empty Chair's bones and shape. Numbers are in docs/campaign/reference/views/nightmare-chair/parts.json, in centimetres. */

export const C = {
  wood: hex("#623d25"), pale: hex("#a8734a"), grain: hex("#2f1b11"), sole: hex("#2e1c12"), rim: hex("#4f2e1d"),
  cane: hex("#b8975a"), straw: hex("#d9bd7e"), hole: hex("#2b1a10"), black: hex("#0e0706"),
  coat: hex("#5b422b"), worn: hex("#8a6a42"), fold: hex("#2d1f14"), lining: hex("#1f1610"), patch: hex("#85704c"), thread: hex("#c4ad80"),
  iron: hex("#2f2a2b"), brass: hex("#6d4c28"), amber: hex("#ffb02e"), core: hex("#ffc04a"), dusk: hex("#ff8d1c"), lead: hex("#b45a14"), ember: hex("#ff4a22"), spark: hex("#ff6a38"),
};

// ---------- Joints ----------

export type Leg = "FL" | "FR" | "BL" | "BR";
type Line = readonly (readonly [out: number, up: number, radius: number])[];
/** A leg's middle line in its own upright plane, which stands on a diagonal: `out` counts to the side and to the front alike. */
const LONG: Line = [
  [0.5, 1.62, 0.062], [0.55, 1.47, 0.063], [0.66, 1.38, 0.064], [0.79, 1.43, 0.064], [0.95, 1.615, 0.064], [1.07, 1.84, 0.064], [1.22, 2.045, 0.064], [1.34, 2.155, 0.064], [1.46, 2.205, 0.064], [1.605, 2.165, 0.063],
  [1.73, 2.065, 0.062], [1.81, 1.9, 0.061], [1.82, 1.715, 0.059], [1.75, 1.53, 0.056], [1.665, 1.29, 0.053], [1.63, 1.065, 0.051], [1.63, 0.86, 0.048], [1.66, 0.59, 0.045], [1.73, 0.39, 0.04], [1.81, 0.16, 0.034], [1.865, 0.012, 0.02],
];
const SHORT: Line = [
  [0.5, 1.62, 0.062], [0.57, 1.43, 0.063], [0.655, 1.295, 0.064], [0.71, 1.275, 0.064], [0.8, 1.3, 0.064], [0.91, 1.41, 0.064], [1.03, 1.555, 0.064], [1.175, 1.72, 0.063], [1.3, 1.8, 0.062], [1.4, 1.835, 0.06],
  [1.5, 1.8, 0.06], [1.56, 1.7, 0.06], [1.52, 1.575, 0.058], [1.42, 1.35, 0.055], [1.34, 1.125, 0.052], [1.29, 0.92, 0.049], [1.27, 0.695, 0.046], [1.275, 0.43, 0.042], [1.3, 0.225, 0.037], [1.34, 0.012, 0.021],
];
export const LEGS: Readonly<Record<Leg, { side: 1 | -1; front: 1 | -1; line: Line; knee: number; ankle: number }>> = {
  FL: { side: 1, front: 1, line: LONG, knee: 9, ankle: 16 },
  FR: { side: -1, front: 1, line: SHORT, knee: 9, ankle: 16 },
  BL: { side: 1, front: -1, line: SHORT, knee: 9, ankle: 16 },
  BR: { side: -1, front: -1, line: LONG, knee: 9, ankle: 16 },
};
export const LEG_NAMES = ["FL", "FR", "BL", "BR"] as const satisfies readonly Leg[];
/** A point of a leg's middle line, as modelled. */
export const onLeg = (leg: Leg, i: number): Vec3 => {
  const { side, front, line } = LEGS[leg];
  const [out, up] = line[i]!;
  return [out * side, up, out * front];
};
export const footOf = (leg: Leg): Vec3 => onLeg(leg, LEGS[leg].line.length - 1);

export const SEAT: Vec3 = [0, 1.98, 0];
export const BACK: Vec3 = [0, 2.08, -0.5];
export const HOOK: Vec3 = [0, 1.86, 0];
export const LAMP: Vec3 = [0, 1.315, 0];
/** His left sleeve; the other is its mirror image. */
export const SHOULDER: Vec3 = [0.78, 3.37, -0.7];
export const ELBOW: Vec3 = [0.98, 2.33, -0.6];
export const WRIST: Vec3 = [1.02, 1.36, -0.48];
/** Where the eyes are, between them. */
export const EYES: Vec3 = [0, 3.17, -0.62];

/** Where the coat hangs, and where the halves of the burst hoop lie until then: hidden in the coat, behind the panel. */
export const NAPE: Vec3 = [0, 3.8, -0.78];
export const HORN: Vec3 = [0, 2.5, -0.98];
/** Where its front right leg splits, below the knee. */
export const SPLIT: Vec3 = onLeg("FR", 13);

export const BONES: readonly Bone[] = [
  { name: "seat", at: SEAT },
  { name: "lamp", parent: "seat", at: HOOK },
  { name: "back", parent: "seat", at: BACK },
  { name: "eyes", parent: "back", at: EYES },
  // The coat hangs on the top of the backrest by itself, so that it can slip.
  { name: "coat", parent: "back", at: NAPE },
  { name: "hemL", parent: "coat", at: [0.72, 2.6, -0.4] },
  { name: "hemR", parent: "coat", at: [-0.72, 2.6, -0.4] },
  { name: "hemB", parent: "coat", at: [0, 2.7, -1.12] },
  { name: "tail", parent: "hemB", at: [0, 2.2, -1.16] },
  ...([["L", 1], ["R", -1]] as const).flatMap(([side, way]): Bone[] => [
    { name: `sleeve${side}`, parent: "coat", at: [SHOULDER[0] * way, SHOULDER[1], SHOULDER[2]] },
    { name: `fore${side}`, parent: `sleeve${side}`, at: [ELBOW[0] * way, ELBOW[1], ELBOW[2]] },
    { name: `cuff${side}`, parent: `fore${side}`, at: [WRIST[0] * way, WRIST[1], WRIST[2]] },
  ]),
  ...LEG_NAMES.flatMap((leg): Bone[] => [
    { name: `thigh${leg}`, parent: "seat", at: onLeg(leg, 0) },
    { name: `shin${leg}`, parent: `thigh${leg}`, at: onLeg(leg, LEGS[leg].knee) },
    { name: `tip${leg}`, parent: `shin${leg}`, at: onLeg(leg, LEGS[leg].ankle) },
  ]),
  // What only shows once the fight has worn it: its panel in three pieces, its hoop that has burst, a leg that has split.
  { name: "panel1", parent: "back", at: EYES },
  { name: "panel2", parent: "back", at: EYES },
  { name: "ends1", parent: "back", at: EYES },
  { name: "ends2", parent: "back", at: EYES },
  { name: "hornL", parent: "back", at: HORN },
  { name: "hornR", parent: "back", at: HORN },
  { name: "splint", parent: "shinFR", at: SPLIT },
];

// ---------- Paint and plain forms ----------

/** Bent wood: grain runs along its length, one side of it lighter, and in long stretches it is worn pale. */
export const bentwood = (seed: number, much = 0.24): Paint => (r, i) => {
  const [side, spot] = [dice(i, 1, seed), dice(Math.floor(r / 6), i, seed + 5)];
  const own = side < 0.26 ? blend(C.wood, C.grain, 0.55) : side > 0.74 ? blend(C.wood, C.pale, 0.5) : C.wood;
  return { color: scale(spot < much * 0.5 ? blend(own, C.pale, 0.35) : own, 0.96 + dice(Math.floor(r / 3), i, seed + 9) * 0.08) };
};
/** Old cloth: dark in the depth of a fold and rubbed pale along its crest; `high` tells from -1 to 1 which of the two a field is. */
const tweed = (seed: number, high: (r: number, c: number) => number, base: Rgb = C.coat): Paint => (r, c) => {
  const k = high(r, c);
  const own = k < 0 ? blend(base, C.fold, Math.min(0.75, -k * 0.8)) : blend(base, C.worn, Math.min(0.6, k * 0.6));
  return { color: scale(own, 0.95 + dice(r, c, seed + 1) * 0.1) };
};
const lined = (seed: number): Paint => (r, c) => ({ color: scale(C.lining, 0.7 + dice(r, c, seed) * 0.6) });

/** The rings of a round piece along a line that lies in one plane, `normal` standing on it. */
function ringsAlong(line: readonly Vec3[], radii: readonly number[], normal: Vec3, sides: number, turn = 0): Vec3[][] {
  const last = line.length - 1;
  return line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(last, i + 1)]!];
    const along = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const out = cross(normal, along);
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const angle = turn + (k / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(angle) * radii[i]!, Math.sin(angle) * radii[i]!];
      return [p[0] + out[0] * c + normal[0] * s, p[1] + out[1] * c + normal[1] * s, p[2] + out[2] * c + normal[2] * s];
    });
  });
}
export function tube(mesh: PaintMesh, line: readonly Vec3[], radii: readonly number[], normal: Vec3, paint: Paint, sides = 8, ends: "both" | "first" | "last" | "none" = "both", turn = 0): void {
  loft(mesh, ringsAlong(line, radii, normal, sides, turn), paint, ends);
}
/** A split in the wood: a long dark wedge that lies on the edge `side` of a round piece, from one ring to another. */
function split(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], side: number, from: number, to: number, wide = 0.1, look: Look = { color: scale(C.grain, 0.55) }): void {
  const sides = rings[0]!.length;
  const at = (r: number, aside: number): Vec3 => {
    const ring = rings[r]!;
    const [p, q] = [ring[side % sides]!, ring[(side + (aside < 0 ? sides - 1 : 1)) % sides]!];
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, c) => sum + c[k]!, 0) / sides) as unknown as Vec3;
    const k = Math.abs(aside);
    return [0, 1, 2].map((n) => middle[n]! + (lerp(p[n]!, q[n]!, k) - middle[n]!) * 1.03) as unknown as Vec3;
  };
  for (let r = from; r < to; r++) {
    const width = (n: number): number => wide * Math.sin(((n - from) / (to - from)) * Math.PI) ** 0.7;
    const [a, b, c, d] = [at(r, -width(r)), at(r, width(r)), at(r + 1, width(r + 1)), at(r + 1, -width(r + 1))];
    facet(mesh, a, b, c, look);
    facet(mesh, a, c, d, look);
  }
}

/** What the painter adds: lighter above, darker below, and the lamp's warmth on whatever looks at it from near by. */
function light(mesh: PaintMesh, { low = 0.62, high = 1.28, warm = 0.55 } = {}): PaintMesh {
  const { data } = mesh;
  for (let i = 0; i < data.length; i += 14) {
    const [x, y, z, nx, ny, nz] = data.slice(i, i + 6) as [number, number, number, number, number, number];
    const k = lerp(low, high, share(-0.9, 0.9, ny + nz * 0.25));
    const [lx, ly, lz] = [LAMP[0] - x, LAMP[1] - y, LAMP[2] - z];
    const far = Math.hypot(lx, ly, lz) || 1;
    const near = warm * share(1.25, 0.3, far) * Math.max(0, (nx * lx + ny * ly + nz * lz) / far);
    const c = blend([data[i + 6]! * k, data[i + 7]! * k, data[i + 8]! * k], C.dusk, near);
    for (let n = 0; n < 3; n++) data[i + 6 + n] = c[n]!;
  }
  return mesh;
}
/** A flat shape laid on a surface that is seen from the front, or with `way` -1 from behind; corners go round to the left as seen from the front. */
function decal(mesh: PaintMesh, on: (x: number, y: number) => number, corners: readonly Flat[], proud: number, look: Look, way: 1 | -1 = 1): void {
  const up = ([x, y]: Flat): Vec3 => [x, y, on(x, y) + proud * way];
  const middle = up([corners.reduce((s, p) => s + p[0], 0) / corners.length, corners.reduce((s, p) => s + p[1], 0) / corners.length]);
  corners.forEach((p, i) => {
    const [a, b] = [up(p), up(corners[(i + 1) % corners.length]!)];
    if (way > 0) facet(mesh, a, b, middle, look);
    else facet(mesh, b, a, middle, look);
  });
}
/** A narrow strip on a surface: a seam, a stitch, the edge of a pocket. */
function strip(mesh: PaintMesh, on: (x: number, y: number) => number, points: readonly Flat[], wide: number, proud: number, look: Look, way: 1 | -1 = 1): void {
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i]!, points[i + 1]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [sx, sy] = [((b[1] - a[1]) / long) * wide, (-(b[0] - a[0]) / long) * wide];
    decal(mesh, on, [[a[0] + sx, a[1] + sy], [b[0] + sx, b[1] + sy], [b[0] - sx, b[1] - sy], [a[0] - sx, a[1] - sy]], proud, look, way);
  }
}

// ---------- Legs ----------

function leg(name: Leg): Part[] {
  const { side, front, line, knee, ankle } = LEGS[name];
  const points = line.map((_, i) => onLeg(name, i));
  const radii = line.map(([, , r]) => r);
  const plane = norm([front, 0, -side]);
  const seed = 11 + LEG_NAMES.indexOf(name) * 7;
  const middle = Math.round((knee + ankle) / 2);
  // Where a point lies along the leg, as a place in its line.
  const placeOf = (p: Vec3): number => {
    let [best, least] = [0, Infinity];
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i]!, points[i + 1]!];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
      const k = share(0, d[0] * d[0] + d[1] * d[1] + d[2] * d[2], (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]);
      const far = Math.hypot(p[0] - a[0] - d[0] * k, p[1] - a[1] - d[1] * k, p[2] - a[2] - d[2] * k);
      if (far < least) [best, least] = [i + k, far];
    }
    return best;
  };
  // Drawn with twice as many rings as it has places, so that its bows are round.
  const dense = (values: readonly number[]): number[] => Array.from({ length: values.length * 2 - 1 }, (_, n) => {
    const i = Math.floor(n / 2);
    if (n % 2 === 0) return values[i]!;
    const [a, b, c, d] = [values[Math.max(0, i - 1)]!, values[i]!, values[i + 1]!, values[Math.min(values.length - 1, i + 2)]!];
    return (9 * (b + c) - a - d) / 16;
  });
  const [xs, ys, zs] = [0, 1, 2].map((k) => dense(points.map((p) => p[k]!))) as [number[], number[], number[]];
  const fine = xs.map((x, i): Vec3 => [x, ys[i]!, zs[i]!]);
  const thick = dense(radii);
  const joint = middle * 2;
  const piece = (from: number, to: number, ends: "first" | "last"): PaintMesh => {
    const mesh = new PaintMesh();
    const paint = bentwood(seed);
    // The upper piece goes on one ring inside the lower one, so that nothing shows between them.
    const rings = ringsAlong(fine, thick.map((r, i) => (ends === "first" && i > joint ? r * 0.96 : r)), plane, 8).slice(from, to + 1);
    loft(mesh, rings, (r, i) => paint(from + r, i), ends);
    const cracks = ends === "first" ? [[1, 6, 13], [6, 11, 17], [3, 15, 21]] : [[2, 28, 33], [5, 27, 31], [0, 31, 35]];
    for (const [i, a, b] of cracks) split(mesh, rings, i! + (seed % 3), a! - from, b! - from, 0.16);
    // Rubbed pale on top of its bow, and darker the nearer the ground.
    const top = Math.max(...ys);
    return light(tone(mesh, (p, c) => scale(blend(blend(c, C.pale, 0.46 * smooth(top - 0.22, top + 0.05, p[1])), C.sole, smooth(0.3, 0.02, p[1])), lerp(0.72, 1, smooth(0.05, 1.15, p[1])))));
  };
  const socket = new PaintMesh();
  ball(socket, points[0]!, 0.083, bentwood(seed + 2), 8, 5);
  // A bolt with a round head holds it to the ring.
  const [hx, hy, hz] = points[0]!;
  rivet(socket, [hx + side * 0.052, hy + 0.02, hz + front * 0.052], [side, 0.15, front], 0.036, { color: C.iron }, 6);
  // Long pale splinters lie inside its front right leg until that splits.
  const splint = new PaintMesh();
  if (name === "FR") {
    const [a, b] = [points[12]!, points[14]!];
    const along = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const across = cross(plane, along);
    for (let i = 0; i < 9; i++) {
      const [turn, up] = [(i / 9) * Math.PI * 2, i % 2 ? 1 : -1];
      const on = (much: number, far: number, by = 0): Vec3 => [0, 1, 2].map((n) => SPLIT[n]! + (across[n]! * Math.cos(turn + by) + plane[n]! * Math.sin(turn + by)) * much + along[n]! * far) as unknown as Vec3;
      const [p, q, top] = [on(0.016, 0.02 * up, 0.7), on(0.016, 0.02 * up, -0.7), on(0.047, (-0.035 - dice(i, 2, 3) * 0.04) * up)];
      const look: Look = { color: scale(blend(C.pale, C.straw, 0.4), 0.8 + dice(i, 1, 3) * 0.4) };
      facet(splint, p, q, top, look);
      facet(splint, q, p, top, look);
    }
  }
  return [
    ...(name === "FR" ? [{ bone: "splint", mesh: splint }] : []),
    { bone: `thigh${name}`, mesh: piece(0, joint + 1, "first"), bend: (p) => ({ bone: `shin${name}`, share: smooth(knee - 1.6, knee + 1.6, placeOf(p)) }) },
    { bone: `shin${name}`, mesh: piece(joint, fine.length - 1, "last"), bend: (p) => ({ bone: `tip${name}`, share: smooth(ankle - 1.3, ankle + 1.3, placeOf(p)) }) },
    { bone: "seat", mesh: light(socket) },
  ];
}

// ---------- Seat, back and lamp ----------

/** The dark spots of woven cane, on a field that is asked for each of them. */
function weave(mesh: PaintMesh, spots: readonly { at: Vec3; u: Vec3; v: Vec3; r: number }[]): void {
  for (const { at, u, v, r } of spots) {
    const corner = (k: number): Vec3 => {
      const a = ((k + 0.5) / 6) * Math.PI * 2;
      const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
      return [at[0] + u[0] * c + v[0] * s, at[1] + u[1] * c + v[1] * s, at[2] + u[2] * c + v[2] * s];
    };
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]] as const) facet(mesh, corner(a), corner(b), corner(c), { color: C.hole });
  }
}

function seat(): Part[] {
  const mesh = new PaintMesh();
  const sides = 28;
  const rows = [[1.862, 0.6], [1.85, 0.7], [1.88, 0.745], [1.94, 0.753], [2.01, 0.75], [2.07, 0.73], [2.095, 0.69], [2.08, 0.63]] as const;
  // The rim is one dark band, bent round and joined at the left of the front; its upper edge is rubbed pale and has lost chips.
  const band = rows.map(([y, r], n) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * Math.PI * 2;
    const chip = n > 3 && n < 7 && (i === 4 || i === 15 || i === 24) ? 0.024 : 0;
    const uneven = (dice(i, n > 3 ? 1 : 2, 43) - 0.5) * 0.012;
    return [Math.sin(a) * (r - chip + uneven), y - (n === 5 || n === 6 ? chip * 0.8 : 0) + uneven * 0.5, Math.cos(a) * (r - chip + uneven)];
  }));
  const bands = [0.55, 0.72, 0.92, 1, 1.05] as const;
  loft(mesh, band, (r, i) => ({ color: scale(r > 4 ? blend(C.rim, C.pale, r === 5 ? 0.5 : 0.36) : r > 0 ? C.rim : C.grain, (bands[r] ?? 1) * (0.97 + dice(i, r, 41) * 0.06)) }), "none");
  // Grain and the slanting joint of its two ends, dark lines along the band.
  const line = (i: number, wide: number, low: number, high: number, thick: number): void => {
    const at = (k: number, up: number): Vec3 => [Math.sin(k) * 0.757, up, Math.cos(k) * 0.757];
    const [a, b] = [(i / sides) * Math.PI * 2, ((i + wide) / sides) * Math.PI * 2];
    const steps = Math.max(1, Math.ceil(wide));
    for (let n = 0; n < steps; n++) {
      const [p, q] = [n / steps, (n + 1) / steps];
      const w = (k: number): number => thick * (steps === 1 ? 1 : Math.sin(k * Math.PI) + 0.15);
      const [u, v_] = [lerp(low, high, p), lerp(low, high, q)];
      facet(mesh, at(lerp(a, b, p), u - w(p)), at(lerp(a, b, q), v_ - w(q)), at(lerp(a, b, q), v_ + w(q)), { color: scale(C.grain, 0.6) });
      facet(mesh, at(lerp(a, b, p), u - w(p)), at(lerp(a, b, q), v_ + w(q)), at(lerp(a, b, p), u + w(p)), { color: scale(C.grain, 0.6) });
    }
  };
  line(2.2, 1.6, 1.9, 2.04, 0.006);
  for (const [i, wide, low, high] of [[26, 4, 1.955, 1.965], [5, 5, 1.98, 1.95], [12, 4, 1.94, 1.96], [18, 5, 1.99, 1.97], [23.4, 3, 1.915, 1.925]] as const) line(i, wide, low, high, 0.005);
  const under = Array.from({ length: sides }, (_, i): Vec3 => [Math.sin((i / sides) * Math.PI * 2) * 0.6, 1.862, Math.cos((i / sides) * Math.PI * 2) * 0.6]);
  under.forEach((p, i) => facet(mesh, under[(i + 1) % sides]!, p, [0, 1.862, 0], { color: scale(C.grain, 0.75 + dice(i, 2, 4) * 0.25) }));
  // Two slats across the underside, which the lamp hangs from.
  mesh.box(0, 1.825, 0, 1.24, 0.04, 0.11, { color: scale(C.wood, 0.75) }, "");
  mesh.box(0, 1.81, 0, 0.1, 0.05, 1.2, { color: scale(C.wood, 0.62) }, "");
  // The ring brace and the four posts that carry it.
  const hoop = Array.from({ length: 25 }, (_, i): Vec3[] => {
    const a = -(i / 24) * Math.PI * 2;
    return Array.from({ length: 6 }, (_v, k): Vec3 => {
      const b = (k / 6) * Math.PI * 2;
      const r = 0.655 + Math.cos(b) * 0.045;
      return [Math.sin(a) * r, 1.615 + Math.sin(b) * 0.05, Math.cos(a) * r];
    });
  });
  loft(mesh, hoop, (r, i) => ({ color: scale(bentwood(47)(0, i).color, 0.8 + dice(r, i, 47) * 0.06) }), "none");
  for (const name of LEG_NAMES) {
    const [x, , z] = onLeg(name, 0);
    tube(mesh, [[x, 1.6, z], [x, 1.74, z], [x * 0.98, 1.88, z * 0.98]], [0.066, 0.062, 0.072], norm([z, 0, -x]), bentwood(51 + x + z * 2), 8, "none");
  }
  light(mesh, { warm: 0.7 });

  const cane = new PaintMesh();
  const disc = Array.from({ length: sides }, (_, i): Vec3 => [Math.sin((i / sides) * Math.PI * 2) * 0.635, 2.082, Math.cos((i / sides) * Math.PI * 2) * 0.635]);
  // It sags in the middle, where somebody sat for years.
  const dip = (x: number, z: number): number => 2.082 - 0.035 * (1 - share(0, 0.635, Math.hypot(x, z)) ** 2);
  const inner = disc.map(([x, , z]): Vec3 => [x * 0.5, dip(x * 0.5, z * 0.5), z * 0.5]);
  const straw = (i: number): Look => ({ color: scale(blend(C.cane, C.dusk, 0.12), (0.8 + dice(i, 8, 3) * 0.35) * 0.4) });
  disc.forEach((p, i) => {
    const j = (i + 1) % sides;
    facet(cane, p, disc[j]!, inner[j]!, straw(i));
    facet(cane, p, inner[j]!, inner[i]!, straw(i));
    facet(cane, inner[i]!, inner[j]!, [0, dip(0, 0), 0], straw(i + 40));
  });
  const spots: Parameters<typeof weave>[1][number][] = [];
  const pitch = 0.086;
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
    const [px, pz] = [x * pitch, z * pitch];
    if (Math.hypot(px, pz) < 0.59) spots.push({ at: [px, dip(px, pz) + 0.008, pz], u: [1, 0, 0], v: [0, 0, -1], r: 0.025 });
  }
  weave(cane, spots);
  return [{ bone: "seat", mesh }, { bone: "seat", mesh: cane }];
}

const HOOP = [[2.08, 0.27, -0.5], [2.3, 0.275, -0.515], [2.5, 0.28, -0.53], [2.7, 0.3, -0.55], [2.9, 0.33, -0.57], [3.1, 0.36, -0.595], [3.3, 0.38, -0.62], [3.45, 0.38, -0.64], [3.58, 0.345, -0.66], [3.69, 0.265, -0.68], [3.755, 0.15, -0.695], [3.78, 0, -0.7]] as const;
const OUTER = [[2.02, 0.42, -0.53], [2.3, 0.48, -0.55], [2.56, 0.53, -0.58], [2.9, 0.55, -0.615], [3.2, 0.55, -0.65], [3.45, 0.52, -0.69], [3.62, 0.44, -0.71], [3.76, 0.3, -0.74], [3.85, 0.14, -0.755], [3.87, 0, -0.76]] as const;
const lean = (y: number): number => {
  const n = Math.min(HOOP.length - 2, Math.max(0, HOOP.findIndex(([up]) => up > y) - 1));
  return lerp(HOOP[n]![2], HOOP[n + 1]![2], (y - HOOP[n]![0]) / (HOOP[n + 1]![0] - HOOP[n]![0]));
};
/** The torn edge of the hole, as seen from the front, round to the left. */
const TORN: readonly Flat[] = ([
  [553, 193], [544, 205], [541, 185], [533, 166], [527, 177], [519, 187], [512, 178], [502, 176], [492, 165], [487, 183], [481, 199], [470, 189], [470, 208], [460, 220],
  [458, 245], [469, 262], [468, 280], [478, 299], [487, 293], [503, 300], [510, 320], [524, 297], [540, 298], [549, 288], [556, 268], [560, 252], [566, 236], [561, 212],
] as const).map(([x, y]): Flat => [(x - 512) / 244.25, (1005 - y) / 244.25]);

function backrest(): Part[] {
  const mesh = new PaintMesh();
  const arch = (half: readonly (readonly [number, number, number])[]): Vec3[] => [...half.map(([y, x, z]): Vec3 => [x, y, z]), ...half.slice(0, -1).reverse().map(([y, x, z]): Vec3 => [-x, y, z])];
  const [inner, outer] = [arch(HOOP), arch(OUTER)];
  const face = norm([0, 0.12, 1]);
  tube(mesh, inner, inner.map(() => 0.034), face, bentwood(61), 8, "none");
  tube(mesh, outer, outer.map(() => 0.04), face, bentwood(63), 8, "none");
  tube(mesh, [[-0.28, 2.4, -0.522], [0, 2.4, -0.518], [0.28, 2.4, -0.522]], [0.032, 0.034, 0.032], [0, 0, 1], bentwood(65), 6, "none");
  light(mesh, { warm: 0 });

  // What stays, what bursts at the first mark, and at the second one.
  const [cane, first, second] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  // The panel between its hoop and the hole: both are asked for at the same headings from the middle of the hole.
  const [cx, cy] = [0, 3.13];
  const rim = inner.filter(([, y]) => y >= 2.4).map(([x, y]): Flat => [x, y]);
  const edge: Flat[] = [[-0.28, 2.4], [-0.1, 2.4], [0.1, 2.4], [0.28, 2.4], ...rim];
  const heading = ([x, y]: Flat): number => (Math.atan2(y - cy, x - cx) + Math.PI * 2) % (Math.PI * 2);
  const meets = (loop: readonly Flat[], a: number): Flat => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    let far = 0.05;
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!;
      const [ex, ey, fx, fy] = [q[0] - p[0], q[1] - p[1], p[0] - cx, p[1] - cy];
      const area = dx * -ey - dy * -ex;
      if (Math.abs(area) < 1e-9) return;
      const [t, k] = [(fx * -ey - fy * -ex) / area, (dx * fy - dy * fx) / area];
      if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) far = Math.max(far, t);
    });
    return [cx + dx * far, cy + dy * far];
  };
  /** How far the hole has burst towards the hoop at a heading, 0..1: jagged, and farther to its upper left. */
  const burst = (stage: 1 | 2) => (a: number): number => {
    const jag = Math.sin(a * 7 + stage) * 0.5 + Math.sin(a * 13 + stage * 2) * 0.5;
    return stage === 1 ? 0.4 + jag * 0.16 + 0.14 * Math.cos(a - 1.1) : 0.84 + jag * 0.1;
  };
  const turns = [...new Set([...TORN, ...edge].map((p) => Math.round(heading(p) * 1000) / 1000))].sort((a, b) => a - b);
  const at = ([x, y]: Flat, deep: number): Vec3 => [x, y, lean(y) - deep];
  const straw = (i: number): Look => ({ color: scale(blend(C.cane, C.straw, dice(i, 5, 9) * 0.45), 0.86 + dice(i, 6, 9) * 0.24) });
  turns.forEach((a, i) => {
    const b = i + 1 < turns.length ? turns[i + 1]! : turns[0]! + Math.PI * 2;
    const [p, q, r, s] = [meets(edge, a), meets(edge, b), meets(TORN, b), meets(TORN, a)];
    const between = (out: Flat, inn: Flat, k: number): Flat => [lerp(inn[0], out[0], k), lerp(inn[1], out[1], k)];
    const own = straw(Math.floor(i / 5));
    for (const [mesh_, near, far] of [[first, (): number => 0, burst(1)], [second, burst(1), burst(2)], [cane, burst(2), (): number => 1]] as const) {
      const [a1, b1, a0, b0] = [between(p, s, far(a)), between(q, r, far(b)), between(p, s, near(a)), between(q, r, near(b))];
      facet(mesh_, at(a1, 0), at(b1, 0), at(b0, 0), own);
      facet(mesh_, at(a1, 0), at(b0, 0), at(a0, 0), own);
    }
    // Torn ends curl forwards and are pale; behind them is nothing but the dark.
    const inwards = ([x, y]: Flat, k: number): Flat => [cx + (x - cx) * k, cy + (y - cy) * k];
    const curl = dice(i, 3, 5) < 0.45 ? 1 : 0;
    facet(first, at(s, 0), at(r, 0), at(inwards(r, 0.93), -0.02 * curl + 0.01), { color: scale(C.straw, 0.75) });
    facet(first, at(s, 0), at(inwards(r, 0.93), -0.02 * curl + 0.01), at(inwards(s, 0.93), 0.01), { color: scale(C.straw, 0.5) });
    facet(cane, at(inwards(p, 0.98), 0.13), at(inwards(q, 0.98), 0.13), [cx, cy, lean(cy) - 0.13], { color: C.black });
  });
  const inside = (loop: readonly Flat[], [x, y]: Flat, room: number): boolean => {
    const far = Math.hypot(x - cx, y - cy);
    const end = meets(loop, heading([x, y]));
    return far < Math.hypot(end[0] - cx, end[1] - cy) + room;
  };
  const spots: Parameters<typeof weave>[1][number][][] = [[], [], []];
  for (let r = 0; r < 23; r++) for (let c = -6; c <= 6; c++) {
    const [x, y] = [c * 0.0545, 2.46 + r * 0.0572];
    if (!inside(edge, [x, y], -0.05) || inside(TORN, [x, y], 0.035)) continue;
    const a = heading([x, y]);
    const [inn, out] = [meets(TORN, a), meets(edge, a)];
    const k = (Math.hypot(x - cx, y - cy) - Math.hypot(inn[0] - cx, inn[1] - cy)) / (Math.hypot(out[0] - inn[0], out[1] - inn[1]) || 1);
    spots[k < burst(1)(a) ? 0 : k < burst(2)(a) ? 1 : 2]!.push({ at: [x, y, lean(y) + 0.007], u: [1, 0, 0], v: [0, 1, 0], r: 0.0175 });
  }
  [first, second, cane].forEach((mesh_, i) => weave(mesh_, spots[i]!));
  // Broken ends of cane stand out around the hole, bent forwards by whatever came through it.
  TORN.forEach(([x, y], i) => {
    if (i % 2) return;
    const [dx, dy] = [(x - cx) * (1.1 - dice(i, 1, 23) * 0.5), (y - cy) * (1.1 - dice(i, 1, 23) * 0.5)];
    const root = at([x * 1.12, cy + (y - cy) * 1.12], -0.012);
    const tip = at([cx + dx, cy + dy], -0.05 - dice(i, 2, 23) * 0.07);
    const [ax, ay] = [-(y - cy) * 0.045, (x - cx) * 0.045];
    const look: Look = { color: scale(C.straw, 0.7 + dice(i, 3, 23) * 0.35) };
    const [p, q]: Vec3[] = [[root[0] - ax, root[1] - ay, root[2]], [root[0] + ax, root[1] + ay, root[2]]];
    facet(first, p!, q!, tip, look);
    facet(first, q!, p!, tip, { color: scale(C.cane, 0.45) });
  });
  // Where it has burst, ends of cane stand out all round. They wait behind the panel; those of the second mark smoulder.
  const ends = (stage: 1 | 2, count: number): { straws: PaintMesh; sparks: PaintMesh } => {
    const [straws, sparks] = [new PaintMesh(), new PaintMesh()];
    for (let i = 0; i < count; i++) {
      const a = ((i + dice(i, stage, 31) * 0.6) / count) * Math.PI * 2;
      const [inn, out] = [meets(TORN, a), meets(edge, a)];
      const place = (k: number): Flat => [lerp(inn[0], out[0], k), lerp(inn[1], out[1], k)];
      const own = Math.min(0.94, burst(stage)(a) + 0.04);
      const root = at(place(own), 0.02);
      // Those above hang down, those below stand up, and all of them lean out of it.
      const long = 0.1 + dice(i, stage, 37) * (stage === 1 ? 0.1 : 0.16);
      const [dx, dy] = [-Math.cos(a) * long * 0.7, -Math.sin(a) * long - 0.03];
      const tip: Vec3 = [root[0] + dx, root[1] + dy, root[2] + 0.03];
      const side: Vec3 = [-Math.sin(a) * 0.022, Math.cos(a) * 0.022, 0];
      const [p, q]: Vec3[] = [[root[0] - side[0], root[1] - side[1], root[2]], [root[0] + side[0], root[1] + side[1], root[2]]];
      facet(straws, p!, q!, tip, { color: scale(C.straw, 0.6 + dice(i, 3, 29) * 0.4) });
      facet(straws, q!, p!, tip, { color: scale(C.cane, 0.4) });
      if (stage < 2) continue;
      const part = (from: Vec3): Vec3 => [lerp(tip[0], from[0], 0.34), lerp(tip[1], from[1], 0.34), lerp(tip[2], from[2], 0.34) + 0.006];
      facet(sparks, part(p!), part(q!), [tip[0], tip[1], tip[2] + 0.006], { color: C.ember });
    }
    return { straws, sparks };
  };
  const [one, two] = [ends(1, 19), ends(2, 23)];
  // The outer hoop bursts at its top. Each half springs up through the collar and ends in long splinters.
  const horn = (seed: number): PaintMesh => {
    const mesh_ = new PaintMesh();
    const line = Array.from({ length: 9 }, (_, i): Vec3 => {
      const k = i / 8;
      return [HORN[0] + Math.sin(k * 2.6) * 0.24 - k * 0.02, HORN[1] + k * 1.12, HORN[2] + Math.sin(k * 3.1) * 0.05];
    });
    const radii = line.map((_, i) => lerp(0.05, 0.036, i / 8));
    tube(mesh_, line, radii, [0, 0, 1], bentwood(seed), 7);
    const end = line[8]!;
    for (let i = 0; i < 5; i++) {
      const b = (i / 5) * Math.PI * 2 + seed;
      const [c, d] = [Math.cos(b) * 0.034, Math.sin(b) * 0.034];
      const tip: Vec3 = [end[0] - 0.05 + c * 1.6, end[1] + 0.1 + dice(i, 4, seed) * 0.12, end[2] + d * 1.6];
      const root: Vec3[] = [[end[0] + c - d * 0.6, end[1] - 0.03, end[2] + d + c * 0.6], [end[0] + c + d * 0.6, end[1] - 0.03, end[2] + d - c * 0.6], [end[0], end[1] - 0.03, end[2]]];
      root.forEach((p, n) => facet(mesh_, root[(n + 1) % 3]!, p, tip, { color: scale(blend(C.pale, C.straw, 0.35), 0.9 + (n % 2) * 0.2) }));
    }
    return light(mesh_, { warm: 0 });
  };

  const eyes = new PaintMesh();
  const almond: Flat[] = [[0.028, 3.105], [0.065, 3.083], [0.118, 3.1], [0.152, 3.125], [0.176, 3.2], [0.1, 3.158]];
  const ball_: Flat[] = [[0.085, 3.1], [0.118, 3.106], [0.132, 3.13], [0.118, 3.155], [0.088, 3.143], [0.076, 3.12]];
  for (const [shape, proud, color] of [[almond, 0, C.ember], [ball_, 0.012, C.spark]] as const) {
    const left = new PaintMesh();
    decal(left, (_x, y) => lean(y) - 0.055, shape, proud, { color });
    eyes.take(left);
    eyes.take(mirrored(left));
  }
  return [
    { bone: "back", mesh }, { bone: "back", mesh: cane }, { bone: "eyes", lit: "threat", mesh: eyes }, { bone: "panel1", mesh: first }, { bone: "panel2", mesh: second },
    { bone: "ends1", mesh: one.straws }, { bone: "ends2", mesh: two.straws }, { bone: "ends2", lit: "threat", mesh: two.sparks }, { bone: "hornL", mesh: horn(67) }, { bone: "hornR", mesh: mirrored(horn(69)) },
  ];
}

function lampParts(): Part[] {
  const [iron, globe] = [new PaintMesh(), new PaintMesh()];
  iron.lathe(0, 0, 0, [[0.045, 1.86], [0.045, 1.83], [0.013, 1.81], [0.013, 1.6]], { color: C.iron, map: 201 }, 6);
  tube(iron, Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin((i / 8) * Math.PI * 2) * 0.026, 1.578 + Math.cos((i / 8) * Math.PI * 2) * 0.026, 0]), Array.from({ length: 9 }, () => 0.009), [0, 0, 1], () => ({ color: C.iron }), 4, "none");
  iron.lathe(0, 0, 0, [[0.0, 1.556], [0.09, 1.552], [0.127, 1.535], [0.127, 1.505], [0.11, 1.495]], { color: blend(C.iron, C.brass, 0.35), map: 201 }, 10);
  iron.lathe(0, 0, 0, [[0.05, 1.115], [0.03, 1.092], [0.0, 1.082]], { color: C.brass, map: 201 }, 8);
  // Ten sides and seven rows; every second row is turned by half a side, so that it is cut like a lamp of coloured glass.
  const [sides, r] = [10, 0.212];
  const rows = [-0.94, -0.62, -0.26, 0.12, 0.5, 0.86].map((k) => (k * Math.PI) / 2);
  const point = (n: number, i: number, wide: number): Vec3 => {
    const a = ((i + (n % 2) / 2) / sides) * Math.PI * 2;
    return [Math.sin(a) * Math.cos(rows[n]!) * wide, LAMP[1] + Math.sin(rows[n]!) * wide, Math.cos(a) * Math.cos(rows[n]!) * wide];
  };
  // Two fields that share a level edge are one diamond of one value, the heart of the lamp the brightest; strips of darker glass run between them.
  const diamond = (n: number, i: number): Look => {
    const heart = 1 - Math.abs(n - 2.5) / 3;
    return { color: blend(blend(C.dusk, C.amber, 0.1 + heart * 0.45), dice(n, (i + sides) % sides, 77) > 0.5 ? C.core : C.dusk, 0.3) };
  };
  const lead: Look = { color: C.lead };
  const field = (left: Vec3, right: Vec3, tip: Vec3, look: Look): void => {
    const part = (k: number): Vec3 => [0, 1, 2].map((n) => lerp(left[n]!, right[n]!, k)) as unknown as Vec3;
    const [a, b] = [part(0.13), part(0.87)];
    const top = [0, 1, 2].map((n) => lerp(tip[n]!, (left[n]! + right[n]!) / 2, 0.13)) as unknown as Vec3;
    facet(globe, a, b, top, look);
    facet(globe, left, a, top, lead);
    facet(globe, left, top, tip, lead);
    facet(globe, b, right, tip, lead);
    facet(globe, b, tip, top, lead);
  };
  for (let n = 0; n < rows.length - 1; n++) {
    const odd = n % 2;
    for (let i = 0; i < sides; i++) {
      const [low, next] = [point(n, i, r), point(n, i + 1, r)];
      // One field stands on the lower row, the other hangs from the upper one, half a side further.
      field(low, next, point(n + 1, i + odd, r), diamond(n, i));
      field(point(n + 1, i + odd, r), point(n + 1, i + odd - 1, r), low, diamond(n + 1, i + odd - 1));
      if (n === 0) facet(globe, next, low, [0, LAMP[1] - r, 0], lead);
    }
  }
  return [{ bone: "lamp", mesh: iron }, { bone: "lamp", lit: "weak", mesh: globe }];
}

// ---------- The coat ----------

type Point = readonly [x: number, z: number, more?: number];
/** Half of the jacket, on its left: heights, and at each one points from the opening over the side to the back. */
const JACKET: readonly (readonly [up: number, points: readonly Point[]])[] = [
  [3.93, [[0.26, -0.64, -0.03], [0.32, -0.66], [0.37, -0.7], [0.37, -0.77], [0.33, -0.85], [0.18, -0.9], [0, -0.9]]],
  [3.79, [[0.37, -0.56, 0.0], [0.47, -0.585, 0.03], [0.585, -0.655], [0.62, -0.78], [0.55, -0.92], [0.3, -1.0], [0, -1.01]]],
  [3.55, [[0.44, -0.44, 0], [0.6, -0.465, 0], [0.77, -0.55, 0.01], [0.862, -0.74, 0.02], [0.78, -0.96, 0.01], [0.42, -1.12], [0, -1.14]]],
  [3.12, [[0.5, -0.38], [0.63, -0.37], [0.74, -0.5], [0.77, -0.76], [0.71, -1.02], [0.4, -1.15], [0, -1.17]]],
  [2.6, [[0.53, -0.35], [0.66, -0.35], [0.76, -0.5], [0.775, -0.76], [0.725, -1.04], [0.42, -1.18], [0, -1.19]]],
  [2.15, [[0.65, -0.31], [0.72, -0.35], [0.765, -0.52], [0.775, -0.78], [0.745, -1.06], [0.42, -1.2], [0, -1.21]]],
  [1.72, [[0.74, -0.29, 0.02], [0.77, -0.36, 0], [0.775, -0.54, -0.03], [0.775, -0.8, -0.06], [0.765, -1.09, -0.04], [0.43, -1.22, 0.12], [0, -1.22, 0.14]]],
];
const [COLS, ROWS] = [19, 12];
/** How far each column of the cloth stands out, 1, or lies in, -1: broad falls with narrow folds between them, none like the next. */
const FALLS = [0.1, 0.5, -0.9, 0.7, 0.35, -1, 0.55, 0.9, -0.6, 0.2, 0.8, -1, 0.4, 0.75, -0.75, 0.3, 0.6, -0.8, 0] as const;

function jacketHalf(seed: number): { grid: Vec3[][]; mesh: PaintMesh } {
  // Along a row it is bent, between rows straight, so that its facets stay long.
  const along = (points: readonly Point[], k: number): Point => {
    const n = Math.min(points.length - 2, Math.floor(k));
    const [a, b, c, d] = [points[Math.max(0, n - 1)]!, points[n]!, points[n + 1]!, points[Math.min(points.length - 1, n + 2)]!];
    const t = k - n;
    const of = (i: 0 | 1 | 2): number => {
      const [p, q, r, s] = [a[i] ?? 0, b[i] ?? 0, c[i] ?? 0, d[i] ?? 0];
      return 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
    };
    return [of(0), of(1), of(2)];
  };
  const ups = JACKET.map(([up]) => up);
  const falls = Array.from({ length: ROWS }, (): number[] => Array.from({ length: COLS }, () => 0));
  const grid = Array.from({ length: ROWS }, (_, r) => {
    const k = (r / (ROWS - 1)) * (ups.length - 1);
    const n = Math.min(ups.length - 2, Math.floor(k));
    return Array.from({ length: COLS }, (_v, c): Vec3 => {
      const place = (c / (COLS - 1)) * 6;
      const own = c === 0 || c === COLS - 1 ? FALLS[c]! : FALLS[(c + (seed % 2 ? 0 : 7)) % (COLS - 1)] ?? 0;
      const [a, b] = [along(JACKET[n]![1], place), along(JACKET[n + 1]![1], place)];
      const [x, z, more] = [0, 1, 2].map((i) => lerp(a[i] ?? 0, b[i] ?? 0, k - n)) as [number, number, number];
      const up = lerp(ups[n]!, ups[n + 1]!, k - n) + more;
      // Folds run down from the shoulders and get deeper towards the hem.
      const deep = own * lerp(0.008, 0.046, smooth(3.7, 2.1, up)) * (Math.abs(place - 3) < 1 ? 0.45 : 1) * (0.75 + 0.5 * dice(Math.floor(r / 3), c, seed));
      falls[r]![c] = own * lerp(0.35, 1, smooth(3.7, 2.7, up)) * (0.75 + 0.5 * dice(Math.floor(r / 3), c, seed));
      const [ox, oz] = [x, z + 0.76];
      const out = Math.hypot(ox, oz) || 1;
      const torn = r === ROWS - 1 ? (c % 2 ? 0 : 0.12) * (0.4 + dice(c, 2, seed)) : 0;
      return c === COLS - 1 ? [0, up - torn, z] : [x + (ox / out) * deep, up - torn, z + (oz / out) * deep];
    });
  });
  return { grid, mesh: whole(sheet(grid, 0.022, tweed(seed, (r, c) => (falls[r]![c]! + falls[r]![Math.min(COLS - 1, c + 1)]!) / 2), lined(seed + 1), 0)) };
}

function jacket(): Part[] {
  const [left, right] = [jacketHalf(101).mesh, mirrored(jacketHalf(131).mesh)];
  const cloth = whole([left, right]);
  const more = new PaintMesh();
  // What reaches past the edge of the cloth lies on its last bit.
  const on = (way: 1 | -1): ((x: number, y: number) => number) => {
    const surface = surfaceOf(cloth, way);
    return (x, y) => Array.from({ length: 30 }, (_, i) => surface(x * (1 - i * 0.012), y)).find(Number.isFinite) ?? -0.76;
  };
  const [front, behind] = [on(1), on(-1)];
  const seam: Look = { color: scale(C.fold, 0.55) };
  // Behind: a seam down the middle, a patch that somebody once sewed on, and tears, through one of which the cane shows.
  strip(more, behind, [[0, 3.8], [0.004, 3.3], [-0.004, 2.75], [0, 2.55], [0, 2.36], [0, 2.1], [0, 1.92], [0.002, 1.75]], 0.007, 0.012, seam, -1);
  strip(more, behind, [[-0.72, 3.5], [-0.4, 3.62], [0, 3.66], [0.4, 3.62], [0.72, 3.5]], 0.007, 0.012, seam, -1);
  const patch: Flat[] = [[-0.5, 3.69], [-0.74, 3.55], [-0.7, 3.37], [-0.47, 3.46]];
  decal(more, behind, patch, 0.022, { color: C.patch }, -1);
  patch.forEach((p, i) => {
    const q = patch[(i + 1) % 4]!;
    for (const k of [0.2, 0.5, 0.8]) {
      const [x, y] = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
      const [dx, dy] = [(q[1] - p[1]) * 0.12, -(q[0] - p[0]) * 0.12];
      strip(more, behind, [[x - dx, y - dy], [x + dx, y + dy]], 0.006, 0.03, { color: C.thread }, -1);
    }
  });
  const tear = (corners: readonly Flat[], way: 1 | -1, cloth_: typeof front): void => {
    const [cx, cy] = [corners.reduce((s, p) => s + p[0], 0) / corners.length, corners.reduce((s, p) => s + p[1], 0) / corners.length];
    decal(more, cloth_, corners.map(([x, y], i): Flat => [cx + (x - cx) * (1.24 + dice(i, 1, 6) * 0.2), cy + (y - cy) * (1.12 + dice(i, 2, 6) * 0.1)]), 0.014, { color: C.worn }, way);
    decal(more, cloth_, corners, 0.024, { color: C.lining }, way);
  };
  tear([[-0.37, 3.52], [-0.5, 3.36], [-0.54, 3.12], [-0.46, 3.2], [-0.38, 3.12], [-0.35, 3.3]], -1, behind);
  strip(more, behind, [[-0.4, 3.46], [-0.45, 3.3], [-0.45, 3.2]], 0.016, 0.034, { color: C.cane }, -1);
  tear([[0.34, 2.42], [0.2, 2.5], [0.09, 2.3], [0.2, 2.12], [0.29, 2.06], [0.31, 2.24]], -1, behind);
  tear([[-0.55, 2.4], [-0.61, 2.28], [-0.58, 2.18], [-0.52, 2.3]], -1, behind);
  tear([[0.6, 3.63], [0.53, 3.6], [0.44, 3.45], [0.55, 3.52]], -1, behind);
  // In front: a breast pocket, a lower one, and two buttons of three.
  strip(more, front, [[0.6, 2.93], [0.68, 2.95], [0.75, 2.985]], 0.012, 0.014, { color: C.worn });
  strip(more, front, [[0.6, 2.9], [0.68, 2.92], [0.75, 2.955]], 0.009, 0.016, seam);
  strip(more, front, [[-0.76, 2.34], [-0.69, 2.33], [-0.61, 2.32]], 0.013, 0.014, { color: C.worn });
  for (const [x, y] of [[0.585, 2.66], [0.6, 2.42]] as const) decal(more, front, Array.from({ length: 6 }, (_, i): Flat => [x + Math.cos((i / 6) * 6.283) * 0.025, y + Math.sin((i / 6) * 6.283) * 0.025]), 0.022, { color: C.grain });
  // Cloth is worn pale along its hem and its shoulders, and dark where it lies in folds.
  const wear = (mesh: PaintMesh): PaintMesh => light(tone(mesh, (p, c) => scale(blend(c, C.worn, share(0.02, 0.05, Math.max(...c)) * (0.34 * smooth(3.4, 3.85, p[1]) + 0.25 * smooth(1.95, 1.6, p[1]) + 0.3 * share(0.62, 0.9, cloud(p, 3.1, 2)))), lerp(0.7, 1.14, share(1.6, 3.4, p[1])))), { low: 0.62, high: 1.35, warm: 0.35 });
  // The skirt behind bends in two places, so that it swings in a curve; the pieces meet where the upper bone has all of it.
  const hang: Part["bend"] = ([x, y, z]) => {
    const behindIt = z < -0.8;
    return { bone: behindIt ? "hemB" : x > 0 ? "hemL" : "hemR", share: (behindIt ? smooth(2.85, 2.38, y) : smooth(2.65, 1.75, y)) * smooth(0, 0.16, Math.abs(z + 0.8)) };
  };
  const falls: Part["bend"] = ([, y, z]) => ({ bone: "tail", share: smooth(2.12, 1.76, y) * smooth(-0.99, -1.09, z) });
  const halves = (mesh: PaintMesh): Part[] => {
    const [upper, lower] = [new PaintMesh(), new PaintMesh()];
    for (let i = 0; i < mesh.data.length; i += 42) {
      const corner = (k: number, n: number): number => mesh.data[i + k * 14 + n]!;
      const low = Math.min(corner(0, 1), corner(1, 1), corner(2, 1)) < 2.12 && Math.max(corner(0, 2), corner(1, 2), corner(2, 2)) < -0.96;
      (low ? lower : upper).data.push(...mesh.data.slice(i, i + 42));
    }
    return [{ bone: "coat", mesh: upper, bend: hang }, { bone: "hemB", mesh: lower, bend: falls }];
  };
  return [...halves(wear(cloth)), ...halves(more), { bone: "coat", mesh: collar(front) }];
}

function collar(front: (x: number, y: number) => number): PaintMesh {
  const mesh = new PaintMesh();
  const half = new PaintMesh();
  const four = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void => {
    facet(half, a, b, c, look);
    facet(half, a, c, d, look);
  };
  // Its fold runs from the opening around the neck; from there it falls outwards over the shoulders.
  const fold: Vec3[] = [[0.48, 3.42, -0.44], [0.45, 3.6, -0.47], [0.4, 3.78, -0.55], [0.32, 3.92, -0.64], [0.22, 3.98, -0.72], [0.11, 4.0, -0.765], [0, 4.0, -0.78]];
  const fall: Vec3[] = [[0.505, 3.44, -0.43], [0.585, 3.53, -0.42], [0.54, 3.76, -0.54], [0.48, 3.86, -0.68], [0.37, 3.875, -0.87], [0.18, 3.85, -0.98], [0, 3.84, -1.01]];
  // What one sees from the front is the stand of the collar, a hand high, rubbed pale by a neck; only below it begins the lining.
  const foot: Vec3[] = [[0.445, 3.4, -0.455], [0.405, 3.55, -0.49], [0.345, 3.7, -0.565], [0.265, 3.805, -0.66], [0.18, 3.858, -0.725], [0.09, 3.878, -0.765], [0, 3.88, -0.775]];
  const deep: Vec3[] = foot.map(([x, y, z]): Vec3 => [x * 1.02, y - 0.12, z - 0.075]);
  const paint = tweed(151, (_r, c) => [0.4, -0.15, 0.55, 0.1, 0.5, 0.2][c]!, blend(C.coat, C.worn, 0.2));
  for (let i = 0; i < fold.length - 1; i++) {
    const [a, b, c, d] = [fold[i]!, fold[i + 1]!, fall[i + 1]!, fall[i]!];
    four(d, c, b, a, paint(1, i));
    const under = ([x, y, z]: Vec3): Vec3 => [x * 0.985, y - 0.022, z + 0.012];
    facet(half, under(c), under(d), d, { color: C.fold });
    facet(half, under(c), d, c, { color: C.fold });
    // A pale edge along the top, then the band, then the dark.
    const edge = (n: number): Vec3 => [lerp(fold[n]![0], foot[n]![0], 0.16), lerp(fold[n]![1], foot[n]![1], 0.16), lerp(fold[n]![2], foot[n]![2], 0.16) + 0.004];
    four(a, b, edge(i + 1), edge(i), { color: C.worn });
    four(edge(i), edge(i + 1), foot[i + 1]!, foot[i]!, { color: scale(blend(C.coat, C.fold, i % 2 ? 0.12 : 0.3), 1.05) });
    four(foot[i]!, foot[i + 1]!, deep[i + 1]!, deep[i]!, { color: scale(C.lining, i % 2 ? 1.2 : 0.9) });
  }
  // The lapel: from the notch down to where it runs out into the edge of the coat, on which it lies a finger thick.
  const ups = [3.45, 3.32, 3.12, 2.9, 2.68, 2.42] as const;
  const [edge, outer] = [[0.475, 0.485, 0.497, 0.51, 0.522, 0.56], [0.5, 0.655, 0.64, 0.615, 0.588, 0.566]] as const;
  const flap = tweed(157, (r) => [0.5, 0.25, 0.45, 0.1, -0.1][r]!, blend(C.coat, C.worn, 0.3));
  const cloth = (x: number, y: number): number => {
    const far = Array.from({ length: 12 }, (_, i) => front(x + i * 0.012, y)).find((z) => Number.isFinite(z) && z > -0.62);
    return far ?? -0.4;
  };
  const row = ups.map((y, i): { a: Vec3; m: Vec3; d: Vec3; lift: number } => {
    const [x0, x1] = [edge[i]!, outer[i]!];
    const [z0, zm, z1] = [cloth(x0 + 0.05, y), cloth((x0 + x1) / 2, y), cloth(x1, y)];
    // It rolls: thickest in its middle.
    const lift = i === ups.length - 1 ? 0.012 : 0.02;
    return { a: [x0, y, z0 + 0.016], m: [(x0 + x1) / 2, y - 0.01, Math.max(zm, (z0 + z1) / 2) + 0.03], d: [x1, y - (i === 1 ? 0.0 : 0.012), z1 + lift], lift };
  });
  for (let i = 0; i < row.length - 1; i++) {
    const [p, q] = [row[i]!, row[i + 1]!];
    four(p.a, q.a, q.m, p.m, flap(i, 1));
    four(p.m, q.m, q.d, p.d, flap(i, 2));
    const low = ({ d, lift }: typeof p): Vec3 => [d[0] + 0.004, d[1], d[2] - lift - 0.006];
    four(p.d, q.d, low(q), low(p), { color: scale(blend(C.coat, C.fold, 0.55), 0.9) });
    // The edge of the coat under it, for whoever looks in from the side.
    const back = ({ a }: typeof p): Vec3 => [a[0] + 0.012, a[1], a[2] - 0.05];
    four(p.a, back(p), back(q), q.a, { color: blend(C.coat, C.fold, 0.4) });
  }
  // The notch between collar and lapel.
  facet(half, [0.505, 3.452, row[0]!.d[2] + 0.012], [0.655, 3.338, row[1]!.d[2] + 0.012], [0.6, 3.42, row[1]!.d[2] + 0.004], { color: scale(C.fold, 0.6) });
  mesh.take(half);
  mesh.take(mirrored(half));
  return light(mesh, { low: 0.75, high: 1.3, warm: 0 });
}

/**
 * An empty sleeve on its left: where the middle of each ring is, half how wide and deep it is, and how far its outer side
 * is raised. The first ones stand in the armhole, inside the coat, so that the shoulder runs into the sleeve without a step.
 */
const SLEEVE = [
  [3.32, 0.665, -0.735, 0.2, 0.19, 1.05], [3.31, 0.735, -0.733, 0.222, 0.222, 0.84], [3.23, 0.785, -0.725, 0.216, 0.222, 0.62], [3.1, 0.832, -0.71, 0.2, 0.215, 0.4],
  [2.92, 0.872, -0.692, 0.188, 0.205, 0.2], [2.74, 0.908, -0.668, 0.182, 0.198, 0.08], [2.58, 0.937, -0.645, 0.184, 0.199, 0], [2.46, 0.957, -0.628, 0.188, 0.207, 0], [2.36, 0.974, -0.612, 0.179, 0.194, 0], [2.27, 0.99, -0.597, 0.185, 0.2, 0], [2.16, 1.003, -0.58, 0.173, 0.186, 0],
  [1.98, 1.012, -0.556, 0.169, 0.182, 0], [1.78, 1.02, -0.533, 0.165, 0.178, 0], [1.56, 1.025, -0.505, 0.163, 0.176, 0], [1.36, 1.025, -0.48, 0.163, 0.172, 0], [1.18, 1.027, -0.468, 0.165, 0.175, 0], [1.04, 1.028, -0.459, 0.168, 0.178, 0], [0.9, 1.03, -0.45, 0.172, 0.182, 0],
] as const;
const RAGS = {
  L: [0.1, 0.02, 0.19, 0.03, 0.12, -0.05, 0.16, 0.0, 0.07, -0.09, 0.09, 0.03, 0.2, -0.02],
  R: [0.03, 0.15, -0.02, 0.2, 0.02, 0.1, -0.07, 0.13, -0.04, 0.05, -0.1, 0.17, 0.0, 0.12],
} as const;

function sleeve(side: "L" | "R"): Part[] {
  const [sides, seed] = [14, side === "L" ? 171 : 193];
  // Creases wind around it, close together where the elbow was.
  const crease = (y: number, a: number): number => {
    const elbow = smooth(2.75, 2.45, y) * smooth(1.95, 2.25, y);
    return (Math.sin(a * 3 + y * 5.5 + seed) * 0.6 + Math.sin(a * 5 - y * 3 + seed * 2) * 0.4) * lerp(0.3, 1, smooth(3.35, 2.9, y)) * (1 + elbow * 0.8);
  };
  const angle = (i: number): number => ((i + 0.5) / sides) * Math.PI * 2;
  const ring = (n: number, k: number, torn: boolean): Vec3[] => {
    const [y, x, z, w, d, raised] = SLEEVE[n]!;
    return Array.from({ length: sides }, (_, i): Vec3 => {
      const a = angle(i);
      const much = k * (1 + 0.055 * crease(y, a));
      return [x + Math.sin(a) * w * much * Math.cos(raised), y - (torn ? RAGS[side][i]! : 0) + Math.sin(a) * w * much * Math.sin(raised), z + Math.cos(a) * d * much];
    });
  };
  const last = SLEEVE.length - 1;
  // Rings go from the hem upwards, as `loft` wants them.
  const piece = (from: number, to: number, bone: string, bend: Part["bend"]): Part => {
    const mesh = new PaintMesh();
    const rings = Array.from({ length: to - from + 1 }, (_, i) => ring(to - i, 1, to - i === last));
    const paint = tweed(seed, (r, i) => (crease(SLEEVE[r]![0], angle(i)) + crease(SLEEVE[Math.max(0, r - 1)]![0], angle(i + 1))) * 0.62);
    loft(mesh, rings, (r, i) => paint(to - r, i), "none");
    if (to === last) {
      // Nobody's hand is in it: its inside is dark, as far up as one can look.
      const dark = [last - 3, last - 2, last - 1, last].map((n) => ring(n, 0.93, n === last));
      loft(mesh, dark.map((points) => [...points].reverse()).reverse(), (r, i) => ({ color: scale(C.lining, r > 1 ? 0.45 : 0.9 + dice(r, i, seed) * 0.4) }), "last");
      const [outside, inside] = [ring(last, 1, true), ring(last, 0.93, true)];
      outside.forEach((p, i) => {
        const j = (i + 1) % sides;
        facet(mesh, inside[i]!, inside[j]!, outside[j]!, { color: C.worn });
        facet(mesh, inside[i]!, outside[j]!, p, { color: C.worn });
      });
      // A hole worn into the cuff, with a pale frayed edge, and threads that hang out of the hem.
      const [cx, cy, cz] = [SLEEVE[last - 2]![1], SLEEVE[last - 1]![0] + 0.06, SLEEVE[last - 2]![2]];
      const on = (a: number, y: number, far: number): Vec3 => [cx + Math.sin(a) * (0.172 + far), y, cz + Math.cos(a) * (0.182 + far)];
      for (const [size, far, color] of [[1.35, 0.006, C.worn], [1, 0.011, scale(C.lining, 0.6)]] as const) {
        const hole = [[0.32, 0.1], [0.08, 0.13], [-0.18, 0.06], [-0.26, -0.05], [-0.02, -0.12], [0.24, -0.06]].map(([a, y]) => on(0.62 + a! * size, cy + y! * size, far));
        hole.forEach((p, i) => facet(mesh, hole[(i + 1) % 6]!, p, on(0.62, cy, far + 0.004), { color }));
      }
      for (const i of [1, 5, 9, 12]) {
        const p = outside[i]!;
        const long = 0.1 + dice(i, 4, seed) * 0.1;
        for (const w of [0.006, -0.006]) facet(mesh, [p[0] - w, p[1] + 0.02, p[2]], [p[0] + w, p[1] + 0.02, p[2]], [p[0] + (dice(i, 5, seed) - 0.5) * 0.06, p[1] - long, p[2]], { color: scale(C.thread, 0.6) });
      }
    }
    const worn = light(tone(mesh, (p, c) => scale(blend(c, C.worn, 0.3 * smooth(1.05, 0.7, p[1]) + 0.25 * smooth(3.3, 3.5, p[1]) + 0.3 * smooth(2.6, 2.4, p[1]) * smooth(2.1, 2.3, p[1]) + 0.2 * share(0.62, 0.9, cloud(p, 4, seed))), lerp(0.7, 1.12, share(0.7, 3.3, p[1])))), { low: 0.62, high: 1.35, warm: 0.4 });
    return { bone, mesh: side === "L" ? worn : mirrored(worn), bend };
  };
  // How far along the arm a place of the shoulder lies.
  const past = ([x, y]: Vec3): number => (Math.abs(x) - 0.7) * 0.64 - (y - 3.34) * 0.77;
  return [
    piece(0, 3, "coat", (p) => ({ bone: `sleeve${side}`, share: smooth(-0.03, 0.2, past(p)) })),
    piece(3, 13, `sleeve${side}`, ([, y]) => ({ bone: `fore${side}`, share: smooth(2.72, 2.0, y) })),
    piece(13, last, `fore${side}`, ([, y]) => ({ bone: `cuff${side}`, share: smooth(1.58, 1.14, y) })),
  ];
}

export const chairParts = (): Part[] => [...seat(), ...backrest(), ...lampParts(), ...jacket(), ...sleeve("L"), ...sleeve("R"), ...LEG_NAMES.flatMap(leg)];
