import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";

/** The Winder's bones and shape, in metres. Numbers are in docs/campaign/reference/views/nightmare-winder/parts.json. */

const cm = (x: number, y: number, z: number): Vec3 => [x / 100, y / 100, z / 100];
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

interface Leg {
  hip: Vec3;
  knee: Vec3;
  ankle: Vec3;
}
/** He is modelled as he is painted: his right leg one step ahead. */
export const LEGS: Readonly<Record<"L" | "R", Leg>> = {
  L: { hip: cm(15.4, 99.5, 0), knee: cm(15.7, 56.4, -1.9), ankle: cm(15.7, 9.8, -5) },
  R: { hip: cm(-15.4, 99.5, 0), knee: cm(-15.7, 56.4, 12), ankle: cm(-15.7, 9.8, 15.8) },
};
/** How far his feet are turned out, and the ends of a sole before and behind the ankle. */
export const TURNED = 0.58;
export const TOE = 0.18;
export const HEEL = -0.045;

interface Arm {
  shoulder: Vec3;
  elbow: Vec3;
  tip: Vec3;
  /** The way from the joint to the point, and out of the flat of the hand. */
  along: Vec3;
  flat: Vec3;
}
const armOf = (shoulder: Vec3, elbow: Vec3, tip: Vec3, broad: Vec3): Arm => {
  const along = norm(less(tip, elbow));
  return { shoulder, elbow, tip, along, flat: norm(cross(broad, along)) };
};
export const ARMS: Readonly<Record<"L" | "R", Arm>> = {
  L: armOf(cm(31, 157, -1), cm(46, 121.6, -4.7), cm(66, 77.7, -7.3), [1, 0, 0]),
  R: armOf(cm(-32, 157, 0), cm(-47, 121.6, 8.8), cm(-89, 37.3, 52.7), [0.72, 0, 0.69]),
};
/** The middle of his key, about which it turns, and from there the middle of a wing's upper hole. */
export const KEY: Vec3 = cm(0, 143, -20);
export const LOOP: Vec3 = cm(33.5, 21.7, -14);
const GEARS = [[-1.6, 151, 10, 15.6], [9.6, 140.3, 7.7, 17], [-5.4, 134, 8.7, 14.2]] as const;

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "hips", parent: "root", at: [0, 1.0, 0] },
  { name: "chest", parent: "hips", at: [0, 1.1, 0] },
  { name: "coil", parent: "chest", at: [0, 1.74, 0] },
  { name: "head", parent: "chest", at: [0, 1.79, 0] },
  { name: "key", parent: "chest", at: KEY },
  ...GEARS.map(([x, y], i): Bone => ({ name: `gear${i}`, parent: "chest", at: cm(x, y, 0) })),
  ...(["L", "R"] as const).flatMap((side): Bone[] => [
    { name: `thigh${side}`, parent: "hips", at: LEGS[side].hip },
    { name: `shin${side}`, parent: `thigh${side}`, at: LEGS[side].knee },
    { name: `foot${side}`, parent: "root", at: LEGS[side].ankle },
    { name: `pad${side}`, parent: "chest", at: ARMS[side].shoulder },
    { name: `arm${side}`, parent: "chest", at: ARMS[side].shoulder },
    { name: `hand${side}`, parent: `arm${side}`, at: ARMS[side].elbow },
  ]),
];

// ---------- Paint ----------

const C = {
  brass: hex("#837043"), bright: hex("#ad9664"), shade: hex("#56472d"), dim: hex("#423722"), plum: hex("#5a2c4c"), wine: hex("#7a3c58"), night: hex("#241523"),
  black: hex("#3b3744"), steel: hex("#5f5a6e"), amber: hex("#ff9d24"), honey: hex("#ffc04a"), rust: hex("#d86d14"), ember: hex("#ff4a22"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** Lighter and darker facets of one colour, some of them leaning to another, as a painter lays them. */
const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.3): Paint => (r, i) => {
  // Light runs down a whole side of a thing; from ring to ring it changes only a little.
  const [a, b] = [0.72 * dice(i, 1, seed) + 0.28 * dice(r, i, seed), dice(i, 2 + Math.floor(r / 2), seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.8 : b * 0.2), 0.68 + a * 0.6), map: FINE_STROKES };
};
const brass = (seed: number, k = 1): Paint => facets(scale(C.brass, k), seed, scale(C.bright, k), 0.34);
const plum = (seed: number, k = 1): Paint => facets(scale(C.plum, k), seed, scale(C.wine, k), 0.3);
const black = (seed: number): Paint => facets(C.black, seed, C.steel, 0.36);
const dark = (color: Rgb): Look => ({ color, map: FINE_STROKES });

// ---------- Forms ----------

/** A place with three ways of its own: `w` along the thing, `u` and `v` across it. */
interface Frame {
  at: Vec3;
  u: Vec3;
  v: Vec3;
  w: Vec3;
}
const frameOf = (at: Vec3, to: Vec3, across: Vec3): Frame => {
  const w = norm(less(to, at));
  const k = across[0] * w[0] + across[1] * w[1] + across[2] * w[2];
  const u = norm([across[0] - w[0] * k, across[1] - w[1] * k, across[2] - w[2] * k]);
  return { at, u, v: cross(u, w), w };
};
/** In centimetres of the frame. */
const on = ({ at, u, v, w }: Frame, a: number, b: number, d: number): Vec3 => [0, 1, 2].map((k) => at[k]! + (u[k]! * a + v[k]! * b + w[k]! * d) / 100) as unknown as Vec3;
type Flat = readonly (readonly [a: number, b: number])[];
/** Corners round the frame's own way, in the order that `loft` wants. */
const round = (ru: number, rv: number, sides: number, turn = 0): Flat => Array.from({ length: sides }, (_, i) => {
  const a = turn + (i / sides) * Math.PI * 2;
  return [Math.sin(a) * ru, Math.cos(a) * rv] as const;
});
const lay = (f: Frame, flat: Flat, d: number, tilt = 0): Vec3[] => flat.map(([a, b]) => on(f, a, b, d + a * tilt));

/** A limb from one place towards another: rows of [along, half width, half depth, aside, tilt]. */
function limb(mesh: PaintMesh, f: Frame, rows: readonly (readonly [number, number, number, number?, number?])[], look: Paint | Look, sides = 6, turn = 0, ends: "both" | "none" = "both"): void {
  loft(mesh, rows.map(([d, hu, hv, aside = 0, tilt = 0]) => lay(f, round(hu, hv, sides, turn).map(([a, b]) => [a + aside, b] as const), d, tilt)), look, ends);
}
/** A flat thing with a hole: from `low` to `high` along the frame, its edges broken by `bevel`. */
function washer(mesh: PaintMesh, f: Frame, outer: Flat, inner: Flat, low: number, high: number, look: Paint, bevel = 0): void {
  const middle = (low + high) / 2;
  const drawn = (flat: Flat, k: number): Flat => {
    const [ca, cb] = [0, 1].map((n) => flat.reduce((sum, p) => sum + p[n]!, 0) / flat.length) as [number, number];
    return flat.map(([a, b]) => {
      const far = Math.hypot(a - ca, b - cb) || 1;
      return [a - ((a - ca) / far) * k, b - ((b - cb) / far) * k] as const;
    });
  };
  const rows = bevel
    ? [lay(f, drawn(outer, bevel), low), lay(f, outer, middle), lay(f, drawn(outer, bevel), high), lay(f, drawn(inner, -bevel * 0.7), high), lay(f, inner, middle), lay(f, drawn(inner, -bevel * 0.7), low), lay(f, drawn(outer, bevel), low)]
    : [lay(f, outer, low), lay(f, outer, high), lay(f, inner, high), lay(f, inner, low), lay(f, outer, low)];
  loft(mesh, rows, look, "none");
}
const moved = (flat: Flat, a: number, b: number): Flat => flat.map(([x, y]) => [x + a, y + b] as const);
/** A many-sided ball. */
function ball(mesh: PaintMesh, at: Vec3, r: number, look: Paint, sides = 8): void {
  const f = frameOf(at, [at[0], at[1] + 1, at[2]], [1, 0, 0]);
  limb(mesh, f, [-0.92, -0.5, 0, 0.5, 0.92].map((k) => [k * r, Math.sqrt(1 - k * k) * r, Math.sqrt(1 - k * k) * r] as const), look, sides, 0.2);
}
/** Out of his front, or his back, at a height. */
const facing = (x: number, y: number, z: number, way: 1 | -1 = 1): Frame => frameOf(cm(x, y, z), cm(x, y, z + way), [1, 0, 0]);

// ---------- The body ----------

function hips(): Part {
  const mesh = new PaintMesh();
  const [enamel, metal] = [plum(1), brass(2)];
  const at = (y: number, w: number, back: number, front: number, cut: number): Vec3[] => ([
    [-w * (1 - cut), front], [w * (1 - cut), front], [w, front * (1 - cut)], [w, -back * (1 - cut)], [w * (1 - cut), -back], [-w * (1 - cut), -back], [-w, -back * (1 - cut)], [-w, front * (1 - cut)],
  ] as const).map(([x, z]) => cm(x, y, z));
  // Enamel between brass edges.
  loft(mesh, [at(92.9, 5.5, 5.5, 6.5, 0.25), at(94.2, 8, 7.5, 9, 0.22), at(105.6, 16.2, 12.4, 13.4, 0.2)], (r, i) => (i % 2 === 0 && r > 0 ? enamel(r, i) : metal(r, i)));
  loft(mesh, [at(105.4, 17.2, 12.8, 14, 0.2), at(109.3, 17.7, 13, 14.4, 0.2), at(109.9, 15.5, 11.5, 12.5, 0.2)], brass(3, 1.1));
  for (const side of [1, -1]) {
    const f = frameOf(cm(side * 6, 100.5, 0.5), cm(side * 15.4, 99.5, 0), [0, 1, 0]);
    limb(mesh, f, [[0, 3, 3], [9.5, 2.4, 2.4]], brass(4, 0.8), 6);
  }
  return { bone: "hips", mesh };
}

function torso(): Part {
  const mesh = new PaintMesh();
  const [f, back] = [facing(0, 142.5, 0), facing(0, 142.5, 0, -1)];
  const twelve = (r: number): Flat => round(r * 0.97, r, 12);
  limb(mesh, frameOf(cm(0, 105, 0), cm(0, 120, 0), [1, 0, 0]), [[0, 13, 11], [4.2, 13.6, 11.4], [5, 14.6, 12.3], [13, 14.6, 12.3]], (r, i) => brass(5, r === 2 ? 0.62 : 0.8)(r, i), 12);
  // The drum, and two brass rims.
  loft(mesh, [lay(f, twelve(27.5), -13), lay(f, twelve(28), -1), lay(f, twelve(27.5), 11)], plum(6), "none");
  washer(mesh, f, twelve(31.6), twelve(27.6), 9.8, 17.4, brass(7, 1.05), 0.9);
  washer(mesh, f, twelve(31), twelve(27), -16.6, -12.4, brass(8), 0.8);
  loft(mesh, [lay(f, twelve(28.6), 15.6), lay(f, twelve(27.6), 18.2), lay(f, twelve(19.6), 21.6), lay(f, twelve(19), 16)], plum(9, 1.05), "none");
  washer(mesh, f, twelve(20.6), twelve(17.6), 20.4, 25.4, brass(10, 1.15), 0.7);
  loft(mesh, [lay(f, twelve(18.2), 21), lay(f, twelve(17.4), 12)], () => dark(C.dim), "none");
  loft(mesh, [lay(f, twelve(17.6), 11), lay(f, twelve(17.5), 12)], () => dark(C.night), "last");
  loft(mesh, [lay(back, twelve(27.6), 14.5), lay(back, twelve(27.4), 15.6), lay(back, twelve(12), 17.4)], plum(11), "last");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = i % 3 === 0 ? 1.9 : 1.2;
    for (const [way, z, far] of [[1, 18.8, 24.6], [-1, 15.6, 24.4]] as const) {
      const knob = facing(Math.sin(a) * far * 0.97, 142.5 + Math.cos(a) * far, way * z, way);
      loft(mesh, [lay(knob, round(r, r, 5), 0), lay(knob, round(r * 0.6, r * 0.6, 5), r * 0.9)], brass(12 + i, 1.2), "last");
    }
  }
  // The socket of the key, and the collar.
  limb(mesh, back, [[16, 9, 9], [18, 7.9, 7.9], [20.4, 7.3, 7.3]], brass(24, 0.95), 8, Math.PI / 8);
  limb(mesh, frameOf(cm(0, 167, 0), cm(0, 180, 0), [1, 0, 0]), [[0, 9.9, 9.9], [7, 9.7, 9.7], [7.6, 8.4, 8.4], [10.3, 8.4, 8.4], [10.4, 5, 5]], brass(25, 0.9), 10);
  // What lies between them in the depth of the case: an axle for each wheel.
  for (const [x, y, , z] of GEARS) limb(mesh, facing(x, y, 11.5), [[0, 1.5, 1.5], [z - 11, 1.5, 1.5]], () => dark(C.shade), 5);
  return { bone: "chest", mesh };
}

function gears(): Part[] {
  return GEARS.map(([x, y, r, z], n): Part => {
    const mesh = new PaintMesh();
    const f = facing(x, y, 0);
    const paint = brass(30 + n, 1.12);
    const [tip, root] = [r, r * 0.76];
    // Four corners for every tooth.
    const teeth: Flat = Array.from({ length: 32 }, (_, i) => {
      const a = (Math.floor(i / 4) / 8) * Math.PI * 2 + [-0.24, -0.15, 0.15, 0.24][i % 4]!;
      const far = i % 4 === 1 || i % 4 === 2 ? tip : root;
      return [Math.sin(a) * far, Math.cos(a) * far] as const;
    });
    const hole: Flat = teeth.map(([a, b]) => {
      const far = Math.hypot(a, b) || 1;
      return [(a / far) * r * 0.52, (b / far) * r * 0.52] as const;
    });
    washer(mesh, f, teeth, hole, z, z + 2.4, (row, i) => paint(row, Math.floor(i / 2)));
    limb(mesh, f, [[z - 0.6, r * 0.24, r * 0.24], [z + 2.6, r * 0.24, r * 0.24], [z + 4, r * 0.14, r * 0.14]], brass(34 + n, 1.25), 6);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const spoke = frameOf(on(f, s * r * 0.15, c * r * 0.15, z + 1.2), on(f, s * r, c * r, z + 1.2), [0, 0, 1]);
      limb(mesh, spoke, [[0, 0.9, r * 0.1], [r * 0.44, 0.9, r * 0.08]], paint, 4, Math.PI / 4, "none");
    }
    return { bone: `gear${n}`, mesh };
  });
}

/** The great butterfly: a wing to each side, swept back, and its small heart at the end of the shaft. */
function key(): Part {
  const mesh = new PaintMesh();
  const [amber, honey, rust] = [facets(C.amber, 40, C.rust, 0.3), facets(C.honey, 41, C.amber, 0.4), facets(C.rust, 42, C.amber, 0.25)];
  limb(mesh, facing(0, 143, -19, -1), [[0, 4, 4], [10, 3.6, 3.6]], rust, 8);
  for (const way of [1, -1] as const) {
    // Across the wing, u runs outwards and back, and v up.
    const out: Vec3 = [Math.SQRT1_2 * way, 0, -Math.SQRT1_2];
    const middle = cm(way * 34.3, 146.7, -34.4);
    const f = frameOf(middle, [middle[0] - out[2], middle[1], middle[2] + out[0]], out);
    const up = f.v[1] > 0 ? 1 : -1;
    for (const [b, rv, hole, thick] of [[18, 14.2, 7.6, 2.5], [-18, 14.1, 7.4, 2.3]] as const) {
      washer(mesh, f, moved(round(17.4, rv, 10, Math.PI / 10), 0, b * up), moved(round(9.6, hole, 10, Math.PI / 10), 0, b * up), -thick, thick, (r, i) => (r % 5 === 0 ? honey(r, i) : amber(r, i)), 1);
    }
    loft(mesh, [lay(f, [[-8.5, -7], [-6.5, 0], [-8.5, 7], [8.5, 7], [6.5, 0], [8.5, -7]].map(([a, b]) => [a!, b! * 1] as const), -2), lay(f, [[-8.5, -7], [-6.5, 0], [-8.5, 7], [8.5, 7], [6.5, 0], [8.5, -7]].map(([a, b]) => [a!, b!] as const), 2)], rust);
    for (const side of [1, -1]) {
      const arm = frameOf(cm(way * 2, 143 + side * 2, -26.5), cm(way * 26, 146.7 + side * 12.5, -26), [0, 0, 1]);
      limb(mesh, arm, [[0, 2.2, 3.4], [14, 2, 2.6], [26, 1.9, 3.6]], rust, 6);
      const heart = facing(way * 12.4, 143.5 + side * 7.6, -31, -1);
      washer(mesh, heart, round(8.6, 8.4, 9), round(4.5, 4.3, 9), side > 0 ? -1.9 : -1.7, side > 0 ? 1.9 : 1.7, amber, 0.7);
    }
    limb(mesh, frameOf(cm(0, 143.4, -31), cm(way * 8, 143.4, -31), [0, 1, 0]), [[0, 4.5, 1.5], [8, 5, 1.5]], rust, 6);
  }
  return { bone: "key", lit: "weak", mesh };
}
/** The brass pin that holds it. */
function pin(): Part {
  const mesh = new PaintMesh();
  limb(mesh, facing(0, 143.5, -28, -1), [[0, 5.4, 5.4], [5, 5, 5], [7.2, 3, 3]], brass(45, 1.1), 8);
  limb(mesh, facing(0, 143.5, -33, -1), [[0, 1.5, 5.6], [3.4, 1.3, 5]], brass(46, 1.2), 4, Math.PI / 4);
  return { bone: "key", mesh };
}

function head(): Part[] {
  const [mesh, slit, inside] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const f = frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const half = Math.PI / 16;
  const rows = [[184.3, 14], [184.4, 15.4], [186.4, 15.5], [187.4, 14.3], [192.4, 14.1], [196.6, 14], [199.6, 13.5], [205.4, 10.4], [208.7, 5.4], [210, 0.4]] as const;
  const rings = rows.map(([y, r]) => lay(f, round(r, r, 16, half), y));
  const paint = brass(50);
  // Sides 13, 14, 15, 0 and 1 look forward.
  const open = (side: number): boolean => [13, 14, 15, 0, 1].includes(side);
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < 16; i++) {
      if (r === 4 && open(i)) continue;
      const j = (i + 1) % 16;
      const look = paint(r > 5 ? r + 20 : r, r > 5 ? Math.floor(i / 2) : i);
      facet(mesh, a[i]!, a[j]!, b[j]!, look);
      facet(mesh, a[i]!, b[j]!, b[i]!, look);
    }
  }
  loft(mesh, [lay(f, round(3, 3, 16, half), 184.2), rings[0]!], dark(C.dim), "none");
  // The slit is cut deep, between two lips.
  const wide = 5 * half * 1.02;
  const strip = (target: PaintMesh, r0: number, y0: number, r1: number, y1: number, look: Paint): void => {
    const at = (k: number, r: number, y: number): Vec3 => {
      const a = lerp(-wide, wide, k / 10);
      return cm(Math.sin(a) * r, y, Math.cos(a) * r);
    };
    for (let k = 0; k < 10; k++) {
      const [a, b, c, d] = [at(k, r0, y0), at(k + 1, r0, y0), at(k + 1, r1, y1), at(k, r1, y1)];
      facet(target, a, b, c, look(0, k));
      facet(target, a, c, d, look(0, k));
    }
  };
  strip(mesh, 14.9, 191.9, 14.9, 192.7, brass(51, 1.25));
  strip(mesh, 13.9, 191.4, 14.9, 191.9, brass(51, 0.8));
  strip(mesh, 14.9, 192.7, 12, 192.9, brass(51, 1.3));
  strip(mesh, 12, 196.4, 15, 196.2, () => dark(C.dim));
  strip(mesh, 15, 196.2, 14.8, 197, brass(52, 1.25));
  strip(mesh, 14.8, 197, 13.8, 197.6, brass(52, 1.35));
  strip(slit, 12.4, 192.7, 12.4, 196.5, (_, k) => ({ color: scale(C.ember, k > 2 && k < 7 ? 1.1 : 0.9), map: FINE_STROKES }));
  // His neck, which stays in the head, and the spring that hides in it.
  limb(inside, frameOf(cm(0, 176, 0), cm(0, 190, 0), [1, 0, 0]), [[0, 4.2, 4.2], [12, 4.2, 4.2]], () => dark(C.shade), 8);
  return [{ bone: "head", mesh }, { bone: "head", lit: "threat", mesh: slit }, { bone: "head", mesh: inside }];
}
/** The spring in his neck, 20 cm long as modelled; at rest it is pressed flat. */
function coil(): Part {
  const mesh = new PaintMesh();
  const turns = 5;
  const steps = turns * 7;
  const points = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const a = (i / steps) * turns * Math.PI * 2;
    return cm(Math.sin(a) * 3.6, 174 + (i / steps) * 20, Math.cos(a) * 3.6);
  });
  mesh.wire(points, 0.0085, { color: C.steel, map: FINE_STROKES }, 4);
  return { bone: "coil", mesh };
}

// ---------- What he has twice ----------

function leg(side: "L" | "R"): Part[] {
  const { hip, knee, ankle } = LEGS[side];
  const way = side === "L" ? 1 : -1;
  const out: Vec3 = [way, 0, 0];
  const long = Math.hypot(...less(knee, hip)) * 100;
  const [thigh, shin, foot] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  ball(thigh, hip, 4.3, brass(60, 0.85), 8);
  // Its top is cut aslant, the outer corner high.
  limb(thigh, frameOf(hip, knee, out), [[1.6, 6, 5.4, 0.4, -0.93], [9, 5.6, 5.2, 0.1, -0.1], [24, 4.4, 4.5], [long - 4, 3.4, 3.4]], brass(61), 6);
  ball(shin, knee, 5.7, brass(62, 1.1), 9);
  limb(shin, frameOf(knee, ankle, out), [[4, 2.3, 2.3], [7.4, 2.9, 2.9], [14.9, 5.2, 5.1], [26.4, 4.1, 4.2], [36.4, 2.8, 2.9], [47.6, 2, 2.1]], brass(63), 6, Math.PI / 6);
  // The foot, in ways of its own: forward along the toes.
  const [s, c] = [Math.sin(TURNED) * way, Math.cos(TURNED)];
  const at = (forth: number, aside: number, up: number): Vec3 => [ankle[0] + (s * forth + c * aside * way) / 100, up / 100, ankle[2] + (c * forth - s * aside * way) / 100];
  const outline = [[18, -0.9], [18, 0.9], [6, 3.7], [-3, 2.9], [-4.6, 0], [-3, -2.9], [6, -3.7]] as const;
  const sole = (k: number, forth: number, up: number, toe: number): Vec3[] => {
    const points = outline.map(([f, a]) => at(f > 10 ? toe : f * k + forth, a * k, f > 10 ? Math.min(up, 2.6 + (up - 2.6) * 0.2) : up));
    return way > 0 ? points : points.reverse();
  };
  loft(foot, [sole(1, 0, 0, 18), sole(1.02, 0, 1.4, 18.2), sole(0.8, 0.4, 4.6, 12), sole(0.6, 0, 8.4, 3.2), sole(0.54, 0, 11, 2)], brass(64), "both");
  ball(foot, ankle, 2.9, brass(65, 1.1), 7);
  return [{ bone: `thigh${side}`, mesh: thigh }, { bone: `shin${side}`, mesh: shin }, { bone: `foot${side}`, mesh: foot }];
}

function arm(side: "L" | "R"): Part[] {
  const { shoulder, elbow, tip, flat } = ARMS[side];
  const way = side === "L" ? 1 : -1;
  const [pad, upper, hand, edge] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const f = frameOf(cm(way * 12, 166.5, -1), cm(way * 35, 158.6, -1.4), [0, 1, 0]);
  limb(pad, f, [[0, 7.5, 11], [4, 9.2, 11.4], [20, 10, 10.6]], plum(70), 8, Math.PI / 8);
  washer(pad, f, round(11.4, 11.6, 8, Math.PI / 8), round(8, 8.4, 8, Math.PI / 8), 18.6, 22.6, brass(71, 1.05), 0.8);
  washer(pad, f, round(9.6, 12.2, 8, Math.PI / 8), round(6, 9, 8, Math.PI / 8), 0, 2.6, brass(72, 1.05), 0.6);
  loft(pad, [lay(f, round(8.6, 9, 8, Math.PI / 8), 19.9), lay(f, round(8.5, 8.9, 8, Math.PI / 8), 20.5)], dark(C.night), "last");
  ball(upper, shoulder, 5.6, brass(73, 0.9), 8);
  limb(upper, frameOf(shoulder, elbow, [0, 0, 1]), [[2, 4.4, 3.8], [12, 4.5, 3.4], [30, 3, 2.7], [36.5, 2.6, 2.6]], brass(74), 6);

  const long = side === "R";
  const [r, bolt, thick] = long ? [6.2, 2.7, 1.9] : [4.7, 2.2, 1.6];
  const whole = Math.hypot(...less(tip, elbow)) * 100;
  const disc = frameOf(elbow, [elbow[0] + flat[0], elbow[1] + flat[1], elbow[2] + flat[2]], less(tip, elbow));
  washer(hand, disc, round(r, r, 8, Math.PI / 8), round(bolt * 0.8, bolt * 0.8, 8, Math.PI / 8), -thick * 1.3, thick * 1.3, black(75), 0.7);
  for (const face of [1, -1]) limb(hand, { ...disc, v: times(disc.v, face), w: times(disc.w, face) }, [[0, bolt, bolt], [thick * 1.3 + 1, bolt, bolt], [thick * 1.3 + 1.7, bolt * 0.6, bolt * 0.6]], brass(76, 1.2), 6);
  // Thick in the middle and sharp at its edges.
  const blade = frameOf(elbow, tip, cross(less(tip, elbow), flat));
  const six = (w: number, t: number, ridge: number): Flat => [[0 - w * ridge, t], [w * ridge, t], [w, 0], [w * ridge, -t], [-w * ridge, -t], [-w, 0]] as const;
  const rows: readonly (readonly [number, number, number, number])[] = long
    ? [[0.03, 3.2, 1.7, 0.6], [0.655, 2.3, 1.5, 0.6], [0.672, 3.9, 2, 0.3], [0.735, 7.2, 2.5, 0.12], [0.785, 6.7, 2.4, 0.1], [0.995, 0.4, 0.4, 0.2]]
    : [[0.05, 2.4, 1.6, 0.6], [0.5, 1.8, 1.4, 0.6], [0.52, 3, 1.8, 0.3], [0.6, 5.4, 2.3, 0.12], [0.7, 5, 2.2, 0.12], [0.98, 2.1, 1.2, 0.3]];
  loft(hand, rows.map(([d, w, t, ridge]) => lay(blade, six(w, t, ridge), d * whole)), black(77));
  // Ember along both edges of the spade.
  const [from, to] = long ? [3, 5] : [3, 5];
  for (const face of [1, -1]) {
    const line = rows.slice(from, to + 1).map(([d, w]) => on(blade, w * face, 0, d * whole));
    for (let i = 0; i < line.length - 1; i++) {
      const strip = frameOf(line[i]!, line[i + 1]!, blade.u);
      const far = Math.hypot(...less(line[i + 1]!, line[i]!)) * 100;
      limb(edge, strip, [[-0.2, 0.75, 0.75], [far + 0.2, i === line.length - 2 ? 0.45 : 0.75, i === line.length - 2 ? 0.45 : 0.75]], facets(C.ember, 78), 4);
    }
  }
  return [{ bone: `pad${side}`, mesh: pad }, { bone: `arm${side}`, mesh: upper }, { bone: `hand${side}`, mesh: hand }, { bone: `hand${side}`, lit: "threat", mesh: edge }];
}

export const winderParts = (): Part[] => [hips(), torso(), ...gears(), key(), pin(), ...head(), coil(), ...leg("L"), ...leg("R"), ...arm("L"), ...arm("R")];
