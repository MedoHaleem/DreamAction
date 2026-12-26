import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";

/**
 * The Tin Hussar's bones and shape, in metres: 1.95 m to the tip of his plume. No painting of him exists, so these numbers
 * are the reference. He is modelled at attention, his musket level, as it lies on his drum when he aims.
 */

/** Where his joints are. His legs are stiff from hip to ankle, and each foot stands on its half of a toy's round base. */
export const HIP: Vec3 = [0.115, 0.76, 0];
export const ANKLE: Vec3 = [0.115, 0.1, 0];
export const LEG = HIP[1] - ANKLE[1];
export const SHOULDER: Vec3 = [0.245, 1.165, 0];
export const ELBOW: Vec3 = [0.285, 0.93, -0.02];
export const FIST: Vec3 = [0.29, 0.69, 0.02];
/** The key turns about this place, and the drum's middle is here. */
export const KEY: Vec3 = [0, 1.07, -0.2];
export const DRUM: Vec3 = [0, 0.93, 0.19];
/** On the musket as modelled: where his right hand holds it, where his left does, and its muzzle. */
export const GRIP: Vec3 = [-0.14, 1.32, 0.2];
export const FORE: Vec3 = [-0.14, 1.305, 0.5];
export const MUZZLE: Vec3 = [-0.14, 1.345, 1.17];
export const STICK: Vec3 = [0.3, 1.32, 0.3];
/** The half of his base under each foot, from the middle of the whole. */
export const BASE = 0.27;

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "hips", parent: "root", at: [0, 0.76, 0] },
  { name: "chest", parent: "hips", at: [0, 0.8, 0] },
  { name: "drum", parent: "chest", at: DRUM },
  { name: "head", parent: "chest", at: [0, 1.26, 0] },
  { name: "shako", parent: "head", at: [0, 1.47, 0] },
  { name: "plume", parent: "shako", at: [0, 1.68, 0.12] },
  { name: "key", parent: "chest", at: KEY },
  { name: "gun", parent: "chest", at: GRIP },
  { name: "cork", parent: "gun", at: MUZZLE },
  { name: "stick", parent: "chest", at: STICK },
  ...([["L", 1], ["R", -1]] as const).flatMap(([side, way]): Bone[] => [
    { name: `leg${side}`, parent: "root", at: [HIP[0] * way, HIP[1], HIP[2]] },
    { name: `foot${side}`, parent: "root", at: [ANKLE[0] * way, ANKLE[1], ANKLE[2]] },
    { name: `arm${side}`, parent: "chest", at: [SHOULDER[0] * way, SHOULDER[1], SHOULDER[2]] },
    { name: `fore${side}`, parent: `arm${side}`, at: [ELBOW[0] * way, ELBOW[1], ELBOW[2]] },
  ]),
];

// ---------- Paint ----------

const C = {
  tunic: hex("#93303c"), wine: hex("#6d2231"), navy: hex("#39456b"), night: hex("#1f2740"), black: hex("#2b2c38"), sheen: hex("#4b4e62"),
  cream: hex("#d9cfb4"), bone: hex("#b3a88c"), brass: hex("#a08447"), dull: hex("#6d5a35"), lead: hex("#8d96a8"), dark: hex("#565e70"),
  skin: hex("#d8b9a0"), blush: hex("#b9655c"), moss: hex("#4d6152"), wood: hex("#6b4631"), rust: hex("#4c3024"), cork: hex("#b98b5c"),
  amber: hex("#ff9d24"), honey: hex("#ffc04a"), burnt: hex("#d86d14"), ember: hex("#ff4a22"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** One colour laid in lighter and darker facets, some leaning to another. */
const coat = (base: Rgb, seed: number, other: Rgb = base, much = 0.25): Paint => (r, i) => {
  const [a, b] = [0.7 * dice(i, 1, seed) + 0.3 * dice(r, i, seed), dice(i, 2 + r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.8 : b * 0.15), 0.76 + a * 0.5), map: FINE_STROKES };
};
const flat = (color: Rgb): Look => ({ color, map: FINE_STROKES });

// ---------- Forms ----------

/** A place with three ways of its own: `w` along the thing, `u` and `v` across it. */
interface Frame { at: Vec3; u: Vec3; v: Vec3; w: Vec3 }
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const frameOf = (at: Vec3, to: Vec3, across: Vec3): Frame => {
  const w = norm(less(to, at));
  const k = across[0] * w[0] + across[1] * w[1] + across[2] * w[2];
  const u = norm([across[0] - w[0] * k, across[1] - w[1] * k, across[2] - w[2] * k]);
  return { at, u, v: cross(u, w), w };
};
const on = ({ at, u, v, w }: Frame, a: number, b: number, d: number): Vec3 => [0, 1, 2].map((k) => at[k]! + u[k]! * a + v[k]! * b + w[k]! * d) as unknown as Vec3;
type Flat = readonly (readonly [a: number, b: number])[];
const round = (ru: number, rv: number, sides: number, turn = 0): Flat => Array.from({ length: sides }, (_, i) => {
  const a = turn + (i / sides) * Math.PI * 2;
  return [Math.sin(a) * ru, Math.cos(a) * rv] as const;
});
const lay = (f: Frame, corners: Flat, d: number): Vec3[] => corners.map(([a, b]) => on(f, a, b, d));
/** Upright, or out of his front or his back, at a place. */
const upright = (x: number, y: number, z: number): Frame => frameOf([x, y, z], [x, y + 1, z], [1, 0, 0]);
const facing = (x: number, y: number, z: number, way: 1 | -1 = 1): Frame => frameOf([x, y, z], [x, y, z + way], [1, 0, 0]);

/** A skin over rings, and where the paint has come off along its edges, the lead. `worn` is how many of its facets have lost some. */
function painted(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], look: Paint | Look, ends: "both" | "first" | "last" | "none", worn = 0, seed = 1): void {
  loft(mesh, rings, look, ends);
  for (let r = 0; r < rings.length - 1 && worn; r++) for (let i = 0; i < rings[r]!.length; i++) {
    if (dice(r, i, seed + 50) > worn) continue;
    const j = (i + 1) % rings[r]!.length;
    chip(mesh, [rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!], seed + r * 13 + i);
  }
}
/** A flake gone from a four-cornered face, at one of its edges. */
function chip(mesh: PaintMesh, [a, b, c, d]: readonly [Vec3, Vec3, Vec3, Vec3], seed: number): void {
  const out = norm(cross(less(b, a), less(d, a)));
  const at = (s: number, t: number): Vec3 => [0, 1, 2].map((k) => (a[k]! * (1 - s) + b[k]! * s) * (1 - t) + (d[k]! * (1 - s) + c[k]! * s) * t + out[k]! * 0.0025) as unknown as Vec3;
  const [s, top, wide, deep] = [0.15 + dice(seed, 1, 7) * 0.45, dice(seed, 2, 7) < 0.6, 0.2 + dice(seed, 3, 7) * 0.4, 0.22 + dice(seed, 4, 7) * 0.4];
  const row = (k: number): number => (top ? 1 - k * deep : k * deep);
  const corners = [at(s, row(0)), at(Math.min(1, s + wide), row(0)), at(Math.min(1, s + wide * 0.85), row(0.6)), at(s + wide * 0.4, row(1)), at(Math.max(0, s - 0.08), row(0.45))];
  if (top) corners.reverse();
  const look = flat(scale(dice(seed, 5, 7) < 0.4 ? C.dark : C.lead, 0.85 + dice(seed, 6, 7) * 0.35));
  for (let i = 1; i < corners.length - 1; i++) facet(mesh, corners[0]!, corners[i]!, corners[i + 1]!, look);
}
/** A limb from one place towards another: rows of [along, half width, half depth]. */
function limb(mesh: PaintMesh, f: Frame, rows: readonly (readonly [number, number, number])[], look: Paint | Look, sides = 6, turn = 0, ends: "both" | "none" | "last" | "first" = "both", worn = 0, seed = 1): void {
  painted(mesh, rows.map(([d, hu, hv]) => lay(f, round(hu, hv, sides, turn), d)), look, ends, worn, seed);
}
/** A flat thing with a hole. */
function washer(mesh: PaintMesh, f: Frame, outer: Flat, inner: Flat, low: number, high: number, look: Paint): void {
  loft(mesh, [lay(f, outer, low), lay(f, outer, high), lay(f, inner, high), lay(f, inner, low), lay(f, outer, low)], look, "none");
}
/** A flat strip along places, as wide as `wide` and turned to `out`: belts and braids. */
function band(mesh: PaintMesh, line: readonly Vec3[], out: (p: Vec3) => Vec3, wide: number, look: Look): void {
  const edge = line.map((p, i) => {
    const way = norm(less(line[Math.min(line.length - 1, i + 1)]!, line[Math.max(0, i - 1)]!));
    const side = norm(cross(way, out(p)));
    return [1, -1].map((k) => [0, 1, 2].map((n) => p[n]! + side[n]! * wide * 0.5 * k) as unknown as Vec3) as [Vec3, Vec3];
  });
  for (let i = 0; i < edge.length - 1; i++) {
    const [[a, b], [d, c]] = [edge[i]!, edge[i + 1]!];
    facet(mesh, a!, d!, c!, look);
    facet(mesh, a!, c!, b!, look);
  }
}

// ---------- The body ----------

const TORSO = [[0.735, 0.195, 0.165], [0.8, 0.172, 0.135], [0.86, 0.165, 0.125], [0.98, 0.187, 0.142], [1.1, 0.212, 0.152], [1.175, 0.208, 0.14], [1.215, 0.15, 0.105], [1.235, 0.095, 0.085]] as const;
/** Half width and half depth of his tunic at a height. */
const girth = (y: number): readonly [number, number] => {
  const i = Math.max(1, TORSO.findIndex(([at]) => at >= y));
  const [a, b] = [TORSO[i - 1]!, TORSO[i]!];
  const k = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
/** A place on his tunic, `off` it: 0 before him, a quarter round to his left. */
const skin = (angle: number, y: number, off = 0.008): Vec3 => {
  const [w, d] = girth(y);
  return [Math.sin(angle) * (w + off), y, Math.cos(angle) * (d + off)];
};
const outwards = ([x, , z]: Vec3): Vec3 => norm([x, 0, z * 1.6]);

function torso(): Part {
  const mesh = new PaintMesh();
  painted(mesh, TORSO.map(([y, w, d]) => lay(upright(0, y, 0), round(w, d, 12, Math.PI / 12), 0)), coat(C.tunic, 1, C.wine, 0.25), "both", 0.3, 1);
  // A white belt, two crossed ones, and a brass buckle where they meet.
  limb(mesh, upright(0, 0.815, 0), [[0, 0.178, 0.14], [0.045, 0.174, 0.134]], coat(C.cream, 2, C.bone), 12, Math.PI / 12, "none", 0.2, 3);
  for (const way of [1, -1]) for (const [from, to] of [[0.62, -0.75], [Math.PI - 0.62, Math.PI + 0.75]] as const) {
    band(mesh, [0, 0.25, 0.5, 0.75, 1].map((k) => skin(way * (from + (to - from) * k), 1.19 - 0.34 * k)), outwards, 0.055, flat(way > 0 ? C.cream : C.bone));
  }
  // The skirts of his coat behind, below the key.
  for (const way of [1, -1]) {
    const tail = (y: number, inside: number, outside: number, out: number): Vec3[] => ([[inside, 0], [outside, 0.03], [outside, 0.048], [inside, 0.018]] as const).map(([x, z]) => [x * way, y, -out + z] as Vec3);
    const rows = [tail(0.5, 0.06, 0.11, 0.2), tail(0.64, 0.025, 0.15, 0.19), tail(0.79, 0.01, 0.165, 0.165)];
    painted(mesh, way > 0 ? rows.map((row) => [...row].reverse()) : rows, coat(C.tunic, 4 + way, C.wine, 0.4), "both", 0.5, 6 + way);
  }
  // A collar, and the shoulders' brass with its fringe.
  limb(mesh, upright(0, 1.215, 0), [[0, 0.098, 0.092], [0.06, 0.088, 0.086], [0.062, 0.07, 0.07]], coat(C.cream, 8, C.bone), 10, 0, "none", 0.3, 9);
  for (const way of [1, -1]) {
    const f = frameOf([way * 0.12, 1.2, 0], [way * 0.33, 1.175, 0], [0, 0, 1]);
    loft(mesh, [lay(f, round(0.045, 0.012, 6), 0), lay(f, round(0.055, 0.014, 6), 0.09), lay(f, round(0.082, 0.02, 6), 0.13), lay(f, round(0.082, 0.02, 6), 0.19)], coat(C.brass, 10 + way, C.dull, 0.3), "both");
    for (let i = 0; i < 7; i++) {
      const z = (i - 3) * 0.024;
      mesh.box(way * (0.315 - Math.abs(i - 3) * 0.006), 1.105 + dice(i, way, 3) * 0.02, z, 0.017, 0.075, 0.02, flat(scale(C.brass, 0.75 + dice(i, way, 5) * 0.5)), "t");
    }
  }
  // Where the key goes in.
  limb(mesh, facing(0, KEY[1], -0.12, -1), [[0, 0.085, 0.085], [0.035, 0.08, 0.08], [0.05, 0.052, 0.052], [0.075, 0.05, 0.05]], coat(C.brass, 14, C.dull), 10, 0, "last");
  return { bone: "chest", mesh };
}

/** The butterfly in his back: two open wings on a shaft. */
function key(): Part {
  const mesh = new PaintMesh();
  const [amber, honey, burnt] = [coat(C.amber, 20, C.burnt, 0.25), coat(C.honey, 21, C.amber, 0.4), coat(C.burnt, 22, C.amber, 0.2)];
  limb(mesh, facing(0, KEY[1], -0.17, -1), [[0, 0.032, 0.032], [0.2, 0.028, 0.028], [0.205, 0.046, 0.046], [0.275, 0.046, 0.046], [0.29, 0.026, 0.026]], burnt, 8, 0, "both");
  for (const way of [1, -1]) {
    const f = facing(way * 0.19, KEY[1], -0.41, -1);
    const wing = (k: number, deep: number): Flat => round(1, 1, 12, Math.PI / 12).map(([a, b]) => {
      // Broad at its end and narrow at the shaft.
      const inside = -a * way * (f.u[0] > 0 ? 1 : -1);
      return [a * (0.158 - k), b * (0.15 - deep) * (1 - 0.32 * Math.max(0, inside))] as const;
    });
    washer(mesh, f, wing(0, 0), wing(0.06, 0.06), -0.019, 0.019, (r, i) => (r === 1 ? honey(r, i) : amber(r, i)));
  }
  return { bone: "key", lit: "weak", mesh };
}

/** His shield: a side drum with its head to the front, painted with the night. */
function drum(): Part {
  const mesh = new PaintMesh();
  const f = frameOf(DRUM, [DRUM[0], DRUM[1] + 0.12, DRUM[2] + 1], [1, 0, 0]);
  const sides = 18;
  const ringed = (r: number, d: number): Vec3[] => lay(f, round(r, r, sides), d);
  // The shell in teeth of red and cream.
  const [back, front] = [ringed(0.305, 0.03), ringed(0.305, 0.2)];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const shade = 0.8 + dice(i, 3, 30) * 0.4;
    facet(mesh, back[i]!, back[j]!, front[j]!, flat(scale(C.tunic, shade)));
    facet(mesh, back[i]!, front[j]!, front[i]!, flat(scale(C.cream, shade)));
  }
  for (const [low, high, seed] of [[-0.005, 0.045, 31], [0.19, 0.245, 32]] as const) {
    painted(mesh, [ringed(0.312, low), ringed(0.33, low + 0.006), ringed(0.33, high - 0.006), ringed(0.315, high), ringed(0.298, high - 0.004)], coat(C.navy, seed, C.night, 0.4), "none", 0.3, seed);
  }
  // Both heads, and what is painted on the front one: a dark sky in a pale ring.
  loft(mesh, [ringed(0.31, 0.012), ringed(0.3, 0)], coat(C.bone, 33), "first");
  painted(mesh, [ringed(0.3, 0.232), ringed(0.235, 0.236)], coat(C.cream, 34, C.bone, 0.4), "none", 0.35, 35);
  loft(mesh, [ringed(0.235, 0.236), ringed(0.225, 0.238)], coat(C.brass, 36, C.dull), "none");
  painted(mesh, [ringed(0.225, 0.238), ringed(0.11, 0.24)], coat(C.night, 37, C.navy, 0.35), "last", 0.22, 38);
  // The sickle of a moon that looks to his right, and three stars. `v` runs down here.
  const arc = (r: number, aside: number, k: number): Vec3 => {
    const a = -2.25 + 4.5 * k;
    return on(f, 0.015 + Math.cos(a) * r + aside, Math.sin(a) * r, 0.245);
  };
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    const [k, n] = [i / steps, (i + 1) / steps];
    const inner = (at: number): Vec3 => arc(0.15 - 0.062 * Math.sin(at * Math.PI), -0.0, at);
    const look = flat(scale(blend(C.cream, C.bone, dice(i, 1, 40) * 0.7), 1.02));
    for (const [a, b, c] of [[arc(0.155, 0, k), inner(k), inner(n)], [arc(0.155, 0, k), inner(n), arc(0.155, 0, n)]] as const) facet(mesh, a, b, c, look);
  }
  for (const [x, y, r] of [[-0.075, -0.07, 0.03], [-0.02, 0.04, 0.022], [-0.11, 0.055, 0.018]] as const) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tip = on(f, x + Math.sin(a) * r, y + Math.cos(a) * r, 0.245);
      const [l, m] = [a - Math.PI / 4, a + Math.PI / 4].map((b) => on(f, x + Math.sin(b) * r * 0.32, y + Math.cos(b) * r * 0.32, 0.245)) as [Vec3, Vec3];
      facet(mesh, l, tip, on(f, x, y, 0.245), flat(C.cream));
      facet(mesh, tip, m, on(f, x, y, 0.245), flat(C.cream));
    }
  }
  // Cords in zigzag from hoop to hoop, and the screws that hold them.
  for (let i = 0; i < 9; i++) {
    const [a, b] = [(i / 9) * Math.PI * 2, ((i + 0.5) / 9) * Math.PI * 2];
    const at = (angle: number, d: number): Vec3 => on(f, Math.sin(angle) * 0.318, Math.cos(angle) * 0.318, d);
    mesh.bar(at(a, 0.045), at(b, 0.19), 0.007, flat(C.bone), 3);
    mesh.bar(at(b, 0.19), at((i + 1) / 9 * Math.PI * 2, 0.045), 0.007, flat(C.cream), 3);
  }
  // The strap that carries it, up to his collar.
  for (const way of [1, -1]) band(mesh, [[way * 0.2, 1.17, 0.27], [way * 0.17, 1.215, 0.16], [way * 0.12, 1.225, 0.05]], () => norm([way * 0.4, 1, 0.5]), 0.045, flat(way > 0 ? C.cream : C.bone));
  return { bone: "drum", mesh };
}

const HEAD = [[1.265, 0.062, 0.062], [1.285, 0.092, 0.092], [1.33, 0.108, 0.106], [1.39, 0.113, 0.112], [1.45, 0.112, 0.112], [1.49, 0.108, 0.108]] as const;
function head(): Part[] {
  const [mesh, eyes] = [new PaintMesh(), new PaintMesh()];
  const rows = HEAD.map(([y, w, d]) => lay(upright(0, y, 0), round(w, d, 14, Math.PI / 14), 0));
  // The paint of his face has gone from a cheek and a temple, on his left.
  const skinned = coat(C.skin, 50, C.cream, 0.3);
  loft(mesh, rows, (r, i) => {
    const angle = ((i + 1) / 14) * Math.PI * 2;
    const bare = (angle > 0.55 && angle < 1.75 && r > 0 && r + dice(i, r, 51) * 1.6 > 1.6 && dice(i, r, 52) < 0.86) || dice(i, r, 53) < 0.05;
    const hair = Math.cos(angle) < -0.05 && r > 1;
    return bare ? coat(C.lead, 54, C.dark, 0.35)(r, i) : hair ? coat(C.black, 55, C.sheen)(r, i) : skinned(r, i);
  }, "both");
  const face = facing(0, 1.38, 0);
  const plate = (x: number, y: number, w: number, h: number, look: Look, off = 0.004, sides = 6): void => {
    const middle = (a: number, b: number): Vec3 => {
      const [px, py] = [x + a, y + b];
      return [px, py, Math.sqrt(Math.max(0, 0.112 ** 2 - px * px)) + off];
    };
    const corners = round(w, h, sides).map(([a, b]) => middle(a, b));
    for (let i = 0; i < sides; i++) facet(mesh, corners[(i + 1) % sides]!, corners[i]!, middle(0, 0), look);
  };
  for (const way of [1, -1]) {
    plate(way * 0.044, 1.408, 0.026, 0.021, flat(C.night), 0.004, 8);
    limb(eyes, facing(way * 0.043, 1.407, 0.1), [[0, 0.011, 0.011], [0.013, 0.008, 0.008]], flat(C.ember), 6, 0, "last");
  }
  plate(-0.066, 1.358, 0.02, 0.018, flat(C.blush), 0.003, 7);
  // Brows, a nose, and the moustache that everybody knows him by.
  for (const way of [1, -1]) {
    mesh.bar([way * 0.018, 1.434, 0.114], [way * 0.072, 1.446, 0.09], 0.006, flat(C.black), 4);
    const line: Vec3[] = [[way * 0.004, 1.344, 0.116], [way * 0.036, 1.332, 0.117], [way * 0.068, 1.34, 0.1], [way * 0.09, 1.368, 0.082]];
    const thick = [0.012, 0.0155, 0.01, 0.003];
    for (let i = 0; i < 3; i++) limb(mesh, frameOf(line[i]!, line[i + 1]!, [0, 1, 0]), [[0, thick[i]!, thick[i]! * 0.8], [Math.hypot(...less(line[i + 1]!, line[i]!)), thick[i + 1]!, thick[i + 1]! * 0.8]], flat(scale(C.black, 1.05 + i * 0.12)), 5, 0, "both");
  }
  loft(mesh, [lay(face, [[-0.014, 0.03], [0, 0.036], [0.014, 0.03], [0.007, -0.02], [-0.007, -0.02]].map(([a, b]) => [a!, b!] as const).reverse(), 0.1), lay(face, [[-0.008, 0.024], [0, 0.028], [0.008, 0.024], [0.004, -0.014], [-0.004, -0.014]].map(([a, b]) => [a!, b!] as const).reverse(), 0.134)], coat(C.skin, 57, C.blush, 0.3), "last");
  // The strap under his chin.
  band(mesh, [-1.6, -1.1, -0.55, 0, 0.55, 1.1, 1.6].map((a) => [Math.sin(a) * 0.116, 1.29 + 0.18 * (1 - Math.cos(a * 0.98)) * 0.95, Math.cos(a) * 0.114] as Vec3), ([x, , z]) => norm([x, 0, z]), 0.018, flat(C.brass));
  return [{ bone: "head", mesh }, { bone: "head", lit: "threat", mesh: eyes }];
}

function shako(): Part[] {
  const [mesh, plume] = [new PaintMesh(), new PaintMesh()];
  const at = (y: number, r: number): Vec3[] => lay(upright(0, y, 0), round(r, r, 14, Math.PI / 14), 0);
  painted(mesh, [at(1.46, 0.122), at(1.5, 0.126)], coat(C.brass, 60, C.dull, 0.3), "first", 0.2, 61);
  painted(mesh, [at(1.5, 0.123), at(1.6, 0.129), at(1.685, 0.148)], coat(C.black, 62, C.sheen, 0.35), "none", 0.28, 63);
  painted(mesh, [at(1.685, 0.156), at(1.715, 0.158), at(1.722, 0.142)], coat(C.cream, 64, C.bone, 0.3), "none", 0.3, 65);
  loft(mesh, [at(1.72, 0.142), at(1.708, 0.05)], coat(C.black, 66, C.sheen), "last");
  // Its peak, over his eyes.
  const peak = (r: number, y: number, dip: number): Vec3[] => [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((a) => [Math.sin(a) * r, y - dip * Math.cos(a), Math.cos(a) * r] as Vec3);
  const [inside, outside, under] = [peak(0.118, 1.482, 0), peak(0.192, 1.48, 0.032), peak(0.118, 1.468, 0)];
  for (let i = 0; i < 6; i++) {
    const [top, below] = [flat(scale(C.black, 0.9 + dice(i, 2, 67) * 0.6)), flat(scale(C.night, 0.8))];
    facet(mesh, outside[i]!, outside[i + 1]!, inside[i + 1]!, top);
    facet(mesh, outside[i]!, inside[i + 1]!, inside[i]!, top);
    facet(mesh, outside[i + 1]!, outside[i]!, under[i]!, below);
    facet(mesh, outside[i + 1]!, under[i]!, under[i + 1]!, below);
  }
  // A brass moon on its front, and a cord that hangs across it.
  const f = facing(0, 1.585, 0.123);
  const moon = (k: number, r: number): Vec3 => {
    const a = -2.3 + 4.6 * k;
    return on(f, Math.sin(a) * r, Math.cos(a) * r, 0.012);
  };
  for (let i = 0; i < 8; i++) {
    const [k, n] = [i / 8, (i + 1) / 8];
    const inner = (v: number): Vec3 => moon(v, 0.055 - 0.027 * Math.sin(v * Math.PI));
    const look = flat(scale(C.brass, 1 + dice(i, 1, 68) * 0.35));
    facet(mesh, moon(k, 0.058), moon(n, 0.058), inner(n), look);
    facet(mesh, moon(k, 0.058), inner(n), inner(k), look);
  }
  const cord = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = -1.5 + (i / 8) * 3;
    return [Math.sin(a) * 0.15, 1.672 - 0.075 * Math.cos(a * 1.02), Math.cos(a) * (0.142 + 0.006 * Math.cos(a))];
  });
  mesh.wire(cord, 0.008, flat(C.cream), 4);
  for (const way of [1, -1]) limb(mesh, frameOf([way * 0.15, 1.672, 0.01], [way * 0.152, 1.55, 0.01], [1, 0, 0]), [[0, 0.01, 0.01], [0.03, 0.017, 0.017], [0.11, 0.021, 0.021]], coat(C.cream, 69, C.bone, 0.4), 5, 0, "both");
  // The plume stands before the crown, thickest above its middle.
  const g = upright(0, 1.66, 0.135);
  const feather = coat(C.cream, 70, C.bone, 0.35);
  const rows = [[0, 0.018, 0], [0.04, 0.032, 0], [0.06, 0.03, 0], [0.13, 0.05, -0.002], [0.2, 0.053, -0.006], [0.255, 0.036, -0.012], [0.29, 0.006, -0.022]] as const;
  loft(plume, rows.map(([y, r, back], n) => round(r, r, 8, n * 0.2).map(([a, b]) => on(g, a, b + back, y))), (r, i) => (r < 2 ? coat(C.brass, 71, C.dull)(r, i) : r > 4 ? coat(C.tunic, 72, C.wine)(r, i) : feather(r, i)), "both");
  return [{ bone: "shako", mesh }, { bone: "plume", mesh: plume }];
}

function legs(): Part[] {
  return ([["L", 1], ["R", -1]] as const).flatMap(([side, way]): Part[] => {
    const [leg, foot] = [new PaintMesh(), new PaintMesh()];
    const x = HIP[0] * way;
    const row = (y: number, w: number, d: number, z = 0): Vec3[] => lay(upright(x, y, z), round(w, d, 8, Math.PI / 8), 0);
    painted(leg, [row(0.36, 0.06, 0.064), row(0.44, 0.066, 0.07), row(0.6, 0.082, 0.086), row(0.75, 0.092, 0.1), row(0.8, 0.07, 0.08)], coat(C.bone, 80 + way, C.cream, 0.3), "both", 0.32, 82 + way);
    band(leg, [0.8, 0.6, 0.44, 0.36].map((y) => [x + way * (0.065 + 0.095 * ((y - 0.36) / 0.44) * 0.35 + 0.002), y, 0] as Vec3), () => [way, 0, 0], 0.035, flat(C.wine));
    // High boots of worn black, with a notch and a tassel before the knee.
    painted(leg, [row(0.09, 0.05, 0.055), row(0.14, 0.05, 0.054), row(0.26, 0.066, 0.072), row(0.36, 0.074, 0.08), row(0.4, 0.078, 0.086)], coat(C.black, 84 + way, C.sheen, 0.35), "both", 0.3, 86 + way);
    leg.box(x, 0.335, 0.088, 0.022, 0.05, 0.018, flat(C.brass));
    // The boot's foot, and his half of the round base.
    const sole = (y: number, w: number, toe: number, heel: number): Vec3[] => ([[0, toe], [0.75, toe * 0.8], [1, toe * 0.35], [0.8, -heel * 0.8], [0, -heel], [-0.8, -heel * 0.8], [-1, toe * 0.35], [-0.75, toe * 0.8]] as const).map(([a, z]) => [x + a * w, y, z]);
    painted(foot, [sole(0.034, 0.054, 0.165, 0.07), sole(0.06, 0.056, 0.168, 0.072), sole(0.085, 0.05, 0.13, 0.066), sole(0.13, 0.048, 0.05, 0.055)], coat(C.black, 88 + way, C.sheen, 0.3), "both", 0.35, 90 + way);
    const half = (r: number, y: number, in_: number): Vec3[] => {
      const list = Array.from({ length: 9 }, (_, i): Vec3 => {
        const a = (i / 8) * Math.PI;
        return [way * Math.max(in_, Math.sin(a) * r), y, Math.cos(a) * r];
      });
      return way > 0 ? list : list.reverse();
    };
    painted(foot, [half(BASE, 0, 0.004), half(BASE, 0.022, 0.004), half(BASE - 0.018, 0.036, 0.008)], (r, i) => (r === 0 ? coat(C.lead, 92 + way, C.dark, 0.4)(r, i) : coat(C.moss, 94 + way, C.dark, 0.2)(r, i)), "both", 0, 1);
    for (let i = 0; i < 4; i++) {
      // Paint has worn off where he stamps.
      const [cx, cz, r] = [way * (0.05 + dice(i, way, 96) * 0.13), (dice(i, way, 97) - 0.5) * 0.36, 0.014 + dice(i, way, 98) * 0.02];
      const spot = round(r, r * 1.4, 5, i).map(([a, b]): Vec3 => [cx + a, 0.0385, cz + b]);
      for (let n = 1; n < 4; n++) facet(foot, spot[0]!, spot[n]!, spot[n + 1]!, flat(C.lead));
    }
    return [{ bone: `leg${side}`, mesh: leg }, { bone: `foot${side}`, mesh: foot }];
  });
}

function arms(): Part[] {
  return ([["L", 1], ["R", -1]] as const).flatMap(([side, way]): Part[] => {
    const [upper, fore] = [new PaintMesh(), new PaintMesh()];
    const [s, e, h] = [SHOULDER, ELBOW, FIST].map(([x, y, z]) => [x * way, y, z] as Vec3) as [Vec3, Vec3, Vec3];
    const f = frameOf(s, e, [1, 0, 0]);
    const long = Math.hypot(...less(e, s));
    limb(upper, f, [[-0.035, 0.03, 0.035], [-0.01, 0.052, 0.058], [0.05, 0.058, 0.062], [long * 0.75, 0.05, 0.052], [long, 0.044, 0.046]], coat(C.tunic, 100 + way, C.wine, 0.3), 8, 0, "both", 0.3, 101 + way);
    // The rivet he bends about, as every tin arm has one.
    limb(upper, frameOf([e[0] - 0.06, e[1], e[2]], [e[0] + 0.06, e[1], e[2]], [0, 0, 1]), [[0, 0.02, 0.02], [0.005, 0.032, 0.032], [0.115, 0.032, 0.032], [0.12, 0.02, 0.02]], coat(C.lead, 102, C.dark), 8, 0, "both");
    const g = frameOf(e, h, [1, 0, 0]);
    const down = Math.hypot(...less(h, e));
    limb(fore, g, [[-0.02, 0.03, 0.03], [0, 0.044, 0.046], [down * 0.62, 0.04, 0.042]], coat(C.tunic, 104 + way, C.wine, 0.25), 8, 0, "both", 0.25, 105 + way);
    limb(fore, g, [[down * 0.5, 0.045, 0.047], [down * 0.56, 0.054, 0.056], [down * 0.76, 0.052, 0.054], [down * 0.78, 0.036, 0.038]], coat(C.cream, 106 + way, C.bone, 0.3), 8, 0, "both", 0.3, 107 + way);
    limb(fore, g, [[down * 0.76, 0.03, 0.032], [down * 0.86, 0.04, 0.046], [down * 1.05, 0.042, 0.05], [down * 1.16, 0.026, 0.034]], coat(C.cream, 108 + way, C.skin, 0.3), 7, 0, "both", 0.2, 109 + way);
    return [{ bone: `arm${side}`, mesh: upper }, { bone: `fore${side}`, mesh: fore }];
  });
}

/** A toy's musket: too thick, and with a cork in it. The bayonet sits below the barrel's end. */
function gun(): Part[] {
  const [mesh, blade, cork, glow] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const [x, y] = [GRIP[0], MUZZLE[1]];
  const wood = coat(C.wood, 110, C.rust, 0.35);
  const slab = (z: number, low: number, high: number, w: number): Vec3[] => [[x - w, y + low * 0.6 + high * 0.4, z], [x - w * 0.7, y + low, z], [x + w * 0.7, y + low, z], [x + w, y + low * 0.6 + high * 0.4, z], [x + w * 0.7, y + high, z], [x - w * 0.7, y + high, z]].map((p) => p as unknown as Vec3);
  painted(mesh, [slab(-0.13, -0.15, -0.01, 0.022), slab(-0.1, -0.155, 0, 0.026), slab(0.1, -0.075, -0.005, 0.023), slab(0.2, -0.05, 0.004, 0.022), slab(0.3, -0.05, 0.004, 0.027), slab(0.86, -0.036, 0, 0.022), slab(0.9, -0.028, 0, 0.014)], wood, "both", 0.25, 111);
  const barrel = facing(x, y + 0.012, 0.22);
  limb(mesh, barrel, [[0, 0.02, 0.02], [0.02, 0.029, 0.029], [0.7, 0.024, 0.024], [0.86, 0.023, 0.023], [0.89, 0.037, 0.037], [0.945, 0.044, 0.044], [0.95, 0.03, 0.03], [0.9, 0.024, 0.024]], coat(C.lead, 112, C.dark, 0.35), 8, 0, "none");
  for (const z of [0.44, 0.68, 0.85]) limb(mesh, facing(x, y - 0.012, z), [[0, 0.036, 0.047], [0.026, 0.036, 0.047]], coat(C.brass, 113 + z, C.dull), 8, 0, "both");
  // Cock and guard.
  mesh.wire([[x, y - 0.052, 0.14], [x, y - 0.095, 0.18], [x, y - 0.09, 0.25], [x, y - 0.05, 0.29]], 0.007, flat(C.brass), 4);
  mesh.bar([x - 0.026, y + 0.02, 0.2], [x - 0.03, y + 0.075, 0.165], 0.011, flat(C.dark), 4);
  // Lead to its edge, and the edge itself is what hurts.
  const [z0, z1, z2, down] = [1.06, 1.24, 1.56, y - 0.045];
  mesh.bar([x, y - 0.002, 1.09], [x, down, 1.12], 0.014, flat(C.dark), 5);
  loft(blade, [[z0, 0.012, 0.012], [z1, 0.017, 0.03], [1.42, 0.014, 0.024], [z2, 0.002, 0.003]].map(([z, w, h]) => lay(facing(x, down, z!), [[0, h!], [w!, 0], [0, -h!], [-w!, 0]], 0)), coat(scale(C.lead, 1.35), 114, C.lead, 0.3), "both");
  for (const way of [1, -1]) loft(glow, [[1.2, 0.004, 0.006], [1.3, 0.006, 0.009], [1.45, 0.005, 0.007], [1.575, 0.002, 0.003]].map(([z, w, h]) => lay(facing(x, down + way * (z! < 1.5 ? 0.028 - Math.max(0, z! - 1.24) * 0.055 : 0.004), z!), [[0, h!], [w!, 0], [0, -h!], [-w!, 0]], 0)), flat(C.ember), "both");
  // The cork, on its thread, with a ring of ember round it.
  const c = facing(x, y + 0.012, 1.13);
  limb(cork, c, [[0, 0.028, 0.028], [0.045, 0.036, 0.036], [0.1, 0.046, 0.046], [0.112, 0.036, 0.036]], coat(C.cork, 115, C.wood, 0.25), 8, 0, "last");
  const ringOf = (r: number): Flat => round(r, r, 8);
  const lit = new PaintMesh();
  washer(lit, c, ringOf(0.05), ringOf(0.038), 0.06, 0.078, () => flat(C.ember));
  return [{ bone: "gun", mesh }, { bone: "gun", mesh: blade }, { bone: "gun", lit: "threat", mesh: glow }, { bone: "cork", mesh: cork }, { bone: "cork", lit: "threat", mesh: lit }];
}

/** Modelled pointing before him, from his fist. */
function stick(): Part {
  const mesh = new PaintMesh();
  limb(mesh, facing(STICK[0], STICK[1], STICK[2] - 0.07), [[0, 0.013, 0.013], [0.3, 0.008, 0.008], [0.31, 0.017, 0.017], [0.345, 0.019, 0.019], [0.36, 0.01, 0.01]], coat(C.cork, 120, C.cream, 0.4), 6, 0, "both");
  return { bone: "stick", mesh };
}

export const hussarParts = (): Part[] => [torso(), drum(), key(), ...head(), ...shako(), ...legs(), ...arms(), ...gun(), stick()];
