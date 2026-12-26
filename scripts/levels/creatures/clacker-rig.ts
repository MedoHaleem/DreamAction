import { CLACKER, clacker } from "../../../src/levels/foes/clacker";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone } from "../../arena/creatures/rig";
import { SIDES, type Timing } from "./terror-kit";

/** Where the joints of the Clack-Dummy are, and the seconds of its blow. */

export const timing: Timing = { tune: clacker.tune, gait: "walk", strike: "slap", gather: 0.48, hits: 0.12, broken: CLACKER.broken, round: 0.5, death: 1.15 };
/** Metres it gets on in one round of its gait. */
export const STRIDE = 1.95;

type Side = (s: number) => Vec3;
/** The coat: its two halves stand like feet, and its empty sleeves reach the floor. */
export const FOOT: Side = (s) => [s * 0.3, 0, 0], SLEEVE: Side = (s) => [s * 0.392, 1.02, -0.035], BEND: Side = (s) => [s * 0.545, 0.6, -0.03], END: Side = (s) => [s * 0.65, 0.13, 0.08];
/** The dummy. */
export const SHOULDER: Side = (s) => [s * 0.215, 1.76, -0.02], ELBOW: Side = (s) => [s * 0.385, 1.545, 0.05], WRIST: Side = (s) => [s * 0.585, 1.685, 0.235];
export const HIP: Side = (s) => [s * 0.1, 1.315, 0.03], KNEE: Side = (s) => [s * 0.18, 1.19, 0.34], ANKLE: Side = (s) => [s * 0.18, 0.83, 0.335];
/** Which way its raised hands point. */
export const FINGERS: Side = (s) => [s * 0.5, 0.84, 0.24];
export const KNUCKLES: Side = (s) => [s * 0.639, 1.776, 0.26];
/** Where the rods go into the breast of the coat. */
export const POCKET: Side = (s) => [s * 0.3, 0.83, 0.17];
/** The middle of its head, at the height of its eyes, and its eyes from there. All of the head is counted in centimetres from here. */
export const HEAD: Vec3 = [0, 2.08, -0.01];
export const EYE = [6.9, 0.7, 8.7] as const, EYEBALL = 3.75;
export const YOKE: Vec3 = [0, 0.8, -0.05], COAT: Vec3 = [0, 0.42, -0.03];
export const REED: Vec3 = [0, 1.905, 0.08];

const eye: Side = (s) => [(s * EYE[0]) / 100, HEAD[1] + EYE[1] / 100, HEAD[2] + EYE[2] / 100];
export const bones: Bone[] = [
  ...SIDES.map((s): Bone => ({ name: `foot${s}`, at: FOOT(s) })), { name: "coat", at: COAT }, { name: "yoke", parent: "coat", at: YOKE },
  { name: "seat", parent: "yoke", at: [0, 1.26, -0.02] }, { name: "torso", parent: "seat", at: [0, 1.47, -0.02] }, { name: "head", parent: "torso", at: [0, 1.86, -0.03] },
  { name: "jaw", parent: "head", at: [0, 2, 0.02] }, { name: "reed", parent: "head", at: REED },
];
for (const s of SIDES) bones.push(
  { name: `eye${s}`, parent: "head", at: eye(s) }, { name: `lid${s}`, parent: "head", at: eye(s) }, { name: `brow${s}`, parent: "head", at: [s * 0.03, 2.135, 0.11] },
  { name: `sleeve${s}`, parent: "yoke", at: SLEEVE(s) }, { name: `cuff${s}`, parent: `sleeve${s}`, at: BEND(s) }, { name: `rod${s}`, parent: "yoke", at: POCKET(s) },
  { name: `arm${s}`, parent: "torso", at: SHOULDER(s) }, { name: `fore${s}`, parent: `arm${s}`, at: ELBOW(s) }, { name: `palm${s}`, parent: `fore${s}`, at: WRIST(s) }, { name: `tips${s}`, parent: `palm${s}`, at: KNUCKLES(s) },
  { name: `leg${s}`, parent: "seat", at: HIP(s) }, { name: `calf${s}`, parent: `leg${s}`, at: KNEE(s) }, { name: `shoe${s}`, parent: `calf${s}`, at: ANKLE(s) },
);
