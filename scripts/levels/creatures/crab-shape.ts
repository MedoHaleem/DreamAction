import { blend, type Look, norm, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { BRACKET, carParts, HINGE } from "./crab-car";
import { C, cm, dice, four, type Knot, limb, mirrored, mix3, near, type Paint, patch, strip, tri } from "./crab-paint";

/** The Crab's bones and its own flesh, in centimetres: to its left, up, ahead. Its shell is in `crab-car.ts`. */

export type Leg = "FL" | "FR" | "ML" | "MR" | "BL" | "BR";
export const LEGS = ["FL", "FR", "ML", "MR", "BL", "BR"] as const satisfies readonly Leg[];
type Joint = "hip" | "knee" | "ankle" | "tip";
const JOINTS: Readonly<Record<"F" | "M" | "B", Readonly<Record<Joint, Vec3>>>> = {
  F: { hip: [32, 60, 30], knee: [71, 71, 36], ankle: [93, 28, 57], tip: [90.5, 0, 64] },
  M: { hip: [32, 60, 2], knee: [76, 69.5, 1], ankle: [106, 31, 0], tip: [109, 0, 0] },
  B: { hip: [30, 60, -26], knee: [67.5, 71, -34], ankle: [84, 30, -55], tip: [76.5, 0, -62] },
};
const inCm = (leg: Leg, joint: Joint): Vec3 => {
  const p = JOINTS[leg[0] as "F" | "M" | "B"][joint];
  return leg[1] === "L" ? p : mirrored(p);
};
/** A joint of a leg as modelled, in metres. */
export const onLeg = (leg: Leg, joint: Joint): Vec3 => cm(inCm(leg, joint));

export type Side = "L" | "R";
export const ARM = {
  R: { shoulder: [-34, 62, 50], elbow: [-74, 64, 60], wrist: [-58, 60, 92], thumb: [-24, 45, 110], tip: [5, 8, 121] },
  L: { shoulder: [34, 62, 50], elbow: [62, 66, 62], wrist: [54, 62, 86], thumb: [40, 42, 98], tip: [28, 11, 110] },
} as const satisfies Record<Side, Record<string, Vec3>>;
export const onArm = (side: Side, joint: keyof typeof ARM.R): Vec3 => cm(ARM[side][joint]);
const EYE: Vec3 = [8.5, 75, 98];
const BULB: Vec3 = [14.5, 89, 108.6];
export const BODY: Vec3 = [0, 0.62, 0.2];
/** The point it turns about when it is thrown over. */
export const PIVOT: Vec3 = [0, 1.1, 0];

export const BONES: readonly Bone[] = [
  { name: "root", at: PIVOT },
  { name: "body", parent: "root", at: BODY },
  { name: "car", parent: "root", at: cm([0, 88, -5]) },
  { name: "bonnet", parent: "car", at: cm(HINGE) },
  { name: "bumper", parent: "car", at: cm(BRACKET) },
  { name: "face", parent: "body", at: cm([0, 62, 70]) },
  { name: "jawL", parent: "face", at: cm([4, 60, 101]) },
  { name: "jawR", parent: "face", at: cm([-4, 60, 101]) },
  { name: "eyeL", parent: "body", at: cm(EYE) },
  { name: "eyeR", parent: "body", at: cm(mirrored(EYE)) },
  ...(["L", "R"] as const).flatMap((side): Bone[] => [
    { name: `arm${side}`, parent: "body", at: onArm(side, "shoulder") },
    { name: `fore${side}`, parent: `arm${side}`, at: onArm(side, "elbow") },
    { name: `hand${side}`, parent: `fore${side}`, at: onArm(side, "wrist") },
    { name: `thumb${side}`, parent: `hand${side}`, at: onArm(side, "thumb") },
  ]),
  ...LEGS.flatMap((leg): Bone[] => [
    { name: `thigh${leg}`, parent: "body", at: onLeg(leg, "hip") },
    { name: `shin${leg}`, parent: `thigh${leg}`, at: onLeg(leg, "knee") },
    { name: `tip${leg}`, parent: `shin${leg}`, at: onLeg(leg, "ankle") },
  ]),
];

// ---------- Paint ----------

const BELLY: Vec3 = [0, 56, 60];
/** Dark red, worn where it rubs; and lit from below wherever it looks at its own belly from near by. */
const chitin = (lift = 0) => (n: Vec3, at: Vec3): Look => {
  const light = n[1] * 0.6 + n[2] * 0.22 + (dice() - 0.5) * 0.45 + lift;
  const tone = light > 0.42 ? blend(C.shell, C.worn, Math.min(1, (light - 0.42) * 1.5)) : light < -0.2 ? C.under : C.shell;
  const to: Vec3 = [BELLY[0] - at[0], BELLY[1] - at[1], BELLY[2] - at[2]];
  const far = Math.hypot(...to) || 1;
  const warm = Math.max(0, (n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / far) * Math.max(0, 1 - far / 105);
  return near(blend(tone, C.warm, Math.min(0.8, warm * 1.35)), 0.08);
};

// ---------- Its body ----------

/** Half of it as seen from the front, from the middle below to the horn above. */
const BOWL = [[0, 47], [10, 48], [21, 51], [28, 55], [34, 61], [37, 68], [42, 73.5], [44, 78.5]] as const;
const DEPTHS = [[96, 0.96, 1.5], [78, 1, 0], [50, 1, 0], [22, 0.98, 0], [-6, 0.92, 1.5], [-32, 0.78, 5], [-50, 0.46, 12]] as const;
const bowl = (d: number, i: number): Vec3 => {
  const [z, wide, up] = DEPTHS[d]!;
  const [x, y] = BOWL[Math.abs(i)]!;
  return [Math.sign(i) * x * wide, y + up * (1 - (y - 47) / 40), z];
};
/** Belly plates, amber: they lie bare between the claws, and all of them when it is on its back. */
const PLATE = 3;

function theBody(): PaintMesh {
  const mesh = new PaintMesh();
  const inside: Vec3 = [0, 68, 30];
  const n = BOWL.length - 1;
  for (let d = 0; d < DEPTHS.length - 1; d++) {
    for (let i = -n; i < n; i++) {
      if (i >= -PLATE && i < PLATE && d < 4) continue;
      const q = [bowl(d, i), bowl(d, i + 1), bowl(d + 1, i + 1), bowl(d + 1, i)] as const;
      const low = Math.min(q[0][1], q[1][1]) < 62 && d < 3;
      const look: Paint = () => near(blend(C.shell, low ? C.warm : C.under, low ? 0.4 : 0.5), 0.14);
      four(mesh, ...q, inside, look(), look());
    }
    // A flat back under the car, ridged down its middle.
    const [a, b] = [bowl(d, n), bowl(d + 1, n)];
    const look: Paint = () => near(C.under, 0.16);
    four(mesh, a, b, [0, b[1] + 3, b[2]], [0, a[1] + 3, a[2]], [0, 20, 30], look(), look());
    four(mesh, mirrored(a), mirrored(b), [0, b[1] + 3, b[2]], [0, a[1] + 3, a[2]], [0, 20, 30], look(), look());
  }
  patch(mesh, Array.from({ length: n * 2 + 1 }, (_, i) => bowl(DEPTHS.length - 1, i - n)), inside, () => near(C.under, 0.14));
  // Collars where its limbs come out.
  for (const leg of LEGS) {
    const [hip, knee] = [inCm(leg, "hip"), inCm(leg, "knee")];
    limb(mesh, [[mix3(hip, knee, -0.16), 9.5], [mix3(hip, knee, 0.05), 9], [mix3(hip, knee, 0.16), 6.5]], [0, 1, 0], 6, chitin(-0.1), { ends: false });
  }
  for (const side of ["L", "R"] as const) {
    const [from, to] = [ARM[side].shoulder, ARM[side].elbow];
    limb(mesh, [[mix3(from, to, -0.25), 12], [mix3(from, to, 0.04), 11.5], [mix3(from, to, 0.2), 8]], [0, 1, 0], 6, chitin(-0.1), { ends: false });
  }
  return mesh;
}

/** The soft place between the claws; `edge` is what does not shine of it: where the amber passes into the shell at both sides, and the lid above it. */
function theFace(): { soft: PaintMesh; edge: PaintMesh } {
  const [mesh, edge] = [new PaintMesh(), new PaintMesh()];
  const inside: Vec3 = [0, 66, 60];
  const n = BOWL.length - 1;
  const outer = Array.from({ length: n * 2 + 1 }, (_, i) => bowl(0, i - n));
  const middle = [[44, 78, 97], [37, 76, 99.6], [30, 75, 101.5], [15, 77, 103], [0, 75.6, 105]] as const;
  const top: Vec3[] = [...middle.map(([x, y, z]): Vec3 => [-x, y, z]), ...middle.slice(0, 4).reverse().map(([x, y, z]): Vec3 => [x, y, z])];
  const belt = ([-38, -27, -16, -7, 0, 7, 16, 27, 38] as const).map((x, i): Vec3 => [x * 0.93, 65.5 + (i % 2 ? 2.6 : -1.4) - Math.abs(x) * 0.03, 105.5 - (x / 38) ** 2 * 5 + (i % 2 ? 0.8 : -0.4)]);
  const amber = (much: number): Paint => () => near(blend(C.amber, C.honey, much), 0.1, dice() < 0.4 ? C.pale : C.cord, 0.24);
  /** One facet: amber in the middle, orange next to it, and at the corners the dark red of the shell. */
  const put = (a: Vec3, b: Vec3, c: Vec3, look: Paint): void => {
    const out = Math.abs(a[0] + b[0] + c[0]) / 3;
    if (out > 34) tri(edge, a, b, c, inside, near(blend(C.shell, C.warm, 0.12), 0.14));
    else if (out > 28.5) tri(edge, a, b, c, inside, near(blend(C.warm, C.shell, 0.25), 0.14));
    else if (out > 22) tri(mesh, a, b, c, inside, near(blend(C.honey, C.cord, 0.55), 0.12));
    else tri(mesh, a, b, c, inside, look());
  };
  // From the lip down to the bowl's own edge, in the flat facets of a cut stone.
  const zig = (a: readonly Vec3[], b: readonly Vec3[], look: Paint): void => {
    let [i, j] = [0, 0];
    while (i < a.length - 1 || j < b.length - 1) {
      const next = j >= b.length - 1 || (i < a.length - 1 && (i + 1) / (a.length - 1) <= (j + 1) / (b.length - 1));
      if (next) put(a[i]!, a[++i]!, b[j]!, look);
      else put(a[i]!, b[j]!, b[++j]!, look);
    }
  };
  const chin = ([-24, -12, 0, 12, 24] as const).map((x): Vec3 => [x, 54.5 + Math.abs(x) * 0.09, 103.6 - Math.abs(x) * 0.12]);
  zig(top, belt, amber(0.55));
  zig(belt, chin, amber(0));
  const low = outer.slice(n - 5, n + 6);
  zig([belt[0]!, ...chin, belt.at(-1)!], low, amber(0.25));
  put(top[0]!, belt[0]!, outer[0]!, amber(0.9));
  zig(outer.slice(0, 3), [outer[0]!, belt[0]!], amber(0.9));
  zig(outer.slice(-3), [belt.at(-1)!, outer.at(-1)!], amber(0.9));
  put(top.at(-1)!, belt.at(-1)!, outer.at(-1)!, amber(0.9));
  // The lid: from the lip up to the back of the shell, with a brow over it, so that nobody looks into it from above.
  const brow = top.map(([x, y, z]): Vec3 => [x * 0.98, y + 3.2 - Math.abs(x) * 0.045, z - 1.6]);
  const back = top.map(([x]): Vec3 => [x * 0.955, 81.9 - Math.abs(x) * 0.07, 94]);
  strip(edge, top, brow, [0, 70, 80], () => near(blend(C.shell, C.warm, 0.3), 0.14));
  strip(edge, brow, back, [0, 40, 98], () => near(C.shell, 0.16, C.under, 0.5));
  // The belly, plate behind plate, each a little over the next.
  for (let d = 0; d < 4; d++) {
    for (let i = -PLATE; i < PLATE; i++) {
      const [a, b, c, e] = [bowl(d, i), bowl(d, i + 1), bowl(d + 1, i + 1), bowl(d + 1, i)];
      const drop = (p: Vec3, by: number): Vec3 => [p[0], p[1] - by * (1 - (Math.abs(p[0]) / 30) ** 2), p[2]];
      const look = amber(0.12 + d * 0.16);
      four(mesh, drop(a, d ? 2.6 : 0), drop(b, d ? 2.6 : 0), drop(mix3(b, c, 0.86), 1.4), drop(mix3(a, e, 0.86), 1.4), [0, 100, 40], look(), look());
      four(mesh, drop(mix3(a, e, 0.86), 1.4), drop(mix3(b, c, 0.86), 1.4), drop(c, 2.6), drop(e, 2.6), [0, 100, 40], near(C.cord, 0.14));
    }
  }
  return { soft: mesh, edge };
}
/** Two small jaws that are never quite still. */
function jaw(side: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const at = (x: number, y: number, z: number): Vec3 => [side * x, y, z];
  limb(mesh, [[at(9, 65, 103), 2.6, 1.6], [at(5.4, 61, 107), 3.2, 1.8], [at(2.2, 55, 107.6), 2.2, 1.4], [at(0.8, 51.5, 106), 0.4]], [1, 0, 0], 4, () => near(C.cord, 0.16, C.honey, 0.35));
  return mesh;
}

function eye(side: 1 | -1): { stalk: PaintMesh; light: PaintMesh } {
  const [stalk, light] = [new PaintMesh(), new PaintMesh()];
  const own = (p: Vec3): Vec3 => [side * p[0], p[1], p[2]];
  const on = (k: number): Vec3 => own(mix3(EYE, BULB, k));
  limb(stalk, [[on(-0.2), 3.4], [on(0.2), 2.6], [on(0.62), 2.3], [on(0.76), 2.9]], [1, 0, 0], 6, (n) => near(blend(C.honey, C.warm, n[1] < 0 ? 0 : 0.5), 0.12));
  const b = own(BULB);
  const up = (y: number): Vec3 => [b[0] + side * y * 0.12, b[1] + y, b[2] + y * 0.1];
  limb(stalk, [[up(-6), 1.6], [up(-3.6), 3.2, 3.5], [up(1), 3.6, 3.9], [up(4.4), 2.8, 3.1], [up(6), 1]], [1, 0, 0], 7, (n) => near(blend(C.wine, C.under, n[1] > 0.2 || n[2] < 0 ? 0.75 : 0.25), 0.14));
  // The eye itself, wherever one stands in front of it.
  limb(light, [[[b[0], b[1] - 3.2, b[2] + 3], 0.8], [[b[0], b[1] - 0.6, b[2] + 3.5], 2.5, 1.3], [[b[0], b[1] + 2.6, b[2] + 3], 0.7]], [1, 0, 0], 6, () => near(C.ember, 0.1, C.core, 0.4));
  return { stalk, light };
}

// ---------- Legs ----------

function legParts(leg: Leg): Part[] {
  const [hip, knee, ankle, tip] = (["hip", "knee", "ankle", "tip"] as const).map((joint) => inCm(leg, joint)) as [Vec3, Vec3, Vec3, Vec3];
  const big = leg[0] === "F" ? 1.08 : leg[0] === "M" ? 1 : 0.94;
  const [thigh, shin, claw] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const flat = norm([knee[2] - hip[2], 0, hip[0] - knee[0]]);
  const knots = (a: Vec3, b: Vec3, rows: readonly (readonly [k: number, half: number, deep: number])[]): Knot[] => rows.map(([k, half, deep]) => [mix3(a, b, k), half * big, deep * big]);
  limb(thigh, knots(hip, knee, [[-0.05, 4.6, 5], [0.12, 5.4, 6.4], [0.5, 5.6, 7.4], [0.86, 5.6, 6.8], [1.03, 4.2, 4.8]]), flat, 5, chitin(), { turn: 0.94 });
  // The knee is a lump of its own that covers the bend.
  limb(shin, knots(knee, ankle, [[-0.12, 3.2, 3.2], [-0.04, 5.6, 5.8], [0.09, 6.3, 6.8], [0.17, 5.4, 6.2]]), flat, 6, chitin(0.12));
  limb(shin, knots(knee, ankle, [[0.12, 5.2, 6.2], [0.42, 5.8, 7], [0.8, 4.3, 5], [0.93, 4.9, 5.4], [1.04, 3.4, 3.8]]), flat, 5, chitin(), { turn: 0.94 });
  limb(claw, knots(ankle, tip, [[-0.1, 2.6, 2.8], [0.04, 3.9, 4.3], [0.4, 3, 3.5], [0.75, 1.7, 2], [1, 0.25, 0.25]]), flat, 5, (n, at) => {
    const own = chitin(-0.06)(n, at);
    return at[1] < 8 ? near(blend(own.color, C.under, 0.6), 0.1) : own;
  }, { turn: 0.94 });
  return [{ bone: `thigh${leg}`, mesh: thigh }, { bone: `shin${leg}`, mesh: shin }, { bone: `tip${leg}`, mesh: claw }];
}

// ---------- Claws ----------

type Outline = readonly (readonly [side: number, up: number])[];
const HANDS: Readonly<Record<Side, { palm: Outline; thumb: Outline; heart: readonly [number, number]; thick: number; from: number }>> = {
  R: {
    palm: [[-71.8, 44.3], [-69, 53], [-66, 60], [-56, 68], [-42.7, 69], [-30, 63.6], [-19, 56], [-24, 44], [-24, 32], [-19.6, 26.6], [-16, 25], [-14, 19.6], [-9, 20.6], [-7, 14.6], [-1.4, 14.8], [0, 10.6], [4.9, 8], [-3, 3], [-10, 1.5], [-21.6, 1.5], [-33, 5], [-45, 11.3], [-58, 21], [-69, 30]],
    thumb: [[-29, 54], [-19, 54.6], [-10, 49], [-3, 43], [3.6, 34], [7.4, 28.5], [9.5, 20.6], [6.2, 9.5], [3.6, 14.4], [1.4, 15.4], [0.4, 20], [-4, 20.6], [-5.4, 25.4], [-11, 26], [-19, 31], [-28, 36]],
    heart: [-46, 40], thick: 13.5, from: -58,
  },
  L: {
    palm: [[39, 63], [49.6, 65], [57, 53.5], [58.3, 41.7], [53.5, 29.8], [48, 21], [44, 16.5], [36.4, 9.8], [30, 9.6], [33.4, 14], [36.4, 15.4], [36, 19], [39, 21], [38.6, 25], [41.5, 30], [37, 38], [35, 48], [35.6, 57]],
    thumb: [[44.6, 34], [42, 41.4], [37.7, 41], [31, 35], [27, 30], [24.7, 22], [26.4, 15.3], [28.6, 20], [31, 20.6], [31.4, 24.4], [34.6, 25.6], [36, 29.4]],
    heart: [47, 46], thick: 7.6, from: 54,
  },
};
/** How far ahead a hand lies: its tip is further than its wrist. */
const ahead = (side: Side, x: number, y: number): number => (side === "R" ? 101 + (x + 58) * 0.24 + (60 - y) * 0.12 : 89 + (54 - x) * 0.38 + (62 - y) * 0.24);

/** A flat outline blown up to a claw: its edge in the middle, a round shoulder on both sides, and a ridge. */
function pillow(mesh: PaintMesh, side: Side, outline: Outline, spine: (x: number, y: number) => readonly [number, number], thick: (x: number, y: number) => number, look: (n: Vec3, at: Vec3) => Look): void {
  const place = (x: number, y: number, out: number): Vec3 => [x, y, ahead(side, x, y) + out];
  const list = [...outline];
  const round = list.reduce((sum, [x, y], i) => sum + x * list[(i + 1) % list.length]![1] - y * list[(i + 1) % list.length]![0], 0) > 0 ? 1 : -1;
  for (const way of [1, -1] as const) {
    const edge = list.map(([x, y]) => place(x, y, 0));
    const shoulder = list.map(([x, y]) => {
      const [sx, sy] = spine(x, y);
      return place(x + (sx - x) * 0.3, y + (sy - y) * 0.3, way * thick(x, y) * 0.74);
    });
    const ridge = list.map(([x, y]) => {
      const [sx, sy] = spine(x, y);
      return place(x + (sx - x) * 0.72, y + (sy - y) * 0.72, way * thick(sx, sy));
    });
    // A little past the spine, so that what comes from both edges overlaps there and leaves no slit where the spine bends.
    const top = list.map(([x, y]) => {
      const [sx, sy] = spine(x, y);
      const far = Math.hypot(sx - x, sy - y) || 1;
      return place(sx + ((sx - x) / far) * 0.8, sy + ((sy - y) / far) * 0.8, way * thick(sx, sy) * 1.04);
    });
    // Which way a facet looks follows from the outline: between two teeth no place inside could tell.
    const face = (a: Vec3, b: Vec3, c: Vec3): void => {
      const at: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const [sx, sy] = spine(at[0], at[1]);
      const inside = place(sx, sy, 0);
      const n = norm([at[0] - inside[0], at[1] - inside[1], at[2] - inside[2]]);
      const [p, q] = round * way > 0 ? [b, c] : [c, b];
      facet(mesh, cm(a), cm(p), cm(q), look(n, at));
    };
    for (let i = 0; i < list.length; i++) {
      const j = (i + 1) % list.length;
      for (const [p, q] of [[edge, shoulder], [shoulder, ridge], [ridge, top]] as const) {
        face(p[i]!, p[j]!, q[j]!);
        face(p[i]!, q[j]!, q[i]!);
      }
    }
  }
}

function clawParts(side: Side): Part[] {
  const { palm, thumb, heart, thick } = HANDS[side];
  const { shoulder, elbow, wrist } = ARM[side];
  const big = side === "R";
  const [arm, fore, hand, finger] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const k = big ? 1 : 0.76;
  limb(arm, [[mix3(shoulder, elbow, -0.1), 7 * k, 8 * k], [mix3(shoulder, elbow, 0.25), 8.4 * k, 10 * k], [mix3(shoulder, elbow, 0.75), 9.4 * k, 11 * k], [mix3(shoulder, elbow, 1.06), 7 * k, 8.4 * k]], [0, 1, 0], 6, chitin());
  limb(fore, [[mix3(elbow, wrist, -0.3), 6 * k], [mix3(elbow, wrist, -0.08), 10.4 * k, 11.4 * k], [mix3(elbow, wrist, 0.45), 11 * k, 12.4 * k], [mix3(elbow, wrist, 0.86), 9 * k, 10.4 * k], [mix3(elbow, wrist, 1.12), 6.6 * k, 7.6 * k]], [0, 1, 0], 6, chitin(0.06));
  // A finger is thickest along its own middle and thins towards its tip.
  const tip = ARM[side].tip;
  const lower = big ? [[-26, 18], [-10, 9], [2, 8.4]] as const : [[47, 24], [39, 16], [32, 11]] as const;
  const upper = big ? [[-22, 45], [-8, 36], [2, 26], [5.6, 14]] as const : [[41, 36], [32, 29], [27.6, 22], [26.8, 18]] as const;
  const nearest = (line: readonly (readonly [number, number])[], x: number, y: number): readonly [number, number] => {
    let [best, least]: [readonly [number, number], number] = [line[0]!, Infinity];
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const s = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      const at = [a[0] + dx * s, a[1] + dy * s] as const;
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far < least) [best, least] = [at, far];
    }
    return best;
  };
  const thin = (x: number, y: number): number => Math.max(0.12, Math.min(1, Math.hypot(x - tip[0], y - tip[1]) / (big ? 58 : 34)));
  const dark = (n: Vec3, at: Vec3): Look => {
    const near_ = Math.max(0, 1 - Math.hypot(at[0] - tip[0], at[1] - tip[1]) / (big ? 34 : 18));
    return near(blend(chitin(big ? 0.12 : 0.08)(n, at).color, C.dark, near_ * 0.62), 0.08);
  };
  pillow(hand, side, palm, (x, y) => nearest([heart, ...lower], x, y), (x, y) => thick * thin(x, y) ** 0.8, dark);
  pillow(finger, side, thumb, (x, y) => nearest(upper, x, y), (x, y) => thick * 0.72 * Math.max(0.16, thin(x, y)) ** 0.8, dark);
  if (big) {
    // Knobs on its back, worn bright.
    for (const [x, y, r] of [[-60, 59, 2.6], [-52, 61, 3], [-43, 62, 2.6], [-34, 58, 2.4], [-61, 50, 2.8], [-52, 52, 3.2], [-43, 53, 2.8], [-34, 49.6, 2.6], [-63, 41, 2.6], [-54, 43, 2.8], [-45, 45, 2.6], [-58, 33, 2.4], [-49, 34, 2.4], [-38, 41, 2.2]] as const) {
      const [sx, sy] = nearest([heart, ...lower], x, y);
      const deep = Math.min(1, Math.hypot(x - sx, y - sy) / 22);
      const out = thick * (1.02 - 0.34 * deep * deep);
      const at = (a: number, q: number, up: number): Vec3 => [x + Math.cos(a) * q, y + Math.sin(a) * q, ahead(side, x, y) + out + up];
      for (let i = 0; i < 5; i++) tri(hand, at(i * 1.257, r, -1.4), at((i + 1) * 1.257, r, -1.4), at(0, 0, 2), [x, y, 60], near(C.knob, 0.16, C.worn, 0.5));
    }
  }
  return [{ bone: `arm${side}`, mesh: arm }, { bone: `fore${side}`, mesh: fore }, { bone: `hand${side}`, mesh: hand }, { bone: `thumb${side}`, mesh: finger }];
}

export function crabParts(): Part[] {
  const { car, bonnet, bumper, lights } = carParts();
  const [left, right, face] = [eye(1), eye(-1), theFace()];
  return [
    { bone: "car", mesh: car }, { bone: "bonnet", mesh: bonnet }, { bone: "bumper", mesh: bumper }, { bone: "car", lit: "threat", mesh: lights },
    { bone: "body", mesh: theBody() }, { bone: "face", lit: "weak", mesh: face.soft }, { bone: "face", mesh: face.edge }, { bone: "jawL", mesh: jaw(1) }, { bone: "jawR", mesh: jaw(-1) },
    { bone: "eyeL", mesh: left.stalk }, { bone: "eyeL", lit: "threat", mesh: left.light }, { bone: "eyeR", mesh: right.stalk }, { bone: "eyeR", lit: "threat", mesh: right.light },
    ...clawParts("R"), ...clawParts("L"), ...LEGS.flatMap(legParts),
  ];
}
