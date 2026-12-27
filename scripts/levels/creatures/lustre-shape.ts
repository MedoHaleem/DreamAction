import { ARMS, GEM, HUB } from "../../../src/levels/foes/lustre";
import { norm, PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part, ring } from "../../arena/creatures/rig";
import { knob, mix, paint, T, TURN, tube } from "./terror-kit";

/** The Lustre as it is modelled: hanging upright, zero at the lowest tips of its arms, one arm to each side and two before and behind it. */

export const C = {
  brass: paint("#8c6a2c"), brassLight: paint("#b8924a"), brassDark: paint("#5c4726"), patina: paint("#5c6442"),
  wax: paint("#ece0c4"), waxShade: paint("#cbb98f"), wick: paint("#2c2422"), flame: { ...paint("#fff2cf"), glow: 1.15 },
  crystal: { ...paint("#dfeaf4"), glow: 0.34 }, crystalLight: { ...paint("#ffffff"), glow: 0.62 }, crystalShade: { ...paint("#8fb0d0"), glow: 0.12 },
  bead: { ...paint("#d9dcdc"), glow: 0.08 }, beadShade: paint("#a3a5a8"), amber: T.amber,
} as const;

/** Out from its middle, and up. */
type Flat = readonly [out: number, up: number];
const [SHOULDER, ELBOW, KNEE, WRIST, POINT]: readonly [Flat, Flat, Flat, Flat, Flat] = [[0.22, 1.21], [0.7, 1.7], [1.18, 1.44], [1.355, 0.9], [1.36, 0.58]];
/** How far each arm is let down from its shoulder as it is modelled: those before and behind it stand, those beside it are held up. */
export const LOWERED: readonly number[] = ARMS.map((_, i) => (i % 3 === 1 ? 0 : 0.6));

/** Where a point of the arm `i` is, let down by `by`. */
function on(i: number, [out, up]: Flat, beside = 0, by = LOWERED[i]!): Vec3 {
  const [r, y] = [out - SHOULDER[0], up - SHOULDER[1]];
  const [c, s] = [Math.cos(by), Math.sin(by)];
  const far = SHOULDER[0] + r * c + y * s;
  const [sin, cos] = [Math.sin(ARMS[i]!), Math.cos(ARMS[i]!)];
  return [far * sin + beside * cos, SHOULDER[1] + y * c - r * s, far * cos - beside * sin];
}
/** The joints of an arm as the pictures show it at the side. */
export const FLAT = { shoulder: SHOULDER, elbow: ELBOW, point: POINT } as const;

const HOOK: Vec3 = [0, 0.76, 0];
export const BONES: readonly Bone[] = [
  { name: "body", at: [0, HUB, 0] },
  { name: "flames", parent: "body", at: [0, 1.5, 0] },
  { name: "gem", parent: "body", at: HOOK },
  { name: "beads", parent: "body", at: [0, 0.94, 0] },
  ...ARMS.flatMap((_, i): Bone[] => [
    { name: `arm${i}`, parent: "body", at: on(i, SHOULDER) }, { name: `fore${i}`, parent: `arm${i}`, at: on(i, ELBOW) },
    { name: `shin${i}`, parent: `fore${i}`, at: on(i, KNEE) }, { name: `drop${i}`, parent: `shin${i}`, at: on(i, WRIST) },
  ]),
];

function hub(mesh: PaintMesh): void {
  // Hammered in twelve faces, green where nobody has polished it.
  const rows: readonly (readonly [number, number])[] = [
    [0.05, 0.795], [0.165, 0.832], [0.24, 0.9], [0.295, 0.918], [0.298, 0.972], [0.25, 0.99], [0.243, 1.14], [0.25, 1.285], [0.302, 1.305], [0.306, 1.38], [0.27, 1.392],
  ];
  const patches = random(5);
  const green = Array.from({ length: 12 }, () => patches());
  loft(mesh, rows.map(([r, y]) => ring([0, y, 0], r, r, 12)), (row, side) => {
    if (row === 3 || row === 8) return C.brassLight;
    if (row === 5 || row === 6) return green[side]! > 0.62 ? C.patina : green[(side + row) % 12]! > 0.3 ? C.brass : C.brassLight;
    return row < 2 ? C.brassDark : C.brass;
  });
  loft(mesh, [[0.004, 0.752], [0.052, 0.79]].map(([r, y]) => ring([0, y!, 0], r!, r!, 6)), C.brassLight, "none");
  // What its chain is hooked into.
  tube(mesh, [[0, 1.385, 0], [0, 1.52, 0]], [0.03, 0.02], C.brassDark, 6);
  mesh.wire(Array.from({ length: 9 }, (_, n): Vec3 => [Math.cos((n / 8) * TURN) * 0.05, 1.565 + Math.sin((n / 8) * TURN) * 0.05, 0]), 0.014, C.brassLight, 4);
}

/** Where its candles stand on the crown, how thick, and how far each has burned down. */
const CANDLES: readonly (readonly [heading: number, out: number, r: number, top: number])[] = [
  [0.1, 0.19, 0.05, 1.5], [0.95, 0.2, 0.045, 1.46], [1.75, 0.2, 0.052, 1.53], [2.55, 0.19, 0.042, 1.47], [3.3, 0.2, 0.052, 1.55], [4.1, 0.2, 0.044, 1.45], [4.85, 0.2, 0.052, 1.54], [5.6, 0.2, 0.043, 1.48],
];
function candles(wax: PaintMesh, flames: PaintMesh): void {
  CANDLES.forEach(([heading, out, r, top], i) => {
    const at: Vec3 = [Math.sin(heading) * out, 0, Math.cos(heading) * out];
    const slant = 0.012 * Math.sin(i * 2.4);
    loft(wax, [[1.385, r * 1.18], [1.42, r], [top - 0.02, r * 0.96], [top, r * 0.8]].map(([y, wide], n) => ring([at[0], y!, at[2]], wide!, wide!, 6, i).map(([x, up, z], k): Vec3 => [x, up + (n === 3 ? slant * (k - 2.5) : 0), z])), (row, side) => (row === 0 || (side + i) % 3 === 0 ? C.waxShade : C.wax), "last");
    // One run of wax down each, over the edge.
    const way: Vec3 = [Math.sin(heading + 0.4), 0, Math.cos(heading + 0.4)];
    tube(wax, [top - 0.015, top - 0.06, 1.4 - 0.03 * (i % 3)].map((y, n): Vec3 => [at[0] + way[0] * r * (0.85 + 0.12 * n), y, at[2] + way[2] * r * (0.85 + 0.12 * n)]), [0.012, 0.014, 0.009], C.wax, 4);
    tube(wax, [[at[0], top - 0.005, at[2]], [at[0] + 0.004, top + 0.022, at[2]]], [0.005, 0.004], C.wick, 3);
    loft(flames, [[0.008, 0.006], [0.036, 0.023], [0.072, 0.015], [0.125, 0.001]].map(([y, wide]) => ring([at[0], top + y!, at[2]], wide!, wide!, 4, i)), C.flame);
  });
}

function amber(mesh: PaintMesh, cap: PaintMesh): void {
  // A ball of eighty facets: the twenty of a die, each cut in four.
  const g = (1 + Math.sqrt(5)) / 2;
  const corners: Vec3[] = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as Vec3[]).map(norm);
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const;
  const r = 0.182;
  const out = (p: Vec3): Vec3 => [p[0] * r, GEM + p[1] * r, p[2] * r];
  const shades = [T.amber, paint("#ffa21c"), paint("#ffc24e"), paint("#f08a12")];
  faces.forEach(([a, b, c], i) => {
    const [p, q, s] = [corners[a]!, corners[b]!, corners[c]!];
    const [pq, qs, sp] = [norm(mix(p, q, 0.5)), norm(mix(q, s, 0.5)), norm(mix(s, p, 0.5))];
    ([[p, pq, sp], [pq, q, qs], [sp, qs, s], [pq, qs, sp]] as const).forEach((one, n) => facet(mesh, out(one[0]), out(one[1]), out(one[2]), shades[(i * 3 + n * (n + 1)) % 4]!));
  });
  knob(cap, [0, GEM + r + 0.006, 0], [0.035, 0.022, 0.035], C.brassLight, 6);
  for (const y of [0.612, 0.662, 0.71]) bead(cap, [0, y, 0], y === 0.662 ? 0.03 : 0.022);
  cap.wire([[0, GEM + r, 0], HOOK], 0.006, C.brassDark, 3);
}

/** Cut glass: a band of five facets between two blunt points. */
function bead(mesh: PaintMesh, at: Vec3, r: number): void {
  const [low, high] = [-0.38, 0.38].map((y) => ring([at[0], at[1] + y * r, at[2]], r, r, 5, at[0] * 9));
  const [top, foot]: Vec3[] = [[at[0], at[1] + r, at[2]], [at[0], at[1] - r, at[2]]];
  low!.forEach((p, i) => {
    const j = (i + 1) % 5;
    const [q, a, b] = [low![j]!, high![i]!, high![j]!];
    facet(mesh, a, b, top!, i % 2 ? C.bead : C.crystalLight);
    facet(mesh, q, p, foot!, C.beadShade);
    for (const [u, v, w] of [[p, q, b], [p, b, a]] as const) facet(mesh, u, v, w, i % 2 ? C.beadShade : C.bead);
  });
}
/** Beads on a string that hangs from one place to another, `sag` lower in the middle; larger ones towards its middle. */
function string(mesh: PaintMesh, from: Vec3, to: Vec3, sag: number, count: number): void {
  const at = (k: number): Vec3 => {
    const [x, y, z] = mix(from, to, k);
    return [x, y - sag * 4 * k * (1 - k), z];
  };
  for (let i = 0; i < count; i++) bead(mesh, at((i + 0.5) / count), 0.026 + 0.012 * Math.sin(((i + 0.5) / count) * Math.PI) + (i % 3 === 1 ? 0.007 : 0));
}

function arm(i: number): Part[] {
  const [upper, fore, shin, drop, beads] = [0, 1, 2, 3, 4].map(() => new PaintMesh());
  const line = (points: readonly Flat[]): Vec3[] => points.map((p) => on(i, p));
  const look = (light: number) => (_: number, side: number) => (side === light ? C.brassLight : side === (light + 3) % 7 ? C.brassDark : C.brass);
  tube(upper!, line([[0.21, 1.21], [0.3, 1.225], [0.43, 1.285], [0.545, 1.42], [0.635, 1.6], [0.685, 1.725]]), [0.054, 0.052, 0.05, 0.046, 0.045, 0.053], look(2), 7);
  tube(fore!, line([[0.64, 1.72], [0.7, 1.732], [0.79, 1.705], [0.98, 1.58], [1.14, 1.485], [1.2, 1.435]]), [0.038, 0.067, 0.066, 0.053, 0.046, 0.055], look(3), 7);
  tube(shin!, line([[1.165, 1.475], [1.215, 1.4], [1.29, 1.22], [1.335, 1.05], [1.35, 0.935]]), [0.048, 0.054, 0.046, 0.039, 0.032], look(3), 7);
  // The cup that holds the crystal.
  tube(shin!, line([[1.35, 0.945], [1.353, 0.92], [1.355, 0.885], [1.356, 0.87]]), [0.028, 0.048, 0.052, 0.03], C.brassLight, 7);
  tube(drop!, line([[1.356, 0.885], [1.357, 0.79], [1.358, 0.755], [1.36, 0.58]]), [0.026, 0.06, 0.058, 0.002], (_, side) => (side % 3 === 0 ? C.crystalLight : side % 3 === 1 ? C.crystal : C.crystalShade), 6);
  // One string from under its knee to the hub, and one along the hub to the next arm.
  const [from, to] = [on(i, [1.15, 1.4]), on(i, [0.27, 0.95], 0.05, 0)];
  string(beads!, from, to, 0.13, 13);
  const swag = new PaintMesh();
  const [a, b] = [ARMS[i]!, ARMS[(i + 1) % 6]!].map((h): Vec3 => [Math.sin(h) * 0.285, 0.93, Math.cos(h) * 0.285]);
  string(swag, a!, b!, 0.15, 7);
  const long = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
  const share = (p: Vec3): number => Math.min(1, Math.max(0, ((p[0] - to[0]) * (from[0] - to[0]) + (p[1] - to[1]) * (from[1] - to[1]) + (p[2] - to[2]) * (from[2] - to[2])) / (long * long)));
  return [
    { bone: `arm${i}`, mesh: upper! }, { bone: `fore${i}`, mesh: fore! }, { bone: `shin${i}`, mesh: shin! }, { bone: `drop${i}`, mesh: drop! },
    { bone: "body", mesh: beads!, bend: (p) => ({ bone: `fore${i}`, share: share(p) }) },
    { bone: "beads", mesh: swag },
  ];
}

export function lustreParts(): Part[] {
  const [body, flames, gem, cap] = [0, 1, 2, 3].map(() => new PaintMesh());
  hub(body!);
  candles(body!, flames!);
  amber(gem!, cap!);
  return [{ bone: "body", mesh: body! }, { bone: "flames", mesh: flames! }, { bone: "gem", mesh: cap! }, { bone: "gem", lit: "weak", mesh: gem! }, ...ARMS.flatMap((_, i) => arm(i))];
}

/** A crystal by itself, its point down at zero, as it falls. */
export function crystalMesh(): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, [[0, 0.002], [0.24, 0.09], [0.29, 0.092], [0.43, 0.036]].map(([y, r]) => ring([0, y!, 0], r!, r!, 6)), (_, side) => (side % 3 === 0 ? C.crystalLight : side % 3 === 1 ? C.crystal : C.crystalShade));
  return mesh;
}
/** One link of its chain, upright, its middle at zero. */
export const LINK = 0.17;
export function linkMesh(): PaintMesh {
  const mesh = new PaintMesh();
  mesh.wire(Array.from({ length: 9 }, (_, n): Vec3 => [Math.cos((n / 8) * TURN) * 0.042, Math.sin((n / 8) * TURN) * LINK * 0.62, 0]), 0.015, C.brass, 4);
  return mesh;
}
