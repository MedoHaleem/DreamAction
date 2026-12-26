import "../../../src/levels/foes"; // first, because the kinds and what they share need one another
import { AJAR, doorAt, HANGS, REACH, rushedBy, type StokerOwn, STRIDE, sweepAt, TIMES, twistAt } from "../../../src/levels/foes/stoker";
import type { World } from "../../../src/levels/world";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { BLADE } from "./stoker-body";
import { between, type Extra, type Keys, mixed, type Posture, posture, take, type Three } from "./stoker-rig";

/** How the Stoker moves: every act is a list of postures and the seconds it is in them. Walking and the rush come from the way it has gone. */

const TAU = Math.PI * 2;

/** The world it stands in, as `stoker-effects.ts` hands it over with every picture; null in the workshop. */
export const stage: { w: World | null } = { w: null };
const known = new Map<number, number>();
/** How far it has broken down: one for each mark on its bar. Something breaks at a moment of `boils`, and not before. */
export function wornAt(act: string, t: number, { seed, phase: shown }: Moment): number {
  const foe = stage.w?.foes.find(({ id, who }) => id === seed && who === "stoker");
  if (foe) known.set(seed, Math.min(2, (foe.own as StokerOwn).phase));
  const phase = shown ?? (stage.w ? known.get(seed) : undefined) ?? (act === "boils" ? 1 : 0);
  const { bursts } = TIMES.boils;
  return act === "rise" ? 0 : act === "boils" ? Math.max(0, phase - 1 + smooth(bursts, bursts + 0.1, t)) : phase;
}

/** On both feet, the shovel planted beside it, the fist hanging. */
const STAND: Posture = {
  hips: [0, -0.1, 0], lean: [0.02, 0, 0], belly: [0, 0, 0], chest: [0.07, 0, 0], head: [0.02, 0, 0],
  footL: [0.04, 0.12, 0, 0], footR: [0.05, -0.1, 0, 0],
  grip: [-1.41, 1.6, 0.72], tip: [-1.5, 0.01, 0.8], pan: [0, 0, 1], hold: [BLADE], both: [0, 1.2],
  handL: [1.4, 0.88, 0.14], fistL: [0, 0, 0], elbowL: [2.2, 1.6, -1.6], elbowR: [-1.75, 1.25, -1.4], ground: [0, 1], box: [0, 0], neck: [0], swell: [1],
};

/** The shovel level in both fists: the edge at a turn around it, `lead` ahead of the hands. */
function swung(edge: number, hands: number, near: number, far: number, gripUp: number, tipUp: number): Pick<Posture, "grip" | "tip" | "pan"> {
  return { grip: [Math.sin(hands) * near, gripUp, Math.cos(hands) * near], tip: [Math.sin(edge) * far, tipUp, Math.cos(edge) * far], pan: [Math.cos(edge), 0.12, -Math.sin(edge)] };
}
const WOUND = swung(REACH.sweep[0], -1.8, 1.6, 3.9, 1.35, 0.85);

// ---------- 1. The sweep ----------

/** The shovel flat on its left, held over the chest: nothing of it crosses the door. */
const LAID: Partial<Posture> = { grip: [0.62, 1.95, 0.92], tip: [2.45, 0.05, 1.35], pan: [0.2, 1, 0.3], hold: [2.62], handL: [1.45, 0.95, 0.1], elbowR: [-1.2, 1.6, 1.8] };
const SHOVEL: Keys = [
  [0, STAND],
  // It sinks to its left first, and takes the shovel up.
  [0.24, posture(STAND, { hips: [0.12, -0.2, 0.02], lean: [0.05, 0, -0.03], chest: [0.16, 0, -0.05], grip: [-1.25, 1.5, 0.85], tip: [-1.35, 0.2, 1.2], handL: [1.3, 1.1, 0.35], hold: [1.8] })],
  [0.74, posture(STAND, {
    hips: [-0.14, -0.25, -0.1], lean: [0, 0, 0.04], belly: [-0.04, 0, 0.03], chest: [0.1, -0.28, 0.05], head: [0.1, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.16, -0.34, 0, 0.05],
    ...WOUND, hold: [2.6], handL: [0.98, 2.2, 1.1], fistL: [-0.4, 0, 0.4], elbowL: [2.6, 1.7, 0.4], box: [-0.05, -0.05],
  })],
  // Held, and drawn a finger's breadth further.
  [TIMES.shovel.sweep, posture(STAND, {
    hips: [-0.18, -0.3, -0.16], lean: [0, 0, 0.05], belly: [-0.06, 0, 0.04], chest: [0.12, -0.34, 0.06], head: [0.12, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.16, -0.34, 0, 0.12],
    ...WOUND, hold: [2.6], handL: [0.96, 2.28, 1.14], fistL: [-0.4, 0, 0.4], elbowL: [2.6, 1.7, 0.4], box: [-0.05, -0.06],
  })],
  [TIMES.shovel.ends, posture(STAND, {
    hips: [0.12, -0.24, 0.2], lean: [0.12, 0, -0.05], belly: [0.1, 0, -0.03], chest: [0.2, 0.3, -0.08], head: [0.05, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.12, -0.3, 0, 0.45],
    ...swung(REACH.sweep[1], 1.3, 1.5, 3.9, 1.2, 0.9), hold: [2.6], handL: [1.75, 1.75, -0.6], elbowL: [2.4, 2.2, 0.2], elbowR: [-1.4, 0.8, 1.6], box: [0.04, 0.12],
  })],
  // The iron pulls it on, and up over the door: a stumbling step, and the box swings after.
  [1.47, posture(STAND, {
    hips: [0.2, -0.27, 0.18], lean: [0.1, 0, -0.09], belly: [0.06, 0, -0.05], chest: [0.24, 0.36, -0.12], head: [0.1, 0, -0.06], footL: [0.1, 0.36, 0, 0], footR: [0.0, 0.0, 0.1, 0.15],
    ...swung(2.05, 1.3, 1.3, 3.6, 2.1, 1.0), hold: [2.6], handL: [1.85, 1.95, -0.4], elbowL: [2.4, 2.2, 0.2], elbowR: [-1.4, 0.8, 1.6], box: [0.1, 0.22],
  })],
  [1.68, posture(STAND, {
    hips: [0.12, -0.26, 0.16], lean: [0.08, 0, -0.05], belly: [0, 0, -0.03], chest: [0.16, 0.3, -0.06], head: [0.14, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.12, 0.12, 0, 0],
    grip: [0.75, 2.02, 0.75], tip: [2.95, 0.5, 0.1], pan: [0.2, 1, 0.3], hold: [2.6], handL: [1.62, 1.35, -0.1], elbowR: [-1.4, 0.9, 1.6], box: [-0.06, -0.16],
  })],
  // The shovel comes down on its left with a clang, and lies there as long as the belly is bare.
  [1.86, posture(STAND, {
    hips: [0.1, -0.3, 0.12], lean: [0.05, 0, -0.03], belly: [-0.06, 0, 0], chest: [0.16, 0.05, -0.03], head: [0.2, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.12, 0.12, 0, 0], ...LAID, box: [0.12, 0.08],
  })],
  // It gets its breath back over it: down, up, down.
  [2.16, posture(STAND, {
    hips: [0.07, -0.22, 0.06], lean: [0.02, 0, -0.02], belly: [-0.12, 0, 0], chest: [-0.02, 0.05, 0], head: [-0.05, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.12, 0.12, 0, 0], ...LAID, box: [-0.05, -0.03], swell: [1.03],
  })],
  [2.48, posture(STAND, {
    hips: [0.06, -0.27, 0.06], lean: [0.05, 0, -0.01], belly: [-0.06, 0, 0], chest: [0.12, 0.05, 0], head: [0.12, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.12, 0.12, 0, 0], ...LAID, box: [0.03, 0],
  })],
  // Then it drags it home over the floor.
  [2.8, posture(STAND, { hips: [-0.06, -0.2, 0], lean: [0.02, 0, 0.03], chest: [0.04, -0.08, 0.03], footL: [0.06, 0.24, 0, 0], footR: [0.08, 0.02, 0.06, 0.1], grip: [-0.5, 1.95, 1.0], tip: [0.3, 0.1, 2.75], pan: [0.2, 1, 0], hold: [2.3], box: [-0.05, 0.08] })],
  [TIMES.shovel.seconds, STAND],
];
/** The blow itself: hands and edge go where the rules say, and not from one posture straight to the next. */
function sweeping(p: Posture, t: number): Posture {
  const { sweep, ends } = TIMES.shovel;
  if (t < 0.24 || t > ends) return p;
  if (t < sweep) {
    // Out and round behind it, clear of its own leg.
    const out = Math.sin(Math.PI * smooth(0.24, 0.74, t)) * 0.45;
    return { ...p, grip: [p.grip[0] - out * 0.4, p.grip[1] + out * 0.3, p.grip[2]], tip: [p.tip[0] - out * 1.6, p.tip[1] + out, p.tip[2]] };
  }
  const k = smooth(sweep, ends, t);
  const edge = sweepAt(t);
  // The hands are ahead of the edge until the end, where it overtakes them.
  const hands = lerp(-1.8, 1.3, Math.min(1, (edge + 1.75) / 3.5 + 0.18 * Math.sin(Math.PI * k)));
  return { ...p, ...swung(edge, hands, lerp(1.6, 1.5, k), 3.9 + 0.35 * Math.sin(Math.PI * k), lerp(1.35, 1.2, k), 0.88 - 0.4 * Math.sin(Math.PI * k)) };
}

// ---------- 2. Coals over its shoulder ----------

/** Both fists on the shaft, for the throw. */
const HELD: Partial<Posture> = { pan: [0, 1, 0.05], both: [1, 2.4], elbowR: [-2.4, 1.2, 0.3], elbowL: [2, 1.4, 1.2], footL: [0.12, 0.2, 0, 0], footR: [0.2, -0.24, 0, 0] };
const SHOULDERED: Partial<Posture> = { ...HELD, grip: [-1.0, 1.95, 0.85], tip: [-1.2, 3.55, -0.25], pan: [0, 0.2, 1], hold: [1.9], both: [0, 1.5], handL: [1.45, 0.9, 0.2], elbowR: [-2, 0.9, 0], ground: [0, 0] };
/** The blade high behind its right shoulder, under the lip of the box; its left fist is on the other rim of that. */
const LOADED: Partial<Posture> = { grip: [-1.18, 1.95, 0.5], tip: [-1.5, 2.6, -1.1], pan: [0, 1, 0.45], hold: [1.72], both: [0, 2.3], handL: [0.72, 3.4, -0.25], fistL: [0, 0, 0.5], elbowL: [2.3, 2.7, -0.3], elbowR: [-2.4, 1.3, -0.4], ground: [0, 0], footL: [0.12, 0.2, 0, 0], footR: [0.2, -0.24, 0, 0] };
const COALS: Keys = [
  [0, STAND],
  // A half step to its left, to have room; the fist goes up to the box.
  [0.18, posture(STAND, { hips: [0.1, -0.18, 0], lean: [0.05, 0, -0.05], chest: [0.12, 0, -0.05], head: [0.05, 0, 0], grip: [-1.35, 1.8, 0.7], tip: [-1.8, 0.5, 0.95], hold: [1.7], handL: [1.6, 1.9, 0.6], elbowL: [2.4, 1.8, 0.4], ground: [0, 0.6], footR: [0.2, -0.22, 0.06, 0.1], box: [0, -0.1] })],
  [0.46, posture(STAND, { hips: [-0.08, -0.26, -0.02], lean: [0.02, 0, 0.04], belly: [0, 0, 0.03], chest: [0.02, 0, 0.1], head: [0.06, 0.1, -0.1], ...LOADED, tip: [-1.52, 2.5, -1.15], box: [0, 0.3] })],
  // It tips the box over its right shoulder, and they slide over the lip onto the blade.
  [0.62, posture(STAND, { hips: [-0.14, -0.3, -0.02], lean: [0.02, 0, 0.06], belly: [0, 0, 0.05], chest: [0.02, 0, 0.16], head: [0.08, 0.2, -0.16], ...LOADED, tip: [-1.52, 2.5, -1.15], handL: [0.62, 3.42, -0.3], box: [0.02, 0.58] })],
  // The blade sags under them; then it weighs them, high behind its shoulder.
  [0.84, posture(STAND, { hips: [-0.12, -0.32, -0.06], lean: [0, 0, 0.05], belly: [-0.02, 0, 0.03], chest: [0, 0, 0.08], head: [0.06, 0.05, -0.05], ...LOADED, tip: [-1.52, 2.38, -1.12], handL: [0.95, 3.2, 0.1], box: [-0.04, 0.1] })],
  [1.0, posture(STAND, { hips: [-0.08, -0.2, -0.12], lean: [-0.04, 0, 0.02], belly: [-0.06, 0, 0], chest: [-0.08, 0, 0.03], head: [0.1, 0, 0], ...LOADED, grip: [-1.2, 2.2, 0.5], tip: [-1.72, 3.42, -0.78], hold: [1.84], pan: [0.2, 1, 0.6], handL: [1.3, 2.7, 0.8], elbowL: [2.4, 2, 0], box: [0, -0.08] })],
  [1.16, posture(STAND, { hips: [-0.08, -0.24, -0.2], lean: [-0.06, 0, 0.02], belly: [-0.08, 0, 0], chest: [-0.12, -0.05, 0.03], head: [0.14, 0, 0], ...LOADED, grip: [-1.2, 2.2, 0.4], tip: [-1.74, 3.26, -0.96], hold: [1.84], pan: [0.2, 1, 0.6], handL: [1.1, 2.6, 1.0], elbowL: [2.4, 2, 0], box: [0, 0.03] })],
  [TIMES.coals.throws, posture(STAND, { hips: [-0.02, -0.08, 0.14], lean: [0.02, 0, 0.02], belly: [0, 0, 0], chest: [-0.05, 0.1, 0.02], head: [0, 0, 0], ...HELD, grip: [-0.65, 2.2, 1.05], tip: [-0.62, 2.95, 2.6], pan: [0.1, 1, -0.4], hold: [1.7], both: [1, 2.3], footR: [0.2, -0.24, 0, 0.3], box: [-0.12, 0] })],
  [1.42, posture(STAND, { hips: [0, -0.06, 0.12], lean: [-0.06, 0, 0], belly: [-0.1, 0, 0], chest: [-0.24, 0.05, 0], head: [0.05, 0, 0], ...HELD, grip: [-0.85, 2.6, 0.95], tip: [-0.5, 4.75, 1.5], pan: [0, 0.1, -1], hold: [2.2], both: [0.1, 2.35], handL: [1.9, 2.1, 0.7], elbowL: [2.5, 1.7, -0.6], ground: [0, 0.8], footR: [0.2, -0.24, 0, 0.35], box: [-0.12, 0] })],
  [1.58, posture(STAND, { hips: [0, -0.14, 0.02], lean: [-0.1, 0, 0], belly: [-0.13, 0, 0], chest: [-0.32, 0, 0], head: [0.1, 0, 0], ...HELD, grip: [-1.0, 2.6, 0.75], tip: [-0.95, 4.5, -0.1], pan: [0, -0.4, -1], hold: [2.1], both: [0, 2.35], handL: [1.95, 1.8, 0.3], elbowL: [2.5, 1.7, -0.8], ground: [0, 0.5], footL: [0.12, 0.2, 0, -0.12], box: [0.16, 0] })],
  // The shovel comes to rest on its shoulder, the belly bare.
  [1.9, posture(STAND, { hips: [0.02, -0.2, -0.04], lean: [-0.04, 0, 0], belly: [-0.1, 0, 0], chest: [-0.12, 0, 0], head: [0.08, 0, 0], ...SHOULDERED, handL: [1.6, 1.05, 0.2], box: [-0.05, 0] })],
  [2.42, posture(STAND, { hips: [0, -0.24, -0.04], lean: [0, 0, 0], belly: [-0.06, 0, 0], chest: [0, 0, 0], head: [0.1, 0, 0], ...SHOULDERED, grip: [-1.0, 1.85, 0.88], tip: [-1.2, 3.4, -0.3] })],
  // Up and over, and down beside its foot.
  [2.68, posture(STAND, { hips: [0, -0.18, 0.02], chest: [0.06, 0, 0], grip: [-1.3, 2.0, 0.98], tip: [-1.75, 2.7, 2.3], pan: [0, 1, -0.3], hold: [1.8], ground: [0, 0.5], footL: [0.12, 0.2, 0, 0], footR: [0.16, -0.2, 0.05, 0.1] })],
  [2.92, posture(STAND, { hips: [0, -0.16, 0], chest: [0.12, 0, 0], grip: [-1.4, 1.75, 0.8], tip: [-1.55, 0.25, 1.4], hold: [1.7], footL: [0.06, 0.14, 0, 0], footR: [0.08, -0.12, 0.02, 0.05] })],
  [TIMES.coals.seconds, STAND],
];

// ---------- 3. The fist ----------

const { fist } = REACH;
/** When the fist lets go of the sky. */
const FALLS = 0.98;
const DOWN: Partial<Posture> = { handL: [fist.left, 0.53, fist.forth], ground: [1, 1], elbowL: [2.7, 1.6, 0.2] };
const FEET: Pick<Posture, "footL" | "footR"> = { footL: [0.1, 0.24, 0, 0], footR: [0.16, -0.4, 0, 0.32] };
const SLAM: Keys = [
  [0, STAND],
  [0.24, posture(STAND, { hips: [0.05, -0.26, -0.04], lean: [0.08, 0, 0], belly: [0.05, 0, 0], chest: [0.24, 0, -0.06], footR: [0.14, -0.3, 0.04, 0.05], handL: [1.45, 0.95, -0.55], elbowL: [2.4, 1.8, -1] })],
  [0.5, posture(STAND, { hips: [-0.08, -0.08, -0.06], chest: [-0.06, 0, 0.08], ...FEET, handL: [2.0, 2.5, 0.1], elbowL: [2.2, 1.6, -1.4] })],
  // The fist high over its head, the left foot off the ground.
  [0.76, posture(STAND, { hips: [-0.16, -0.04, -0.14], lean: [-0.07, 0, 0.05], belly: [-0.1, 0, 0.04], chest: [-0.2, 0, 0.12], head: [0.22, 0, -0.08], ...FEET, footL: [0.08, 0.1, 0.16, 0.15], handL: [0.95, 4.02, -0.12], fistL: [-0.3, 0, 0], elbowL: [2.4, 3.2, -0.6], box: [-0.06, -0.05] })],
  [FALLS, posture(STAND, { hips: [-0.18, -0.02, -0.18], lean: [-0.09, 0, 0.06], belly: [-0.13, 0, 0.05], chest: [-0.26, 0, 0.15], head: [0.28, 0, -0.1], ...FEET, footL: [0.08, 0.06, 0.24, 0.2], handL: [0.9, 4.06, -0.3], fistL: [-0.45, 0, 0], elbowL: [2.4, 3.2, -0.6], box: [-0.08, -0.06] })],
  [TIMES.slam.lands, posture(STAND, { hips: [0.1, -0.34, 0.26], lean: [0.14, 0, -0.03], belly: [0.18, 0, -0.03], chest: [0.36, 0, -0.08], head: [-0.2, 0, 0], ...FEET, ...DOWN, box: [0.05, 0] })],
  [1.2, posture(STAND, { hips: [0.1, -0.42, 0.24], lean: [0.14, 0, -0.03], belly: [0.18, 0, -0.03], chest: [0.42, 0, -0.1], head: [0.1, 0, 0], ...FEET, ...DOWN, box: [0.34, 0.08], neck: [0.05] })],
  [1.42, posture(STAND, { hips: [0.08, -0.34, 0.2], lean: [0.12, 0, -0.03], belly: [0.1, 0, -0.02], chest: [0.3, 0, -0.06], head: [-0.15, 0, 0], ...FEET, ...DOWN, box: [-0.12, 0] })],
  // It leans on it, and breathes.
  [1.8, posture(STAND, { hips: [0.08, -0.36, 0.2], lean: [0.12, 0, -0.03], belly: [0.08, 0, -0.02], chest: [0.36, 0, -0.06], head: [0.1, 0, 0], ...FEET, ...DOWN })],
  [2.2, posture(STAND, { hips: [0.06, -0.34, 0.18], lean: [0.12, 0, -0.03], belly: [0.06, 0, -0.02], chest: [0.28, 0, -0.05], head: [-0.1, 0, 0], ...FEET, ...DOWN })],
  [2.55, posture(STAND, { hips: [0, -0.18, -0.04], lean: [0, 0, 0], chest: [0, 0, 0], ...FEET, footR: [0.12, -0.24, 0.05, 0.1], handL: [1.35, 1.3, 0.75], elbowL: [2.4, 1.6, -0.6], box: [-0.05, 0] })],
  [TIMES.slam.seconds, STAND],
];
/** The fist comes down in a round before it, faster and faster, and does not brake for the ground. */
function hammering(p: Posture, t: number): Posture {
  const { lands } = TIMES.slam;
  if (t < FALLS || t > lands) return p;
  const k = ((t - FALLS) / (lands - FALLS)) ** 1.6;
  const [a, b, c] = [[0.9, 4.06, -0.3], [0.8, 3.9, 2.5], [fist.left, 0.53, fist.forth]] as const;
  const hand = a.map((v, i) => (1 - k) ** 2 * v + 2 * k * (1 - k) * b[i]! + k * k * c[i]!) as unknown as Three;
  return { ...p, handL: hand, ground: [k, p.ground[1]] };
}

// ---------- 4. The rush ----------

/** The blade before it like a plough, in its right fist; the left one is free. */
const PLOUGH: Partial<Posture> = { grip: [-0.78, 1.28, 0.78], tip: [0, 0.05, 2.35], pan: [0, 0.6, 1], hold: [2.05], elbowR: [-2.4, 1.5, -0.6] };
/** Crouched like a wrestler, its left fist on the ground: the lowest it ever is while it still means harm. */
const LOW: Posture = posture(STAND, {
  hips: [0, -0.5, -0.3], lean: [0.12, 0, 0], belly: [0.02, 0, 0], chest: [0.34, 0, 0], head: [-0.36, 0, 0], footL: [0.16, 0.2, 0, 0], footR: [0.18, -0.56, 0, 0.2], ...PLOUGH, neck: [0.04],
  handL: [1.35, 0.5, 0.85], elbowL: [2.6, 1.5, 0.2], ground: [1, 1],
});
const DASH: Partial<Posture> = { hips: [0, -0.3, 0.12], lean: [0.32, 0, 0], belly: [0.1, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], ...PLOUGH, both: [1, 1.3], elbowL: [2.4, 1.3, 0] };
/** The blade stays where it bit, and the shaft stands over it. Whoever is on its left sees its right fist pull; for one on its right it changes hands, or the arm would be before the fire. */
const BITTEN: { readonly grip: Three; readonly tip: Three } = { grip: [-0.3, 1.88, 1.06], tip: [0, -0.16, 2.3] };
/** How far up the shaft from its edge the fist pulls: at its end it would be at its own shoulder. */
const PULLS = 1.62;
const stuck = (side: 1 | -1, slack: number): Partial<Posture> => {
  const { tip } = BITTEN;
  const top = BITTEN.grip.map((v, i) => v + [0, 0.06, 0.1][i]! * slack);
  const share = PULLS / Math.hypot(...top.map((v, i) => v - tip[i]!));
  const grip = top.map((v, i) => lerp(tip[i]!, v, share)) as unknown as Three;
  const base: Partial<Posture> = { tip, pan: [0, 0.6, 1], hold: [PULLS], footL: [0.14, 0.42, 0, 0], footR: [0.16, -0.36, 0, 0] };
  if (side > 0) return { ...base, grip, elbowR: [-2.4, 1.7, 0.4], handL: [1.7, 1.25, -0.1], elbowL: [2.4, 1.8, -1], ground: [0, 1] };
  return { ...base, grip: [-1.75, 1.35, 0.1], tip: [-1.75, -0.3, 0.2], both: [1, PULLS], elbowR: [-2.4, 1.8, -1], elbowL: [2.4, 1.5, 0.6], ground: [0, 0] };
};
/** The same rush for whoever got out to its left or to its right. */
const rushKeys = (side: 1 | -1): Keys => [
  [0, STAND],
  [0.24, posture(STAND, { hips: [0, -0.02, 0.02], chest: [-0.1, 0, 0], head: [0.1, 0, 0], ...PLOUGH, grip: [-1.0, 1.75, 0.95], tip: [-0.6, 0.9, 2.5], hold: [1.85], handL: [1.7, 1.7, 0.5], footR: [0.12, -0.2, 0.06, 0.1], box: [-0.1, 0] })],
  // It drops, and the box comes down after it.
  [0.46, posture(LOW, { box: [0.2, 0.04] })],
  // Its right foot scrapes the ground, twice.
  [0.62, posture(LOW, { footR: [0.18, -0.28, 0.08, 0.1], hips: [0, -0.47, -0.26], box: [-0.08, 0] })],
  [0.76, posture(LOW, { footR: [0.18, -0.6, 0, 0.3], hips: [0, -0.52, -0.32], box: [0.06, 0] })],
  [0.98, posture(LOW, { hips: [0, -0.56, -0.42], chest: [0.4, 0, 0], footR: [0.18, -0.6, 0, 0.36], neck: [0.07] })],
  [TIMES.rush.goes + 0.12, posture(LOW, { ...DASH, both: [0.7, 1.3], ground: [0.4, 1], footR: [0.14, -0.5, 0, 0.6], box: [-0.2, 0] })],
  [TIMES.rush.sticks, posture(LOW, { ...DASH, footL: [0.1, 0.42, 0, 0], footR: [0.12, -0.4, 0, 0.4] })],
  // The blade bites, and all the weight runs up on it.
  [2.22, posture(LOW, { ...DASH, hips: [0, -0.18, 0.36], lean: [0.34, 0, 0], belly: [0.16, 0, 0], chest: [0.34, 0, 0], head: [0.15, 0, 0], tip: [0, -0.16, 2.3], grip: [-0.72, 1.3, 1.0], both: [0, 1.3], handL: [1.9, 1.3, 0.2], elbowL: [2.6, 1.6, -0.6], ground: [0, 1], footL: [0.12, 0.42, 0, 0], footR: [0.14, -0.36, 0.1, 0.75], box: [0.5, 0] })],
  // It lands, and looks round for him.
  [2.56, posture(LOW, { ...stuck(side, 1), hips: [0, -0.28, 0.02], lean: [0.04, 0, 0], belly: [-0.06, 0, 0], chest: [0.1, 0, 0], head: [0.1, 0.25 * side, 0], box: [-0.2, -0.12 * side], footR: [0.16, -0.36, 0, 0.1] })],
  // It pulls. It pulls again.
  [2.8, posture(LOW, { ...stuck(side, 0), hips: [0.02, -0.36, -0.22], lean: [-0.08, 0, 0], belly: [-0.12, 0, 0], chest: [-0.1, 0, 0.04], head: [0.2, 0.1 * side, 0], footL: [0.14, 0.42, 0, -0.1], box: [0.05, 0.04] })],
  [3.08, posture(LOW, { ...stuck(side, 1), hips: [0, -0.26, 0], lean: [0.05, 0, 0], belly: [-0.04, 0, 0], chest: [0.16, 0, 0], head: [0.25, 0, 0], footR: [0.16, -0.36, 0, 0.1], box: [0.1, 0] })],
  [3.36, posture(LOW, { ...stuck(side, 0), hips: [0.05, -0.4, -0.26], lean: [-0.1, 0, 0.03], belly: [-0.14, 0, 0], chest: [-0.16, 0, 0.06], head: [0.2, 0, 0], handL: [1.8, 1.5, -0.1], footL: [0.14, 0.42, 0, -0.14], box: [-0.06, 0] })],
  [3.66, posture(LOW, { ...stuck(side, 1), hips: [0, -0.28, -0.02], lean: [0.06, 0, 0], belly: [-0.02, 0, 0], chest: [0.24, 0, 0], head: [0.36, 0, 0.08], footR: [0.16, -0.36, 0, 0.1], box: [0.1, 0.03] })],
  [4.2, posture(LOW, { ...stuck(side, 0), hips: [0, -0.44, -0.32], lean: [-0.14, 0, 0], belly: [-0.14, 0, 0], chest: [-0.2, 0, 0.04], head: [0.2, 0, 0], handL: [1.8, 1.6, -0.2], footL: [0.14, 0.42, 0, -0.18] })],
  // Free all at once, and a step back to catch itself.
  [TIMES.rush.free + 0.05, posture(LOW, { hips: [0, -0.2, -0.42], lean: [-0.12, 0, 0], belly: [-0.1, 0, 0], chest: [-0.24, 0, 0], head: [0.1, 0, 0], ...PLOUGH, grip: [-0.95, 1.95, 0.75], tip: [-0.6, 2.1, 2.65], pan: [0, 1, 0.1], hold: [1.9], handL: [1.9, 1.8, 0.2], ground: [0, 1], footL: [0.14, 0.42, 0, -0.2], footR: [0.14, -0.7, 0.1, 0], box: [-0.24, 0] })],
  [4.68, posture(STAND, { hips: [0, -0.24, -0.26], lean: [0, 0, 0], chest: [0.14, 0, 0], ...PLOUGH, grip: [-1.15, 1.7, 0.85], tip: [-1.1, 0.6, 2.3], hold: [1.8], footL: [0.08, 0.3, 0, 0], footR: [0.12, -0.6, 0, 0], box: [0.12, 0] })],
  [TIMES.rush.seconds, STAND],
];
const [RUSH_LEFT, RUSH_RIGHT] = [rushKeys(1), rushKeys(-1)];

// ---------- 5. Steam ----------

const HUGGED: Partial<Posture> = { handL: [1.02, 1.5, 0.95], fistL: [-0.3, 0, 0.7], elbowL: [2.4, 1.8, -0.4], grip: [-1.12, 1.62, 0.92], tip: [-1.12, 0.02, 1.15] };
const FLUNG: Partial<Posture> = { handL: [2.42, 2.75, 0.1], fistL: [0, 0, 0.3], elbowL: [2.2, 1.2, -1], grip: [-2.3, 2.5, 0.35], tip: [-2.75, 4.0, 0.3], pan: [1, 0, 0.3], ground: [0, 0], elbowR: [-2.2, 1.2, -1] };
const STEAM: Keys = [
  [0, STAND],
  [0.32, posture(STAND, { hips: [0, -0.03, 0.02], belly: [-0.05, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], ...HUGGED, footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], swell: [1.02] })],
  [1.0, posture(STAND, { hips: [0, -0.2, -0.04], lean: [0.05, 0, 0], belly: [0.05, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], ...HUGGED, footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], neck: [0.09], swell: [1.06] })],
  [TIMES.steam.blasts, posture(STAND, { hips: [0, -0.28, -0.04], lean: [0.06, 0, 0], belly: [0.06, 0, 0], chest: [0.28, 0, 0], head: [0.14, 0, 0], ...HUGGED, footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], neck: [0.13], swell: [1.13] })],
  [TIMES.steam.blasts + 0.14, posture(STAND, { hips: [0, -0.04, 0], lean: [-0.04, 0, 0], belly: [-0.08, 0, 0], chest: [-0.26, 0, 0], head: [-0.3, 0, 0], ...FLUNG, footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], neck: [-0.03], swell: [0.97], box: [-0.2, 0] })],
  [TIMES.steam.blasts + 0.4, posture(STAND, { hips: [0, -0.12, 0], lean: [-0.03, 0, 0], belly: [-0.07, 0, 0], chest: [-0.18, 0, 0], head: [-0.2, 0, 0], ...FLUNG, footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], swell: [1.02], box: [0.05, 0] })],
  [TIMES.steam.ends, posture(STAND, { hips: [0, -0.14, 0], lean: [-0.02, 0, 0], belly: [-0.06, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], ...FLUNG, handL: [2.35, 2.5, 0.1], grip: [-2.25, 2.3, 0.35], footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], swell: [1] })],
  // Empty.
  [TIMES.steam.ends + 0.32, posture(STAND, { hips: [0, -0.32, -0.02], lean: [0.06, 0, 0], belly: [0.02, 0, 0], chest: [0.36, 0, 0], head: [0.3, 0, 0], handL: [1.3, 0.9, 0.4], grip: [-1.5, 1.45, 0.8], tip: [-1.5, 0.02, 1.0], footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], neck: [0.05], swell: [0.97], box: [0.1, 0] })],
  [TIMES.steam.ends + 0.7, posture(STAND, { hips: [0, -0.28, 0], lean: [0.05, 0, 0], belly: [0, 0, 0], chest: [0.28, 0, 0], head: [0.2, 0, 0], handL: [1.35, 0.9, 0.3], grip: [-1.45, 1.5, 0.76], tip: [-1.5, 0.02, 0.95], footL: [0.14, 0.08, 0, 0], footR: [0.16, -0.12, 0, 0], swell: [0.98] })],
  [TIMES.steam.seconds, STAND],
];

// ---------- 6. The fire ----------

const WIDE: Pick<Posture, "footL" | "footR"> = { footL: [0.22, 0.2, 0, 0], footR: [0.24, -0.2, 0, 0] };
const STAKE: Partial<Posture> = { elbowR: [-3, 1.4, -1.4], grip: [-1.38, 1.5, 0.3], tip: [-1.72, 0.0, 0.5] };
const BLAZE: Keys = [
  [0, STAND],
  // Its left hand goes to the door.
  [0.38, posture(STAND, { hips: [-0.04, -0.2, 0], lean: [0.05, 0, 0], belly: [0.04, 0, 0], chest: [0.24, -0.16, 0], head: [0.2, 0, 0], ...WIDE, ...STAKE, handL: [0.6, 1.6, 1.1], elbowL: [2.4, 1.6, 0.2] })],
  // It tears it open.
  [0.8, posture(STAND, { hips: [0.04, -0.14, -0.04], lean: [-0.04, 0, 0], belly: [-0.06, 0, 0], chest: [-0.14, 0.16, 0], head: [0, 0, 0], ...WIDE, ...STAKE, handL: [2.1, 1.7, 0.9], elbowL: [2.4, 1.6, -1] })],
  // A breath in, held.
  [TIMES.blaze.burns - 0.08, posture(STAND, { hips: [0, -0.12, -0.14], lean: [-0.06, 0, 0], belly: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [0.1, 0, 0], ...WIDE, ...STAKE, handL: [2.05, 1.6, -0.2], elbowL: [2.4, 2, -1], swell: [1.05], box: [-0.05, 0] })],
  [TIMES.blaze.burns + 0.08, posture(STAND, { hips: [0, -0.28, 0.06], lean: [0.06, 0, 0], belly: [0.05, 0, 0], chest: [0.02, 0, 0], head: [-0.1, 0, 0], ...WIDE, ...STAKE, handL: [1.95, 1.55, -0.4], elbowL: [2.4, 2, -1], swell: [0.98], box: [0.15, 0] })],
  [2.4, posture(STAND, { hips: [0, -0.27, 0], lean: [0.02, 0, 0], belly: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.05, 0, 0], ...WIDE, ...STAKE, handL: [1.98, 1.6, -0.3], elbowL: [2.4, 2, -1] })],
  [TIMES.blaze.ends, posture(STAND, { hips: [0, -0.28, 0], lean: [0.02, 0, 0], belly: [0, 0, 0], chest: [-0.04, 0, 0], head: [0, 0, 0], ...WIDE, ...STAKE, handL: [1.95, 1.55, -0.3], elbowL: [2.4, 2, -1] })],
  // One last cough.
  [4.05, posture(STAND, { hips: [0, -0.34, 0.06], lean: [0.08, 0, 0], belly: [0.1, 0, 0], chest: [0.34, 0, 0], head: [0.3, 0, 0], ...WIDE, ...STAKE, handL: [1.6, 1.2, 0.3], elbowL: [2.4, 2, -1], box: [0.2, 0] })],
  [4.4, posture(STAND, { hips: [0, -0.3, 0], lean: [0.03, 0, 0], belly: [0, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0], ...WIDE, ...STAKE, handL: [1.6, 1.3, 0.4], elbowL: [2.4, 2, -1] })],
  // The fist swings the door to.
  [4.7, posture(STAND, { hips: [0.05, -0.2, 0], chest: [0.02, 0.1, 0], ...WIDE, footR: [0.12, -0.16, 0.05, 0.1], elbowR: [-3, 1.4, -1.4], handL: [2.0, 1.6, 1.0], elbowL: [2.6, 1.8, 0] })],
  [4.95, posture(STAND, { hips: [0, -0.16, 0.02], chest: [0.16, -0.1, 0], footL: [0.12, 0.16, 0, 0], footR: [0.08, -0.1, 0, 0], handL: [0.85, 1.4, 1.12], elbowL: [2.4, 1.6, 0.2], box: [0.06, 0] })],
  [TIMES.blaze.seconds, STAND],
];

// ---------- 7. The backdraft ----------

/** Arms out of the way of the wind that it draws in. */
const SPREAD: Partial<Posture> = { handL: [2.3, 2.0, 0.05], fistL: [-0.2, 0, 0.3], elbowL: [2.3, 1.4, -1], elbowR: [-3, 1.4, -1.4], grip: [-1.75, 1.75, 0.35], tip: [-2.15, 0.0, 0.5] };
const BACKDRAFT: Keys = [
  [0, STAND],
  // A stamp to stand by, and the belly forward.
  [0.28, posture(STAND, { hips: [0.02, -0.28, 0.06], lean: [0.1, 0, 0], belly: [0.06, 0, 0], chest: [0.22, 0, 0], head: [0.05, 0, 0], ...WIDE, ...STAKE, handL: [1.7, 1.3, 0.7], elbowL: [2.4, 1.7, -0.6], box: [0.12, 0] })],
  // It draws the wind in, and swells.
  [0.7, posture(STAND, { hips: [0, -0.18, -0.12], lean: [-0.05, 0, 0], belly: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.12, 0, 0], ...WIDE, ...SPREAD, swell: [1.06], neck: [0.03], box: [-0.08, 0] })],
  [TIMES.backdraft.blasts - 0.06, posture(STAND, { hips: [0, -0.24, -0.2], lean: [-0.08, 0, 0], belly: [-0.14, 0, 0], chest: [-0.28, 0, 0], head: [-0.2, 0, 0], ...WIDE, ...SPREAD, handL: [2.35, 2.25, -0.1], swell: [1.13], neck: [0.06], box: [-0.12, 0] })],
  // And gives it back.
  [TIMES.backdraft.blasts + 0.08, posture(STAND, { hips: [0, -0.3, 0.12], lean: [0.08, 0, 0], belly: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.15, 0, 0], ...WIDE, ...SPREAD, handL: [2.1, 1.5, -0.6], swell: [0.96], box: [0.25, 0] })],
  [TIMES.backdraft.ends, posture(STAND, { hips: [0, -0.32, 0.02], lean: [0.04, 0, 0], belly: [0.02, 0, 0], chest: [0, 0, 0], head: [-0.05, 0, 0], ...WIDE, ...SPREAD, handL: [2.05, 1.5, -0.4], swell: [0.98] })],
  // Burnt out, it hangs over its open belly.
  [1.95, posture(STAND, { hips: [0, -0.4, 0], lean: [0.06, 0, 0], belly: [-0.04, 0, 0], chest: [0.3, 0, 0], head: [0.32, 0, 0], ...WIDE, ...STAKE, handL: [1.6, 0.95, 0.3], elbowL: [2.4, 1.6, -1], neck: [0.05], box: [0.12, 0] })],
  [2.4, posture(STAND, { hips: [0, -0.33, 0], lean: [0.03, 0, 0], belly: [-0.06, 0, 0], chest: [0.16, 0, 0], head: [0.16, 0, 0], ...WIDE, ...STAKE, handL: [1.6, 1.0, 0.3], elbowL: [2.4, 1.6, -1], swell: [1.03] })],
  [2.9, posture(STAND, { hips: [0, -0.36, 0], lean: [0.05, 0, 0], belly: [-0.04, 0, 0], chest: [0.24, 0, 0], head: [0.24, 0, 0], ...WIDE, ...STAKE, handL: [1.6, 1.0, 0.35], elbowL: [2.4, 1.6, -1] })],
  [3.18, posture(STAND, { hips: [0.05, -0.2, 0], chest: [0.02, 0.1, 0], ...WIDE, footR: [0.12, -0.16, 0.05, 0.1], elbowR: [-3, 1.4, -1.4], handL: [2.0, 1.6, 1.0], elbowL: [2.6, 1.8, 0] })],
  [3.42, posture(STAND, { hips: [0, -0.16, 0.02], chest: [0.16, -0.1, 0], footL: [0.12, 0.16, 0, 0], footR: [0.08, -0.1, 0, 0], handL: [0.85, 1.4, 1.12], elbowL: [2.4, 1.6, 0.2], box: [0.06, 0] })],
  [TIMES.backdraft.seconds, STAND],
];

// ---------- Not its own doing ----------

const KNEEL: Posture = posture(STAND, {
  hips: [-0.04, -0.46, -0.06], lean: [0.1, 0, 0.03], belly: [0, 0, 0.02], chest: [0.24, 0, 0.04], head: [0.32, 0, 0.05], footL: [0.1, 0.36, 0, 0], footR: [0.04, -0.62, 0.1, 1.15],
  grip: [-1.42, 1.9, 0.98], tip: [-1.52, 0.01, 1.15], hold: [1.92], handL: [1.25, 0.75, 0.45], elbowL: [2.4, 1.6, -0.6], neck: [0.05],
});
/** Fallen on its left fist, bowed so deep that the chimney points at him, the head hanging out of the collar; the shovel leans away from it. */
const FELLED: Posture = posture(KNEEL, {
  hips: [0.06, -0.56, 0.12], lean: [0.25, 0, -0.04], belly: [-0.12, 0, -0.03], chest: [0.6, 0, -0.06], head: [0.6, 0, 0.08], footL: [0.12, 0.3, 0, 0], footR: [0.06, -0.66, 0.1, 1.15],
  grip: [-1.62, 1.06, 0.72], tip: [-0.9, 0.02, 0.85], pan: [0.3, 0, 1], hold: [1.3], elbowR: [-2.2, 1.9, -0.6], handL: [1.26, 0.5, 1.3], elbowL: [2.6, 1.5, 0.4], ground: [1, 1], neck: [-0.1],
});
const STAGGER: Keys = [
  [0, STAND],
  [0.16, posture(STAND, { hips: [0.06, -0.1, -0.24], lean: [-0.12, 0, 0], belly: [-0.1, 0, 0], chest: [-0.34, 0, 0.08], head: [-0.3, 0.2, 0.1], footL: [0.06, 0.12, 0, -0.25], footR: [0.1, -0.4, 0.1, 0], handL: [2.2, 2.2, 0.3], grip: [-1.9, 2.0, 0.7], tip: [-2.5, 0.75, 1.2], box: [-0.3, 0.1] })],
  [0.42, posture(STAND, { hips: [0.02, -0.26, -0.26], lean: [0, 0, 0], belly: [0, 0, 0], chest: [0, 0, 0.1], head: [0.1, 0.1, 0.12], footL: [0.1, 0.3, 0.05, 0.1], footR: [0.12, -0.62, 0.05, 0.4], handL: [1.9, 1.7, 0.9], grip: [-1.6, 1.6, 0.75], tip: [-1.3, 0.05, 1.05], hold: [1.6], ground: [0, 1], box: [0.1, -0.1] })],
  // The knee, and at once the fist: the iron rings, and the box goes on over it.
  [0.7, posture(FELLED, { hips: [0.06, -0.62, 0.14], chest: [0.68, 0, -0.08], head: [0.74, 0, 0.08], box: [0.42, 0.1], neck: [-0.13] })],
  [0.94, posture(FELLED, { chest: [0.54, 0, -0.05], head: [0.5, 0, 0.08], box: [-0.14, -0.05] })],
  [1.16, posture(FELLED, { chest: [0.62, 0, -0.06], box: [0.05, 0] })],
  // One breath that lifts all of it.
  [1.42, posture(FELLED, { hips: [0.05, -0.52, 0.1], chest: [0.48, 0, -0.03], head: [0.5, 0, 0], swell: [1.05], neck: [-0.06] })],
  [1.68, posture(FELLED, { chest: [0.64, 0, -0.07], head: [0.68, 0, 0.1], swell: [0.98] })],
  // It tries to get up, and its arm gives way.
  [2.02, posture(FELLED, { hips: [0.02, -0.4, 0.04], lean: [0.16, 0, 0], chest: [0.36, 0, 0.02], head: [0.1, 0, -0.06], swell: [1.04], neck: [-0.02], box: [-0.06, 0] })],
  [2.24, posture(FELLED, { hips: [0.08, -0.62, 0.14], chest: [0.68, 0, -0.09], head: [0.72, 0, 0.1], box: [0.24, 0.06] })],
  [2.5, posture(FELLED, { chest: [0.56, 0, -0.04], head: [0.4, 0, 0], box: [-0.06, 0] })],
  [2.86, posture(STAND, { hips: [0, -0.3, 0.1], lean: [0.1, 0, 0], chest: [0.26, 0, 0], head: [-0.1, 0, 0], footL: [0.1, 0.36, 0, 0], footR: [0.06, -0.3, 0.06, 0.4], grip: [-1.3, 1.5, 0.8], tip: [-1.25, 0.01, 0.95], hold: [1.5], handL: [1.45, 1.05, 0.5] })],
  [TIMES.stagger, STAND],
];

/** At a mark: the pressure is too much for it. It holds itself together as long as it can. */
const HOLDS: Partial<Posture> = { footL: [0.16, 0.2, 0, 0], footR: [0.18, -0.3, 0, 0], handL: [0.62, 1.95, 1.0], fistL: [-0.3, 0, 0.7], elbowL: [2.5, 1.8, 0], grip: [-1.3, 1.45, 0.85], tip: [-1.5, 0.02, 1.0], hold: [1.5] };
const BOILS: Keys = [
  [0, STAND],
  [0.22, posture(STAND, { hips: [0, -0.3, -0.06], lean: [0.1, 0, 0], belly: [0.06, 0, 0], chest: [0.36, 0, 0], head: [0.3, 0, 0], ...HOLDS, neck: [0.08], swell: [1.04], box: [0.12, 0] })],
  [TIMES.boils.bursts, posture(STAND, { hips: [0, -0.42, -0.1], lean: [0.12, 0, 0], belly: [0.08, 0, 0], chest: [0.48, 0, 0], head: [0.4, 0, 0], ...HOLDS, neck: [0.13], swell: [1.15], box: [0.04, 0] })],
  [TIMES.boils.bursts + 0.13, posture(STAND, { hips: [-0.04, -0.06, -0.1], lean: [-0.08, 0, 0.05], belly: [-0.12, 0, 0.02], chest: [-0.34, 0, 0.08], head: [-0.45, 0, -0.06], ...HOLDS, ...FLUNG, neck: [-0.06], swell: [0.97], box: [-0.3, 0.1] })],
  [TIMES.boils.bursts + 0.4, posture(STAND, { hips: [0, -0.16, -0.06], lean: [-0.04, 0, 0], belly: [-0.1, 0, 0], chest: [-0.22, 0, 0], head: [-0.36, 0, 0], ...HOLDS, ...FLUNG, handL: [2.35, 2.45, 0.2], neck: [-0.04], swell: [1.02], box: [0.1, 0] })],
  // It comes down off it with its weight ahead: now it is angry.
  [1.5, posture(STAND, { hips: [0, -0.3, 0.06], lean: [0.08, 0, 0], belly: [-0.02, 0, 0], chest: [0.2, 0, 0], head: [-0.2, 0, 0], ...HOLDS, handL: [1.75, 1.2, 0.5], elbowL: [2.6, 1.7, -0.6], grip: [-1.45, 1.55, 0.8], tip: [-1.5, 0.01, 0.9], hold: [1.6], box: [0.16, 0] })],
  [TIMES.boils.seconds, STAND],
];

/** When its own fire bursts it, and how long it takes to go. */
export const [BLOWS, DEAD] = [1.13, 4.6];
/** Its door is gone, and it feels for it. */
const FEELS: Partial<Posture> = { footL: [0.12, 0.24, 0, 0], footR: [0.14, -0.4, 0, 0], grip: [-1.6, 1.5, 0.6], tip: [-1.95, 0.05, 1.05], hold: [1.6], elbowL: [2.4, 1.6, 0.1] };
const DEATH: Keys = [
  [0, STAND],
  [0.16, posture(STAND, { hips: [0, -0.12, -0.2], lean: [-0.1, 0, 0], belly: [-0.08, 0, 0], chest: [-0.34, 0, -0.06], head: [-0.35, 0, 0], footR: [0.1, -0.34, 0.08, 0], handL: [2.2, 2.2, 0.4], grip: [-1.9, 1.9, 0.6], tip: [-2.5, 0.8, 1.2], box: [-0.3, 0] })],
  // The fist on the door: it must not come open.
  [0.48, posture(STAND, { hips: [0, -0.3, -0.12], lean: [0.12, 0, 0], belly: [0.08, 0, 0], chest: [0.46, 0, 0], head: [0.4, 0, 0], footL: [0.12, 0.24, 0, 0], footR: [0.14, -0.4, 0, 0.1], handL: [0.45, 1.75, 1.05], elbowL: [2.4, 1.6, 0], grip: [-1.3, 1.5, 0.8], tip: [-1.6, 0.02, 1.0], swell: [1.03], box: [0.15, 0], neck: [0.06] })],
  [BLOWS - 0.04, posture(STAND, { hips: [0, -0.36, -0.12], lean: [0.14, 0, 0], belly: [0.08, 0, 0], chest: [0.52, 0, 0], head: [0.46, 0, 0], footL: [0.12, 0.24, 0, 0], footR: [0.14, -0.4, 0, 0.1], handL: [0.42, 1.72, 1.05], elbowL: [2.4, 1.6, 0], grip: [-1.3, 1.45, 0.8], tip: [-1.6, 0.02, 1.0], swell: [1.16], neck: [0.12] })],
  // Everything goes at once: arms wide, off its toes, the head thrown back.
  [BLOWS + 0.12, posture(STAND, { hips: [0, -0.04, -0.24], lean: [-0.14, 0, 0], belly: [-0.16, 0, 0], chest: [-0.46, 0, 0], head: [-0.5, 0, 0], footL: [0.12, 0.24, 0, -0.2], footR: [0.14, -0.4, 0, 0], handL: [2.45, 2.6, 0.2], elbowL: [2.4, 1.6, -0.8], grip: [-2.2, 2.3, 0.5], tip: [-3.0, 1.5, 1.1], swell: [1.02], box: [-0.4, 0], neck: [-0.08] })],
  [BLOWS + 0.45, posture(STAND, { hips: [0.04, -0.2, -0.16], lean: [-0.06, 0, 0.03], belly: [-0.1, 0, 0], chest: [-0.28, 0, 0.05], head: [-0.42, 0, 0.1], ...FEELS, handL: [2.1, 1.8, 0.2], grip: [-1.8, 1.7, 0.6], tip: [-2.3, 0.25, 1.2], box: [0.12, 0] })],
  // It looks down into itself, and its hand goes where the door was. There is only smoke.
  [2.05, posture(STAND, { hips: [0, -0.26, -0.06], lean: [0.05, 0, 0], belly: [-0.06, 0, 0], chest: [0.22, 0, 0.02], head: [0.62, 0, 0.04], ...FEELS, handL: [1.15, 1.5, 1.2], box: [0.05, 0] })],
  [2.28, posture(STAND, { hips: [0.03, -0.27, -0.06], lean: [0.05, 0, -0.02], belly: [-0.04, 0, 0], chest: [0.26, 0.06, 0], head: [0.66, 0.1, 0], ...FEELS, handL: [0.72, 1.56, 1.35], box: [0.05, 0] })],
  // Then it looks at him, once.
  [2.6, posture(STAND, { hips: [0, -0.3, -0.08], lean: [0.02, 0, 0.02], belly: [-0.04, 0, 0], chest: [0.12, 0, 0.03], head: [-0.05, 0, 0.12], ...FEELS, handL: [1.1, 1.05, 0.8], box: [0, 0.03] })],
  // Its knees go, one after the other, and the iron comes down over them.
  [2.94, posture(KNEEL, { hips: [-0.05, -0.5, -0.12], chest: [0.05, 0, 0.1], head: [0.1, 0, 0.2], hold: [BLADE], handL: [1.5, 0.9, 0.3], grip: [-1.45, 1.35, 0.7], tip: [-1.9, 0.05, 1.3], box: [0.2, 0.1] })],
  [3.3, posture(KNEEL, { hips: [0, -0.62, -0.06], lean: [0.16, 0, 0], chest: [0.42, 0, 0.02], head: [0.62, 0, 0.05], footL: [0.04, -0.5, 0.1, 1.15], hold: [BLADE], handL: [1.25, 0.62, 0.7], grip: [-1.3, 1.2, 0.8], tip: [-1.8, 0.05, 1.5], box: [0.34, 0.1], neck: [0.04] })],
  [3.5, posture(KNEEL, { hips: [0, -0.6, -0.05], lean: [0.16, 0, 0], chest: [0.36, 0, 0.02], head: [0.54, 0, 0.05], footL: [0.04, -0.5, 0.1, 1.15], hold: [BLADE], handL: [1.25, 0.62, 0.7], grip: [-1.3, 1.17, 0.8], tip: [-1.83, 0.05, 1.5], box: [0.1, 0.1], neck: [0.02] })],
  [DEAD, posture(KNEEL, { hips: [0, -0.66, -0.04], lean: [0.2, 0, 0], belly: [0.05, 0, 0], chest: [0.56, 0, 0.02], head: [0.78, 0, 0.08], footL: [0.04, -0.5, 0.1, 1.15], hold: [BLADE], handL: [1.22, 0.55, 0.75], grip: [-1.3, 1.15, 0.8], tip: [-1.85, 0.05, 1.5], neck: [-0.06] })],
];

/** When the fire catches in its entrance, and when the shovel comes down. */
export const [LIT, STAMPS] = [1.62, 2.62];
/** A cold boiler comes up out of the coal; then the fire in it takes. */
const FOLDED: Partial<Posture> = { handL: [1.0, 1.55, 0.72], fistL: [-0.3, 0, 0.6], elbowL: [2.2, 1.6, -0.8], grip: [-1.15, 1.75, 0.7], tip: [-1.2, 0.2, 0.75], ground: [0, 0] };
/** Its fist breaks through the coal and finds the ground, and it hauls itself up on it. */
const HAULS: Partial<Posture> = { ...FOLDED, handL: [1.42, 0.5, 0.95], fistL: [0, 0, 0], elbowL: [2.6, 1.7, 0.2], ground: [1, 0], neck: [0.42] };
const under = (y: number): Pick<Posture, "footL" | "footR"> => ({ footL: [0, 0, y, 0], footR: [0, 0, y, 0] });
const RISE: Keys = [
  [0, posture(STAND, { hips: [0, -3.6, 0], lean: [0, 0, 0], chest: [0, 0, 0], ...HAULS, handL: [1.15, -1.2, 0.2], ...under(-3.4) })],
  // The chimney first. It coughs.
  [0.24, posture(STAND, { hips: [0, -2.86, 0], lean: [0, 0, 0], chest: [0, 0, 0], ...HAULS, handL: [1.15, -0.5, 0.25], ...under(-2.8) })],
  [0.36, posture(STAND, { hips: [0, -2.94, 0], lean: [0, 0, 0], chest: [0, 0, 0], ...HAULS, handL: [1.2, -0.2, 0.3], ...under(-2.8) })],
  [0.5, posture(STAND, { hips: [0.02, -2.72, 0], lean: [0, 0, -0.04], chest: [0, 0, 0], ...HAULS, handL: [1.3, 1.25, 0.5], fistL: [-0.4, 0, 0], ...under(-2.7) })],
  [0.64, posture(STAND, { hips: [0.05, -2.76, 0.02], lean: [0.05, 0, -0.06], chest: [0.04, 0, 0], ...HAULS, ...under(-2.7) })],
  // It heaves, and has to heave again.
  [0.9, posture(STAND, { hips: [0.12, -1.5, 0.1], lean: [0.16, 0, -0.14], chest: [0.12, 0, -0.04], ...HAULS, ...under(-1.4), box: [0.1, 0.1] })],
  [1.02, posture(STAND, { hips: [0.12, -1.62, 0.1], lean: [0.18, 0, -0.12], chest: [0.16, 0, -0.04], ...HAULS, ...under(-1.4), box: [-0.05, -0.05] })],
  [1.3, posture(STAND, { hips: [0.02, 0.04, 0.02], lean: [0.02, 0, 0.02], chest: [0, 0, 0], ...HAULS, ground: [0.2, 0], handL: [1.45, 1.1, 0.7], ...under(0.12), box: [-0.1, 0] })],
  [1.44, posture(STAND, { hips: [0, -0.26, 0], lean: [0.05, 0, 0], chest: [0.2, 0, 0], ...HAULS, ground: [0, 0], handL: [1.4, 0.95, 0.4], elbowL: [2.3, 1.6, -0.8], ...under(0), box: [0.2, 0] })],
  // There it stands, cold, without a head.
  [1.66, posture(STAND, { hips: [0, -0.14, 0], chest: [0.12, 0, 0], ...FOLDED, neck: [0.42], ...under(0) })],
  // The fire is lit: it shakes from below, and the head comes up.
  [1.8, posture(STAND, { hips: [0, -0.24, 0], chest: [0.28, 0, 0], head: [0.4, 0, 0], ...FOLDED, neck: [0.36], ...under(0), swell: [1.06] })],
  [2.04, posture(STAND, { hips: [0, -0.06, 0], chest: [-0.1, 0, 0], head: [-0.15, 0, 0], ...FOLDED, neck: [-0.04], ...under(0), box: [-0.1, 0] })],
  // The shovel goes up, and comes down.
  [2.4, posture(STAND, { hips: [-0.08, -0.05, -0.08], lean: [-0.05, 0, 0], belly: [-0.06, 0, 0], chest: [-0.18, -0.1, -0.06], head: [0.1, 0, 0], handL: [2.0, 1.7, 0.2], elbowL: [2.4, 1.8, -0.8], grip: [-1.5, 2.75, 0.6], tip: [-1.55, 1.12, 0.75], ground: [0, 0], footL: [0.08, 0.06, 0, 0], footR: [0.08, 0.02, 0.24, 0.1], box: [-0.05, 0] })],
  [2.5, posture(STAND, { hips: [-0.08, -0.04, -0.1], lean: [-0.06, 0, 0], belly: [-0.07, 0, 0], chest: [-0.2, -0.1, -0.06], head: [0.12, 0, 0], handL: [2.05, 1.75, 0.2], elbowL: [2.4, 1.8, -0.8], grip: [-1.5, 2.82, 0.6], tip: [-1.55, 1.19, 0.75], ground: [0, 0.2], footL: [0.08, 0.06, 0, 0], footR: [0.08, 0.02, 0.27, 0.1], box: [-0.05, 0] })],
  [STAMPS, posture(STAND, { hips: [0, -0.32, 0.08], lean: [0.08, 0, 0], belly: [0.05, 0, 0], chest: [0.28, 0.1, 0], head: [-0.25, 0, 0], handL: [2.1, 1.5, 0.4], elbowL: [2.6, 1.7, -0.4], tip: [-1.5, 0.0, 0.8], footL: [0.12, 0.12, 0, 0], footR: [0.12, -0.05, 0, 0], box: [0.3, 0] })],
  // It roars at him, belly open.
  [2.82, posture(STAND, { hips: [0, -0.18, 0.02], belly: [-0.08, 0, 0], chest: [-0.16, 0, 0], head: [-0.34, 0, 0], handL: [2.1, 1.75, 0.4], elbowL: [2.6, 1.7, -0.4], footL: [0.12, 0.12, 0, 0], footR: [0.12, -0.05, 0, 0], neck: [-0.05], box: [-0.12, 0] })],
  [TIMES.rise, STAND],
];

// ---------- What it is in all the time ----------

const round = (v: number): number => v - Math.floor(v);
export interface Gait {
  /** Metres to one round of both feet, the share of it that each is down, where it lands and how high it goes. */
  stride: number;
  down: number;
  lands: number;
  high: number;
  off: number;
  heel: number;
}
export const WALK: Gait = { stride: STRIDE, down: 0.6, lands: 0.52, high: 0.15, off: 0.42, heel: -0.16 };
const RUN: Gait = { stride: 2.5, down: 0.38, lands: 0.5, high: 0.26, off: 0.6, heel: 0.1 };
/** One foot in its round, 0 as it lands: ahead, up and roll. On the ground it goes back as fast as the body goes on. */
function step({ stride, down, lands, high, off, heel }: Gait, k: number): readonly [number, number, number] {
  const back = lands - stride * down;
  if (k < down) {
    const on = k / down;
    return [lands - stride * k, 0, on < 0.5 ? heel * (1 - smooth(0, 0.16, on)) : off * smooth(0.55, 1, on)];
  }
  const s = (k - down) / (1 - down);
  const pull = stride * (1 - down) * 0.35;
  const ahead = lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s));
  // Up slowly, down hard: it stamps.
  return [ahead, high * Math.sin(Math.PI * s ** 1.35), s < 0.5 ? off * (1 - smooth(0, 0.5, s)) : heel * smooth(0.55, 1, s)];
}

/** With its second mark it no longer carries the shovel: the blade drags behind it. */
const DRAGS: Pick<Posture, "grip" | "tip" | "pan" | "hold" | "elbowR"> = { grip: [-1.52, 1.12, 0.12], tip: [-1.86, 0.03, -1.42], pan: [0.1, 1, -0.4], hold: [1.92], elbowR: [-2.2, 1.7, -1.2] };
/** What its marks do to it, whatever it is at: it bows, its head stays up between its shoulders, and the box hangs askew. */
function weathered(p: Posture, worn: number, time: number, much: number): Posture {
  if (worn <= 0) return p;
  const [bent, heaves] = [worn * much, 0.03 * worn * much * Math.sin(time * (2.6 + worn))];
  return posture(p, {
    hips: [p.hips[0], p.hips[1] - 0.035 * bent, p.hips[2]], chest: [p.chest[0] + 0.07 * bent + heaves, p.chest[1], p.chest[2] + 0.035 * bent], head: [p.head[0] - 0.07 * bent - heaves, p.head[1], p.head[2]],
    box: [p.box[0], p.box[1] + 0.085 * worn], swell: [p.swell[0] * (1 + 0.4 * heaves)], neck: [p.neck[0] + 0.015 * bent],
  });
}
function walking(moment: Moment, worn: number): Posture {
  const phase = round(moment.way / WALK.stride + moment.seed * 0.37);
  const { ahead, left } = moment.speed;
  const fast = Math.hypot(ahead, left);
  const [dz, dx] = fast > 0.05 ? [Math.abs(ahead) / fast, left / fast] : [1, 0];
  const foot = (way: number, k: number): Posture["footL"] => {
    const [on, up, roll] = step(WALK, round(k));
    return [0.03 + on * dx * way, on * dz, up, roll * dz];
  };
  // It sinks on the foot that lands, and heaves itself over it: the weight rocks from side to side.
  const landed = (k: number): number => Math.exp(-round(k) * 9) * (1 - Math.exp(-round(k) * 60));
  const thud = landed(phase) + landed(phase + 0.5);
  const [side, swing] = [Math.sin((phase + 0.04) * TAU), Math.cos((phase - 0.05) * TAU)];
  // The shovel walks with it like a stick, together with the left foot.
  const [on, up] = step({ ...WALK, lands: 0.45, high: 0.2 }, round(phase + 0.02));
  const tip: Three = [-1.55, up * 1.2 + 0.01, 0.78 + on];
  const gripAhead = 0.74 + on * 0.42;
  const grip: Three = [-1.42, tip[1] + Math.sqrt(Math.max(0.5, BLADE ** 2 - (tip[2] - gripAhead) ** 2 - 0.017)), gripAhead];
  const [angry, lame] = [smooth(0, 1, worn), smooth(1, 2, worn)];
  // Lame on its right foot: it falls onto it, and the shoulder after it.
  const limp = lame * landed(phase + 0.5);
  const p = posture(STAND, {
    footL: foot(1, phase), footR: foot(-1, phase + 0.5),
    hips: [0.1 * side - 0.05 * limp, -0.17 - 0.09 * thud + 0.02 * Math.cos(phase * 2 * TAU) - 0.1 * limp, 0.02], lean: [0.07 + 0.04 * angry, -0.16 * swing, 0.055 * side + 0.1 * limp], belly: [0.02 + 0.03 * thud, 0, -0.02 * side],
    chest: [0.1 + 0.05 * thud + 0.06 * limp, (0.26 + 0.1 * angry) * swing, -0.05 * side + 0.06 * limp], head: [-0.06 - 0.05 * thud, -(0.12 + 0.05 * angry) * swing, -0.03 * side - 0.08 * limp],
    // After the first mark the fist is up, and swings like a hammer.
    grip, tip, handL: [1.44 + 0.2 * angry, 0.95 + 0.06 * Math.abs(swing) + 0.3 * angry, 0.14 + 0.2 * angry - (0.42 + 0.12 * angry) * swing], fistL: [-0.12 + 0.1 * swing - 0.35 * angry, 0, 0], elbowL: [2.2 + 0.3 * angry, 1.6, -1.6], box: [0.08 * thud, -0.05 * Math.sin((phase - 0.06) * TAU)], neck: [0.03 * thud],
  });
  if (lame <= 0) return p;
  const sways = 0.12 * swing;
  return mixed(p, posture(p, { ...DRAGS, grip: [DRAGS.grip[0], DRAGS.grip[1], DRAGS.grip[2] + sways], tip: [DRAGS.tip[0] + 0.1 * side, DRAGS.tip[1], DRAGS.tip[2] + sways] }), lame);
}

function rushing(p: Posture, t: number): Posture {
  const { goes, sticks } = TIMES.rush;
  const on = smooth(goes, goes + 0.1, t) * (1 - smooth(sticks - 0.1, sticks, t));
  if (on <= 0) return p;
  const phase = round((rushedBy(t) + 1.0) / RUN.stride);
  const foot = (old: Posture["footL"], k: number): Posture["footL"] => {
    const [ahead, up, roll] = step(RUN, round(k));
    return [0.08, lerp(old[1], ahead, on), lerp(old[2], up, on), lerp(old[3], roll, on)];
  };
  const [bob, side] = [Math.cos((phase * 2 - 0.2) * TAU), Math.sin(phase * TAU)];
  return posture(p, {
    footL: foot(p.footL, phase), footR: foot(p.footR, phase + 0.5),
    hips: [p.hips[0] + 0.06 * side * on, p.hips[1] - 0.05 * bob * on, p.hips[2]], lean: [p.lean[0], p.lean[1], 0.06 * side * on], chest: [p.chest[0] + 0.04 * bob * on, 0.1 * side * on, -0.05 * side * on],
    // The blade chatters over the ground.
    tip: [p.tip[0], p.tip[1] + 0.03 * Math.abs(Math.sin(t * 47)) * on, p.tip[2]], box: [0.12 * bob * on, 0.08 * side * on],
  });
}

const STAMP: Gait = { stride: 2.3, down: 0.5, lands: 0.55, high: 0.24, off: 0.5, heel: -0.14 };
/** Up to him with its arms before its chest, rocking, as far as it has to go; the shovel goes along. */
function stamping(p: Posture, t: number, { way, speed }: Moment): Posture {
  const on = smooth(0.1, 0.24, t) * (1 - smooth(TIMES.steam.stands - 0.12, TIMES.steam.stands + 0.04, t)) * Math.min(1, speed.ahead / 1.2);
  if (on <= 0) return p;
  const phase = round(way / STAMP.stride);
  const foot = (old: Posture["footL"], k: number): Posture["footL"] => {
    const [ahead, up, roll] = step(STAMP, round(k));
    return [old[0], lerp(old[1], ahead, on), lerp(old[2], up, on), lerp(old[3], roll, on)];
  };
  const [bob, side] = [Math.cos((phase * 2 - 0.1) * TAU), Math.sin((phase + 0.04) * TAU)];
  return posture(p, {
    footL: foot(p.footL, phase), footR: foot(p.footR, phase + 0.5),
    hips: [p.hips[0] + 0.1 * side * on, p.hips[1] - (0.1 + 0.06 * bob) * on, p.hips[2] + 0.06 * on], lean: [p.lean[0] + 0.12 * on, p.lean[1], 0.08 * side * on], chest: [p.chest[0] + 0.1 * on, p.chest[1], -0.06 * side * on],
    tip: [p.tip[0], p.tip[1] + 0.3 * on, p.tip[2]], grip: [p.grip[0], p.grip[1] + 0.3 * on, p.grip[2]], box: [0.14 * bob * on, -0.1 * side * on],
  });
}

/** It breathes like bellows; and once in a round the door creaks open by itself, and it knocks it shut with its fist. */
const IDLE = 5.4;
const HABIT = [3.1, 3.9, 4.06, 4.9] as const;
/** How often it has knocked the door shut by a moment of the dream. */
export const knocksAt = (t: number, seed: number): number => Math.floor((t + seed * 1.37 + IDLE - HABIT[2]) / IDLE);
function standingStill(t: number, seed: number): { p: Posture; door: number } {
  const at = (t + seed * 1.37) % IDLE;
  const k = (at / IDLE) * 2 * TAU;
  const [air, late] = [Math.sin(k + 0.4 * Math.sin(k)), Math.sin(k - 0.6 + 0.4 * Math.sin(k - 0.6))];
  const shift = Math.sin((at / IDLE) * TAU - 0.4);
  const [starts, raised, hits, ends] = HABIT;
  const knock = through([[starts, 0], [raised, 0.55], [hits, 1], [hits + 0.12, 0.86], [ends, 0]], at);
  const jolt = at > hits ? Math.exp(-(at - hits) * 7) * Math.sin((at - hits) * 30) : 0;
  const looks = smooth(starts - 0.2, starts + 0.3, at) * (1 - smooth(hits + 0.1, ends, at));
  const hand: Three = [lerp(1.4 + 0.02 * late, lerp(1.35, 0.72, smooth(raised, hits, at)), Math.min(1, knock * 1.6)), 0.88 + 0.04 * late + 0.62 * Math.min(1, knock * 1.5), 0.14 + 0.98 * Math.min(1, knock * 1.3)];
  return {
    door: AJAR + 0.42 * smooth(1.7, 3.3, at) * (1 - smooth(hits - 0.03, hits + 0.02, at)) - (AJAR - 0.03) * (at > hits ? Math.exp(-(at - hits) * 2.2) : 0),
    p: posture(STAND, {
      hips: [0.05 * shift, -0.1 + 0.014 * air - 0.03 * looks, 0], lean: [0.02, 0, 0.018 * shift], belly: [0.01 * air, 0, 0], chest: [0.08 - 0.05 * air + 0.16 * looks + 0.05 * jolt, 0.03 * shift - 0.14 * knock, -0.02 * shift],
      head: [0.02 + 0.03 * late + 0.34 * looks, 0.22 * Math.sin((at / IDLE) * TAU * 2 + 0.5) * (1 - looks), 0], swell: [1 + 0.008 * air], handL: hand, fistL: [-0.05 * late, 0, 0.5 * knock], elbowL: [2.3, 1.6, lerp(-1.6, 0, knock)],
      grip: [-1.41 + 0.02 * shift, 1.6 + 0.015 * air, 0.72], box: [0.12 * jolt, 0.02 * late],
    }),
  };
}

// ---------- Everything together ----------

export const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: IDLE, loops: true },
  walk: { seconds: WALK.stride / 1.5, loops: true },
  rise: { seconds: TIMES.rise, loops: false, keys: RISE },
  stagger: { seconds: TIMES.stagger, loops: false, keys: STAGGER },
  death: { seconds: DEAD, loops: false, keys: DEATH },
  boils: { seconds: TIMES.boils.seconds, loops: false, keys: BOILS },
  shovel: { seconds: TIMES.shovel.seconds, loops: false, keys: SHOVEL },
  coals: { seconds: TIMES.coals.seconds, loops: false, keys: COALS },
  slam: { seconds: TIMES.slam.seconds, loops: false, keys: SLAM },
  // It is "rush" until the shovel sticks; then he is on one of its sides.
  rush: { seconds: TIMES.rush.seconds, loops: false, keys: RUSH_LEFT },
  "rush-left": { seconds: TIMES.rush.seconds, loops: false, keys: RUSH_LEFT },
  "rush-right": { seconds: TIMES.rush.seconds, loops: false, keys: RUSH_RIGHT },
  steam: { seconds: TIMES.steam.seconds, loops: false, keys: STEAM },
  "blaze-left": { seconds: TIMES.blaze.seconds, loops: false, keys: BLAZE },
  "blaze-right": { seconds: TIMES.blaze.seconds, loops: false, keys: BLAZE },
  backdraft: { seconds: TIMES.backdraft.seconds, loops: false, keys: BACKDRAFT },
};

/** How far a coal is from the box to the blade, one after the other, and gone once they are thrown. */
function coalsAt(t: number): Extra["coals"] {
  const { throws, seconds } = TIMES.coals;
  return [0, 1, 2, 3, 4].map((i) => {
    if (t >= throws) return [0, smooth(seconds - 0.5, seconds - 0.1, t)] as const;
    return [Math.max(0, Math.min(1, (t - 0.5 - i * 0.045) / 0.2)), 1] as const;
  });
}
/** The seconds at which it hits something so hard that all that is loose on it jumps, and how hard. */
const JOLTS: Readonly<Record<string, readonly (readonly [second: number, much: number])[]>> = {
  boils: [[TIMES.boils.bursts, 1.3], [1.5, 0.5]], rise: [[1.42, 0.7], [STAMPS, 1]], stagger: [[0.68, 1.2], [2.22, 0.7]], death: [[BLOWS, 1.7], [2.92, 0.7], [3.28, 0.8]], shovel: [[1.86, 0.6]], slam: [[TIMES.slam.lands, 1.4]],
  rush: [[0.46, 0.4], [TIMES.rush.sticks, 1.3], [TIMES.rush.free, 0.6]], steam: [[TIMES.steam.blasts, 0.8]], blaze: [[0.76, 0.6]],
  backdraft: [[0.26, 0.5], [TIMES.backdraft.blasts, 1.4]],
};
/** For each loose coal how high it hops, and how the steam flaps rattle. */
function loosened(act: string, t: number): { hop: readonly number[]; rattle: number } {
  const list = JOLTS[act.replace(/-.*/, "")] ?? [];
  const since = (second: number): number => Math.max(0, t - second);
  return {
    hop: [0, 1, 2, 3, 4].map((i) => Math.max(0, ...list.map(([second, much]) => (2.1 + 0.9 * Math.sin(i * 2.3)) * much * since(second) - 5.5 * since(second) ** 2))),
    rattle: list.reduce((sum, [second, much]) => sum + (t > second ? 0.7 * much * Math.exp(-since(second) * 6) * Math.abs(Math.sin(since(second) * 26)) : 0), 0),
  };
}
/** Trembling, for what is about to burst. */
const shake = (time: number, much: number): Three => [Math.sin(time * 61) * much, Math.sin(time * 73 + 1) * much, Math.sin(time * 53 + 2) * much];

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const extra: { -readonly [K in keyof Extra]: Extra[K] } = { twist: twistAt(act, t), door: doorAt(act, t), valve: 0, fire: 0.75, time: time + seed };
  const worn = wornAt(act, t, moment);
  const hangs = lerp(HANGS[Math.floor(worn)]!, HANGS[Math.ceil(worn)]!, worn % 1);
  extra.worn = worn;
  let p: Posture;
  let tremble = 0;
  if (act === "walk") {
    p = walking(moment, worn);
    extra.door = AJAR + hangs + 0.025 + (0.075 + 0.03 * worn) * Math.sin((moment.way / WALK.stride) * 2 * TAU);
  } else if (act === "idle" || !ACTS[act]?.keys) {
    const still = standingStill(t, seed);
    [p, extra.door] = [still.p, still.door + hangs];
    if (worn > 1) p = mixed(p, posture(p, DRAGS), worn - 1);
  } else {
    const { keys, seconds } = ACTS[act]!;
    p = between(keys!, t);
    // It takes the shovel from behind it, and lets it fall back there.
    if (worn > 1 && act !== "death") p = mixed(p, posture(p, DRAGS), (worn - 1) * ((act === "boils" || act === "stagger" ? 0 : 1 - smooth(0, 0.3, t)) + smooth(seconds - 0.3, seconds, t)));
  }

  // Whatever opens the door feeds the fire.
  extra.fire = 0.72 + 0.4 * Math.min(1.4, extra.door / 1.5);
  switch (act) {
    case "shovel":
      p = sweeping(p, t);
      break;
    case "coals":
      extra.coals = coalsAt(t);
      break;
    case "slam":
      p = hammering(p, t);
      tremble = 0.012 * smooth(0.7, 1.0, t) * (1 - smooth(1.0, 1.05, t));
      break;
    case "rush": case "rush-left": case "rush-right":
      p = rushing(p, t);
      extra.digs = t > TIMES.rush.sticks && t < TIMES.rush.free;
      extra.looks = act !== "rush" && t > TIMES.rush.sticks;
      if (act === "rush-right") {
        // It shakes as it is pulled at.
        const tug = 0.05 * Math.sin(time * 40) * (smooth(2.66, 2.78, t) * (1 - smooth(2.82, 2.95, t)) + smooth(3.2, 3.32, t) * (1 - smooth(3.38, 3.5, t)) + smooth(3.9, 4.15, t) * (1 - smooth(4.3, 4.4, t)));
        extra.planted = { grip: [BITTEN.grip[0] + tug, BITTEN.grip[1], BITTEN.grip[2]], tip: BITTEN.tip, share: smooth(2.24, 2.36, t) * (1 - smooth(TIMES.rush.free, TIMES.rush.free + 0.22, t)) };
      }
      tremble = 0.012 * smooth(0.6, 0.95, t) * (1 - smooth(1, 1.1, t)) + 0.01 * (smooth(2.64, 2.76, t) * (1 - smooth(2.82, 2.95, t)) + smooth(3.15, 3.32, t) * (1 - smooth(3.38, 3.5, t)) + smooth(3.8, 4.15, t) * (1 - smooth(4.3, 4.4, t)));
      break;
    case "steam": {
      const { blasts, ends } = TIMES.steam;
      p = stamping(p, t, moment);
      tremble = 0.022 * smooth(0.4, blasts, t) * (t < blasts ? 1 : 0) + 0.012 * smooth(blasts, blasts + 0.1, t) * (1 - smooth(ends - 0.3, ends, t));
      extra.valve = t < blasts ? 0.12 * smooth(0.4, blasts, t) * (1 + Math.sin(time * 58)) : 1.5 * smooth(blasts, blasts + 0.06, t) * (1 - smooth(ends, ends + 0.4, t)) + 0.12 * Math.sin(time * 47) * (t < ends ? 1 : 0);
      extra.fire *= t < blasts ? 1 : 0.8;
      break;
    }
    case "blaze-left": case "blaze-right": {
      const { burns, ends } = TIMES.blaze;
      extra.onDoor = smooth(0.24, 0.4, t) * (1 - smooth(0.72, 0.86, t));
      const burning = smooth(burns - 0.1, burns, t) * (1 - smooth(ends, ends + 0.15, t));
      tremble = 0.01 * burning + 0.008 * smooth(0.95, burns, t) * (1 - burning);
      extra.fire = lerp(extra.fire * (1 - 0.45 * smooth(0.95, 1.2, t) * (1 - burning)), 1.75, burning) * (t > ends ? 0.75 : 1);
      break;
    }
    case "backdraft": {
      const { blasts, ends } = TIMES.backdraft;
      const draws = smooth(0.3, 0.8, t) * (1 - smooth(blasts - 0.04, blasts, t));
      // The fire goes small while the wind goes in, and then there is nothing but fire.
      extra.fire = lerp(extra.fire * (1 - 0.6 * draws), 1.9, smooth(blasts - 0.02, blasts + 0.05, t) * (1 - smooth(ends - 0.1, ends + 0.2, t))) * (t > ends ? 0.8 : 1);
      tremble = 0.022 * draws * smooth(0.6, blasts, t) + 0.014 * smooth(blasts, blasts + 0.05, t) * (1 - smooth(ends, ends + 0.1, t));
      extra.valve = 0.14 * draws * (1 + Math.sin(time * 58));
      break;
    }
    case "rise":
      extra.buried = t < 1.36;
      extra.fire = t < LIT ? 0.05 : lerp(1.6, 0.8, smooth(LIT + 0.1, LIT + 0.6, t)) * smooth(LIT - 0.02, LIT + 0.08, t) + 0.75 * smooth(STAMPS - 0.05, STAMPS + 0.06, t) * (1 - smooth(2.86, 3.1, t));
      tremble = 0.02 * (1 - smooth(1.1, 1.3, t)) + 0.022 * smooth(LIT - 0.06, LIT + 0.04, t) * (1 - smooth(LIT + 0.2, LIT + 0.4, t)) + 0.012 * smooth(STAMPS, STAMPS + 0.1, t) * (1 - smooth(2.9, 3.1, t));
      break;
    case "boils": {
      const { bursts } = TIMES.boils;
      extra.fire = through([[0, 0.7], [bursts - 0.05, 1.1], [bursts + 0.08, 2], [1.4, 1.4], [1.9, 0.8]], t);
      tremble = 0.03 * smooth(0.1, bursts, t) * (1 - smooth(bursts, bursts + 0.08, t)) + 0.012 * smooth(bursts + 0.1, bursts + 0.2, t) * (1 - smooth(1.3, 1.5, t));
      extra.valve = 0.25 * smooth(0.2, bursts, t) * Math.abs(Math.sin(time * 58)) * (t < bursts ? 1 : 0);
      break;
    }
    case "death":
      extra.fire = through([[0, 0.8], [BLOWS - 0.06, 1.5], [BLOWS + 0.08, 2.3], [1.7, 0.9], [2.6, 0.55], [3.1, 0.6], [3.35, 0.02]], t);
      tremble = 0.03 * smooth(0.4, BLOWS - 0.06, t) * (1 - smooth(BLOWS, BLOWS + 0.08, t));
      extra.valve = 0.5 * smooth(0.6, 1.2, t) + 0.2 * Math.sin(time * 40) * (1 - smooth(1.2, 1.8, t));
      extra.torn = Math.max(0, t - BLOWS);
      // The chimney comes over last.
      extra.nods = 0.7 * smooth(3.26, 3.5, t) - 0.12 * smooth(3.5, 3.62, t) + 0.06 * smooth(3.62, 3.75, t);
      break;
    default:
  }
  p = weathered(p, worn, time, act === "walk" || act === "idle" ? 1 : act === "death" ? 0 : 0.5);
  const { hop, rattle } = loosened(act, t);
  extra.hop = hop;
  extra.valve += rattle;
  if (tremble > 0) {
    const [x, y, z] = shake(time, tremble);
    p = posture(p, { belly: [p.belly[0] + x, p.belly[1], p.belly[2] + z], chest: [p.chest[0] - x * 0.6, p.chest[1] + y, p.chest[2] - z * 0.5], head: [p.head[0] + y * 1.5, p.head[1], p.head[2] + x], box: [p.box[0] + z * 2, p.box[1] + x * 2] });
  }
  take(rig, p, extra);
}

/** Amber as bright as the door is open; ember while something is about to hurt. */
export function glow(act: string, t: number, moment: Moment): Glow {
  const flicker = 0.08 * Math.sin(moment.time * 13 + moment.seed) + 0.05 * Math.sin(moment.time * 29);
  const door = act === "idle" ? standingStill(t, moment.seed).door : doorAt(act, t);
  let weak = 1.15 + 0.25 * Math.min(1, door / 1.6) + flicker;
  const worn = wornAt(act, t, moment);
  // The hotter it is, the brighter its eyes, its coals and its cracks.
  let threat = 0.8 + 0.22 * worn + flicker * (1 + worn);
  const warns: Readonly<Record<string, number>> = { shovel: TIMES.shovel.sweep, coals: TIMES.coals.throws, slam: TIMES.slam.lands, rush: TIMES.rush.goes, "rush-left": TIMES.rush.goes, "rush-right": TIMES.rush.goes, steam: TIMES.steam.blasts, "blaze-left": TIMES.blaze.burns, "blaze-right": TIMES.blaze.burns, backdraft: TIMES.backdraft.blasts };
  const warn = warns[act];
  if (warn !== undefined) threat = 0.9 + 0.15 * worn + 0.9 * smooth(0, warn * 0.6, t) * (1 - smooth(warn + 0.2, warn + 0.7, t)) + flicker * 1.6;
  if (act.startsWith("blaze") && t > TIMES.blaze.burns && t < TIMES.blaze.ends) weak += 0.35;
  if (act === "stagger") threat = 0.45 + flicker;
  if (act === "rise") {
    weak = t < LIT ? 0.03 : weak + 0.6 * (1 - smooth(LIT + 0.05, LIT + 0.5, t));
    threat = t < LIT + 0.1 ? 0.12 : 0.12 + 1.5 * smooth(LIT + 0.1, LIT + 0.3, t) * (1 - 0.45 * smooth(2.7, 3.1, t));
  }
  if (act === "death") {
    weak = through([[0, 1.2], [BLOWS - 0.06, 1.7], [BLOWS + 0.08, 2.2], [1.8, 1.3], [2.6, 0.9], [3.1, 1], [3.4, 0.04]], t) + flicker * (1 - smooth(3, 3.4, t));
    // The eyes go last.
    threat = through([[0, 1.2], [BLOWS + 0.08, 1.9], [2, 0.9], [2.6, 1.3], [3.3, 0.6], [3.62, 0.03]], t);
  }
  return { weak, threat, gone: act === "death" ? smooth(3.45, DEAD, t) : 0 };
}
