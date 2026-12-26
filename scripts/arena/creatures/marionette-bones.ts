import { cross, norm, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone } from "./rig";

/** The Marionette's joints. Numbers are in docs/arena/reference/views/marionette/parts.json; the cross is after the card. */

export const SHOULDER: Vec3 = [0.42, 3.13, 0.045];
export const ELBOW: Vec3 = [0.76, 2.64, 0.05];
export const WRIST: Vec3 = [1.165, 2.235, 0.16];
export const HIP: Vec3 = [0.19, 2.02, 0.04];
export const KNEE: Vec3 = [0.2, 1.22, 0.03];
export const ANKLE: Vec3 = [0.185, 0.295, -0.065];
/** The ends of the sole that it rolls over. */
export const TOE = 0.33;
export const HEEL = -0.165;
export const CROSS: Vec3 = [0, 6.35, 0.1];

/** Axes of a limb: `y` runs up its length, `z` to the front, `x` to its left. */
export interface Frame { o: Vec3; x: Vec3; y: Vec3; z: Vec3 }
export const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const along = (a: Vec3, d: Vec3, k: number): Vec3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** From the lower end of a limb to its upper one. */
export function frame(low: Vec3, high: Vec3, front: Vec3 = [0, 0, 1]): Frame {
  const y = norm(minus(high, low));
  const z = norm(along(front, y, -dot(front, y)));
  return { o: low, x: cross(y, z), y, z };
}
export const put = ({ o, x, y, z }: Frame, [a, b, c]: Vec3): Vec3 => [0, 1, 2].map((k) => o[k]! + x[k]! * a + y[k]! * b + z[k]! * c) as unknown as Vec3;

const PALM_WAY = norm([0.262, -0.4, 0.07]);
/** The left hand: `y` runs from the fingers to the wrist, `z` to the thumb, and the palm faces -x. */
export const HAND: Frame = frame(WRIST, along(WRIST, PALM_WAY, -1));
/** The middle of the palm, as modelled. */
export const PALM: Vec3 = put(HAND, [-0.03, -0.15, 0]);

/** A finger's place across the hand, and how long its three members are. */
export const FINGERS = [
  { z: 0.066, long: [0.106, 0.086, 0.074] }, { z: 0.023, long: [0.106, 0.097, 0.082] },
  { z: -0.021, long: [0.094, 0.092, 0.079] }, { z: -0.062, long: [0.094, 0.066, 0.06] },
] as const;
export const THUMB = { base: [-0.018, -0.055, 0.05], long: [0.09, 0.078, 0.066] } as const satisfies { base: Vec3; long: readonly number[] };
/** Metres from the wrist to the knuckles, and how far a finger is bent there as modelled, and further at each joint. */
export const KNUCKLES = 0.222;
export const BENT = [0.1, 0.36, 0.62] as const;
/** Two fingers share a joint, so that a fist needs no more than five bones: forefinger and middle one, ring and little one, thumb. */
const pair = (a: number): readonly [Vec3, Vec3] => {
  const [z, long] = [(FINGERS[a]!.z + FINGERS[a + 1]!.z) / 2, FINGERS[a]!.long[0]];
  return [put(HAND, [0, -KNUCKLES, z]), put(HAND, [-Math.sin(BENT[0]) * long, -KNUCKLES - Math.cos(BENT[0]) * long, z * 1.1])];
};

/** Where a string leaves the cross, on its left; and the joint it holds. */
export const STRINGS = [
  { name: "Wrist", from: [1.16, 0.02, 0.72], bone: "hand", to: along(WRIST, norm([0.3, 0.4, 0]), 0.05), slack: true },
  { name: "Elbow", from: [1.0, 0, -0.6], bone: "fore", to: [0.79, 2.7, 0], slack: true },
  { name: "Knee", from: [0.66, 0, 0.42], bone: "thigh", to: [0.2, 1.3, 0.15], slack: true },
  { name: "Shoulder", from: [0.5, 0, -0.32], bone: "chest", to: [0.36, 3.24, 0], slack: false },
] as const;
export const HEAD_STRING = { from: [0, -0.05, 0.12] as Vec3, to: [0.02, 3.99, 0.1] as Vec3 };
/** Metres a string is modelled with. */
export const STRING = 3;

const mirror = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
export const onSide = (p: Vec3, way: number): Vec3 => (way > 0 ? p : mirror(p));

/** Where the cloth hangs: its upper joint, the lower one, and its lowest point, on its left. */
export const SKIRT = {
  F: { top: [0.2, 2.34, 0.3], low: [0.3, 1.76, 0.33], hem: [0.4, 1.06, 0.31] },
  S: { top: [0.34, 2.34, 0.08], low: [0.5, 1.62, 0.03], hem: [0.6, 0.62, -0.05] },
  B: { top: [0.13, 2.34, -0.14], low: [0.16, 1.6, -0.27], hem: [0.18, 0.48, -0.4] },
} as const;

const [fore, ring] = [pair(0), pair(2)];
const left: Bone[] = [
  { name: "thigh", parent: "hips", at: HIP }, { name: "shin", parent: "thigh", at: KNEE }, { name: "foot", parent: "shin", at: ANKLE },
  { name: "arm", parent: "chest", at: SHOULDER }, { name: "fore", parent: "arm", at: ELBOW }, { name: "hand", parent: "fore", at: WRIST },
  { name: "finger0", parent: "hand", at: fore[0] }, { name: "finger1", parent: "finger0", at: fore[1] },
  { name: "finger2", parent: "hand", at: ring[0] }, { name: "finger3", parent: "finger2", at: ring[1] }, { name: "finger4", parent: "hand", at: put(HAND, THUMB.base) },
  { name: "skirtF", parent: "hips", at: SKIRT.F.top }, { name: "skirtFF", parent: "skirtF", at: SKIRT.F.low },
  { name: "skirtS", parent: "hips", at: SKIRT.S.top }, { name: "skirtSS", parent: "skirtS", at: SKIRT.S.low },
  { name: "skirtB", parent: "hips", at: SKIRT.B.top }, { name: "skirtBB", parent: "skirtB", at: SKIRT.B.low },
  ...STRINGS.flatMap(({ name, from, slack }): Bone[] => {
    const at = along(CROSS, from as Vec3, 1);
    return [{ name: `string${name}`, at }, ...(slack ? [{ name: `stringSag${name}`, at }] : [])];
  }),
  // The cord that runs through the arm, seen when the pieces come apart.
  { name: "stringCordElbow", at: ELBOW }, { name: "stringCordWrist", at: WRIST },
];
const middle = new Set(["hips", "chest", "head", "jaw", "cross"]);
export const named = (name: string, side: string): string => (middle.has(name) ? name : name + side);

export const BONES: readonly Bone[] = [
  { name: "hips", at: [0, 2.1, 0.05] },
  { name: "chest", parent: "hips", at: [0, 2.6, 0.08] },
  { name: "head", parent: "chest", at: [0, 3.48, 0.1] },
  { name: "jaw", parent: "head", at: [0, 3.53, 0.16] },
  { name: "scarfFront", parent: "chest", at: [0.1, 3.18, 0.3] },
  { name: "scarfBack", parent: "chest", at: [0.09, 3.3, -0.12] },
  { name: "cross", at: CROSS },
  { name: "stringHead", at: along(CROSS, HEAD_STRING.from, 1) },
  ...["L", "R"].flatMap((side) => left.map(({ name, parent, at }): Bone => ({ name: name + side, at: onSide(at, side === "L" ? 1 : -1), ...(parent && { parent: named(parent, side) }) }))),
];
