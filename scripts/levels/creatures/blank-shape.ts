import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";

/** The Blank's bones and shape, in metres. Numbers are in docs/campaign/reference/views/nightmare-blank/parts.json. */

export const HIP: Vec3 = [0.095, 0.93, 0];
export const KNEE: Vec3 = [0.112, 0.5, -0.018];
/** Its legs end in threads: this is where they begin, and straight below it is what it stands on. */
export const ANKLE: Vec3 = [0.112, 0.13, -0.058];
export const WRIST_L: Vec3 = [0.342, 0.905, 0.04];
export const WRIST_R: Vec3 = [-0.34, 0.915, 0.078];
const SHOULDER: Vec3 = [0.205, 1.462, -0.022];

/** The brush as modelled: along its bristles, and out of its flat. */
const TURNED = 0.7;
export const BRISTLES: Vec3 = norm([-0.19, -1, 0.25]);
export const FLAT: Vec3 = norm(cross([Math.cos(TURNED), 0, -Math.sin(TURNED)], BRISTLES).map((v) => -v) as unknown as Vec3);
const ACROSS: Vec3 = norm(cross(BRISTLES, FLAT));
/** A point of the brush: along its bristles from the wrist, across, and out of its flat. */
const onBrush = (along: number, across = 0, out = 0): Vec3 => [0, 1, 2].map((k) => WRIST_R[k]! + BRISTLES[k]! * along + ACROSS[k]! * across + FLAT[k]! * out) as unknown as Vec3;
const LONG = 0.285;
/** Where the paint leaves it. */
export const TIP = onBrush(LONG);
export const EDGE = [onBrush(LONG, -0.09), onBrush(LONG, 0.09)] as const;

/** The middle of its last square of colour. */
export const HEART: Vec3 = [0.07, 1.44, 0.13];

const twice = (name: string, parent: string, at: Vec3): Bone[] => [["L", 1], ["R", -1]].map(([side, way]) => ({
  name: `${name}${side}`, parent: /hips|chest/.test(parent) ? parent : `${parent}${side}`, at: [at[0] * (way as number), at[1], at[2]],
}));
export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "hips", parent: "root", at: [0, 0.95, 0] },
  { name: "chest", parent: "hips", at: [0, 1.12, 0.01] },
  { name: "head", parent: "chest", at: [0, 1.6, 0.005] },
  { name: "heart", parent: "chest", at: HEART },
  ...twice("thigh", "hips", HIP),
  ...twice("shin", "thigh", KNEE),
  ...twice("foot", "shin", ANKLE),
  ...twice("arm", "chest", SHOULDER),
  { name: "foreL", parent: "armL", at: [0.283, 1.14, -0.062] },
  { name: "foreR", parent: "armR", at: [-0.283, 1.14, -0.012] },
  { name: "handL", parent: "foreL", at: WRIST_L },
  { name: "handR", parent: "foreR", at: WRIST_R },
  { name: "thumb", parent: "handL", at: [0.325, 0.865, 0.06] },
  { name: "finger0", parent: "handL", at: [0.362, 0.79, 0.055] },
  { name: "finger1", parent: "handL", at: [0.34, 0.785, 0.035] },
  // The bristles give way: they trail behind the handle in every stroke.
  { name: "bristles", parent: "handR", at: onBrush(0.135) },
  { name: "tips", parent: "bristles", at: onBrush(0.21) },
];

// ---------- Paint ----------

const C = {
  canvas: hex("#d9d5ca"), light: hex("#f0ede4"), shade: hex("#a3a09c"), cold: hex("#b3bcc6"), charcoal: hex("#17151a"), thread: hex("#cfc8b8"),
  teal: hex("#128a91"), tealLight: hex("#2fb0ae"), tealDark: hex("#0a5c6b"),
  wood: hex("#9a6f42"), woodDark: hex("#5f4128"), iron: hex("#9aa0a8"), ironLight: hex("#d3d8dc"), ironDark: hex("#565c68"),
  straw: hex("#a8854f"), strawDark: hex("#6d5232"), paint: hex("#fbfaf4"), paintShade: hex("#cfd3d6"),
  amber: hex("#ffb02e"), core: hex("#ffd070"), rim: hex("#b8651a"), glowing: hex("#f0b765"), ember: hex("#ff4a22"),
};
const dice = (a: number, b = 0, c = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** Flat fields of one colour, lighter and darker; what looks down lies in shade. */
const fields = (base: Rgb, light: Rgb, dark: Rgb, seed: number): Paint => (r, i) => {
  const a = dice(r, i, seed);
  return { color: scale(a > 0.68 ? blend(base, light, 0.8) : a < 0.3 ? blend(base, dark, 0.55) : base, 0.93 + dice(i, r, seed + 5) * 0.14) };
};
const bare = (seed: number): Paint => fields(C.canvas, C.light, C.shade, seed);
/** Primed canvas, as light falls on a flat field of it: light where it looks up or forward, in shade at the sides and below. */
function litBy(n: Vec3, base: Rgb, light: Rgb, dark: Rgb, chance: number): Look {
  const v = 0.42 * n[2] + 0.55 * n[1] - 0.3 * Math.abs(n[0]) + (chance - 0.5) * 0.34;
  return { color: scale(v > 0.12 ? blend(base, light, Math.min(1, (v - 0.12) * 2)) : blend(base, dark, Math.min(0.85, (0.12 - v) * 1.7)), 0.97 + 0.06 * chance) };
}
const normalOf = (a: Vec3, b: Vec3, c: Vec3): Vec3 => norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));

/** Whether the coat's colour covers a place, on the left half of it. Its edge is ragged, as strokes end. */
function isTeal([x, y, z]: Vec3): boolean {
  const lane = Math.floor((y + x * 0.35) * 62);
  const rag = (dice(lane, z > 0 ? 1 : 2) - 0.5) * 0.045 + (dice(Math.floor(lane / 3), 9) - 0.5) * 0.03;
  // On the arm it runs out below the elbow, further down on the inside.
  if (x > 0.215 && y < 1.24) {
    const strand = Math.floor((x - z * 0.8) * 90);
    return y > 1.03 + (dice(strand, 4) - 0.5) * 0.075 + (x - 0.32) * 0.5;
  }
  const front = [[1.2, 0.19], [1.22, 0.15], [1.3, 0.128], [1.37, 0.112], [1.42, 0.09], [1.5, 0.055], [1.6, 0.075]] as const;
  const back = [[1.2, 0.17], [1.22, 0.13], [1.28, 0.1], [1.36, 0.045], [1.42, 0.022], [1.55, 0.03], [1.62, 0.05]] as const;
  const line = z > 0 ? front : back;
  const next = Math.max(1, line.findIndex(([up]) => up > y));
  const [[y0, x0], [y1, x1]] = [line[next - 1]!, line[next] ?? line[line.length - 1]!];
  return y > 1.2 && y < 1.64 && x > lerp(x0, x1, Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)))) + rag;
}
/** One flat field that is cut up only where the edge of the colour runs through it. */
function covered(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, bareLook: Look, tealLook: Look): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  const mid = (p: Vec3, q: Vec3): Vec3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  const cut = (p: Vec3, q: Vec3, r: Vec3, deep: number): void => {
    const [pq, qr, rp] = [mid(p, q), mid(q, r), mid(r, p)];
    const all = [p, q, r, pq, qr, rp].map(isTeal);
    if (deep === 0 || all.every((one) => one === all[0])) {
      const middle: Vec3 = [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3];
      mesh.tri(p, q, r, flat, flat, flat, isTeal(middle) ? tealLook : bareLook);
      return;
    }
    cut(p, pq, rp, deep - 1);
    cut(pq, q, qr, deep - 1);
    cut(rp, qr, r, deep - 1);
    cut(pq, qr, rp, deep - 1);
  };
  cut(a, b, c, 3);
}

// ---------- Forms ----------

type Ring = readonly Vec3[];
/** Rows of [up, from side, to side, from front, to front], lowest first. */
type Rows = readonly (readonly [up: number, x0: number, x1: number, z0: number, z1: number])[];
const ringsOf = (rows: Rows, sides: number, square = 1, turn = Math.PI / sides): Ring[] => rows.map(([y, x0, x1, z0, z1]) => {
  const grow = square === 1 ? 1 / Math.cos(Math.PI / sides) : 1;
  const power = (v: number): number => Math.sign(v) * Math.abs(v) ** square;
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = turn + (i / sides) * Math.PI * 2;
    return [((x0 + x1) / 2 + (power(Math.sin(a)) * grow * (x1 - x0)) / 2) / 100, y / 100, ((z0 + z1) / 2 + (power(Math.cos(a)) * grow * (z1 - z0)) / 2) / 100];
  });
});
const mirroredRows = (rows: Rows): Rows => rows.map(([y, x0, x1, z0, z1]) => [y, -x1, -x0, z0, z1]);
/** A skin over rings, with long planes: light and shade run along a limb. `teal` lets the coat's colour cover its share. */
function skin(mesh: PaintMesh, rings: readonly Ring[], seed: number, teal: boolean, ends: "both" | "first" | "last" | "none" = "none"): void {
  const canvas = (n: Vec3, v: number): Look => litBy(n, C.canvas, C.light, C.shade, v);
  const coat = (n: Vec3, v: number): Look => litBy(n, C.teal, C.tealLight, C.tealDark, v);
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      // Neighbours along a limb share most of their light; every other field is cut the other way.
      const v = 0.8 * dice(Math.floor((r + (i % 2)) / 3), i, seed) + 0.2 * dice(r, i, seed + 9);
      const [p, q, s, t] = [a[i]!, a[j]!, b[j]!, b[i]!];
      const cut: readonly (readonly [Vec3, Vec3, Vec3])[] = (r + i) % 2 ? [[p, q, s], [p, s, t]] : [[p, q, t], [q, s, t]];
      for (const [k, [x, y, z]] of cut.entries()) {
        const n = normalOf(x, y, z);
        const w = v + (k ? 0.1 : -0.06);
        if (teal) covered(mesh, x, y, z, canvas(n, w), coat(n, w));
        else facet(mesh, x, y, z, canvas(n, w));
      }
    }
  }
  const cap = (ring: Ring, first: boolean): void => {
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length) as unknown as Vec3;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const [x, y] = first ? [q, p] : [p, q];
      if (teal) covered(mesh, x, y, middle, canvas([0, first ? -1 : 1, 0], 0.5), coat([0, first ? -1 : 1, 0], 0.5));
      else facet(mesh, x, y, middle, canvas([0, first ? -1 : 1, 0], 0.5));
    });
  };
  if (ends === "both" || ends === "first") cap(rings[0]!, true);
  if (ends === "both" || ends === "last") cap(rings[rings.length - 1]!, false);
}
const share = (from: number, to: number, v: number): number => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** A line of charcoal: thin, a little proud, thicker in its middle, and run past both ends. */
function charcoal(mesh: PaintMesh, points: readonly Vec3[], past = 0.02, thick = 0.0026): void {
  const line = points.map((p) => [...p] as [number, number, number]);
  const run = (end: number, from: number): void => {
    const [p, q] = [line[end]!, line[from]!];
    const long = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1;
    for (const k of [0, 1, 2] as const) p[k] += ((p[k] - q[k]) / long) * past;
  };
  run(0, 1);
  run(line.length - 1, line.length - 2);
  const rings = line.map((p, i): Ring => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
    const v = cross(d, u);
    const r = i === 0 || i === line.length - 1 ? thick * 0.35 : thick * (0.8 + 0.5 * dice(i, p[1] * 50));
    return [0, 1, 2].map((k): Vec3 => {
      const t = (k / 3) * Math.PI * 2;
      return [0, 1, 2].map((n) => p[n]! + (u[n]! * Math.cos(t) + v[n]! * Math.sin(t)) * r) as unknown as Vec3;
    });
  });
  loft(mesh, rings, { color: C.charcoal }, "none");
}
/** The corner `side` of some rings, a little proud of the body, for a line that follows an edge. */
const along = (rings: readonly Ring[], side: number, from: number, to: number, proud = 0.002): Vec3[] => rings.slice(from, to + 1).map((ring) => {
  const p = ring[side % ring.length]!;
  const middle = [0, 2].map((k) => ring.reduce((sum, q) => sum + q[k]!, 0) / ring.length) as [number, number];
  const long = Math.hypot(p[0] - middle[0], p[2] - middle[1]) || 1;
  return [p[0] + ((p[0] - middle[0]) / long) * proud, p[1], p[2] + ((p[2] - middle[1]) / long) * proud];
});

// ---------- The body ----------

const TORSO: Rows = [
  [84, -5, 5, -7, 5], [90, -9.5, 9.5, -11, 9], [96, -15, 15, -13.4, 13], [101, -16.5, 16.5, -13, 14.6], [107, -15.5, 15.5, -11, 15.4], [114, -14.4, 14.4, -9.6, 15.9], [121, -15.2, 15.2, -11.2, 15.9],
  [129, -16.7, 16.7, -12.3, 16.8], [137, -18.2, 18.2, -14, 16.9], [149, -19.4, 19.4, -14.2, 10.8], [154, -17.6, 17.6, -11.8, 7.8], [158, -12.6, 12.6, -10, 6.4], [162, -6, 6, -7.4, 5.6],
];
function torso(): Part[] {
  const [mesh, lines] = [new PaintMesh(), new PaintMesh()];
  const rings = ringsOf(TORSO, 12, 0.78, Math.PI / 12);
  skin(mesh, rings, 1, true, "first");
  const front = (x: number, y: number, z: number): Vec3 => [x, y, z];
  charcoal(lines, [front(-0.19, 1.525, 0.055), front(-0.1, 1.523, 0.096), front(-0.018, 1.5, 0.108)]);
  charcoal(lines, [front(0.018, 1.502, 0.107), front(0.09, 1.523, 0.1)]);
  // The chest's lower edge, the middle of the belly, and the ribs.
  charcoal(lines, [front(-0.155, 1.385, 0.12), front(-0.09, 1.362, 0.164), front(-0.03, 1.363, 0.171)], 0.012);
  charcoal(lines, [front(0.02, 1.36, 0.171), front(0.1, 1.363, 0.162)], 0.01);
  charcoal(lines, [front(-0.083, 1.2, 0.151), front(-0.088, 1.1, 0.152), front(-0.095, 1.02, 0.146)], 0.02);
  charcoal(lines, [front(0.075, 1.24, 0.159), front(0.079, 1.14, 0.158), front(0.07, 1.06, 0.156)], 0.02);
  // The groin.
  charcoal(lines, [front(-0.17, 1.045, 0.05), front(-0.125, 1.0, 0.13), front(-0.05, 0.9, 0.1)], 0.024);
  charcoal(lines, [front(0.17, 1.045, 0.05), front(0.125, 1.0, 0.13), front(0.05, 0.9, 0.1)], 0.024);
  // Its back: the spine, the shoulder blades, the line above the hips.
  charcoal(lines, [front(0, 1.5, -0.14), front(0.002, 1.35, -0.144), front(0, 1.14, -0.1), front(0, 1.02, -0.121)], 0.02);
  charcoal(lines, [front(-0.045, 1.46, -0.146), front(-0.06, 1.34, -0.143), front(-0.12, 1.26, -0.11)], 0.012);
  charcoal(lines, [front(0.13, 1.42, -0.133), front(0.1, 1.31, -0.13)], 0.012);
  charcoal(lines, [front(-0.15, 1.0, -0.085), front(-0.05, 0.985, -0.136), front(0.05, 0.985, -0.136), front(0.15, 1.0, -0.085)], 0.02);
  charcoal(lines, along(rings, 2, 3, 6), 0.02);
  charcoal(lines, along(rings, 9, 3, 6), 0.02);
  const bend = ([, y]: Vec3): { bone: string; share: number } => ({ bone: "chest", share: share(1.0, 1.24, y) });
  return [{ bone: "hips", mesh, bend }, { bone: "hips", mesh: lines, bend }];
}

function head(): Part[] {
  const [mesh, neck, lines] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const rows: Rows = [[162, -4.2, 4.2, 3, 13], [164, -6.4, 6.4, -3.6, 13.9], [169.5, -8.2, 8.2, -6.4, 14.9], [176, -9.6, 9.6, -8.5, 15.2], [182, -9.2, 9.2, -8.5, 14.3], [187, -7, 7, -6, 11.6], [190, -3.2, 3.2, -1, 7.4]];
  const rings = ringsOf(rows, 8, 0.82);
  skin(mesh, rings, 7, false, "both");
  const throat = ringsOf([[150, -8.6, 8.6, -9.6, 7], [154, -7.4, 7.4, -9, 7], [158, -6.4, 6.4, -7.6, 6.3], [162, -6, 6, -6, 6.2], [167, -5.8, 5.8, -5, 7]], 8);
  skin(neck, throat, 12, true);
  charcoal(lines, along(rings, 1, 0, 2), 0.014);
  charcoal(lines, along(rings, 6, 0, 2), 0.014);
  charcoal(lines, along(rings, 3, 2, 5), 0.014);
  const tendons = new PaintMesh();
  charcoal(tendons, along(throat, 0, 1, 4), 0.01, 0.002);
  charcoal(tendons, along(throat, 7, 0, 3), 0.01, 0.002);
  charcoal(tendons, along(throat, 4, 1, 4), 0.01, 0.002);
  const bend = ([, y]: Vec3): { bone: string; share: number } => ({ bone: "head", share: share(1.545, 1.635, y) });
  return [{ bone: "head", mesh }, { bone: "head", mesh: lines }, { bone: "chest", mesh: neck, bend }, { bone: "chest", mesh: tendons, bend }];
}

const ARM_L: Rows = [
  [90, 31.3, 36.9, 1, 7], [97, 28.9, 36.9, -2.8, 5.8], [104, 25.9, 36.2, -6.4, 4], [109, 24.3, 35.6, -9, 1.8], [113, 23.4, 34.4, -11.8, 0], [117, 22.6, 33, -12, 0], [122, 21, 31.2, -11.6, 1], [130, 18.4, 30.1, -10.6, 3.4],
  [138, 16.4, 28.4, -10, 5], [145, 13.6, 27.9, -10, 5.4], [150.5, 13.6, 25.6, -8.4, 4.6], [153.6, 15.5, 21.5, -5, 2.4],
];
const ARM_R: Rows = [
  [91, 31, 36.8, 4.4, 11], [97, 28.6, 36.9, 1.4, 9.7], [104, 25.8, 36.2, -1.6, 8.2], [109, 24, 35.6, -3.6, 7.2], [113, 23.3, 34.4, -5.4, 6.8], [117, 22.6, 33, -7, 6], [122, 21, 31.2, -8.2, 4.6], [130, 18.4, 30.1, -9.4, 4.6],
  [138, 16.4, 28.4, -10, 5], [145, 13.6, 27.9, -10, 5.4], [150.5, 13.6, 25.6, -8.4, 4.6], [153.6, 15.5, 21.5, -5, 2.4],
];
function arm(side: "L" | "R"): Part[] {
  const [mesh, lines] = [new PaintMesh(), new PaintMesh()];
  const rings = ringsOf(side === "L" ? ARM_L : mirroredRows(ARM_R), 7, 1, side === "L" ? 0.2 : -0.2);
  skin(mesh, rings, side === "L" ? 21 : 22, side === "L", "both");
  const [outer, inner, back] = side === "L" ? [2, 6, 4] : [5, 1, 3];
  charcoal(lines, along(rings, outer, 5, 9));
  charcoal(lines, along(rings, outer, 0, 4), 0.026);
  charcoal(lines, along(rings, inner, 1, 4), 0.016);
  charcoal(lines, along(rings, back, 4, 8), 0.016);
  charcoal(lines, along(rings, 0, 6, 9), 0.01, 0.002);
  // Across the elbow, as a painter marks a joint.
  const fold = rings[4]!;
  charcoal(lines, [fold[outer]!, fold[0]!, fold[inner]!], 0.022, 0.002);
  const bend = ([, y]: Vec3): { bone: string; share: number } => ({ bone: `fore${side}`, share: share(1.19, 1.09, y) });
  return [{ bone: `arm${side}`, mesh, bend }, { bone: `arm${side}`, mesh: lines, bend }];
}

/** A pointed finger: rows from its root to its tip. */
function pointed(mesh: PaintMesh, line: readonly (readonly [x: number, y: number, z: number, r: number])[], seed: number): void {
  const look = bare(seed);
  loft(mesh, [...line].reverse().map(([x, y, z, r]): Ring => Array.from({ length: 5 }, (_, i): Vec3 => {
    const a = (i / 5) * Math.PI * 2;
    return [(x + Math.sin(a) * r) / 100, y / 100, (z + Math.cos(a) * r) / 100];
  })), look, "both");
}
function hand(): Part[] {
  const [palm, thumb, one, two, lines] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const rings = ringsOf([[78, 32.6, 37.8, 1.6, 7], [83, 31.4, 38.6, 1.2, 8.2], [88, 31.4, 37.6, 1.2, 7.6], [92, 31.7, 36.5, 1.4, 6.6]], 6);
  skin(palm, rings, 31, false, "both");
  pointed(thumb, [[32.8, 87.5, 6, 1.7], [30.4, 82.5, 7.4, 1.5], [29.4, 79.5, 7.9, 1.1], [29, 76, 8, 0.15]], 32);
  pointed(one, [[36.4, 80, 5.4, 1.75], [36.9, 75.5, 6.2, 1.5], [36, 72, 7, 1.05], [34.6, 68.4, 7.4, 0.15]], 33);
  pointed(two, [[33.9, 80, 3.4, 1.75], [34, 76, 4, 1.5], [32.9, 73, 4.9, 1.05], [31.2, 69.6, 5.4, 0.15]], 34);
  charcoal(lines, along(rings, 1, 0, 3), 0.012, 0.002);
  charcoal(lines, along(rings, 4, 0, 3), 0.012, 0.002);
  return [{ bone: "handL", mesh: palm }, { bone: "handL", mesh: lines }, { bone: "thumb", mesh: thumb }, { bone: "finger0", mesh: one }, { bone: "finger1", mesh: two }];
}

/** The brush: a wooden neck out of its own canvas, an iron ferrule, bristles and thick paint. */
function brush(): Part[] {
  const [stock, hair, paint, drops] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  /** A flat ring round the brush at a distance from the wrist, the last ring being the nearest one. */
  const band = (far: number, wide: number, thick: number, cut = 0.25): Ring => {
    const [w, t] = [wide / 2, thick / 2];
    return ([[-w, -t * (1 - cut)], [-w * (1 - cut * 0.3), -t], [w * (1 - cut * 0.3), -t], [w, -t * (1 - cut)], [w, t * (1 - cut)], [w * (1 - cut * 0.3), t], [-w * (1 - cut * 0.3), t], [-w, t * (1 - cut)]] as const).map(([a, o]) => onBrush(far, a, o));
  };
  const wood = fields(C.wood, C.canvas, C.woodDark, 51);
  loft(stock, [band(0.082, 0.182, 0.04), band(0.06, 0.17, 0.042), band(0.042, 0.115, 0.046), band(0.022, 0.076, 0.05), band(-0.012, 0.062, 0.052)], (r, i) => (r > 1 && dice(r, i, 3) > 0.35 ? bare(52)(r, i) : wood(r, i)), "both");
  const iron = fields(C.iron, C.ironLight, C.ironDark, 53);
  loft(stock, [band(0.145, 0.19, 0.045), band(0.139, 0.196, 0.05), band(0.13, 0.19, 0.045), band(0.096, 0.187, 0.044), band(0.088, 0.193, 0.049), band(0.078, 0.187, 0.044)], (r, i) => (r === 1 || r === 3 ? { color: scale(C.ironDark, 0.9 + 0.3 * dice(i, r)) } : iron(r, i)), "both");
  for (const across of [-0.07, 0, 0.07]) {
    for (const out of [1, -1]) {
      const at = (a: number, b: number, o: number): Vec3 => onBrush(0.113 + b * 0.006, across + a * 0.006, out * (0.022 + o));
      const [p, q, r, s, top] = [at(-1, 0, 0), at(0, -1, 0), at(1, 0, 0), at(0, 1, 0), at(0, 0, 0.004)];
      for (const [a, b] of [[p, q], [q, r], [r, s], [s, p]] as const) facet(stock, out > 0 ? a : b, out > 0 ? b : a, top, { color: C.ironDark });
    }
  }
  // Bristles in clumps, each of its own length.
  const CLUMPS = 9;
  for (let i = 0; i < CLUMPS; i++) {
    const [a, wide] = [((i + 0.5) / CLUMPS - 0.5) * 0.186, 0.186 / CLUMPS / 2];
    const long = 0.262 + 0.022 * dice(i, 61);
    const clump = (far: number, w: number, t: number, slip = 0): Ring => [[-w, -t], [w, -t], [w, t], [-w, t]].map(([x, o]) => onBrush(far, a + slip + x!, o!));
    const [c, slip] = [scale(dice(i, 62) > 0.5 ? C.straw : blend(C.straw, C.strawDark, 0.6), 0.85 + 0.3 * dice(i, 63)), (dice(i, 64) - 0.5) * 0.012];
    loft(hair, [clump(long, wide * 0.45, 0.005, slip), clump(0.21, wide * 1.02, 0.017), clump(0.136, wide, 0.02)], (r, s) => ({ color: scale(c, 0.86 + 0.1 * ((s + r) % 3)) }), "first");
  }
  // Paint lies thick over them: a ragged upper edge, runs below, and ridges between.
  const LANES = 11;
  const top = Array.from({ length: LANES + 1 }, (_, i) => 0.172 + 0.026 * dice(i, 71) + (i % 3 === 1 ? 0.012 : 0));
  const low = Array.from({ length: LANES + 1 }, (_, i) => 0.262 + 0.026 * dice(i, 72));
  for (const out of [1, -1]) {
    for (let i = 0; i < LANES; i++) {
      const x = (n: number): number => (n / LANES - 0.5) * 0.194;
      const thick = (n: number): number => 0.024 + 0.006 * dice(n, out + 73);
      const row = (k: number, n: number): Vec3 => onBrush(lerp(top[n]!, low[n]!, k), x(n), out * lerp(k < 0.1 ? 0.018 : thick(n), 0.007, k ** 2.2));
      for (const [from, to] of [[0, 0.12], [0.12, 0.6], [0.6, 1]] as const) {
        const [a, b, c, d] = [row(to, i), row(to, i + 1), row(from, i + 1), row(from, i)];
        const look: Look = { color: scale(dice(i, to * 10, out) > 0.4 ? C.paint : C.paintShade, 0.96 + 0.1 * dice(i, from * 7)) };
        if (out < 0) (facet(paint, a, b, c, look), facet(paint, a, c, d, look));
        else (facet(paint, b, a, c, look), facet(paint, c, a, d, look));
      }
    }
  }
  for (const side of [-1, 1]) {
    const [a, b, c, d] = [onBrush(0.262, side * 0.097, -0.007), onBrush(0.262, side * 0.097, 0.007), onBrush(0.185, side * 0.097, 0.024), onBrush(0.185, side * 0.097, -0.024)];
    if (side < 0) (facet(paint, a, c, b, { color: C.paintShade }), facet(paint, a, d, c, { color: C.paint }));
    else (facet(paint, a, b, c, { color: C.paintShade }), facet(paint, a, c, d, { color: C.paint }));
  }
  // Drops along the edge, which burn when it is about to strike.
  for (let i = 0; i < 7; i++) {
    const [a, long, w] = [((i + 0.5) / 7 - 0.5) * 0.17, 0.018 + 0.022 * dice(i, 81), 0.0055 + 0.002 * dice(i, 82)];
    const at = (far: number, k: number): Ring => [[-w, 0], [0, -w], [w, 0], [0, w]].map(([x, o]) => onBrush(far, a + x! * k, o! * k));
    loft(drops, [at(0.272 + long, 0.2), at(0.268 + long * 0.6, 1.1), at(0.255, 0.8)], (r) => ({ color: r ? C.ember : blend(C.ember, C.core, 0.35) }), "both");
  }
  const bend = (p: Vec3): { bone: string; share: number } => {
    const far = [0, 1, 2].reduce((sum, k) => sum + (p[k]! - WRIST_R[k]!) * BRISTLES[k]!, 0);
    return { bone: "tips", share: share(0.17, 0.27, far) };
  };
  return [{ bone: "handR", mesh: stock }, { bone: "bristles", mesh: hair, bend }, { bone: "bristles", mesh: paint, bend }, { bone: "tips", lit: "threat", mesh: drops }];
}

const LEG: Rows = [
  [12.5, 7.2, 14.8, -11.4, -0.3], [19, 7.2, 15.4, -11.7, -0.6], [26, 6.4, 16.3, -12.4, 0.1], [36, 4.7, 17.9, -13.8, 1.5], [44, 5.3, 17.3, -12.4, 3], [50, 5.5, 16.4, -10.2, 5.2], [56, 4.4, 16.3, -8.5, 6.8],
  [66, 2.8, 17.5, -9.4, 8.2], [76, 2.2, 18.1, -10.2, 9.5], [85, 0.9, 17.9, -12, 10.8], [92, 2, 17.9, -13.6, 11.8], [98, 5, 17, -12.6, 12.4], [103, 9, 14.8, -6, 7],
];
/** One leg, and the threads that it ends in. */
function leg(side: "L" | "R"): Part[] {
  const [mesh, lines, threads] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const way = side === "L" ? 1 : -1;
  const rings = ringsOf(side === "L" ? LEG : mirroredRows(LEG), 8);
  skin(mesh, rings, side === "L" ? 91 : 92, false, "last");
  const [outer, inner] = side === "L" ? [2, 6] : [5, 1];
  charcoal(lines, along(rings, outer, 0, 4), 0.03);
  charcoal(lines, along(rings, outer, 5, 9), 0.024);
  charcoal(lines, along(rings, inner, 1, 4), 0.024);
  charcoal(lines, along(rings, inner, 5, 8), 0.02);
  charcoal(lines, along(rings, side === "L" ? 7 : 0, 6, 9), 0.012, 0.002);
  charcoal(lines, along(rings, side === "L" ? 0 : 7, 1, 4), 0.02, 0.002);
  charcoal(lines, along(rings, side === "L" ? 4 : 3, 2, 8), 0.02, 0.002);
  const [knee, below] = [rings[5]!, rings[4]!];
  charcoal(lines, [knee[outer]!, knee[side === "L" ? 0 : 7]!, knee[side === "L" ? 7 : 0]!, knee[inner]!], 0.018, 0.0022);
  charcoal(lines, [below[side === "L" ? 0 : 7]!, below[side === "L" ? 7 : 0]!], 0.012, 0.002);
  // Rags first, all round, then single threads. The longest ones reach the ground.
  const middle: Vec3 = [way * ANKLE[0], 0, ANKLE[2]];
  const rim = rings[0]!;
  const look = bare(95);
  for (let i = 0; i < 16; i++) {
    const [a, b] = [rim[(i >> 1) % 8]!, rim[((i >> 1) + 1) % 8]!];
    const [p, q] = i % 2 ? [[(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2] as Vec3, b] : [a, [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2] as Vec3];
    const up = i % 4 === 0 ? 0.002 : 0.012 + 0.07 * dice(i, way, 3);
    const flare = 0.94 + 0.3 * dice(i, way, 5);
    const [mx, mz] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
    const end: Vec3 = [middle[0] + (mx - middle[0]) * flare, up, middle[2] + (mz - middle[2]) * flare + 0.006];
    const inside: Vec3 = [mx + (middle[0] - mx) * 0.35, 0.115, mz + (middle[2] - mz) * 0.35];
    facet(threads, end, q, p, look(i, 1));
    facet(threads, end, inside, q, { color: C.shade });
    facet(threads, end, p, inside, { color: C.shade });
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + dice(i, way);
    const r = 0.03 + 0.022 * dice(i, way, 7);
    const from: Vec3 = [middle[0] + Math.sin(a) * r * 0.7, 0.14, middle[2] + Math.cos(a) * r];
    const to: Vec3 = [middle[0] + Math.sin(a) * r * (0.9 + 0.5 * dice(i, 8)), 0.004 + 0.03 * dice(i, way, 9), middle[2] + Math.cos(a) * r * (1 + 0.35 * dice(i, 9)) + 0.004];
    threads.bar(from, to, 0.0022, { color: i % 3 ? C.thread : C.charcoal, id: 1 }, 3);
  }
  const bend = ([, y]: Vec3): { bone: string; share: number } => ({ bone: `shin${side}`, share: share(0.555, 0.445, y) });
  return [{ bone: `thigh${side}`, mesh, bend }, { bone: `thigh${side}`, mesh: lines, bend }, { bone: `foot${side}`, mesh: threads }];
}

/** Over its heart, the last square of colour. The canvas around it has caught some of its light. */
function heart(): Part[] {
  const [glow, rim, warm] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const [half, high] = [0.041, 0.045];
  const lean = 0.5;
  // It lies on the chest, which leans back there.
  const at = (x: number, y: number, out: number): Vec3 => [HEART[0] + x + out * 0.28, HEART[1] + y + out * lean, HEART[2] - x * 0.3 - y * lean + out];
  const plate = (mesh: PaintMesh, w: number, h: number, out: number, look: (i: number) => Look, grain = 0): void => {
    const c: Vec3[] = [at(-w, -h, out), at(w + grain, -h * 0.96, out), at(w, h, out), at(-w * 0.97, h + grain, out)];
    const middle = at(0, 0, out + 0.002);
    c.forEach((p, i) => facet(mesh, p, c[(i + 1) % 4]!, middle, look(i)));
  };
  const edge = (w: number, h: number, low: number, out: number): Ring[] => [low, out].map((o) => [at(-w, -h, o), at(w, -h, o), at(w, h, o), at(-w, h, o)]);
  loft(rim, edge(half + 0.008, high + 0.008, -0.03, 0.0065), (_, i) => ({ color: scale(C.rim, 0.8 + 0.12 * i) }), "last");
  plate(glow, half, high, 0.0085, (i) => ({ color: i % 2 ? C.amber : blend(C.amber, C.rim, 0.12) }));
  plate(glow, half * 0.52, high * 0.55, 0.0125, (i) => ({ color: blend(C.core, C.amber, 0.25 * i) }), 0.004);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const [c, s, far] = [Math.sin(a), Math.cos(a), 0.079 + 0.016 * dice(i, 97)];
    const [p, q, r] = [at(c * 0.05 - s * 0.012, s * 0.052 + c * 0.012, 0.0035), at(c * 0.05 + s * 0.012, s * 0.052 - c * 0.012, 0.0035), at(c * far, s * far, 0.0015)];
    facet(warm, q, p, r, { color: C.glowing });
  }
  return [{ bone: "heart", mesh: rim }, { bone: "heart", lit: "weak", mesh: glow }, { bone: "chest", mesh: warm }];
}

export const blankParts = (): Part[] => [...torso(), ...head(), ...arm("L"), ...arm("R"), ...hand(), ...brush(), ...leg("L"), ...leg("R"), ...heart()];
