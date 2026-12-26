import { EYE, HEAD, HIPS, LEGS, NECK } from "../../../src/levels/foes/dish";
import { blend, cross, hex, norm, PaintMesh, type Look, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part, smooth } from "../../arena/creatures/rig";

/** The body of the Dishwatcher. Its measures are those of `parts.json`; its joints are the rules' own. */

const [PALE, SHADE, STEEL, DARK, RUST, DEEP, RUBBER, CABLE, AMBER, EMBER, HOT] = ["#a6a597", "#6f7266", "#8f938a", "#3a3d3b", "#7d4a30", "#4f2f20", "#4a4c4a", "#23292c", "#ffb02e", "#ff4a22", "#ff5a2c"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const TAU = Math.PI * 2;
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mid = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const of = (color: Rgb): Look => ({ color });

// ---------- Bones ----------

export const NAMES = ["F", "L", "R"] as const;
/** The four shells of the eye open about their back edge, between its stalk and the way up. */
export const SHELLS = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4] as const;
const HINGE = { r: 0.045, z: 0.712 };
const CABLES = [{ side: 0.125, z: -0.125, low: 0.82, wide: 0.07 }, { side: 0.19, z: -0.18, low: 0.875, wide: 0.075 }, { side: 0.235, z: -0.23, low: 1, wide: 0.06 }] as const;
/** How the mast leans, from its foot to the hub. */
export const MAST: Vec3 = norm([0, HEAD[1] - NECK[1], HEAD[2] - NECK[2]]);

export const BONES: readonly Bone[] = [
  { name: "hips", at: HIPS },
  { name: "neck", parent: "hips", at: NECK },
  { name: "mast", parent: "neck", at: NECK },
  { name: "middle", parent: "mast", at: NECK },
  { name: "tube", parent: "mast", at: NECK },
  { name: "head", parent: "neck", at: HEAD },
  { name: "arm", parent: "head", at: [0, 1.6, 0.28] },
  { name: "eye", parent: "arm", at: EYE },
  { name: "core", parent: "eye", at: EYE },
  ...SHELLS.map((a, i): Bone => ({ name: `shell${i}`, parent: "eye", at: [Math.sin(a) * HINGE.r, EYE[1] + Math.cos(a) * HINGE.r, HINGE.z] })),
  ...CABLES.map(({ side, z }, i): Bone => ({ name: `cable${i}`, parent: "hips", at: [side, 1.31, z] })),
  ...CABLES.map(({ side, z, low }, i): Bone => ({ name: `loop${i}`, parent: `cable${i}`, at: [side, 1.31 - (1.31 - low) * 0.5, z] })),
  ...LEGS.flatMap(({ hip, knee, foot }, i): Bone[] => [
    { name: `thigh${NAMES[i]}`, parent: "hips", at: hip }, { name: `shin${NAMES[i]}`, parent: `thigh${NAMES[i]}`, at: knee }, { name: `foot${NAMES[i]}`, parent: `shin${NAMES[i]}`, at: foot },
  ]),
];

// ---------- Pieces ----------

/** A straight bar with flat sides; `turn` sets it on edge. */
function rod(mesh: PaintMesh, a: Vec3, b: Vec3, r: number, look: Look | ((i: number) => Look), { r1 = r, sides = 4, turn = Math.PI / 4, ends = "none" as "none" | "both" } = {}): void {
  const d = norm(add(b, a, -1));
  const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
  const v = cross(d, u);
  const round = (o: Vec3, k: number): Vec3[] => Array.from({ length: sides }, (_, i) => add(add(o, u, Math.cos(turn + (i / sides) * TAU) * k), v, Math.sin(turn + (i / sides) * TAU) * k));
  loft(mesh, [round(a, r), round(b, r1)], typeof look === "function" ? (_, i) => look(i) : look, ends);
}
/** A block that sits anywhere: its middle, half its size along three directions of its own, and how much of its edges is cut. */
function block(mesh: PaintMesh, o: Vec3, [hx, hy, hz]: Vec3, [x, y, z]: readonly [Vec3, Vec3, Vec3], look: (side: number) => Look, cut = 0): void {
  const at = (a: number, b: number, c: number): Vec3 => add(add(add(o, x, a), y, b), z, c);
  const face = (k: number, h: number): Vec3[] => {
    const [a, b] = [hx - k, hz - k];
    const e = cut * 0.9;
    return [at(-a + e, h, b), at(a - e, h, b), at(a, h, b - e), at(a, h, -b + e), at(a - e, h, -b), at(-a + e, h, -b), at(-a, h, -b + e), at(-a, h, b - e)];
  };
  const rings = cut > 0 ? [face(cut, -hy), face(0, -hy + cut), face(0, hy - cut), face(cut, hy)] : [face(0, -hy), face(0, hy)];
  loft(mesh, rings, (r, i) => look(r * 8 + i));
}
const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const satisfies readonly [Vec3, Vec3, Vec3];
/** Steel with weather on it: every facet a little different, some of them rusty. */
const worn = (base: Rgb, seed: number, rust = 0.3) => (i: number): Look => {
  const k = dice(i, seed);
  return of(scale(k < rust ? blend(RUST, base, k / rust / 2) : base, 0.82 + 0.34 * dice(i, seed + 9)));
};

// ---------- The reflector ----------

const MIDDLE = 2.082;
const [FRONT, BACK] = [[[0.586, 0.296], [0.51, 0.222], [0.43, 0.156], [0.325, 0.1], [0.22, 0.054], [0.11, 0.041], [0, 0.036]], [[0.619, 0.262], [0.53, 0.19], [0.44, 0.13], [0.33, 0.075], [0.22, 0.026], [0, 0.012]]] as const;
const CORNERS = 24;
const onDish = (a: number, r: number, z: number): Vec3 => [Math.sin(a) * r, MIDDLE + Math.cos(a) * r, z];
const depthAt = (rows: readonly (readonly [number, number])[], r: number): number => {
  const i = Math.max(1, rows.findIndex(([own]) => own <= r));
  const [[r0, z0], [r1, z1]] = [rows[i - 1]!, rows[i]!];
  return z0 + ((r - r0) / (r1 - r0)) * (z1 - z0);
};

/** A place on the bowl or on its back, a little off it. */
const onBowl = (back: boolean, x: number, y: number, off: number): Vec3 => {
  const rows = back ? BACK : FRONT;
  const r = Math.min(back ? 0.6 : 0.58, Math.hypot(x, y));
  return onDish(Math.atan2(x, y), r, depthAt(rows, r) + (back ? -off : off));
};
type Flat = readonly [x: number, y: number];
/** Paint on the bowl, its corners clockwise as seen from the front. */
function daub(mesh: PaintMesh, back: boolean, off: number, look: Look, ...corners: readonly Flat[]): void {
  const at = corners.map(([x, y]) => onBowl(back, x, y, off));
  for (let i = 1; i < at.length - 1; i++) facet(mesh, at[0]!, at[back ? i : i + 1]!, at[back ? i + 1 : i]!, look);
}
/** Rust that has eaten in: a blot with a torn rim, a paler stain around it, and specks beside it. */
function blot(mesh: PaintMesh, back: boolean, x: number, y: number, wide: number, high: number, seed: number, specks: number): void {
  const count = 9;
  const edge = (share: number): Flat[] => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU;
    const k = (0.62 + 0.5 * dice(i, seed)) * share;
    return [x + Math.sin(a) * wide * k, y + Math.cos(a) * high * k];
  });
  const [middle, rim, stain] = [edge(0.5), edge(1), edge(1.5)];
  for (let i = 0; i < count; i++) {
    const n = (i + 1) % count;
    const look = of(scale(blend(RUST, DEEP, dice(i, seed + 4) * 0.6), 0.9 + 0.3 * dice(i, seed + 7)));
    daub(mesh, back, 0.008, look, [x, y], middle[i]!, middle[n]!);
    daub(mesh, back, 0.007, look, middle[i]!, rim[i]!, rim[n]!, middle[n]!);
    daub(mesh, back, 0.005, of(scale(blend(PALE, RUST, 0.28 + 0.16 * dice(i, seed + 2)), 0.94 + 0.12 * dice(i, seed + 3))), rim[i]!, stain[i]!, stain[n]!, rim[n]!);
  }
  for (let i = 0; i < specks; i++) {
    const a = dice(i, seed + 11) * TAU;
    const far = 1.7 + 0.9 * dice(i, seed + 12);
    speck(mesh, back, x + Math.sin(a) * wide * far, y + Math.cos(a) * high * far, 0.005 + 0.006 * dice(i, seed + 13), seed + i);
  }
}
function speck(mesh: PaintMesh, back: boolean, x: number, y: number, half: number, seed: number): void {
  if (Math.hypot(x, y) > 0.57) return;
  const corners = [0, 1, 2, 3].map((i): Flat => {
    const [a, k] = [(i / 4) * TAU + dice(seed, 5), half * (0.7 + 0.7 * dice(i, seed))];
    return [x + Math.sin(a) * k, y + Math.cos(a) * k * 1.25];
  });
  daub(mesh, back, 0.006, of(blend(RUST, dice(seed, 8) < 0.4 ? DEEP : PALE, 0.35 * dice(seed, 9))), ...corners);
}
/** Rust that is only beginning: many specks, close together in the middle. */
function speckle(mesh: PaintMesh, back: boolean, x: number, y: number, wide: number, high: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const [a, far] = [dice(i, seed + 21) * TAU, 0.2 + 0.8 * dice(i, seed + 22) ** 1.3];
    speck(mesh, back, x + Math.sin(a) * wide * far, y + Math.cos(a) * high * far, 0.009 - 0.005 * far * dice(i, seed + 23), seed + i);
  }
}
/** Where the rain ran down for years: a dirty streak that thins out. */
function streak(mesh: PaintMesh, back: boolean, x: number, y: number, wide: number, long: number, seed: number): void {
  const steps = 5;
  const row = (i: number): readonly [Flat, Flat] => {
    const k = i / steps;
    const half = (wide / 2) * (i === 0 ? 0.6 : 1 - 0.75 * k) * (0.8 + 0.4 * dice(i, seed));
    const on = x + 0.007 * Math.sin(k * 4 + seed);
    return [[on - half, y - long * k], [on + half, y - long * k]];
  };
  for (let i = 0; i < steps; i++) {
    const [[a, b], [c, d]] = [row(i), row(i + 1)];
    daub(mesh, back, 0.004, of(blend(blend(SHADE, RUST, 0.4), PALE, 0.4 * (i / steps))), a, b, d, c);
  }
}

function reflector(): PaintMesh {
  const mesh = new PaintMesh();
  const ringOf = ([r, z]: readonly [number, number]): Vec3[] => Array.from({ length: CORNERS }, (_, i) => onDish((i / CORNERS) * TAU, r, z));
  /** Twelve sectors of one value each; the bowl is dark where it shades itself, above. */
  const paint = (back: boolean) => (row: number, i: number): Look => {
    const sector = Math.floor(i / 2);
    const up = Math.cos(((sector + 0.5) / 12) * TAU);
    const light = back ? 0.62 + 0.16 * up : 0.86 - 0.24 * up - (row < 2 ? 0.12 * up : 0);
    const own = 0.93 + 0.14 * dice(sector, row + (back ? 20 : 0)) + 0.05 * dice(i, row);
    const base = blend(SHADE, PALE, Math.min(1, Math.max(0, light * own)));
    const eaten = row === 0 ? 0.55 * smooth(0.3, 0.95, dice(i, back ? 41 : 43)) : row === 1 ? 0.2 * smooth(0.6, 1, dice(i, back ? 60 : 61)) : 0;
    return of(blend(base, RUST, eaten));
  };
  // From the lip over the bowl to its middle, seen from the front.
  loft(mesh, FRONT.slice(0, -1).map(ringOf).map((ring) => [...ring].reverse()), (r, i) => paint(false)(r, (CORNERS * 2 - 2 - i) % CORNERS), "last");
  loft(mesh, BACK.slice(0, -1).map(ringOf), paint(true), "last");
  loft(mesh, [ringOf([0.619, 0.262]), ringOf([0.622, 0.292]), ringOf([0.6, 0.304]), ringOf(FRONT[0])].map((ring) => [...ring].reverse()), (r, i) => of(scale(dice(i, 3) < 0.45 ? RUST : blend(STEEL, RUST, 0.25), (r === 2 ? 0.75 : 1) * (0.8 + 0.4 * dice(i, r + 5)))), "none");
  // The bowl: streaks from the lip and from its middle, and rust where the water stood.
  for (const [x, y, w, l, seed] of [[-0.27, 0.48, 0.03, 0.27, 1], [-0.13, 0.54, 0.022, 0.34, 2], [0.05, 0.55, 0.028, 0.24, 3], [0.23, 0.5, 0.022, 0.3, 4], [0.38, 0.4, 0.03, 0.2, 5], [0.05, -0.04, 0.03, 0.33, 6], [0.0, -0.05, 0.018, 0.2, 7], [-0.055, -0.03, 0.022, 0.26, 8]] as const) streak(mesh, false, x, y, w, l, seed);
  for (const [x, y, w, h, seed, specks] of [[0.03, 0, 0.066, 0.058, 1, 6], [-0.47, -0.17, 0.042, 0.075, 4, 6], [-0.35, -0.41, 0.07, 0.034, 5, 5], [0.5, 0.2, 0.03, 0.075, 6, 5], [0.13, 0.5, 0.055, 0.026, 7, 4], [-0.17, 0.5, 0.08, 0.028, 8, 6], [0.33, 0.13, 0.016, 0.024, 9, 5], [0.2, -0.5, 0.075, 0.026, 10, 5], [-0.31, 0.02, 0.022, 0.016, 11, 6], [-0.22, -0.15, 0.03, 0.02, 12, 6], [0.3, -0.24, 0.013, 0.03, 13, 4]] as const) blot(mesh, false, x, y, w, h, seed, specks);
  for (const [x, y, w, l, seed] of [[0.28, 0.47, 0.03, 0.3, 21], [0.14, 0.54, 0.024, 0.24, 22], [-0.1, 0.55, 0.028, 0.35, 23], [-0.3, 0.45, 0.024, 0.28, 24], [0.45, 0.28, 0.026, 0.22, 25], [-0.44, 0.26, 0.022, 0.26, 26]] as const) streak(mesh, true, x, y, w, l, seed);
  for (const [x, y, w, h, seed, specks] of [[0.26, 0.47, 0.07, 0.036, 14, 6], [0.5, -0.05, 0.028, 0.085, 15, 6], [-0.42, 0.3, 0.028, 0.055, 16, 5], [0.2, 0.25, 0.014, 0.05, 17, 5], [-0.12, 0.5, 0.05, 0.022, 18, 4], [-0.44, -0.28, 0.045, 0.04, 19, 6]] as const) blot(mesh, true, x, y, w, h, seed, specks);
  for (const [x, y, w, h, count, seed] of [[0.03, -0.01, 0.15, 0.12, 26, 31], [-0.42, -0.12, 0.1, 0.17, 20, 32], [-0.32, -0.38, 0.14, 0.09, 18, 33], [-0.16, 0.47, 0.18, 0.08, 16, 34], [0.46, 0.14, 0.08, 0.18, 16, 35], [0.2, -0.45, 0.14, 0.08, 14, 36]] as const) speckle(mesh, false, x, y, w, h, count, seed);
  for (const [x, y, w, h, count, seed] of [[0.24, 0.42, 0.16, 0.1, 20, 41], [0.46, -0.06, 0.08, 0.16, 16, 42], [-0.4, 0.26, 0.1, 0.14, 16, 43], [-0.36, -0.22, 0.13, 0.12, 14, 44]] as const) speckle(mesh, true, x, y, w, h, count, seed);
  // The hub on its back, with four bolts.
  const hub = (r: number, z: number): Vec3[] => Array.from({ length: 10 }, (_, i) => onDish((i / 10) * TAU, r, z));
  loft(mesh, [hub(0.145, 0.03), hub(0.145, -0.012), hub(0.115, -0.034)], (r, i) => worn(DARK, 21, 0.25)(r * 10 + i), "last");
  for (let i = 0; i < 4; i++) {
    const o = onDish(((i + 0.5) / 4) * TAU, 0.088, -0.03);
    rod(mesh, o, add(o, [0, 0, -1], 0.018), 0.014, of(STEEL), { sides: 5, ends: "both" });
  }
  // Two ears that hold the hinge.
  for (const side of [-1, 1]) block(mesh, [side * 0.062, HEAD[1], -0.045], [0.012, 0.05, 0.034], AXES, worn(DARK, 23 + side), 0.008);
  return mesh;
}

// ---------- Arm and eye ----------

function arm(): PaintMesh {
  const mesh = new PaintMesh();
  const lower: readonly Vec3[] = [[0, 1.518, 0.27], [0, 1.55, 0.462], [0, 1.886, 0.703], [0, 1.9, 0.77]];
  lower.slice(1).forEach((p, i) => rod(mesh, lower[i]!, p, 0.021, worn(STEEL, 31 + i, 0.35), { ends: "both" }));
  const upper: readonly Vec3[] = [[0, 2.08, 0.02], [0, 2.082, 0.31], [0, 1.886, 0.703]];
  upper.slice(1).forEach((p, i) => rod(mesh, upper[i]!, p, 0.017, worn(PALE, 35 + i, 0.3), { ends: "both" }));
  // Where the two meet, a bolted plate; and a clamp on the lip.
  block(mesh, [0, 1.886, 0.703], [0.026, 0.03, 0.032], AXES, worn(DARK, 38), 0.01);
  block(mesh, [0, 1.512, 0.275], [0.035, 0.03, 0.045], AXES, worn(RUST, 39), 0.01);
  rod(mesh, [0, 1.89, 0.752], [0, 1.985, 0.738], 0.019, worn(STEEL, 40), { ends: "both" });
  // A thin lead along it into the eye.
  const lead: readonly Vec3[] = [[0.024, 1.53, 0.4], [0.026, 1.66, 0.56], [0.024, 1.84, 0.68], [0.022, 1.95, 0.7], [0.01, 2.02, 0.712]];
  lead.slice(1).forEach((p, i) => rod(mesh, lead[i]!, p, 0.0065, of(CABLE), { sides: 3 }));
  return mesh;
}
/** Rings about the eye's own way forward, for what is round there. */
const round = (r: number, z: number, sides: number, turn = 0, from: Vec3 = EYE): Vec3[] => Array.from({ length: sides }, (_, i) => {
  const a = turn - (i / sides) * TAU;
  return [from[0] + Math.sin(a) * r, from[1] + Math.cos(a) * r, z];
});
function eye(): { cup: PaintMesh; lens: PaintMesh; core: PaintMesh; shell: (n: number) => PaintMesh } {
  const [cup, lens, core] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  // What stays when the shells open: a knuckle, a neck, and the ring that holds the lens.
  loft(cup, [round(0.03, 0.688, 8), round(0.052, 0.698, 8), round(0.052, 0.722, 8), round(0.03, 0.74, 8)], (r, i) => worn(DARK, 45)(r * 8 + i));
  loft(cup, [round(0.066, 0.806, 12), round(0.074, 0.812, 12), round(0.074, 0.826, 12), round(0.058, 0.834, 12)], (r, i) => worn(DARK, 46, 0.4)(r * 12 + i));
  loft(lens, [round(0.06, 0.822, 12), round(0.052, 0.838, 12), round(0.03, 0.847, 12)], (r, i) => ({ color: r === 2 ? HOT : i % 3 ? EMBER : scale(EMBER, 0.75) }), "last");
  loft(core, [round(0.03, 0.702, 10), round(0.066, 0.722, 10, 0.3), round(0.086, 0.756, 10), round(0.082, 0.79, 10, 0.3), round(0.064, 0.812, 10)], (r, i) => ({ color: scale(AMBER, 0.8 + 0.35 * dice(i, r)) }));
  const shell = (n: number): PaintMesh => {
    const mesh = new PaintMesh();
    const [from, to] = [SHELLS[n]! - Math.PI / 4 + 0.03, SHELLS[n]! + Math.PI / 4 - 0.03];
    const steps = 4;
    const arc = (r: number, z: number): Vec3[] => Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps;
      return [Math.sin(a) * r, EYE[1] + Math.cos(a) * r, z];
    });
    const outside = [arc(0.042, 0.706), arc(0.078, 0.718), arc(0.099, 0.75), arc(0.102, 0.79), arc(0.101, 0.824)];
    const inside = [arc(0.034, 0.714), arc(0.07, 0.727), arc(0.088, 0.754), arc(0.09, 0.79), arc(0.086, 0.824)];
    const steel = (i: number): Look => of(scale(i < 4 ? blend(STEEL, RUST, 0.5) : n % 2 ? STEEL : blend(STEEL, PALE, 0.35), 0.86 + 0.2 * dice(i, 50 + n)));
    const strip = (a: Vec3[], b: Vec3[], look: (i: number) => Look, flip: boolean): void => {
      for (let i = 0; i < a.length - 1; i++) {
        const corners: Vec3[] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
        if (flip) corners.reverse();
        facet(mesh, corners[0]!, corners[1]!, corners[2]!, look(i));
        facet(mesh, corners[0]!, corners[2]!, corners[3]!, look(i));
      }
    };
    outside.slice(1).forEach((b, r) => strip(outside[r]!, b, (i) => steel(r * 4 + i), true));
    inside.slice(1).forEach((b, r) => strip(inside[r]!, b, () => of(scale(DEEP, 0.9)), false));
    strip(outside[4]!, inside[4]!, () => of(blend(STEEL, RUST, 0.4)), true);
    for (const i of [0, steps]) outside.slice(1).forEach((_, r) => {
      const corners = [outside[r]![i]!, outside[r + 1]![i]!, inside[r + 1]![i]!, inside[r]![i]!];
      if (i) corners.reverse();
      facet(mesh, corners[0]!, corners[1]!, corners[2]!, of(DARK));
      facet(mesh, corners[0]!, corners[2]!, corners[3]!, of(DARK));
    });
    return mesh;
  };
  return { cup, lens, core, shell };
}

// ---------- Neck and box ----------

function neck(): { foot: PaintMesh; sleeve: PaintMesh; middle: PaintMesh; tube: PaintMesh } {
  const [foot, sleeve, middle, tube] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const plate = (r: number, y: number): Vec3[] => Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * r, y, NECK[2] + Math.cos((i / 10) * TAU) * r * 0.62]);
  loft(foot, [plate(0.2, 1.752), plate(0.2, 1.768), plate(0.16, 1.782)], (r, i) => worn(DARK, 61, 0.35)(r * 10 + i), "last");
  const along = (k: number, x = 0, off = 0): Vec3 => add(add(NECK, MAST, k), [x, MAST[2] * off, -MAST[1] * off]);
  // The sleeve, two struts to its foot, and a telescope of two tubes in it, whose lower ends wait in the box.
  rod(sleeve, along(-0.03), along(0.21), 0.052, worn(STEEL, 62, 0.4), { sides: 6, r1: 0.047, ends: "both" });
  for (const k of [0.045, 0.195]) rod(sleeve, along(k - 0.012), along(k + 0.012), 0.062, worn(DARK, 64 + k), { sides: 6, ends: "both" });
  for (const side of [-1, 1]) rod(sleeve, [side * 0.17, 1.772, NECK[2] - 0.01], along(0.185, side * 0.045), 0.015, worn(DARK, 66 + side, 0.4), { ends: "both" });
  rod(middle, along(-0.13), along(0.25), 0.042, worn(blend(STEEL, PALE, 0.5), 67, 0.25), { sides: 6, ends: "both" });
  rod(tube, along(-0.13), along(0.315), 0.034, worn(PALE, 68, 0.2), { sides: 6, ends: "both" });
  rod(tube, [-0.085, HEAD[1], HEAD[2]], [0.085, HEAD[1], HEAD[2]], 0.026, worn(DARK, 69), { sides: 6, ends: "both" });
  return { foot, sleeve, middle, tube };
}

function box(): PaintMesh {
  const mesh = new PaintMesh();
  // Eight corners a ring: the two in front give way above, where the reflector turns.
  const ring = (y: number, x: number, z0: number, z1: number, cut: number): Vec3[] => [[-x + cut, y, z1], [x - cut, y, z1], [x, y, z1 - cut * 1.15], [x, y, z0 + 0.012], [x - 0.012, y, z0], [-x + 0.012, y, z0], [-x, y, z0 + 0.012], [-x, y, z1 - cut * 1.15]];
  loft(mesh, [ring(1.31, 0.265, -0.315, 0.13, 0.02), ring(1.322, 0.277, -0.327, 0.144, 0.02), ring(1.5, 0.277, -0.327, 0.144, 0.03), ring(1.62, 0.277, -0.327, 0.118, 0.1), ring(1.712, 0.272, -0.322, 0.075, 0.14), ring(1.72, 0.262, -0.312, 0.065, 0.14)],
    (r, i) => of(scale(blend(SHADE, RUST, [0.62, 0.3, 0.5, 0.72, 0.9, 0.55][r]! * (0.55 + 0.75 * dice(i, r + 70))), 0.85 + 0.35 * dice(i, r + 74))));
  // Rust that has come through on its sides, and panels with a seam.
  const spot = (o: Vec3, u: Vec3, v: Vec3, seed: number): void => {
    const edge = Array.from({ length: 8 }, (_, i) => add(add(o, u, Math.cos((i / 8) * TAU) * (0.6 + 0.55 * dice(i, seed))), v, Math.sin((i / 8) * TAU) * (0.6 + 0.55 * dice(i, seed))));
    edge.forEach((p, i) => facet(mesh, o, p, edge[(i + 1) % 8]!, of(scale(dice(seed, i) < 0.5 ? DEEP : RUST, 0.9 + 0.3 * dice(i, seed + 1)))));
  };
  for (const side of [-1, 1]) {
    spot([side * 0.2795, 1.58, -0.13], [0, 0, -side * 0.085], [0, 0.08, 0], 80 + side);
    spot([side * 0.2795, 1.39, 0.03], [0, 0, -side * 0.07], [0, 0.05, 0], 83 + side);
    spot([side * 0.2795, 1.43, -0.27], [0, 0, -side * 0.035], [0, 0.09, 0], 86 + side);
    // The bracket of a hind leg on its corner.
    const out = norm([side * 41, 0, -47]);
    block(mesh, [side * 0.272, 1.52, -0.21], [0.05, 0.085, 0.052], [cross([0, 1, 0], out), [0, 1, 0], out], worn(blend(STEEL, RUST, 0.35), 90 + side, 0.3), 0.018);
  }
  spot([-0.1, 1.45, -0.3295], [-0.07, 0, 0], [0, 0.09, 0], 88);
  // Cooling fins under the hind edge and a hatch in front, both seen from below.
  for (let i = 0; i < 4; i++) block(mesh, [-0.2 + i * 0.055, 1.6, -0.333], [0.012, 0.075, 0.014], AXES, worn(DARK, 92 + i), 0.004);
  block(mesh, [0, 1.395, 0.15], [0.17, 0.06, 0.012], AXES, worn(blend(STEEL, SHADE, 0.5), 97, 0.25), 0.006);
  // The bracket of the front leg reaches out under the lip.
  for (const side of [-1, 1]) rod(mesh, [side * 0.075, 1.345, 0.12], [side * 0.045, 1.36, 0.335], 0.026, worn(STEEL, 98 + side, 0.4), { ends: "both" });
  rod(mesh, [0, 1.46, 0.13], [0, 1.385, 0.315], 0.018, worn(RUST, 100), { ends: "both" });
  rod(mesh, [-0.075, 1.36, 0.33], [0.075, 1.36, 0.33], 0.028, worn(DARK, 101), { sides: 6, ends: "both" });
  // The square foot under the neck.
  block(mesh, [0, 1.735, -0.17], [0.235, 0.018, 0.11], AXES, worn(blend(STEEL, RUST, 0.4), 102, 0.3), 0.008);
  // Where the cables come out.
  for (const { side, z, wide } of CABLES) for (const way of [-1, 1]) rod(mesh, [side + way * wide * 0.5, 1.325, z], [side + way * wide * 0.5, 1.292, z], 0.019, of(DARK), { sides: 5, ends: "both" });
  return mesh;
}
function plate(): { frame: PaintMesh; pane: PaintMesh } {
  const [frame, pane] = [new PaintMesh(), new PaintMesh()];
  const [x, y, half] = [0.24, 1.537, 0.17];
  const square = (h: number, z: number, tall = 1): Vec3[] => [[x + h, y - h * tall, z], [x - h, y - h * tall, z], [x - h, y + h * tall, z], [x + h, y + h * tall, z]];
  loft(frame, [square(half - 0.01, -0.32), square(half, -0.335), square(half, -0.445), square(half - 0.012, -0.455), square(half - 0.034, -0.455), square(half - 0.038, -0.438)], (r, i) => worn(r < 2 ? RUST : blend(STEEL, RUST, 0.55), 110, 0.35)(r * 4 + i), "first");
  // The glowing pane swells a little towards the middle, and is darker along its frame.
  const h = half - 0.036;
  const marks = [-1, -1 + 0.03 / h, 0, 1 - 0.03 / h, 1] as const;
  const grid = (i: number, j: number): Vec3 => [x - h * marks[i]!, y + h * marks[j]!, -0.44 - 0.012 * (1 - marks[i]! ** 2) * (1 - marks[j]! ** 2)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const inner = i > 0 && i < 3 && j > 0 && j < 3;
    const look = of(scale(AMBER, inner ? 1.12 : 0.84));
    facet(pane, grid(i, j), grid(i + 1, j), grid(i + 1, j + 1), look);
    facet(pane, grid(i, j), grid(i + 1, j + 1), grid(i, j + 1), look);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) rod(frame, [x + sx * (half - 0.019), y + sy * (half - 0.019), -0.45], [x + sx * (half - 0.019), y + sy * (half - 0.019), -0.463], 0.012, of(PALE), { sides: 5, ends: "both" });
  return { frame, pane };
}
function cable(n: number): PaintMesh {
  const mesh = new PaintMesh();
  const { side, z, low, wide } = CABLES[n]!;
  const steps = 10;
  const at = (i: number): Vec3 => {
    const a = (i / steps) * Math.PI;
    const deep = Math.sin(a) ** 0.62;
    return [side - Math.cos(a) * wide * (0.5 + 0.1 * deep), 1.31 - (1.31 - low) * deep, z + 0.02 * Math.sin(a * 2 + n)];
  };
  for (let i = 0; i < steps; i++) rod(mesh, at(i), at(i + 1), 0.0125, of(scale(CABLE, 0.85 + 0.5 * dice(i, n))), { sides: 5 });
  return mesh;
}

// ---------- Legs ----------

/** A mast of three bars between two joints, one bar outside, with zigzags between them. `halves` are its size at both ends and between. */
function mast(mesh: PaintMesh, a: Vec3, b: Vec3, outwards: Vec3, sizes: readonly (readonly [at: number, half: number])[], bays: number, thick: number, seed: number): void {
  const d = norm(add(b, a, -1));
  const side = norm(cross(outwards, d));
  const out = cross(d, side);
  const wide = (k: number): number => {
    const i = Math.max(1, sizes.findIndex(([at]) => at >= k));
    const [[k0, h0], [k1, h1]] = [sizes[i - 1]!, sizes[i]!];
    return h0 + ((k - k0) / (k1 - k0)) * (h1 - h0);
  };
  const bar = (n: number, k: number): Vec3 => {
    const h = wide(k);
    const [x, y] = [[0, 1], [-0.82, -0.72], [0.82, -0.72]][n]! as [number, number];
    return add(add(mid(a, b, k), out, y * h), side, x * h * 0.92);
  };
  for (let n = 0; n < 3; n++) {
    const marks = sizes.map(([at]) => at);
    for (let i = 0; i < marks.length - 1; i++) rod(mesh, bar(n, marks[i]!), bar(n, marks[i + 1]!), thick * (n === 0 ? 1.12 : 1), worn(n === 0 ? blend(STEEL, PALE, 0.4) : STEEL, seed + n * 7 + i, i === 0 || i === marks.length - 2 ? 0.45 : 0.18));
    for (let i = 0; i < bays; i++) {
      const [k0, k1] = [0.04 + (0.92 * i) / bays, 0.04 + (0.92 * (i + 1)) / bays];
      const to = (n + 1) % 3;
      rod(mesh, bar(i % 2 ? to : n, k0), bar(i % 2 ? n : to, k1), thick * 0.55, of(scale(dice(i, seed + n) < 0.35 ? RUST : SHADE, 0.95)), { sides: 3 });
    }
  }
}
function leg(i: number): { thigh: PaintMesh; shin: PaintMesh; foot: PaintMesh } {
  const [thigh, shin, foot] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const { hip, knee, foot: ankle } = LEGS[i]!;
  const out = norm([ankle[0] - hip[0], 0, ankle[2] - hip[2]]);
  const side = cross([0, 1, 0], out);
  const seed = 120 + i * 40;
  mast(thigh, hip, knee, out, [[0, 0.04], [0.3, 0.058], [0.62, 0.064], [0.93, 0.066]], i === 0 ? 4 : 6, 0.0165, seed);
  rod(thigh, add(hip, side, -0.05), add(hip, side, 0.05), 0.034, worn(DARK, seed + 30), { sides: 7, ends: "both" });
  mast(shin, add(knee, [0, -1, 0], 0.03), ankle, out, [[0, 0.066], [0.3, 0.05], [0.62, 0.033], [1, 0.018]], 5, 0.0155, seed + 20);
  // The knee: a pale plate folded over the joint, with a bolt through it.
  const down = norm(add(ankle, knee, -1));
  const up: Vec3 = [-down[0], -down[1], -down[2]];
  const tip = norm(add(up, out, -0.42));
  const fore = cross(side, tip);
  const profile = (k: number, w: number): Vec3[] => ([[-0.062, -0.07], [0.055, -0.078], [0.086, 0.03], [0.045, 0.088], [-0.055, 0.075]] as const).map(([f, u]) => add(add(add(knee, fore, f * k * 0.76), tip, u * k * 0.76), side, w * 0.95));
  loft(shin, [profile(0.86, 0.074), profile(1, 0.06), profile(1, -0.06), profile(0.86, -0.074)], (r, n) => worn(blend(PALE, STEEL, 0.4), seed + 32, 0.3)(r * 5 + n));
  rod(shin, add(knee, side, -0.082), add(knee, side, 0.082), 0.024, worn(RUST, seed + 34), { sides: 6, ends: "both" });
  // The foot: a ball in a rubber boot.
  const boot = (r: number, y: number): Vec3[] => Array.from({ length: 10 }, (_, n) => [ankle[0] + Math.sin((n / 10) * TAU) * r, y, ankle[2] + Math.cos((n / 10) * TAU) * r]);
  loft(foot, [boot(0.045, 0), boot(0.056, 0.012), boot(0.056, 0.034), boot(0.036, 0.055), boot(0.022, 0.068)], (r, n) => of(scale(RUBBER, [0.6, 0.85, 1.15, 0.7, 0.7][r]! * (0.85 + 0.3 * dice(n, r)))));
  loft(shin, [boot(0.026, 0.04), boot(0.03, 0.07), boot(0.02, 0.1)], (r, n) => worn(DARK, seed + 36)(r * 10 + n));
  return { thigh, shin, foot };
}

export function dishParts(): Part[] {
  const { cup, lens, core, shell } = eye();
  const { foot, sleeve, middle, tube } = neck();
  const { frame, pane } = plate();
  return [
    { bone: "hips", mesh: box() }, { bone: "hips", mesh: frame }, { bone: "hips", lit: "weak", mesh: pane },
    { bone: "neck", mesh: foot }, { bone: "mast", mesh: sleeve }, { bone: "middle", mesh: middle }, { bone: "tube", mesh: tube },
    { bone: "head", mesh: reflector() }, { bone: "arm", mesh: arm() },
    { bone: "eye", mesh: cup }, { bone: "eye", lit: "threat", mesh: lens }, { bone: "core", lit: "weak", mesh: core },
    ...SHELLS.map((_, i): Part => ({ bone: `shell${i}`, mesh: shell(i) })),
    ...CABLES.map(({ low }, i): Part => ({ bone: `cable${i}`, mesh: cable(i), bend: ([, y]) => ({ bone: `loop${i}`, share: Math.min(1, Math.max(0, (1.31 - y) / (1.31 - low) - 0.25) / 0.6) }) })),
    ...NAMES.flatMap((name, i): Part[] => {
      const { thigh, shin, foot: boot } = leg(i);
      return [{ bone: `thigh${name}`, mesh: thigh }, { bone: `shin${name}`, mesh: shin }, { bone: `foot${name}`, mesh: boot }];
    }),
  ];
}
