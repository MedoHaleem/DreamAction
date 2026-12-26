// All rules first: they lead round to one another, and may only be entered here.
import "../../../src/levels/foes";
import { BREAKS, DROP, POUND, ringsFor, strokesIn, SWEEP, sweepAt, THROW, TOLL, TWELVE } from "../../../src/levels/foes/bell";
import { type Act, lerp, type Moment, smooth, through } from "../../arena/creatures/rig";
import { FALLING, falling, MEETING, MEETS, meetsShine } from "./bell-meet";
import { arms, between, DOWNED, GAIT, type Key, phaseOf, type Posture, posture, rocked, STAND, step, type Three } from "./bell-rig";

/**
 * What the Toll does. Each act is a list of postures and the seconds it is in them. It weighs as much as a house: it sinks
 * before it rises, whatever it swings pulls it along, and what strikes arrives at full speed, on the second that the rules say.
 */

const tipped = (nod: number, more: Partial<Posture> = {}): Posture => posture(DOWNED, { bell: [0, -0.6, rocked(nod)], tip: [nod, 0, 0], ...more });
const kick = (l: number, r: number): Partial<Posture> => ({ footL: [0, 0.35 + l * 0.35, 0.12 + l * 0.3, -0.3 * l], footR: [0, 0.35 + r * 0.35, 0.12 + r * 0.3, -0.3 * r] });

// ---------- The attacks ----------

const [ring1, ring2] = TOLL.rings;
const swung = (roll: number, more: Partial<Posture> = {}): Posture => posture(STAND, {
  // The hips go the other way, or it would fall.
  bell: [roll * 0.55, -0.06 - Math.abs(roll) * 0.2, 0], tip: [0.03, -roll * 0.25, roll], floor: [0.45, 0.45], grip: [0.15 + Math.max(0, roll) * 1.2, 0.15 + Math.max(0, -roll) * 1.2],
  handL: [1.95 + Math.max(0, roll) * 0.5, 1.1 + Math.max(0, roll) * 1.1, 0.35], handR: [-1.95 + Math.min(0, roll) * 0.5, 1.1 - Math.min(0, roll) * 1.1, 0.35], ...more,
});
const TOLLS: readonly Key[] = [
  [0, STAND],
  [0.24, swung(-0.14, { eyes: [0.7, 0.7], brow: [0.6] })],
  [0.66, swung(0.44, { led: [1], clap: [0, 0.3], eyes: [0.55, 0.55], brow: [1] })],
  [0.8, swung(0.47, { led: [1], clap: [0, 0.34], eyes: [0.5, 0.5], brow: [1] })],
  // The bell has swung through and its wall meets the ball.
  [ring1, swung(-0.33, { led: [1], clap: [0, 0.44], eyes: [1.35, 1.35], brow: [-0.4] }), "slam"],
  [ring1 + 0.2, swung(-0.46, { led: [1], clap: [0, 0.1], eyes: [1.2, 1.2] })],
  // It swings itself out, while the ring runs; and then it winds up once more, the other way.
  [1.64, swung(0.2, { led: [1], clap: [0, 0.2], eyes: [0.8, 0.8] })],
  [2.3, swung(-0.16, { led: [1], clap: [0, -0.1], eyes: [0.75, 0.75], brow: [0.3] })],
  [2.98, swung(0.1, { bell: [0.05, -0.24, 0], led: [1], clap: [0, 0], eyes: [0.7, 0.7], brow: [0.6] })],
  [ring2 - 0.46, swung(-0.45, { led: [1], clap: [0, -0.3], eyes: [0.55, 0.55], brow: [1] })],
  [ring2 - 0.17, swung(-0.49, { led: [1], clap: [0, -0.34], eyes: [0.5, 0.5], brow: [1] })],
  [ring2, swung(0.33, { led: [1], clap: [0, -0.44], eyes: [1.35, 1.35], brow: [-0.4] }), "slam"],
  [ring2 + 0.2, swung(0.44, { led: [0.6], clap: [0, -0.1], eyes: [1.1, 1.1] })],
  [ring2 + 0.72, swung(-0.24, { eyes: [0.5, 0.5], brow: [-0.3] })],
  [ring2 + 1.2, swung(0.15, { eyes: [0.35, 0.35], brow: [-0.3] })],
  [ring2 + 1.65, swung(-0.08, { eyes: [0.6, 0.6] })],
  [TOLL.seconds, STAND],
];

const [hit1, hit2, hit3] = POUND.blows;
/** Where a wrist is when its fist stands on the floor so far ahead, so far to the left of the middle. */
const onFloor = (left: number, ahead: number, side: 1 | -1): Three => [left - side * 0.08, 0.85, ahead - 0.3];
const LOW: Partial<Posture> = { floor: [1, 1], eyes: [1.2, 1.2], brow: [1] };
/** On its toes: its heels come off the floor as it reaches up. */
const TIPTOE: Partial<Posture> = { plant: [1, 1], footL: [0.03, 0.02, 0, 0.42], footR: [0.03, 0.02, 0, 0.42] };
const FLAT: Partial<Posture> = { plant: [1, 1], footL: [0.03, 0.02, 0, 0], footR: [0.03, 0.02, 0, 0] };
const POUNDS: readonly Key[] = [
  [0, STAND],
  // The left fist goes down and back before it goes up.
  [0.22, posture(STAND, { bell: [-0.1, -0.2, 0], tip: [0.12, 0.2, -0.05], handL: [1.95, 1.05, -0.25], handR: [-1.9, 1.2, 0.5], brow: [0.6] })],
  [0.62, posture(STAND, { bell: [-0.16, -0.05, -0.12], tip: [-0.2, 0.4, 0.13], handL: [1.8, 3.55, 0.55], elbowL: [3.2, 2.9, -0.5], handR: [-1.85, 1.05, 0.7], grip: [0.55, 0], brow: [1], eyes: [0.7, 0.7] })],
  [0.84, posture(STAND, { bell: [-0.18, -0.03, -0.16], tip: [-0.25, 0.45, 0.16], handL: [1.82, 3.8, 0.35], elbowL: [3.2, 2.9, -0.6], handR: [-1.85, 1.0, 0.75], brow: [1], eyes: [0.7, 0.7] })],
  [hit1.at, posture(STAND, { bell: [0.05, -0.26, 0.4], tip: [0.33, -0.42, -0.06], ...LOW, floor: [1, 0], handL: onFloor(hit1.left, hit1.ahead, 1), elbowL: [2.4, 2.2, 0.6], handR: [-1.95, 1.35, -0.35], elbowR: [-2.6, 2.4, -1.2] }), "slam"],
  [hit1.at + 0.16, posture(STAND, { bell: [0.08, -0.3, 0.42], tip: [0.38, -0.46, -0.08], ...LOW, floor: [1, 0], handL: onFloor(hit1.left, hit1.ahead, 1), elbowL: [2.4, 2.2, 0.6], handR: [-2.0, 1.55, -0.45], elbowR: [-2.8, 2.6, -1.2] })],
  // The right one is already on its way up as the left one lets go.
  [1.62, posture(STAND, { bell: [0.16, -0.05, -0.12], tip: [-0.2, -0.4, -0.13], handR: [-1.8, 3.55, 0.55], elbowR: [-3.2, 2.9, -0.5], handL: [1.8, 1.05, 0.85], grip: [0, 0.55], brow: [1], eyes: [0.7, 0.7] })],
  [1.84, posture(STAND, { bell: [0.18, -0.03, -0.16], tip: [-0.25, -0.45, -0.16], handR: [-1.82, 3.8, 0.35], elbowR: [-3.2, 2.9, -0.6], handL: [1.85, 1.0, 0.75], brow: [1], eyes: [0.7, 0.7] })],
  [hit2.at, posture(STAND, { bell: [-0.05, -0.26, 0.4], tip: [0.33, 0.42, 0.06], ...LOW, floor: [0, 1], handR: onFloor(hit2.left, hit2.ahead, -1), elbowR: [-2.4, 2.2, 0.6], handL: [1.95, 1.35, -0.35], elbowL: [2.6, 2.4, -1.2] }), "slam"],
  [hit2.at + 0.14, posture(STAND, { bell: [-0.08, -0.3, 0.42], tip: [0.38, 0.46, 0.08], ...LOW, floor: [0, 1], handR: onFloor(hit2.left, hit2.ahead, -1), elbowR: [-2.4, 2.2, 0.6], handL: [1.95, 1.4, -0.4], elbowL: [2.8, 2.6, -1.2] })],
  // Both, from as far up as it reaches; it stands on its toes.
  [2.36, posture(STAND, { bell: [0, -0.24, 0], tip: [0.08, 0.05, 0], ...arms([1.95, 1.5, 0.4], [3, 2.2, -0.6]), brow: [1] })],
  [2.64, posture(STAND, { ...TIPTOE, bell: [0, 0.06, -0.16], tip: [-0.3, 0, 0], ...arms([1.36, 3.98, 0.88], [2.9, 3.0, 0.1]), brow: [1], eyes: [1.3, 1.3] })],
  [2.8, posture(STAND, { ...TIPTOE, bell: [0, 0.09, -0.2], tip: [-0.36, 0, 0], ...arms([1.28, 4.06, 0.84], [2.9, 3.0, 0.1]), brow: [1], eyes: [1.4, 1.4] })],
  [hit3.at, posture(STAND, { ...FLAT, bell: [0, -0.32, 0.42], tip: [0.36, 0, 0], ...LOW, ...arms(onFloor(0.56, hit3.ahead, 1), [2.4, 2, 0.3]) }), "slam"],
  [3.12, posture(STAND, { ...FLAT, bell: [0, -0.38, 0.46], tip: [0.43, 0, 0], ...LOW, ...arms(onFloor(0.56, hit3.ahead, 1), [2.4, 2, 0.3]), eyes: [0.5, 0.5] })],
  // Its fists slip apart under its own weight, and what hangs between them is the crack.
  [3.34, posture(STAND, { ...FLAT, bell: [0, -0.3, 0.2], tip: [0.16, 0, 0], ...LOW, ...arms(onFloor(1.35, 1.7, 1), [2.8, 1.9, 0]), eyes: [0.5, 0.5], brow: [-0.4] })],
  [3.62, posture(STAND, { ...FLAT, bell: [0, -0.36, 0.15], tip: [0.05, 0, 0.04], ...LOW, ...arms(onFloor(1.5, 1.45, 1), [2.8, 1.9, -0.2]), eyes: [0.35, 0.35], brow: [-0.6] })],
  [3.95, posture(STAND, { ...FLAT, plant: [0.6, 0.6], bell: [0, -0.28, 0.15], tip: [-0.02, 0, -0.03], ...LOW, ...arms(onFloor(1.5, 1.45, 1), [2.8, 1.9, -0.2]), eyes: [0.5, 0.5], brow: [-0.4] })],
  [4.24, posture(STAND, { ...FLAT, plant: [0.2, 0.2], bell: [0, -0.2, 0.08], tip: [0.05, 0, 0], ...arms([1.85, 1.0, 0.8]), grip: [0.35, 0.35], eyes: [1, 1] })],
  [POUND.seconds, STAND],
];

/** Its legs hang and tread the air. */
const air = (l: number, r: number): Partial<Posture> => ({ plant: [1, 1], footL: [0.02, 0.1 + l * 0.2, 0.1 + l * 0.25, 0.75 - l * 0.4], footR: [0.02, 0.1 + r * 0.2, 0.1 + r * 0.25, 0.75 - r * 0.4] });
/** The arms are drawn in as it falls, and come down after it. */
const TUCKED = arms([1.85, 1.6, 0.2], [2.8, 2.2, -0.9]);
const PALMS = arms([1.82, 0.85, 0.25], [2.3, 1.9, -0.6]);
const DROPS: readonly Key[] = [
  [0, STAND],
  [0.2, posture(STAND, { bell: [0, 0.02, 0], tip: [-0.08, 0, 0], ...arms([1.95, 1.2, 0.5]), grip: [0.4, 0.4] })],
  // It goes down on its haunches, fists far back.
  [0.6, posture(STAND, { bell: [0, -0.46, 0.02], tip: [0.16, 0, 0], ...arms([1.95, 1.75, -0.75], [2.9, 2.4, -0.6]), brow: [1], eyes: [0.6, 0.6] })],
  [0.76, posture(STAND, { bell: [0, -0.5, 0], tip: [0.2, 0, 0], ...arms([1.95, 1.8, -0.85], [2.9, 2.4, -0.6]), brow: [1], eyes: [0.6, 0.6] })],
  [DROP.leaps, posture(STAND, { lift: [0.12], bell: [0, -0.02, 0], tip: [-0.06, 0, 0], ...arms([1.8, 2.5, 0.75], [2.8, 2.2, 0.2]), brow: [1], eyes: [1.3, 1.3] })],
  // A low bow, its open mouth towards him all the way.
  [1.12, posture(STAND, { ...air(0.9, 0.1), lift: [1.7], tip: [-0.34, 0, 0.05], ...arms([1.9, 3.5, 0.5], [3, 2.9, -0.4]), grip: [0.6, 0.6], eyes: [1.3, 1.3] })],
  [1.45, posture(STAND, { ...air(0, 0.9), lift: [2.35], tip: [-0.3, 0.08, -0.05], ...TUCKED, eyes: [0.7, 0.7], brow: [1] })],
  [1.7, posture(STAND, { ...air(0.7, 0.2), lift: [2.2], tip: [-0.1, 0.03, 0.02], ...TUCKED, eyes: [0.6, 0.6], brow: [1] })],
  [DROP.lands, posture(DOWNED, { ...arms([1.68, 1.95, 0.3], [2.5, 2.5, -0.6]), grip: [0.5, 0.5], floor: [0, 0], eyes: [0, 0] }), "slam"],
  [2.13, posture(DOWNED, { ...PALMS, tip: [0.03, 0, 0.075], grip: [0.35, 0.35], eyes: [0, 0] }), "slam"],
  [2.27, posture(DOWNED, { tip: [-0.03, 0, -0.045], ...PALMS, eyes: [0, 0] })],
  [2.4, posture(DOWNED, { tip: [0.01, 0, 0.02], ...PALMS, eyes: [0, 0] })],
  [2.56, posture(DOWNED, { ...arms([2.0, 0.85, 0.5], [2.8, 1.6, -0.6]), eyes: [0.4, 0.4] })],
  // Its lip sticks in the floor. A heave, not enough of one, and a better one.
  [2.97, tipped(-0.36, { ...arms([1.75, 0.85, 1.15], [2.8, 1.6, -0.4]), ...kick(0.3, 0.1), eyes: [0.5, 0.5], brow: [1] })],
  [3.24, tipped(-0.05, { ...arms([1.8, 0.85, 1.1], [2.8, 1.6, -0.4]), ...kick(0, 0), eyes: [0.2, 0.2] }), "slam"],
  [3.42, tipped(-0.08, { ...arms([1.8, 0.85, 1.1], [2.8, 1.6, -0.4]), ...kick(0, 0), eyes: [0.5, 0.5] })],
  [3.86, tipped(-0.64, { ...arms([1.7, 0.85, 0.95], [2.8, 1.6, -0.4]), ...kick(1, 0.2), eyes: [0.8, 0.8], brow: [0.6] })],
  [4.14, tipped(-0.7, { ...arms([1.7, 0.85, 0.85], [2.8, 1.6, -0.4]), ...kick(0.1, 1), eyes: [0.8, 0.8], brow: [0.6] })],
  [4.42, tipped(-0.6, { ...arms([1.7, 0.85, 0.85], [2.8, 1.6, -0.4]), ...kick(0, 0.1), eyes: [1, 1], brow: [0.8] })],
  [4.82, posture(STAND, { grip: [0.3, 0.3], bell: [0, -0.3, -0.05], tip: [0.12, 0, 0.03], floor: [1, 1], ...arms([1.75, 0.95, 0.7], [2.8, 1.8, -0.6]), plant: [0.6, 0.6] })],
  [5.12, posture(STAND, { bell: [0, 0, 0], tip: [-0.05, 0, 0], ...arms([1.85, 1.2, 0.35]) })],
  [DROP.seconds, STAND],
];

/** Both fists on the rope, well before the lip. */
const HOLDS: Partial<Posture> = arms([0.3, 0.8, 1.95], [2.3, 1.3, 1.3], [0.3, -0.6, 0]);
/** Feet a stride apart. */
const ASTRIDE: Partial<Posture> = { plant: [1, 1], footL: [0.2, 0.04, 0, 0], footR: [0.2, 0.04, 0, 0] };
const THROWS: readonly Key[] = [
  [0, STAND],
  [0.2, posture(STAND, { plant: [1, 0], footL: [0.12, 0.02, 0.13, 0.1], bell: [0, -0.1, 0.06], tip: [0.16, 0, 0], led: [1], clap: [0.1, 0], ...arms([1.8, 1.05, 0.7]), brow: [0.5] })],
  [0.42, posture(STAND, { plant: [1, 1], footL: [0.2, 0.04, 0, 0], footR: [0.1, -0.1, 0.15, 0.1], bell: [0.06, -0.16, -0.12], tip: [-0.24, 0, 0.05], led: [1], clap: [-0.2, 0], ...arms([2.45, 1.75, 0.1], [3.1, 2.3, -1.1]), grip: [0.5, 0.5], eyes: [0.8, 0.8], brow: [0.8] })],
  // The ball is swung back until it lies against the hind wall, and the mouth opens towards him.
  // Its arms fly out and back like the wings of a gate, on feet set wide.
  [0.64, posture(STAND, { ...ASTRIDE, bell: [0, -0.2, -0.26], tip: [-0.58, 0, 0], led: [1], clap: [-0.4, 0], ...arms([2.85, 2.5, -0.65], [3.3, 2.5, -1.4]), grip: [0.95, 0.95], eyes: [0.7, 0.7], brow: [1] })],
  [0.86, posture(STAND, { ...ASTRIDE, bell: [0, -0.22, -0.31], tip: [-0.66, 0, 0], led: [1], clap: [-0.44, 0], ...arms([2.95, 2.62, -0.75], [3.3, 2.5, -1.4]), grip: [1, 1], eyes: [0.7, 0.7], brow: [1] })],
  [THROW.out, posture(STAND, { ...ASTRIDE, bell: [0, -0.24, 0.42], tip: [-0.25, 0, 0], led: [1], clap: [0.44, 0], ...arms([2.25, 1.8, 0.45], [3, 2.1, -0.3]), eyes: [1.3, 1.3], brow: [0] }), "slam"],
  // The hips go after the ball, the mouth stays open towards him, and the hands come from behind to catch the rope.
  [1.16, posture(STAND, { ...ASTRIDE, bell: [0, -0.26, 0.46], tip: [-0.32, 0, 0], led: [1], clap: [0.44, 0], ...arms([1.6, 1.15, 1.75], [2.8, 1.8, 0.9]), grip: [0.9, 0.9], eyes: [1.2, 1.2] })],
  // The rope runs out, and pulls it along; then it takes hold.
  [THROW.there + 0.05, posture(STAND, { ...ASTRIDE, bell: [0, -0.22, 0.45], tip: [-0.1, 0, 0.03], led: [1], clap: [0.4, 0], ...HOLDS, floor: [0.6, 0.6], eyes: [1, 1] })],
  [1.78, posture(STAND, { ...ASTRIDE, bell: [0, -0.3, 0.1], tip: [-0.02, 0, -0.03], led: [1], clap: [0.4, 0], ...HOLDS, floor: [0.6, 0.6], eyes: [0.6, 0.6], brow: [1] })],
  [THROW.back, posture(STAND, { ...ASTRIDE, bell: [0, -0.34, 0.12], tip: [0.06, 0, 0], led: [1], clap: [0.4, 0], ...arms([0.32, 0.8, 2.0], [2.3, 1.3, 1.3], [0.3, -0.6, 0]), floor: [0.6, 0.6], eyes: [0.6, 0.6], brow: [1] })],
  [2.3, posture(STAND, { ...ASTRIDE, bell: [0, -0.24, -0.2], tip: [-0.3, 0, 0], led: [1], clap: [0.4, 0], ...arms([1.0, 1.0, 1.75], [2.7, 1.8, 0.4], [0.3, -0.4, 0]), floor: [0.3, 0.3], eyes: [0.7, 0.7], brow: [1] })],
  [THROW.home, posture(STAND, { ...ASTRIDE, bell: [0, -0.18, -0.26], tip: [-0.36, 0, 0], led: [1], clap: [0.3, 0], ...arms([2.1, 1.45, 0.85], [2.9, 2.2, -0.5]), grip: [0.7, 0.7], eyes: [1.2, 1.2] })],
  // It comes home against the hind wall and rings it.
  [2.74, posture(STAND, { ...ASTRIDE, bell: [0, -0.16, -0.32], tip: [-0.42, 0, 0], led: [1], clap: [-0.44, 0], ...arms([1.95, 1.4, 0.2], [2.9, 2.2, -0.8]), eyes: [0.2, 0.2], brow: [-0.4] }), "slam"],
  // One foot after the other comes back under it.
  [3.1, posture(STAND, { plant: [1, 1], footL: [0.1, 0.02, 0.13, 0.1], footR: [0.2, 0.04, 0, 0], bell: [0, -0.14, 0.05], tip: [0.18, 0, 0.05], led: [0.4], clap: [0.2, 0], ...arms([1.85, 1.1, 0.6]), eyes: [0.3, 0.3], brow: [-0.4] })],
  [3.5, posture(STAND, { plant: [1, 1], footR: [0.1, -0.12, 0.13, 0.1], tip: [-0.1, 0, -0.03], eyes: [0.5, 0.5] })],
  [3.85, posture(STAND, { plant: [1, 1], footR: [0, -0.27, 0, 0], tip: [0.07, 0, 0], eyes: [1, 1] })],
  [THROW.seconds, posture(STAND, { footR: [0, -0.27, 0, 0] })],
];

const SWEEPS: readonly Key[] = [
  [0, STAND],
  [0.2, posture(STAND, { bell: [0, -0.05, 0], tip: [0.02, 0, 0], ...arms([1.9, 1.3, 0.5]), brow: [0.5] })],
  // Wound up to its right, one arm before its breast and one far behind.
  [0.68, posture(STAND, { bell: [0, -0.4, 0], tip: [0.08, 0, 0.05], handL: [2.0, 1.75, 0.95], elbowL: [2.8, 2.4, 0.4], handR: [-2.15, 1.7, -0.75], elbowR: [-2.8, 2.4, -1], slide: [0.1, 0.1], brow: [1], eyes: [0.6, 0.6] })],
  [0.94, posture(STAND, { bell: [0, -0.46, 0], tip: [0.1, 0, 0.06], handL: [2.0, 1.75, 0.95], elbowL: [2.8, 2.4, 0.4], handR: [-2.15, 1.7, -0.8], elbowR: [-2.8, 2.4, -1], slide: [0.1, 0.1], plant: [1, 1], footL: [-0.15, 0, 0.12, 0.1], brow: [1], eyes: [0.6, 0.6] })],
  // The turn pulls the arms out of their collars; it spins on its left foot, and the other one is off the floor.
  [1.04, posture(STAND, { bell: [0, -0.44, 0], tip: [0.05, 0, 0.03], handL: [2.8, 1.65, 0.1], elbowL: [3.4, 2.6, -0.6], handR: [-2.6, 1.7, -0.3], elbowR: [-3.2, 2.6, -0.8], slide: [0.3, 0.3], plant: [1, 1], footL: [-0.5, 0, 0.09, 0], footR: [0, -0.06, 0.12, 0.15], eyes: [1.3, 1.3], brow: [1] })],
  [1.13, posture(STAND, { bell: [0, -0.46, 0], tip: [0, 0, 0], ...arms([3.66, 1.45, 0.1], [3.8, 2.8, -0.8], [0, 0, 0.9]), slide: [1, 1], plant: [1, 1], footL: [-0.61, 0, 0, 0], footR: [0.05, -0.12, 0.3, 0.2], eyes: [1.3, 1.3], brow: [1] })],
  [1.74, posture(STAND, { bell: [0, -0.44, 0], tip: [0, 0, 0], ...arms([3.66, 1.45, 0.1], [3.8, 2.8, -0.8], [0, 0, 0.9]), slide: [1, 1], plant: [1, 1], footL: [-0.61, 0, 0, 0], footR: [0.05, -0.12, 0.3, 0.2], eyes: [1.3, 1.3], brow: [1] })],
  [1.9, posture(STAND, { bell: [-0.02, -0.36, 0], tip: [0.02, 0.2, -0.04], handL: [2.7, 1.5, -0.4], handR: [-2.6, 1.5, 0.5], elbowL: [3.2, 2.6, -0.8], elbowR: [-3.2, 2.4, 0.4], grip: [0.5, 0.5], slide: [0.55, 0.55], plant: [1, 1], footL: [-0.35, 0, 0.09, 0], footR: [0, 0, 0.12, 0.1] })],
  // It cannot stop at once.
  [2.18, posture(STAND, { bell: [0.1, -0.24, 0.05], tip: [0.08, 0.45, -0.16], handL: [2.0, 1.5, -0.7], handR: [-1.7, 1.45, 1.15], elbowR: [-2.8, 2.4, 0.4], slide: [0.1, 0.1], eyes: [0.5, 0.5], brow: [-0.4] })],
  [2.55, posture(STAND, { bell: [-0.12, -0.16, 0], tip: [0.02, 0.1, 0.16], ...arms([1.95, 1.2, 0.45]), eyes: [0.3, 0.3], brow: [-0.6] })],
  [2.95, posture(STAND, { bell: [0.08, -0.13, 0.03], tip: [0.09, -0.08, -0.11], eyes: [0.35, 0.35], brow: [-0.6] })],
  [3.35, posture(STAND, { bell: [-0.02, -0.08, 0], tip: [0, 0, 0.04], eyes: [0.8, 0.8] })],
  [SWEEP.seconds, STAND],
];

const RAISED = posture(STAND, { bell: [0, 0, -0.04], tip: [-0.12, 0, 0], ...arms([1.95, 3.9, 0.35], [3.2, 2.9, -0.5]), grip: [0.8, 0.8], eyes: [1.35, 1.35], brow: [0.6] });
const lastIn = (phase: number): number => TWELVE.first + (strokesIn(phase) - 1) * TWELVE.every;
const twelves = (phase: number, last = lastIn(phase)): readonly Key[] => [
  [0, STAND],
  [0.4, posture(STAND, { bell: [0, -0.4, 0.02], tip: [0.2, 0, 0], ...arms([1.75, 0.98, 0.9]), eyes: [0.2, 0.2], brow: [1] })],
  [0.6, posture(STAND, { bell: [0, -0.42, 0.02], tip: [0.2, 0, 0], ...arms([1.75, 0.98, 0.9]), eyes: [0.2, 0.2], brow: [1] })],
  [1.2, posture(RAISED, { tip: [-0.2, 0, 0], bell: [0, 0.02, -0.1] })],
  [TWELVE.first, RAISED],
  [last + 0.5, RAISED],
  // Rung out: the arms fall, and it hangs over them.
  [last + 0.86, posture(STAND, { bell: [0, -0.4, 0.2], tip: [0.32, 0, 0], floor: [1, 1], grip: [0.2, 0.2], ...arms([1.3, 0.85, 1.35], [2.6, 1.8, -0.2]), eyes: [0.1, 0.1], brow: [-0.6] }), "slam"],
  [last + 1.0, posture(STAND, { bell: [0, -0.44, 0.22], tip: [0.36, 0, 0], floor: [1, 1], ...arms([1.3, 0.85, 1.35], [2.6, 1.8, -0.2]), eyes: [0.1, 0.1], brow: [-0.6] })],
  [last + 1.12, posture(STAND, { bell: [0, -0.36, 0.2], tip: [0.28, 0, 0], floor: [1, 1], ...arms([1.3, 0.85, 1.35], [2.6, 1.8, -0.2]), eyes: [0.4, 0.4], brow: [-0.4] })],
  [ringsFor(phase), STAND],
];

// ---------- Arriving, faltering, ending ----------

/** `peals` as its arms are widest, `claps` as its fists meet. */
export const RISE = { seconds: 3.4, lands: 0.62, peals: 2.3, claps: 2.88 } as const;
/** It comes down from where it hung, and what stands on the dial is a bell; then it opens its eyes, gets up, spreads its arms and beats its fists together. */
const RISES: readonly Key[] = [
  [0, posture(DOWNED, { lift: [11], tip: [0, 0, 0.1], sit: [1], floor: [0, 0], ...arms([2.0, 3.4, 0.45], [3, 2.9, -0.4]), eyes: [0, 0] })],
  [RISE.lands, posture(DOWNED, { floor: [0, 0], ...arms([2.0, 3.3, 0.45], [3, 2.9, -0.4]), eyes: [0, 0] }), "slam"],
  [0.76, posture(DOWNED, { tip: [0.02, 0, -0.06], ...arms([2.0, 0.85, 0.1]), eyes: [0, 0] }), "slam"],
  [0.95, posture(DOWNED, { tip: [0, 0, 0.03], ...arms([2.0, 0.85, 0.1]), eyes: [0, 0] })],
  [1.2, posture(DOWNED, { ...arms([1.95, 0.85, 0.3]), eyes: [0, 0] })],
  [1.34, posture(DOWNED, { ...arms([1.95, 0.85, 0.35]), eyes: [1.2, 1.2], brow: [1] })],
  [1.8, posture(DOWNED, { bell: [0, -0.7, 0.05], sit: [0], tip: [0.16, 0, 0], ...arms([1.85, 0.86, 0.75], [2.8, 1.7, -0.6]), brow: [1] })],
  [RISE.peals, posture(STAND, { bell: [0, 0.03, -0.08], tip: [-0.32, 0, 0], led: [1], clap: [0.2, 0], ...arms([2.8, 2.95, -0.1], [3.3, 2.6, -1]), grip: [1, 1], eyes: [1.5, 1.5], brow: [0.8] })],
  [2.62, posture(STAND, { bell: [0, 0.02, -0.12], tip: [-0.36, 0, 0], led: [1], clap: [-0.1, 0], ...arms([2.9, 3.05, -0.25], [3.3, 2.6, -1]), grip: [0.6, 0.6], eyes: [1.5, 1.5], brow: [1] })],
  [RISE.claps, posture(STAND, { bell: [0, -0.2, 0.14], tip: [0.14, 0, 0], ...arms([0.62, 1.75, 1.9], [2.7, 1.9, 0.9]), eyes: [1.3, 1.3], brow: [1] }), "slam"],
  [3.02, posture(STAND, { bell: [0, -0.22, 0.12], tip: [0.12, 0, 0], ...arms([0.95, 1.6, 1.75], [2.7, 1.9, 0.7]), eyes: [1.2, 1.2], brow: [1] })],
  [RISE.seconds, STAND],
];
const FALTERS = 2.6;
const slumped = (nod: number, roll: number, more: Partial<Posture> = {}): Posture => posture(DOWNED, { bell: [0.05, -0.8, 0.1], tip: [nod, 0.1, roll], handL: [1.9, 0.85, 0.75], handR: [-1.95, 0.95, 0.2], grip: [0.4, 0.3], eyes: [0.15, 0.4], brow: [-0.8], ...more });
const FALTERING: readonly Key[] = [
  [0, STAND],
  [0.14, posture(STAND, { bell: [-0.06, -0.06, -0.22], tip: [-0.34, 0.1, 0.12], ...arms([2.2, 2.0, 0.5], [3, 2.6, -0.6]), grip: [1, 1], eyes: [1.5, 1.5], brow: [-1] })],
  [0.4, posture(STAND, { bell: [0.05, -0.3, -0.1], tip: [-0.18, 0.05, -0.16], ...arms([2.1, 1.6, 0.6], [3, 2.4, -0.6]), eyes: [0.3, 0.3], brow: [-1] })],
  [0.66, slumped(0.16, -0.2), "slam"],
  [0.84, slumped(0.06, -0.09)],
  [1.05, slumped(0.13, -0.17)],
  [1.5, slumped(0.09, -0.13, { eyes: [0.05, 0.05] })],
  [1.9, slumped(0.13, -0.15, { eyes: [0.3, 0.5] })],
  [2.25, posture(STAND, { bell: [0.02, -0.4, 0.12], tip: [0.24, 0, -0.05], floor: [0.8, 0.8], ...arms([1.8, 0.95, 0.85], [2.8, 1.8, -0.6]), eyes: [1, 1], brow: [1] })],
  [FALTERS, STAND],
];
/** The first mark: it doubles up over the crack with both hands before it, and is torn open; the end of its yoke snaps. Then it beats the floor. */
const BURSTS: readonly Key[] = [
  [0, STAND],
  [0.16, posture(STAND, { bell: [0, -0.02, -0.2], tip: [-0.26, 0, 0.08], ...arms([2.2, 1.9, 0.5], [3, 2.5, -0.6]), grip: [1, 1], eyes: [1.5, 1.5], brow: [-1] })],
  [0.4, posture(STAND, { bell: [0, -0.4, 0.1], tip: [0.34, 0, -0.05], ...arms([0.95, 1.5, 1.7], [2.5, 1.7, 0.8], [0, -0.5, 0]), grip: [0.5, 0.5], eyes: [0.15, 0.15], brow: [1] })],
  [0.48, posture(STAND, { bell: [0, -0.2, -0.02], tip: [0.02, 0, 0.02], ...arms([2, 1.95, 1.25], [2.9, 2.1, 0]), grip: [0.8, 0.8], eyes: [0.8, 0.8], brow: [0] })],
  [BREAKS.at, posture(STAND, { bell: [0, 0.02, -0.16], tip: [-0.36, 0, 0.1], ...arms([2.6, 2.7, 0.3], [3.2, 2.6, -0.8]), grip: [1, 1], eyes: [1.6, 1.6], brow: [-1] })],
  [0.72, posture(STAND, { bell: [0.04, 0.02, -0.22], tip: [-0.42, 0, 0.17], ...arms([2.75, 3.0, 0.1], [3.2, 2.6, -0.9]), grip: [1, 1], eyes: [1.5, 1.5], brow: [-0.6] })],
  [0.96, posture(STAND, { bell: [-0.06, -0.06, -0.14], tip: [-0.24, 0, -0.14], ...arms([2.3, 3.3, 0.5], [3.1, 2.8, -0.5]), grip: [0.3, 0.3], eyes: [1.3, 1.3], brow: [1] })],
  [1.2, posture(STAND, { bell: [0, -0.36, 0.34], tip: [0.34, 0, 0], floor: [1, 1], ...arms(onFloor(1.35, 2.0, 1), [2.6, 2, 0.2]), eyes: [1.4, 1.4], brow: [1] }), "slam"],
  [1.36, posture(STAND, { bell: [0, -0.4, 0.36], tip: [0.38, 0, 0], floor: [1, 1], ...arms(onFloor(1.35, 2.0, 1), [2.6, 2, 0.2]), eyes: [1.4, 1.4], brow: [1] })],
  [BREAKS.seconds, STAND],
];
/** The second: its legs give way, it falls on its lip and a piece breaks out of it; it comes up again on its right fist. */
const CRACKS: readonly Key[] = [
  [0, STAND],
  [0.18, posture(STAND, { bell: [0.08, 0, -0.18], tip: [-0.28, 0, 0.14], ...arms([2.1, 2.2, 0.6], [3, 2.6, -0.6]), grip: [1, 1], eyes: [1.5, 1.5], brow: [-1] })],
  [0.36, posture(STAND, { plant: [0.6, 0.6], footL: [-0.03, 0.06, 0.12, 0.2], footR: [-0.03, 0.06, 0.12, 0.2], bell: [0, -0.12, 0], tip: [0, 0, 0], ...arms([2.1, 2.0, 0.9], [3, 2.5, -0.4]), grip: [0.8, 0.8], eyes: [0.5, 0.5], brow: [-1] })],
  [BREAKS.at, posture(DOWNED, { bell: [-0.1, -0.6, 0.2], tip: [0.4, 0, -0.14], ...arms([1.95, 0.85, 1.5], [2.8, 1.9, 0]), eyes: [0, 0], brow: [-1] }), "slam"],
  [0.7, posture(DOWNED, { bell: [-0.1, -0.6, 0.16], tip: [0.27, 0, -0.06], ...arms([1.95, 0.85, 1.5], [2.8, 1.9, 0]), eyes: [0.1, 0.1], brow: [-1] })],
  [0.86, posture(DOWNED, { bell: [-0.1, -0.6, 0.18], tip: [0.35, 0, -0.12], ...arms([1.95, 0.85, 1.5], [2.8, 1.9, 0]), eyes: [0.3, 0.2], brow: [0] })],
  [1.12, posture(STAND, { bell: [-0.05, -0.5, 0.2], tip: [0.36, 0, -0.1], floor: [1, 1], ...arms([1.9, 0.85, 1.45], [2.8, 1.9, 0]), plant: [0.7, 0.7], eyes: [1.4, 1.4], brow: [1] })],
  [1.42, posture(STAND, { bell: [0, -0.08, -0.04], tip: [-0.12, 0, 0.05], floor: [0, 1], handL: [2.2, 1.9, 0.5], elbowL: [3, 2.5, -0.6], handR: [-1.75, 0.85, 1.1], eyes: [1.5, 1.5], brow: [1] })],
  [BREAKS.seconds, STAND],
];

export const DEATH = { seconds: 4.4, falls: 1.95, arm: 2.3, rests: 3.6 } as const;
/** The ball comes loose as the bell falls, and rolls out of its mouth: how far it is to the left and ahead, how high, and how far it has rolled; null while it hangs. */
export function rolls(t: number): { left: number; ahead: number; up: number; way: number; share: number } | null {
  const past = t - DEATH.falls;
  if (past < 0) return null;
  const k = Math.min(1, past / (DEATH.rests - DEATH.falls));
  const way = 2.5 * (1 - (1 - k) ** 2.2);
  return { left: -0.35 - way * 0.94, ahead: 0.15 + 0.45 * k * k * way, up: 0.235 + 0.3 * Math.max(0, 1 - past / 0.7) * Math.abs(Math.cos(past * 7.5)), way, share: smooth(0, 0.12, past) };
}
const fallen = (roll: number, more: Partial<Posture>): Posture => posture(DOWNED, {
  bell: [1.0, -0.2, 0], tip: [0, 0, roll], floor: [0, 0], elbowL: [0.9, 2.4, 2.2], handL: [0.72, 3.35, 1.45], grip: [0.8, 0.5], eyes: [0, 0], brow: [-1], ...more,
});
const THROWN: Partial<Posture> = { handR: [-1.7, 1.4, 0.8], elbowR: [-2.6, 2.4, 0.2] };
const LIES: Partial<Posture> = { floor: [0, 1], handR: [1.72, 0.86, 1.95], elbowR: [-1.6, 3.2, 2.6], fistR: [0.15, 0, 0], grip: [0.8, 0.24] };
const DYING: readonly Key[] = [
  [0, STAND],
  [0.14, posture(STAND, { bell: [0, 0, -0.2], tip: [-0.36, 0.1, 0.06], ...arms([2.3, 2.3, 0.4], [3, 2.8, -0.6]), grip: [1, 1], eyes: [1.6, 1.6], brow: [-1] })],
  // A last peal, wider each time.
  [0.5, swung(-0.34, { eyes: [0.6, 0.6], brow: [-1] })],
  [0.92, swung(0.42, { eyes: [0.5, 0.5], brow: [-1] })],
  [1.3, posture(DOWNED, { bell: [0, -0.9, 0], tip: [0, 0, -0.24], ...arms([2.0, 0.86, 0.4]), eyes: [0.4, 0.4], brow: [-1] }), "slam"],
  [1.5, posture(DOWNED, { bell: [0.05, -0.9, 0], tip: [0.02, 0, -0.34], ...arms([2.0, 0.86, 0.4]), eyes: [0.3, 0.3], brow: [-1] })],
  // Its left arm shoots out to catch it, and gives way; the other one is still in the air.
  [DEATH.falls, fallen(-1.5, { ...kick(0.2, 0.6), ...THROWN, eyes: [0.1, 0.1] }), "slam"],
  [2.1, fallen(-1.42, { ...kick(0.4, 0.3), ...THROWN, handR: [-1.75, 1.55, 0.7] })],
  // It comes down after the bell, across the crack, and lies where it falls.
  [DEATH.arm, fallen(-1.5, { ...kick(0.1, 0.1), ...LIES }), "slam"],
  [2.42, fallen(-1.485, { ...kick(0, 0.1), ...LIES, handR: [1.72, 0.98, 1.95] })],
  [2.6, fallen(-1.5, { ...kick(0, 0), ...LIES })],
  [DEATH.seconds, fallen(-1.5, { ...kick(0, 0), ...LIES })],
];

const LOOPS: Readonly<Record<string, number>> = { idle: 4, walk: GAIT.stride / 1.6 };
const ONCE: Readonly<Record<string, readonly [seconds: number, keys: readonly Key[]]>> = {
  toll: [TOLL.seconds, TOLLS], pound: [POUND.seconds, POUNDS], drop: [DROP.seconds, DROPS], clapper: [THROW.seconds, THROWS], sweep: [SWEEP.seconds, SWEEPS], stagger: [FALTERS, FALTERING],
};
/** Every act three times: whole, after the first mark (`walk2`) and after the second (`walk3`). */
export const ACTS: Readonly<Record<string, Act & { keys?: readonly Key[] }>> = Object.fromEntries([
  ...["", "2", "3"].flatMap((part, phase): (readonly [string, Act & { keys?: readonly Key[] }])[] => [
    ...Object.entries(LOOPS).map(([name, seconds]) => [name + part, { seconds, loops: true }] as const),
    ...Object.entries(ONCE).map(([name, [seconds, keys]]) => [name + part, { seconds, loops: false, keys }] as const),
    [`twelve${part}`, { seconds: ringsFor(phase), loops: false, keys: twelves(phase) }],
  ]),
  ["breaks", { seconds: BREAKS.seconds, loops: false, keys: BURSTS }],
  ["breaks2", { seconds: BREAKS.seconds, loops: false, keys: CRACKS }],
  ["rise", { seconds: RISE.seconds, loops: false, keys: RISES }],
  ["death", { seconds: DEATH.seconds, loops: false, keys: DYING }],
  ["meet-fall", { seconds: FALLING, loops: true }],
  ["meet-rise", { seconds: MEETS.seconds, loops: false, keys: MEETING }],
]);
/** An act by its plain name, and how worn it is in it, 0 to 2: the breaking happens within the act. */
export function plainOf(act: string, t: number): { name: string; worn: number } {
  const part = Number(/\d$/.exec(act)?.[0] ?? 1) - 1;
  const name = act.replace(/\d$/, "");
  if (name === "breaks") return { name, worn: part + smooth(BREAKS.at - 0.01, BREAKS.at + 0.07, t) };
  return { name, worn: name === "death" ? 2 : part };
}

// ---------- What goes round, and what is added ----------

const TAU = Math.PI * 2;
/** What each mark leaves in the way it holds itself: first it stoops with both fists up, then it hangs to its right, over a fist that carries it. Added to whatever it does. */
const STOOPS: Partial<Posture> = { bell: [0, -0.07, 0.04], tip: [0.09, 0, 0], handL: [0.14, 0.4, 0.3], handR: [-0.14, 0.4, 0.3], brow: [0.5] };
const LISTS: Partial<Posture> = { bell: [-0.14, -0.17, 0.08], tip: [0.13, 0.1, 0.13], handL: [0.22, 0.2, -0.1], handR: [-0.17, -0.14, 0.6], floor: [0, 1], brow: [0.6] };
function bent(p: Posture, worn: number, much: number, arms = much): Posture {
  if (worn === 0) return p;
  const by = worn > 1 ? LISTS : STOOPS;
  const most = worn > 1 ? worn - 1 : worn;
  const base = worn > 1 ? 2 - worn : 0;
  const plus = (name: "bell" | "tip" | "handL" | "handR"): Three => {
    const k = /hand/.test(name) ? arms : much;
    return [0, 1, 2].map((i) => p[name][i]! + k * (most * (by[name]?.[i] ?? 0) + base * (STOOPS[name]?.[i] ?? 0))) as unknown as Three;
  };
  return posture(p, {
    bell: plus("bell"), tip: plus("tip"), handL: plus("handL"), handR: plus("handR"), floor: [p.floor[0], Math.min(1, p.floor[1] + (worn > 1 ? arms * most : 0))],
    brow: [Math.min(1.2, p.brow[0] + much * 0.5 * Math.min(1.2, worn))],
    // Its right eye has gone half out.
    eyes: [p.eyes[0], p.eyes[1] * (1 - 0.55 * Math.max(0, worn - 1))],
  });
}

/** It rocks from foot to foot like a bell on its yoke, and rolls its shoulders against the step. When it runs at him it leans into it, with both fists ready. */
function walking({ way, speed }: Moment, worn: number): Posture {
  const phase = phaseOf(way);
  const over = Math.cos((phase - GAIT.down / 2 + 0.04) * TAU); // 1 while the left foot carries it
  const drops = Math.cos((phase * 2 - 0.16) * TAU); // 1 just after a foot has come down
  const swing = Math.sin((phase - 0.06) * TAU);
  const on = Math.min(1, Math.abs(speed.ahead) / 1.2);
  const runs = smooth(1.9, 3.2, speed.ahead);
  const hand = (side: 1 | -1): Three => {
    const goes = -side * swing * on;
    return [side * lerp(1.86, 2.05, runs), lerp(1.06, 1.75, runs) + 0.45 * runs * goes, lerp(0.4, 0.35, runs) + lerp(0.42, 0.75, runs) * goes];
  };
  const walks = posture(STAND, {
    bell: [0.17 * over * on, -0.14 - (0.05 + 0.03 * runs) * drops * on, 0.02 + 0.14 * runs], tip: [0.07 + 0.2 * runs + (0.035 + 0.03 * runs) * drops * on, (0.13 + 0.09 * runs) * swing * on, -0.13 * over * on],
    handL: hand(1), handR: hand(-1), elbowL: [2.8, 2.3, -0.9], elbowR: [-2.8, 2.3, -0.9], brow: [lerp(0.3, 1, runs)], eyes: [lerp(1, 0.75, runs), lerp(1, 0.75, runs)],
  });
  const now = bent(walks, worn, 1, 1 - 0.7 * runs);
  if (worn < 1.5) return now;
  // It walks on its right fist as on a third leg, which comes down together with the left foot.
  const [ahead, up] = step(phaseOf(way + GAIT.stride * 0.04), on);
  return posture(now, { handR: [-1.95, 0.94 + 1.5 * up, ahead + 0.6], elbowR: [-2.7, 2.2, -0.6], floor: [0, 1], fistR: [0.2, 0, 0] });
}
/** It breathes, and swings by itself a very little; and once in a round it raps its own lip and listens. */
function standing(t: number, worn: number): Posture {
  const air = Math.sin((t / 2) * TAU - 0.6);
  const sway = Math.sin((t / 4) * TAU);
  // Its right fist has to carry it at the end: no more of that. It shudders instead.
  const raps = smooth(1.5, 1.95, t) * (1 - smooth(2.9, 3.5, t)) * (worn > 1 ? 0 : 1);
  const shudders = worn > 1 ? smooth(1.9, 2.05, t) * (1 - smooth(2.3, 2.7, t)) * Math.sin(t * 42) : 0;
  const knock = raps * Math.max(0, Math.max(1 - Math.abs(t - 2.15) / 0.12, 1 - Math.abs(t - 2.5) / 0.12));
  const listens = smooth(2.5, 2.75, t) * (1 - smooth(3.3, 3.9, t));
  // The more it is worn, the harder it breathes.
  const deep = 1 + worn;
  return bent(posture(STAND, {
    bell: [0.03 * sway, -0.07 + 0.022 * air * deep, 0], tip: [0.03 - 0.018 * air * deep + 0.05 * listens, 0.07 * listens, 0.028 * sway + 0.07 * listens + 0.02 * knock + 0.02 * shudders],
    handL: [1.8, 1.03 + 0.025 * air, 0.4], handR: [lerp(-1.8, -2.1 + 0.24 * knock, raps), lerp(1.03 + 0.025 * air, 1.24, raps), lerp(0.4, 0.62 - 0.03 * knock, raps)], fistR: [0, 0.5 * raps, -0.2 * raps],
    eyes: [1 - 0.55 * listens, 1 - 0.75 * listens], brow: [-0.4 * listens + 0.2],
  }), worn, 1);
}

export function postureAt(act: string, t: number, moment: Moment): Posture {
  const { name, worn } = plainOf(act, t);
  if (name === "walk") return walking(moment, worn);
  if (name === "meet-fall") return falling(t);
  const keys = ACTS[act]?.keys;
  // Half again as fast at the end.
  if (!keys) return standing((((t * (1 + (worn > 1 ? 1 : 0))) % 4) + 4) % 4, worn);
  // A breath before its end it already stands still, so that what hangs on it does too.
  const { seconds } = ACTS[act]!;
  const plain = between(name === "death" ? keys : [...keys.slice(0, -1), [seconds - 0.14, keys.at(-1)![1]], keys.at(-1)!], t);
  // Out of its bad posture into the blow, and back into it afterwards.
  const own = name === "death" ? 1 - smooth(0, 0.2, t) : Math.max(1 - smooth(0, 0.3, t), smooth(seconds - 0.6, seconds - 0.14, t));
  // Before a mark it holds itself as it did until then.
  const p = bent(plain, name === "breaks" ? (plainOf(act, 0).worn + (t < 0.5 * seconds ? 0 : 1)) : worn, own);
  if (name === "sweep") {
    const { twist, spin } = sweepAt(t);
    return posture(p, { spin: [spin], tip: [p.tip[0], p.tip[1] + twist, p.tip[2]] });
  }
  if (name === "twelve") return ringing(p, t, worn);
  const strain = name === "drop" ? smooth(0.45, 0.6, t) * (1 - smooth(0.76, 0.8, t)) : name === "clapper" ? smooth(1.5, 1.7, t) * (1 - smooth(1.95, 2, t)) : name === "breaks" ? 2 * smooth(0.2, 0.4, t) * (1 - smooth(BREAKS.at - 0.04, BREAKS.at, t)) : 0;
  return strain ? posture(p, { tip: [p.tip[0], p.tip[1], p.tip[2] + 0.012 * strain * Math.sin(t * 60)] }) : p;
}

/** Twelve strokes: it swings from one side to the other, the ball meets the wall at each end, and the foot on the free side steps on. */
function ringing(p: Posture, t: number, phase: number): Posture {
  const { first, every } = TWELVE;
  const [strokes, last] = [strokesIn(phase), lastIn(phase)];
  const past = (t - first) / every;
  const much = smooth(first - every, first, t) * (1 - smooth(last + 0.2, last + 0.6, t));
  // Quick through the middle, and a moment at each end.
  const to = Math.cos(past * Math.PI);
  const roll = Math.sign(to) * Math.abs(to) ** 0.8 * 0.25 * much;
  const n = Math.floor(past);
  const since = (past - n) * every;
  const jolt = past >= 0 && n < strokes ? Math.exp(-since * 9) * Math.sin(since * 26) : 0;
  const clenched = past > -0.2 && n < strokes ? Math.max(Math.exp(-since * 7), smooth(every - 0.08, every, since) * (past < strokes - 1 ? 1 : 0)) * much : 0;
  const steps = past >= 0 && n < strokes ? Math.sin(Math.PI * smooth(0, TWELVE.turns + 0.06, since)) * 0.16 : 0;
  const planted = (from: number, to: number): number => smooth(from, from + 0.35, t) * (1 - smooth(to, to + 0.35, t));
  const foot = (up: number): Posture["footL"] => [0.02, 0, up, up * 0.8];
  const up = (hand: Three): Three => [hand[0], hand[1] - 0.22 * jolt * much, hand[2]];
  return posture(p, {
    bell: [p.bell[0] + roll * 0.5, p.bell[1] - 0.05 * jolt, p.bell[2]], tip: [p.tip[0], p.tip[1], p.tip[2] + roll], led: [much], clap: [0, -roll * 1.75],
    // Both hands clench on every stroke, and open again.
    handL: up(p.handL), handR: up(p.handR), grip: [p.grip[0] * (1 - 0.95 * clenched), p.grip[1] * (1 - 0.95 * clenched)], plant: [planted(first - 0.8, last + 0.45), planted(first - 0.4, last + 0.8)], footL: foot(n % 2 ? 0 : steps), footR: foot(n % 2 ? steps : 0),
  });
}

/** How bright its crack and its eyes are. Amber stays amber and ember stays red: any brighter and both would turn to gold, which is his. */
export function shineAt(act: string, t: number, time: number, seed: number): { weak: number; threat: number; gone: number } {
  const { name, worn } = plainOf(act, t);
  if (name.startsWith("meet-")) return meetsShine(name, t);
  const { weak, threat, gone } = shine(name, t, time, seed, worn);
  // Each mark leaves it hotter; at the end the light in it gutters like a candle in a draught.
  const gutters = worn > 1 ? (worn - 1) * 0.22 * (Math.sin(time * 9.1 + seed) + Math.sin(time * 23.7)) : 0;
  return { weak: Math.min(1.22, 0.62 + 0.36 * (weak * (1 + 0.12 * worn) + gutters)), threat: 1.2 * (1 - Math.exp(-threat * (1 + 0.35 * worn))), gone };
}
function shine(act: string, t: number, time: number, seed: number, worn: number): { weak: number; threat: number; gone: number } {
  const beat = 0.5 + 0.5 * Math.sin(time * TAU * (1 + worn * 0.5) + seed);
  const last = lastIn(worn);
  const rung = (...at: number[]): number => at.reduce((sum, s) => sum + (t >= s ? Math.exp(-(t - s) * 2.6) : 0), 0);
  switch (act) {
    case "toll": return { weak: 1.05 + 1.1 * rung(...TOLL.rings), threat: through([[0, 1.1], [0.8, 2.2], [2, 1.4], [3.6, 2.3], [4.2, 1.7], [5, 0.7], [TOLL.seconds, 1.1]], t), gone: 0 };
    case "pound": return { weak: through([[0, 1], [3, 1.1], [3.2, 1.9], [4, 1.8], [POUND.seconds, 1]], t), threat: through([[0, 1.1], [0.8, 2.2], [3, 2.3], [3.4, 0.7], [POUND.seconds, 1.1]], t), gone: 0 };
    case "drop": return { weak: through([[0, 1], [2.3, 1], [2.9, 2.1], [4.5, 2.1], [5.2, 1]], t), threat: through([[0, 1.1], [0.8, 2.3], [2, 2.3], [2.3, 0.8], [2.9, 1.6], [5, 1.1]], t), gone: 0 };
    case "clapper": return { weak: through([[0, 1], [1.4, 1.2], [2.6, 1.5], [3, 1.9], [THROW.seconds, 1]], t), threat: through([[0, 1.1], [0.8, 2.4], [2.6, 2.2], [3, 0.8], [THROW.seconds, 1.1]], t), gone: 0 };
    case "sweep": return { weak: through([[0, 1], [1.9, 1.1], [2.4, 1.9], [3.2, 1.7], [SWEEP.seconds, 1]], t), threat: through([[0, 1.1], [0.9, 2.2], [1.9, 2.2], [2.4, 0.6], [SWEEP.seconds, 1.1]], t), gone: 0 };
    case "twelve": return { weak: through([[0, 1], [0.5, 0.7], [1.2, 1.7], [last + 0.6, 1.6], [last + 1, 2.1], [ringsFor(worn), 1]], t) + 0.6 * rung(...Array.from({ length: strokesIn(worn) }, (_, i) => TWELVE.first + i * TWELVE.every)), threat: through([[0, 1.1], [1.2, 2.4], [last + 0.4, 2.2], [last + 0.8, 0.6], [ringsFor(worn), 1.1]], t), gone: 0 };
    case "stagger": return { weak: through([[0, 2.2], [2.1, 1.9 + 0.3 * beat], [FALTERS, 1]], t), threat: through([[0, 1.6], [0.5, 0.4], [1.9, 0.4], [FALTERS, 1.1]], t), gone: 0 };
    case "breaks": return { weak: through([[0, 2], [0.45, 0.5], [BREAKS.at, 2.8], [1.1, 2.2], [BREAKS.seconds, 1.1]], t), threat: through([[0, 1.4], [0.45, 0.4], [BREAKS.at, 2.6], [1.3, 2.4], [BREAKS.seconds, 1.3]], t), gone: 0 };
    case "rise": return { weak: through([[0, 0.4], [0.62, 1.8], [1.1, 0.5], [RISE.peals, 2.1], [RISE.claps, 1.4], [RISE.seconds, 1]], t), threat: smooth(1.2, 1.5, t) * (1.5 + 0.8 * smooth(2, RISE.peals, t) * (1 - smooth(2.9, 3.3, t))), gone: 0 };
    case "death": return { weak: through([[0, 2], [1.3, 1.6], [DEATH.falls, 2.6], [3.2, 0.8]], t), threat: 1.4 * (1 - smooth(0.6, 2, t)), gone: smooth(DEATH.falls + 0.95, DEATH.seconds, t) };
    default: return { weak: 0.9 + 0.2 * beat, threat: 1.1, gone: 0 };
  }
}
