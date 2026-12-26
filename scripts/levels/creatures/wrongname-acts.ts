import { Euler, Quaternion, Vector3 } from "three";
import { BOXES, BREAKS, COLLAPSE, HAMMER, IDLE as STANDS, LABEL, looks, poured, RAIN, RISE, SWAT, swatAngle, swatStep } from "../../../src/levels/foes/wrongname";
import { type Act, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { askew, between, crumbling, type Foot, type Jolt, type Key, falling, lifted, loosen, lying, type Posture, pouring, put, rattle, stacking, swell, take, type Three, wear } from "./wrongname-rig";
import { gather, MEET_JOLTS, meetKeys, MEETS, postureAt } from "./wrongname-meet";
import { SIDES } from "./wrongname-shape";

/**
 * How the Wrong Name moves. Every act is a list of postures and the seconds he is in them; the seconds of an attack are the
 * rules' own. He carries a fist before the bottle, and takes it away only to strike.
 */

/** On his left claws, the right clawed hand hovering menacingly over the bottle. Every act begins and ends with it. */
export const GUARD: Posture = {
  hips: [0.04, -0.14, -0.10], lean: [0.09, 0, 0], belly: [0.06, 0, 0], chest: [0.16, 0.05, -0.02], head: [-0.08, -0.04, 0],
  footL: [0.08, 0.14, 0, 0], footR: [0.1, -0.2, 0, 0],
  handL: [1.48, 0.96, 0.62], handR: [-0.46, 2.74, 1.32], elbowL: [2.25, 2.35, -0.45], elbowR: [-2.15, 2.25, 0.25], floor: [1, 0],
  fistL: [0, 0.1, 0], fistR: [-0.25, 0.2, -0.15], open: [0.28, 0.32], shrug: [0.08, 0.12], flaps: [0], lids: [0, 0, 0],
};
const from = (base: Posture, change: Partial<Posture>): Posture => ({ ...base, ...change });
/** Both arms free, nothing before the bottle. */
const OPEN = from(GUARD, {
  handL: [1.75, 1.5, 0.8], handR: [-1.75, 1.5, 0.8], elbowL: [2.9, 2.2, -0.4], elbowR: [-2.9, 2.2, -0.4], floor: [0, 0], chest: [0.1, 0, 0], head: [-0.1, 0, 0], hips: [0, -0.16, -0.1],
});

/** Once round. */
const TURN = Math.PI * 2;

// ---------- Both fists down ----------

const HIGH = from(OPEN, {
  hips: [0, -0.05, -0.2], lean: [-0.1, 0, 0], belly: [-0.13, 0, 0], chest: [-0.24, 0, 0], head: [0.12, 0, 0],
  footL: [0.16, 0.5, 0, 0], footR: [0.18, -0.55, 0, 0.12], handL: [0.9, 5.7, 0.4], handR: [-0.9, 5.7, 0.4], elbowL: [3.2, 4.4, 0.6], elbowR: [-3.2, 4.4, 0.6],
  fistL: [-0.35, 0, 0], fistR: [-0.35, 0, 0], shrug: [0.8, 0.8], flaps: [-0.2],
});
const DOWN = from(OPEN, {
  hips: [0, -0.5, 0.22], lean: [0.34, 0, 0], belly: [0.26, 0, 0], chest: [0.36, 0, 0], head: [-0.62, 0, 0],
  footL: [0.16, 0.5, 0, 0], footR: [0.18, -0.55, 0, 0.42], handL: [0.58, 1.06, HAMMER.ahead - 0.12], handR: [-0.58, 1.06, HAMMER.ahead - 0.12],
  elbowL: [2.7, 2.9, 0.6], elbowR: [-2.7, 2.9, 0.6], floor: [1, 1], fistL: [-0.1, 0, 0], fistR: [-0.1, 0, 0], shrug: [-0.3, -0.3], flaps: [0.5],
});
const hammer: readonly Key[] = [
  [0, GUARD],
  // Down into his knees first, the fists drawn in beside them.
  [0.32, from(OPEN, { hips: [0, -0.42, 0.06], lean: [0.2, 0, 0], belly: [0.16, 0, 0], chest: [0.3, 0, 0], head: [-0.3, 0, 0], footL: [0.16, 0.5, 0, 0], footR: [0.18, -0.3, 0, 0], handL: [1.3, 1.75, 1.15], handR: [-1.3, 1.9, 1.15], fistL: [-0.3, 0, 0], fistR: [-0.3, 0, 0] })],
  [0.52, from(HIGH, { hips: [0, -0.24, -0.02], lean: [0.05, 0, 0], belly: [0, 0, 0], chest: [0, 0, 0], head: [-0.1, 0, 0], handL: [1.05, 3.5, 1.95], handR: [-1.05, 3.5, 1.95], elbowL: [2.9, 2.6, 0.7], elbowR: [-2.9, 2.6, 0.7], shrug: [0.3, 0.3] })],
  [0.8, HIGH],
  // The held moment: still going back a little, all of his weight behind it.
  [1.04, from(HIGH, { hips: [0, -0.1, -0.3], chest: [-0.33, 0, 0], head: [0.18, 0, 0], handL: [0.88, 5.7, -0.1], handR: [-0.88, 5.7, -0.1] })],
  [HAMMER.hits, DOWN, "hit"],
  [HAMMER.hits + 0.12, from(DOWN, { hips: [0, -0.42, 0.2], chest: [0.3, 0, 0], head: [-0.4, 0, 0], handL: [0.62, 1.16, HAMMER.ahead - 0.16], handR: [-0.62, 1.16, HAMMER.ahead - 0.16] })],
  [HAMMER.hits + 0.3, from(DOWN, { hips: [0, -0.52, 0.06], lean: [0.3, 0, 0], belly: [0.16, 0, 0], chest: [0.24, 0, 0], head: [-0.2, 0, 0], handL: [0.64, 1.06, HAMMER.ahead - 0.14], handR: [-0.64, 1.06, HAMMER.ahead - 0.14] })],
  [HAMMER.hits + 0.65, from(DOWN, { hips: [0, -0.4, -0.02], lean: [0.24, 0, 0], belly: [0.04, 0, 0], chest: [0.06, 0, 0], head: [-0.2, 0, 0], handL: [0.66, 1.06, HAMMER.ahead - 0.14], handR: [-0.66, 1.06, HAMMER.ahead - 0.14] })],
  [HAMMER.hits + 1.05, from(DOWN, { hips: [0, -0.44, -0.04], lean: [0.24, 0, 0], belly: [0.06, 0, 0], chest: [0.12, 0.04, 0], head: [-0.16, 0, 0], handL: [0.68, 1.06, HAMMER.ahead - 0.14], handR: [-0.68, 1.06, HAMMER.ahead - 0.14] })],
  // He pushes himself up from his fists, one after the other.
  [HAMMER.hits + 1.45, from(OPEN, { hips: [0.05, -0.32, -0.04], lean: [0.16, 0, 0], chest: [0.24, 0.12, 0], head: [-0.2, 0, 0], footL: [0.14, 0.34, 0, 0], footR: [0.16, -0.36, 0.06, 0.15], handL: [1.35, 1.12, 1.45], floor: [1, 0], handR: [-1.35, 1.9, 1.5] })],
  [HAMMER.seconds, GUARD],
];

// ---------- A sweep, and one back ----------

const round = (angle: number, far: number, up: number): Three => [Math.sin(angle) * far, up, Math.cos(angle) * far];
/** A fist that points on, away from him, as the arm does. */
const along = (angle: number): Three => [-1.3, angle, 0];
const wound = (way: number, more = 0): Partial<Posture> => ({
  hips: [way * 0.1, -0.34 - more * 0.04, -0.06], lean: [0.12, way * (0.24 + more * 0.06), 0], belly: [0.08, way * (0.24 + more * 0.06), 0], chest: [0.12, way * (0.42 + more * 0.1), way * 0.06], head: [-0.2, way * -0.72, 0],
});
const swept = (way: number, more = 0): Partial<Posture> => ({
  hips: [way * -0.08, -0.4, 0.14], lean: [0.16, way * -(0.22 + more * 0.08), 0], belly: [0.12, way * -(0.22 + more * 0.08), 0], chest: [0.24, way * -(0.4 + more * 0.12), way * -0.05], head: [-0.26, way * (0.5 + more * 0.2), 0],
});
/** The steps with which he comes three metres on, as metres from where he began: each foot is set down once and stays while he comes past it. */
const STEPS = {
  L: { stands: 0.14, steps: [[0.66, 0.96, SWAT.step + 0.56], [1.99, 2.42, 2 * SWAT.step + 0.14]] },
  R: { stands: -0.2, steps: [[0.95, 1.34, SWAT.step - 0.35], [1.6, 1.94, 2 * SWAT.step + 0.36], [2.68, 3.08, 2 * SWAT.step - 0.2]] },
} as const;
const planted = (side: "L" | "R", t: number): Foot => {
  const { stands, steps } = STEPS[side];
  const own = swatStep(t);
  let [at, up, roll]: number[] = [stands, 0, 0];
  for (const [lifts, lands, goal] of steps) {
    const k = smooth(lifts, lands, t);
    up = up! + Math.min(0.28, Math.abs(goal - at!) * 0.2 + 0.06) * Math.sin(Math.PI * k);
    at = lerp(at!, goal, k);
  }
  roll = Math.max(0, Math.min(0.6, (own - at! - 0.35) * 0.8));
  return [0.12, at! - own, up!, roll];
};
const [ONE, TWO] = SWAT.blows;
const swat: readonly Key[] = [
  [0, GUARD],
  [0.3, from(OPEN, { ...wound(1, -2), hips: [0.05, -0.28, 0.02], handL: round(1.5, 2.2, 1.45), handR: [-1.6, 1.7, 0.9], floor: [1, 0], elbowL: [3, 2.6, 0.6], fistL: [0, 0, 0] })],
  [0.62, from(OPEN, { ...wound(1), handL: round(1.75, 2.35, 2.6), fistL: along(1.75), handR: [-1.1, 2, 1.4], floor: [1, 0], elbowL: [2.6, 3.4, -1.2], shrug: [0.8, 0] })],
  [ONE.from, from(OPEN, { ...wound(1, 1), handL: round(SWAT.begins, 2.2, 2.3), fistL: along(SWAT.begins), handR: [-1.1, 2, 1.4], floor: [1, 0], elbowL: [2.6, 3, -1.2], shrug: [0.6, 0] })],
  [ONE.to, from(OPEN, { ...swept(1), handL: round(SWAT.ends, 2.2, 1.05), fistL: along(SWAT.ends), handR: [-1.9, 2.2, -0.2], floor: [1, 0], elbowL: [2.4, 2.9, 1.6], elbowR: [-3, 2.6, -1], shrug: [-0.2, 0.2] })],
  [ONE.to + 0.18, from(OPEN, { ...swept(1, 1), handL: round(SWAT.ends - 0.3, 1.95, 1.2), fistL: along(SWAT.ends - 0.3), handR: round(-1.9, 2.1, 1.5), fistR: along(-1.9), floor: [1, 1], elbowL: [2.4, 2.9, 1.6], elbowR: [-2.8, 3, -1], shrug: [-0.2, 0.4] })],
  // The beat between them: wound the other way, the right arm already out behind him.
  [TWO.from - 0.2, from(OPEN, { ...wound(-1), handL: [1.2, 1.9, 1.3], handR: round(-1.8, 2.35, 2.6), fistR: along(-1.8), floor: [0, 1], elbowR: [-2.6, 3, -1.2], shrug: [0, 0.5] })],
  [TWO.from, from(OPEN, { ...wound(-1, 1), handL: [1.2, 1.9, 1.3], handR: round(-SWAT.begins, 2.2, 2.3), fistR: along(-SWAT.begins), floor: [0, 1], elbowR: [-2.6, 3, -1.2], shrug: [0, 0.6] })],
  [TWO.to, from(OPEN, { ...swept(-1), handR: round(-SWAT.ends, 2.2, 1.05), fistR: along(-SWAT.ends), handL: [1.9, 2.1, -0.2], floor: [0, 1], elbowR: [-2.4, 2.9, 1.6], elbowL: [3, 2.6, -1], shrug: [0.2, -0.2] })],
  [TWO.to + 0.22, from(OPEN, { ...swept(-1, 1.4), handR: round(-SWAT.ends + 0.45, 1.9, 1.2), fistR: along(-SWAT.ends + 0.45), handL: [1.9, 1.6, -0.1], floor: [0, 1], elbowR: [-2.4, 2.9, 1.6], flaps: [0.6] })],
  // Out of balance, he catches himself on the left fist.
  [TWO.to + 0.55, from(OPEN, { hips: [0.1, -0.44, 0.1], lean: [0.2, 0.1, 0.05], belly: [0.14, 0.08, 0], chest: [0.26, 0.16, 0.06], head: [-0.2, -0.2, 0], handR: [0.2, 1.8, 1.7], handL: [1.7, 1.06, 1.05], floor: [1, 0], flaps: [0.4] })],
  [SWAT.seconds, GUARD],
];
/** A sweeping arm is led round him by the rules' own angle, not straight from key to key. */
function sweep(p: Posture, t: number): Posture {
  const change: { -readonly [K in keyof Posture]?: Posture[K] } = { footL: planted("L", t), footR: planted("R", t) };
  for (const i of [0, 1] as const) {
    const angle = swatAngle(t, i);
    if (angle === null) continue;
    const { from: begins, to } = SWAT.blows[i];
    const k = (t - begins) / (to - begins);
    const hand = round(angle, lerp(2.2, 2.3, Math.sin(Math.PI * k)), lerp(2.3, 1.05, smooth(0, 0.55, k)));
    if (i === 0) [change.handL, change.fistL] = [hand, along(angle)];
    else [change.handR, change.fistR] = [hand, along(angle)];
  }
  return { ...p, ...change };
}

// ---------- Two boxes out of his shoulders, and one off his back ----------

const flipped = ([x, y, z]: Three): Three => [-x, y, z];
/** An arm in his own metres over the ground. A fist's first number tells where it points: 0 down, -1.5 ahead, -3 up. */
interface Arm { hand: Three; elbow: Three; fist: Three }
const FREE: Arm = { hand: [1.95, 1.5, 0.5], elbow: [3, 2.3, -0.4], fist: [-0.1, 0.1, 0] };
/** One arm does this and the other that, as said for the left one. */
const arms = (way: 1 | -1, does: Arm, other: Arm = FREE): Partial<Posture> => {
  const [left, right] = way > 0 ? [does, other] : [other, does];
  const turned = ([x, y, z]: Three): Three => [x, -y, -z];
  return { floor: [1, 1], handL: left.hand, elbowL: left.elbow, fistL: left.fist, handR: flipped(right.hand), elbowR: flipped(right.elbow), fistR: turned(right.fist) };
};
/** Into the shoulder box, torn out of it, held high beside the head, thrown, and run out. */
const REACHES: Arm = { hand: [1.75, 4.72, 0.72], elbow: [3.4, 4.6, 0.9], fist: [0.7, 0.96, 0] };
const TEARS: Arm = { hand: [2, 4.55, 0.75], elbow: [3.4, 3.4, 0.6], fist: [-1.6, 0.9, 0] };
const HOLDS: Arm = { hand: [1.92, 4.72, -0.05], elbow: [3.3, 3.4, 0.3], fist: [-2.95, 0.3, 0] };
const THROWS: Arm = { hand: [0.95, 3.65, 1.8], elbow: [2.6, 3.7, 1.2], fist: [-1.5, -0.1, 0] };
const FOLLOWS: Arm = { hand: [0.05, 1.8, 1.95], elbow: [2.5, 2.9, 1.5], fist: [-0.9, -0.7, 0] };
const lidOf = (way: 1 | -1, wide: number): Three => (way > 0 ? [0, wide, 0] : [0, 0, wide]);
const only = (way: 1 | -1, much: number): readonly [number, number] => (way > 0 ? [much, 0] : [0, much]);
function throwing(way: 1 | -1, at: number): Key[] {
  // He stands as he stepped for the first one, and goes up on the toes behind him as he throws.
  const foot = (roll = 0): Partial<Posture> => ({ footL: [0.16, 0.36, 0, 0], footR: [0.16, -0.42, 0, roll] });
  return [
    // The shoulder box claps open, and his hand goes in; he looks at it.
    [at - 0.54, from(OPEN, { ...arms(way, REACHES), ...foot(), hips: [way * 0.08, -0.28, -0.06], lean: [0.05, way * 0.02, way * -0.05], belly: [0.04, way * 0.02, way * -0.05], chest: [0.04, 0, way * -0.1], head: [0.04, way * 0.5, way * -0.08], shrug: only(way, 0.5), lids: lidOf(way, 1) })],
    // Torn out with a jolt that goes through all of him.
    [at - 0.38, from(OPEN, { ...arms(way, TEARS), ...foot(), hips: [way * -0.02, -0.2, -0.16], lean: [-0.04, way * 0.08, 0], belly: [-0.06, way * 0.1, 0], chest: [-0.1, way * 0.2, way * 0.08], head: [0, way * 0.1, 0], shrug: only(way, 1.1), lids: lidOf(way, 1.1) })],
    // Held up beside his head.
    [at - 0.24, from(OPEN, { ...arms(way, HOLDS), ...foot(), hips: [way * 0.08, -0.22, -0.26], lean: [-0.08, way * 0.14, 0], belly: [-0.1, way * 0.14, 0], chest: [-0.2, way * 0.24, way * 0.04], head: [0.08, way * -0.4, 0], shrug: only(way, 0.8), lids: lidOf(way, 0.7), flaps: [-0.2] })],
    [at - 0.12, from(OPEN, { ...arms(way, { ...HOLDS, hand: [1.88, 4.75, -0.22], fist: [-3.1, 0.3, 0] }), ...foot(), hips: [way * 0.1, -0.24, -0.3], lean: [-0.1, way * 0.17, 0], belly: [-0.12, way * 0.17, 0], chest: [-0.24, way * 0.3, way * 0.04], head: [0.1, way * -0.5, 0], shrug: only(way, 0.7), lids: lidOf(way, 0.6), flaps: [-0.2] })],
    [at, from(OPEN, { ...arms(way, THROWS), ...foot(0.2), hips: [way * -0.04, -0.28, 0.16], lean: [0.12, way * -0.12, 0], belly: [0.12, way * -0.14, 0], chest: [0.14, way * -0.26, 0], head: [-0.24, way * 0.3, 0], lids: lidOf(way, 0.3) }), "hit"],
    [at + 0.16, from(OPEN, { ...arms(way, FOLLOWS), ...foot(0.35), hips: [way * -0.06, -0.36, 0.2], lean: [0.2, way * -0.2, 0], belly: [0.18, way * -0.18, 0], chest: [0.3, way * -0.34, 0], head: [-0.34, way * 0.44, 0], lids: lidOf(way, 0.5), flaps: [0.35] })],
  ];
}
const [first, second, third] = BOXES.throws.map(({ at }) => at) as [number, number, number];
/** Both arms do the same. Here a fist turns on over his back: 1 is behind him, 3 up, 4.9 ahead, and 6.28 down again. */
const both = (hand: Three, elbow: Three, fist: number, aside = 0): Partial<Posture> => arms(1, { hand, elbow, fist: [fist, aside, 0] }, { hand, elbow, fist: [fist, aside, 0] });
const LOAD: Partial<Posture> = { footL: [0.16, 0.36, 0, 0], footR: [0.16, -0.42, 0, 0] };
/** When both hands take hold of the box on his back, and when he has it over his head. */
const HEAVES = { grips: third - 0.78, up: third - 0.56 } as const;
const LANDED = from(OPEN, { ...both([1, 1.06, 1.75], [2.7, 2.5, 0.8], TURN), ...LOAD, footR: [0.16, -0.42, 0, 0.3], hips: [0, -0.42, 0.1], lean: [0.26, 0, 0], belly: [0.16, 0, 0], chest: [0.24, 0, 0], head: [-0.24, 0, 0], flaps: [0.3] });
const boxes: readonly Key[] = [
  [0, GUARD],
  [0.26, from(OPEN, { ...arms(-1, { ...FREE, hand: [1.9, 1.7, 0.9] }), hips: [-0.05, -0.34, 0.06], lean: [0.16, 0, 0], chest: [0.26, -0.1, 0], head: [-0.2, 0, 0], ...LOAD })],
  ...throwing(-1, first), ...throwing(1, second),
  // For the large one he goes down, takes hold of it behind his head with both hands and heaves.
  [HEAVES.grips, from(OPEN, { ...both([1.05, 4.35, -0.35], [2.9, 4.6, 1], 1.1), ...LOAD, hips: [0, -0.48, 0.04], lean: [0.16, 0, 0], belly: [0.14, 0, 0], chest: [0.2, 0, 0], head: [0.16, 0, 0], shrug: [0.9, 0.9] })],
  // Over his head and down before his face, where one sees what is coming: the bands of embers, and the bottle under it.
  [HEAVES.up, from(OPEN, { ...both([1.1, 4.95, 0.75], [3.2, 4.2, 0.6], 3.7), ...LOAD, hips: [0, -0.2, -0.16], lean: [-0.04, 0, 0], belly: [-0.06, 0, 0], chest: [-0.1, 0, 0], head: [0.2, 0, 0], shrug: [0.7, 0.7], flaps: [-0.3] })],
  [third - 0.36, from(OPEN, { ...both([1.12, 4.12, 1.12], [3.1, 3.3, 0.5], 4.4), ...LOAD, hips: [0, -0.3, -0.24], lean: [-0.06, 0, 0], belly: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [0.12, 0, 0], shrug: [0.4, 0.4], flaps: [-0.3] })],
  [third - 0.12, from(OPEN, { ...both([1.12, 4.2, 0.86], [3.1, 3.2, 0.1], 4.35), ...LOAD, hips: [0, -0.34, -0.36], lean: [-0.12, 0, 0], belly: [-0.15, 0, 0], chest: [-0.26, 0, 0], head: [0.2, 0, 0], shrug: [0.4, 0.4], flaps: [-0.3] })],
  [third, from(OPEN, { ...both([1, 4.1, 2.05], [2.8, 3.5, 1.3], 4.6), ...LOAD, footR: [0.16, -0.42, 0, 0.3], hips: [0, -0.3, 0.2], lean: [0.16, 0, 0], belly: [0.16, 0, 0], chest: [0.2, 0, 0], head: [-0.3, 0, 0] }), "hit"],
  // It carries him on, almost onto his face.
  [third + 0.18, from(OPEN, { ...both([0.85, 1.7, 2.05], [2.6, 2.8, 1], 5.6), ...LOAD, footR: [0.16, -0.42, 0, 0.5], hips: [0, -0.5, 0.26], lean: [0.32, 0, 0], belly: [0.26, 0, 0], chest: [0.36, 0, 0], head: [-0.4, 0, 0], flaps: [0.6] })],
  [third + 0.45, LANDED], [third + 0.451, from(LANDED, both([1, 1.06, 1.75], [2.7, 2.5, 0.8], 0))],
  [third + 0.8, from(OPEN, { ...both([1.25, 1.06, 1.45], [2.8, 2.4, 0.4], 0), ...LOAD, hips: [0, -0.34, 0], lean: [0.16, 0, 0], belly: [0.08, 0, 0], chest: [0.16, 0.04, 0], head: [-0.18, 0, 0] })],
  [BOXES.seconds, GUARD],
];
/** Seconds before a throw in which the box comes out of the shoulder, and how large it is in the hand. */
export function heldBox(t: number): { side: 1 | -1; share: number } | null {
  for (const { at, side } of BOXES.throws) if (side !== 0 && t > at - 0.5 && t <= at) return { side, share: smooth(at - 0.5, at - 0.36, t) };
  return null;
}
/** What the throws have cost him: each shoulder is smaller, the box on his back is gone, until he pushes new ones up. */
function robbed(rig: Rig, t: number): void {
  const back = 1 - smooth(BOXES.seconds - 0.45, BOXES.seconds, t);
  for (const { at, side } of BOXES.throws) {
    const gone = smooth(at - 0.5, at - 0.36, t) * back;
    if (side !== 0) rig.size(`b-pad${side > 0 ? "L" : "R"}`, 1 - 0.17 * gone);
  }
  const { grips, up } = HEAVES;
  if (t < grips) return;
  if (t > third) return void rig.size("b-hunchL", Math.max(0.001, 1 - back));
  rig.size("straps", smooth(grips, up, t));
  // It lies between his two fists, on its broad side.
  const [left, right] = [rig.point("handL", KNUCKLES), rig.point("handR", flipped(KNUCKLES))];
  const between = new Vector3(...left).add(new Vector3(...right)).multiplyScalar(0.5);
  const [own, turn] = [new Vector3(), new Quaternion()];
  rig.world("b-hunchL").decompose(own, turn, new Vector3());
  const k = smooth(grips, up, t);
  const lies = new Quaternion().setFromEuler(new Euler(0.3 * smooth(third - 0.13, third, t) - 0.12, 0, Math.PI / 2, "YXZ"));
  put(rig, "b-hunchL", own.lerp(between.add(new Vector3(0, 0.1, 0.12)), k), turn.slerp(lies, k));
}
/** The flat of a left clawed hand that strikes and points, where it was modelled. */
const KNUCKLES: Three = [1.36, 0.72, 0.08];

// ---------- The stamp ----------

/** As a wrestler stamps: all of him over his left leg, the right one high out to the side, both arms spread low for balance. */
const RAISED = from(OPEN, {
  hips: [0.36, -0.16, -0.08], lean: [0, 0, -0.16], belly: [0.02, 0, -0.1], chest: [0.02, 0, -0.08], head: [-0.2, 0, 0.12], footL: [0, 0.06, 0, 0], footR: [0.42, 0.34, 0.78, 0.1],
  handL: [2.85, 2.2, 0.7], handR: [-2.95, 2.75, 0.3], elbowL: [3.2, 2.9, -0.5], elbowR: [-3.4, 3.6, -0.5], fistL: [0, 0, 0.5], fistR: [0, 0, -0.7], shrug: [0, 0.8], open: [0.7, 0.7], flaps: [-0.2],
});
const STAMPED = from(OPEN, {
  hips: [-0.06, -0.46, 0.06], lean: [0.16, 0, -0.03], belly: [0.14, 0, 0], chest: [0.26, 0, 0], head: [0.14, 0, 0], footL: [0.06, 0.02, 0, 0], footR: [0.12, 0.4, 0, 0],
  handL: [2.2, 2.12, 0.9], handR: [-2.2, 2.05, 0.9], elbowL: [3, 2.7, -0.5], elbowR: [-3, 2.6, -0.5], shrug: [-0.4, -0.4], flaps: [0.6],
});
/** Bent, with both forearms over his head against his own boxes; the bottle hangs free below them. */
const ROOF = from(OPEN, {
  hips: [0, -0.4, -0.06], lean: [0.12, 0, 0], belly: [0.12, 0, 0], chest: [0.2, 0.05, 0], head: [0.24, 0, 0], footL: [0.1, 0.12, 0, 0], footR: [0.14, 0.34, 0, 0],
  handL: [0.34, 5.12, 0.98], handR: [-0.34, 5.02, 0.2], elbowL: [3.2, 5.1, 0.9], elbowR: [-3.2, 5, 0.3], fistL: [0, 0, -0.12], fistR: [0, 0, 0.12], shrug: [0.9, 0.9], flaps: [0.35],
});
/** A box comes down in the hall, and he starts at it. */
const flinches = (t: number): number => {
  let much = 0;
  for (let i = 0; i < RAIN.places; i++) {
    const since = t - RAIN.stamps - RAIN.first - i * RAIN.between;
    if (since > 0) much += Math.exp(-since * 13) * Math.min(1, since * 45) * (0.7 + 0.5 * (i % 2));
  }
  return much;
};
function flinching(p: Posture, t: number): Posture {
  const much = flinches(t);
  if (much < 0.01) return p;
  const [x, y, z] = p.hips;
  return { ...p, hips: [x, y - 0.05 * much, z], chest: [p.chest[0] + 0.05 * much, p.chest[1], p.chest[2]], head: [p.head[0] + 0.12 * much, p.head[1], p.head[2] + 0.04 * much], handL: [p.handL[0], p.handL[1] - 0.07 * much, p.handL[2]], handR: [p.handR[0], p.handR[1] - 0.09 * much, p.handR[2]] };
}
const rain: readonly Key[] = [
  [0, GUARD],
  [0.3, from(OPEN, { hips: [-0.12, -0.36, 0.02], lean: [0.14, 0, -0.04], chest: [0.26, 0, 0], head: [-0.1, 0, 0], footL: [0.08, 0.1, 0, 0], footR: [0.1, -0.16, 0, 0.06], handL: [1.6, 1.85, 1.1], handR: [-1.5, 1.6, 1.1] })],
  [0.82, RAISED],
  [1.05, from(RAISED, { hips: [0.4, -0.13, -0.1], lean: [-0.02, 0, -0.19], chest: [-0.02, 0, -0.1], head: [-0.26, 0, 0.16], footR: [0.46, 0.36, 0.92, 0.14], handL: [2.9, 2.15, 0.7], handR: [-3, 2.95, 0.3] })],
  [RAIN.stamps, STAMPED, "hit"],
  [RAIN.stamps + 0.14, from(STAMPED, { hips: [-0.05, -0.36, 0.05], chest: [0.2, 0, 0], head: [0.02, 0, 0], handL: [2.2, 1.95, 0.9], handR: [-2.2, 1.95, 0.9] })],
  [RAIN.stamps + 0.34, from(STAMPED, { hips: [-0.03, -0.44, 0.04], chest: [0.22, 0, 0], head: [-0.05, 0, 0], handL: [2.2, 1.75, 0.9], handR: [-2.2, 1.75, 0.9] })],
  // One look up at what he has called, and he ducks under it.
  [RAIN.stamps + 0.56, from(STAMPED, { hips: [0, -0.24, -0.04], lean: [0.02, 0, 0], belly: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.5, 0.12, 0], handL: [2.3, 2.5, 1.1], handR: [-2.3, 2.4, 1.1] })],
  [RAIN.stamps + 0.88, ROOF],
  [RAIN.stamps + 1.35, from(ROOF, { hips: [0.05, -0.46, -0.06], chest: [0.24, -0.05, 0.02], head: [0.3, -0.05, 0] })],
  [RAIN.stamps + 1.95, from(ROOF, { hips: [-0.04, -0.5, -0.05], chest: [0.28, 0.06, -0.02], head: [0.34, 0.06, 0] })],
  // He peers out from under it whether that was all.
  [RAIN.stamps + 2.2, from(OPEN, { hips: [0, -0.32, -0.04], lean: [0.1, 0, 0], chest: [0.16, 0.12, 0], head: [-0.2, 0.3, 0.06], footL: [0.1, 0.12, 0, 0], footR: [0.12, 0.1, 0, 0], handL: [1.5, 3.2, 1.7], handR: [-1.1, 3.2, 1.5] })],
  [RAIN.seconds, GUARD],
];

// ---------- His name in the air ----------

const [level, slanted] = LABEL.strokes;
/** Metres from a wrist to the knuckles, which are the tip of the pen. */
const PEN = 0.95;
/** A wrist and the way its fist points as he writes; both in his own metres. */
const pen = (k: number, slant: boolean): { hand: Three; fist: Three } => {
  if (!slant) {
    // Drawn from the left hip like a sword, and round him to the right.
    const angle = lerp(1.35, -1.3, k);
    const far = 1.35 + 0.6 * Math.sin(Math.PI * Math.min(1, k * 0.62 + 0.04));
    return { hand: [Math.sin(angle) * far - 0.35, 1.62 + 0.16 * k, Math.cos(angle) * far + 0.45], fist: [-1.5, lerp(1.75, -1.35, k), 0] };
  }
  // With the left one from above his shoulder, before him, down to his right foot.
  const [a, b, c] = [(1 - k) ** 2, 2 * k * (1 - k), k * k];
  const [from_, over, to] = [[1.85, 5.15, 0.15], [2, 3.7, 3], [-0.5, 1.4, 1.95]] as const;
  const hand = [0, 1, 2].map((i) => from_[i]! * a + over[i]! * b + to[i]! * c) as unknown as Three;
  return { hand, fist: [lerp(-2.95, -1, k ** 0.8), lerp(0.7, -0.75, k), 0] };
};
const writes = (k: number, slant: boolean): Partial<Posture> => {
  const { hand, fist } = pen(k, slant);
  return slant ? { handL: hand, fistL: fist } : { handR: hand, fistR: fist };
};
/** Both fists where he says, over the ground: while the one writes, he leans on the other. */
const WRITING = from(GUARD, {
  floor: [1, 1], elbowR: [-2.7, 2.3, 0.9], footL: [0.14, 0.4, 0, 0], footR: [0.14, -0.36, 0, 0], handL: [1.82, 1.06, 0.8], handR: [-1.75, 1.06, 0.85], fistR: [0, -0.1, 0],
});
const twist = (much: number): Partial<Posture> => ({ lean: [0.08, much * 0.16, 0], belly: [0.06, much * 0.18, 0], chest: [0.12, much * 0.3, 0], head: [-0.16, much * -0.36, 0] });
const label: readonly Key[] = [
  [0, GUARD],
  // The fist leaves the bottle to the right first, then sinks across to the left hip.
  [0.26, from(WRITING, { ...twist(-0.9), hips: [-0.08, -0.26, 0.02], handR: [-1.75, 2.1, 1.2], fistR: [-0.9, -0.7, 0] })],
  [0.7, from(WRITING, { ...twist(1.6), ...writes(0, false), hips: [0.12, -0.4, -0.12], elbowR: [-1.6, 1.9, 2.6], shrug: [0, 0.4] })],
  // Held there, coiled: the longest line of his whole body points at where the stroke begins.
  [level - LABEL.takes, from(WRITING, { ...twist(2), ...writes(0, false), hips: [0.16, -0.46, -0.16], elbowR: [-1.6, 1.9, 2.6], shrug: [0, 0.6], flaps: [-0.2] })],
  [level, from(WRITING, { ...twist(-1.6), ...writes(1, false), hips: [-0.1, -0.28, 0.12], elbowR: [-2.9, 2.5, -0.6], flaps: [0.5] }), "hit"],
  [level + 0.18, from(WRITING, { ...twist(-2.1), handR: [-2.45, 2, 0.1], fistR: [-1.6, -1.9, 0], hips: [-0.14, -0.32, 0.14], elbowR: [-2.9, 2.5, -1], flaps: [0.4] })],
  // It swings back and takes his weight, and the left one goes up.
  [level + 0.5, from(WRITING, { ...twist(-0.7), handR: [-1.95, 1.3, 0.8], fistR: [-0.2, -0.4, 0], handL: [2.2, 2.5, 0.9], fistL: [-0.8, 0.4, 0], hips: [-0.12, -0.3, 0.02] })],
  [slanted - LABEL.takes - 0.3, from(WRITING, { ...twist(1.2), ...writes(0, true), hips: [-0.06, -0.12, -0.14], lean: [-0.02, 0.18, -0.06], belly: [-0.04, 0.2, -0.05], chest: [-0.12, 0.3, 0.02], head: [-0.02, -0.4, 0], elbowL: [3.2, 4, 0.2], shrug: [0.9, 0] })],
  [slanted - LABEL.takes, from(WRITING, { ...twist(1.4), ...writes(0, true), hips: [-0.02, -0.08, -0.22], lean: [-0.06, 0.2, -0.06], belly: [-0.08, 0.24, -0.05], chest: [-0.2, 0.38, 0.04], head: [0.06, -0.46, 0], footR: [0.14, -0.36, 0, 0.15], elbowL: [3.2, 4, 0.2], shrug: [1, 0], flaps: [-0.3] })],
  [slanted, from(WRITING, { ...twist(-1.5), ...writes(1, true), hips: [-0.12, -0.46, 0.16], chest: [0.32, -0.45, -0.08], head: [-0.24, 0.4, 0], footR: [0.14, -0.36, 0, 0.3], elbowL: [2.6, 2.6, 2], flaps: [0.6] }), "hit"],
  [slanted + 0.2, from(WRITING, { ...twist(-1.9), handL: [-0.7, 1.15, 1.75], fistL: [-0.5, -0.9, 0], hips: [-0.16, -0.54, 0.16], chest: [0.38, -0.55, -0.1], head: [-0.24, 0.5, 0], footR: [0.14, -0.36, 0, 0.35], elbowL: [2.6, 2.4, 2], flaps: [0.5] })],
  // The arm lies there for a while, heavy, before he draws it in and stands on it again.
  [slanted + 0.62, from(WRITING, { ...twist(-1.3), handL: [0.1, 1.1, 1.95], fistL: [-0.2, -0.5, 0], hips: [-0.12, -0.46, 0.08], chest: [0.3, -0.3, -0.05], head: [-0.16, 0.3, 0], elbowL: [2.8, 2.4, 1.6], flaps: [0.2] })],
  [slanted + 1.15, from(WRITING, { ...twist(-0.4), handL: [1.3, 1.25, 1.5], fistL: [-0.1, 0, 0], handR: [-1.5, 1.5, 1.2], fistR: [-0.2, 0, 0], hips: [0, -0.32, -0.02], chest: [0.22, 0, 0] })],
  [LABEL.seconds, GUARD],
];
/** What is drawn of a stroke by now, and where the knuckles are that draw it, in his own metres. */
export function stroke(t: number): { slant: boolean; share: number; tip: Three } | null {
  for (const [i, when] of LABEL.strokes.entries()) {
    if (t < when - LABEL.takes || t > when) continue;
    const share = ((t - when + LABEL.takes) / LABEL.takes) ** 1.6;
    const { hand, fist: [x, y] } = pen(share, i === 1);
    const flat = -Math.sin(x) * PEN;
    return { slant: i === 1, share, tip: [hand[0] + flat * Math.sin(y), hand[1] - Math.cos(x) * PEN, hand[2] + flat * Math.cos(y)] };
  }
  return null;
}
/** The writing fist keeps to its curve, not to the straight way from key to key. */
function writing(p: Posture, t: number): Posture {
  const now = stroke(t);
  return now ? { ...p, ...writes(now.share, now.slant) } : p;
}

// ---------- Coming apart, and all together again ----------

const RISEN = from(OPEN, {
  hips: [0, -0.02, -0.06], lean: [-0.08, 0, 0], belly: [-0.1, 0, 0], chest: [-0.24, 0, 0], head: [0.02, 0, 0], footL: [0.24, 0.12, 0, 0], footR: [0.24, 0, 0, 0],
  handL: [2.75, 4.3, 0.5], handR: [-2.75, 4.3, 0.5], elbowL: [3, 2.6, -0.4], elbowR: [-3, 2.6, -0.4], fistL: [-0.2, 0, 0.3], fistR: [-0.2, 0, -0.3], shrug: [0.6, 0.6], open: [0.5, 0.5], flaps: [0.5],
});
/** Burst up out of the heap: the breast first, both arms flung out sideways and low. */
const FLUNG = from(OPEN, {
  hips: [0, -0.1, 0.06], lean: [0.06, 0, 0], belly: [-0.04, 0, 0], chest: [-0.12, 0, 0], head: [-0.36, 0, 0], footL: [0.24, 0.16, 0, 0], footR: [0.24, -0.14, 0, 0],
  handL: [2.85, 2.3, -0.1], handR: [-2.85, 2.3, -0.1], elbowL: [3.2, 3.4, -0.8], elbowR: [-3.2, 3.4, -0.8], floor: [1, 1], fistL: [0, 0, 0.9], fistR: [0, 0, -0.9], open: [0.8, 0.8], shrug: [0.3, 0.3], flaps: [0.7],
});
const { falls, bursts } = COLLAPSE;
const collapse: readonly Key[] = [
  [0, GUARD],
  // He stretches up, as if he had lost hold of himself, and sways.
  [0.3, from(OPEN, { hips: [0.05, 0, -0.1], lean: [-0.06, 0, 0.05], belly: [-0.06, 0, 0.05], chest: [-0.2, 0.05, 0.08], head: [-0.3, 0, 0.16], handL: [2.1, 2.6, 0.3], handR: [-1.95, 2.9, 0.4], shrug: [0.6, 0.6], open: [0.8, 0.8] })],
  [falls, from(OPEN, { hips: [-0.05, -0.06, -0.06], lean: [0, 0, -0.06], belly: [0, 0, -0.06], chest: [0.05, 0, -0.1], head: [0.3, 0, -0.14], handL: [2, 1.9, 0.4], handR: [-2.05, 2, 0.3], open: [1, 1] })],
  [falls + 0.7, from(OPEN, { hips: [0, -0.6, 0], chest: [0.4, 0, 0], head: [0.5, 0, 0], handL: [1.9, 1.2, 0.4], handR: [-1.9, 1.2, 0.4] })],
  [bursts - 0.3, from(OPEN, { hips: [0, -0.55, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], handL: [1.7, 1.4, 0.6], handR: [-1.7, 1.4, 0.6] })],
  [bursts + 0.3, FLUNG],
  [bursts + 0.5, from(FLUNG, { hips: [0.05, -0.16, 0.14], lean: [0.12, 0, 0.03], chest: [0.02, 0.1, 0.04], head: [-0.3, 0.1, 0], handL: [2.75, 2.35, 0.1], handR: [-2.8, 2.1, 0.2], fistL: [0, 0, 0.7], fistR: [0, 0, -0.7] })],
  // Too much of a rush: one step has to catch it, and the left arm swings on.
  [bursts + 0.86, from(OPEN, { hips: [0.12, -0.44, 0.24], lean: [0.2, 0.08, 0.05], belly: [0.12, 0.06, 0], chest: [0.3, 0.14, 0.05], head: [-0.1, -0.16, 0], footL: [0.16, 0.66, 0, 0], footR: [0.2, -0.28, 0, 0.3], handL: [2, 1.5, 1.4], handR: [-2.5, 2.1, -0.1], flaps: [0.5] })],
  [bursts + 1.3, from(OPEN, { hips: [0.06, -0.3, 0.08], lean: [0.12, 0, 0], chest: [0.2, 0.04, 0], head: [-0.14, 0, 0], footL: [0.12, 0.5, 0, 0], footR: [0.16, -0.24, 0, 0], handL: [1.9, 1.5, 1.1], handR: [-1.8, 1.8, 0.9], flaps: [0.2] })],
  [COLLAPSE.seconds, GUARD],
];

const [one, two, three] = RISE.strikes;
/** His face held out, with the name on it still to be read. */
const SHOWN = from(OPEN, {
  hips: [0, -0.2, 0.02], lean: [0.06, 0, 0], belly: [0.02, 0, 0], chest: [0, 0, 0], head: [0.02, 0, 0], footL: [0.18, 0.12, 0, 0], footR: [0.18, -0.1, 0, 0],
  handL: [2.3, 2, 0.5], handR: [-2.3, 2, 0.5], open: [0.8, 0.8], flaps: [0.4],
});
/** Struck in the face from one side and from the other. */
const struck = (way: 1 | -1, more = 0): Posture => from(SHOWN, {
  hips: [way * -0.05, -0.24 - more, -0.1], lean: [-0.02, way * 0.05, 0], chest: [-0.1, way * 0.16, way * 0.05], head: [-0.24, way * 0.42, way * 0.2], handL: [2.45, 2.2, 0.4], handR: [-2.45, 2.2, 0.4], flaps: [0.7],
});
const rise: readonly Key[] = [
  [0, from(RISEN, { hips: [0, -0.4, 0] })], [RISE.stacks, from(RISEN, { hips: [0, -0.4, 0], chest: [0.2, 0, 0] })],
  [RISE.stacks + RISE.lasts, RISEN],
  [RISE.stacks + RISE.lasts + 0.16, from(RISEN, { chest: [-0.28, 0, 0], head: [0.06, 0, 0], handL: [2.8, 4.4, 0.4], handR: [-2.8, 4.4, 0.4] })],
  [one - 0.06, SHOWN], [one + 0.06, struck(1)], [two - 0.04, from(SHOWN, { head: [0, 0.1, 0] })], [two + 0.06, struck(-1)], [three - 0.03, from(SHOWN, { head: [-0.02, -0.1, 0] })], [three + 0.07, struck(1, 0.06)],
  // He finds the bottle open, and lays his fist before it.
  [three + 0.3, from(OPEN, { hips: [0.02, -0.28, -0.06], lean: [0.08, 0, 0], belly: [0.08, 0, 0], chest: [0.18, 0.02, 0], head: [0.5, 0, 0.06], handL: [2, 1.6, 0.8], handR: [-2.2, 2.7, 1.5], elbowR: [-3, 2.6, 0.4] })],
  [RISE.covers, from(GUARD, { hips: [0.05, -0.24, -0.1], chest: [0.2, 0.08, -0.03], head: [0.1, 0, 0], handR: [-0.5, 2.62, 1.12] }), "hit"],
  [RISE.seconds, GUARD],
];

// ---------- What he loses at each mark ----------

const GRIPS: Arm = { hand: [1.7, 4.55, -0.25], elbow: [3.4, 4, 0.7], fist: [0.9, 0.9, 0] };
/** The box behind his right shoulder goes: he claps a hand on the place, too late. */
const breaks2: readonly Key[] = [
  [0, GUARD],
  [0.2, from(OPEN, { hips: [0.06, -0.2, -0.2], lean: [-0.06, 0, 0.04], belly: [-0.08, 0, 0.04], chest: [-0.16, -0.16, 0.12], head: [0, -0.5, 0.12], handR: [-2.3, 3, 0.8], handL: [2.1, 1.7, 0.8], shrug: [0, 1], flaps: [0.4] })],
  [0.5, from(OPEN, { ...arms(-1, GRIPS), hips: [0.08, -0.34, -0.12], lean: [0.08, 0, 0.05], belly: [0.06, -0.06, 0.05], chest: [0.12, -0.2, 0.14], head: [0.1, -0.7, 0.12], shrug: [0, 1.2] })],
  [BREAKS.bursts - 0.08, from(OPEN, { ...arms(-1, GRIPS), hips: [0.1, -0.38, -0.12], lean: [0.1, 0, 0.05], belly: [0.08, -0.08, 0.05], chest: [0.16, -0.24, 0.16], head: [0.14, -0.74, 0.12], shrug: [0, 1.4] })],
  [BREAKS.bursts + 0.08, from(OPEN, { hips: [-0.06, -0.3, 0.12], lean: [0.14, 0.06, -0.04], belly: [0.12, 0.08, -0.04], chest: [0.26, 0.24, -0.12], head: [-0.1, 0.1, -0.1], handR: [-2.6, 2.6, 0.7], elbowR: [-3.2, 3.2, -0.4], handL: [2, 1.4, 1], shrug: [0, -0.4], open: [0, 1], flaps: [0.8] })],
  // One shake of the head, and he looks at who did that.
  [BREAKS.bursts + 0.34, from(OPEN, { hips: [0, -0.32, 0.04], chest: [0.2, 0.06, -0.04], head: [0.1, 0.4, 0.1], handR: [-2.1, 1.7, 0.9] })],
  [BREAKS.bursts + 0.56, from(OPEN, { hips: [0, -0.3, 0.02], chest: [0.2, 0, 0], head: [0, -0.34, -0.08], handR: [-1.7, 1.9, 1.1] })],
  [BREAKS.seconds, GUARD],
];
/** Down on both fists, swelling, until the embers break through him. */
const HUNCHED = from(OPEN, {
  hips: [0, -0.6, 0.02], lean: [0.24, 0, 0], belly: [0.22, 0, 0], chest: [0.34, 0, 0], head: [0.36, 0, 0], footL: [0.2, 0.2, 0, 0], footR: [0.2, -0.4, 0, 0.2],
  handL: [1.75, 1.06, 1.5], handR: [-1.75, 1.06, 1.5], elbowL: [3.2, 2.6, 0], elbowR: [-3.2, 2.6, 0], floor: [1, 1], shrug: [0.6, 0.6], flaps: [0.2],
});
const breaks3: readonly Key[] = [
  [0, GUARD],
  [0.28, HUNCHED],
  [BREAKS.bursts - 0.1, from(HUNCHED, { hips: [0, -0.52, 0], chest: [0.42, 0, 0], head: [0.46, 0, 0], shrug: [1.2, 1.2] })],
  [BREAKS.bursts + 0.06, from(HUNCHED, { hips: [0, -0.4, 0.1], lean: [0.14, 0, 0], belly: [-0.04, 0, 0], chest: [-0.18, 0, 0], head: [-0.6, 0, 0], shrug: [-0.4, -0.4], flaps: [1] }), "hit"],
  [BREAKS.bursts + 0.4, from(HUNCHED, { hips: [0.05, -0.44, 0.08], lean: [0.16, 0, 0.02], belly: [0, 0, 0.02], chest: [-0.1, 0.08, 0.04], head: [-0.5, 0.3, 0.1], shrug: [0, 0], flaps: [0.7] })],
  [BREAKS.bursts + 0.66, from(HUNCHED, { hips: [-0.03, -0.46, 0.04], lean: [0.18, 0, -0.02], belly: [0.06, 0, -0.02], chest: [0.02, -0.08, -0.04], head: [-0.36, -0.3, -0.1], shrug: [0, 0], flaps: [0.4] })],
  [BREAKS.seconds, GUARD],
];

/** The bottle has been hit in the open: both fists are far from it. */
const HIT = from(OPEN, { chest: [0, 0.05, 0], handL: [2, 1.9, 0.8], handR: [-2, 1.9, 0.8] });
const stagger: readonly Key[] = [
  [0, HIT],
  // The blow goes through him: the chest back, the arms out, what is loose flies.
  [0.14, from(OPEN, { hips: [0, -0.1, -0.24], lean: [-0.12, 0, 0], belly: [-0.16, 0, 0], chest: [-0.36, 0.14, 0.05], head: [-0.4, 0.2, 0.1], handL: [2.5, 2.8, 0.7], handR: [-2.6, 2.9, 0.8], open: [1, 1], flaps: [0.8], footR: [0.14, -0.3, 0.08, 0] })],
  [0.42, from(OPEN, { hips: [0.06, -0.3, -0.3], lean: [-0.02, 0, 0.05], belly: [0, 0, 0.04], chest: [0.02, 0.1, 0.08], head: [0.1, 0.1, 0.12], handL: [2.2, 1.9, 0.9], handR: [-2.3, 1.9, 0.7], footL: [0.12, 0.26, 0, 0], footR: [0.16, -0.58, 0, 0.1], flaps: [0.3] })],
  // Down on his right knee, both fists on the ground before him.
  [0.72, from(OPEN, { hips: [-0.04, -0.68, -0.14], lean: [0.22, 0, -0.03], belly: [0.18, 0, 0], chest: [0.3, 0, -0.04], head: [0.3, 0, 0], footL: [0.12, 0.42, 0, 0], footR: [0.1, -0.66, 0, 0.75], handL: [1.55, 1.06, 1.15], handR: [-1.6, 1.06, 1.05], floor: [1, 1], flaps: [0.7] })],
  [1.15, from(OPEN, { hips: [-0.04, -0.62, -0.16], lean: [0.18, 0, -0.02], belly: [0.12, 0, 0], chest: [0.14, 0.03, 0], head: [0.2, 0.05, 0.06], footL: [0.12, 0.42, 0, 0], footR: [0.1, -0.66, 0, 0.75], handL: [1.6, 1.06, 1.15], handR: [-1.62, 1.06, 1.05], floor: [1, 1], flaps: [0.55] })],
  [1.7, from(OPEN, { hips: [-0.04, -0.65, -0.15], lean: [0.2, 0, -0.02], belly: [0.14, 0, 0], chest: [0.2, -0.03, 0], head: [0.28, -0.05, -0.05], footL: [0.12, 0.42, 0, 0], footR: [0.1, -0.66, 0, 0.75], handL: [1.6, 1.06, 1.15], handR: [-1.62, 1.06, 1.05], floor: [1, 1], flaps: [0.6] })],
  [2.2, from(OPEN, { hips: [-0.04, -0.6, -0.12], lean: [0.2, 0, -0.02], belly: [0.12, 0, 0], chest: [0.16, 0.02, 0], head: [0.1, 0, 0], footL: [0.12, 0.42, 0, 0], footR: [0.1, -0.64, 0, 0.7], handL: [1.62, 1.06, 1.15], handR: [-1.62, 1.06, 1.05], floor: [1, 1], flaps: [0.4] })],
  [2.6, from(OPEN, { hips: [0.05, -0.34, 0], lean: [0.16, 0, 0], chest: [0.24, 0.06, 0], head: [-0.1, 0, 0], footL: [0.12, 0.34, 0, 0], footR: [0.12, -0.36, 0.1, 0.2], handL: [1.7, 1.06, 1], handR: [-1.3, 1.7, 1.4], floor: [1, 0], flaps: [0.2] })],
  [3, GUARD],
];
/** When he begins to come apart for good, when his name comes free, and when he has gone. */
export const DEATH = { crumbles: 1.3, frees: [2.45, 2.65, 2.85], burns: 3.1, seconds: 4.4 } as const;
const HOLDING = from(OPEN, {
  hips: [0, -0.4, -0.1], lean: [0.14, 0, 0], belly: [0.14, 0, 0], chest: [0.3, 0, 0], head: [0.5, 0, 0.05], handL: [0.95, 2.5, 1.15], handR: [-0.95, 2.4, 1.15], elbowL: [2.7, 1.8, 0.6], elbowR: [-2.7, 1.8, 0.6], open: [1, 1], flaps: [0.4],
});
const death: readonly Key[] = [
  [0, HIT],
  [0.16, from(OPEN, { hips: [0, -0.04, -0.24], lean: [-0.14, 0, 0], chest: [-0.36, 0.1, 0.05], head: [-0.5, 0.1, 0.1], handL: [2.4, 2.9, 0.8], handR: [-2.5, 3, 0.8], open: [1, 1], flaps: [0.9] })],
  // Both hands to the bottle, too late; he sinks over it.
  [0.6, HOLDING],
  [DEATH.crumbles - 0.25, from(HOLDING, { hips: [0, -0.62, -0.08], lean: [0.2, 0, 0.03], belly: [0.18, 0, 0], chest: [0.38, 0, 0.05], head: [0.62, 0, 0.1], handL: [0.95, 2.45, 1.15], handR: [-0.95, 2.35, 1.15], open: [0.6, 0.6], flaps: [0.3] })],
  // And lifts his face once more.
  [DEATH.crumbles, from(HOLDING, { hips: [0, -0.6, -0.1], lean: [0.12, 0, 0], belly: [0.1, 0, 0], chest: [0.16, 0, 0.02], head: [-0.2, 0, 0.04], handL: [1.05, 2.4, 1.15], handR: [-1.05, 2.3, 1.15], open: [0.8, 0.8], flaps: [0.3] })],
  [DEATH.crumbles + 0.7, from(OPEN, { hips: [0, -0.72, 0], lean: [0.2, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0] })],
  [DEATH.seconds, from(OPEN, { hips: [0, -0.72, 0], lean: [0.2, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0] })],
];

// ---------- On his feet ----------

const part = (v: number): number => v - Math.floor(v);
/** Metres to one round of both feet, and the share of it that a foot is on the ground; the left fist walks with the right foot. */
export const WALK = { stride: 2, down: 0.62, lands: 0.58, high: 0.24, knuckles: 0.5 } as const;
const stepOf = (k: number): readonly [ahead: number, up: number, roll: number] => {
  const { stride, down, lands, high } = WALK;
  if (k < down) return [lands - stride * k, 0, 0.45 * smooth(0.72, 1, k / down)];
  const s = (k - down) / (1 - down);
  const back = lands - stride * down;
  // It leaves and lands with some of the ground's own speed, so that neither end jerks.
  const pull = stride * (1 - down) * 0.35;
  return [lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s)), high * Math.sin(Math.PI * s) ** 0.9, lerp(0.45, 0, smooth(0, 0.4, s)) - 0.16 * Math.sin(Math.PI * smooth(0.45, 1, s))];
};
const phaseOf = ({ way, seed }: Moment): number => part(way / WALK.stride + seed * 0.37);
function walking(moment: Moment): Posture {
  const phase = phaseOf(moment);
  const { ahead, left } = moment.speed;
  const fast = Math.hypot(ahead, left);
  const [dz, dx] = fast > 0.05 ? [ahead / fast, left / fast] : [1, 0];
  const foot = (way: number, k: number, stands: number): Foot => {
    const [on, up, roll] = stepOf(part(k));
    return [0.1 + on * dx * way, on * dz + stands, up, roll * Math.max(0, dz)];
  };
  // Lowest just after a foot lands, highest as the other passes it; and he rolls over the foot that stands.
  const [bob, over] = [Math.cos((phase * 2 - 0.16) * TURN), Math.sin((phase + 0.06) * TURN)];
  const swing = Math.cos((phase - 0.05) * TURN);
  // The knuckles are set down ahead of him and stay there while he comes past them.
  const own = part(phase + 0.5 + 0.06);
  const { stride, knuckles } = WALK;
  const [far, near] = [1.28, 1.28 - stride * knuckles];
  const s = (own - knuckles) / (1 - knuckles);
  const on = (own < knuckles ? far - stride * own : lerp(near, far, smooth(0, 1, s))) - 0.78;
  const lifts = own < knuckles ? 0 : Math.sin(Math.PI * s);
  const fist: Three = [1.76 + 0.18 * lifts + on * dx, 1.06 + 0.42 * lifts, 0.78 + on * dz];
  const pull = own < knuckles ? 0 : Math.sin(Math.PI * s);
  return from(GUARD, {
    footL: foot(1, phase, 0), footR: foot(-1, phase + 0.5, 0),
    hips: [0.12 * over, -0.24 - 0.05 * bob, -0.04], lean: [0.12 + 0.015 * bob, -0.12 * swing, -0.05 * over], belly: [0.07, 0.05 * swing, 0.03 * over],
    chest: [0.16 + 0.03 * bob, 0.16 * swing, 0.05 * over], head: [-0.24 - 0.03 * bob, -0.13 * swing, 0.02 * over],
    handL: fist, fistL: [-0.5 * pull, 0.1, 0], handR: [-0.52, 2.68 - 0.04 * bob, 1.2], shrug: [0.25 * pull, 0.1 * Math.max(0, -bob)], flaps: [0.06 * bob],
  });
}

/** He breathes behind his fist, and once in every round he takes it away and looks whether the bottle is still there. */
function standing(t: number, mark = 0): Posture {
  const round_ = (t / STANDS.seconds) * TURN;
  // He is out of breath after each mark.
  const k = round_ * (2 + mark);
  const [air, late, shift] = [Math.sin(k) * (1 + mark * 0.35), Math.sin(k - 0.6) * (1 + mark * 0.3), Math.sin(round_)];
  const sees = looks(part(t / STANDS.seconds) * STANDS.seconds);
  return from(GUARD, {
    hips: [0.05 + 0.03 * shift, -0.16 + 0.018 * air, -0.14], lean: [0.07, 0, 0.012 * shift], belly: [0.05 - 0.02 * air + 0.04 * sees, 0, 0], chest: [0.14 - 0.045 * air + 0.06 * sees, 0.06 - 0.03 * sees, -0.03],
    head: [-0.16 + 0.04 * late + 0.62 * sees, -0.04 + 0.05 * Math.sin(round_ - 0.7) * (1 - sees), 0.1 * sees], handR: [-0.52 - 0.75 * sees, 2.68 + 0.035 * late - 0.2 * sees, 1.2 + 0.32 * sees], fistR: [0, 0, -0.25 * sees],
    shrug: [0.1 * late, 0.12 * late], flaps: [0.03 * late + 0.12 * sees], lids: [0.02 + 0.02 * late, 0, 0],
  });
}

// ---------- All together ----------

interface Moves extends Act { keys?: readonly Key[]; jolts?: readonly Jolt[] }
const EVERY: Readonly<Record<string, Moves>> = {
  idle: { seconds: STANDS.seconds, loops: true },
  walk: { seconds: 1.18, loops: true },
  stagger: { seconds: 3, loops: false, keys: stagger, jolts: [{ t: 0.01, much: 0.16, from: 2.6 }, { t: 0.7, much: 0.1, from: 0 }] },
  hammer: { seconds: HAMMER.seconds, loops: false, keys: hammer, jolts: [{ t: HAMMER.hits, much: 0.17, from: 0 }] },
  swat: { seconds: SWAT.seconds, loops: false, keys: swat, jolts: [{ t: 0.97, much: 0.06, from: 0 }, { t: ONE.to + 0.04, much: 0.07, from: 1 }, { t: 1.97, much: 0.06, from: 0 }, { t: TWO.to + 0.04, much: 0.08, from: 1 }] },
  boxes: { seconds: BOXES.seconds, loops: false, keys: boxes, jolts: [...BOXES.throws.flatMap(({ at, side }) => [{ t: at - (side ? 0.44 : 0.7), much: 0.07, from: 4 }, { t: at + 0.02, much: 0.05, from: 4 }]), { t: third + 0.4, much: 0.09, from: 0 }] },
  collapse: { seconds: COLLAPSE.seconds, loops: false, keys: collapse, jolts: [{ t: 0.12, much: 0.06, from: 0 }, { t: 0.32, much: 0.08, from: 4.6 }, { t: bursts + 0.4, much: 0.1, from: 0 }, { t: bursts + 0.86, much: 0.1, from: 0 }] },
  rain: { seconds: RAIN.seconds, loops: false, keys: rain, jolts: [{ t: RAIN.stamps, much: 0.18, from: 0 }, ...[1, 4, 6].map((i) => ({ t: RAIN.stamps + RAIN.first + i * RAIN.between, much: 0.05, from: 4.6 }))] },
  label: { seconds: LABEL.seconds, loops: false, keys: label, jolts: [{ t: level + 0.03, much: 0.05, from: 2.5 }, { t: slanted + 0.03, much: 0.07, from: 1 }] },
};
const broken = (keys: readonly Key[]): Moves => ({ seconds: BREAKS.seconds, loops: false, keys, jolts: [{ t: 0.01, much: 0.1, from: 4 }, { t: BREAKS.bursts, much: 0.2, from: 3 }] });
/** All of them three times: as he is whole, and as he is after each mark on his bar. */
export const ACTS: Readonly<Record<string, Moves>> = {
  ...EVERY,
  rise: { seconds: RISE.seconds, loops: false, keys: rise, jolts: [{ t: RISE.stacks + RISE.lasts + 0.02, much: 0.1, from: 4.6 }, ...RISE.strikes.map((t) => ({ t, much: 0.05, from: 4 })), { t: RISE.covers, much: 0.08, from: 2.4 }] },
  // Only in the scene in which one meets him.
  meet: { seconds: MEETS.seconds, loops: false, jolts: MEET_JOLTS },
  death: { seconds: DEATH.seconds, loops: false, keys: death, jolts: [{ t: 0.01, much: 0.14, from: 2.6 }] },
  ...Object.fromEntries([2, 3].flatMap((n) => Object.entries(EVERY).map(([name, moves]) => [`${name}${n}`, moves]))),
  breaks2: broken(breaks2), breaks3: broken(breaks3),
};
const MEET = meetKeys(GUARD, OPEN);
/** What an act is, and how many marks he has lost by then. */
export function actOf(act: string): { name: string; mark: number } {
  const last = /[23]$/.exec(act);
  return { name: last ? act.slice(0, -1) : act, mark: act === "death" ? 2 : last ? Number(last[0]) - 1 : 0 };
}

/** How near a blow is, 0 to 1: embers flare by it, and the boxes of the limb that strikes stand apart. */
export const nears = (t: number, hits: number, fades = 0.5): number => smooth(hits - 0.6, hits - 0.1, t) * (1 - smooth(hits + 0.08, hits + fades, t));
const ARM = ["upper", "band", "foreA", "foreB", "fist"] as const;
const LEG = ["thigh", "shin", "foot"] as const;
const swells: Readonly<Record<string, (rig: Rig, t: number) => void>> = {
  hammer: (rig, t) => void (swell(rig, "L", ARM, nears(t, HAMMER.hits)), swell(rig, "R", ARM, nears(t, HAMMER.hits))),
  swat: (rig, t) => void (swell(rig, "L", ARM, nears(t, ONE.from + 0.1)), swell(rig, "R", ARM, nears(t, TWO.from + 0.1))),
  boxes: (rig, t) => void (swell(rig, "R", ARM, Math.max(nears(t, first, 0.3), nears(t, third, 0.3))), swell(rig, "L", ARM, Math.max(nears(t, second, 0.3), nears(t, third, 0.3)))),
  rain: (rig, t) => swell(rig, "R", LEG, nears(t, RAIN.stamps)),
  label: (rig, t) => void (swell(rig, "R", ARM, nears(t, level)), swell(rig, "L", ARM, nears(t, slanted))),
  breaks: (rig, t) => {
    for (const [side] of SIDES) swell(rig, side, [...ARM, "pad", "chest", "low", "thigh"], 1.2 * smooth(0.2, BREAKS.bursts - 0.05, t) * (1 - smooth(BREAKS.bursts, BREAKS.bursts + 0.5, t)));
  },
};

/** After each mark he hangs lower and more to one side, his head askew, his shoulders at two heights, his lids open. */
function tired(p: Posture, mark: number, time: number): Posture {
  if (mark === 0) return p;
  const k = mark / 2;
  const shiver = mark > 1 ? 0.007 * Math.sin(time * 37) : 0;
  return {
    ...p, lean: [p.lean[0] + 0.06 * k, p.lean[1], p.lean[2] + 0.05 * k], belly: [p.belly[0] + 0.05 * k, p.belly[1], p.belly[2] + 0.05 * k],
    chest: [p.chest[0] + 0.07 * k + shiver, p.chest[1], p.chest[2] + 0.05 * k + shiver], head: [p.head[0] - 0.08 * k, p.head[1], p.head[2] - 0.24 * k + shiver * 2],
    shrug: [p.shrug[0] + 0.45 * k, p.shrug[1] - 0.7 * k], lids: [p.lids[0] + 0.12 * k, p.lids[1] + 0.1 * k, p.lids[2] + 0.35 * k], flaps: [p.flaps[0] + 0.15 * k],
  };
}

export function pose(rig: Rig, called: string, t: number, moment: Moment): void {
  const { keys, jolts } = ACTS[called] ?? {};
  const { name: act, mark } = actOf(called);
  let p = act === "walk" ? walking(moment) : act === "meet" ? postureAt(MEET, t) : keys ? between(keys, t) : standing(t, mark);
  if (act === "swat") p = sweep(p, t);
  if (act === "label") p = writing(p, t);
  if (act === "hammer") p = strain(p, smooth(0.7, 1, t) * (1 - smooth(1.05, 1.1, t)), moment.time);
  if (act === "rain") p = flinching(strain(p, smooth(0.75, 1, t) * (1 - smooth(1.05, 1.1, t)), moment.time), t);
  if (act === "breaks") p = strain(p, 2 * smooth(0.3, BREAKS.bursts - 0.1, t) * (1 - smooth(BREAKS.bursts - 0.03, BREAKS.bursts, t)), moment.time);
  if (act === "death") p = strain(p, 1.4 * smooth(0.6, 0.8, t) * (1 - smooth(1, 1.2, t)), moment.time);
  // What he has just lost is still on him until it bursts.
  const lost = act === "breaks" && t < BREAKS.bursts ? mark - 1 : mark;
  take(rig, tired(p, act === "breaks" ? mark - 1 + smooth(BREAKS.bursts, BREAKS.seconds, t) : mark, moment.time));
  askew(rig, lost);
  swells[act]?.(rig, t);
  if (act === "walk") {
    // Each foot that lands shakes the boxes above it.
    const fast = Math.max(0.7, Math.hypot(moment.speed.ahead, moment.speed.left));
    const phase = phaseOf(moment);
    rattle(rig, 1, [0, 0.5].map((lands) => ({ t: 1 - (part(phase + lands) * WALK.stride) / fast, much: 0.045, from: 0 })));
  } else if (jolts) rattle(rig, t, jolts);
  const held = act === "boxes" ? heldBox(t) : null;
  // In the hand: clutched inside his clawed fingers. No other time is it there.
  for (const [side, way] of SIDES) if (held?.side === way) rig.move(`spare${side}`, 0, -0.36 * held.share, 0.1 * held.share).size(`spare${side}`, lerp(1.2, 3.5, held.share)).turn(`spare${side}`, 0.25, 0.4 * way, 0.2);
  else rig.size(`spare${side}`, 0.001);
  rig.size("straps", 0.001);
  if (act === "boxes") robbed(rig, t);
  if (act === "collapse" && t > falls) heap(rig, t, moment.time);
  if (act === "rise" && t < RISE.stacks + RISE.lasts) arrive(rig, t, moment.time);
  if (act === "death" && t > DEATH.crumbles) {
    loosen(rig, (i, body) => crumbling(i, body, t - DEATH.crumbles), 1 - smooth(DEATH.crumbles, DEATH.crumbles + 0.7, t));
    // Of the frame inside, the arms go out at once: nothing bare is left standing about.
    for (const [side] of SIDES) for (const limb of ["arm", "fore", "hand"]) rig.size(`e-${limb}${side}`, Math.max(0.001, 1 - smooth(DEATH.crumbles - 0.05, DEATH.crumbles + 0.12, t)));
    lifted(rig, smooth(DEATH.crumbles + 1, DEATH.crumbles + 1.3, t) * (1 - smooth(2.9, 3.6, t)), moment.time);
  }
  wear(rig, lost, moment.time);
  if (act === "meet") gather(rig, t);
  // His name: struck out as he comes, and free again when he goes.
  if (act === "rise" || act === "death") for (const i of [0, 1, 2] as const) {
    const drawn = act === "rise" ? smooth(RISE.strikes[i] - 0.04, RISE.strikes[i] + 0.08, t) : 1 - smooth(DEATH.frees[i], DEATH.frees[i] + 0.3, t);
    rig.size(`scratch${i}`, Math.max(0.001, drawn));
  }
}

/** Holding himself back trembles through him. */
function strain(p: Posture, much: number, time: number): Posture {
  if (much <= 0) return p;
  const shake = much * 0.02 * Math.sin(time * 43);
  return { ...p, chest: [p.chest[0] + shake, p.chest[1] + shake * 0.6, p.chest[2]], handL: [p.handL[0], p.handL[1] + shake * 1.5, p.handL[2]], handR: [p.handR[0], p.handR[1] - shake * 1.5, p.handR[2]] };
}

function heap(rig: Rig, t: number, time: number): void {
  const { pours, gathers, bursts: up, far } = COLLAPSE;
  lifted(rig, smooth(falls + 0.5, falls + 0.85, t) * (1 - smooth(up - 0.12, up + 0.1, t)), time);
  const embers = t < pours ? 1 - smooth(falls, falls + 0.35, t) : smooth(up, up + 0.4, t);
  if (t < pours) loosen(rig, (i, body) => {
    const down = falling(i, body, t - falls);
    const stir = smooth(pours - 0.45, pours, t);
    if (!down || stir === 0) return down;
    const own = lying(i, time, stir);
    return { at: own.at, turn: own.turn };
  }, embers);
  else if (t < gathers + 0.1) loosen(rig, (i) => pouring(i, time, (t - pours) / (gathers + 0.1 - pours), poured(t), far), embers);
  else if (t < up + 0.5) loosen(rig, (i, body) => stacking(i, body, lying(i, time, smooth(gathers + 0.1, up, t)), t - up, 0.44), embers);
}

/** Out of the dark above, box after box, into a heap; then up. */
function arrive(rig: Rig, t: number, time: number): void {
  const { lies, stacks, lasts } = RISE;
  loosen(rig, (i, body) => {
    const heaped = lying(i, time, smooth(lies, stacks, t));
    if (t > stacks) return stacking(i, body, heaped, t - stacks, lasts);
    const lands = 0.42 + 0.72 * (heaped.at.y / 2.2) + 0.12 * Math.abs(Math.sin(i * 2.9));
    const left = lands - t;
    if (left <= 0) {
      heaped.at.y += 0.14 * Math.abs(Math.sin(-left * 13)) * Math.exp(7 * left);
      return heaped;
    }
    const since = left / 0.7;
    heaped.at.y += 9 * since * (0.55 + 0.45 * since);
    return heaped;
  }, smooth(stacks, stacks + lasts, t));
}
