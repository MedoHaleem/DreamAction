// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { CONDUCTOR } from "../../../src/levels/foes/conductor";
import { type Act, BLEND, type Creature, lerp, type Moment, smooth, through } from "../../arena/creatures/rig";
import { between, HERE, hipsAt, type Keys, mixed, type Place, posture, type Posture, STAND, type Stuck, take, type Three, trailing } from "./conductor-body";
import { BONES, conductorParts } from "./conductor-shape";

export { effects } from "./conductor-effects";

/**
 * The Conductor: stiff, thin and exact, like a clock on two legs. He moves in ticks while he has time, and all at once when
 * he strikes. What the rules have to agree with is in `CONDUCTOR`: the seconds of every act and the frames that hurt.
 */

const { tickets: TICKETS, punch: PUNCH, leaves: LEAVES, stopped: STOPPED } = CONDUCTOR;
const TAU = Math.PI * 2;
const round = (v: number): number => v - Math.floor(v);

// ---------- Postures ----------

/** Turned away to his right, the fan open beside his lamp, weight on the back foot. */
const COCKED = posture(STAND, {
  hips: [-0.05, -0.1, -0.14], lean: [-0.06, -0.16, 0.03], chest: [-0.13, -0.36, 0.05], head: [0.12, 0.44, -0.06], cap: [-0.05, 0, 0],
  footL: [0.02, 0.24, 0, -0.12, 0.35], footR: [0.03, -0.34, 0, 0, -0.05],
  handL: [-0.17, 1.72, 0.4], elbowL: [1.0, 1.75, 0.9], aimL: [-0.3, 0.93, 0.05], flatL: [0.5, 0, 0.86],
  handR: [-0.72, 1.02, -0.3], elbowR: [-1.2, 1.5, -0.8], aimR: [-0.35, -0.8, -0.45], flatR: [0.75, -0.2, -0.3], jaw: [0.28], fan: [1.45, 1], coat: [-0.05, 0.08],
});
/** The arm is out, the fan leaves it flat and low. */
const LOOSED = posture(STAND, {
  hips: [0.05, -0.17, 0.15], lean: [0.16, 0.22, 0], chest: [0.2, 0.42, 0], head: [-0.24, -0.55, 0], cap: [0.08, 0, 0],
  footL: [0.05, 0.42, 0, 0, 0.4], footR: [0.03, -0.34, 0, 0.42, -0.05],
  handL: [-0.32, 1.4, 0.58], elbowL: [1.1, 1.0, 0.3], aimL: [-0.59, 0.26, 0.76], flatL: [0.11, 0.96, -0.24],
  handR: [-0.62, 1.2, -0.5], elbowR: [-1.3, 1.7, -0.4], aimR: [-0.4, -0.3, -0.9], flatR: [0.6, -0.6, 0], jaw: [0.1], fan: [1.6, 1], coat: [0.2, 0.12],
});
const THROWN = posture(LOOSED, {
  hips: [0.07, -0.2, 0.19], lean: [0.2, 0.34, -0.02], chest: [0.26, 0.6, -0.05], head: [-0.3, -0.8, 0],
  handL: [0.98, 1.36, 0.32], elbowL: [1.2, 1.0, -0.7], aimL: [0.85, 0.05, 0.3], flatL: [-0.2, 0.95, 0], fan: [0.5, 0], coat: [0.28, 0.18], footR: [0.03, -0.34, 0, 0.6, -0.05],
});
/** Tall as a signal, one arm out and the jaws wide open over his cap: there nothing hides them from the banisher, not even his own back. */
const RAISED = posture(STAND, {
  hips: [-0.02, -0.06, -0.17], lean: [-0.12, -0.18, 0], chest: [-0.24, -0.24, -0.05], head: [0.36, 0.4, 0], cap: [-0.05, 0, 0],
  footL: [0.03, 0.26, 0, -0.1, 0.4], footR: [0.03, -0.32, 0, 0, 0],
  handR: [0.04, 2.24, 0.43], elbowR: [-1.1, 1.95, -0.1], aimR: [0.09, 0.93, 0.37], flatR: [0.42, -0.37, 0.83], jaw: [0.85],
  handL: [0.92, 1.42, 0.5], elbowL: [0.9, 0.9, -0.1], aimL: [0.86, 0.36, 0.25], flatL: [-0.05, -0.35, 0.95], fan: [1.35, 1], coat: [-0.05, 0.08],
});
const PUNCHED = posture(STAND, {
  hips: [-0.03, -0.24, 0.2], lean: [0.3, 0.2, 0], chest: [0.3, 0.4, 0.03], head: [-0.5, -0.5, 0], cap: [0.1, 0, 0],
  footL: [0.05, 0.52, 0, 0, 0.45], footR: [0.03, -0.62, 0, 0.75, 0.2],
  handR: [-0.31, 2.4, 0.46], elbowR: [-1, 2.2, 0.3], aimR: [-0.55, 0.11, 0.83], flatR: [0.16, 0.99, -0.03], jaw: [0],
  handL: [0.7, 1.15, -0.42], elbowL: [1.2, 1.5, -1], aimL: [0.35, -0.5, -0.8], flatL: [-0.5, 0.5, 0], fan: [0.6, 1], coat: [0.1, 0.12],
});
/** Over his own blow: the jaws in the floor. */
const SUNK = posture(PUNCHED, {
  hips: [-0.03, -0.36, 0.3], lean: [0.34, 0.16, 0], chest: [0.52, 0.26, 0.03], head: [-0.36, -0.3, 0], cap: [0.2, 0, 0], footR: [0.03, -0.62, 0, 0.85, 0.2],
  handR: [-0.14, 1.59, 0.82], elbowR: [-1.4, 1.75, 0.2], aimR: [-0.24, -0.44, 0.87], flatR: [-0.14, 0.91, 0.39], handL: [0.72, 1.1, -0.3], coat: [0, 0.1],
});
const SAGGED = posture(STAND, {
  hips: [0, -0.12, 0.02], lean: [0.1, 0, 0], chest: [0.34, 0.05, 0.03], head: [0.4, 0, 0.05], cap: [0.18, 0, 0], footL: [0.02, 0.22, 0, 0, 0.3], footR: [0.02, -0.3, 0, 0.1, 0],
  handL: [0.4, 0.68, 0.22], handR: [-0.42, 0.7, 0.24], fan: [0.55, 1],
});

/** Two pinching jaws at the peak of his cap: a civil good-bye. */
const GREETS = posture(STAND, {
  hips: [0, -0.05, -0.01], lean: [0.03, 0, 0], chest: [0.12, 0.16, 0.02], head: [0.3, 0.05, 0.06], cap: [0.34, 0, 0],
  handR: [-0.4, 1.7, 0.42], elbowR: [-1.3, 1.2, 0.3], aimR: [0.62, 0.72, -0.1], flatR: [-0.2, 0.3, 0.9], jaw: [0.12], fan: [0.3, 1], footR: [0, -0.02, 0, 0, 0],
});

const ACTS: Readonly<Record<string, Act & { keys?: Keys; strict?: boolean }>> = {
  idle: { seconds: 4, loops: true },
  walk: { seconds: 0.8, loops: true },
  sidewalk: { seconds: 0.6, loops: true },
  rise: {
    seconds: 1.2, loops: false, keys: [
      [0, posture(STAND, { hips: [0, -0.1, -0.98], chest: [0.2, 0, 0], head: [0.35, 0, 0], cap: [0.3, 0, 0], footL: [0, -0.94, 0, 0, 0.35], footR: [0, -1, 0, 0, 0.35], fan: [0.1, 1], handR: [-0.3, 0.8, 0.2], handL: [0.3, 0.8, 0.2] })],
      [0.22, posture(STAND, { hips: [0, -0.1, -0.94], chest: [0.24, 0, 0], head: [0.35, 0, 0], cap: [0.3, 0, 0], footL: [0, -0.9, 0.05, 0.2, 0.35], footR: [0, -1, 0, 0, 0.35], fan: [0.1, 1], handR: [-0.3, 0.8, 0.2], handL: [0.3, 0.8, 0.2] })],
      [0.42, posture(STAND, { hips: [0.02, -0.12, -0.6], lean: [0.08, -0.12, 0], chest: [0.2, 0.2, 0], head: [0.3, -0.08, 0], cap: [0.28, 0, 0], footL: [0, -0.36, 0.05, -0.25, 0.4], footR: [0, -1, 0, 0.5, 0.35], fan: [0.1, 1], handL: [0.42, 0.72, -0.1], handR: [-0.42, 0.74, 0.32], coat: [0.25, 0.08] })],
      [0.55, posture(STAND, { hips: [0.02, -0.14, -0.34], lean: [0.08, 0, 0], chest: [0.16, 0, 0], head: [0.24, 0, 0], cap: [0.22, 0, 0], footL: [0, -0.36, 0, 0, 0.4], footR: [0, -0.6, 0.16, 0.5, 0.35], fan: [0.12, 1], handL: [0.44, 0.7, 0.12], handR: [-0.45, 0.7, 0.14], coat: [0.2, 0.08] })],
      [0.72, posture(STAND, { hips: [-0.02, -0.1, -0.08], lean: [0.05, 0.1, 0], chest: [0.08, -0.12, 0], head: [0.2, 0, 0], cap: [0.18, 0, 0], footL: [0, -0.36, 0, 0.45, 0.4], footR: [0, 0.02, 0, -0.2, 0.3], fan: [0.15, 1], handL: [0.44, 0.7, 0.3], handR: [-0.45, 0.7, -0.05], coat: [0.1, 0.05] })],
      // Heels together, chin up, and the fan snaps open.
      [0.9, posture(STAND, { hips: [0, 0.005, 0.02], chest: [-0.06, 0, 0], head: [-0.06, 0, 0], cap: [0.02, 0, 0.012], footL: [0, 0.03, 0.04, 0.15, 0.1], footR: [0, -0.02, 0, 0, 0], fan: [1.35, 1], jaw: [0.35], handL: [0.5, 0.74, 0.18], coat: [-0.12, 0.05] })],
      [1.02, posture(STAND, { hips: [0, -0.03, 0], chest: [0.03, 0, 0], fan: [0.9, 1], jaw: [0] })],
      [1.2, STAND],
    ],
  },
  emerge: {
    seconds: 1.2, loops: false, keys: [
      [0, posture(STAND, { chest: [0.1, 0, 0], head: [-0.3, 0, 0], handL: [0.3, 2.3, 0.2], handR: [-0.3, 2.3, 0.1], elbowL: [1.2, 1.9, 0], elbowR: [-1.2, 1.9, 0], aimL: [0, 1, 0.1], aimR: [0, 1, -0.1], fan: [0.1, 1], footL: [0, 0, -0.03, 0.9, 0.5], footR: [0, 0, -0.03, 0.9, 0.5] })],
      [0.4, posture(STAND, { chest: [-0.12, 0, 0], head: [-0.2, 0, 0], handL: [0.72, 1.75, 0.2], handR: [-0.72, 1.75, 0.1], elbowL: [1.2, 1.2, -0.4], elbowR: [-1.2, 1.2, -0.4], aimL: [0.7, 0.6, 0.1], aimR: [-0.7, 0.6, -0.1], fan: [0.3, 1], jaw: [0.5], coat: [0, -0.02], footL: [0, 0, 0, 0.9, 0.5], footR: [0, 0, 0, 0.9, 0.5] })],
      [0.6, posture(STAND, { hips: [0, -0.02, 0], cap: [-0.1, 0, 0.09], handL: [0.8, 1.35, 0.15], handR: [-0.8, 1.35, 0.1], coat: [0, 0.3], fan: [0.6, 1], jaw: [0.6], footL: [0.05, 0.05, 0, 0.4, 0.2], footR: [0.05, -0.05, 0, 0.4, 0.2] })],
      [0.76, posture(STAND, { hips: [0, -0.24, -0.02], lean: [0.1, 0, 0], chest: [0.26, 0, 0], head: [0.25, 0, 0], cap: [0.14, 0, 0], handL: [0.6, 0.8, 0.2], handR: [-0.6, 0.8, 0.2], coat: [0, 0.12], fan: [1.4, 1], footL: [0.06, 0.06, 0, 0, 0], footR: [0.06, -0.06, 0, 0, 0] })],
      [1, posture(STAND, { hips: [0, 0, 0], chest: [-0.05, 0, 0], head: [-0.05, 0, 0], footL: [0.05, 0.05, 0, 0, 0], footR: [0.05, -0.05, 0, 0, 0] })],
      [1.2, STAND],
    ],
  },
  windup: {
    seconds: TICKETS.windup, loops: false, keys: [
      [0, STAND],
      // The other way first: he leans over the front foot and lets the fan sink.
      [0.2, posture(STAND, { hips: [0.05, -0.08, 0.06], lean: [0.08, 0.1, -0.02], chest: [0.14, 0.24, -0.02], head: [0, -0.28, 0], footL: [0.02, 0.2, 0.03, -0.1, 0.35], footR: [0.02, -0.1, 0, 0.2, 0], handL: [0.56, 0.72, 0.34], fan: [0.5, 1], jaw: [0.2] })],
      [0.36, posture(COCKED, { hips: [-0.01, -0.12, -0.02], lean: [0, -0.1, 0], chest: [0.02, -0.18, 0.02], head: [0.05, 0.25, 0], footL: [0.02, 0.24, 0, 0, 0.35], footR: [0.03, -0.28, 0.05, 0.1, 0], handL: [0.44, 1.45, 0.56], elbowL: [1.2, 1.2, 0.2], aimL: [0.25, 0.75, 0.6], flatL: [0.4, -0.4, 0.8], fan: [0.35, 1], handR: [-0.58, 0.82, -0.08], coat: [0.05, 0.06] })],
      [0.54, posture(COCKED, { hips: [-0.06, -0.12, -0.17], chest: [-0.18, -0.44, 0.06], head: [0.14, 0.53, -0.08], fan: [0.7, 1] })],
      // The fan snaps open beside the lamp: that is the picture to remember.
      [0.64, posture(COCKED, { fan: [1.6, 1] })],
      [0.9, posture(COCKED, { hips: [-0.055, -0.115, -0.155], chest: [-0.15, -0.4, 0.055] })],
    ],
  },
  throw: {
    seconds: TICKETS.throws, loops: false, strict: true, keys: [
      [0, posture(COCKED, { hips: [-0.055, -0.115, -0.155], chest: [-0.15, -0.4, 0.055] })],
      [0.045, posture(COCKED, { hips: [0, -0.15, 0], lean: [0.08, 0.08, 0], chest: [0.02, -0.3, 0.03], head: [-0.05, 0.25, 0], footL: [0.04, 0.36, 0.03, -0.15, 0.4], footR: [0.03, -0.34, 0, 0.15, -0.05], handL: [-0.14, 1.32, 0.66], aimL: [-0.25, 0.4, 0.8], flatL: [0.4, 0.8, 0.3], coat: [0, 0.08] })],
      [TICKETS.leaves, LOOSED],
      [TICKETS.leaves + 0.02, posture(LOOSED, { handL: [0.05, 1.38, 0.78], fan: [1, 0], aimL: [-0.1, 0.2, 0.9] })],
      [0.2, THROWN],
      [0.34, posture(THROWN, { hips: [0.08, -0.22, 0.2], chest: [0.3, 0.66, -0.06], handL: [1.0, 1.24, 0.02], aimL: [0.8, -0.2, -0.4], coat: [0.12, 0.12] })],
      [0.5, posture(THROWN, { hips: [0.06, -0.19, 0.16], chest: [0.3, 0.5, -0.05], head: [-0.2, -0.6, 0], handL: [0.9, 1.0, 0.1], aimL: [0.6, -0.7, 0], flatL: [-0.6, 0.6, 0.5], coat: [0.05, 0.05], footR: [0.03, -0.34, 0, 0.45, -0.05] })],
    ],
  },
  /** One new ticket after the other out of his sleeve, and all the while his watch lies open. */
  deal: {
    seconds: TICKETS.rest, loops: false, keys: [
      [0, posture(THROWN, { hips: [0.06, -0.19, 0.16], chest: [0.3, 0.5, -0.05], head: [-0.2, -0.6, 0], handL: [0.9, 1.0, 0.1], aimL: [0.6, -0.7, 0], flatL: [-0.6, 0.6, 0.5], coat: [0.05, 0.05], footR: [0.03, -0.34, 0, 0.45, -0.05] })],
      [0.24, posture(SAGGED, { hips: [0.02, -0.17, 0.08], footL: [0.05, 0.42, 0, 0, 0.4], footR: [0.03, -0.34, 0, 0.3, 0], handL: [0.62, 0.78, 0.2], fan: [0.1, 0] })],
      [0.46, posture(SAGGED, { hips: [0, -0.13, 0.02], chest: [0.16, 0.1, 0], head: [0.38, 0.2, 0.04], footL: [0.04, 0.38, 0, 0, 0.4], footR: [0.03, -0.2, 0.05, 0.3, 0], handL: [0.4, 1.22, 0.42], elbowL: [1, 0.8, -0.2], aimL: [-0.35, 0.8, 0.35], flatL: [0.3, -0.3, 0.9], fan: [0.05, 0.02] })],
      [0.6, posture(STAND, { hips: [0, -0.07, 0.04], chest: [0.12, 0.1, 0], head: [0.36, 0.2, 0.04], footL: [0.04, 0.34, 0, 0.1, 0.35], footR: [0.02, -0.04, 0, 0, 0], handL: [0.38, 1.28, 0.42], elbowL: [1, 0.8, -0.2], aimL: [-0.35, 0.85, 0.3], flatL: [0.3, -0.3, 0.9], fan: [0.1, 0.9] })],
      [0.7, posture(STAND, { hips: [0, -0.05, 0.02], chest: [0.04, 0.05, 0], head: [0.2, 0.14, 0], footL: [0.03, 0.2, 0.05, 0.1, 0.2], handL: [0.48, 1.22, 0.46], elbowL: [1.1, 0.7, -0.3], aimL: [0.2, 0.85, 0.3], flatL: [0.1, -0.3, 0.9], fan: [1.5, 1] })],
      [0.84, posture(STAND, { hips: [0, -0.03, 0], head: [0.06, 0, 0], footL: [0.01, 0.05, 0, 0, 0.05], handL: [0.5, 1.02, 0.42], elbowL: [1.1, 0.8, -0.6], aimL: [0.3, 0.2, 0.8], flatL: [-0.2, -0.4, 0.8], fan: [0.95, 1] })],
      [1.1, STAND],
    ],
  },
  raise: {
    seconds: PUNCH.windup, loops: false, keys: [
      [0, STAND],
      // Down into his knees and round to his right, the iron far behind him.
      [0.19, posture(STAND, { hips: [-0.07, -0.25, 0.03], lean: [0.2, -0.2, -0.03], chest: [0.32, -0.42, -0.06], head: [-0.34, 0.56, 0.04], cap: [0.06, 0, 0], footL: [0.03, 0.16, 0, 0, 0.3], footR: [0.03, -0.3, 0.02, 0.35, 0], handR: [-0.56, 0.86, -0.34], elbowR: [-1.2, 1.5, -0.9], aimR: [-0.3, -0.75, -0.6], jaw: [0], handL: [0.5, 0.95, 0.42], fan: [0.3, 1], coat: [0, 0.06] })],
      [0.33, posture(RAISED, { hips: [-0.02, -0.12, -0.06], lean: [0, -0.05, 0], chest: [0.04, -0.05, 0], head: [0, 0.1, 0], handR: [-0.62, 1.84, 0.14], elbowR: [-1.4, 1.4, -0.3], aimR: [-0.43, 0.88, 0.22], flatR: [0.27, -0.13, 0.95], jaw: [0.3], handL: [0.72, 1.1, 0.5], fan: [0.5, 1], footL: [0.03, 0.22, 0.04, -0.1, 0.4], coat: [0, 0.14] })],
      [0.46, posture(RAISED, { hips: [-0.02, -0.02, -0.2], chest: [-0.32, -0.28, -0.06], handR: [-0.02, 2.3, 0.4], aimR: [-0.04, 0.96, 0.29], jaw: [0.4], cap: [-0.08, 0, 0] })],
      [0.54, posture(RAISED, { jaw: [1.08] })],
      [0.7, RAISED],
    ],
  },
  punch: {
    seconds: PUNCH.lasts, loops: false, strict: true, keys: [
      [0, RAISED],
      [0.055, posture(PUNCHED, { hips: [-0.02, -0.14, 0.04], lean: [0.12, 0, 0], chest: [0.05, 0.05, 0], head: [-0.2, -0.1, 0], footL: [0.05, 0.46, 0.08, -0.25, 0.45], footR: [0.03, -0.54, 0.05, 0.6, 0.1], handR: [0.06, 2.33, 0.31], elbowR: [-1.1, 2.1, 0.1], aimR: [0.02, 0.64, 0.77], flatR: [0.07, -0.71, 0.7], jaw: [1.05], handL: [0.66, 1.1, 0.1], aimL: [0.5, -0.5, 0.2] })],
      [PUNCH.hits - 0.015, posture(PUNCHED, { jaw: [0.8] })],
      [PUNCH.hits, PUNCHED],
      [0.22, posture(SUNK, { hips: [-0.03, -0.4, 0.33], chest: [0.6, 0.28, 0.04], head: [-0.26, -0.3, 0], cap: [0.36, 0, 0] })],
      [0.3, posture(SUNK, { hips: [-0.03, -0.32, 0.26], chest: [0.45, 0.24, 0.03], head: [-0.4, -0.3, 0], cap: [0.12, 0, 0] })],
      [PUNCH.lasts, SUNK],
    ],
  },
  /** The jaws are in the floor: he tugs twice before they come. After a hit he begins in the middle. */
  pull: {
    seconds: PUNCH.missed, loops: false, keys: [
      [0, SUNK],
      [0.16, posture(SUNK, { hips: [-0.03, -0.27, 0.16], lean: [0.3, 0.1, 0], chest: [0.4, 0.2, 0], head: [-0.1, -0.1, 0], coat: [0, 0.05] })],
      [0.28, posture(SUNK, { chest: [0.56, 0.24, 0.03], cap: [0.32, 0, 0] })],
      [0.46, posture(SUNK, { hips: [-0.03, -0.25, 0.08], lean: [0.32, 0.06, 0], chest: [0.42, 0.14, 0], head: [0.05, 0, 0], handL: [0.6, 0.9, 0.3], coat: [-0.05, 0.05] })],
      // Out they come, and he with them.
      [0.62, posture(STAND, { hips: [0, -0.1, -0.12], lean: [-0.05, -0.1, 0], chest: [-0.16, -0.22, 0], head: [-0.05, 0.1, 0], cap: [-0.05, 0, 0.03], footL: [0.05, 0.4, 0, -0.3, 0.45], footR: [0.03, -0.42, 0, 0, 0.1], handR: [-0.62, 1.3, 0.35], elbowR: [-1.3, 1.2, -0.5], aimR: [-0.4, 0.2, 0.8], flatR: [-0.7, 0.6, 0.2], jaw: [0.5], handL: [0.66, 0.9, 0.1], coat: [-0.2, 0.1] })],
      [0.84, posture(STAND, { hips: [0, -0.1, -0.02], lean: [0.05, 0, 0], chest: [0.16, 0, 0], head: [0.25, 0, 0], cap: [0.1, 0, 0], footL: [0.04, 0.2, 0.06, 0.1, 0.3], footR: [0.03, -0.36, 0, 0, 0.1], handR: [-0.5, 0.86, 0.3], aimR: [-0.1, -0.7, 0.6], jaw: [0.6], coat: [0.05, 0] })],
      [1, posture(STAND, { hips: [0, -0.06, 0], chest: [0.05, 0, 0], footL: [0.01, 0.05, 0, 0, 0.1], footR: [0.02, -0.2, 0.06, 0.25, 0], jaw: [0.25] })],
      [1.12, posture(STAND, { hips: [0, -0.02, 0], jaw: [0.45] })],
      [1.18, posture(STAND, { hips: [0, -0.015, 0], jaw: [0] })],
      [PUNCH.missed, STAND],
    ],
  },
  leave: {
    seconds: LEAVES.lasts, loops: false, keys: [
      [0, STAND],
      [0.18, posture(GREETS, { hips: [0, -0.02, 0.02], chest: [0.02, 0.1, 0], head: [0.1, 0, 0], cap: [0.02, 0, 0], handR: [-0.5, 1.35, 0.5], aimR: [0.2, 0.7, 0.5] })],
      [0.32, GREETS],
      [0.46, posture(GREETS, { hips: [-0.03, -0.12, -0.34], lean: [0.1, -0.08, 0], chest: [0.14, 0.1, 0], footL: [0, 0.02, 0, -0.35, 0.3], footR: [0.02, -0.72, 0, 0.25, 0.3], cap: [0.36, 0, 0], coat: [-0.2, 0.06] })],
      [0.6, posture(GREETS, { hips: [0.02, -0.1, -0.82], lean: [0.06, 0.06, 0], footL: [0.02, -0.94, 0.05, 0.2, 0.3], footR: [0.02, -0.8, 0, -0.1, 0.3], handR: [-0.42, 1.2, 0.3], aimR: [0.1, -0.2, 0.9], coat: [-0.25, 0.06] })],
      [0.76, posture(STAND, { hips: [0, -0.05, -0.98], head: [0.35, 0, 0], cap: [0.3, 0, 0], footL: [0, -0.96, 0, 0, 0.3], footR: [0, -1, 0, 0, 0.3], fan: [0.1, 1] })],
      [LEAVES.lasts, posture(STAND, { hips: [0, -0.05, -0.98], head: [0.35, 0, 0], cap: [0.3, 0, 0], footL: [0, -0.96, 0, 0, 0.3], footR: [0, -1, 0, 0, 0.3], fan: [0.1, 1] })],
    ],
  },
  sink: {
    seconds: LEAVES.lasts, loops: false, keys: [
      [0, STAND],
      [0.16, posture(GREETS, { hips: [0, -0.04, 0], cap: [0.1, 0, 0], handR: [-0.5, 1.35, 0.5], aimR: [0.2, 0.7, 0.5] })],
      [0.28, posture(GREETS, { hips: [0, -0.14, -0.02], chest: [0.2, 0.16, 0.02] })],
      [0.38, posture(GREETS, { hips: [0, 0, 0], chest: [0, 0.1, 0], head: [0.1, 0, 0], cap: [0.2, 0, 0], footL: [-0.03, 0, 0, 0.9, 0.5], footR: [-0.03, 0, 0, 0.9, 0.5] })],
      [0.56, posture(STAND, { cap: [-0.1, 0, 0.26], head: [-0.1, 0, 0], handL: [0.5, 2.0, 0.1], handR: [-0.45, 2.0, 0.1], elbowL: [1.2, 1.7, 0], elbowR: [-1.2, 1.7, 0], aimL: [0.2, 1, 0], aimR: [-0.2, 1, 0], flatL: [-0.4, 0, 0.9], flatR: [-0.4, 0, 0.9], fan: [0.3, 1], coat: [0, 0.5], footL: [-0.03, 0, 0, 0.9, 0.5], footR: [-0.03, 0, 0, 0.9, 0.5] })],
      [LEAVES.lasts, posture(STAND, { cap: [0, 0, 0.05], handL: [0.3, 2.3, 0.1], handR: [-0.3, 2.3, 0.1], elbowL: [1.2, 1.7, 0], elbowR: [-1.2, 1.7, 0], aimL: [0, 1, 0], aimR: [0, 1, 0], fan: [0.1, 1], coat: [0, 0.3], footL: [-0.03, 0, 0, 0.9, 0.5], footR: [-0.03, 0, 0, 0.9, 0.5] })],
    ],
  },
  "windup stopped": { seconds: STOPPED, loops: false },
  "raise stopped": { seconds: STOPPED, loops: false },
  flinch: {
    seconds: 0.25, loops: false, strict: true, keys: [
      [0, STAND],
      [0.05, posture(STAND, { hips: [0.02, -0.07, -0.12], lean: [-0.08, 0.1, 0.02], chest: [-0.32, 0.34, 0.1], head: [-0.36, 0.2, 0.16], cap: [-0.24, 0.12, 0.08], footL: [0, 0.02, 0, -0.22, 0], footR: [0, -0.02, 0, -0.12, 0], handL: [0.78, 1.05, 0.26], handR: [-0.72, 0.98, 0.3], elbowL: [1.1, 0.9, -0.9], elbowR: [-1.1, 0.9, -0.9], aimL: [0.5, -0.7, 0.3], aimR: [-0.5, -0.7, 0.4], fan: [1.6, 1], jaw: [0.8], coat: [-0.05, 0.14], watch: [-0.6, 0, 0] })],
      [0.15, posture(STAND, { hips: [0, -0.09, -0.02], lean: [0.04, 0, 0], chest: [0.15, -0.06, -0.03], head: [0.2, -0.06, -0.04], cap: [0.2, -0.03, 0], handL: [0.5, 0.72, 0.24], handR: [-0.5, 0.72, 0.28], fan: [0.7, 1], jaw: [0.1], coat: [0.05, 0.02], watch: [0.2, 0, 0] })],
      [0.25, STAND],
    ],
  },
  stagger: {
    seconds: 0.9, loops: false, strict: true, keys: [
      [0, STAND],
      [0.09, posture(STAND, { hips: [0.02, -0.05, -0.16], lean: [-0.16, 0, 0], chest: [-0.36, 0.2, 0.08], head: [-0.4, 0.15, 0.12], cap: [-0.3, 0.1, 0.1], footR: [0.04, -0.24, 0.1, -0.1, 0], footL: [0, 0.02, 0, -0.3, 0], handL: [0.86, 1.6, 0.25], handR: [-0.88, 1.5, 0.1], elbowL: [1.1, 0.9, -0.8], elbowR: [-1.1, 0.9, -0.8], aimL: [0.8, 0.5, 0.2], aimR: [-0.8, 0.4, 0.2], fan: [1.7, 1], jaw: [0.9], coat: [-0.15, 0.2], watch: [-0.7, 0, 0] })],
      [0.26, posture(STAND, { hips: [0, -0.16, -0.34], lean: [-0.12, 0, 0.04], chest: [-0.24, 0.26, 0.12], head: [-0.05, 0.1, 0.14], cap: [-0.1, 0.12, 0.02], footR: [0.12, -0.62, 0, 0, -0.1], footL: [0, 0.02, 0, -0.42, 0], handL: [0.92, 1.35, 0.4], handR: [-0.92, 1.42, -0.1], elbowL: [1.1, 0.8, -0.8], elbowR: [-1.1, 0.9, -0.8], aimL: [0.9, 0.1, 0.4], aimR: [-0.85, 0.1, -0.3], fan: [0.7, 1], jaw: [0.5], coat: [0.1, 0.25], watch: [0.3, 0, 0] })],
      // He catches himself: over the front foot, both hands low, the cap in his face.
      [0.46, posture(STAND, { hips: [0, -0.2, -0.16], lean: [0.16, 0, 0], chest: [0.4, 0.05, -0.04], head: [0.36, -0.05, -0.06], cap: [0.42, 0, 0], footR: [0.12, -0.62, 0, 0.2, -0.1], footL: [0, 0.02, 0, 0, 0], handL: [0.6, 0.8, 0.34], handR: [-0.6, 0.78, 0.3], fan: [0.4, 1], jaw: [0.1], coat: [0.2, 0.06], watch: [0.2, 0, 0] })],
      [0.66, posture(STAND, { hips: [0, -0.1, -0.06], lean: [0.05, 0, 0], chest: [0.16, 0, 0], head: [0.24, 0, 0], cap: [0.34, 0, 0], footR: [0.05, -0.3, 0.07, 0.3, 0], handR: [-0.5, 0.78, 0.3], fan: [0.8, 1], watch: [-0.08, 0, 0] })],
      [0.9, STAND],
    ],
  },
  death: {
    seconds: 1.8, loops: false, keys: [
      [0, STAND],
      // His time runs out: bolt upright on his toes, everything open.
      [0.12, posture(STAND, { hips: [0, 0.02, -0.04], lean: [-0.05, 0, 0], chest: [-0.34, 0, 0], head: [-0.42, 0, 0.05], cap: [-0.2, 0, 0.12], footL: [0, 0.02, 0, 0.35, 0], footR: [0, -0.02, 0, 0.35, 0], handL: [0.88, 1.35, 0.1], handR: [-0.88, 1.35, 0.1], elbowL: [1, 0.9, -0.8], elbowR: [-1, 0.9, -0.8], aimL: [0.8, 0.1, 0.2], aimR: [-0.8, 0.1, 0.2], fan: [1.9, 1], jaw: [1], coat: [0, 0.22], watch: [-0.5, 1, 14] })],
      [0.5, posture(STAND, { hips: [0, 0.03, -0.02], chest: [-0.22, 0, 0], head: [-0.3, 0, -0.05], cap: [-0.12, 0, 0.05], footL: [0, 0.02, 0, 0.4, 0], footR: [0, -0.02, 0, 0.4, 0], handL: [0.8, 1.1, 0.05], handR: [-0.8, 1.1, 0.05], elbowL: [1, 0.9, -0.8], elbowR: [-1, 0.9, -0.8], aimL: [0.6, -0.4, 0.2], aimR: [-0.6, -0.4, 0.2], fan: [1.7, 1], jaw: [0.8], coat: [0, 0.12], watch: [0.1, 5, 60] })],
      // And then there is nobody left in the coat.
      [0.86, posture(STAND, { hips: [0, -0.5, 0], lean: [0.05, 0, 0], chest: [0.18, 0, 0.03], head: [0.35, 0, 0.1], cap: [-0.1, 0, 0.3], footL: [0.12, 0.06, 0, 0, -0.1], footR: [0.12, -0.06, 0, 0, -0.1], handL: [0.62, 1.28, 0.24], handR: [-0.62, 1.3, 0.22], elbowL: [1.1, 1.8, -0.2], elbowR: [-1.1, 1.8, -0.2], aimL: [0.5, 0.1, 0.5], aimR: [-0.5, 0.1, 0.5], fan: [0.6, 1], jaw: [0.4], coat: [0, 0.1], watch: [0.2, 6, 72] })],
      [1.06, posture(STAND, { hips: [0, -0.64, -0.02], lean: [0.1, 0, 0], chest: [0.42, 0.05, 0.06], head: [0.62, 0, 0.16], cap: [0.2, 0.05, 0.02], footL: [0.12, 0.06, 0, 0, -0.1], footR: [0.12, -0.06, 0, 0, -0.1], handL: [0.6, 1.34, 0.36], handR: [-0.6, 1.36, 0.34], elbowL: [1.1, 1.6, -0.2], elbowR: [-1.1, 1.6, -0.2], aimL: [0.4, -0.1, 0.8], aimR: [-0.4, -0.1, 0.8], fan: [0.2, 1], jaw: [0.2], watch: [0.3, 6, 72.5] })],
      [1.8, posture(STAND, { hips: [0, -0.68, -0.02], lean: [0.14, 0, 0], chest: [0.52, 0.05, 0.08], head: [0.75, 0, 0.2], cap: [0.4, 0.12, 0], footL: [0.12, 0.06, 0, 0, -0.1], footR: [0.12, -0.06, 0, 0, -0.1], handL: [0.6, 1.38, 0.38], handR: [-0.6, 1.4, 0.36], elbowL: [1.1, 1.6, -0.2], elbowR: [-1.1, 1.6, -0.2], aimL: [0.4, -0.1, 0.8], aimR: [-0.4, -0.1, 0.8], fan: [0.1, 1], jaw: [0.15], watch: [0.3, 6, 72.5] })],
    ],
  },
};

// ---------- What holds his jaws ----------

/** After a blow into the floor they stay where they are, whatever he does, and give a little with every tug. */
function stuckAt(act: string, t: number): Stuck | undefined {
  const firm = act === "punch" ? smooth(0.14, 0.2, t) : act === "pull" ? 1 - smooth(0.47, 0.54, t) : 0;
  if (firm <= 0) return undefined;
  const tug = act === "pull" ? through([[0, 0], [0.14, 1], [0.26, 0.3], [0.44, 2.4]], t) : 0;
  return { at: [0.2 + 0.006 * tug * Math.sin(t * 70), 0.47 + 0.03 * tug, 1.16 - 0.012 * tug], aim: [-0.03, -0.95, 0.28 - 0.03 * tug], flat: [0.2, 0.3, 0.93], firm };
}

// ---------- What his watch does to him ----------

/** Seconds on his watch: the hand rests, and then jumps. */
const tick = (time: number, each = 0.5): number => {
  const k = time / each;
  return (Math.floor(k) + smooth(0, 0.22, round(k))) * each;
};
const steady = (time: number): readonly [number, number] => [time * 0.05, (tick(time) / 0.5) * (TAU / 12)];

/** He stands still in the middle of a movement. Twice his watch tries to go on, and fails; then his strength is gone. */
function stopped(held: Posture, t: number): Posture {
  const tries = [0.42, 0.86].reduce((sum, at) => sum + smooth(at, at + 0.04, t) * (1 - smooth(at + 0.05, at + 0.22, t)), 0);
  const p = posture(held, {
    chest: [held.chest[0] + 0.06 * tries, held.chest[1] + 0.09 * tries, held.chest[2]], head: [held.head[0] + 0.05 * tries, held.head[1] - 0.12 * tries, held.head[2] + 0.05 * tries],
    jaw: [held.jaw[0] - 0.2 * tries], watch: [0.12 * tries, held.watch[1], 0.35 * tries],
  });
  return mixed(p, posture(SAGGED, { footL: held.footL, footR: held.footR }), smooth(1.18, 1.42, t));
}

// ---------- On his feet ----------

interface Gait {
  stride: number;
  down: number;
  lands: number;
  high: number;
  off: number;
  tuck: number;
  heel: number;
}
/** Long stiff legs: he sets them down like a pair of compasses. */
const WALK: Gait = { stride: 1.62, down: 0.58, lands: 0.44, high: 0.15, off: 0.62, tuck: 0.35, heel: -0.3 };
const ASIDE: Gait = { stride: 0.62, down: 0.55, lands: 0.17, high: 0.09, off: 0.25, tuck: 0.2, heel: 0 };

/** One foot in its round, 0 as it lands: along the way, up and roll. On the ground it goes back as fast as he goes forward. */
function step({ stride, down, lands, high, off, tuck, heel }: Gait, k: number): readonly [number, number, number] {
  const back = lands - stride * down;
  if (k < down) {
    const on = k / down;
    return [lands - stride * k, 0, on < 0.5 ? heel * (1 - smooth(0, 0.18, on)) : off * smooth(0.55, 1, on)];
  }
  const s = (k - down) / (1 - down);
  const pull = stride * (1 - down) * 0.35;
  const ahead = lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s));
  return [ahead, high * Math.sin(Math.PI * s), s < 0.35 ? lerp(off, tuck, smooth(0, 0.35, s)) : lerp(tuck, heel, smooth(0.35, 0.9, s))];
}

function walking({ way, seed, time }: Moment): Posture {
  const phase = round(way / WALK.stride + seed * 0.37);
  const [bob, swing] = [Math.cos((phase * 2 - 0.12) * TAU), Math.cos((phase - 0.03) * TAU)];
  const foot = (k: number): Posture["footL"] => {
    const [on, up, roll] = step(WALK, round(k));
    return [-0.02, on, up, roll, 0.42];
  };
  // His head keeps still over the walk and turns in small jerks, as a clock's hand does.
  const looks = 0.06 * Math.sin(tick(time, 0.4) * 2.1 + seed);
  return posture(STAND, {
    hips: [0.03 * Math.sin((phase + 0.02) * TAU), -0.065 - 0.022 * bob, 0], lean: [0.02, -0.16 * swing, 0.03 * Math.sin(phase * TAU)], chest: [-0.03 + 0.02 * bob, 0.26 * swing, -0.035 * Math.sin(phase * TAU)],
    head: [0.05 - 0.02 * bob, -0.1 * swing + looks, 0], cap: [0.02 * bob, 0, 0], footL: foot(phase), footR: foot(phase + 0.5),
    handL: [0.45, 0.7 + 0.03 * Math.abs(swing), 0.1 - 0.26 * swing], handR: [-0.46, 0.7 + 0.03 * Math.abs(swing), 0.1 + 0.26 * swing],
    aimL: [0.05, -1, 0.12 - 0.3 * swing], aimR: [0, -1, 0.3 + 0.3 * swing], coat: [0.06, 0.05], fan: [0.85 + 0.1 * bob, 1], watch: [0.06 * bob, ...steady(time)],
  });
}

/** Small exact steps to one side; the banisher is not let out of sight. */
function strolling(t: number, { speed: { left }, time, seed }: Moment): Posture {
  const way = left < -0.05 ? -1 : 1;
  const phase = round((t * 1.1) / ASIDE.stride);
  const foot = (side: number, k: number): Posture["footL"] => {
    const [on, up, roll] = step(ASIDE, round(k));
    return [0.05 + on * way * side, side * 0.03, up, roll, 0.25];
  };
  const [bob, swing] = [Math.cos((phase * 2 - 0.1) * TAU), Math.sin(phase * TAU)];
  return posture(STAND, {
    hips: [0.02 * swing * way, -0.05 - 0.018 * bob, 0], lean: [0, 0, -0.05 * way], chest: [0.03, 0, 0.03 * way + 0.03 * swing], head: [0.08, 0.05 * Math.sin(tick(time, 0.4) * 2.1 + seed), 0.02 * way],
    footL: foot(1, phase), footR: foot(-1, phase + 0.5), handL: [0.46, 0.72, 0.16 + 0.03 * bob], handR: [-0.47, 0.72, 0.18 - 0.03 * bob], jaw: [0.25 + 0.08 * swing], coat: [0, 0.06], fan: [0.9, 1], watch: [0.04 * bob, ...steady(time)],
  });
}

/** He sways with a train that is always running, looks down at his watch, and clicks his punch twice. */
function standing(t: number, { time, seed }: Moment): Posture {
  const at = (t + seed * 1.37) % 4;
  const k = (at / 4) * TAU;
  const rocks = Math.sin(k * 2) + 0.35 * Math.sin(k * 6);
  const [air, late] = [Math.sin(k * 2 - 0.6), Math.sin(k * 2 - 1.3)];
  const reads = smooth(1.15, 1.45, at) * (1 - smooth(2.35, 2.6, at));
  const click = [3.02, 3.3].reduce((sum, when) => sum + smooth(when - 0.14, when - 0.03, at) * (1 - smooth(when, when + 0.04, at)), 0);
  const shut = [3.02, 3.3].reduce((sum, when) => sum + smooth(when, when + 0.04, at) * (1 - smooth(when + 0.08, when + 0.16, at)), 0);
  return posture(STAND, {
    hips: [0.014 * rocks, -0.022 + 0.006 * air, 0], lean: [0, 0, 0.012 * rocks], chest: [0.02 - 0.028 * air + 0.05 * reads, 0, -0.02 * rocks], head: [0.05 + 0.03 * late + 0.46 * reads, (1 - reads) * 0.12 * Math.sin(tick(at, 0.5) * (TAU / 4) * 3), 0.05 * reads],
    cap: [0.05 * reads, 0, 0], handL: [0.44, 0.68 + 0.012 * late, 0.07 + 0.05 * reads], handR: [-0.45 - 0.02 * click, 0.685 + 0.012 * late + 0.05 * click, 0.13 + 0.06 * click], aimR: [0, -1, 0.32 + 0.35 * click],
    jaw: [0.25 + 0.35 * click - 0.25 * shut], fan: [1 + 0.05 * late - 0.35 * reads, 1], watch: [0.05 * late - 0.12 * reads, ...steady(time)],
  });
}

// ---------- The creature ----------

/** How deep in the dark he is: flat as a picture, small as if far away, and gone with the door that closes. */
function placed(act: string, t: number): Place {
  if (act === "leave") return { up: 0, deep: 1 - smooth(0.42, 0.72, t), size: 1 - 0.38 * smooth(0.5, 1, t), wide: Math.max(0.01, 1 - smooth(0.82, 1.02, t)) };
  if (act === "rise") return { up: 0, deep: smooth(0.22, 0.58, t), size: 0.62 + 0.38 * smooth(0.04, 0.5, t), wide: Math.max(0.01, smooth(0.02, 0.2, t)) };
  if (act === "sink") return { ...HERE, up: through([[0.28, 0], [0.38, 0.1]], t) - 3.3 * Math.min(1, Math.max(0, (t - 0.38) / 0.4)) ** 1.8 };
  if (act === "emerge") return { ...HERE, up: t < 0.46 ? lerp(-3.1, 0.24, 1 - (1 - t / 0.46) ** 1.9) : 0.24 * (1 - Math.min(1, (t - 0.46) / 0.2) ** 2) };
  return HERE;
}
/** Leading over from a crouch puts a foot through the floor for a moment, so he comes up by this much on the way. */
const SPRING: Readonly<Record<string, number>> = { throw: 0.03, pull: 0.03, deal: 0.02, stagger: 0.03 };

export const creature: Creature = {
  name: "conductor",
  height: 2.2,
  shadow: 0.42,
  bones: BONES,
  parts: conductorParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // The empty coat goes from the hem up; the lamp is the last of him.
  burns: [0, 2.35],
  pose(rig, act, t, moment) {
    const { time, seed, before } = moment;
    const { keys, strict } = ACTS[act] ?? {};
    let p = act === "walk" ? walking(moment) : act === "sidewalk" ? strolling(t, moment) : act === "windup stopped" ? stopped(COCKED, t) : act === "raise stopped" ? stopped(RAISED, t)
      : keys ? between(keys, t, strict) : standing(t, moment);
    if (act === "windup" || act === "raise") {
      const [seconds, from] = act === "windup" ? [TICKETS.windup, 0.6] : [PUNCH.windup, 0.5];
      const strain = smooth(from, seconds, t) * 0.012 * Math.sin(time * 53);
      p = posture(p, { chest: [p.chest[0] + strain * 0.6, p.chest[1] + strain, p.chest[2]], fan: [p.fan[0] + strain * 4, p.fan[1]], jaw: [p.jaw[0] + strain * 3] });
    }
    if (act === "death") {
      const shake = smooth(0.1, 0.2, t) * (1 - smooth(0.42, 0.55, t)) * Math.sin(t * 90) * 0.02;
      p = posture(p, { chest: [p.chest[0], shake * 1.5, shake], head: [p.head[0], -shake * 2, p.head[2]] });
    }
    // Everything that is not stopped or dying ticks.
    if (keys && act !== "death") p = posture(p, { watch: [p.watch[0], ...steady(time)] });
    if (act.endsWith("stopped")) p = posture(p, { watch: [p.watch[0], 0.6, 2 + p.watch[2]] });
    const phase = act === "walk" ? round(moment.way / WALK.stride + seed * 0.37) : act === "sidewalk" ? round((t * 1.1) / ASIDE.stride) : 0;
    const [stepped, air] = act === "walk" ? [0.05, 0.015] : act === "sidewalk" ? [0.025, 0.01] : act.endsWith("stopped") ? [0, 0] : [0, 0.014];
    // In the punch the rules carry him forward besides.
    const runs = (at: number): number => (act === "punch" ? PUNCH.speed * Math.min(PUNCH.hits, Math.max(0, at)) : 0);
    take(rig, p, {
      swing: keys ? trailing((at) => { const [x, z] = hipsAt(keys, at); return [x, z + runs(at)]; }, t) : act === "sidewalk" ? () => [moment.speed.left > 0 ? -0.07 : 0.07, 0] : () => [0, 0],
      sway: (heading, link) => stepped * (0.6 + link * 0.8) * Math.sin((phase * 2 - 0.2 - link * 0.2) * TAU) + air * (1 + link) * Math.sin(time * 1.9 - link * 1.1 + heading * 1.3 + seed * 2.3),
      legs: act === "death" ? 1 - smooth(0.5, 0.74, t) : 1,
    }, placed(act, t), stuckAt(act, t));
    const since = moment.since ?? moment.t;
    if (before && since < BLEND) rig.moves[rig.at("hips")]!.y += (SPRING[before.act] ?? 0) * Math.sin((Math.PI * since) / BLEND);
  },
  glow(act, t, { time, seed }) {
    const flame = 1 + 0.1 * Math.sin(time * 9 + seed * 3) + 0.06 * Math.sin(time * 23 + seed);
    const beat = 0.12 * (1 - smooth(0, 0.3, round(time * 2)));
    switch (act) {
      case "windup": return { weak: through([[0, 1], [0.6, 1.5]], t), threat: through([[0, 1], [0.35, 1.2], [0.64, 2.4]], t) * flame, gone: 0 };
      case "raise": return { weak: through([[0, 1], [0.45, 1.5]], t), threat: through([[0, 1], [0.3, 1.3], [0.54, 2.4]], t) * flame, gone: 0 };
      case "throw": case "punch": return { weak: 1.2, threat: through([[0, 2.4], [0.12, 2.4], [0.4, 1]], t) * flame, gone: 0 };
      case "deal": case "pull": return { weak: 1.4 + beat, threat: through([[0, 0.9], [0.3, 0.65], [1, 1]], t) * flame, gone: 0 };
      // His lamp nearly goes out, and the watch is all there is to see.
      case "windup stopped": case "raise stopped": return { weak: 1.9 + 0.25 * Math.sin(t * 12), threat: through([[0, 2.2], [0.1, 0.3], [1.3, 0.3], [1.5, 0.9]], t), gone: 0 };
      case "stagger": case "flinch": return { weak: 1.4, threat: 0.8 * flame, gone: 0 };
      case "leave": case "sink": return { weak: 1, threat: flame, gone: 0 };
      case "death": return { weak: through([[0, 1.8], [0.5, 2], [0.95, 0.3]], t), threat: through([[0, 1.6], [0.1, 0.5], [0.22, 1.8], [0.34, 0.4], [0.48, 1.4], [0.8, 0.8], [1.7, 0.5]], t), gone: smooth(0.85, 1.8, t) };
      default: return { weak: 1 + beat, threat: flame, gone: 0 };
    }
  },
};
/** Bones that a shot does not meet as a body. */
export const loose = /arm|fore|hand|jaw|fan/;
export type { Three };
