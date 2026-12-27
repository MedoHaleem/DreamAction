import "../../../src/levels/foes";
import { Matrix4, Quaternion, Vector3 } from "three";
import { CASES, JOINTS, TIPS } from "../../../src/levels/foes/porter-stance";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Rig } from "../../arena/creatures/rig";
import { SIDES } from "./terror-kit";

/** The joints of the Porter, in metres. Where his rules have to know them as well, they come from there. */

export type Side = (typeof SIDES)[number];
export const SHOULDER = (s: Side): Vec3 => [s * 0.46, 1.32, 0.06];
export const ELBOW = (s: Side): Vec3 => [s * 0.6, 0.93, 0.03];
export const WRIST = (s: Side): Vec3 => [s * 0.65, 0.46, 0.1];
export const KNUCKLES = (s: Side): Vec3 => [s * 0.67, 0.25, 0.16];
export const HIP = (s: Side): Vec3 => [s * 0.23, 0.8, 0];
export const KNEE = (s: Side): Vec3 => [s * 0.25, 0.44, 0.04];
export const ANKLE = (s: Side): Vec3 => [s * 0.265, 0.1, -0.03];
export const NECK: Vec3 = [0, 1.36, 0.3];
/** The middle of a suitcase as modelled. */
export const caseAt = (i: number): Vec3 => [CASES[i]!.x, CASES[i]!.y, CASES[i]!.z];

export const bones: readonly Bone[] = [
  { name: "hips", at: [0, JOINTS.hips[0], JOINTS.hips[1]] },
  { name: "skirt", parent: "hips", at: [0, JOINTS.hips[0], JOINTS.hips[1]] },
  { name: "chest", parent: "hips", at: [0, JOINTS.chest[0], JOINTS.chest[1]] },
  { name: "head", parent: "chest", at: NECK },
  { name: "cap", parent: "head", at: [0, 1.42, 0.4] },
  ...SIDES.flatMap((s): Bone[] => [
    { name: `arm${s}`, parent: "chest", at: SHOULDER(s) }, { name: `fore${s}`, parent: `arm${s}`, at: ELBOW(s) },
    { name: `hand${s}`, parent: `fore${s}`, at: WRIST(s) }, { name: `fist${s}`, parent: `hand${s}`, at: KNUCKLES(s) },
    { name: `thigh${s}`, parent: "hips", at: HIP(s) }, { name: `shin${s}`, parent: `thigh${s}`, at: KNEE(s) }, { name: `foot${s}`, parent: `shin${s}`, at: ANKLE(s) },
  ]),
  { name: "rack", parent: "chest", at: [0, JOINTS.rack[0], JOINTS.rack[1]] },
  // Each stands on the one below it, and turns about its own middle.
  ...CASES.map((_, i): Bone => ({ name: `case${i}`, parent: i === 0 ? "rack" : `case${i - 1}`, at: caseAt(i) })),
];

const quat = (x: number, y: number, z: number): Quaternion => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x));
export interface Placed {
  at: Vector3;
  turn: Quaternion;
}
export const placed = (at: Vec3, turn: Vec3 = [0, 0, 0]): Placed => ({ at: new Vector3(...at), turn: quat(...turn) });
/** Where a bone is now, in his own metres. */
export function whereIs(rig: Rig, bone: string): Placed {
  const [at, turn] = [new Vector3(), new Quaternion()];
  rig.world(bone).decompose(at, turn, new Vector3());
  return { at, turn };
}
/** The same place as told on another bone: `turn` and `at` go with it. */
export function on(rig: Rig, bone: string, at: Vec3, turn: Vec3 = [0, 0, 0]): Placed {
  return { at: new Vector3(...rig.point(bone, at)), turn: whereIs(rig, bone).turn.multiply(quat(...turn)) };
}
export const between = (a: Placed, b: Placed, k: number): Placed => ({ at: a.at.clone().lerp(b.at, k), turn: a.turn.clone().slerp(b.turn, Math.min(1, Math.max(0, k))) });

/** Puts a bone somewhere in his own metres, whatever carries it. */
export function puts(rig: Rig, bone: string, { at, turn }: Placed): void {
  const i = rig.at(bone);
  const { parent, at: joint } = rig.bones[i]!;
  const over = parent === undefined ? null : rig.bones[rig.at(parent)]!.at;
  const under = parent === undefined ? new Matrix4() : rig.world(parent);
  const own = at.clone().applyMatrix4(under.clone().invert());
  rig.moves[i]!.copy(own.sub(new Vector3(joint[0] - (over?.[0] ?? 0), joint[1] - (over?.[1] ?? 0), joint[2] - (over?.[2] ?? 0))));
  const [_, held] = [new Vector3(), new Quaternion()];
  under.decompose(_, held, new Vector3());
  rig.turns[i]!.copy(held.invert().multiply(turn));
}
/** Turns a bone as told in his own metres, and leaves it where it hangs. */
export function faces(rig: Rig, bone: string, turn: Vec3): void {
  const i = rig.at(bone);
  const { parent } = rig.bones[i]!;
  rig.turns[i]!.copy((parent === undefined ? new Quaternion() : whereIs(rig, parent).turn.invert()).multiply(quat(...turn)));
}
export const tipOf = (i: number): number => TIPS[i]!;
