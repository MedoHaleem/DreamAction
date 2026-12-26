import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone } from "../../arena/creatures/rig";
import { type Leg, mix } from "./terror-kit";

/** Where the Whisper-Grille has its joints. All of it is read off the flat views (`parts.json` beside them says from where). */

export const LAMP: Vec3 = [0, 1.15, 0.17];
export const FINGERS = [0, 1, 2, 3] as const;

/** A limb of the box: its three joints, what of its hand or foot rests on the floor first and last, and which way that points. */
export interface Limb extends Leg {
  side: number;
  fore: boolean;
  end: string;
  digits: string;
  joints: readonly [Vec3, Vec3, Vec3];
  /** Where its fingers or toes begin: the palm rolls over this line while they stay on the floor. */
  ball: Vec3;
  /** Radians to its own left that hand or foot points. */
  yaw: number;
}
/** The two hands do not stand alike: the left one reaches further out, the right one is drawn in under it. So it is with the legs, the other way about. */
const ARMS = [
  [-1, [-0.47, 1.1, 0.07], [-0.655, 0.72, 0.06], [-0.655, 0.37, 0.5], -0.16, 0.5],
  [1, [0.47, 1.1, 0.07], [0.625, 0.71, 0.13], [0.83, 0.39, 0.68], 0.34, 0],
] as const;
const LEGS = [
  [-1, [-0.42, 0.56, -0.44], [-0.925, 0.88, -0.13], [-0.91, 0.17, -0.26], -0.78, 0.06],
  [1, [0.42, 0.56, -0.44], [0.74, 0.885, -0.12], [0.66, 0.17, -0.26], 0.6, 0.56],
] as const;
const forth = ([x, , z]: Vec3, yaw: number, far: number, up: number): Vec3 => [x + Math.sin(yaw) * far, up, z + Math.cos(yaw) * far];
const limbOf = (names: readonly [string, string, string, string], s: number, fore: boolean, joints: readonly [Vec3, Vec3, Vec3], yaw: number, phase: number): Limb => {
  const [top, mid, foot] = joints;
  // The knee goes on pointing where it points as modelled, away from the straight line between its neighbours.
  const line = [0, 1, 2].map((k) => foot[k]! - top[k]!);
  const share = line.reduce((sum, v, k) => sum + v * (mid[k]! - top[k]!), 0) / line.reduce((sum, v) => sum + v * v, 0);
  const on = mix(top, foot, share);
  const pole = [0, 1, 2].map((k) => mid[k]! + (mid[k]! - on[k]!) * 2.5) as unknown as Vec3;
  return { upper: names[0], lower: names[1], end: names[2], digits: names[3], foot, pole, phase, side: s, fore, joints, yaw, ball: fore ? forth(foot, yaw, 0.13, 0.205) : forth(foot, yaw, 0.2, 0.035) };
};
export const LIMBS: readonly Limb[] = [
  ...ARMS.map(([s, shoulder, elbow, wrist, yaw, phase]) => limbOf([`arm${s}`, `fore${s}`, `hand${s}`, `digits${s}`], s, true, [shoulder, elbow, wrist], yaw, phase)),
  ...LEGS.map(([s, hip, knee, ankle, yaw, phase]) => limbOf([`thigh${s}`, `shin${s}`, `foot${s}`, `toes${s}`], s, false, [hip, knee, ankle], yaw, phase)),
];

/** The hands within, as painted: one bends its fingers over the light from beside it, the other reaches out through the bars and spreads. */
export interface Within { side: number; wrist: Vec3; from: Vec3; fingers: readonly (readonly [Vec3, Vec3, Vec3, Vec3])[]; thumb: readonly [Vec3, Vec3, Vec3] }
export const WITHIN: readonly Within[] = [
  {
    side: -1, wrist: [-0.29, 1.09, 0.395], from: [-0.27, 0.98, 0.1], thumb: [[-0.2, 1.165, 0.41], [-0.13, 1.265, 0.44], [-0.035, 1.34, 0.45]],
    fingers: [
      [[-0.215, 1.31, 0.44], [-0.17, 1.425, 0.51], [-0.1, 1.44, 0.575], [-0.01, 1.41, 0.59]],
      [[-0.255, 1.25, 0.45], [-0.225, 1.33, 0.545], [-0.14, 1.32, 0.615], [-0.045, 1.255, 0.61]],
      [[-0.275, 1.19, 0.45], [-0.235, 1.245, 0.54], [-0.175, 1.22, 0.605], [-0.11, 1.17, 0.605]],
      [[-0.28, 1.13, 0.44], [-0.24, 1.17, 0.51], [-0.2, 1.15, 0.56], [-0.145, 1.11, 0.565]],
    ],
  },
  {
    side: 1, wrist: [0.155, 1.17, 0.385], from: [0.22, 1.02, 0.1], thumb: [[0.175, 1.24, 0.42], [0.165, 1.325, 0.46], [0.15, 1.39, 0.49]],
    fingers: [
      [[0.23, 1.262, 0.44], [0.28, 1.34, 0.515], [0.325, 1.388, 0.575], [0.395, 1.4, 0.615]],
      [[0.272, 1.25, 0.445], [0.345, 1.29, 0.525], [0.405, 1.275, 0.585], [0.448, 1.225, 0.615]],
      [[0.28, 1.187, 0.445], [0.345, 1.185, 0.52], [0.398, 1.15, 0.575], [0.43, 1.093, 0.605]],
      [[0.262, 1.13, 0.44], [0.315, 1.105, 0.49], [0.355, 1.07, 0.52], [0.372, 1.005, 0.53]],
    ],
  },
];

export const bones: Bone[] = [
  { name: "box", at: [0, 0.95, -0.1] }, { name: "lamp", parent: "box", at: [0, 1.56, 0.15] }, { name: "crest", parent: "box", at: [0, 1.71, 0.35] },
  // Both lights wait behind the dark of the grilles and come forward only when it is broken.
  { name: "shine", parent: "box", at: [0, 1.1, -0.1] }, { name: "gleam", parent: "box", at: [0, 1.1, -0.1] },
  { name: "skirt", parent: "box", at: [0, 0.63, -0.1] }, { name: "wings", parent: "box", at: [0, 0.62, -0.45] },
];
for (const { upper, lower, end, digits, joints: [a, b, c], ball } of LIMBS) {
  bones.push({ name: upper, parent: "box", at: a }, { name: lower, parent: upper, at: b }, { name: end, parent: lower, at: c }, { name: digits, parent: end, at: ball });
}
for (const { side: s, wrist, fingers, thumb } of WITHIN) {
  bones.push({ name: `palm${s}`, parent: "box", at: wrist }, { name: `thumb${s}`, parent: `palm${s}`, at: thumb[0] });
  fingers.forEach(([a, b, c], i) => bones.push({ name: `finger${s}${i}`, parent: `palm${s}`, at: a }, { name: `middle${s}${i}`, parent: `finger${s}${i}`, at: b }, { name: `tip${s}${i}`, parent: `middle${s}${i}`, at: c }));
}
