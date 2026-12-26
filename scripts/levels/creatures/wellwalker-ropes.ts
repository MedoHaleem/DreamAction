import { Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { mix, SIDES, TURN } from "./terror-kit";
import { facing, lashAt, lashNames, lay, LINKS, LIP, polar, type Trail, trailAt, trails, wayOf } from "./wellwalker-rig";

/** How its ropes lie, reach out, draw tight and strike. Points are in the creature's own metres, the floor at 0. */

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ---------- The six that drag it ----------

/** What a rope's end is doing: where it is, how it trails behind its own way through the air as a share of its length, and how far the rope between is bunched up. */
export interface End { to: Vec3; drags?: Vec3; bunch?: number; /** How deep below the floor all of it still is that will lie on it. */ under?: number }

interface Course { nodes: Vec3[]; ways: [number, number][] }
/** The curve of one rope: loose on the floor in bends while its end is near, and straight from the rim to its end as soon as it draws. */
function courseOf({ a, s }: Trail, lip: Vec3, foot: Vec3, { to, drags = [0, 0, 0], bunch = 0 }: End): Course {
  const flat = Math.hypot(to[0] - foot[0], to[2] - foot[2]);
  const taut = smooth(0.66, 1.3, flat);
  const slack = smooth(0.62, 0.12, flat) + bunch;
  const down = mix(foot, mix(lip, to, 0.44), taut * 0.8);
  const wall = add(mix(lip, down, 0.52), polar(a, 1, 0), 0.03 * taut);
  const beside: Vec3 = [Math.cos(a) * s, 0, -Math.sin(a) * s];
  const run = add(add(mix(down, to, 0.5), beside, 0.17 * slack), [0, 1, 0], 0.13 * slack);
  const way = (d: Vec3): [number, number] => wayOf(d[0], d[1], d[2], a);
  const reach = less(to, run);
  const last = add(reach, drags, Math.hypot(...reach));
  return { nodes: [wall, down, run, to], ways: [way(less(down, lip)), way(less(run, wall)), way(less(to, down)), way(last)] };
}
const still = trails.map((trail) => {
  const at = trailAt(trail);
  return { at, course: courseOf(trail, polar(trail.a, ...LIP), at[2]!, { to: at[4]! }) };
});
const turnFrom = ([h0, u0]: readonly [number, number], [h, u]: readonly [number, number]) => facing(h, u).multiply(facing(h0, u0).invert());

/** Lays all six, once the collar is where it is in this picture. `end` says where each has its end, `foot` is the floor under it. */
export function drag(rig: Rig, end: (trail: Trail, i: number, rest: Vec3) => End): void {
  for (const [i, trail] of trails.entries()) {
    const { at, course } = still[i]!;
    const lip = rig.point("rim", polar(trail.a, ...LIP));
    const under = rig.point("well", at[2]!);
    // Where it meets the floor it stays on the floor, whatever the collar does.
    const goes = end(trail, i, at[4]!);
    const floor = 0.05 - (goes.under ?? 0);
    const foot: Vec3 = [under[0], Math.max(floor + 0.005, floor + 0.005 + (under[1] - 0.062) * 0.4), under[2]];
    const now = courseOf(trail, lip, foot, goes);
    now.nodes.forEach((node, n) => {
      const p = add(node, less(at[n + 1]!, course.nodes[n]!));
      lay(rig, trail.names[n + 1]!, "well", n === 0 || n === 3 ? p : [p[0], Math.max(p[1], floor), p[2]], turnFrom(course.ways[n]!, now.ways[n]!));
    });
  }
}

/** Metres the collar goes while every rope has reached out once, and what part of that each lies still and hauls. */
export const ROUND = 2.2;
const HAULS = 0.56;
/** Which way it goes over the floor. Where it stands, it is as if it were to go forward: so a rope that is still out comes home from where it was. */
export function going({ speed }: Moment): readonly [x: number, z: number] {
  const fast = Math.hypot(speed.ahead, speed.left);
  return fast < 0.02 ? [0, 1] : [speed.left / fast, speed.ahead / fast];
}
/** Where a rope's end is on the way: it lies where it has gripped, lets go, whips forward through the air and grips again. */
export function reachOut({ phase }: Trail, rest: Vec3, moment: Moment, goes: number): End {
  const { way, trod = way } = moment;
  const [x, z] = going(moment);
  const at = trod / ROUND + phase;
  const k = at - Math.floor(at);
  const half = (ROUND * HAULS) / 2;
  if (k < HAULS) return { to: add(rest, [x, 0, z], goes * (half - ROUND * k)) };
  const q = (k - HAULS) / (1 - HAULS);
  // It leaves the floor and comes back to it at the floor's own speed.
  const pull = -ROUND * (1 - HAULS);
  const along = -half + 2 * half * (3 * q * q - 2 * q ** 3) + pull * (2 * q ** 3 - 3 * q * q + q);
  const soft = Math.sin(Math.PI * q) ** 2;
  // Its tip hangs behind as it is torn loose, and is flung past the rest of it before it lands.
  const flung = soft * Math.cos(Math.PI * q) * 1.5;
  return { to: add(add(rest, [x, 0, z], goes * along), [0, 1, 0], goes * 0.3 * soft * (1.3 - 0.55 * q)), drags: [-x * goes * flung, -0.5 * goes * soft, -z * goes * flung], bunch: goes * 0.45 * soft };
}
/** Where it stands, one rope after another lifts its end, feels about on the floor beside it and lies down again. */
export function feels(i: number, time: number, seed: number): End["to"] {
  const turn = time / 6.3 + ((i * 5) % 6) / 6 + seed * 0.37;
  const [n, k] = [Math.floor(turn), (turn - Math.floor(turn)) / 0.24];
  if (k >= 1) return [0, 0, 0];
  const soft = Math.sin(Math.PI * k) ** 2;
  const side = (n + i) % 2 ? 1 : -1;
  return [side * 0.16 * soft * Math.sin(TURN * k), 0.13 * soft * (0.8 + 0.2 * Math.cos(TURN * 2 * k)), 0.1 * soft];
}

// ---------- The two that strike ----------

/** One of them from its root in the shaft, link by link: which way each looks (for the left one, from the front outwards), how high, and how long it is. */
export interface Lash { root: Vec3; heading: readonly number[]; up: readonly number[]; long: readonly number[] }
const coiled: readonly Lash[] = SIDES.map((s) => {
  const nodes = lashAt(s);
  let near = 1.2;
  const links = nodes.slice(1).map((p, i) => {
    const d = less(p, nodes[i]!);
    const [h, u] = wayOf(d[0] * s, d[1], d[2], near);
    near = h;
    return { h, u, l: Math.hypot(...d) };
  });
  return { root: [nodes[0]![0] * s, nodes[0]![1], nodes[0]![2]], heading: links.map(({ h }) => h), up: links.map(({ u }) => u), long: links.map(({ l }) => l) };
});
export const coil = (s: number): Lash => coiled[s < 0 ? 0 : 1]!;
/** Between two of them, link by link: `k` for each, so that a movement can run out along the rope. */
export const between = (a: Lash, b: Lash, k: (link: number) => number): Lash => {
  const each = (p: readonly number[], q: readonly number[]): number[] => p.map((v, i) => lerp(v, q[i]!, k(i)));
  return { root: mix(a.root, b.root, k(0)), heading: each(a.heading, b.heading), up: each(a.up, b.up), long: each(a.long, b.long) };
};

interface Laid { at: Vec3; way: [number, number] }
const middle = (list: readonly number[], i: number): number => (i === 0 ? list[0]! : i === LINKS ? list[LINKS - 1]! : (list[i - 1]! + list[i]!) / 2);
const followed = (s: number, { root, heading, up, long }: Lash): Laid[] => {
  const v = new Vector3(...root);
  return Array.from({ length: LINKS + 1 }, (_, i) => {
    if (i) v.addScaledVector(new Vector3(0, 0, 1).applyQuaternion(facing(heading[i - 1]!, up[i - 1]!)), long[i - 1]!);
    return { at: [s * v.x, v.y, v.z] as Vec3, way: [s * middle(heading, i), middle(up, i)] };
  });
};
const lain = SIDES.map((s) => followed(s, coil(s)));

/** Where a point lies that would be in the stone: lifted onto the loose course, or, if it is lower and further out, pushed out before it. */
const kept = ([x, y, z]: Vec3): Vec3 => {
  const r = Math.hypot(x, z);
  const up = Math.max(0, 0.985 - y) * smooth(0.72, 0.96, r) * smooth(1.24, 1.06, r);
  const out = 1 + (Math.max(0, 1.262 - r) / (r || 1)) * smooth(1.02, 1.16, r) * smooth(1, 0.8, y);
  return [x * out, y + up, z * out];
};
/** Lays one of them. It never goes through the collar or the floor: it is lifted over the one and lies on the other. */
export function whip(rig: Rig, s: number, lash: Lash): void {
  const [names, stands] = [lashNames(s), rig.world("well")];
  // While it is still below, so are they.
  const up = smooth(-0.8, -0.1, stands.elements[13]!);
  for (const [i, { at, way }] of followed(s, lash).entries()) {
    const was = lain[s < 0 ? 0 : 1]![i]!;
    const p = new Vector3(...add(kept(at), less(was.at, kept(was.at)))).applyMatrix4(stands);
    const outside = smooth(0.9, 1.05, Math.hypot(p.x, p.z));
    lay(rig, names[i]!, "well", [p.x, p.y + up * outside * Math.max(0, 0.05 - p.y), p.z], turnFrom(was.way, way));
  }
}
