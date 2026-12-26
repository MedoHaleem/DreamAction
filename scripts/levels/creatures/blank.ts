// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { BLANK } from "../../../src/levels/foes/blank";
import { type Act, type Creature, lerp, type Moment, smooth, through } from "../../arena/creatures/rig";
import { between, flow, type Foot, type Keys, mixed, ON_HEART, posture, type Posture, type Sheet, STAND, take, WHOLE } from "./blank-body";
import { blankParts, BONES } from "./blank-shape";

/**
 * The Blank: a painter's figure that nobody finished. It walks like something that has only been told how, stands still
 * too suddenly and tilts its head. When it paints it is all at once a painter: it measures him with its thumb, and the
 * whole body goes into the stroke. The seconds of its attacks are the rules' own, in `BLANK`.
 */

const { stroke: STROKE, flick: FLICK, fill: FILL } = BLANK;
const TAU = Math.PI * 2;
const round = (x: number): number => x - Math.floor(x);

// ---------- Postures ----------

/** The brush high over its head, as an axe is held, and the left hand already on the place where the paint will lie. */
const COCKED = posture(STAND, {
  hips: [-0.05, -0.12, -0.14], lean: [-0.06, -0.24, 0.03], chest: [-0.14, -0.3, -0.04], head: [0.12, 0.5, 0.12],
  footL: [0.08, 0.32, 0, 0], footR: [0.12, -0.36, 0, 0.1],
  handR: [-0.13, 2.0, 0], elbowR: [-1.1, 1.75, -0.1], aim: [0.3, 0.95, -0.02], flat: [0, 0.05, 1], flex: [-0.15],
  handL: [0.66, 1.3, 0.34], elbowL: [0.95, 0.8, -0.3], palm: [-0.9, 0, 0.3], claw: [-0.5], heart: [1.1],
});
/** The brush goes by in front of it: arm, brush and look in one line. */
const ACROSS = posture(STAND, {
  hips: [0.02, -0.2, 0.2], lean: [0.34, 0.16, 0], chest: [0.3, 0.3, 0.04], head: [-0.46, -0.4, -0.05],
  footL: [0.05, 0.52, 0, -0.1], footR: [0.05, -0.42, 0.07, 0.95],
  handR: [-0.24, 1.38, 0.62], elbowR: [-0.9, 1.35, -0.1], aim: [-0.3, 0.2, 0.93], flat: [0.98, 0.1, 0.14], flex: [-0.95],
  handL: [0.5, 1.3, 0.02], elbowL: [0.8, 1.5, -0.9], palm: [0.3, 0, 0.3], claw: [-0.6],
});
/** Low and wide to its left: nothing lies before its heart. */
const SWEPT = posture(ACROSS, {
  hips: [0.07, -0.24, 0.13], lean: [0.2, 0.2, -0.03], chest: [0.16, 0.3, -0.08], head: [-0.2, -0.5, 0.12],
  footL: [0.05, 0.52, 0, 0], footR: [0.05, -0.44, 0, 0.75],
  handR: [0.42, 0.95, 0.35], elbowR: [-0.5, 0.7, 0.5], aim: [0.62, -0.76, 0.12], flat: [0.1, -0.2, -0.97], flex: [0.3],
  handL: [0.58, 1.2, -0.28],
});

/** The left arm straight towards him, thumb up beside its face, and the loaded brush up at its shoulder, broad side to him: so painters measure. */
const MEASURES = posture(STAND, {
  hips: [-0.03, -0.05, -0.12], lean: [-0.05, -0.2, 0], chest: [-0.1, -0.24, 0.04], head: [0.06, 0.42, -0.26],
  footL: [0.04, 0.24, 0, 0], footR: [0.05, -0.28, 0, 0.1],
  handL: [0.62, 1.44, 0.42], elbowL: [0.9, 1.0, 0.1], palm: [-1.35, 0.2, 0], claw: [-0.35],
  handR: [-0.47, 1.78, 0.02], elbowR: [-0.95, 1.05, -0.1], aim: [-0.12, 0.98, 0.08], flat: [-0.05, -0.1, 0.99], flex: [-0.2], heart: [1.1],
});
/** All of it stretched forward over the left foot: the paint has just left the brush. */
const LOOSED = posture(STAND, {
  hips: [0.04, -0.07, 0.15], lean: [0.2, 0.12, 0], chest: [0.1, 0.24, 0], head: [-0.24, -0.32, 0.05],
  footL: [0.05, 0.28, 0, 0], footR: [0.06, -0.32, 0, 0.75],
  handR: [-0.24, 1.86, 0.34], elbowR: [-1.0, 1.6, 0.4], aim: [0.0, 0.72, 0.7], flat: [0, -0.7, 0.72], flex: [0.9],
  handL: [0.46, 1.16, -0.06], elbowL: [0.9, 1.2, -0.9], palm: [0, 0, 0], claw: [0],
});
/** Thrown after its own arm: the brush by its left knee, the right leg already on its way round. */
const FLUNG = posture(LOOSED, {
  hips: [0.08, -0.22, 0.25], lean: [0.36, 0.3, 0], chest: [0.4, 0.44, -0.08], head: [-0.56, -0.62, 0.05], footR: [0.05, -0.26, 0.1, 1.05],
  handR: [0.2, 1.06, 0.44], elbowR: [-0.8, 1.2, 0.5], aim: [0.5, -0.84, 0.1], flat: [0.1, -0.2, -0.97], flex: [1.1],
  handL: [0.5, 1.42, -0.34],
});

/** On its right knee in the white, brush and fingers in the paint. The hands keep to the ground. */
const KNEELS = posture(STAND, {
  hips: [0, -0.43, -0.04], lean: [0.3, 0, 0], chest: [0.42, 0.04, 0], head: [0.5, 0, 0.06],
  footL: [0.04, 0.3, 0, 0], footR: [0.02, -0.46, 0, 1.25],
  handR: [-0.3, 0.3, 0.42], elbowR: [-0.95, 0.9, -0.2], aim: [-0.08, -0.93, 0.36], flat: [0.1, 0.36, 0.93], flex: [0.85],
  handL: [0.36, 0.27, 0.42], elbowL: [0.95, 0.9, -0.1], free: [1, 1], palm: [-0.7, 0, 0], claw: [-0.7],
});

const ACTS: Readonly<Record<string, Act & { keys?: Keys; strict?: boolean }>> = {
  idle: { seconds: 4.4, loops: true },
  walk: { seconds: 0.72, loops: true },
  look: { seconds: BLANK.looks, loops: false },
  rise: { seconds: 1.6, loops: false },
  windup: {
    seconds: STROKE.windup, loops: false, keys: [
      [0, STAND],
      // First it sinks towards him, and the brush goes down across its shins, as into a bucket.
      [0.17, posture(STAND, {
        hips: [0.04, -0.17, 0.09], lean: [0.16, 0.16, 0], chest: [0.24, 0.26, -0.04], head: [-0.26, -0.34, -0.1], footL: [0.04, 0.16, 0.05, 0.1], footR: [0.04, -0.1, 0, 0.2],
        handR: [-0.16, 0.98, 0.36], aim: [0.34, -0.9, 0.2], flat: [0.6, 0.1, 0.8], flex: [-0.5], handL: [0.46, 1.0, -0.12],
      })],
      // Up it goes in a wide bow at its right side, and drags its bristles.
      [0.29, posture(COCKED, { hips: [-0.03, -0.1, -0.04], lean: [0, -0.12, 0], chest: [0, -0.16, -0.06], head: [0, 0.2, 0], handR: [-0.68, 1.5, 0.16], aim: [-0.93, 0.1, 0.2], flat: [0.1, 0.4, 0.9], footL: [0.08, 0.32, 0.02, 0], footR: [0.1, -0.28, 0.04, 0.2], flex: [0.9], handL: [0.44, 1.1, 0.2] })],
      [0.42, posture(COCKED, { hips: [-0.06, -0.06, -0.15], chest: [-0.2, -0.36, -0.06], head: [0.14, 0.56, 0.16], aim: [0.5, 0.85, -0.12], flex: [0.5] })],
      [0.56, posture(COCKED, { hips: [-0.05, -0.1, -0.13] })],
      // The last of it goes back and down, before all of it goes forward.
      [STROKE.windup, posture(COCKED, { hips: [-0.06, -0.17, -0.18], chest: [-0.18, -0.36, -0.05], head: [0.14, 0.58, 0.14] })],
    ],
  },
  stroke: {
    seconds: STROKE.lasts, loops: false, strict: true, keys: [
      [0, posture(COCKED, { hips: [-0.06, -0.17, -0.18], chest: [-0.18, -0.36, -0.05], head: [0.14, 0.58, 0.14] })],
      // The hips go first, off the right foot; the brush is left behind.
      [0.08, posture(COCKED, { hips: [-0.02, -0.14, 0.12], lean: [0.2, -0.1, 0], chest: [-0.06, -0.34, 0], head: [-0.1, 0.4, 0], footL: [0.05, 0.42, 0.14, -0.2], footR: [0.06, -0.46, 0.05, 1], handR: [-0.42, 1.95, -0.08], aim: [-0.3, 0.8, -0.5], flat: [0.2, 0.6, 0.77], flex: [-1.1], handL: [0.42, 1.34, 0.36] })],
      [0.14, posture(ACROSS, { hips: [0, -0.15, 0.18], lean: [0.28, 0, 0], chest: [0.14, -0.1, 0], head: [-0.26, 0.1, 0], footL: [0.05, 0.54, 0.11, -0.2], footR: [0.05, -0.5, 0.12, 1.05], handR: [-0.66, 1.62, 0.28], aim: [-0.86, 0.3, 0.42], flat: [0.6, 0.2, 0.75], flex: [-1.3], handL: [0.46, 1.38, 0.2] })],
      [STROKE.hits, ACROSS],
      [0.25, posture(SWEPT, { hips: [0.12, -0.29, 0.21], lean: [0.32, 0.22, -0.06], chest: [0.28, 0.46, -0.06], head: [-0.4, -0.56, 0], footR: [0.05, -0.44, 0.03, 0.9], handR: [0.22, 1.14, 0.52], aim: [0.72, -0.4, 0.56], flat: [0.65, -0.1, -0.75], flex: [-0.7], handL: [0.54, 1.38, -0.16] })],
      // All of its weight is on the left leg now and presses it down, and arm and chest run on past the end.
      [0.31, posture(SWEPT, { hips: [0.15, -0.34, 0.24], lean: [0.3, 0.24, -0.08], chest: [0.26, 0.46, -0.12], head: [-0.36, -0.66, 0.1], handR: [0.5, 1.04, 0.36], aim: [0.95, -0.28, 0.12], flex: [0.7], handL: [0.56, 1.42, -0.34] })],
      [0.4, posture(SWEPT, { hips: [0.1, -0.29, 0.17], chest: [0.2, 0.52, -0.14], head: [-0.26, -0.72, 0.16], handR: [0.5, 1.08, 0.12], aim: [0.9, -0.36, -0.24], flex: [0.7], handL: [0.52, 1.5, -0.32] })],
      [STROKE.lasts, SWEPT],
    ],
  },
  rest: {
    seconds: STROKE.rest, loops: false, keys: [
      [0, SWEPT],
      // The rear foot comes after, while the arm still hangs where it ended.
      [0.12, posture(SWEPT, { hips: [0.07, -0.2, 0.17], chest: [0.12, 0.16, -0.04], head: [-0.1, -0.3, 0.14], footR: [0.05, -0.44, 0.01, 0.95], handR: [0.4, 0.92, 0.3], aim: [0.4, -0.9, 0.12], flex: [0], handL: [0.5, 1.02, -0.1] })],
      [0.25, posture(SWEPT, { hips: [0.08, -0.13, 0.22], lean: [0.12, 0.08, -0.03], chest: [0.14, 0.02, -0.05], head: [0.04, -0.1, 0.2], footR: [0.03, -0.22, 0.09, 0.6], handR: [0.2, 0.9, 0.32], aim: [0.16, -0.97, 0.1], flex: [-0.3], handL: [0.46, 0.96, 0.02] })],
      [0.4, posture(SWEPT, { hips: [0.02, -0.12, 0.16], lean: [0.1, 0.02, 0], chest: [0.2, -0.04, 0], head: [0.16, 0, 0.24], footR: [0.03, 0.02, 0, 0], footL: [0.05, 0.52, 0, 0.1], handR: [-0.1, 0.92, 0.34], elbowR: [-1, 1.1, -0.2], aim: [0, -0.98, 0.2], flat: [0.35, 0.2, 0.9], flex: [0.2], handL: [0.4, 0.96, 0.1] })],
      [0.54, posture(STAND, { hips: [-0.03, -0.08, 0.06], lean: [0.04, -0.02, 0], chest: [0.2, 0, 0], head: [0.24, -0.1, 0.24], footR: [0.03, 0.02, 0, 0], footL: [0.04, 0.28, 0.07, 0.2], handR: [-0.2, 1.06, 0.38], elbowR: [-1, 1.1, -0.3], aim: [0.0, -0.9, 0.44], flat: [0.35, 0.4, 0.85] })],
      // It looks at what is left on the brush.
      [0.72, posture(STAND, {
        hips: [0, -0.04, 0.02], chest: [0.12, 0.02, 0], head: [0.3, -0.28, 0.2], footL: [0.02, 0.05, 0, 0], footR: [0.02, 0.02, 0, 0],
        handR: [-0.24, 1.16, 0.38], elbowR: [-1, 1.1, -0.4], aim: [0.0, -0.75, 0.66], flat: [0.3, 0.6, 0.72],
      })],
      [0.86, posture(STAND, { chest: [0.1, 0.02, 0], head: [0.28, -0.26, 0.24], footL: [0.02, 0.05, 0, 0], footR: [0.02, 0.02, 0, 0], handR: [-0.25, 1.17, 0.37], elbowR: [-1, 1.1, -0.4], aim: [0.0, -0.72, 0.7], flat: [0.3, 0.6, 0.72] })],
      [STROKE.rest, STAND],
    ],
  },
  raise: {
    seconds: FLICK.windup, loops: false, keys: [
      [0, STAND],
      // Down on both knees to load the brush far behind it, while it goes on looking.
      [0.19, posture(STAND, {
        hips: [-0.05, -0.24, -0.03], lean: [0.22, -0.3, 0], chest: [0.3, -0.34, -0.08], head: [-0.36, 0.56, 0], footL: [0.05, 0.2, 0.04, 0.1], footR: [0.06, -0.2, 0, 0.2],
        handR: [-0.5, 0.94, -0.24], aim: [-0.35, -0.7, -0.62], flat: [0.4, -0.5, 0.77], flex: [0.6], handL: [0.44, 1.06, 0.3],
      })],
      [0.35, posture(MEASURES, { hips: [-0.03, 0, -0.1], chest: [-0.16, -0.2, 0.05], handL: [0.6, 1.5, 0.4], handR: [-0.6, 1.68, 0.04], aim: [-0.5, 0.85, 0.1], flex: [0.5] })],
      [0.47, MEASURES],
      // It leans far back behind its thumb, all of it on the right leg.
      [0.71, posture(MEASURES, { hips: [-0.06, -0.13, -0.23], lean: [-0.14, -0.26, 0], chest: [-0.2, -0.32, 0.05], head: [0.14, 0.54, -0.38], footL: [0.05, 0.28, 0, -0.25], handR: [-0.42, 1.82, -0.1], aim: [-0.05, 0.98, -0.18] })],
      // The hips are through before the arm is.
      [0.79, posture(LOOSED, { hips: [0, -0.1, 0.04], lean: [0.06, -0.05, 0], chest: [-0.14, -0.1, 0], head: [-0.05, 0.16, -0.1], footR: [0.06, -0.32, 0, 0.35], handR: [-0.38, 1.9, -0.06], aim: [-0.05, 0.85, -0.5], flat: [0, 0.5, 0.86], flex: [-1.3], handL: [0.5, 1.4, 0.2] })],
      [FLICK.windup, LOOSED],
    ],
  },
  flick: {
    seconds: FLICK.lasts, loops: false, keys: [
      [0, LOOSED],
      [0.07, posture(FLUNG, { hips: [0.06, -0.15, 0.2], chest: [0.3, 0.36, -0.05], footR: [0.06, -0.32, 0.03, 0.95], handR: [0, 1.36, 0.56], aim: [0.2, -0.3, 0.93], flat: [0.05, -0.9, -0.35] })],
      [0.16, FLUNG],
      // The right leg comes round and catches what the arm has thrown.
      [0.3, posture(FLUNG, { hips: [0, -0.25, 0.34], lean: [0.32, 0.3, 0], chest: [0.36, 0.32, -0.12], head: [-0.46, -0.54, 0.1], footR: [0.02, 0.4, 0.03, -0.1], handR: [0.4, 1.02, 0.14], aim: [0.7, -0.62, -0.35], flex: [0.8], handL: [0.5, 1.48, -0.36] })],
      [0.42, posture(FLUNG, { hips: [-0.03, -0.3, 0.32], lean: [0.26, 0.16, 0], chest: [0.28, 0.14, -0.08], head: [-0.3, -0.28, 0.16], footR: [0.02, 0.42, 0, 0], handR: [0.32, 0.98, 0.26], aim: [0.4, -0.9, -0.05], flex: [-0.2], handL: [0.5, 1.24, -0.2] })],
      [0.58, posture(STAND, {
        hips: [-0.03, -0.14, 0.22], lean: [0.14, 0.12, 0], chest: [0.2, 0.12, 0], head: [-0.08, -0.2, 0.26], footL: [0.05, 0.28, 0, 0.3], footR: [0.02, 0.42, 0, 0],
        handR: [-0.06, 0.94, 0.32], aim: [0.05, -0.97, 0.2], flat: [0.5, 0.2, 0.8], flex: [-0.3], handL: [0.44, 0.98, 0],
      })],
      // Two steps back to where it stood, the paint gone, the head on one side: did it hit?
      [0.72, posture(STAND, { hips: [-0.02, -0.08, 0.08], lean: [0.02, 0.04, 0], chest: [0.1, 0.02, 0], head: [0.02, -0.04, 0.42], footL: [0.03, 0.04, 0.05, 0.1], footR: [0.02, 0.42, 0, -0.1], handR: [-0.28, 0.94, 0.2], aim: [-0.05, -0.98, 0.2], handL: [0.38, 0.92, 0.06] })],
      [0.8, posture(STAND, { hips: [0.02, -0.06, 0.03], head: [0.03, 0, 0.46], footL: [0.02, 0.03, 0, 0], footR: [0.02, 0.24, 0.06, 0] })],
      [0.92, posture(STAND, { hips: [0, -0.03, 0], head: [0.02, 0, 0.42], footL: [0.02, 0.03, 0, 0], footR: [0.02, -0.03, 0, 0] })],
      [FLICK.lasts, STAND],
    ],
  },
  fill: {
    seconds: FILL.lasts, loops: false, keys: [
      [0, STAND],
      [0.14, posture(STAND, { hips: [0, -0.08, -0.05], chest: [-0.08, 0, 0], head: [0.1, 0, 0], footL: [0.04, 0.18, 0.05, 0], footR: [0.02, -0.16, 0, 0.3], handR: [-0.42, 1.1, 0.3], aim: [-0.2, -0.6, 0.7], handL: [0.44, 1.1, 0.3] })],
      [0.32, posture(KNEELS, { hips: [0, -0.46, 0], chest: [0.55, 0.04, 0], head: [0.55, 0, 0.06], flex: [1.2] })],
      [0.45, KNEELS],
      [1.2, posture(KNEELS, { chest: [0.3, 0.02, 0], head: [-0.05, 0, 0.04] })],
      [1.32, posture(KNEELS, { hips: [0, -0.36, -0.02], lean: [0.16, 0, 0], chest: [-0.02, 0, 0], head: [-0.5, 0, 0], footR: [0.02, -0.3, 0.03, 0.8], free: [0.2, 0.2], handR: [-0.42, 0.8, 0.32], handL: [0.44, 0.8, 0.3], heart: [1.2], flex: [-0.2] })],
      [1.45, posture(STAND, { hips: [0, -0.05, 0], chest: [-0.14, 0, 0], head: [-0.16, 0, 0.12], footL: [0.02, 0.2, 0, 0], footR: [0.02, -0.06, 0, 0.1], handR: [-0.46, 1.0, 0.1], handL: [0.46, 1.0, 0.1], claw: [-0.6], heart: [1.15] })],
      [FILL.lasts, STAND],
    ],
  },
  flinch: {
    seconds: 0.28, loops: false, keys: [
      [0, STAND],
      // Its shoulder is knocked back and the brush flies up; the right foot catches it.
      [0.06, posture(STAND, { hips: [-0.02, -0.07, -0.13], lean: [-0.1, 0.16, 0.04], chest: [-0.3, 0.5, 0.12], head: [-0.4, -0.5, 0.34], footR: [0.05, -0.14, 0.06, 0], handR: [-0.62, 1.3, 0.24], aim: [-0.86, -0.1, 0.4], flat: [0.2, 0.9, 0.3], handL: [0.56, 1.2, 0.02], claw: [-0.9], flex: [1] })],
      [0.13, posture(STAND, { hips: [-0.02, -0.15, -0.1], lean: [0.14, 0.04, 0], chest: [0.3, 0.12, -0.04], head: [0.3, -0.12, -0.2], footR: [0.05, -0.24, 0, 0.1], handR: [-0.54, 1.1, 0.1], aim: [-0.6, -0.75, -0.2], handL: [0.3, 1.2, 0.3], elbowL: [0.95, 1.1, 0], claw: [0.5], flex: [-0.7] })],
      [0.21, posture(STAND, { hips: [0, -0.06, -0.03], chest: [0.1, 0.02, -0.04], head: [0.06, 0, 0.16], footR: [0.02, -0.12, 0.04, 0.1], handR: [-0.4, 0.96, 0.08], handL: [0.36, 0.98, 0.14] })],
      [0.28, STAND],
    ],
  },
  stagger: {
    seconds: 1.05, loops: false, keys: [
      [0, STAND],
      // The light is knocked out of it: everything flies forward around the hole.
      [0.1, posture(STAND, {
        hips: [0, -0.09, -0.17], lean: [0.12, 0, 0], chest: [0.3, -0.2, 0.05], head: [0.42, 0.2, -0.12], footR: [0.05, -0.2, 0.08, 0], footL: [0.03, 0.08, 0, -0.1],
        handL: [0.42, 1.36, 0.42], handR: [-0.52, 1.36, 0.44], aim: [-0.4, -0.1, 0.9], flat: [0.2, 0.95, 0.15], flex: [0.8], claw: [-1], heart: [1.35],
      })],
      [0.27, posture(STAND, {
        hips: [-0.03, -0.22, -0.22], lean: [0.05, -0.1, 0.04], chest: [-0.16, -0.24, 0.1], head: [-0.42, 0.25, -0.3], footR: [0.09, -0.5, 0, 0.05], footL: [0.05, 0.12, 0, -0.1],
        handL: ON_HEART, elbowL: [0.95, 1.25, 0.1], palm: [-0.5, -0.7, 0.5], claw: [0.5], handR: [-0.62, 1.42, -0.12], aim: [-0.75, 0.3, -0.4], flat: [0.3, 0.9, 0.1], flex: [-0.6], heart: [0.7],
      })],
      [0.55, posture(STAND, {
        hips: [-0.02, -0.25, -0.16], lean: [0.16, -0.05, 0.03], chest: [0.36, -0.1, 0.05], head: [0.3, 0.15, -0.16], footR: [0.09, -0.5, 0, 0.15], footL: [0.05, 0.12, 0, 0],
        handL: ON_HEART, elbowL: [0.95, 1.2, 0.1], palm: [-0.5, -0.7, 0.5], claw: [0.7], handR: [-0.38, 0.92, 0.2], heart: [0.8],
      })],
      [0.82, posture(STAND, { hips: [0, -0.1, -0.06], chest: [0.16, -0.04, 0], head: [-0.06, 0.05, 0.12], footR: [0.05, -0.24, 0.05, 0.3], footL: [0.03, 0.1, 0, 0], handL: [0.36, 1.22, 0.24], claw: [0.3], heart: [0.95] })],
      [1.05, STAND],
    ],
  },
  death: {
    seconds: 1.7, loops: false, keys: [
      [0, STAND],
      [0.12, posture(STAND, { hips: [0, -0.06, -0.1], chest: [-0.36, 0.1, 0], head: [-0.5, 0, 0.2], handL: [0.62, 1.5, 0.12], handR: [-0.62, 1.52, 0.1], aim: [-0.9, 0.3, 0.1], flat: [0.2, 0.9, 0.3], claw: [-1], heart: [1.5], footR: [0.03, -0.16, 0, 0] })],
      // Then it is only a picture of somebody again.
      [0.34, posture(STAND, { hips: [0, -0.02, 0], chest: [0, 0, 0], head: [0, 0, 0.34], handL: [0.5, 1.12, 0.02], handR: [-0.52, 1.14, 0.02], aim: [-0.35, -0.93, 0.05], flat: [0, 0.05, 1], heart: [0.5] })],
      [1.7, posture(STAND, { hips: [0, -0.02, 0], head: [0, 0, 0.5], handL: [0.48, 1.0, 0.02], handR: [-0.46, 1.02, 0.02], aim: [-0.2, -0.97, 0.05], flat: [0, 0.05, 1], heart: [0.25] })],
    ],
  },
};

/** What follows on an act without a gap: the postures at that seam are the same. */
const NEXT: Readonly<Record<string, string>> = { windup: "stroke", stroke: "rest", raise: "flick" };

// ---------- Comes and goes as a picture ----------

/** Flat on the ground, up like a board, and only then deep. */
function rising(t: number): { p: Posture; sheet: Sheet } {
  const tip = flow([[0, -1.52], [0.14, -1.46], [0.42, 0.12], [0.54, -0.05], [0.64, 0]], t);
  const deep = flow([[0, 0.012], [0.62, 0.012], [0.74, 1.22], [0.84, 0.9], [0.94, 1.03], [1.02, 1]], t);
  const flatly = posture(STAND, { aim: [-0.15, -0.98, 0.02], flat: [0, 0.02, 1], handR: [-0.36, 0.92, 0.02], handL: [0.36, 0.91, 0.02] });
  const keys: Keys = [
    [0.6, flatly],
    // The first breath pushes it out on all sides.
    [0.78, posture(STAND, { hips: [0, 0, 0], chest: [-0.2, 0, 0], head: [-0.24, 0, 0], handL: [0.5, 1.02, 0.1], handR: [-0.5, 1.02, 0.12], claw: [-0.9] })],
    [0.98, posture(STAND, { hips: [0.03, -0.07, 0], lean: [0, 0.12, 0], chest: [0.12, 0.3, 0], head: [0.05, -0.45, 0.2], handR: [-0.12, 1.12, 0.36], elbowR: [-1, 1.1, 0], aim: [0.6, -0.5, 0.6], flat: [0.75, 0.1, -0.6], flex: [-0.3] })],
    // One careless stroke to its right, and what stood there is gone.
    [1.16, posture(STAND, { hips: [-0.05, -0.08, 0.02], lean: [0.02, -0.16, 0], chest: [0.06, -0.46, -0.06], head: [0, -0.05, -0.12], handR: [-0.62, 1.42, 0.24], elbowR: [-1, 1.0, -0.2], aim: [-0.94, 0.16, 0.2], flat: [-0.15, 0.1, 0.98], flex: [1.1], handL: [0.4, 1.05, 0.16] })],
    [1.32, posture(STAND, { hips: [-0.04, -0.05, 0], chest: [0.04, -0.34, -0.04], head: [0, 0.3, -0.32], handR: [-0.58, 1.22, 0.16], elbowR: [-1, 1.0, -0.4], aim: [-0.7, -0.6, 0.2], flat: [0, 0.3, 0.95], flex: [0.2] })],
    [1.6, STAND],
  ];
  return { p: between(keys, t), sheet: { ...WHOLE, deep, tip, turn: 0.35 * Math.sin(t * 9) * (1 - smooth(0.3, 0.7, t)) * smooth(0.1, 0.3, t) } };
}
/** The depth goes out of it; it sways like a board, and tips over on its back. */
const falling = (t: number): Sheet => ({
  ...WHOLE,
  deep: flow([[0, 1], [0.12, 1.12], [0.3, 0.012], [1.5, 0.012]], t),
  tip: flow([[0, 0], [0.34, 0.03], [0.55, -0.16], [0.72, -0.1], [1.12, -1.5], [1.2, -1.4], [1.3, -1.53], [1.5, -1.53]], t),
  turn: flow([[0, 0], [0.3, 0], [0.48, 0.75], [0.72, -0.35], [1.0, 0.08], [1.5, 0]], t),
});

// ---------- On its feet ----------

/** Metres to one round of both legs, and the share of it that each one stands. */
export const STRIDE = 1.84;
const [DOWN, LANDS] = [0.56, 0.5];
/** One leg in its round, 0 as it lands. On the ground it goes back as fast as the Blank goes forward. */
function step(k: number): readonly [ahead: number, up: number, roll: number] {
  const back = LANDS - STRIDE * DOWN;
  // It comes down stiff, and hangs on to the ground with its last threads.
  if (k < DOWN) return [LANDS - STRIDE * k, 0, lerp(-0.2 * (1 - smooth(0, 0.14, k)), 0.75, smooth(DOWN * 0.55, DOWN, k))];
  const s = (k - DOWN) / (1 - DOWN);
  const pull = STRIDE * (1 - DOWN) * 0.4;
  const ahead = lerp(back, LANDS, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s));
  return [ahead, 0.13 * Math.sin(Math.PI * s) ** 1.2, lerp(0.75, -0.2, smooth(0.1, 0.85, s))];
}

function walking({ way, seed, speed, time }: Moment): Posture {
  const phase = round(way / STRIDE + seed * 0.37);
  const fast = Math.hypot(speed.ahead, speed.left);
  const [dz, dx] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const foot = (side: number, k: number): Foot => {
    const [on, up, roll] = step(round(k));
    return [on * dx * side, on * dz, up, roll * dz];
  };
  // Lowest just after a foot lands, highest as the other one passes.
  const [bob, swing, sway] = [Math.cos((phase * 2 - 0.13) * TAU), Math.cos((phase - 0.04) * TAU), Math.sin((phase + 0.02) * TAU)];
  const back = dz < 0 ? 1 : 0;
  // In a hurry it lies forward into it, head first, and holds the brush ready behind.
  const hurry = smooth(2.9, 3.5, speed.ahead);
  const twitch = Math.max(0, Math.sin(time * 5.3 + seed)) ** 8;
  return posture(STAND, {
    footL: foot(1, phase), footR: foot(-1, phase + 0.5),
    hips: [0.03 * sway, -0.075 - 0.028 * bob - 0.025 * hurry, 0.01 + 0.05 * hurry], lean: [0.05 - 0.1 * back + 0.12 * hurry, -0.17 * swing, 0.05 * sway],
    // Everything above the hips is held stiff, and the face stays on him as if it hung on a thread.
    chest: [-0.05 + 0.025 * bob + 0.17 * hurry, 0.2 * swing - 0.14 * hurry, -0.07 * sway], head: [0.1 - 0.03 * bob - 0.26 * hurry, -0.03 * swing + 0.14 * hurry, 0.13 + 0.03 * sway],
    handL: [0.37 + 0.03 * hurry, 0.93 + 0.02 * Math.abs(swing) + 0.12 * hurry, 0.05 - 0.09 * swing + 0.2 * hurry], palm: [-0.15 * swing, 0, 0], claw: [0.15 + 0.5 * twitch],
    // The brush is heavy: it drags behind.
    handR: [-0.39 - 0.11 * hurry, 0.93 + 0.13 * hurry, -0.03 + 0.11 * swing - 0.2 * hurry], aim: [-0.16 - 0.2 * hurry, -0.95 + 0.3 * hurry, -0.12 + 0.24 * Math.cos((phase - 0.16) * TAU) - 0.5 * hurry], flex: [-0.35 - 0.3 * Math.cos((phase - 0.26) * TAU)],
  });
}

/** It breathes; and when it is left alone, it goes on painting out its own left arm. */
function standing(t: number, { seed }: Moment): Posture {
  const at = round(t / ACTS.idle!.seconds) * ACTS.idle!.seconds;
  const breath = (late: number): number => Math.sin((t / 2.2) * TAU + late + 0.35 * Math.sin((t / 2.2) * TAU + late));
  const [air, after] = [breath(0), breath(-0.6)];
  const still = posture(STAND, {
    hips: [0.012 * after, -0.02 + 0.008 * air, 0], chest: [0.03 - 0.045 * air, 0, 0.01 * after], head: [0.02 + 0.03 * after, 0.05 * Math.sin(seed), 0.16 + 0.03 * after],
    handL: [0.35 + 0.012 * after, 0.91 + 0.012 * after, 0.05], handR: [-0.35 - 0.012 * after, 0.92 + 0.012 * after, 0.08], claw: [0.1 * after],
  });
  const works = smooth(1.15, 1.75, at) * (1 - smooth(3.7, 4.3, at));
  if (works <= 0) return still;
  // Two strokes down the arm, and a quicker way back up between them.
  const down = flow([[1.7, 0], [2.4, 1], [2.72, 0], [3.42, 1], [3.7, 0.7]], at);
  const [lift, drag] = [Math.sin(Math.PI * smooth(2.4, 2.72, at)), flow([[1.7, 0], [1.9, 0.9], [2.3, 0.9], [2.5, -0.7], [2.7, 0], [2.9, 0.9], [3.3, 0.9], [3.6, 0]], at)];
  const paints = posture(still, {
    hips: [0.03, -0.035 + 0.008 * air, 0], lean: [0, 0.06, 0.02], chest: [0.1 - 0.03 * air, 0.12, 0], head: [0.36 + 0.06 * down, 0.26 + 0.1 * down, 0.26 - 0.1 * down],
    handL: [0.2, 1.25, 0.38], elbowL: [0.9, 0.8, -0.3], palm: [-0.5, 0, 0], claw: [-0.35],
    handR: [lerp(-0.06, -0.1, down), lerp(1.36, 1.37, down) + 0.05 * lift, lerp(0.34, 0.5, down) + 0.03 * lift], elbowR: [-1.0, 0.9, 0.2], aim: [0.92, -0.2, -0.1], flat: [0.15, 0.95, 0.2], flex: [-drag],
  });
  return mixed(still, paints, works);
}

/** It stops too suddenly, and tilts its head: once, and then a little further. */
function looking(t: number, { seed }: Moment): Posture {
  const way = Math.sin(seed * 2.4) > 0 ? 1 : -1;
  const tilt = way * flow([[0, 0.1 * way], [0.1, 0.02 * way], [0.24, 0.5], [0.31, 0.42], [0.48, 0.42], [0.55, 0.62], [0.68, 0.56], [0.8, 0.16 * way]], t);
  const stops = flow([[0, 0], [0.09, 1], [0.24, -0.3], [0.36, 0.08], [0.5, 0]], t);
  return posture(STAND, {
    hips: [0.015 * way * smooth(0.1, 0.3, t), -0.02 - 0.03 * Math.abs(stops), 0.02 * stops], lean: [0.05 * stops, 0, 0], chest: [0.1 * stops, 0, 0.12 * tilt], head: [0.04 - 0.1 * stops, -0.18 * tilt, tilt],
    handL: [0.36, 0.91, 0.04 + 0.1 * stops], handR: [-0.35, 0.92, 0.07 + 0.12 * stops], aim: [-0.155, -1, 0.2 + 0.35 * flow([[0, 0], [0.13, 1], [0.3, -0.5], [0.45, 0.15], [0.6, 0]], t)], flex: [0.8 * flow([[0, -0.4], [0.12, 0.8], [0.3, -0.5], [0.5, 0]], t)],
    claw: [0.55 * smooth(0.45, 0.55, t) * (1 - smooth(0.62, 0.78, t))],
  });
}

// ---------- The creature ----------

/** Three gulps: they go through it from the brush to the head. */
function gulping(p: Posture, t: number): void {
  const [from, to] = [0.45, 1.2];
  if (t < from || t > to) return;
  const k = ((t - from) / (to - from)) * 3;
  const wave = (late: number): number => Math.max(0, Math.sin((k - late) * TAU)) * smooth(0, 0.3, k) * (1 - smooth(2.7, 3, k));
  Object.assign(p, {
    hips: [p.hips[0], p.hips[1] + 0.03 * wave(0.12), p.hips[2]], chest: [p.chest[0] - 0.16 * wave(0.2), p.chest[1], p.chest[2]], head: [p.head[0] - 0.3 * wave(0.3), p.head[1], p.head[2]],
    flex: [p.flex[0] - 0.5 * wave(0)], heart: [1 + 0.3 * wave(0.25)],
  });
}
/** What is held back trembles. */
function trembling(p: Posture, much: number, time: number): void {
  const shake = much * Math.sin(time * 52);
  Object.assign(p, { handR: [p.handR[0] + shake, p.handR[1] + shake * 0.6, p.handR[2]], chest: [p.chest[0], p.chest[1] + shake * 0.6, p.chest[2]] });
}

const goneAt = (t: number): number => smooth(1.02, 1.7, t);

export const creature: Creature = {
  name: "blank",
  height: 1.9,
  shadow: 0.42,
  bones: BONES,
  parts: blankParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  pose(rig, act, t, moment) {
    // What an attack leads over from runs on into it, so that the lead-over holds nothing back and the blow lands on its frame.
    const on = NEXT[act];
    if (on && moment.before?.act === act && t > ACTS[act]!.seconds) {
      this.pose(rig, on, t - ACTS[act]!.seconds, moment);
      return;
    }
    if (act === "rise") {
      const { p, sheet } = rising(t);
      take(rig, p, sheet);
      return;
    }
    const { keys, strict } = ACTS[act] ?? {};
    const p = act === "walk" ? walking(moment) : act === "look" ? looking(t, moment) : keys ? between(keys, t, strict) : standing(t, moment);
    if (act === "fill") gulping(p, t);
    if (act === "windup") trembling(p, 0.008 * smooth(0.5, 0.7, t), moment.time);
    if (act === "raise") trembling(p, 0.006 * smooth(0.5, 0.62, t) * (1 - smooth(0.7, 0.74, t)), moment.time);
    take(rig, p, act === "death" ? falling(t) : WHOLE);
  },
  glow(act, t, { time, seed }) {
    const beat = 0.5 + 0.5 * Math.sin(time * 3.1 + seed * 1.9);
    const weak = act === "stagger" ? through([[0, 2.2], [0.25, 0.45], [0.7, 0.6], [1.05, 1.05]], t) + 0.2 * Math.sin(time * 34) * (1 - smooth(0.2, 0.7, t))
      : act === "death" ? through([[0, 2.4], [0.3, 0.9], [0.9, 0.05]], t) : act === "rise" ? through([[0, 0.1], [0.62, 0.15], [0.78, 1.9], [1.1, 1.05]], t)
        : act === "windup" || act === "raise" ? 1.05 + 0.6 * smooth(0, 0.5, t) : act === "rest" ? 1.3 : act === "fill" ? 0.9 + 0.8 * smooth(FILL.begins, 1.3, t) : 0.95 + 0.25 * beat;
    const threat = act === "windup" ? through([[0, 0.1], [0.3, 1], [0.7, 2.4]], t) : act === "stroke" ? through([[0, 2.4], [0.15, 2.2], [0.4, 0.2]], t)
      : act === "raise" ? through([[0, 0.1], [0.4, 1.1], [0.8, 2.4]], t) : act === "flick" ? through([[0, 2.2], [0.25, 0.1]], t) : 0.1;
    return { weak, threat, gone: act === "death" ? goneAt(t) : 0 };
  },
};
export { effects } from "./blank-effects";
/** What a shot does not meet as a body. */
export const loose = /arm|fore|hand|thumb|finger|bristles|tips/;
