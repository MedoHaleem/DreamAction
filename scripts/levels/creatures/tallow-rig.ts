import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { place } from "./terror-kit";

/** Where the joints of Weeping Tallow are as he is modelled, in metres: leaning on his right hand, wax running from the fingers of his left. */

export const HIGH = 1.4;
/** His head hangs: it is drawn upright, then pitched down about the neck and carried forward, high enough that the chin stays clear of the flame. */
const NOD = { about: [-0.025, 1.02, 0.02] as Vec3, by: 0.35, up: 0.05, out: 0.09 };
export function nodded([x, y, z]: Vec3): Vec3 {
  const [c, s, v, w] = [Math.cos(NOD.by), Math.sin(NOD.by), y - NOD.about[1], z - NOD.about[2]];
  return [x, NOD.about[1] + NOD.up + v * c - w * s, NOD.about[2] + NOD.out + v * s + w * c];
}
export const HEAD_BONE = nodded(NOD.about);
export const HIP = (s: number): Vec3 => [s * 0.1, 0.455, -0.14];
export const KNEE = (s: number): Vec3 => [s > 0 ? 0.335 : -0.275, 0.085, 0];
export const ANKLE = (s: number): Vec3 => [s > 0 ? 0.405 : -0.185, 0.145, -0.33];
interface Arm { shoulder: Vec3; elbow: Vec3; wrist: Vec3; tilt: readonly [x: number, y: number] }
export const ARMS = {
  [-1]: { shoulder: [-0.285, 0.925, -0.01], elbow: [-0.385, 0.49, 0.05], wrist: [-0.48, 0.215, 0.25], tilt: [-1.16, -0.5] },
  [1]: { shoulder: [0.25, 1.015, -0.01], elbow: [0.475, 0.725, -0.25], wrist: [0.39, 0.55, 0.03], tilt: [-0.1, 0] },
} as unknown as Record<number, Arm>;
/** A hand hangs along -y from its wrist, its back towards +z. */
export const held = (s: number) => place(ARMS[s]!.wrist, [...ARMS[s]!.tilt, 0]);
/** The end of the finger that the wax runs from. */
export const TIP: Vec3 = held(1)(0.034, -0.34, -0.078);

/** How far a point is beyond a joint between two lengths of a limb, 0 to 1 over `soft` metres each way: so much of it follows the farther one. */
export function beyond([x, y, z]: Vec3, a: Vec3, joint: Vec3, b: Vec3, soft: number): number {
  const [u, v] = [a, b].map((p) => { const d = [joint[0] - p[0], joint[1] - p[1], joint[2] - p[2]]; const l = Math.hypot(...d); return d.map((k) => k / l); }) as [number[], number[]];
  const way = [0, 1, 2].map((k) => u[k]! - v[k]!);
  const long = Math.hypot(...way);
  return smooth(-soft, soft, ((x - joint[0]) * way[0]! + (y - joint[1]) * way[1]! + (z - joint[2]) * way[2]!) / long);
}
