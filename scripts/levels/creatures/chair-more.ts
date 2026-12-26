import { blend, cross, hex, type Look, norm, PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ball, cloud, dice, limb, type Paint, type Row, tone, WORLD } from "../../arena/creatures/marionette-forms";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { C, type Leg, LEGS, onLeg, tube } from "./chair-shape";

/** What the Empty Chair wears about its front ankles, and whoever sits in it, once paint has fallen on him. */

const FRONT = [["legL", "FL"], ["legR", "FR"]] as const satisfies readonly (readonly [string, Leg])[];
/** Where the sitter's weight rests. */
const LAP: Vec3 = [0, 2.08, -0.2];
/** The bindings bend with the ankle: one half of each hangs on the piece of the leg above it, the other on the one below. */
export const MORE_BONES: readonly Bone[] = [
  ...FRONT.flatMap(([piece, leg]): Bone[] => [
    { name: `piece-${piece}`, parent: `tip${leg}`, at: onLeg(leg, LEGS[leg].ankle) },
    { name: `piece-${piece}-up`, parent: `shin${leg}`, at: onLeg(leg, LEGS[leg].ankle) },
  ]),
  { name: "sitter", parent: "seat", at: LAP },
];

// ---------- The bindings ----------

const [BRIGHT, DULL]: readonly [Look, Look] = [{ color: C.amber, glow: 0.72 }, { color: scale(C.lead, 0.75), glow: 0.2 }];
/** A place on a leg between two of its rings, and how thick the leg is there. */
function along(leg: Leg, i: number): { at: Vec3; r: number } {
  const [a, b, k] = [Math.floor(i), Math.ceil(i), i % 1];
  const [p, q, line] = [onLeg(leg, a), onLeg(leg, b), LEGS[leg].line];
  return { at: [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)], r: lerp(line[a]![2], line[b]![2], k) };
}
/** One turn of cane round a leg: thick in front, and slanting, as whoever bound it drew it tight. */
function coil(mesh: PaintMesh, leg: Leg, i: number, thick: number, slant: number, dull: boolean): void {
  const { at, r } = along(leg, i);
  const [above, below] = [along(leg, i - 0.4).at, along(leg, i + 0.4).at];
  const up = norm([above[0] - below[0], above[1] - below[1], above[2] - below[2]]);
  const { side, front } = LEGS[leg];
  const out = norm(cross(up, norm([front, 0, -side])));
  const aside = cross(up, out);
  const [sides, round] = [11, 4];
  const rings = Array.from({ length: sides + 1 }, (_, n): Vec3[] => {
    const a = -(n / sides) * Math.PI * 2;
    const way = [0, 1, 2].map((k) => out[k]! * Math.cos(a) + aside[k]! * Math.sin(a)) as unknown as Vec3;
    return Array.from({ length: round }, (_v, m): Vec3 => {
      const b = ((m + 0.5) / round) * Math.PI * 2;
      const [far, high] = [r + thick * 0.55 + Math.cos(b) * thick, Math.sin(b) * thick * 0.95 + Math.sin(a) * slant];
      return [0, 1, 2].map((k) => at[k]! + way[k]! * far + up[k]! * high) as unknown as Vec3;
    });
  });
  loft(mesh, rings, (_, m) => (dull || m === 1 || m === 2 ? DULL : BRIGHT), "none");
}
function cuffs(): Part[] {
  return FRONT.flatMap(([piece, leg]): Part[] => {
    const [low, high] = [new PaintMesh(), new PaintMesh()];
    const { ankle } = LEGS[leg];
    [0.35, 0.8, 1.25, 1.7].forEach((off, n) => coil(low, leg, ankle + off * (leg === "FL" ? 1 : 0.86), 0.046 - n * 0.004, n % 2 ? 0.02 : -0.016, false));
    [0.1, 0.5, 0.92, 1.36].forEach((off, n) => coil(high, leg, ankle - off * (leg === "FL" ? 1.05 : 0.9), 0.048 - n * 0.003, n % 2 ? -0.018 : 0.02, false));
    // Its two ends stand off a knot, for whoever wants to pull at them.
    const { side, front } = LEGS[leg];
    const { at, r } = along(leg, ankle);
    const knot: Vec3 = [at[0] + side * (r + 0.05), at[1] + 0.02, at[2] + front * (r + 0.05)];
    ball(high, knot, 0.082, BRIGHT, 7, 5);
    for (const [dx, dy, dz] of [[0.16, 0.13, 0.05], [0.04, -0.17, 0.15]] as const) {
      const to: Vec3 = [knot[0] + dx * side, knot[1] + dy, knot[2] + dz * front];
      const middle: Vec3 = [(knot[0] + to[0]) / 2 + 0.02 * side, (knot[1] + to[1]) / 2 + 0.03, (knot[2] + to[2]) / 2];
      tube(high, [knot, middle, to], [0.028, 0.024, 0.008], norm([front, 0, -side]), () => BRIGHT, 5);
    }
    return [{ bone: `piece-${piece}`, mesh: low }, { bone: `piece-${piece}-up`, mesh: high }];
  });
}

// ---------- The sitter ----------

const [WET, DEEP, PALE] = [hex("#2f6fc4"), hex("#173d7c"), hex("#8fb9e6")];
/** Paint over nobody: it lies thick on whatever looks up, and lower down it runs out in tongues, with holes between them. */
function sitter(): Part {
  const mesh = new PaintMesh();
  const paint = (seed: number): Paint => (r, i) => ({ color: blend(dice(r, i, seed) > 0.72 ? blend(WET, PALE, 0.45) : WET, DEEP, dice(i, r, seed + 3) * 0.3) });
  const body: readonly Row[] = [[2.1, 0, -0.2, 0.3, 0.22], [2.3, 0, -0.24, 0.27, 0.2], [2.55, 0, -0.27, 0.25, 0.18], [2.8, 0, -0.29, 0.3, 0.2], [3.02, 0, -0.3, 0.37, 0.2], [3.16, 0, -0.3, 0.33, 0.17], [3.24, 0, -0.3, 0.12, 0.11], [3.34, 0, -0.29, 0.095, 0.1]];
  limb(mesh, WORLD, body, paint(3), { sides: 12, ends: "first" });
  // He looks down at his hands. He wore a hat.
  const head: readonly Row[] = [[3.3, 0, -0.2, 0.09, 0.09], [3.36, 0, -0.18, 0.14, 0.155], [3.47, 0, -0.18, 0.165, 0.185], [3.58, 0, -0.2, 0.172, 0.19], [3.66, 0, -0.21, 0.165, 0.18]];
  limb(mesh, WORLD, head, paint(7), { sides: 10, ends: "both" });
  limb(mesh, WORLD, [[3.63, 0, -0.18, 0.3, 0.32], [3.67, 0, -0.18, 0.31, 0.33], [3.69, 0, -0.19, 0.18, 0.19], [3.86, 0, -0.21, 0.16, 0.17], [3.9, 0, -0.21, 0.12, 0.13]], paint(11), { sides: 10, ends: "both" });
  for (const side of [1, -1]) {
    const flat: Vec3 = [1, 0, 0];
    tube(mesh, [[0.15 * side, 2.2, -0.16], [0.19 * side, 2.24, 0.2], [0.22 * side, 2.24, 0.6], [0.22 * side, 2.18, 0.76]], [0.16, 0.15, 0.125, 0.105], flat, paint(13 + side), 8);
    tube(mesh, [[0.22 * side, 2.22, 0.72], [0.23 * side, 1.9, 0.78], [0.23 * side, 1.6, 0.76], [0.23 * side, 1.42, 0.78]], [0.115, 0.105, 0.085, 0.06], flat, paint(17 + side), 8);
    tube(mesh, [[0.23 * side, 1.42, 0.74], [0.25 * side, 1.37, 0.92], [0.26 * side, 1.35, 1.08]], [0.075, 0.08, 0.05], [0, 1, 0], paint(19 + side), 6);
    tube(mesh, [[0.36 * side, 3.06, -0.3], [0.47 * side, 2.88, -0.27], [0.5 * side, 2.62, -0.16], [0.42 * side, 2.48, 0.12], [0.27 * side, 2.4, 0.42]], [0.105, 0.105, 0.085, 0.075, 0.06], norm([0.3 * side, 0.2, 1]), paint(23 + side), 7);
    ball(mesh, [0.22 * side, 2.41, 0.52], 0.085, paint(29 + side), 7, 5);
  }
  // Below the light it runs out: whole patches of him are not there.
  const { data } = tone(mesh, (p, c) => scale(c, lerp(0.62, 1.12, Math.min(1, Math.max(0, (p[1] - 1.4) / 2.2)))));
  const wet = new PaintMesh();
  for (let i = 0; i < data.length; i += 42) {
    const middle = [0, 1, 2].map((n) => (data[i + n]! + data[i + 14 + n]! + data[i + 28 + n]!) / 3) as unknown as Vec3;
    if (middle[1] < 3.3 && cloud(middle, 4.4, 5) < 0.12 + 0.1 * Math.min(1, Math.max(0, (3 - middle[1]) / 1.6))) continue;
    for (let k = i; k < i + 42; k++) wet.data.push(data[k]!);
  }
  // It drips off his knees, his elbows and the brim of his hat.
  for (const [x, y, z, long] of [[0.22, 2.1, 0.8, 0.5], [-0.24, 2.12, 0.78, 0.34], [0.5, 2.56, -0.14, 0.42], [-0.5, 2.56, -0.16, 0.6], [0.2, 3.62, 0.08, 0.28], [-0.12, 3.62, 0.13, 0.4], [0.25, 1.35, 0.98, 0.3]] as const) {
    const ring = [[0.022, 0], [-0.012, 0.02], [-0.012, -0.02]].map(([dx, dz]): Vec3 => [x + dx!, y, z + dz!]);
    ring.forEach((p, i) => facet(wet, ring[(i + 1) % 3]!, p, [x, y - long, z], { color: WET }));
  }
  return { bone: "sitter", mesh: wet };
}

/** The iron slide that holds the lamp under the slat of the seat; it comes out with it. */
function slide(): Part {
  const mesh = new PaintMesh();
  tube(mesh, [[0, 1.79, 0.03], [0, 1.79, -0.4], [0, 1.79, -0.74]], [0.034, 0.034, 0.03], [1, 0, 0], () => ({ color: C.lead }), 5);
  return { bone: "lamp", mesh };
}

export const moreParts = (): Part[] => [...cuffs(), slide(), sitter()];
