import "../../../src/levels/foes";
import { Quaternion, Vector3 } from "three";
import { FOOT, HINGE } from "../../../src/levels/foes/doorway-stance";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Rig } from "../../arena/creatures/rig";
import { SIDES } from "./terror-kit";

/** The joints of the Doorway, in metres. Its foot, its hinge and its lock are its rules' own. */

export type Side = (typeof SIDES)[number];
export const SHOULDER = (s: Side): Vec3 => [s * 0.565, 1.745, -0.045];
export const ELBOW = (s: Side): Vec3 => [s * 0.79, 1.34, -0.275];
export const WRIST = (s: Side): Vec3 => [s * 1.03, 0.89, -0.215];
/** Where the fingers begin. */
export const KNUCKLES = (s: Side): Vec3 => [s * 1.09, 0.71, -0.235];
export const HIP = (s: Side): Vec3 => [s * 0.53, 0.86, -0.04];
export const KNEE = (s: Side): Vec3 => [s * 0.735, 0.475, 0.12];
export const ANKLE = (s: Side): Vec3 => [s * 0.615, 0.13, -0.135];
/** The middle of its knocker's face, and the ears its ring hangs from. */
export const FACE: Vec3 = [0, 1.86, 0.055];
export const EARS: Vec3 = [0, 1.875, 0.085];
/** The way out for whoever comes, on the sill. */
export const SILL: Vec3 = [0.1, 0.62, 0];
/** How much smaller than life whoever comes is modelled, so that the shut door holds it. */
export const SMALL = 0.12;

export const bones: readonly Bone[] = [
  { name: "body", at: [0, FOOT.y, FOOT.z] },
  { name: "boards", parent: "body", at: [0, FOOT.y, 0] },
  { name: "dark", parent: "body", at: [0, FOOT.y, 0] },
  { name: "comer", parent: "body", at: SILL },
  { name: "leaf", parent: "body", at: [HINGE.x, HINGE.y, HINGE.z] },
  { name: "ring", parent: "leaf", at: EARS },
  { name: "lids", parent: "leaf", at: [FACE[0], FACE[1] + 0.028, FACE[2] + 0.03] },
  ...SIDES.flatMap((s): Bone[] => [
    { name: `arm${s}`, parent: "body", at: SHOULDER(s) }, { name: `fore${s}`, parent: `arm${s}`, at: ELBOW(s) },
    { name: `hand${s}`, parent: `fore${s}`, at: WRIST(s) }, { name: `grip${s}`, parent: `hand${s}`, at: KNUCKLES(s) },
    { name: `thigh${s}`, parent: "body", at: HIP(s) }, { name: `shin${s}`, parent: `thigh${s}`, at: KNEE(s) }, { name: `foot${s}`, parent: `shin${s}`, at: ANKLE(s) },
  ]),
];

const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)] as const;
/** Turned by x, then y, then z, as `Rig.turn` does. */
export const turnOf = ([x, y, z]: Vec3): Quaternion => new Quaternion().setFromAxisAngle(AXES[2], z).multiply(new Quaternion().setFromAxisAngle(AXES[1], y)).multiply(new Quaternion().setFromAxisAngle(AXES[0], x));
export function heldBy(rig: Rig, bone: string): Quaternion {
  const turn = new Quaternion();
  rig.world(bone).decompose(new Vector3(), turn, new Vector3());
  return turn;
}
/** Turns a bone as told in its own metres, `k` of the way there from how it hangs; `on` says whose metres, when not its own. */
export function faces(rig: Rig, bone: string, turn: Vec3, k = 1, on?: string): void {
  const i = rig.at(bone);
  const { parent } = rig.bones[i]!;
  const goal = (on === undefined ? turnOf(turn) : heldBy(rig, on).multiply(turnOf(turn)));
  const own = heldBy(rig, parent!).invert().multiply(goal);
  rig.turns[i]!.slerp(own, k);
}
/** The same limb with its end put somewhere, eased off before it is stretched out straight. */
export function reaches(rig: Rig, upper: string, lower: string, end: Vec3, to: Vec3, pole: Vec3, carrier: string): void {
  const root = rig.point(carrier, rig.bones[rig.at(upper)]!.at);
  const [a, b] = [rig.bones[rig.at(upper)]!.at, rig.bones[rig.at(lower)]!.at];
  const full = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + Math.hypot(end[0] - b[0], end[1] - b[1], end[2] - b[2]);
  const d: Vec3 = [to[0] - root[0], to[1] - root[1], to[2] - root[2]];
  const far = Math.hypot(...d) || 1e-6;
  const soft = full * 0.88;
  const goes = far <= soft ? far : soft + (full * 0.985 - soft) * (1 - Math.exp(-(far - soft) / (full * 0.985 - soft)));
  const k = goes / far;
  rig.reach(upper, lower, end, [root[0] + d[0] * k, root[1] + d[1] * k, root[2] + d[2] * k], pole);
}
