// First, or the rules of one nightmare would be asked for before the list of all is there.
import "../../../src/levels/foes";
import { type Act, type Creature, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { brakeWay, grabStep, QUEUER, reeled } from "../../../src/levels/foes/queuer";
import { bend, between, type Keys, type Posture, posture, STAND, take, type Three } from "./queuer-body";
import { BONES, queuerParts } from "./queuer-shape";
export { effects } from "./queuer-effects";

/**
 * The Queuer: stone while somebody looks, and quick when nobody does. Every act is a list of postures and the seconds it is
 * in them. Only its run is different: that comes from the metres it has come, so it can stop in the middle of any step.
 */

const TAU = Math.PI * 2;
const { grab: GRAB, hold: HOLD, rest: REST, rise: RISE, brakes: BRAKES, reels: REELS } = QUEUER;
const both = (name: "hand" | "elbow" | "aim" | "palm", [x, y, z]: Three): Partial<Posture> => ({ [`${name}L`]: [x, y, z], [`${name}R`]: [-x, y, z] });
const grips = (curl: number, spread: number, thumb: number): Partial<Posture> => ({ gripL: [curl, spread, thumb], gripR: [curl, spread, thumb] });
const yokes = (up: number, forward: number): Partial<Posture> => ({ yokeL: [up, forward], yokeR: [up, forward] });

// ---------- The postures ----------

/** Where its left foot lands with the blow, and where it is once the rest has come after it. */
const LANDS = 0.45;
const LEAD = LANDS - (GRAB.step - grabStep(GRAB.hits));

/** Shrunk into itself, hands drawn back behind the coat: the opposite of what comes. */
const GATHERED = posture(STAND, {
  hips: [0, -0.13, -0.05], lean: [0.12, 0, 0], chest: [0.32, 0, 0], head: [0.2, 0, 0], footR: [0.02, -0.02, 0.03, 0.2, 0], ...yokes(-0.12, 0.2),
  ...both("hand", [0.33, 0.74, -0.2]), ...both("elbow", [0.9, 1.0, -0.9]), ...both("aim", [0.1, -0.9, -0.4]), ...both("palm", [-0.7, 0.2, -0.7]), ...grips(0.75, 0, 0.7), coat: [0.05, 0, 0, 0], ticket: [0.1, 0],
});
/** As tall as it gets, both hands over him, the head split. */
const TOWERS = posture(STAND, {
  hips: [0, -0.02, -0.05], lean: [-0.06, 0, 0], chest: [-0.16, 0, 0], head: [0.24, 0, 0], crack: [0.26, 0], footR: [0.03, -0.24, 0, 0.12, 0.1], footL: [0.01, 0.06, 0, 0, 0.1], ...yokes(0.42, 0.1),
  ...both("hand", [0.36, 1.94, 0.2]), ...both("elbow", [1.3, 1.6, -0.1]), ...both("aim", [-0.12, 0.72, 0.68]), ...both("palm", [-0.35, -0.6, 0.72]), ...grips(0.3, 1.1, -0.3), coat: [0.05, 0.04, 0, 0], ticket: [0.25, 0],
});
/** The hands have come down round him. */
const STRUCK = posture(STAND, {
  hips: [0, -0.2, 0.12], lean: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.34, 0, 0], crack: [0.34, 0], footL: [0.02, LANDS, 0, -0.05, 0.15], footR: [0.03, -0.24 - grabStep(GRAB.hits), 0, 0.75, 0.2], ...yokes(0.12, 0.42),
  ...both("hand", [0.26, 1.8, 0.72]), ...both("elbow", [0.95, 1.4, 0.2]), ...both("aim", [-0.5, -0.12, 0.85]), ...both("palm", [-0.85, -0.1, -0.5]), ...grips(0.45, 0.5, 0.2), coat: [0.32, 0, 0, 0], ticket: [0.7, 0],
});
/** Nobody in them: they go on until they hold its own shoulders. */
const EMPTY = posture(STRUCK, {
  hips: [0, -0.16, 0.17], lean: [0.36, 0, 0], chest: [0.4, 0.06, 0], head: [0.02, 0, 0], crack: [0.2, 0], footL: [0.02, LEAD, 0, 0, 0.15], footR: [0.03, -0.45, 0, 0.25, 0.15], ...yokes(0.1, 0.55),
  handL: [-0.04, 1.13, 0.5], handR: [0.02, 1.0, 0.4], elbowL: [0.8, 0.85, 0.5], elbowR: [-0.8, 0.75, 0.4], aimL: [-0.95, 0.1, -0.1], aimR: [0.95, -0.05, -0.1], palmL: [0, 0, -1], palmR: [0, 0, -1], ...grips(0.6, 0.2, 0.5),
  coat: [-0.1, 0, 0, 0.12], ticket: [0.2, 0],
});
/** It looks into its empty hands. */
const WONDERS = posture(STAND, {
  hips: [0, -0.12, 0.05], lean: [0.1, 0, 0], chest: [0.24, 0, 0], head: [0.34, 0, 0], crack: [0.1, 0], footL: [0.02, LEAD, 0, 0, 0.1], footR: [0.03, -0.2, 0, 0.2, 0.1], ...yokes(-0.05, 0.12),
  ...both("hand", [0.19, 1.12, 0.4]), ...both("elbow", [0.75, 0.75, -0.2]), ...both("aim", [-0.25, 0.1, 0.95]), ...both("palm", [-0.25, 0.95, -0.15]), ...grips(0.3, 0.5, -0.1), coat: [0.03, 0, 0, 0], ticket: [0.12, 0],
});
/** It has him by both arms, drawn up over him; its head hangs beside his gun hand, so that both of them see it. */
const HELD = posture(STRUCK, {
  hips: [0.12, -0.1, -0.02], lean: [0.1, 0, -0.1], chest: [0.1, 0, -0.12], head: [0.06, 0, -0.3], crack: [0.5, 0], footL: [0.02, LEAD, 0, 0, 0.15], footR: [0.03, -0.45, 0, 0.25, 0.2], ...yokes(0.3, 0.62),
  ...both("hand", [0.24, 1.48, 0.86]), ...both("elbow", [1.1, 1.5, 0.25]), ...both("aim", [-0.35, -0.3, 0.9]), ...grips(0.72, 0.3, 0.75), coat: [0.04, 0, 0, 0], ticket: [0.3, 0],
});
/** Bent over the number, as if it could be taken away. */
const CLUTCHES = posture(STAND, {
  hips: [0, -0.17, -0.12], lean: [0.16, 0, 0], chest: [0.42, -0.14, 0], head: [0.3, -0.1, 0.1], crack: [0.12, 0], footL: [0.02, 0.04, 0, 0, 0], footR: [0.04, -0.34, 0, 0.1, 0], ...yokes(0.1, 0.4),
  handL: [0.26, 0.98, 0.36], handR: [-0.25, 1.33, 0.34], elbowL: [0.8, 0.9, 0.1], elbowR: [-0.9, 1.05, 0.2], aimL: [-0.85, 0.5, 0], aimR: [0.62, 0.3, 0.55], palmL: [-0.2, 0.1, -1], palmR: [0.7, -0.1, -0.7], ...grips(0.35, 0.4, 0.2),
  coat: [-0.04, 0, 0, 0.05], ticket: [0.05, 0],
});
/** It has let go, or he has torn himself loose: thrown back, arms wide, and the paper stands free. */
const REELS_BACK = posture(STAND, {
  hips: [0, -0.16, -0.1], lean: [-0.12, 0, 0], chest: [-0.2, 0.12, 0.04], head: [-0.3, -0.1, 0.14], crack: [0.42, 0], ...yokes(0.16, -0.25),
  handL: [0.68, 1.14, 0.22], handR: [-0.7, 1.26, 0.16], elbowL: [1.1, 0.9, -0.6], elbowR: [-1.1, 1.0, -0.6], aimL: [0.75, 0.1, 0.6], aimR: [-0.75, 0.25, 0.6], palmL: [-0.1, -0.5, 0.85], palmR: [0.1, -0.5, 0.85], ...grips(-0.15, 1.2, -0.4), coat: [-0.22, 0.03, 0, 0], ticket: [0.75, 0.15],
});
const KNEELS = posture(STAND, {
  hips: [0, -0.44, -0.02], lean: [0.05, 0, 0], chest: [0.2, 0, 0.03], head: [-0.2, 0, 0.1], crack: [0.45, 0.1], footL: [0, -0.36, 0, 1.25, 0.25], footR: [0.01, -0.4, 0, 1.25, 0.25], ...yokes(-0.12, 0.05),
  handL: [0.42, 0.96, 0.14], handR: [-0.4, 0.95, 0.2], ...grips(-0.05, 0.2, -0.1), coat: [0, 0.12, 0, 0], ticket: [0.3, 0.2],
});

const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: 4.8, loops: true },
  run: { seconds: 1, loops: true },
  rise: { seconds: RISE, loops: false },
  windup: {
    seconds: GRAB.raise, loops: false, keys: [
      [0, STAND],
      [0.17, GATHERED],
      // Up along its sides and round the front, the body first.
      [0.28, posture(TOWERS, { hips: [0, -0.07, -0.04], chest: [0.02, 0, 0], head: [0.12, 0, 0], crack: [0.05, 0], footR: [0.03, -0.16, 0.05, 0.3, 0.1], ...yokes(0.15, 0.3), ...both("hand", [0.5, 1.42, 0.38]), ...both("aim", [0.1, 0.1, 1]), ...both("palm", [-0.5, -0.8, 0.2]), ...grips(0.5, 0.6, 0.2), coat: [-0.06, 0.02, 0, 0] })],
      [0.4, posture(TOWERS, { hips: [0, 0, -0.07], chest: [-0.24, 0, 0], head: [0.08, 0, 0], crack: [0.32, 0], ...both("hand", [0.33, 1.99, 0.12]), ...grips(0.02, 1.3, -0.5) })],
      [0.5, TOWERS],
      [GRAB.raise, posture(TOWERS, { hips: [0, -0.03, -0.03], chest: [-0.2, 0, 0], head: [0.26, 0, 0], ...both("hand", [0.37, 1.93, 0.13]), ...grips(0.38, 1.1, -0.2) })],
    ],
  },
  grab: {
    seconds: GRAB.lasts, loops: false, keys: [
      [0, posture(TOWERS, { footL: [0.01, 0.06, 0, 0, 0.1] })],
      [0.05, posture(STRUCK, {
        hips: [0, -0.1, 0.08], lean: [0.1, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0, 0], footL: [0.02, 0.3, 0.09, -0.12, 0.12], footR: [0.03, -0.24 - grabStep(0.05), 0, 0.45, 0.2], ...yokes(0.3, 0.3),
        ...both("hand", [0.75, 1.62, 0.45]), ...both("elbow", [1.1, 1.3, 0.1]), ...both("aim", [0.25, 0.2, 0.95]), ...both("palm", [-0.7, -0.6, 0.2]), ...grips(0.1, 1, 0), coat: [0.2, 0, 0, 0],
      })],
      [GRAB.hits, STRUCK],
      [HOLD.after, posture(EMPTY, { hips: [0, -0.2, 0.2], chest: [0.44, 0.08, 0], footL: [0.02, LEAD, 0, 0, 0.15], footR: [0.03, -0.56, 0.02, 0.95, 0.2], handL: [0.08, 1.2, 0.6], handR: [-0.08, 1.07, 0.5], coat: [0.1, 0, 0, 0] })],
      [GRAB.lasts, EMPTY],
    ],
  },
  hold: {
    seconds: HOLD.lasts, loops: false, keys: [
      [0, STRUCK],
      [0.07, posture(STRUCK, { hips: [0.1, -0.15, 0.02], lean: [0.18, 0, -0.1], chest: [0.12, 0, -0.12], head: [-0.16, 0, -0.3], crack: [0.4, 0], ...grips(0.72, 0.3, 0.75) })],
      // It drags him up to it, and puts what it has for a face before his.
      [0.2, posture(HELD, { hips: [0.09, -0.05, -0.08], lean: [0, 0, -0.06], chest: [-0.06, 0, -0.08], head: [0.2, 0, -0.2], crack: [0.34, 0], ...yokes(0.42, 0.2), ...both("hand", [0.24, 1.46, 0.8]) })],
      [0.36, posture(HELD, { hips: [0.14, -0.12, 0], chest: [0.16, 0.05, -0.14], head: [0.04, 0.05, -0.24], crack: [0.72, 0] })],
      // It shakes him, from one side to the other.
      [0.5, posture(HELD, { hips: [0.1, -0.08, -0.04], chest: [0.1, 0.13, -0.04], head: [0.08, 0.1, -0.42], crack: [0.58, 0], handL: [0.28, 1.56, 0.8], handR: [-0.2, 1.42, 0.88], coat: [0, 0.02, -0.12, 0] })],
      [0.64, posture(HELD, { hips: [0.15, -0.1, -0.01], chest: [0.13, -0.12, -0.18], head: [0.05, -0.08, -0.2], crack: [0.74, 0], handL: [0.2, 1.42, 0.88], handR: [-0.28, 1.56, 0.8], coat: [0, 0.02, 0.12, 0] })],
      [HOLD.lasts, posture(HELD, { crack: [0.44, 0], ...grips(0.5, 0.5, 0.4) })],
    ],
  },
  rest: {
    seconds: REST, loops: false, keys: [
      [0, EMPTY],
      [0.14, posture(EMPTY, { hips: [0, -0.19, 0.21], chest: [0.5, 0.1, 0.03], head: [0.14, 0.06, 0], handL: [-0.08, 1.12, 0.45], handR: [0.05, 0.98, 0.35], ...grips(0.85, 0, 0.8) })],
      [0.42, posture(WONDERS, { hips: [0, -0.14, 0.09], chest: [0.3, 0, 0], footR: [0.03, -0.32, 0.04, 0.4, 0.1], ...grips(0.05, 0.8, -0.3) })],
      [0.6, WONDERS],
      [0.8, posture(WONDERS, { head: [0.38, 0, 0.12], ...both("hand", [0.2, 1.1, 0.38]), ...grips(0.55, 0.2, 0.3) })],
      [0.98, posture(STAND, { hips: [0, -0.04, 0], chest: [0.06, 0, 0], head: [0.14, 0, 0.03], footL: [0.01, 0.1, 0.05, 0.2, 0], footR: [0, 0, 0, 0, 0], ...both("hand", [0.33, 0.68, 0.14]), ...grips(0.2, 0, 0.1), crack: [0.03, 0] })],
      [REST, STAND],
    ],
  },
  reel: {
    seconds: REST, loops: false, keys: [
      [0, posture(HELD, { crack: [0.44, 0], ...grips(0.5, 0.5, 0.4) })],
      [0.1, posture(REELS_BACK, { hips: [0.02, -0.12, -0.04], chest: [-0.26, 0.06, 0], head: [-0.36, 0, 0.05], handL: [0.55, 1.5, 0.42], handR: [-0.55, 1.56, 0.4], aimL: [0.3, 0.6, 0.75], aimR: [-0.3, 0.6, 0.75] })],
      [0.26, REELS_BACK],
      // The second foot catches it: it sinks over that one, and its arms go on.
      [0.46, posture(REELS_BACK, { hips: [0.02, -0.24, -0.06], lean: [0.1, 0, 0], chest: [0.06, -0.1, -0.03], head: [-0.1, 0.12, -0.12], crack: [0.3, 0], handL: [0.62, 0.9, 0.12], handR: [-0.6, 0.94, 0.18], aimL: [0.6, -0.6, 0.4], aimR: [-0.6, -0.55, 0.45], ...grips(0.1, 0.8, 0), coat: [0.18, 0.05, 0, 0], ticket: [0.35, -0.1] })],
      [0.68, posture(REELS_BACK, { hips: [0, -0.13, -0.05], lean: [0.05, 0, 0], chest: [0.1, 0.03, 0], head: [0.12, -0.04, 0.08], crack: [0.2, 0], handL: [0.5, 0.8, 0.14], handR: [-0.48, 0.82, 0.18], aimL: [0.35, -0.85, 0.35], aimR: [-0.35, -0.85, 0.35], ...grips(0.3, 0.5, 0.1), coat: [0, 0.03, 0, 0], ticket: [0.15, 0.05] })],
      [0.88, posture(STAND, { hips: [0, -0.1, -0.02], chest: [0.1, 0, 0], head: [0.16, 0, 0], crack: [0.1, 0], ...both("hand", [0.37, 0.69, 0.1]), ...grips(0.3, 0.1, 0.1), ticket: [0.1, 0] })],
      [REST, STAND],
    ],
  },
  flinch: {
    seconds: 0.28, loops: false, keys: [
      [0, STAND],
      // One shoulder is torn back and the rest of it hangs on to that; a foot catches it.
      [0.06, posture(STAND, {
        hips: [-0.03, -0.07, -0.1], lean: [-0.08, 0.12, 0.03], chest: [-0.2, 0.46, 0.1], head: [-0.24, -0.5, 0.2], crack: [0.16, 0], footL: [0.02, -0.12, 0.06, 0.25, 0], yokeL: [0.2, -0.4], yokeR: [0.1, 0.25],
        handL: [0.62, 0.98, -0.3], handR: [-0.42, 0.82, 0.32], elbowL: [0.9, 1.2, -0.9], aimL: [0.6, -0.5, -0.4], aimR: [-0.3, -0.6, 0.7], ...grips(-0.25, 1, -0.3), coat: [-0.16, 0.02, 0.08, 0.05], ticket: [0.6, 0.2],
      })],
      [0.13, posture(STAND, {
        hips: [-0.02, -0.11, -0.08], lean: [0.05, 0.05, 0.02], chest: [0.08, 0.2, 0.04], head: [0.12, -0.22, -0.06], crack: [0.09, 0], footL: [0.02, -0.2, 0, 0.1, 0], yokeL: [0.05, -0.15],
        handL: [0.46, 0.76, -0.12], handR: [-0.36, 0.7, 0.2], ...grips(0.3, 0.3, 0.2), coat: [0.1, 0.02, 0, 0], ticket: [0.25, -0.1],
      })],
      [0.21, posture(STAND, { hips: [0, -0.04, -0.03], chest: [0.05, 0.05, 0], head: [0.06, -0.06, 0], footL: [0.01, -0.09, 0.04, 0.15, 0], ...grips(0.2, 0, 0.1), coat: [0.03, 0, 0, 0], ticket: [0.12, 0] })],
      [0.28, STAND],
    ],
  },
  stagger: {
    seconds: 1.05, loops: false, keys: [
      [0, STAND],
      [0.09, posture(STAND, {
        hips: [0, -0.05, -0.1], lean: [-0.16, 0, 0], chest: [-0.3, -0.16, 0], head: [-0.38, 0.1, 0.12], crack: [0.3, 0], footR: [0.03, -0.14, 0.07, 0.1, 0], ...yokes(0.2, -0.3),
        handL: [0.68, 1.25, 0.2], handR: [-0.7, 1.32, 0.12], aimL: [0.7, -0.2, 0.6], aimR: [-0.75, -0.1, 0.5], palmL: [0.2, -0.9, 0.3], palmR: [-0.2, -0.9, 0.3], ...grips(-0.35, 1.2, -0.5), coat: [-0.2, 0.02, 0, 0], ticket: [1.2, 0.3],
      })],
      [0.24, posture(STAND, {
        hips: [0, -0.13, -0.2], lean: [-0.1, 0, 0], chest: [-0.12, -0.22, 0], head: [-0.2, 0.16, 0.16], crack: [0.22, 0], footR: [0.04, -0.4, 0, 0, 0], ...yokes(0.12, -0.1),
        handL: [0.55, 1.12, 0.3], handR: [-0.52, 1.3, 0.38], aimL: [0.2, 0.1, 0.9], aimR: [0.3, 0.1, 0.9], ...grips(0.1, 0.9, 0), coat: [0.14, 0.02, 0, 0], ticket: [0.7, -0.2],
      })],
      [0.46, CLUTCHES],
      [0.7, posture(CLUTCHES, { hips: [0, -0.18, -0.1], chest: [0.46, -0.1, 0], head: [0.36, 0.06, -0.06], crack: [0.05, 0] })],
      [0.9, posture(STAND, { hips: [0, -0.05, -0.05], chest: [0.12, -0.03, 0], head: [0.1, 0.05, 0], footR: [0.02, -0.14, 0.06, 0.25, 0], handL: [0.33, 0.7, 0.2], handR: [-0.24, 0.84, 0.3], aimR: [0.2, -0.95, 0.15], palmR: [0.8, 0, -0.5], ...grips(0.2, 0.1, 0.1) })],
      [1.05, STAND],
    ],
  },
  death: {
    seconds: 1.7, loops: false, keys: [
      [0, STAND],
      [0.08, posture(STAND, { hips: [0, -0.06, -0.12], lean: [-0.16, 0, 0], chest: [-0.36, 0.14, 0], head: [-0.46, 0, 0.08], crack: [0.34, 0], footR: [0.02, -0.16, 0.05, 0.1, 0], ...yokes(0.25, -0.35), handL: [0.66, 1.12, 0.05], handR: [-0.68, 1.2, 0.02], aimL: [0.7, -0.1, 0.3], aimR: [-0.7, 0, 0.3], ...grips(-0.3, 1.2, -0.4), coat: [-0.24, 0.02, 0, 0], ticket: [1.2, 0.2] })],
      // Its number has been called: it stands up straight once more, looks up, and shows that its hands are empty.
      [0.28, posture(STAND, { hips: [0, 0, -0.04], lean: [-0.04, 0, 0], chest: [-0.24, 0, 0], head: [-0.52, 0, 0], crack: [0.18, 0], footR: [0.02, -0.2, 0, 0, 0], ...yokes(0.1, -0.2), ...both("hand", [0.62, 0.98, 0.22]), ...both("elbow", [0.9, 0.9, -0.8]), ...both("aim", [0.55, -0.35, 0.6]), ...both("palm", [-0.2, 0.75, 0.6]), ...grips(-0.12, 0.9, -0.3), coat: [0.04, 0, 0, 0], ticket: [0.9, 0] })],
      [0.46, posture(STAND, { hips: [0, 0.01, -0.03], lean: [-0.04, 0, 0], chest: [-0.27, 0, 0.02], head: [-0.56, 0, 0.04], crack: [0.24, 0], footR: [0.02, -0.2, 0, 0, 0], ...yokes(0.14, -0.22), ...both("hand", [0.64, 1.02, 0.22]), ...both("elbow", [0.9, 0.9, -0.8]), ...both("aim", [0.55, -0.25, 0.6]), ...both("palm", [-0.2, 0.8, 0.5]), ...grips(-0.16, 1, -0.3), ticket: [1, 0.1] })],
      // The knees go first, all of its weight on them, and what is above follows.
      [0.66, posture(KNEELS, { hips: [0, -0.49, 0], lean: [0.02, 0, 0], chest: [-0.06, 0, 0.02], head: [-0.34, 0, 0.06], ...yokes(0.3, -0.1), handL: [0.6, 1.1, 0.16], handR: [-0.6, 1.12, 0.2], ...grips(-0.1, 0.8, -0.2), coat: [0, 0.2, 0, 0], ticket: [0.9, 0.2] })],
      [0.78, posture(KNEELS, { hips: [0, -0.42, 0], chest: [0.3, 0, 0.03], head: [0.2, 0, 0.08], crack: [0.6, 0.15], ...yokes(-0.12, 0.1), handL: [0.42, 0.86, 0.14], handR: [-0.4, 0.85, 0.2] })],
      [1.0, posture(KNEELS, { hips: [0, -0.43, 0], chest: [0.26, 0.02, 0.04], head: [0.1, 0, 0.16], crack: [1.15, 1], handL: [0.4, 0.82, 0.16], handR: [-0.38, 0.81, 0.2], coat: [0, 0.12, 0, 0], ticket: [0.3, 0.3] })],
      // Then it falls on its hands.
      [1.22, posture(KNEELS, { hips: [0, -0.44, 0.03], lean: [0.24, 0, 0], chest: [0.78, 0.05, 0.05], head: [0.5, 0, 0.2], crack: [1.25, 1], handL: [0.24, 1.18, 0.58], handR: [-0.27, 1.16, 0.54], ...both("elbow", [0.9, 1.0, 0.2]), ...both("aim", [-0.15, 0.75, 0.6]), ...both("palm", [0, -0.6, 0.8]), ...grips(0, 0.9, -0.2), coat: [0, 0.12, 0, 0], ticket: [0.5, 0.5] })],
      [1.7, posture(KNEELS, { hips: [0, -0.48, 0.03], lean: [0.3, 0, 0], chest: [0.86, 0.08, 0.06], head: [0.6, 0, 0.24], crack: [1.25, 1], handL: [0.24, 1.2, 0.54], handR: [-0.27, 1.18, 0.5], ...both("elbow", [0.95, 1.0, 0.2]), ...both("aim", [-0.15, 0.75, 0.6]), ...both("palm", [0, -0.6, 0.8]), ...grips(0, 0.9, -0.2), coat: [0, 0.12, 0, 0], ticket: [0.5, 0.5] })],
    ],
  },
};

// ---------- On its feet ----------

/** One step of a foot over the floor: when, from where to where, and how high. Metres are ahead of where the act began. */
type Tread = readonly [from: number, to: number, start: number, end: number, high: number];
/** Where a foot is that stands on the floor while the body has come `moved`, but for its steps. */
function treads(steps: readonly Tread[], t: number, moved: number): readonly [ahead: number, up: number, on: number, begun: number] {
  let [ahead, up, on, begun] = [steps[0]![2], 0, 0, 0];
  for (const [i, [from, to, , end, high]] of steps.entries()) {
    if (t <= from) break;
    const k = Math.min(1, (t - from) / (to - from));
    // The first step takes it all of the way to the side.
    if (i === 0) begun = smooth(0, 1, k);
    [ahead, up] = [lerp(ahead, end, smooth(0, 1, k)), k < 1 ? high * Math.sin(Math.PI * k) : 0];
    on = Math.sin(Math.PI * k);
  }
  return [ahead - moved, up, on, begun];
}
/** Puts both feet where these steps have them; as one is lifted, its heel comes first. */
function onFeet(p: Posture, t: number, moved: number, left: readonly Tread[], right: readonly Tread[], rolls: readonly [left: number, right: number], aside: readonly [all: number, moved: number] = [0, 0]): Posture {
  const foot = (own: Posture["footL"], way: number, steps: readonly Tread[], roll: number): Posture["footL"] => {
    const [ahead, up, on, begun] = treads(steps, t, moved);
    return [own[0] + way * (aside[0] * begun - aside[1]), ahead, up, roll + 0.3 * on, own[4]];
  };
  return posture(p, { footL: foot(p.footL, 1, left, rolls[0]), footR: foot(p.footR, -1, right, rolls[1]) });
}
/** What the blow leaves behind it: the left foot stands where it landed, and the right one comes after, once. */
const TOE_OFF = -0.24;
const AFTER: readonly Tread[] = [[0.09, 0.27, TOE_OFF, TOE_OFF + 0.44, 0.08]];
const stands = (p: Posture, t: number): Posture =>
  t < 0.09 ? posture(p, { footR: [p.footR[0], TOE_OFF - grabStep(t), 0, p.footR[3], p.footR[4]] })
    : onFeet(p, t, grabStep(t), [[9, 10, LANDS + grabStep(GRAB.hits), 0, 0]], AFTER, [lerp(p.footL[3], 0, smooth(0.1, 0.16, t)), lerp(0.75, 0.25, smooth(0.09, 0.27, t))]);
const REELED: { left: readonly Tread[]; right: readonly Tread[] } = {
  right: [[0.03, 0.2, TOE_OFF + 0.44 - GRAB.step, -0.92, 0.1], [0.9, 1.06, 0, -REELS.way, 0.05]],
  left: [[0.2, 0.39, LEAD, -0.52, 0.09], [1.0, REST, 0, -REELS.way, 0.04]],
};

/** Metres to one round of both feet, how much of it each is down, where one lands and how high it swings. Low, long and level: from the waist up nothing moves. */
export const STRIDE = 2.1;
const STEP = { down: 0.5, lands: 0.44, high: 0.14, off: 0.95, heel: -0.2 } as const;
const round = (v: number): number => v - Math.floor(v);
function step(k: number): readonly [ahead: number, up: number, roll: number] {
  const { down, lands, high, off, heel } = STEP;
  if (k < down) {
    const on = k / down;
    return [lands - STRIDE * k, 0, on < 0.5 ? heel * (1 - smooth(0, 0.25, on)) : off * smooth(0.45, 1, on)];
  }
  const s = (k - down) / (1 - down);
  // It leaves and lands with some of the ground's own speed, so that neither end jerks.
  const pull = STRIDE * (1 - down) * 0.35;
  const back = lands - STRIDE * down;
  return [lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s)), high * Math.sin(Math.PI * s), s < 0.4 ? lerp(off, 0.7, smooth(0, 0.4, s)) : lerp(0.7, heel, smooth(0.4, 0.95, s))];
}
export const phaseOf = ({ way, seed }: Pick<Moment, "way" | "seed">): number => round(way / STRIDE + seed * 0.37);

/** `arms` is how far they are up: hanging behind it, or stretched out for whoever is near. Nothing here asks for the clock. */
function running(arms: number, moment: Moment): Posture {
  const phase = phaseOf(moment);
  const { ahead, left } = moment.speed;
  const fast = Math.hypot(ahead, left);
  const [dz, dx] = fast > 1 ? [ahead / fast, left / fast] : [1, 0];
  const foot = (way: number, k: number): Posture["footL"] => {
    const [on, up, roll] = step(round(k));
    return [on * dx * way - 0.02, on * dz, up, roll * dz, 0.26];
  };
  const [bob, swing] = [Math.cos((phase * 2 - 0.1) * TAU), Math.cos((phase - 0.04) * TAU)];
  const k = smooth(0, 1, arms);
  const hand = (way: number): Three => {
    const beat = way * swing;
    // On their way up they go round in front of it.
    const out = Math.sin(Math.PI * k);
    return [way * lerp(0.34, 0.2 + 0.02 * way, k), lerp(0.71, 1.5 + 0.05 * way, k) + 0.01 * bob - 0.1 * out, lerp(-0.3, 0.6 + 0.03 * way, k) + 0.24 * out - beat * lerp(0.07, 0.025, k)];
  };
  const turned = (a: Three, b: Three): Three => a.map((v, i) => lerp(v, b[i]!, k)) as unknown as Three;
  const claw = [lerp(0.35, 0.22, k), lerp(0.2, 1.1, k), lerp(0.2, -0.2, k)] as const;
  return posture(STAND, {
    footL: foot(1, phase), footR: foot(-1, phase + 0.5), hips: [0, -0.16 - 0.012 * bob, 0.03], lean: [0.3, -0.12 * swing, 0], chest: [0.14, 0.13 * swing, 0], head: [-0.42 - 0.06 * k, -0.01 * swing, 0], crack: [0.04 + 0.12 * k, 0],
    ...yokes(lerp(-0.05, 0.16, k), lerp(-0.15, 0.4, k)), handL: hand(1), handR: hand(-1),
    ...both("elbow", turned([0.8, 1.0, -1.2], [1.0, 1.1, 0.1])), ...both("aim", turned([0.05, -0.85, -0.5], [-0.1, 0.16, 1])), ...both("palm", turned([-0.75, -0.2, 0.5], [-0.35, -0.95, 0.1])), gripL: claw, gripR: claw,
    coat: [0.62, 0.02, 0, 0], ticket: [0.3 + 0.12 * Math.sin((phase * 2 + 0.3) * TAU), 0.08 * swing],
  });
}

/** It came running, and now it stops for a grab: heel into the floor, the body thrown on over it, and the arms still where the run had them. From there it sinks back. */
function stopping(arms: number, t: number, moment: Moment): Posture {
  const { handL, handR, elbowL, elbowR, aimL, aimR, palmL, palmR, gripL, gripR, yokeL, yokeR } = running(arms, moment);
  const [front, back] = Math.cos(phaseOf(moment) * TAU) > 0 ? ["footL", "footR"] as const : ["footR", "footL"] as const;
  const slides = BRAKES.way - brakeWay(t);
  const [thrown, low] = [
    posture(STAND, { handL, handR, elbowL, elbowR, aimL, aimR, palmL, palmR, gripL, gripR, yokeL, yokeR, hips: [0, -0.17, 0.08], lean: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.42, 0, 0], crack: [0.1, 0], coat: [0.1, 0.03, 0, 0.3], ticket: [0.6, 0] }),
    posture(GATHERED, { hips: [0, -0.21, -0.12], chest: [0.38, 0, 0], coat: [-0.1, 0.03, 0, 0.12] }),
  ];
  const p = between([[0, thrown], [0.06, thrown], [0.17, low], ...ACTS.windup!.keys!.slice(2)], t);
  // The foot in front stays where it went down until the body rises; then both step to where the blow will need them.
  const steps = front === "footL" ? { footL: [[0.18, 0.33, 0.33, 0.06, 0.07]], footR: [[0.3, 0.42, -0.3, TOE_OFF, 0.03]] } as const : { footL: [[0.09, 0.23, -0.3, 0.06, 0.07]], footR: [[0.23, 0.4, 0.33, TOE_OFF, 0.07]] } as const;
  const roll = (foot: "footL" | "footR"): number => (foot === front ? -0.32 * (1 - smooth(0.05, 0.13, t)) : 0.5 * (1 - smooth(0.1, 0.3, t)) + (foot === "footR" ? 0.12 * smooth(0.2, 0.4, t) : 0));
  const planted = onFeet(p, t, 0, steps.footL, steps.footR, [roll("footL"), roll("footR")]);
  const [aside, ahead, up, turn, inwards] = planted[front];
  return posture(planted, { [front]: [aside, ahead + slides, up, turn, inwards], [back]: planted[back] });
}

/** It stands. Only its breath moves the shoulders a little, and one hand taps on the coat: that is how it has waited all these years. */
const DRUM = { every: 4.8, at: 2.6, each: 0.11, taps: 0.16 } as const;
const breathOf = (t: number): number => Math.sin((t / 2.4) * TAU + 0.4 * Math.sin((t / 2.4) * TAU));
function standing(t: number, { seed }: Moment): Posture {
  const air = breathOf(t + seed);
  return posture(STAND, { chest: [-0.008 * air, 0, 0], head: [0.006 * air, 0, 0], ...yokes(0.012 * air, 0), ticket: [0.05 + 0.05 * Math.sin(t * 1.9 + seed) + 0.03 * Math.sin(t * 5.3 + seed * 2), 0.03 * Math.sin(t * 2.3 + seed)] });
}
/** The seconds at which the four fingers of its right hand come down, after one another and twice. */
export const taps = (t: number): readonly number[] => [0, 1, 2, 3].map((i) => {
  const now = round(t / DRUM.every) * DRUM.every - DRUM.at - i * DRUM.each;
  return [now, now - 0.62].reduce((sum, s) => sum + (s > 0 && s < DRUM.taps ? Math.sin((Math.PI * s) / DRUM.taps) : 0), 0);
});
export const TAPS = [0, 1].flatMap((n) => [0, 1, 2, 3].map((i) => DRUM.at + n * 0.62 + i * DRUM.each + DRUM.taps));

/** It has stood there as one of the grey ones, and now something wakes in it: its head splits, its neck cracks to one side and to the other, its fingers stretch. */
function waking(t: number): Posture {
  const still = 1 - smooth(0.1, 0.24, t);
  const neck = through([[0.2, 0], [0.29, 0.52], [0.5, 0.48], [0.57, -0.44], [0.74, -0.4], [0.84, 0.04], [0.95, 0]], t);
  const turn = through([[0.2, 0], [0.29, -0.25], [0.5, -0.2], [0.57, 0.3], [0.74, 0.25], [0.84, 0]], t);
  const fingers = through([[0.5, 0], [0.68, -0.3], [0.86, 0.5], [RISE, 0]], t);
  const lifts = through([[0.24, 0], [0.42, 0.2], [0.58, 0.18], [0.72, -0.05], [0.9, 0]], t);
  return posture(STAND, {
    hips: [0, through([[0.6, 0], [0.74, -0.035], [0.95, 0]], t), 0], head: [0.2 * still + through([[0.24, 0], [0.32, -0.14], [0.7, -0.1], [0.95, 0]], t), turn, neck], chest: [through([[0.2, 0], [0.4, -0.07], [0.72, 0.04], [0.95, 0]], t), 0, 0],
    crack: [through([[0.12, -0.03], [0.2, 0.16], [0.5, 0.06], [0.57, 0.14], [0.9, 0]], t), 0], yokeL: [lifts, 0], yokeR: [lifts * 0.8, 0],
    gripL: [fingers, Math.max(0, -fingers) * 3.4, fingers * 0.8], gripR: [fingers, Math.max(0, -fingers) * 3.4, fingers * 0.8], ticket: [through([[0.3, 0], [0.4, 0.45], [0.55, 0.1], [0.7, 0.2], [0.95, 0.05]], t), 0],
  });
}

// ---------- The creature ----------

/** What the strands of the coat do besides hanging. Only wind of its own making moves them, so that stone keeps still. */
function sway(act: string, t: number, moment: Moment): (heading: number, link: number) => number {
  if (act === "run") {
    const phase = phaseOf(moment);
    return (heading, link) => 0.05 * (1 + link * 0.7) * Math.sin((phase * 2 - link * 0.16) * TAU + heading * 2) + 0.03 * Math.sin((phase - link * 0.1) * TAU + heading * 5);
  }
  if (act === "hold") return (heading, link) => 0.02 * (link + 1) * Math.sin(t * 34 - link + heading * 2) * smooth(0.1, 0.25, t);
  return () => 0;
}
/** It strains: the arms before the blow, all of it while it holds him. */
function shakes(p: Posture, much: number, t: number): void {
  const [a, b] = [much * Math.sin(t * 61), much * Math.sin(t * 73 + 1)];
  Object.assign(p, { handL: [p.handL[0] + a, p.handL[1] + b, p.handL[2] - a], handR: [p.handR[0] - b, p.handR[1] + a, p.handR[2] + b], head: [p.head[0], p.head[1] + a * 1.5, p.head[2] + b * 1.5] });
}

function postureOf(act: string, t: number, moment: Moment): Posture {
  const keys = ACTS[act]?.keys;
  if (act === "run") return running(t, moment);
  if (act === "rise") return waking(t);
  if (!keys) return standing(t, moment);
  if (act === "windup" && t < 0.42 && moment.before?.act === "run") return stopping(moment.before.t, t, moment);
  const p = between(keys, t, act === "grab" ? 1 : 0);
  if (act === "grab") return stands(p, t);
  if (act === "hold") return stands(p, t + GRAB.hits);
  return act === "reel" ? onFeet(p, t, -REELS.way * reeled(t), REELED.left, REELED.right, [0, 0.25 * (1 - smooth(0.05, 0.2, t))], [REELS.aside, REELS.aside * reeled(t)]) : p;
}

export const creature: Creature = {
  name: "queuer",
  height: 1.8,
  shadow: 0.42,
  bones: BONES,
  parts: queuerParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // From the split head down.
  burns: [1.8, 0],
  pose(rig: Rig, act, t, moment) {
    const p = postureOf(act, t, moment);
    if (act === "windup") shakes(p, 0.007 * smooth(0.42, 0.55, t), t);
    if (act === "hold") shakes(p, 0.011 * smooth(0.12, 0.25, t) * smooth(HOLD.lasts, HOLD.lasts - 0.15, t), t);
    take(rig, p, sway(act, t, moment));
    if (act === "idle") taps(t + moment.seed * 1.3).forEach((up, i) => bend(rig, `digit${i}R`, -1, -0.42 * up));
  },
  glow(act, t, { time, seed }) {
    const beat = 0.5 + 0.5 * Math.sin(time * 2.1 + seed * 1.7);
    const flicker = (from: number, to: number): number => (t > from && t < to ? 0.3 * Math.sin(t * 90) : 0);
    // Open: it beats, quick and hard, until the act is nearly over. More light than this would make it as yellow as what is his.
    const open = lerp(0.8, 0.975 + 0.175 * Math.sin(t * 17), smooth(1.05, 0.85, t));
    switch (act) {
      case "rise": return { weak: Math.max(0.04, smooth(0.42, 0.75, t) + flicker(0.42, 0.7)), threat: Math.max(0.03, through([[0.1, 0.03], [0.18, 1.8], [0.45, 0.8], [0.57, 1.5], [0.9, 0.9]], t)), gone: 0 };
      case "run": return { weak: 0.8 + 0.1 * beat, threat: 1 + 0.7 * smooth(0, 1, t), gone: 0 };
      case "windup": return { weak: 1, threat: through([[0, 1], [0.17, 0.7], [0.4, 1.55], [GRAB.raise, 1.7]], t) + flicker(0.42, 1) * 0.33, gone: 0 };
      case "grab": return { weak: 1, threat: through([[0, 1.8], [GRAB.hits, 1.8], [GRAB.lasts, 1.2]], t), gone: 0 };
      case "hold": return { weak: 1, threat: 1.55 + 0.25 * Math.sin(t * 24), gone: 0 };
      case "reel":
      case "rest": return { weak: open, threat: through([[0, 1.3], [0.4, 0.35], [0.85, 0.35], [REST, 0.9]], t), gone: 0 };
      case "stagger": return { weak: open, threat: through([[0, 1.8], [0.3, 0.4], [0.8, 0.4], [1.05, 0.9]], t), gone: 0 };
      case "flinch": return { weak: 1, threat: 1.3, gone: 0 };
      case "death": return { weak: through([[0, 1.15], [0.36, 1.15], [0.8, 1], [1.3, 0.4]], t), threat: through([[0, 1.6], [0.5, 0.8], [0.8, 1.6], [0.95, 1.8], [1.5, 0.6]], t), gone: smooth(0.98, 1.7, t) };
      default: return { weak: 0.75 + 0.1 * beat, threat: 0.8 + 0.25 * beat, gone: 0 };
    }
  },
};
/** Arms and cloth: a shot goes past them. */
export const loose = /^(yoke|arm|fore|hand|digit|tip|coat)/;
