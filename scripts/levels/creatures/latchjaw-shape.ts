import { type Look, type PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { barrel, bronze, HOLE, iron, keyhole, keyOf, nail, pit, plate, strap, toned, tones } from "./latchjaw-iron";
import { piece } from "./opera-chamber";
import { SIDES, TURN } from "./terror-kit";

/** The woodwork and the iron of Latch-Jaw: a frame, one door of four planks that leaves a gap beside its free edge, a lock and its key. */

export const HIGH = 2.2;
/** Half the frame outside and inside, and its front and back. */
export const [OUT, IN, FRONT, BACK] = [0.766, 0.597, 0.17, -0.17] as const;
const LINTEL = 2.036;
/** Where the free edge of the door is, and the pins it hangs on. What reaches out of it does so between that edge and the post. */
export const EDGE = 0.28;
/** So far the frame stands to the side of the middle, for the key to be there. */
export const ASIDE = 0.11;
export const HINGE: Vec3 = [-IN, 1, 0.165];
/** Its posts are worn aslant by all the walking: `x` from the middle they end so high. Only their outer edges stand on the floor. */
const worn = (x: number): number => 0.024 * Math.min(1, (OUT - Math.abs(x)) / (OUT - IN));
/** What it stands on: the corners of both posts, for whoever sets it down. */
export const FEET: readonly Vec3[] = SIDES.flatMap((s) => [[0.63, FRONT], [0.748, FRONT], [OUT, 0.152], [OUT, BACK], [IN, BACK]].map(([x, z]): Vec3 => [s * x!, worn(x!), z!]));

/** Each from dark to light, read off the reference. */
const oak = tones("#2c1b0e", "#4d331d", "#63442a", "#75512f", "#93693f");
const jamb = tones("#1b140d", "#30261b", "#413324", "#523f2b", "#6b543a");

/** Leads (along the grain, across it, out of the board) to where the board is. */
type Way = (along: number, across: number, out: number) => Vec3;
const upright: Way = (along, across, out) => [across, along, out];
const lying: Way = (along, across, out) => [-along, across, out];
/** The same board seen from behind. */
const behind = (way: Way): Way => (along, across, out) => way(along, -across, -out);

interface Board {
  /** Its two edges across the grain, and its back and front. */
  a: number;
  b: number;
  back: number;
  front: number;
  /** Where it ends, `u` across from 0 to 1. */
  low: (u: number) => number;
  high: (u: number) => number;
  /** Where along it, 0 to 1, it has points of its own. */
  rows: readonly number[];
  wood: readonly Look[];
  tone: number;
  /** The shade of its edge at `b`, where that is seen. */
  side?: number;
  seed: number;
  bevel?: readonly [number, number];
  /** How far its edges wander. */
  warp?: number;
  streaks: number;
  splits?: readonly (readonly [u: number, long: number, top: boolean])[];
}
/** Lighter and darker places that run into one another, long along the grain. */
const mottled = (seed: number) => (x: number, y: number, z: number): number => 1 + 0.2 * Math.sin(x * 31 + y * 5.3 + z * 23 + seed * 1.9) + 0.14 * Math.sin(y * 12.7 - x * 17 + seed * 4.7);
/** A sawn board: warped edges, a worn bevel, and grain, splits and shakes painted along it as slivers. */
function board(mesh: PaintMesh, way: Way, { a, b, back, front, low, high, rows, wood, tone, side: sawn = 1, seed, bevel = [0.017, 0.017], warp = 0.004, streaks, splits = [] }: Board): void {
  const dice = random(seed);
  const middle = lerp(a, b, 0.42 + 0.16 * dice());
  const [bow, first] = [0.004, mesh.data.length];
  const wander = rows.map(() => [dice() - 0.5, dice() - 0.5, dice()] as const);
  loft(mesh, rows.map((v, r) => {
    const [l, m, n] = wander[r]!;
    const [p, q] = [a + l * 2 * warp, b + m * 2 * warp];
    return ([[p + bevel[0], front], [middle, front + bow], [q - bevel[1], front], [q, front - bevel[1] * 1.1], [q, back], [p, back], [p, front - bevel[0] * 1.1]] as const).map(([x, z]) => {
      const u = (x - a) / (b - a);
      return way(lerp(low(u), high(u), v), x, z - (z > 0 ? 0.003 * n : 0));
    });
  }), (_, side) => wood[Math.min(4, Math.max(0, side === 2 || side === 6 ? tone + 1 : side === 3 ? sawn : side > 2 ? 1 : tone))]!);
  toned(mesh, first, mottled(seed));
  const lies = (x: number): number => front + bow * Math.max(0, 1 - Math.abs(x - middle) / ((b - a) / 2 - 0.017)) + 0.0045;
  const at = (x: number, along: number): Vec3 => way(along, x, lies(x));
  /** One long thin lozenge, widest where `fat` says. */
  const sliver = (x: number, from: number, to: number, wide: number, lean: number, fat: number, look: Look): void => {
    const k = lerp(from, to, fat);
    const [p, q, r, s] = [at(x - lean, from), at(x + wide, k), at(x + lean, to), at(x - wide, k)];
    facet(mesh, p, q, r, look);
    facet(mesh, p, r, s, look);
  };
  const room = (b - a) / 2 - 0.024;
  const centre = (a + b) / 2;
  for (let i = 0; i < streaks; i++) {
    const x = centre + room * (((i * 0.618 + dice() * 0.3) % 1) * 2 - 1);
    const u = (x - a) / (b - a);
    const [bottom, top] = [low(u) + 0.02, high(u) - 0.02];
    const dark = i % 6 === 0;
    const long = (dark ? 0.2 : 0.14 + 0.36 * dice() ** 1.3) * Math.min(1, (top - bottom) / 1.2);
    const from = bottom + (top - bottom - long) * dice();
    sliver(x, from, from + long, dark ? 0.0028 : 0.003 + 0.009 * dice(), 0.006 * (dice() - 0.5), 0.25 + 0.5 * dice(), wood[dark ? 0 : i % 2 ? Math.max(0, tone - 1) : Math.min(4, tone + 1)]!);
  }
  for (const [u, long, top] of splits) {
    const x = lerp(a, b, u);
    const [from, wide] = [top ? high(u) : low(u), 0.0075];
    const tip = top ? from - long : from + long;
    const corners = [at(x - wide, from + (top ? 0.001 : -0.001)), at(x + wide, from + (top ? 0.001 : -0.001)), at(x + wide * 0.3, lerp(from, tip, 0.55)), at(x + wide * 0.8, tip), at(x - wide * 0.6, lerp(from, tip, 0.5))];
    for (let i = 1; i < 4; i++) facet(mesh, corners[0]!, corners[top ? i + 1 : i]!, corners[top ? i : i + 1]!, pit);
  }
}
/** Where a branch once was. */
function knot(mesh: PaintMesh, [x, y, z]: Vec3, r: number, wood: readonly Look[]): void {
  const oval = (k: number, dx: number): Vec3[] => Array.from({ length: 7 }, (_, i) => [x + dx + Math.sin((i / 7) * TURN) * r * k * 0.62, y - Math.cos((i / 7) * TURN) * r * k * 1.25, z + 0.003 * (1.6 - k)]);
  const rings = [oval(1, 0), oval(0.62, 0.001)];
  rings.forEach((line, n) => { for (let i = 1; i < 6; i++) facet(mesh, line[0]!, line[i]!, line[i + 1]!, wood[n ? 0 : 1]!); });
}

/** Firelight of the key on what is near it, baked into the colours. */
const lit = (much: number) => (x: number, y: number, z: number): Vec3 => {
  const k = z < 0.12 ? 0 : much * Math.exp(-((Math.hypot((x + 0.03) * 1.15, y - 1.08) / 0.25) ** 2));
  return [1 + 2.4 * k, 1 + 1.45 * k, 1 + 0.25 * k];
};

function frameOf(mesh: PaintMesh): void {
  const inside = (u: number): number => LINTEL + u * (HIGH - LINTEL);
  const rows = [0, 0.12, 0.34, 0.58, 0.82, 1];
  const post = { back: BACK, front: FRONT, wood: jamb, tone: 2, rows, warp: 0.004, streaks: 20 };
  board(mesh, upright, { ...post, a: IN, b: OUT, low: (u) => worn(lerp(IN, OUT, u)), high: inside, seed: 31, bevel: [0.036, 0.018], splits: [[0.45, 0.31, false], [0.7, 0.16, false]] });
  board(mesh, upright, { ...post, a: -OUT, b: -IN, low: (u) => worn(lerp(OUT, IN, u)), high: (u) => inside(1 - u), seed: 47, bevel: [0.018, 0.036], splits: [[0.55, 0.24, false]] });
  board(mesh, lying, { ...post, a: LINTEL, b: HIGH, low: (u) => -IN - u * (OUT - IN), high: (u) => IN + u * (OUT - IN), rows: [0, 0.14, 0.33, 0.52, 0.7, 0.86, 1], seed: 53, bevel: [0.036, 0.018], streaks: 14, splits: [] });
  // The joints at its two upper corners, and the hole itself.
  for (const s of SIDES) {
    const [p, q] = [[s * (IN + 0.03), LINTEL + 0.028], [s * (OUT - 0.014), HIGH - 0.014]] as const;
    const [a, b, c, d] = [[p[0], p[1] - 0.004], [q[0], q[1] - 0.004], [q[0], q[1] + 0.004], [p[0], p[1] + 0.004]].map(([x, y]): Vec3 => [x!, y!, FRONT + 0.006]);
    for (const [i, j, k] of [[a!, b!, c!], [a!, c!, d!]] as const) if (s > 0) facet(mesh, i, j, k, pit); else facet(mesh, i, k, j, pit);
  }
  mesh.box(0, 0, -0.12, IN * 2, LINTEL, 0.02, pit, "ewtb");
  mesh.box(0, 0.004, -0.045, IN * 2, 0.026, 0.21, jamb[1]!, "new");
  // Its back: rough boards on two ledges.
  const back = behind(upright);
  for (let i = 0; i < 5; i++) board(mesh, back, { a: (i - 2.5) * 0.238 + 0.004, b: (i - 1.5) * 0.238 - 0.004, back: 0.125, front: 0.15, low: () => 0.004 + 0.012 * (i % 2), high: () => LINTEL - 0.006 * (i % 3), rows: [0, 1], wood: jamb, tone: 1 + (i % 2), seed: 60 + i, bevel: [0.008, 0.008], streaks: 5 });
  for (const [y, seed] of [[0.4, 71], [1.68, 72]] as const) board(mesh, (along, across, out) => [along, across, -out], { a: y - 0.07, b: y + 0.07, back: 0.15, front: 0.185, low: () => -0.68, high: () => 0.68, rows: [0, 0.5, 1], wood: jamb, tone: 2, seed, streaks: 5 });
}

function doorOf(mesh: PaintMesh): void {
  const edges = [-IN + 0.004, -0.372, -0.151, 0.058, EDGE];
  const rows = [0, 0.07, 0.2, 0.34, 0.43, 0.49, 0.55, 0.62, 0.75, 0.9, 1];
  const [lows, tops] = [[0.036, 0.048, 0.034, 0.044], [2.012, 2.024, 2.004, 2.018]];
  for (let i = 0; i < 4; i++) {
    const from = mesh.data.length;
    const [low, top] = [lows[i]!, tops[i]!];
    board(mesh, upright, {
      a: edges[i]! + 0.0045, b: edges[i + 1]! - 0.0045, back: 0.06, front: 0.148 + 0.007 * ((i * 3) % 4) / 3, rows, wood: oak, tone: 2 + (i === 1 ? 1 : 0), side: i === 3 ? 4 : 1, seed: 11 + i, warp: 0.005, streaks: 27,
      low: (u) => low + 0.012 * Math.abs(Math.sin(u * 5 + i * 2)), high: (u) => top - 0.014 * Math.abs(Math.sin(u * 4 + i)),
      splits: ([[[0.3, 0.13, false], [0.62, 0.3, true]], [[0.7, 0.25, false]], [[0.32, 0.36, false], [0.5, 0.12, true]], [[0.55, 0.27, false], [0.28, 0.21, true]]] as const)[i]!,
    });
    if (i === 1) knot(mesh, [-0.27, 1.46, 0.158], 0.03, oak);
    if (i === 3) knot(mesh, [0.2, 0.72, 0.158], 0.025, oak);
    if (i === 0) knot(mesh, [-0.5, 0.86, 0.154], 0.021, oak);
    toned(mesh, from, lit(1));
  }
  // The joints between the planks are dark: without these strips the moon would catch their sides.
  for (const x of edges.slice(1, 4)) for (const z of [0.138, 0.07]) {
    const [a, b, c, d]: Vec3[] = [[x - 0.0075, 0.05, z], [x + 0.0075, 0.05, z], [x + 0.0075, 1.99, z], [x - 0.0075, 1.99, z]];
    for (const [i, j, k] of [[a, b, c], [a, c, d]] as const) if (z > 0.1) facet(mesh, i!, j!, k!, pit); else facet(mesh, i!, k!, j!, pit);
  }
  // Inside: two ledges, a brace, and the marks of nails that wanted out.
  const inside = behind(upright);
  const across: Way = (along, a, out) => [along, a, -out];
  for (const [y, seed] of [[0.416, 81], [1.71, 82]] as const) board(mesh, across, { a: y - 0.065, b: y + 0.065, back: -0.062, front: -0.03, low: () => -0.55, high: () => 0.24, rows: [0, 0.5, 1], wood: oak, tone: 2, seed, streaks: 6, bevel: [0.01, 0.01] });
  board(mesh, (along, a, out) => [-0.155 + along * 0.569 + a * 0.822, 1.063 - along * 0.822 + a * 0.569, -out], { a: -0.05, b: 0.05, back: -0.062, front: -0.034, low: () => -0.62, high: () => 0.62, rows: [0, 1], wood: oak, tone: 1, seed: 83, streaks: 4, bevel: [0.008, 0.008] });
  for (let i = 0; i < 12; i++) {
    const [x, y] = [0.17 - 0.026 * (i % 4) - 0.2 * Math.floor(i / 4) * 0.9, 1.5 - 0.23 * Math.floor(i / 4) + 0.02 * (i % 3)];
    const [p, q, r, s] = [inside(y - 0.17, -x + 0.02, -0.0575), inside(y - 0.06, -x + 0.013, -0.0575), inside(y, -x, -0.0575), inside(y - 0.07, -x + 0.005, -0.0575)];
    facet(mesh, p, q, r, oak[4]!);
    facet(mesh, p, r, s, oak[4]!);
  }
}

function ironOf(door: PaintMesh, frame: PaintMesh): void {
  for (const [y, seed] of [[1.71, 91], [0.416, 95]] as const) {
    strap(door, y, [[-0.572, 0.043], [-0.46, 0.047], [-0.33, 0.044], [-0.2, 0.042], [-0.07, 0.04], [0.05, 0.036], [0.112, 0.034], [0.124, 0.059], [0.178, 0.034], [0.232, 0.004]], 0.156, 0.02, seed);
    for (const x of [-0.5, -0.31, -0.06, 0.14]) nail(door, [x, y + 0.003, 0.176], 0.018);
    plate(frame, [-0.688, y, FRONT + 0.003], 0.05, 0.123, 0.02, iron, seed + 1);
    for (const k of [-0.085, 0.085]) nail(frame, [-0.69, y + k, FRONT + 0.022], 0.017);
    barrel(frame, [-IN - 0.006, y, FRONT + 0.02], 0.026, 0.115);
  }
  const from = door.data.length;
  plate(door, [HOLE[0], HOLE[1], 0.156], 0.092, 0.162, 0.02, bronze, 101, 0.004);
  for (const sx of SIDES) for (const sy of SIDES) nail(door, [HOLE[0] + sx * 0.066, HOLE[1] + sy * 0.134, 0.174], 0.017, bronze);
  toned(door, from, lit(0.45));
  keyhole(door, 0.179);
}
export function doorParts(): Part[] {
  const list: Part[] = [];
  const [frame, door] = [piece(list, "frame"), piece(list, "leaf")];
  frameOf(frame);
  doorOf(door);
  ironOf(door, frame);
  // The case of the lock hangs on an iron arm in the hole. It is let into the door, and stays when that is flung wide.
  const lock = piece(list, "lock");
  strap(lock, HOLE[1], [[-IN, 0.03], [-0.3, 0.026], [0.08, 0.03]], -0.01, 0.025, 111);
  plate(lock, [HOLE[0] - 0.012, HOLE[1], -0.01], 0.105, 0.145, 0.152, iron, 112);
  for (const sx of SIDES) for (const sy of SIDES) nail(lock, [HOLE[0] - 0.012 + sx * 0.08, HOLE[1] + sy * 0.118, 0.14], 0.015, bronze);
  keyhole(lock, 0.143);
  keyOf(piece(list, "key", "weak"));
  // So thin a ring would be all outline.
  list[list.length - 1]!.thick = 0.6;
  return list;
}
