import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";

/** The Cuckoo's bones and shape. Numbers in centimetres, from docs/campaign/reference/views/nightmare-cuckoo/parts.json. */

export type Side = "L" | "R";
/** Its left is +x. */
export const SIDES = [["L", 1], ["R", -1]] as const;
export const BLADES = [1, 2, 3, 4, 5, 6] as const;

const m = (p: Vec3): Vec3 => [p[0] / 100, p[1] / 100, p[2] / 100];
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);
const across = (p: Vec3, way: number): Vec3 => [p[0] * way, p[1], p[2]];

/** How far the wings are swept back as modelled. */
export const SWEPT = (43 * Math.PI) / 180;
const SHOULDER: Vec3 = [14, 48.5, -7];
const ALONG: Vec3 = [Math.cos(SWEPT), 0, -Math.sin(SWEPT)];
const OUT: Vec3 = [Math.sin(SWEPT), 0, Math.cos(SWEPT)];
/** A point of the left wing by its place in the front view, whatever it lies `out` of the plane of its blades. */
const onWing = (side: number, up: number, out = 0): Vec3 => {
  const p = add([14.6, up, -7.6], ALONG, (side - 14.6 - out * OUT[0]) / Math.cos(SWEPT));
  return add(p, OUT, out);
};
type Flat = readonly [side: number, up: number];
const FEATHERS: Readonly<Record<(typeof BLADES)[number], { joint: Flat; corners: readonly Flat[] }>> = {
  1: { joint: [27.8, 60.6], corners: [[54.3, 90], [52.8, 77.9], [33.8, 59.8], [25.5, 58.2], [27, 68]] },
  2: { joint: [25, 55.6], corners: [[61.3, 75.6], [55.8, 64.4], [32.6, 54.7], [23.8, 54.2], [30, 64]] },
  3: { joint: [24, 52.7], corners: [[60.6, 59.3], [53.3, 51.1], [28.4, 49.7], [22.8, 51.7], [30, 58]] },
  4: { joint: [22.2, 49.4], corners: [[52.8, 44.3], [43.3, 39.7], [23.8, 47.5], [20.3, 50.5], [29.4, 53]] },
  5: { joint: [19.7, 47.8], corners: [[39.1, 33.9], [31.3, 33.7], [18.8, 46.2], [18, 50], [26, 51]] },
  6: { joint: [17.3, 46.6], corners: [[27.2, 29.9], [21.3, 31.6], [15, 43.4], [14.8, 46.4], [22, 49]] },
};
const ARM: readonly Flat[] = [[13.4, 53.4], [9.9, 50], [11.2, 45.6], [15.6, 44], [23.8, 52.4], [19.3, 55]];
const HAND: readonly Flat[] = [[30.3, 71.5], [20.9, 64.4], [19.3, 54.2], [23.8, 52.7], [26.9, 63.5]];
const ELBOW: Flat = [21.6, 54];
const TAIL = {
  In: { from: [3.7, 22.8, -14], to: [9.5, 6.6, -36.5], wide: [8.5, -2.9, -8], half: 4.4 },
  Out: { from: [7.9, 24.4, -12], to: [18.9, 11, -26.5], wide: [-2.2, -9.1, 8], half: 5.6 },
} as const;
export const HINGE: Vec3 = [0, 69, -9];
const GEAR: Vec3 = [0, 36.7, 15.4];
const HANGS = [22.5, 15.5, 8] as const;

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "body", parent: "root", at: m([0, 36, 0]) },
  { name: "head", parent: "body", at: m([0, 51.5, 2]) },
  { name: "jaw", parent: "head", at: m([0, 57, 15]) },
  { name: "roof", parent: "head", at: m(HINGE) },
  { name: "gear", parent: "body", at: m(GEAR) },
  { name: "tail", parent: "body", at: m([0, 24, -9]) },
  { name: "spring1", parent: "body", at: m([0, HANGS[0], 0]) },
  { name: "spring2", parent: "spring1", at: m([0, HANGS[1], 0]) },
  { name: "spring3", parent: "spring2", at: m([0, HANGS[2], 0]) },
  ...SIDES.flatMap(([side, way]): Bone[] => [
    { name: `tailIn${side}`, parent: "tail", at: m(across(TAIL.In.from, way)) },
    { name: `tailOut${side}`, parent: "tail", at: m(across(TAIL.Out.from, way)) },
    { name: `wing${side}`, parent: "body", at: m(across(SHOULDER, way)) },
    { name: `hand${side}`, parent: `wing${side}`, at: m(across(onWing(...ELBOW), way)) },
    ...BLADES.map((i): Bone => ({ name: `blade${i}${side}`, parent: `hand${side}`, at: m(across(onWing(...FEATHERS[i].joint), way)) })),
  ]),
];

// ---------- Paint ----------

export const C = {
  wood: hex("#58402f"), woodLight: hex("#94704f"), woodDark: hex("#241a1b"), woodCold: hex("#343643"),
  shingle: hex("#7a5b41"), shingleLight: hex("#a5815c"), shingleDark: hex("#453125"),
  // Lighter than on the picture: its wings have to be seen before a dark wall, fifteen metres off.
  brass: hex("#b3914e"), brassLight: hex("#f0d9a0"), brassDark: hex("#5c4a34"), patina: hex("#8c7848"),
  steel: hex("#80858f"), steelLight: hex("#c3c8cf"), steelDark: hex("#3f434d"),
  amber: hex("#ff9f24"), amberDark: hex("#c25a16"), ember: hex("#ff4a22"), core: hex("#ffb27a"), black: hex("#120d10"),
};
const dice = (a: number, b = 0, c = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const made = (make: (mesh: PaintMesh) => void): PaintMesh => {
  const mesh = new PaintMesh();
  make(mesh);
  return mesh;
};
const normalOf = (a: Vec3, b: Vec3, c: Vec3): Vec3 => norm(cross(sub(b, a), sub(c, a)));
/** As the light falls on a flat field: light where it looks up, dark below and cold at the back. */
function litBy(n: Vec3, [base, light, dark]: readonly [Rgb, Rgb, Rgb], chance: number, cold?: Rgb): Rgb {
  const v = 0.6 * n[1] + 0.32 * n[2] - 0.12 * Math.abs(n[0]) + (chance - 0.5) * 0.75;
  const c = v > 0 ? blend(base, light, Math.min(0.9, v * 1.15)) : blend(base, dark, Math.min(0.8, -v * 1.15));
  return cold && n[2] < 0.35 && chance > 0.6 ? blend(c, cold, 0.55) : c;
}
const WOOD = [C.wood, C.woodLight, C.woodDark] as const;
const SHINGLE = [C.shingle, C.shingleLight, C.shingleDark] as const;

/** An eight-sided ring with flat sides to the front and back, left and right. */
type Row = readonly [up: number, wide: number, front: number, back: number];
const EDGE = Math.tan(Math.PI / 8);
function ringOf([up, wide, front, back]: Row, seed = 0): Vec3[] {
  const [middle, deep] = [(front + back) / 2, (front - back) / 2];
  return ([[EDGE, 1], [1, EDGE], [1, -EDGE], [EDGE, -1], [-EDGE, -1], [-1, -EDGE], [-1, EDGE], [-EDGE, 1]] as const).map(([x, z], i): Vec3 => {
    // Carved with a knife: no edge runs quite straight. What faces the front stays true, for the gear and the beak.
    const slip = i === 0 || i === 7 ? 0 : (dice(i, seed) - 0.5) * 1.5;
    return [x * wide, up + slip, middle + z * deep];
  });
}
/** Carved wood between two rows: each side is two flat cuts. */
function carved(mesh: PaintMesh, rows: readonly Row[], seed: number): Vec3[][] {
  const rings = rows.map((row, i) => ringOf(row, seed + i));
  const id = mesh.freshId();
  const look = (a: Vec3, b: Vec3, c: Vec3, chance: number): Look => ({ color: litBy(normalOf(a, b, c), WOOD, chance, C.woodCold), id, skin: Skin.wood, map: FINE_STROKES });
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < 8; i++) {
    const [a, b, c, d] = [rings[r]![i]!, rings[r]![(i + 1) % 8]!, rings[r + 1]![(i + 1) % 8]!, rings[r + 1]![i]!].map(m) as [Vec3, Vec3, Vec3, Vec3];
    const [one, two] = [dice(r, i, seed), dice(i, r, seed + 3)];
    if ((r + i) % 2) {
      facet(mesh, a, b, c, look(a, b, c, one));
      facet(mesh, a, c, d, look(a, c, d, two));
    } else {
      facet(mesh, a, b, d, look(a, b, d, one));
      facet(mesh, b, c, d, look(b, c, d, two));
    }
  }
  for (const [ring, flip] of [[rings[0]!, true], [rings.at(-1)!, false]] as const) {
    const middle = m(ring.reduce((sum, p) => add(sum, p, 1 / 8), [0, 0, 0] as Vec3));
    for (let i = 0; i < 8; i++) {
      const [p, q] = [m(ring[i]!), m(ring[(i + 1) % 8]!)];
      if (flip) facet(mesh, q, p, middle, { color: C.woodDark, id });
      else facet(mesh, p, q, middle, { color: C.wood, id });
    }
  }
  return rings;
}
/** A crack in a carved side: a long dark wedge, with a light edge where the knife slipped. */
function crack(mesh: PaintMesh, rings: readonly Vec3[][], side: number, from: readonly [row: number, along: number], to: readonly [row: number, along: number], wide: number): void {
  const on = ([row, along]: readonly [number, number]): Vec3 => {
    const r = Math.min(rings.length - 2, Math.floor(row));
    const at = (ring: readonly Vec3[]): Vec3 => add(ring[side]!, sub(ring[(side + 1) % 8]!, ring[side]!), along);
    return add(at(rings[r]!), sub(at(rings[r + 1]!), at(rings[r]!)), row - r);
  };
  const [p, q] = [on(from), on(to)];
  const n = normalOf(rings[Math.floor(from[0])]![side]!, rings[Math.floor(from[0])]![(side + 1) % 8]!, rings[Math.floor(from[0]) + 1]![(side + 1) % 8]!);
  const beside = norm(cross(sub(q, p), n));
  const lift = 0.32;
  const id = mesh.freshId();
  const [a, b, c, d] = [add(p, n, lift), add(add(p, beside, wide), n, lift), add(add(p, beside, wide * 1.7), n, lift * 0.6), add(q, n, lift)];
  for (const [u, v, w, color] of [[a, b, d, C.black], [b, c, d, C.woodLight]] as const) {
    const flips = cross(sub(v, u), sub(w, u)).reduce((sum, x, i) => sum + x * n[i]!, 0) < 0;
    facet(mesh, m(u), m(flips ? w : v), m(flips ? v : w), { color, id });
  }
}

/** A flat outline moved inwards, corner by corner; its corners run the way round that `plate` puts them. */
function inset(corners: readonly Flat[], by: number): Flat[] {
  const n = corners.length;
  const line = (i: number): { p: Flat; d: Flat } => {
    const [a, b] = [corners[i]!, corners[(i + 1) % n]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d: Flat = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    return { p: [a[0] - d[1] * by, a[1] + d[0] * by], d };
  };
  return corners.map((_, i): Flat => {
    const [one, two] = [line((i + n - 1) % n), line(i)];
    const det = one.d[0] * two.d[1] - one.d[1] * two.d[0];
    if (Math.abs(det) < 1e-3) return two.p;
    const k = ((two.p[0] - one.p[0]) * two.d[1] - (two.p[1] - one.p[1]) * two.d[0]) / det;
    return [one.p[0] + one.d[0] * k, one.p[1] + one.d[1] * k];
  });
}
const areaOf = (c: readonly Flat[]): number => c.reduce((sum, [x, y], i) => { const [u, v] = c[(i + 1) % c.length]!; return sum + x * v - u * y; }, 0) / 2;
/** What of an outline lies between two distances along a direction. */
function between(corners: readonly Flat[], d: Flat, from: number, to: number): Flat[] {
  const cut = (list: readonly Flat[], keeps: (p: Flat) => number): Flat[] => list.flatMap((p, i) => {
    const q = list[(i + 1) % list.length]!;
    const [a, b] = [keeps(p), keeps(q)];
    const mid: Flat = [p[0] + ((q[0] - p[0]) * a) / (a - b || 1), p[1] + ((q[1] - p[1]) * a) / (a - b || 1)];
    return a >= 0 ? (b >= 0 ? [p] : [p, mid]) : b >= 0 ? [mid] : [];
  });
  const along = ([x, y]: Flat): number => x * d[0] + y * d[1];
  return cut(cut(corners, (p) => along(p) - from), (p) => to - along(p));
}

interface Plate {
  /** From its own outline into the model's centimetres, `out` of its plane. */
  place: (p: Flat, out: number) => Vec3;
  corners: readonly Flat[];
  thick: number;
  rim: number;
  /** Which way it is long, from its joint to its end. */
  long: Flat;
  way: number;
  seed: number;
  dark?: number;
}
/** A blade of sheet brass: a worn field on both sides, and a filed edge that catches the light. */
function plate(mesh: PaintMesh, { place, corners: given, thick, rim, long, way, seed, dark = 0 }: Plate): void {
  const corners = areaOf(given) < 0 ? [...given].reverse() : given;
  const inner = inset(corners, rim);
  const id = mesh.freshId();
  const put = (a: Vec3, b: Vec3, c: Vec3, look: Look): void => {
    const [p, q, r] = [a, b, c].map((v) => m(across(v, way))) as [Vec3, Vec3, Vec3];
    if (way > 0) facet(mesh, p, q, r, look);
    else facet(mesh, p, r, q, look);
  };
  const paint = (color: Rgb, more: Partial<Look> = {}): Look => ({ color: blend(color, C.brassDark, dark), id, map: FINE_STROKES, ...more });
  for (const face of [1, -1] as const) {
    const h = (thick / 2) * face;
    const turn = (a: Vec3, b: Vec3, c: Vec3, look: Look): void => (face > 0 ? put(a, b, c, look) : put(a, c, b, look));
    // Dark under its neighbours, worn bright in the middle, and tarnished before the end.
    const bands = [[0, 0.3, 0.42], [0.3, 0.55, 0.16], [0.55, 0.8, -0.1], [0.8, 1, 0.12]] as const;
    for (const [k0, k1, shade] of bands) {
      const slip = (dice(seed, k0 * 9, face) - 0.5) * 0.07;
      const lean: Flat = norm2([long[0] - long[1] * 0.45, long[1] + long[0] * 0.45]);
      const spans = inner.map(([x, y]) => x * lean[0] + y * lean[1]);
      const [f, t] = [Math.min(...spans), Math.max(...spans)];
      const field = between(inner, lean, k0 === 0 ? f - 1 : f + (t - f) * (k0 + slip), k1 === 1 ? t + 1 : f + (t - f) * (k1 + (dice(seed, k1 * 9, face) - 0.5) * 0.07));
      const v = shade + (dice(seed, k0 * 31, face + 2) - 0.5) * 0.2;
      const color = v > 0 ? blend(C.brass, v > 0.4 ? C.brassDark : C.patina, Math.min(1, v * 1.5)) : blend(C.brass, C.brassLight, -v);
      for (let i = 1; i < field.length - 1; i++) turn(place(field[0]!, h), place(field[i]!, h), place(field[i + 1]!, h), paint(color));
    }
    for (let i = 0; i < corners.length; i++) {
      const j = (i + 1) % corners.length;
      const [a, b, c, d] = [place(corners[i]!, h * 0.35), place(corners[j]!, h * 0.35), place(inner[j]!, h), place(inner[i]!, h)];
      // Edges that look up shine, the others are in shade.
      const outwards: Flat = [corners[j]![1] - corners[i]![1], corners[i]![0] - corners[j]![0]];
      const up = norm(sub(place([corners[i]![0] + outwards[0], corners[i]![1] + outwards[1]], 0), place(corners[i]!, 0)))[1];
      const color = up > 0 ? blend(C.brass, C.brassLight, 0.45 + 0.55 * up) : blend(C.brass, C.brassDark, 0.2 + 0.4 * -up);
      turn(a, b, c, paint(color));
      turn(a, c, d, paint(color));
    }
  }
  for (let i = 0; i < corners.length; i++) {
    const j = (i + 1) % corners.length;
    const h = (thick / 2) * 0.35;
    const [a, b, c, d] = [place(corners[i]!, -h), place(corners[j]!, -h), place(corners[j]!, h), place(corners[i]!, h)];
    put(a, b, c, paint(C.brassLight));
    put(a, c, d, paint(C.brassLight));
  }
}
const norm2 = ([x, y]: Flat): Flat => [x / Math.hypot(x, y), y / Math.hypot(x, y)];

/** A flat button of `sides` corners about a point, `r` wide and `deep` high along `n`; its top may be a bead. */
function button(mesh: PaintMesh, at: Vec3, n: Vec3, r: number, deep: number, color: Rgb, { sides = 8, bead = 0, edge = color, top = r }: { sides?: number; bead?: number; edge?: Rgb; top?: number } = {}): void {
  const u = norm(cross([0, 1, 0], n));
  const v = cross(n, u);
  const id = mesh.freshId();
  const on = (i: number, rr: number, out: number): Vec3 => m(add(add(add(at, u, Math.cos((i / sides) * Math.PI * 2) * rr), v, Math.sin((i / sides) * Math.PI * 2) * rr), n, out));
  const middle = m(add(at, n, deep + bead));
  for (let i = 0; i < sides; i++) {
    facet(mesh, on(i, r, 0), on(i + 1, r, 0), on(i + 1, top, deep), { color: edge, id, map: FINE_STROKES });
    facet(mesh, on(i, r, 0), on(i + 1, top, deep), on(i, top, deep), { color: edge, id, map: FINE_STROKES });
    facet(mesh, on(i, top, deep), on(i + 1, top, deep), middle, { color, id, map: FINE_STROKES });
  }
}

// ---------- Its parts ----------

const BODY: readonly Row[] = [[21.5, 5, 5, -6], [24.9, 10.4, 10.5, -13], [30, 13.8, 14, -16.3], [36, 14.8, 15, -14], [42.5, 15.1, 15.4, -11.2], [46.3, 14.7, 14.8, -9.7], [50.3, 11.6, 13.6, -6.8], [51.8, 8, 9, -4]];
const HEAD: readonly Row[] = [[51.2, 10.2, 12.8, -5.8], [56.5, 12.5, 17, -8], [62, 12.2, 19.2, -8.2], [67, 11.7, 18.8, -7.6], [70.5, 9.6, 15.5, -5.8]];

function theBody(mesh: PaintMesh): void {
  const rings = carved(mesh, BODY, 3);
  crack(mesh, rings, 1, [4.9, 0.3], [3.2, 0.42], 0.9);
  crack(mesh, rings, 6, [4.9, 0.7], [2.9, 0.55], 0.8);
  crack(mesh, rings, 2, [2.1, 0.6], [3.9, 0.45], 0.8);
  crack(mesh, rings, 5, [2.05, 0.4], [3.7, 0.6], 0.8);
  crack(mesh, rings, 3, [4.95, 0.35], [2.6, 0.5], 1);
  crack(mesh, rings, 4, [2.05, 0.7], [4.3, 0.55], 0.9);
  crack(mesh, rings, 0, [1.95, 0.75], [1.2, 0.6], 0.8);
  crack(mesh, rings, 7, [4.95, 0.8], [4.1, 0.65], 0.7);
  // The ball its head turns on.
  const ball = [-9.4, -5.5, 0, 5.5, 9.4].map((up) => {
    const r = Math.sqrt(10.4 ** 2 - up ** 2);
    return ringOf([51.5 + up, r, 2 + r, 2 - r]).map(m);
  });
  const id = mesh.freshId();
  loft(mesh, ball, (_, i) => ({ color: blend(C.woodDark, C.brassDark, 0.2 + 0.4 * dice(i, 8)), id, map: FINE_STROKES }));
  // The seat of the gear, cut into its breast.
  button(mesh, [0, GEAR[1], 10], [0, 0, 1], 10.2, 5.6, C.black, { sides: 12, edge: C.woodDark, top: 9.6 });
  // A brass plate on each shoulder, and on it the round housing in which the arm turns: however it stands, no sky shows between them.
  for (const [, way] of SIDES) {
    const [n, middle]: [Vec3, Vec3] = [norm([1, 0.18, -0.42]), [13.2, 46.6, -5]];
    const along = norm(cross([0, 1, 0], n));
    const upwards = cross(n, along);
    plate(mesh, { place: (p, o) => add(add(add(middle, along, p[0]), upwards, p[1]), n, o), corners: [[-5, -4.6], [-1.5, -6.4], [4.4, -5], [5.4, 3.2], [1.5, 6], [-4.4, 4.4]], thick: 2.4, rim: 1, long: [0, 1], way, seed: 47, dark: 0.15 });
    button(mesh, across([11.4, 48, -6.2], way), across(norm([1, 0.05, -0.5]), way), 4.6, 3.4, C.brass, { sides: 9, edge: C.brassDark, top: 3.6, bead: 0.7 });
  }
}
/** The brass wheel in its breast: twelve teeth, a raised rim, and a hole through which one sees the wood. */
function theGear(mesh: PaintMesh, { amber, amberDark }: Record<"amber" | "amberDark", Rgb> = C): void {
  const id = mesh.freshId();
  const teeth = 12;
  const at = (a: number, r: number, z: number): Vec3 => m([GEAR[0] + Math.sin(a) * r, GEAR[1] + Math.cos(a) * r, GEAR[2] + z]);
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: Rgb): void => {
    facet(mesh, a, c, b, { color, id, map: FINE_STROKES });
    facet(mesh, a, d, c, { color, id, map: FINE_STROKES });
  };
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const [a0, a1, a2, a3] = [i * step - step * 0.3, i * step - step * 0.2, i * step + step * 0.2, i * step + step * 0.3];
    const next = (i + 1) * step - step * 0.3;
    const top = 1.8;
    quad(at(a3, 7, top), at(a0, 7, top), at(a1, 8.9, top), at(a2, 8.9, top), amber);
    quad(at(a2, 8.9, 0), at(a2, 8.9, top), at(a1, 8.9, top), at(a1, 8.9, 0), amberDark);
    quad(at(a1, 8.9, 0), at(a1, 8.9, top), at(a0, 7, top), at(a0, 7, 0), amberDark);
    quad(at(a3, 7, 0), at(a3, 7, top), at(a2, 8.9, top), at(a2, 8.9, 0), amberDark);
    quad(at(next, 7, 0), at(next, 7, top), at(a3, 7, top), at(a3, 7, 0), amberDark);
    for (const [from, to] of [[a0, a3], [a3, next]] as const) {
      quad(at(to, 5.9, top), at(from, 5.9, top), at(from, 7, top), at(to, 7, top), amber);
      quad(at(to, 5.2, 1.1), at(from, 5.2, 1.1), at(from, 5.9, top), at(to, 5.9, top), amberDark);
      quad(at(to, 4.3, 1.1), at(from, 4.3, 1.1), at(from, 5.2, 1.1), at(to, 5.2, 1.1), amberDark);
      quad(at(to, 3.9, 2.1), at(from, 3.9, 2.1), at(from, 4.3, 1.1), at(to, 4.3, 1.1), amber);
      quad(at(to, 3.1, 2.1), at(from, 3.1, 2.1), at(from, 3.9, 2.1), at(to, 3.9, 2.1), amber);
      quad(at(to, 2.9, 0.6), at(from, 2.9, 0.6), at(from, 3.1, 2.1), at(to, 3.1, 2.1), amberDark);
    }
  }
}
/** The bottom of its hole: a flat bit of old plank with two cracks. */
function theHub(mesh: PaintMesh): void {
  const at = add(GEAR, [0, 0, 0.5]);
  button(mesh, at, [0, 0, 1], 3, 0.1, C.wood, { sides: 8, edge: C.woodDark });
  const id = mesh.freshId();
  for (const [x, wide, lean] of [[-1, 0.42, 0.25], [0.95, 0.34, -0.2]] as const) {
    const on = (side: number, up: number): Vec3 => m(add(at, [side, up, 0.18]));
    facet(mesh, on(x - lean, -2.5), on(x + wide - lean, -2.5), on(x + lean, 2.4), { color: C.black, id });
  }
}

/** Where its eyes sit: on the slanted sides of its face. */
function eyeAt(way: number): { at: Vec3; n: Vec3 } {
  const [low, high] = [ringOf(HEAD[1]!, 21), ringOf(HEAD[2]!, 22)];
  const [a, b, c] = [low[0]!, low[1]!, high[1]!];
  const n = normalOf(a, b, c);
  return { at: across([8.5, 62.3, 14.1], way), n: across(norm([n[0], 0.02, n[2]]), way) };
}
export const eyeOf = (way: number): Vec3 => m(add(eyeAt(way).at, eyeAt(way).n, 1.6));
function theHead(mesh: PaintMesh): void {
  const rings = carved(mesh, HEAD, 20);
  crack(mesh, rings, 1, [1, 0.35], [0.1, 0.5], 0.7);
  crack(mesh, rings, 6, [1.05, 0.6], [0.05, 0.45], 0.8);
  crack(mesh, rings, 2, [2.9, 0.4], [1.1, 0.55], 0.8);
  crack(mesh, rings, 5, [2.9, 0.65], [0.9, 0.5], 0.8);
  crack(mesh, rings, 3, [0.05, 0.5], [2.2, 0.6], 0.9);
  crack(mesh, rings, 4, [2.95, 0.3], [1.3, 0.45], 0.8);
  crack(mesh, rings, 7, [2.95, 0.55], [2.2, 0.45], 0.7);
  for (const [, way] of SIDES) {
    const { at, n } = eyeAt(way);
    button(mesh, add(at, n, -0.6), n, 3.4, 1.5, C.black, { sides: 7, edge: C.woodDark, top: 2.7, bead: -0.6 });
    // A brow of wood over each, that makes it look cross.
    const beside = norm(cross([0, 1, 0], n));
    const [a, b, c, d] = [add(add(at, beside, -3.4 * way), [0, 2.2, 0]), add(add(at, beside, 3.4 * way), [0, 3.9, 0]), add(add(at, beside, 3 * way), [0, 5.6, 0]), add(add(at, beside, -3.4 * way), [0, 4.2, 0])];
    const id = mesh.freshId();
    const [front, back] = [[a, b, c, d].map((p) => m(add(p, n, 1.9))), [a, b, c, d].map((p) => m(add(p, n, -1.5)))] as [Vec3[], Vec3[]];
    const tri = (p: Vec3, q: Vec3, r: Vec3, color: Rgb): void => (way > 0 ? facet(mesh, p, q, r, { color, id, map: FINE_STROKES }) : facet(mesh, p, r, q, { color, id, map: FINE_STROKES }));
    tri(front[0]!, front[1]!, front[2]!, C.woodLight);
    tri(front[0]!, front[2]!, front[3]!, C.wood);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const color = i === 2 ? C.woodLight : C.woodDark;
      tri(back[i]!, back[j]!, front[j]!, color);
      tri(back[i]!, front[j]!, front[i]!, color);
    }
  }
}
function theEyes(mesh: PaintMesh): void {
  for (const [, way] of SIDES) {
    const { at, n } = eyeAt(way);
    button(mesh, add(at, n, 0.2), n, 2.15, 0.7, C.ember, { sides: 8, edge: C.ember, top: 1.4 });
    button(mesh, add(at, n, 0.8), n, 1.05, 0.3, C.core, { sides: 6, edge: C.core, top: 0.7 });
  }
}

/** Along the beak: ahead, its ridge, half its width, its edge, its underside. */
const BEAK = [[14.5, 63.6, 4.6, 57.3, 54.6], [17.6, 63.3, 4.4, 57.2, 54.4], [26.5, 60.9, 3.2, 56, 53.9], [32, 56.7, 1.6, 54, 53], [35.2, 52, 0.1, 52.1, 51.9]] as const;
function theBeak(mesh: PaintMesh, lower: boolean): void {
  const id = mesh.freshId();
  // Its upper half ends in the hook; the lower one is shorter and lies inside it.
  const rows = (lower ? BEAK.slice(0, 4) : BEAK).map(([z, ridge, wide, edge, under], i): Vec3[] => {
    if (!lower) return [[-wide, edge, z], [-wide * 0.55, (ridge * 1.6 + edge) / 2.6, z], [0, ridge, z], [wide * 0.55, (ridge * 1.6 + edge) / 2.6, z], [wide, edge, z], [0, edge + 0.35, z]];
    const thin = i === 3 ? 0.35 : 0.86;
    return [[wide * thin, edge - 0.1, z], [wide * thin * 0.5, under, z], [-wide * thin * 0.5, under, z], [-wide * thin, edge - 0.1, z], [0, edge + 0.1, z]];
  });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < rows[r]!.length; i++) {
    const n = rows[r]!.length;
    const [a, b, c, d] = [rows[r]![i]!, rows[r]![(i + 1) % n]!, rows[r + 1]![(i + 1) % n]!, rows[r + 1]![i]!].map(m) as [Vec3, Vec3, Vec3, Vec3];
    const inside = i >= (lower ? 3 : 4);
    const color = inside ? blend(C.brassDark, C.black, 0.5) : lower ? blend(C.brass, C.brassDark, 0.3 + 0.4 * dice(r, i, 5)) : [blend(C.brass, C.brassDark, 0.25), C.brassLight, blend(C.brassLight, C.brass, 0.3), C.brass][i]!;
    const look: Look = { color: scale(color, 0.92 + 0.16 * dice(i, r, 6)), id, map: FINE_STROKES };
    facet(mesh, a, c, b, look);
    facet(mesh, a, d, c, look);
  }
  const last = rows.at(-1)!.map(m);
  for (let i = 1; i < last.length - 1; i++) facet(mesh, last[0]!, last[i + 1]!, last[i]!, { color: C.brass, id });
  if (!lower) for (const [, way] of SIDES) button(mesh, across([3, 60.2, 19.5], way), norm([way, 0.75, 0.1]), 0.75, 0.25, C.black, { sides: 5, edge: C.brassDark });
}

/** A box between two outlines of four corners each, the lower one first; both run against the clock as seen from above. */
function block(mesh: PaintMesh, low: readonly Vec3[], high: readonly Vec3[], paint: (n: Vec3) => Rgb): void {
  const id = mesh.freshId();
  const [l, h] = [low.map(m), high.map(m)];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => {
    const look: Look = { color: paint(normalOf(a, b, c)), id, skin: Skin.wood, map: FINE_STROKES };
    facet(mesh, a, b, c, look);
    facet(mesh, a, c, d, look);
  };
  quad(h[0]!, h[1]!, h[2]!, h[3]!);
  quad(l[3]!, l[2]!, l[1]!, l[0]!);
  for (let i = 0; i < 4; i++) quad(l[i]!, l[(i + 1) % 4]!, h[(i + 1) % 4]!, h[i]!);
}
/** The little gabled roof: boards, four courses of split shingles that stand further out below, and a ridge. */
function theRoof(mesh: PaintMesh): void {
  const [ridge, eaves] = [[0, 85.4], [17.6, 68.6]] as const;
  const long = Math.hypot(eaves[0] - ridge[0], eaves[1] - ridge[1]);
  const [dx, dy] = [(eaves[0] - ridge[0]) / long, (eaves[1] - ridge[1]) / long];
  /** Down the slope, and out of it. */
  const on = (way: number, down: number, out: number, z: number): Vec3 => [way * (ridge[0] + dx * down - dy * out), ridge[1] + dy * down + dx * out, z];
  const turned = (way: number, list: readonly Vec3[]): Vec3[] => (way > 0 ? [...list] : [...list].reverse());
  const courses = [[-0.6, 7.4, 18.5, -6.6], [6.4, 13.6, 19.5, -8.6], [12.6, 19.8, 20.5, -10.8], [18.8, long + 1, 21.5, -12.7]] as const;
  for (const [, way] of SIDES) {
    // The boards beneath, which one sees from ahead as the two beams of the gable.
    const under = (z0: number, z1: number, from: number, to: number, out: readonly [number, number], seed: number): void => {
      const row = (o: number): Vec3[] => turned(way, [on(way, from, o, z1), on(way, to, o, z1), on(way, to, o, z0), on(way, from, o, z0)]);
      block(mesh, row(out[0]), row(out[1]), (n) => scale(litBy(n, SHINGLE, dice(seed, way)), 0.8));
    };
    under(-7, 16, 0, long - 0.6, [-2.4, -0.2], 1);
    under(16, 19.2, -0.4, long - 0.2, [-4.4, -0.1], 2);
    under(-7.6, -5.6, -0.4, long - 0.2, [-4.2, -0.1], 3);
    for (const [k, [from, to, front, back]] of courses.entries()) {
      const count = 5;
      for (let i = 0; i < count; i++) {
        const seed = k * 11 + i + (way > 0 ? 0 : 50);
        const cutAt = (j: number): number => (j === 0 || j === count ? j / count : (j + (dice(seed - i + j, 4) - 0.5) * 0.35) / count);
        const [z1, z0] = [front + (back - front) * cutAt(i) - (i ? 0.12 : 0), front + (back - front) * cutAt(i + 1) + 0.12];
        const [end, lifts] = [to + (dice(seed, 7) - 0.6) * 0.9, 1.7 + dice(seed, 5) * 0.8];
        const [low, high] = [[-0.4, 0.1], [0.9, lifts + 1]] as const;
        const row = ([a, b]: readonly [number, number]): Vec3[] => turned(way, [on(way, from, a, z1), on(way, end, b, z1), on(way, end, b, z0), on(way, from, a, z0)]);
        block(mesh, row(low), row(high), (n) => litBy(n, SHINGLE, 0.15 + 0.7 * dice(seed, 9)));
      }
    }
  }
  // The gables are closed with short planks.
  for (const [z, face] of [[14.8, 1], [-6.4, -1]] as const) for (let i = 0; i < 5; i++) {
    const [x0, x1] = [-11 + i * 4.4 - 0.2, -11 + (i + 1) * 4.4 + 0.2];
    const topAt = (x: number): number => 81.5 - Math.abs(x) * 0.95;
    const color = blend(C.shingleDark, C.wood, dice(i, 3, face));
    const id = mesh.freshId();
    const [a, b, c, d] = [[x0, 66.5, z], [x1, 66.5, z], [x1, topAt(x1), z], [x0, topAt(x0), z]].map(([x, y, at]) => [x!, y!, at! + (i % 2) * 0.35]).map((p) => m(p as unknown as Vec3)) as [Vec3, Vec3, Vec3, Vec3];
    for (const flat of [[a, b, c, d], [b, a, d, c]] as const) {
      facet(mesh, flat[0], flat[1], flat[2], { color, id, map: FINE_STROKES });
      facet(mesh, flat[0], flat[2], flat[3], { color, id, map: FINE_STROKES });
    }
  }
}

const TURNS = 6.5;
/** A piece of the spring that hangs out of it, between two heights. */
function theSpring(mesh: PaintMesh, high: number, low: number): void {
  const count = Math.round(((high - low) / HANGS[0]) * TURNS * 11);
  const at = (k: number): Vec3 => {
    const up = high + ((low - high) * k) / count;
    const a = (up / HANGS[0]) * TURNS * Math.PI * 2;
    // It runs out into a straight end.
    const r = 3.5 * Math.min(1, 0.25 + Math.max(0, up - 0.4) * 1.2) * (up > 21 ? 0.7 : 1);
    return [Math.sin(a) * r, Math.max(0.5, up), Math.cos(a) * r];
  };
  const id = mesh.freshId();
  for (let k = 0; k < count; k++) {
    const [a, b] = [at(k), at(k + 1)];
    const ahead = (a[2] + b[2]) / 7;
    mesh.bar(m(a), m(b), 0.0052, { color: ahead > 0.25 ? C.steelLight : ahead > -0.45 ? C.steel : C.steelDark, id }, 4);
  }
}

const armPlate = (corners: readonly Flat[], out: number, seed: number, long: Flat, way: number): Plate => ({ place: (p, o) => onWing(p[0], p[1], out + o), corners, thick: 1.3, rim: 1.2, long, way, seed });
/** Blades lie behind one another, so that they can close like a fan. */
const LAYERS = { 1: 0, 2: -0.62, 3: -1.24, 4: -1.86, 5: -2.9, 6: -5.2 } as const;

export function cuckooParts(): Part[] {
  const parts: Part[] = [
    { bone: "body", mesh: made(theBody) },
    { bone: "gear", lit: "weak", mesh: made(theGear) },
    { bone: "gear", mesh: made(theHub) },
    { bone: "head", mesh: made(theHead) },
    { bone: "head", lit: "threat", mesh: made(theEyes) },
    { bone: "head", mesh: made((mesh) => theBeak(mesh, false)) },
    { bone: "jaw", mesh: made((mesh) => theBeak(mesh, true)) },
    { bone: "roof", mesh: made(theRoof) },
    ...([[HANGS[0], HANGS[1]], [HANGS[1], HANGS[2]], [HANGS[2], 0.1]] as const).map(([high, low], i): Part => ({
      bone: `spring${i + 1}`, mesh: made((mesh) => theSpring(mesh, high, low)),
      ...(i < 2 && { bend: (p: Vec3) => ({ bone: `spring${i + 2}`, share: Math.min(1, Math.max(0, (high - p[1] * 100) / (high - low))) }) }),
    })),
  ];
  for (const [side, way] of SIDES) {
    parts.push({
      bone: `wing${side}`, mesh: made((mesh) => {
        plate(mesh, armPlate(ARM, 1.1, 40, norm2([1, 0.7]), way));
        plate(mesh, armPlate(ARM, -4.2, 41, norm2([1, 0.7]), way));
        button(mesh, across(onWing(14, 48.5, 1.6), way), across(OUT, way), 1.5, 0.6, C.steel, { sides: 8, edge: C.steelDark });
      }),
    }, {
      bone: `hand${side}`, mesh: made((mesh) => {
        plate(mesh, armPlate(HAND, 1.3, 42, norm2([0.4, 1]), way));
        plate(mesh, armPlate(HAND, -4.4, 43, norm2([0.4, 1]), way));
        // The pin that holds the fan together.
        button(mesh, across(onWing(23.2, 56.4, -5.5), way), across(OUT, way), 1.2, 8, C.brassDark, { sides: 8, top: 1, bead: 0.2 });
      }),
    });
    for (const i of BLADES) {
      const { joint, corners } = FEATHERS[i];
      const end: Flat = [(corners[0]![0] + corners[1]![0]) / 2, (corners[0]![1] + corners[1]![1]) / 2];
      const long = norm2([(end[0] - joint[0]) / Math.cos(SWEPT), end[1] - joint[1]]);
      parts.push({ bone: `blade${i}${side}`, mesh: made((mesh) => plate(mesh, { place: (p, o) => onWing(p[0], p[1], LAYERS[i] + o), corners, thick: 0.58, rim: 0.85, long, way, seed: i * 7 + way })) });
    }
    for (const [name, { from, to, wide, half }] of Object.entries(TAIL)) {
      const u = norm(sub(to, from));
      const w = sub(wide, [0, 0, 0]);
      const v = norm(add(w, u, -(w[0] * u[0] + w[1] * u[1] + w[2] * u[2])));
      const n = cross(u, v);
      const length = Math.hypot(...sub(to, from));
      const corners: Flat[] = [[-3, -2.8], [length - 2.2, -half], [length + 2.2, half], [-3, 2.8]];
      parts.push({ bone: `tail${name}${side}`, mesh: made((mesh) => plate(mesh, { place: (p, o) => add(add(add(from, u, p[0]), v, p[1]), n, o + (name === "In" ? 0 : -1)), corners, thick: 0.95, rim: 0.85, long: [1, 0], way, seed: 60 + half + way, dark: 0.22 })) });
    }
  }
  return parts;
}

/** What is left of it: one of each, its middle at 0, to be thrown about. */
export const PIECES = {
  blade: made((mesh) => plate(mesh, { place: ([x, y], o) => [x, o, -y], corners: [[-15, -2], [13, -4.6], [18, 4.6], [-15, 2]], thick: 0.95, rim: 0.85, long: [1, 0], way: 1, seed: 5 })),
  cog: made((mesh) => {
    const upright = new PaintMesh();
    theGear(upright, { amber: C.brassLight, amberDark: C.brassDark });
    moved(mesh, upright, GEAR);
  }),
  coil: made((mesh) => {
    const hung = new PaintMesh();
    theSpring(hung, 14, 1);
    moved(mesh, hung, [0, 7.5, 0]);
  }),
  shingle: made((mesh) => block(mesh, [[-4, -0.8, 3], [4, -0.8, 3], [4, -0.8, -3], [-4, -0.8, -3]], [[-4, 0.6, 3], [4, 1, 3], [4, 1, -3], [-4, 0.6, -3]], (n) => litBy(n, SHINGLE, 0.5))),
  roof: made((mesh) => {
    const high = new PaintMesh();
    theRoof(high);
    moved(mesh, high, [0, 76, 4]);
  }),
} as const;
export type Piece = keyof typeof PIECES;
function moved(mesh: PaintMesh, from: PaintMesh, middle: Vec3): void {
  const by = m(middle);
  from.data.forEach((v, i) => mesh.data.push(i % 14 < 3 ? v - by[i % 14]! : v));
}
