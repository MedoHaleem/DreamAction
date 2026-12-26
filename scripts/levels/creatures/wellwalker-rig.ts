import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Rig } from "../../arena/creatures/rig";
import { SIDES, TURN } from "./terror-kit";

/**
 * What the Well-Crawler can bend at. Its ropes are chains of bones that all hang on the collar itself, not on one another: each frame
 * lays them along a curve, and the skin between two of them follows both. So they bend like rope, and can be as long as they like.
 */

export const [RIM, HIGH] = [0.93, 1.98];
export const [OUT, IN] = [1.2, 0.88];
/** How many stones lie in each course, and how high the two lower courses and the loose one reach. */
export const STONES = 16;
export const COURSES = [0, 0.315, 0.625] as const;
export const polar = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** The middle of a loose stone, from the front to its left. */
export const stoneAt = (i: number): number => ((i + 0.5) / STONES) * TURN;

export const HOOK: Vec3 = [0, 1.84, 0];
export const WRIST: Vec3 = [0.1, 1.9, -0.21];
export const [ROOT, ELBOW]: [Vec3, Vec3] = [[0.4, 0.42, -0.5], [0.58, 1.3, -0.52]];
export const WICK: Vec3 = [0, 1.215, 0];

// ---------- The six ropes that drag it ----------

export interface Trail { s: number; a: number; phase: number; names: readonly string[] }
/** How far round from the front they go over the rim, on both sides. */
const AROUND = [0.62, 1.5, 2.45] as const;
export const trails: readonly Trail[] = SIDES.flatMap((s) => AROUND.map((a, i): Trail => ({
  s, a: s * a, phase: ((i + (s > 0 ? 1 : 0)) % 2) * 0.5 + i * 0.045, names: ["over", "wall", "foot", "run", "end"].map((part) => `rope${s}${i}-${part}`),
})));
/** Where each of its bones lies as modelled: on the rim, down the wall, where it meets the floor, half way out, and its end. */
export const LIP: readonly [r: number, y: number] = [1.25, 0.86];
export const trailAt = ({ a }: Trail): Vec3[] => [polar(a, 1.06, 0.985), polar(a, 1.25, 0.44), polar(a, 1.34, 0.062), polar(a, 1.65, 0.05), polar(a, 1.97, 0.022)];

// ---------- The two that strike ----------

export const LINKS = 7;
/** They live coiled in its shaft; only their ends hang over the rim in front, as if somebody held on there. For the left side; the right is its mirror. */
const COILED: readonly Vec3[] = [
  polar(2.9, 0.45, 0.1), polar(2.45, 0.62, 0.4), polar(1.75, 0.7, 0.56), polar(1, 0.71, 0.68), polar(0.4, 0.78, 0.86), polar(0.2, 1.04, 0.985), polar(0.17, 1.258, 0.62), polar(0.13, 1.265, 0.2),
];
export const lashAt = (s: number): Vec3[] => COILED.map(([x, y, z], i) => [s * x, y - (s < 0 && i > 0 && i < 4 ? 0.12 : 0), z]);
export const lashNames = (s: number): string[] => COILED.map((_, i) => `lash${s}-${i}`);

export const bones: Bone[] = [
  { name: "well", at: [0, 0, 0] }, { name: "course0", parent: "well", at: [0, 0, 0] }, { name: "course1", parent: "well", at: [0, COURSES[1], 0] }, { name: "rim", parent: "well", at: [0, COURSES[2], 0] },
  ...Array.from({ length: STONES }, (_, i): Bone => ({ name: `stone${i}`, parent: "rim", at: polar(stoneAt(i), (OUT + IN) / 2, COURSES[2]) })),
  { name: "arm", parent: "well", at: ROOT }, { name: "fore", parent: "arm", at: ELBOW }, { name: "fist", parent: "fore", at: WRIST },
  { name: "lantern", parent: "fist", at: HOOK },
  ...trails.flatMap((trail) => trailAt(trail).map((at, i): Bone => ({ name: trail.names[i]!, parent: i ? "well" : "rim", at }))),
  ...SIDES.flatMap((s) => lashAt(s).map((at, i): Bone => ({ name: lashNames(s)[i]!, parent: "well", at }))),
];
export const loose = /^(rope|lash|arm|fore|fist|lantern)/;

// ---------- Laying a rope along points ----------

/** Heading and height of a direction, the heading as near as it can be to `near`: a rope that hangs straight down looks nowhere, and keeps that one. */
export function wayOf(x: number, y: number, z: number, near: number, over = false): [heading: number, up: number] {
  const flat = Math.hypot(x, z);
  let up = Math.atan2(y, flat);
  let off = Math.atan2(x, z) - near;
  off -= Math.round(off / TURN) * TURN;
  // One that leans back beyond upright still faces the same way.
  if (over && Math.abs(off) > Math.PI / 2) [off, up] = [off - Math.sign(off) * Math.PI, Math.PI - up];
  const sure = Math.min(1, (flat / (Math.hypot(x, y, z) || 1)) * 2.2);
  return [near + off * sure * sure * (3 - 2 * sure), up];
}
export const facing = (heading: number, up: number): Quaternion => new Quaternion().setFromEuler(new Euler(-up, heading, 0, "YXZ"));

const places = new Map(bones.map(({ name, at }) => [name, at]));
/** Puts a bone that hangs on `parent` to a point of the creature's own, and turns it there as `turn` says, however its parent stands. */
export function lay(rig: Rig, name: string, parent: string, to: Vec3, turn: Quaternion): void {
  const m = rig.world(parent);
  const spin = new Quaternion();
  m.decompose(new Vector3(), spin, new Vector3());
  const [at, from] = [places.get(name)!, places.get(parent)!];
  const p = new Vector3(...to).applyMatrix4(new Matrix4().copy(m).invert());
  rig.move(name, p.x - (at[0] - from[0]), p.y - (at[1] - from[1]), p.z - (at[2] - from[2]));
  rig.turns[rig.at(name)]!.copy(spin.invert().multiply(turn));
}
/** How a bone is turned, all in all. */
export function spinOf(rig: Rig, name: string): Quaternion {
  const spin = new Quaternion();
  rig.world(name).decompose(new Vector3(), spin, new Vector3());
  return spin;
}
