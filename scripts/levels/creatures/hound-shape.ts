import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";

/**
 * The Hound's body, after `docs/campaign/reference/views/nightmare-hound/parts.json`: a dog drawn with thick strokes of
 * charcoal that came off the paper. Written in centimetres, as measured; built straight, for the painted stance is a pose.
 */

const COAL = { deep: hex("#151416"), plain: hex("#2b2a2e"), ash: hex("#434147"), edge: hex("#5a575c"), warm: hex("#8a4c20") } as const;
const CANVAS = { light: hex("#e6e3d8"), plain: hex("#c9c6bc"), fold: hex("#98958f"), stain: hex("#a98f72") } as const;
const BONE = hex("#a9a59c");
const [EMBER, CORE] = [hex("#ff4a22"), hex("#ff8a4a")];
const AMBER = { light: hex("#ffc04e"), plain: hex("#ffb02e"), dark: hex("#c9690f"), cord: hex("#7a4a22") } as const;

export const SIDES = [["L", 1], ["R", -1]] as const;
export type Side = (typeof SIDES)[number][0];
const cm = ([x, y, z]: Vec3): Vec3 => [x / 100, y / 100, z / 100];
/** Always the same number from 0 to 1 for the same question. */
const dice = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- Joints, in centimetres ----------

export const JOINT = {
  chest: [0, 66, 16], hips: [0, 69, -6], neck: [0, 70, 25], head: [0, 85, 38], jaw: [0, 79, 42], tangle: [0, 68, 11.3], throat: [0, 77.2, 43],
  shoulder: [12, 68, 22], elbow: [13.1, 38.6, 20.5], wrist: [12.8, 10.5, 20], frontSole: [13.4, 0, 21],
  hip: [8, 61, -17], knee: [10.5, 38.5, -12.5], hock: [13.5, 24.3, -26], ankle: [15.2, 5.5, -24.6], hindSole: [15.4, 0, -23],
  ear: [5.6, 91, 40], tail: [0, 69.4, -22], bend: [0, 76, -37], tip: [0, 82.8, -45],
} as const satisfies Record<string, Vec3>;
const of = (side: number, [x, y, z]: Vec3): Vec3 => [x * side, y, z];
/** In metres and on its side, for the acts. */
export const at = (joint: keyof typeof JOINT, side = 1): Vec3 => cm(of(side, JOINT[joint]));

export const RIBS = [0, 1, 2, 3, 4] as const;
const EYE: Vec3 = [5.35, 88.3, 51.2];
/** The middle of an eye, in metres. */
export const eyeOf = (side: number): Vec3 => cm(of(side, EYE));
const SCARF: Vec3 = [8.8, 70, 32];
const LONG: Vec3 = [-8, 73, 8];
export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "chest", parent: "root", at: at("chest") },
  { name: "hips", parent: "chest", at: at("hips") },
  { name: "neck", parent: "chest", at: at("neck") },
  { name: "head", parent: "neck", at: at("head") },
  { name: "jaw", parent: "head", at: at("jaw") },
  { name: "throat", parent: "jaw", at: at("throat") },
  { name: "tangle", parent: "chest", at: at("tangle") },
  { name: "tail1", parent: "hips", at: at("tail") },
  { name: "tail2", parent: "tail1", at: at("bend") },
  { name: "tail3", parent: "tail2", at: at("tip") },
  { name: "tailCloth", parent: "tail2", at: at("tip") },
  { name: "scarfCloth", parent: "neck", at: cm(SCARF) },
  { name: "scarfCloth2", parent: "scarfCloth", at: cm([12.6, 61, 34.4]) },
  { name: "longCloth", parent: "chest", at: cm(LONG) },
  { name: "longCloth2", parent: "longCloth", at: cm([-17, 57, -8]) },
  ...SIDES.flatMap(([name, side]): Bone[] => [
    { name: `ear${name}`, parent: "head", at: at("ear", side) },
    { name: `arm${name}`, parent: "chest", at: at("shoulder", side) },
    { name: `fore${name}`, parent: `arm${name}`, at: at("elbow", side) },
    { name: `paw${name}`, parent: `fore${name}`, at: at("wrist", side) },
    { name: `thigh${name}`, parent: "hips", at: at("hip", side) },
    { name: `shin${name}`, parent: `thigh${name}`, at: at("knee", side) },
    { name: `hock${name}`, parent: `shin${name}`, at: at("hock", side) },
    { name: `toes${name}`, parent: `hock${name}`, at: at("ankle", side) },
    { name: `rumpCloth${name}`, parent: "hips", at: cm([side * 6, 72, -14]) },
    ...RIBS.map((i): Bone => ({ name: `rib${i}${name}`, parent: "chest", at: cm([side * 1.4, 69, [17, 12.5, 7.5, 3, -1.5][i]!]) })),
  ]),
];

// ---------- Strokes of charcoal ----------

type Paint = (normal: Vec3, middle: Vec3, n: number) => Look;
const TANGLE: Vec3 = [0, 48, 11.3];
const BALL = 6.5;
/** Black, a little lighter where the moon would be, and warm where it looks at the tangle from near by; only a `ridge` is rubbed grey. */
function charcoal(id: number, seed: number, lift = 0, ridge = false): Paint {
  return (n, m, i) => {
    // A stroke keeps its value along its length, and changes it only a little from bend to bend.
    const light = n[1] * 0.75 + n[2] * 0.12 + (dice(seed + (i % 11) * 1.7) - 0.5) * 0.75 + (dice(seed + i * 3.1) - 0.5) * 0.22 + lift;
    const tone = light > 0.6 ? blend(COAL.ash, COAL.edge, ridge ? Math.min(1, (light - 0.6) * 1.6) : 0) : light > -0.12 ? COAL.plain : COAL.deep;
    const to: Vec3 = [TANGLE[0] - m[0], TANGLE[1] - m[1], TANGLE[2] - m[2]];
    const far = Math.hypot(...to) || 1;
    const warm = Math.max(0, (n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / far) * Math.max(0, 1 - far / 26);
    return { color: blend(tone, COAL.warm, Math.min(0.85, warm * 1.7)), id, map: FINE_STROKES };
  };
}
function face(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, paint: Paint, i: number): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-5) return;
  const flat = norm(n);
  mesh.tri(cm(a), cm(b), cm(c), flat, flat, flat, paint(flat, [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], i));
}
/** A flat facetted skin over rings of points, counter-clockwise as seen from the last one; both facets of a field are painted alike. */
function skin(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], paint: Paint, ends = true): void {
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      face(mesh, a[i]!, a[j]!, b[j]!, paint, r * 11 + i);
      face(mesh, a[i]!, b[j]!, b[i]!, paint, r * 11 + i);
    }
  }
  if (!ends) return;
  const [first, last] = [rings[0]!, rings.at(-1)!];
  for (let i = 1; i < first.length - 1; i++) {
    face(mesh, first[0]!, first[i + 1]!, first[i]!, paint, 90);
    face(mesh, last[0]!, last[i]!, last[i + 1]!, paint, 91);
  }
}
type Knot = readonly [x: number, y: number, z: number, half: number, deep?: number];
/** One stroke along a line of knots, `half` as thick across `side` and `deep` the other way. */
function stroke(mesh: PaintMesh, knots: readonly Knot[], paint: Paint, { sides = 5, turn = 0.3, across = [1, 0, 0] as Vec3 } = {}): void {
  const ways = knots.map((_, i): Vec3 => {
    const [p, q] = [knots[Math.max(0, i - 1)]!, knots[Math.min(knots.length - 1, i + 1)]!];
    return norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  });
  skin(mesh, knots.map(([x, y, z, half, deep = half], i) => {
    const d = ways[i]!;
    const on = across[0] * d[0] + across[1] * d[1] + across[2] * d[2];
    const u = norm([across[0] - d[0] * on, across[1] - d[1] * on, across[2] - d[2] * on]);
    const v = cross(d, u);
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const a = turn + (k / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(a) * half, Math.sin(a) * deep];
      return [x + u[0] * c + v[0] * s, y + u[1] * c + v[1] * s, z + u[2] * c + v[2] * s];
    });
  }), paint);
}
/** A solid of flat facets: for knobs, vertebrae and the tangle. */
function knob(mesh: PaintMesh, [x, y, z]: Vec3, [w, h, d]: Vec3, paint: Paint, turn = 0): void {
  const ring = (up: number, k: number): Vec3[] => Array.from({ length: 6 }, (_, i): Vec3 => {
    const a = turn + (i / 6) * Math.PI * 2;
    return [x + Math.sin(a) * w * k, y + up * h, z + Math.cos(a) * d * k];
  });
  skin(mesh, [ring(-1, 0.55), ring(-0.35, 1), ring(0.4, 0.95), ring(1, 0.5)], paint);
}

// ---------- Canvas ----------

/** A piece of torn canvas over a grid of points, seen from both sides; `n` across first. */
function sheet(mesh: PaintMesh, grid: readonly (readonly Vec3[])[], id: number, seed: number): void {
  const paint = (back: boolean): Paint => (n, m, i) => {
    const light = n[1] * 0.5 + (dice(seed + i * 2.3) - 0.5) * 1.1 + (back ? -0.35 : 0.1);
    const color = light > 0.3 ? CANVAS.light : light > -0.25 ? CANVAS.plain : CANVAS.fold;
    // The lower a rag hangs, the more it has soaked up.
    return { color: blend(color, CANVAS.stain, dice(seed * 3 + i) > 0.6 ? Math.max(0, Math.min(0.55, (58 - m[1]) / 40)) : 0), id, map: FINE_STROKES };
  };
  const [front, back] = [paint(false), paint(true)];
  for (let r = 0; r < grid.length - 1; r++) {
    const [a, b] = [grid[r]!, grid[r + 1]!];
    for (let i = 0; i < a.length - 1; i++) {
      const [p, q, s, t] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
      face(mesh, p, q, s, front, r * 7 + i);
      face(mesh, p, s, t, front, r * 7 + i + 40);
      face(mesh, s, q, p, back, r * 7 + i);
      face(mesh, t, s, p, back, r * 7 + i + 40);
    }
  }
}
/** A tatter: a strip that ends in a point. */
function tatter(mesh: PaintMesh, line: readonly Vec3[], wide: number, id: number, seed: number, across: Vec3 = [0, 0, 1]): void {
  sheet(mesh, line.map(([x, y, z], i) => {
    const w = (wide / 2) * (i === line.length - 1 ? 0.06 : 1 - 0.45 * (i / line.length) + (dice(seed + i) - 0.5) * 0.3);
    return [[x - across[0] * w, y - across[1] * w, z - across[2] * w], [x + across[0] * w, y + across[1] * w, z + across[2] * w]] as const;
  }), id, seed);
}

// ---------- The parts ----------

function theHead(root: PaintMesh): Part[] {
  const [head, jaw, eyes, glare, throat] = [root.apart(), root.apart(), root.apart(), root.apart(), root.apart()];
  const id = root.freshId();
  const [paint, bridge] = [charcoal(id, 3), charcoal(id, 3, 0.1, true)];
  /** Front, top and half its width, widest height and half its width, bottom and half its width. */
  const rows = [
    [35.5, 90.5, 3.2, 86, 6, 78, 4.2], [40, 94, 4.2, 87.2, 7.8, 77, 5.4], [46, 94.6, 4.3, 88, 8, 79.4, 6], [50.5, 92.2, 4, 87, 7.1, 80.4, 5],
    [54.2, 88.4, 2.7, 85, 4.8, 80, 4], [60, 85.9, 2.3, 83.6, 3.8, 79.3, 3.2], [63.2, 84.6, 1.8, 82.8, 2.9, 79.8, 2.1],
  ] as const;
  skin(head, rows.map(([z, top, wt, mid, wm, low, wl]): Vec3[] => [[wm, mid, z], [wt, top, z], [-wt, top, z], [-wm, mid, z], [-wl, low, z], [wl, low, z]]), (n, m, i) => (n[1] > 0.7 && Math.abs(m[0]) < 2 && m[2] > 50 ? bridge : paint)(n, m, i));
  const nose = charcoal(root.freshId(), 9, -0.45);
  skin(head, [[61.4, 1.9, 84.9, 81.6, 2.2], [63.4, 2.4, 85, 81.4, 2.7], [64.9, 1.5, 84, 82, 1.9]].map(([z, wt, top, low, wl]): Vec3[] => [[wl!, low!, z!], [wt!, top!, z!], [-wt!, top!, z!], [-wl!, low!, z!]]), nose);
  // The cheekbones and the brows, one stroke each.
  for (const [, side] of SIDES) {
    stroke(head, [[side * 6.6, 90.6, 46, 0.7], [side * 5.9, 91.2, 50, 1.25, 0.9], [side * 3, 88.6, 54.4, 0.4]], charcoal(id, 21 + side, 0.35, true), { sides: 4 });
    stroke(head, [[side * 5.6, 85, 39, 0.5], [side * 6.9, 82.4, 44, 1.2], [side * 4.9, 82.4, 52.4, 0.3]], charcoal(id, 25 + side, 0.05), { sides: 4 });
  }
  // Mouth: dark roof, dark floor and a tongue.
  const dark: Paint = () => ({ color: COAL.deep, id, map: FINE_STROKES });
  skin(jaw, [[39, 80.2, 75.6, 5.2], [45, 78, 73.8, 5], [51, 75, 71, 3.9], [55.4, 72.8, 69.7, 2.5]].map(([z, top, low, w]): Vec3[] => [[w!, (top! + low!) / 2 + 0.6, z!], [w! * 0.86, top!, z!], [-w! * 0.86, top!, z!], [-w!, (top! + low!) / 2 + 0.6, z!], [-w! * 0.6, low!, z!], [w! * 0.6, low!, z!]]), (n, m, i) => (n[1] > 0.7 ? dark : paint)(n, m, i));
  skin(jaw, [[43, 79.6, 1.6], [48, 78, 2], [52.6, 75.6, 1.6], [54.6, 74.6, 0.5]].map(([z, y, w]): Vec3[] => [[w!, y! - 0.8, z!], [0, y!, z!], [-w!, y! - 0.8, z!], [0, y! - 1.8, z!]]), () => ({ color: hex("#6d5a63"), id, map: FINE_STROKES }));
  // What it threatens with burns deep in its mouth; its acts let it grow.
  const glow = root.freshId();
  knob(throat, [0, 77.4, 46.4], [3.5, 2, 4.6], () => ({ color: EMBER, id: glow, map: FINE_STROKES }));
  const tooth = (mesh: PaintMesh, [x, y, z]: Vec3, long: number, thick: number, lean: number): void => {
    const ivory: Paint = (n) => ({ color: scale(BONE, 0.8 + 0.3 * n[2]), id, map: FINE_STROKES });
    const base: Vec3[] = [[x - thick, y, z - thick], [x + thick, y, z - thick], [x, y, z + thick]];
    const tip: Vec3 = [x * 0.97, y - long, z + lean];
    base.forEach((p, i) => (long > 0 ? face(mesh, base[(i + 1) % 3]!, p, tip, ivory, i) : face(mesh, p, base[(i + 1) % 3]!, tip, ivory, i)));
  };
  for (const [, side] of SIDES) {
    tooth(head, [side * 2.1, 80, 61.8], 4, 0.72, 0.5);
    tooth(jaw, [side * 1.9, 72.6, 54.2], -4, 0.66, 0.9);
    for (let i = 0; i < 6; i++) {
      tooth(head, [side * (2.8 + i * 0.32), 79.8, 59.6 - i * 2.1], 2.2 - (i % 2) * 0.6, 0.62, 0.3);
      tooth(jaw, [side * (2.5 + i * 0.36), 74 + i * 0.75, 52.4 - i * 1.55], -(2.3 - (i % 2) * 0.7), 0.58, 0.2);
    }
    for (const x of [0.5, 1.3]) tooth(head, [side * x, 80, 62.9], 1.8, 0.42, 0.2);
    // Eyes: a dark socket, an ember that slants under the brow, and its hot middle.
    const mid: Vec3 = of(side, EYE);
    const out = norm([side * 0.72, 0.3, 0.62]);
    const along = norm([side * -0.55, -0.42, 0.72]);
    const up = cross(out, along);
    const eye = (mesh: PaintMesh, long: number, high: number, lift: number, look: Look): void => {
      const p = (a: number, b: number, c: number): Vec3 => [mid[0] + along[0] * a + up[0] * b + out[0] * c, mid[1] + along[1] * a + up[1] * b + out[1] * c, mid[2] + along[2] * a + up[2] * b + out[2] * c];
      const rim = [p(long, 0, lift - 0.3), p(0.1 * long, high, lift - 0.3), p(-long, high * 0.35, lift - 0.3), p(-0.2 * long, -high * 0.8, lift - 0.3)];
      const top = p(0, 0, lift + 0.35);
      rim.forEach((q, i) => {
        const next = rim[(i + 1) % 4]!;
        const n = cross([next[0] - q[0], next[1] - q[1], next[2] - q[2]], [top[0] - q[0], top[1] - q[1], top[2] - q[2]]);
        const outward = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0;
        face(mesh, outward ? q : next, outward ? next : q, top, () => look, i);
      });
    };
    eye(head, 3, 2.1, 0.15, { color: hex("#120d10"), id, map: FINE_STROKES });
    eye(eyes, 2.1, 1.4, 0.55, { color: EMBER, id: root.freshId(), map: FINE_STROKES });
    eye(glare, 0.8, 0.6, 0.95, { color: CORE, id: root.freshId(), map: FINE_STROKES });
  }
  // The corners of its mouth stretch between the jaws.
  const corners = root.apart();
  for (const [, side] of SIDES) {
    const upper: Vec3[] = [[side * 5.2, 81, 39], [side * 5.7, 80.6, 43], [side * 5, 80.8, 47.4], [side * 4.2, 80.6, 51]];
    const lower: Vec3[] = [[side * 4.6, 77.4, 39.4], [side * 4.7, 76.4, 43.6], [side * 4.2, 76.2, 46.6], [side * 3.8, 75.4, 48.6]];
    for (let i = 0; i < 3; i++) {
      const field = [upper[i]!, lower[i]!, lower[i + 1]!, upper[i + 1]!] as const;
      const looks: Paint = (n, m, k) => (n[0] * side > 0 ? paint(n, m, k) : dark(n, m, k));
      for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [2, 1, 0], [3, 2, 0]] as const) face(corners, field[p]!, field[q]!, field[r]!, looks, 4);
    }
  }
  return [{ bone: "head", mesh: corners, bend: ([, y]) => ({ bone: "jaw", share: y < 0.79 ? 1 : 0 }) }, { bone: "head", mesh: head }, { bone: "jaw", mesh: jaw }, { bone: "head", lit: "threat", mesh: eyes }, { bone: "head", lit: "threat", mesh: glare }, { bone: "throat", lit: "threat", mesh: throat }];
}

function theEar(root: PaintMesh, side: number): PaintMesh {
  const mesh = root.apart();
  const id = root.freshId();
  const row = (y: number, x: number, z: number, w: number, d: number): Vec3[] => [[side * x, y, z + d], [side * x + w, y, z - d * 0.2], [side * x, y, z - d], [side * x - w, y, z - d * 0.2]];
  skin(mesh, [row(88.6, 5.9, 40.2, 2.7, 3.3), row(92.5, 6.1, 40, 2.8, 3.4), row(98, 5.8, 40.6, 2.1, 2.4), row(105, 4.7, 42, 0.18, 0.2)], charcoal(id, 30 + side, 0.12));
  // The hollow of the ear, and the notch of an old fight.
  face(mesh, [side * 5.9 - 1.6, 91.8, 43], [side * 5.9 + 1.6, 91.8, 43], [side * 5.1, 101.6, 42.2], () => ({ color: COAL.deep, id, map: FINE_STROKES }), 0);
  if (side > 0) stroke(mesh, [[8.3, 95.4, 40.4, 0.9], [7, 97.4, 40.2, 1], [7.4, 99.6, 40.8, 0.15]], charcoal(id, 37, -0.5), { sides: 4 });
  return mesh;
}

function theTrunk(root: PaintMesh): Part[] {
  const [chest, hips, neck] = [root.apart(), root.apart(), root.apart()];
  const [a, b, c] = [charcoal(root.freshId(), 40), charcoal(root.freshId(), 50), charcoal(root.freshId(), 60)];
  // Sections stand across the line of the neck.
  const across: Vec3 = [1, 0, 0];
  stroke(neck, [[0, 63.5, 27, 6, 7.2], [0, 69, 28, 7.8, 9.4], [0, 77, 32.2, 7, 7.8], [0, 86, 37.6, 6.5, 6.4], [0, 89, 39.6, 5, 4.6]], c, { sides: 7, turn: Math.PI / 14, across });
  // Two long strokes down the throat.
  for (const [, side] of SIDES) stroke(neck, [[side * 4.4, 80, 41, 0.7], [side * 5.8, 72.5, 36.4, 1.3], [side * 3.4, 62, 32.4, 0.5]], charcoal(root.freshId(), 66 + side, 0.12), { sides: 4 });
  stroke(chest, [[0, 72, 23, 2.6], [0, 73, 12, 2.4], [0, 71.6, 0, 2.2], [0, 70.2, -8, 2.3]], a);
  stroke(hips, [[0, 70, -4, 2.4], [0, 71.4, -13, 2.6], [0, 69.6, -22, 2.8, 2.6], [0, 68.4, -25.4, 1.8]], b);
  for (let i = 0; i < 5; i++) knob(chest, [0, 73.6 - Math.max(0, i - 2) * 0.5, 7 - i * 3.5], [1.7, 1.7, 1.15], charcoal(root.freshId(), 70 + i, 0.3), Math.PI / 6);
  for (let i = 0; i < 3; i++) knob(hips, [0, 72.6 - i * 0.2, -9.4 - i * 3.6], [1.7, 1.6, 1.15], charcoal(root.freshId(), 76 + i, 0.2), Math.PI / 6);
  // Shoulders and hips hang on one stroke each.
  stroke(chest, [[-13, 67.6, 22, 1.8], [-8.4, 72.2, 22, 2.9, 3], [0, 73, 21, 2.8, 3.2], [8.4, 72.2, 22, 2.9, 3], [13, 67.6, 22, 1.8]], a, { across: [0, 0, 1] });
  stroke(hips, [[-9.6, 60.4, -17, 1.8], [-6.6, 67.6, -17.4, 3.1, 3], [0, 70, -17.4, 2.7, 3], [6.6, 67.6, -17.4, 3.1, 3], [9.6, 60.4, -17, 1.8]], b, { across: [0, 0, 1] });
  return [{ bone: "chest", mesh: chest }, { bone: "hips", mesh: hips }, { bone: "neck", mesh: neck }];
}

/**
 * From the spine out to the widest of the barrel and in to a point, evenly along its side with air between them. The second
 * and third end above the tangle, the others close round it from before, behind and below in a ring: so it lies open from both sides.
 */
const RIB_LINES: readonly (readonly Knot[])[] = [
  [[1.2, 69.4, 17, 1.3], [7.6, 67, 18.4, 1.6], [11.2, 61, 19.2, 1.9], [11.2, 52, 20.4, 1.85], [8.8, 45, 20, 1.6], [5.2, 40.8, 17.4, 1.2], [1.8, 39.2, 13.4, 0.15]],
  [[1.2, 69.4, 12.5, 1.3], [7.8, 67.2, 12.8, 1.6], [12, 62, 13, 1.9], [11.4, 57.4, 13.4, 1.6], [6.8, 53.4, 14.2, 0.15]],
  [[1.2, 69.4, 7.5, 1.3], [8, 67, 7.2, 1.6], [12.4, 61, 7, 1.9], [11.6, 56.4, 6.9, 1.6], [7, 52.6, 6.6, 0.15]],
  [[1.2, 69.2, 3, 1.3], [8, 66, 1.8, 1.6], [12.4, 58, 1, 1.9], [11.8, 51, 1, 1.85], [8.6, 46.8, 2.2, 1.5], [4.6, 45.4, 4.6, 0.15]],
  [[1.2, 69, -1.5, 1.3], [7.6, 65, -3.6, 1.6], [12, 56, -5, 1.9], [11, 46.4, -4.6, 1.85], [7, 40.4, -0.6, 1.5], [1.8, 38.6, 6.4, 0.15]],
];

function theTangle(root: PaintMesh): Part[] {
  const [ball, thread, cord] = [root.apart(), root.apart(), root.apart()];
  const id = root.freshId();
  const [[, cy, cz], r] = [TANGLE, BALL];
  const ring = (up: number, wide: number, turn: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => {
    const a = turn + (i / 8) * Math.PI * 2;
    const k = r * (0.94 + 0.12 * dice(up * 7 + i));
    return [Math.sin(a) * wide * k, cy + up * k, cz + Math.cos(a) * wide * k];
  });
  skin(ball, [ring(-0.96, 0.3, 0), ring(-0.62, 0.8, 0.2), ring(0, 1, 0.4), ring(0.62, 0.8, 0.6), ring(0.96, 0.3, 0.8)], (n, _, i) => ({ color: dice(i + 5) + n[1] * 0.3 > 0.55 ? AMBER.light : AMBER.plain, id, map: FINE_STROKES }));
  // Wound with thread, never twice the same way, and so little of it that it stays one bright spot.
  for (let k = 0; k < 5; k++) {
    const pole = norm([dice(k * 3) - 0.5, dice(k * 3 + 1) - 0.5, dice(k * 3 + 2) - 0.5]);
    const u = norm(cross(pole, Math.abs(pole[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(pole, u);
    const lift = (dice(k + 40) - 0.5) * 0.9;
    const reach = r * 1.04;
    const flat = Math.sqrt(1 - lift * lift * 0.5);
    const line = Array.from({ length: 10 }, (_, i): Vec3 => {
      const a = (i / 9) * Math.PI * 2;
      return cm([0, 1, 2].map((q) => [0, cy, cz][q]! + reach * (pole[q]! * lift * 0.7 + flat * (u[q]! * Math.cos(a) + v[q]! * Math.sin(a)))) as unknown as Vec3);
    });
    thread.wire(line, 0.0036, { color: k % 3 === 0 ? AMBER.light : AMBER.dark, id: root.freshId(), map: FINE_STROKES }, 3);
  }
  stroke(cord, [[0.3, 70.6, 11.3, 0.55], [-0.7, 65, 11.7, 0.75], [0.8, 60.6, 11, 0.7], [-0.4, 57, 11.5, 0.8], [0.2, 53, 11.3, 0.5]], () => ({ color: AMBER.cord, id, map: FINE_STROKES }), { sides: 4 });
  return [{ bone: "tangle", lit: "weak", mesh: ball }, { bone: "tangle", lit: "weak", mesh: thread }, { bone: "tangle", mesh: cord }];
}

function theLegs(root: PaintMesh, name: Side, side: number): Part[] {
  const flip = (knots: readonly Knot[]): Knot[] => knots.map(([x, y, z, w, d]) => [x * side, y, z, w, ...(d === undefined ? [] : [d])] as unknown as Knot);
  const make = (seed: number, knots: readonly Knot[], sides = 5): PaintMesh => {
    const mesh = root.apart();
    stroke(mesh, flip(knots), charcoal(root.freshId(), seed + side), { sides, turn: side > 0 ? 0.3 : Math.PI - 0.3 });
    return mesh;
  };
  const arm = make(100, [[11, 73.6, 22, 1.4, 1.8], [12, 69.4, 22.8, 3.2, 3.7], [13, 56, 29.2, 3.3, 4], [13.1, 45, 24.6, 2.6, 3], [13.1, 39.6, 20.8, 3, 3.1], [13.1, 36.4, 20.4, 2.2, 2.4]]);
  const fore = make(110, [[13.1, 41, 20.6, 2, 2.2], [13.1, 37.8, 20.5, 2.9, 2.9], [13, 33, 20.6, 2.3, 2.5], [12.9, 20, 20.4, 1.85, 2], [12.8, 12.6, 20, 1.7, 1.8], [12.8, 9, 20, 1.5, 1.6]]);
  const thigh = make(120, [[7.4, 66.6, -17.2, 2.2, 3], [8.2, 61, -17.2, 3.4, 4.3], [9.6, 48, -14.4, 3.2, 3.6], [10.4, 41, -12.8, 2.6, 2.9], [10.6, 37.6, -12.7, 2.9, 3], [10.8, 35.4, -13.6, 1.9, 2]]);
  const shin = make(130, [[10.2, 40.4, -11.4, 1.8, 2], [10.8, 37, -13.8, 2.5, 2.6], [12.2, 31, -19.6, 2, 2.1], [13.2, 26, -24.8, 2.1, 2.2], [13.8, 22.8, -27.4, 1.6, 1.8]]);
  const hock = make(140, [[13.3, 26.6, -26.2, 1.6, 1.8], [13.5, 24, -26.3, 2.4, 2.5], [14, 19, -25.8, 1.9, 2], [14.9, 9, -24.8, 1.6, 1.8], [15.2, 4.4, -24.4, 1.8, 1.9]]);
  /** Front to back as [front, half, top]: a wedge that flattens towards the toes, cut into three. */
  const paw = (seed: number, x: number, z: number, wrist: readonly Knot[]): PaintMesh => {
    const mesh = root.apart();
    const paint = charcoal(root.freshId(), seed + side);
    if (wrist.length) stroke(mesh, flip(wrist), paint);
    for (const toe of [-1, 0, 1]) {
      const cx = x + toe * 2.15;
      const long = toe === 0 ? 4.9 : 4.1;
      const row = (front: number, half: number, top: number): Vec3[] => [[side * cx + half, 0, z + front], [side * cx + half * 0.8, top, z + front], [side * cx - half * 0.8, top, z + front], [side * cx - half, 0, z + front]];
      skin(mesh, [row(-3, 1.1, 2.6), row(-0.4, 1.25, 4.4), row(2.2, 1.2, 3.4), row(long, 0.75, 1.1)], charcoal(root.freshId(), seed + toe * 5 + side, 0.1));
    }
    return mesh;
  };
  return [
    { bone: `arm${name}`, mesh: arm }, { bone: `fore${name}`, mesh: fore }, { bone: `thigh${name}`, mesh: thigh }, { bone: `shin${name}`, mesh: shin }, { bone: `hock${name}`, mesh: hock },
    { bone: `paw${name}`, mesh: paw(150, 13.6, 21.4, [[12.8, 13, 20, 1.6, 1.7], [12.8, 10.6, 20, 2.3, 2.5], [13, 6, 20.6, 2, 2.2], [13.4, 2, 21, 2.6, 2.4]]) },
    { bone: `toes${name}`, mesh: paw(160, 15.4, -23.6, [[15.1, 8, -24.6, 1.6, 1.7], [15.2, 5.6, -24.5, 2.1, 2.2], [15.4, 2, -23.8, 2.5, 2.4]]) },
  ];
}

function theTail(root: PaintMesh): Part[] {
  const make = (seed: number, knots: readonly Knot[]): PaintMesh => {
    const mesh = root.apart();
    stroke(mesh, knots, charcoal(root.freshId(), seed));
    return mesh;
  };
  const cloth = root.apart();
  const id = root.freshId();
  sheet(cloth, [[[-1.9, 77.4, -41.8], [-2, 81.8, -45.6]], [[0, 80, -39.0], [0, 84.4, -42.6]], [[1.9, 77.4, -41.8], [2, 81.8, -45.6]], [[0, 75.6, -43.0], [0, 80.4, -46.8]], [[-1.9, 77.4, -41.8], [-2, 81.8, -45.6]]] as const, id, 171);
  tatter(cloth, [[1.4, 79, -42.8], [1.8, 72, -41.8], [1.4, 66.4, -41.2]], 2.6, id, 172);
  tatter(cloth, [[-0.4, 80, -46.2], [0.2, 70, -46.8], [-0.6, 63, -46.0], [0.2, 56, -46.6]], 3, id, 173);
  return [
    { bone: "tail1", mesh: make(170, [[0, 68.6, -20.6, 2], [0, 70, -23, 2.7, 2.6], [0, 75.2, -35.4, 2, 2.1], [0, 77.2, -38.4, 1.5]]) },
    { bone: "tail2", mesh: make(174, [[0, 74.8, -35.2, 1.4], [0, 76.7, -37.8, 1.95], [0, 81.8, -44, 1.7], [0, 84.2, -45.8, 1.3]]) },
    { bone: "tail3", mesh: make(178, [[0, 81.4, -44, 1.2], [0, 83.8, -45.4, 1.65], [0, 92.4, -48.6, 1.2], [0, 100.8, -51, 0.12]]) },
    { bone: "tailCloth", mesh: cloth },
  ];
}

function theCanvas(root: PaintMesh): Part[] {
  const [scarf, end, back, rump, left, right, long] = [root.apart(), root.apart(), root.apart(), root.apart(), root.apart(), root.apart(), root.apart()];
  const id = root.freshId();
  // Wound twice about the neck, deep in front and high behind.
  const turn = (y: number, dip: number, w: number, d: number, z: number, torn = 0): Vec3[] => Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.sin(a) * w, y - dip * (0.5 + 0.5 * Math.cos(a)) - (i % 12) % 2 * torn * (0.4 + dice(i + 7)), z + Math.cos(a) * d];
  });
  sheet(scarf, [turn(76.4, 4, 8.6, 9.2, 28.4), turn(75, 5, 10, 11, 28), turn(72.6, 7, 10, 10.8, 26.6), turn(71.4, 4.4, 9.6, 9.8, 26, 4)], id, 181);
  sheet(scarf, [turn(80.4, 5.4, 7.8, 8.2, 30.2), turn(78.6, 6.6, 8.9, 9.8, 29.6), turn(76.2, 7.4, 8.6, 9, 28.6)], id, 184);
  tatter(end, [[8, 71.4, 33.4], [11, 65.6, 35], [12.6, 61, 34.4], [13.2, 56, 34.2]], 4.8, id, 186, norm([0.6, 0, -0.8]));
  // Over the withers, with one tatter behind the shoulder; then the bare spine and the open ribs, and more of it only on the rump.
  const over = (z: number, rows: readonly (readonly [x: number, y: number])[]): Vec3[] => rows.map(([x, y]) => [x, y, z]);
  sheet(back, [
    over(24, [[-11, 69.4], [-7.4, 74], [0, 76.4], [7.4, 74.2], [12.2, 70.4], [13.4, 67.6]]),
    over(18, [[-12.4, 68.4], [-7.6, 74.8], [0, 77], [7.6, 74.6], [12.4, 70.4], [13.6, 66.4]]),
    over(14.4, [[-12, 67.4], [-7.4, 74], [0, 76.9], [7, 74], [11.8, 69.4], [13.4, 58]]),
    over(11.4, [[-11, 68.4], [-7, 73.4], [0, 76.7], [6, 74.4], [9.4, 71.8], [11, 69.4]]),
    over(7, [[-9, 69.6], [-6, 72.8], [0, 76.2], [5, 74], [8.2, 71.6], [9.8, 69.6]]),
    over(4, [[-3.4, 73], [-1, 74], [0.6, 75], [4, 73.4], [6.6, 71.8], [9.2, 69]]),
    over(0, [[2.6, 73.4], [2.8, 73.4], [3, 73.4], [4.2, 72.4], [5.8, 71.4], [8.6, 69.2]]),
    over(-5, [[4.4, 71.4], [4.5, 71.4], [4.6, 71.4], [4.9, 71.1], [5.2, 70.8], [5.6, 70.4]]),
  ].map((row) => [...row].reverse()), id, 190);
  sheet(rump, [
    over(-9.4, [[-4.4, 71.4], [0, 75], [4.6, 72]]), over(-12.6, [[-6.6, 71.4], [0, 75.9], [6.8, 72]]), over(-17, [[-7.6, 71.2], [0, 75.4], [7.8, 71.4]]),
    over(-23, [[-6.2, 69], [0, 73], [6.4, 69.2]]), over(-26, [[-3.4, 65.8], [0, 69.8], [3.6, 65.4]]),
  ].map((row) => [...row].reverse()), id, 200);
  const flap = (mesh: PaintMesh, side: number, hem: readonly number[], seed: number): void => {
    const rows = [-10, -12, -14.2, -16.4, -18.8, -21.2, -24, -26.4];
    const top = [71.6, 71.8, 71.8, 71.4, 71, 70, 68.4, 65.6];
    const grid = rows.map((z, i): Vec3[] => {
      const out = [4, 6.4, 7.2, 7.7, 7.8, 7, 6, 3.6][i]!;
      const low = hem[i]!;
      // On its left the last two tips trail behind the leg.
      const back = side > 0 && i > 5 ? 6.6 : 0;
      const h = top[i]!;
      return [[side * out, h, z], [side * (out + 3.6), h - (h - low) * 0.36, z - 0.8], [side * (out + 4.8 + (i % 2)), h - (h - low) * 0.7, z - 1 - back * 0.55], [side * (out + 5.4), low, z - 0.6 - back]];
    });
    sheet(mesh, side > 0 ? grid.map((row) => [...row].reverse()) : grid, id, seed);
  };
  flap(left, 1, [66, 60, 64, 53.4, 58, 50, 46, 38.6], 210);
  flap(right, -1, [66, 62, 64, 55, 60, 52, 57, 50], 220);
  tatter(long, [[-7, 73.6, 9], [-12.4, 68.6, 3], [-15.6, 62.4, -3], [-18, 55, -9.6], [-17.4, 48.6, -13.6], [-19, 40.4, -16]], 7.4, id, 230, norm([0.25, 0.1, 0.96]));
  tatter(long, [[-10, 71.4, 15.6], [-14.6, 67.4, 15], [-16.4, 63, 15.8], [-19.6, 60.6, 15.4]], 3.2, id, 232, norm([0.3, 0.2, 0.9]));
  return [
    { bone: "neck", mesh: scarf }, { bone: "chest", mesh: back }, { bone: "hips", mesh: rump },
    { bone: "scarfCloth", mesh: end, bend: ([, y]) => ({ bone: "scarfCloth2", share: Math.min(1, Math.max(0, (0.64 - y) / 0.06)) }) },
    { bone: "rumpClothL", mesh: left }, { bone: "rumpClothR", mesh: right },
    { bone: "longCloth", mesh: long, bend: ([x, y]) => ({ bone: "longCloth2", share: Math.min(1, Math.max(0, (0.63 - y) / 0.12)) * (x < -0.13 ? 1 : 0) }) },
  ];
}

export function houndParts(): Part[] {
  const root = new PaintMesh();
  const parts = [...theHead(root), ...theTrunk(root), ...theTangle(root), ...theTail(root), ...theCanvas(root)];
  for (const [name, side] of SIDES) {
    parts.push({ bone: `ear${name}`, mesh: theEar(root, side) }, ...theLegs(root, name, side));
    RIB_LINES.forEach((line, i) => {
      const mesh = root.apart();
      stroke(mesh, line.map(([x, y, z, r]): Knot => [x * side, y, z, r * 0.92, r]), charcoal(root.freshId(), 240 + i * 3 + side), { sides: 4, turn: Math.PI / 4, across: [0, 0, 1] });
      parts.push({ bone: `rib${i}${name}`, mesh });
    });
  }
  return parts;
}
/** What is rubbed off on the floor: between charcoal and the night on the paving. */
const RUBBED = blend(COAL.ash, hex("#6a7088"), 0.6);
/** What the effects draw with. */
export const INK: Readonly<Record<"smudge" | "ember" | "canvas" | "amber", Rgb>> = { smudge: RUBBED, ember: EMBER, canvas: CANVAS.plain, amber: AMBER.plain };
/** A rub of charcoal on the floor, half a metre long: thin strokes side by side, each broken where the chalk jumped. */
export function theSmudge(): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  for (const [x, from, to, half, pieces] of [[-3.4, -19, 20, 0.8, 3], [0.4, -25, 25, 1.1, 4], [3.9, -16, 23, 0.65, 3]] as const) {
    const each = (to - from) / pieces;
    for (let piece = 0; piece < pieces; piece++) {
      const start = from + piece * each + dice(x + piece * 7) * each * 0.25;
      const long = each * (0.45 + 0.25 * dice(x * 3 + piece));
      const knots = [0, 0.4, 1].map((k): Knot => {
        const z = start + long * k;
        return [x + 1.1 * Math.sin(z * 0.13 + x), 0, z, half * [0.35, 1, 0.12][Math.round(k * 2)]!, 0.05];
      });
      stroke(mesh, knots, (_, __, i) => ({ color: blend(RUBBED, COAL.ash, dice(i + x) * 0.5), id, map: FINE_STROKES }), { sides: 4, turn: Math.PI / 4, across: [1, 0, 0] });
    }
  }
  return mesh;
}
/** The line one claw leaves in a skid, a fifth of a metre long: they are laid one behind the other. */
export function theScratch(): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  stroke(mesh, [[0, 0, -10, 0.12, 0.05], [0.2, 0, -3, 0.7, 0.05], [-0.1, 0, 5, 0.55, 0.05], [0.1, 0, 10.5, 0.1, 0.05]], () => ({ color: RUBBED, id, map: FINE_STROKES }), { sides: 4, turn: Math.PI / 4, across: [1, 0, 0] });
  return mesh;
}
