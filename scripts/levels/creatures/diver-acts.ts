// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { Vector3 } from "three";
import { diver } from "../../../src/levels/foes/diver";
import { DIVER, tug } from "../../../src/levels/foes/diver-hook";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { between, hangs, type Keys, mixed, plus, posture, type Posture, STAND, type Swung, take } from "./diver-rig";
import { drift, ease, flow, swing } from "./motion";

/** How the Diver moves. Eighty kilos of lead and brass: everything begins in his hips, nothing stops at once, and only the hook is quick. */

const { swing: SWING, throw: THROW, haul: HAUL, stuck: STUCK, reel: REEL, fist: FIST } = DIVER;
const TAU = Math.PI * 2;

export const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 6, loops: true }, walk: { seconds: 0.82, loops: true }, dazzled: { seconds: 2, loops: true },
  rise: { seconds: diver.tune.rise, loops: false }, windup: { seconds: SWING.lasts, loops: false }, throw: { seconds: THROW.leaves + THROW.rope / THROW.speed, loops: false },
  haul: { seconds: HAUL.most, loops: false }, stuck: { seconds: STUCK.lasts, loops: false }, reel: { seconds: REEL.lasts, loops: false },
  raise: { seconds: FIST.raise, loops: false }, fist: { seconds: FIST.lasts, loops: false }, rest: { seconds: DIVER.rests, loops: false },
  broken: { seconds: DIVER.broken, loops: false }, stagger: { seconds: diver.tune.stagger, loops: false }, death: { seconds: 1.5, loops: false },
};
/** What the body must know beside its act: whether the hook is out of his hand, and whether his fist is for somebody whom he has hauled in. */
export interface Told { out: boolean; holds: boolean }
export const toldOf = ({ own, act, t }: Pick<Moment, "own" | "act" | "t">): Told => (own as Told | undefined) ?? {
  out: (act === "throw" && t >= THROW.leaves) || act === "haul" || act === "stuck" || (act === "reel" && t < REEL.home) || act === "raise" || (act === "broken" && t < REEL.home), holds: act === "raise" || act === "fist",
};

// ---------- Postures ----------

/** Feet apart, one before the other, as one stands who has to pull. */
const SET = { footL: [0.03, 0.2, 0, 0, 0.1], footR: [0.05, -0.2, 0, 0, 0.3] } as const;
const FAR = { L: [0.14, 1.24, 0.5], R: [-0.14, 1.24, 0.5] } as const;
const NEAR = { L: [0.33, 1.06, 0.27], R: [-0.33, 1.06, 0.27] } as const;
const PULLS = { elbowL: [1.2, 0.7, -0.4], elbowR: [-1.2, 0.7, -0.4], palmL: [-0.3, 0, 0.3], palmR: [-0.3, 0, -0.3], fist: [0.8] } as const;

const ALOFT = posture(STAND, {
  ...SET, hips: [0.03, -0.06, 0], lean: [-0.03, 0, -0.05], chest: [-0.05, -0.08, -0.13], head: [0.03, 0.06, 0.1],
  handR: [-0.52, 1.86, 0.06], elbowR: [-1.3, 1.5, -0.3], shrug: [0, 0.08], handL: [0.8, 1.16, 0.16], elbowL: [1.1, 0.9, -0.5], palmL: [0, 0, 0.5],
});
const COCKED = posture(ALOFT, { hips: [0, -0.1, -0.09], lean: [-0.07, -0.1, -0.04], chest: [-0.1, -0.3, -0.12], head: [0.08, 0.12, 0.08], handR: [-0.62, 1.82, -0.14], handL: [0.62, 1.4, 0.34] });
/** His whole side comes round before the hook leaves his hand. */
const PASSES = posture(COCKED, { hips: [0, -0.1, 0], lean: [0.02, 0, -0.02], chest: [0.02, -0.04, -0.06], head: [0, 0, 0.03], handR: [-0.5, 1.86, 0.16] });
const LET_GO = posture(STAND, {
  ...SET, hips: [0, -0.1, 0.1], lean: [0.12, 0.1, 0], chest: [0.16, 0.24, 0.02], head: [-0.12, -0.12, 0], handR: [-0.24, 1.72, 0.46], elbowR: [-1.3, 1.4, 0], shrug: [0, 0.05], handL: [0.6, 1.02, -0.05], footR: [0.05, -0.2, 0, 0.35, 0.3],
});
const FOLLOWS = posture(LET_GO, { hips: [0, -0.14, 0.14], lean: [0.2, 0.12, 0], chest: [0.2, 0.3, 0], head: [-0.12, -0.12, 0], handR: [-0.12, 1.26, 0.52], elbowR: [-1.2, 0.9, 0], shrug: [0, 0], footR: [0.05, -0.2, 0, 0.5, 0.3], handL: [0.5, 1.1, 0.24] });
/** Both hands on the rope as it runs out. */
const PAYS = posture(STAND, { ...SET, ...PULLS, hips: [0, -0.09, 0.04], lean: [0.06, 0, 0], chest: [0.06, 0.06, 0], head: [-0.05, 0, 0], handL: [0.18, 1.2, 0.46], handR: [-0.24, 1.12, 0.38] });
const BRACED = posture(PAYS, { hips: [0, -0.13, -0.1], lean: [-0.13, 0, 0], chest: [-0.05, 0, 0], head: [0.1, 0, 0], handL: FAR.L, handR: NEAR.R });
const YANKS = posture(BRACED, { hips: [0, -0.2, -0.2], lean: [-0.28, 0, 0], chest: [-0.12, 0, 0], head: [0.12, 0, 0], handL: [0.24, 1.14, 0.4], handR: [-0.3, 1.08, 0.33] });
const SPENT = posture(BRACED, { hips: [0, -0.15, 0.02], lean: [0.08, 0.05, 0], chest: [0.1, 0.05, 0.03], head: [0.1, 0.05, 0], handL: [0.16, 1.2, 0.48], handR: [-0.2, 1.14, 0.44] });
const REELING = posture(STAND, { ...SET, footL: [0.05, -0.02, 0, 0, 0.2], footR: [0.05, -0.32, 0, 0, 0.35], hips: [0, -0.1, -0.24], lean: [-0.2, 0.1, 0.06], chest: [-0.16, 0.05, 0.04], head: [-0.1, 0, 0], handL: [0.62, 1.5, 0.3], handR: [-0.6, 1.42, 0.3] });

const AIMS = posture(STAND, {
  fist: [1], ...SET, hips: [-0.03, -0.08, -0.08], lean: [-0.07, 0.12, 0.04], chest: [-0.1, 0.2, 0.17], head: [0.12, -0.1, -0.12], handL: [0.7, 1.9, 0.08], elbowL: [1.4, 1.3, -0.2], palmL: [0.35, 0, 0], shrug: [0.12, 0],
});
const RAISED = posture(AIMS, { hips: [-0.03, -0.12, -0.13], lean: [-0.11, 0.14, 0.05], chest: [-0.15, 0.26, 0.2], handL: [0.68, 1.92, -0.02] });
const LANDS = posture(STAND, {
  fist: [1], footL: [0.02, 0.36, 0, 0, 0], footR: [0.04, -0.2, 0, 0.6, 0.2], hips: [0, -0.2, 0.2], lean: [0.24, -0.1, 0], chest: [0.26, -0.34, -0.06], head: [-0.12, 0.12, 0], handL: [0.12, 1.5, 0.55], elbowL: [1.2, 1.2, 0], palmL: [0.4, 0, 0], shrug: [0.02, 0], handR: [-0.6, 1.02, -0.2],
});
const SUNK = posture(LANDS, { hips: [0, -0.25, 0.22], lean: [0.34, -0.12, 0], chest: [0.3, -0.38, -0.08], head: [-0.05, 0.08, 0], handL: [0.16, 1.32, 0.54] });
const BENT = posture(STAND, { footL: [0.02, 0.3, 0, 0, 0], footR: [0.04, -0.12, 0, 0.1, 0.2], hips: [0, -0.17, 0.12], lean: [0.2, -0.04, 0], chest: [0.24, -0.08, 0], head: [0.06, 0, 0], handL: [0.46, 0.84, 0.28], handR: [-0.56, 0.9, 0.1] });

const REELS = posture(STAND, { hips: [0, -0.06, -0.12], lean: [-0.16, 0, 0], chest: [-0.24, 0.06, 0.05], head: [-0.12, 0, 0.06], footL: [0.04, -0.06, 0, -0.15, 0.15], footR: [0.04, -0.2, 0, 0, 0.25], handL: [0.72, 1.5, 0.22], handR: [-0.72, 1.36, 0.2] });
const KNEELS = posture(STAND, {
  hips: [0.02, -0.34, -0.04], lean: [0.16, 0, 0.02], chest: [0.14, 0.05, 0.02], head: [0.1, 0, 0.05], footL: [0.06, 0.2, 0, 0, 0.12], footR: [0.02, -0.4, 0.02, 1.1, 0.05],
  handL: [0.36, 0.86, 0.34], elbowL: [1.1, 1.1, -0.2], handR: [-0.64, 0.96, 0.06], palmR: [0, 0, -0.75],
});
const SHIELDS = posture(STAND, { hips: [0, -0.07, -0.05], lean: [-0.08, 0.05, 0], chest: [-0.08, 0.1, 0.04], head: [0.1, -0.05, 0], footL: [0.05, 0.05, 0, 0, 0.15], footR: [0.05, -0.12, 0, 0, 0.25], handL: [0.16, 1.72, 0.44], elbowL: [1.1, 1.3, 0.5], palmL: [0.2, 0.9, 0.5], shrug: [0.08, 0], handR: [-0.64, 0.98, -0.1] });

const KEYS: Readonly<Record<string, Keys>> = {
  // Lead first: he puts his feet, lets the hook down on its rope, and brings it round.
  windup: [[0, STAND], [0.17, posture(STAND, { hips: [-0.05, -0.08, -0.03], lean: [0.04, -0.06, 0.05], chest: [0.06, -0.12, 0.08], handR: [-0.62, 0.96, -0.12], footL: [0.02, 0.12, 0.05, -0.1, 0.05] })], [0.3, posture(ALOFT, { handR: [-0.72, 1.34, 0.1], hips: [-0.03, -0.09, 0], chest: [0, -0.1, -0.02] })], [0.46, ALOFT], [0.76, ALOFT], [0.94, COCKED], [1.0, COCKED], [SWING.lasts, PASSES]],
  throw: [[0, PASSES], [THROW.leaves, LET_GO], [0.3, FOLLOWS], [0.48, PAYS], [0.93, PAYS]],
  stuck: [[0, PAYS], [0.18, BRACED], [0.36, YANKS], [0.56, BRACED], [0.8, YANKS], [0.98, SPENT], [1.22, YANKS], [1.42, SPENT], [1.62, posture(SPENT, { hips: [0, -0.2, 0.05] })], [STUCK.tears - 0.02, posture(YANKS, { hips: [0, -0.22, -0.24], lean: [-0.34, 0, 0] })], [1.97, REELING], [STUCK.lasts, posture(REELING, { hips: [0, -0.12, -0.2], lean: [-0.1, 0, 0] })]],
  raise: [[0, posture(STAND, { handL: [0.52, 1.02, 0.2] })], [0.22, posture(AIMS, { handL: [0.7, 1.2, 0.2], chest: [0, 0.1, 0], hips: [0, -0.1, 0] })], [0.5, AIMS], [0.76, RAISED], [FIST.raise, posture(RAISED, { hips: [-0.03, -0.13, -0.14] })]],
  fist: [[0, RAISED], [0.08, posture(RAISED, { hips: [0, -0.12, 0.02], chest: [-0.02, 0.2, 0.08], handL: [0.5, 1.86, 0.24], footL: [0.02, 0.32, 0.04, 0, 0] })], [FIST.hits, LANDS], [0.29, SUNK], [FIST.lasts, posture(SUNK, { hips: [0, -0.23, 0.2] })]],
  rest: [[0, SUNK], [0.3, BENT], [0.62, posture(BENT, { hips: [0, -0.19, 0.12], chest: [0.28, -0.04, 0] })], [0.95, posture(STAND, { hips: [0, -0.06, 0.02], footL: [0.01, 0.1, 0.03, 0, 0] })], [DIVER.rests, STAND]],
  broken: [[0, BRACED], [0.15, posture(REELS, { head: [-0.12, 0, 0.1] })], [0.3, posture(REELS, { hips: [0, -0.14, -0.1], lean: [0.02, 0, 0], chest: [0, 0, 0.02] })], [0.52, posture(KNEELS, { hips: [0.02, -0.37, -0.02], chest: [0.26, 0.05, 0.02] })], [0.75, KNEELS], [1.55, posture(KNEELS, { chest: [0.2, 0.02, 0] })], [1.9, posture(STAND, { hips: [0.04, -0.17, 0.02], lean: [0.14, 0, 0], footL: [0.05, 0.14, 0, 0, 0.1], footR: [0.03, -0.2, 0, 0.5, 0.1], handL: [0.42, 0.88, 0.3] })], [DIVER.broken, STAND]],
  stagger: [[0, STAND], [0.12, REELS], [0.34, posture(REELS, { hips: [0.05, -0.1, -0.2], lean: [-0.1, 0.1, -0.05], footR: [0.05, -0.34, 0, 0, 0.3] })], [0.62, posture(STAND, { hips: [0, -0.16, -0.1], lean: [0.14, 0, 0], chest: [0.16, 0, 0], footL: [0.03, -0.06, 0, 0, 0.1], footR: [0.04, -0.3, 0, 0, 0.25], handL: [0.5, 0.86, 0.26] })], [0.9, posture(STAND, { hips: [0, -0.05, -0.04], footR: [0.02, -0.12, 0.04, 0, 0.1] })], [diver.tune.stagger, STAND]],
  death: [[0, STAND], [0.16, REELS], [0.42, posture(KNEELS, { chest: [0, 0, 0] })], [0.62, posture(KNEELS, { hips: [0.02, -0.42, 0], lean: [0.3, 0, 0.05], chest: [0.3, 0, 0.05] })], [1.1, posture(KNEELS, { hips: [0.02, -0.46, 0.06], lean: [0.5, 0, 0.1], chest: [0.42, 0, 0.1], head: [0.12, 0, 0.12], handL: [0.44, 0.9, 0.2] })], [1.5, posture(KNEELS, { hips: [0.02, -0.5, 0.08], lean: [0.6, 0, 0.12], chest: [0.46, 0, 0.1], head: [0.12, 0, 0.12], handL: [0.44, 0.9, 0.2] })]],
  rise: [[0, posture(STAND, { hips: [0, -0.12, 0], handL: [0.52, 1.92, 0.2], handR: [-0.52, 1.9, 0.2], lean: [0.1, 0, 0] })], [0.42, posture(STAND, { hips: [0, -0.1, 0], handL: [0.62, 1.5, 0.3], handR: [-0.62, 1.48, 0.3], lean: [0.16, 0, 0], chest: [0.1, 0, 0] })], [0.9, posture(STAND, { hips: [0, -0.2, 0.02], handL: [0.6, 0.98, 0.2], lean: [0.2, 0, 0], chest: [0.16, 0, 0], footL: [0.02, 0.08, 0.1, -0.1, 0] })], [1.12, posture(STAND, { hips: [0, -0.14, 0.02], lean: [0.1, 0, 0], footL: [0.02, 0.08, 0, 0, 0] })], [diver.tune.rise, STAND]],
};

/** His right hand, while somebody is on its rope. */
const HELD: Pick<Posture, "handR" | "elbowR" | "palmR"> = { handR: [-0.3, 1.1, 0.36], elbowR: PULLS.elbowR, palmR: PULLS.palmR };

// ---------- Hand over hand ----------

/** Where his hands are on the rope: one draws it past him while the other goes for more. `every` seconds for one pull. */
function handOverHand(from: Posture, t: number, every: number, twist: number): Posture {
  const q = Math.max(0, t / every);
  const at = (offset: number): [near: number, lifts: number] => {
    const c = (q + offset) % 2;
    return c < 1 ? [smooth(0, 0.74, c), 0] : [1 - smooth(1.04, 1.84, c), Math.sin(Math.PI * smooth(1.04, 1.84, c))];
  };
  const [[l, up], [r, over]] = [at(0), at(1)];
  const hand = (side: "L" | "R", near: number, lifts: number): [number, number, number] => {
    const [a, b] = [FAR[side], NEAR[side]];
    return [lerp(a[0], b[0], near) + (side === "L" ? 0.06 : -0.06) * lifts, lerp(a[1], b[1], near) + 0.1 * lifts, lerp(a[2], b[2], near) + 0.03 * lifts];
  };
  const p = plus(plus(from, "chest", [0, twist * (l - r), 0]), "head", [0, -0.3 * twist * (l - r), 0]);
  return { ...p, handL: hand("L", l, up), handR: hand("R", r, over) };
}
/** How deep he hangs in the rope: his weight does the work, and comes a little before his arms. */
const hung = (t: number): number => swing((s) => tug(s + 0.05), t, { hz: 2.4, damp: 0.7 });

// ---------- Walking ----------

const STRIDE = 1.12, DUTY = 0.62;
/** One foot at its share of the round: ahead, how high, and how it rolls. It stands still on the ground for `DUTY` of it. */
function step(p: number): [ahead: number, up: number, roll: number] {
  const half = (STRIDE * DUTY) / 2;
  if (p < DUTY) return [half * (1 - (2 * p) / DUTY), 0, -0.24 * (1 - smooth(0, 0.1, p)) + 0.55 * smooth(0.36, DUTY, p) ** 1.5];
  const k = (p - DUTY) / (1 - DUTY);
  const m = -(1 - DUTY) / DUTY;
  const along = 3 * k * k - 2 * k ** 3 + m * (2 * k ** 3 - 3 * k * k + k);
  return [half * (2 * along - 1), 0.1 * Math.sin(Math.PI * k) ** 2, lerp(0.55, -0.24, smooth(0, 0.75, k))];
}
function walks(moment: Moment): Posture {
  const { speed, seed } = moment;
  const phase = ((moment.trod ?? moment.way) / STRIDE + seed * 0.37) % 1;
  const p = (phase + 1) % 1;
  const [a, b] = [step(p), step((p + 0.5) % 1)];
  const fast = Math.hypot(speed.ahead, speed.left);
  const [forth, aside] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const over = Math.cos(TAU * (p - DUTY / 2)), arms = Math.cos(TAU * p), nods = Math.cos(2 * TAU * (p - 0.06));
  return posture(STAND, {
    hips: [0.055 * over, -0.055 - 0.02 * nods, 0], lean: [0.07 + 0.02 * nods, -0.09 * arms, 0.035 * over], chest: [0.05, 0.15 * arms, -0.06 * over], head: [0, -0.06 * arms, 0.03 * over],
    footL: [aside * a[0], forth * a[0], a[1], a[2] * Math.max(0.2, forth), 0.06], footR: [-aside * b[0], forth * b[0], b[1], b[2] * Math.max(0.2, forth), 0.06],
    handL: [0.6, 0.9 + 0.03 * Math.abs(arms), 0.04 - 0.17 * arms], handR: [-0.58, 0.9, 0.05 + 0.07 * arms],
  });
}

// ---------- The hook ----------

const TURNS = 2.25 * TAU, LIFTS = 0.2, WHOLE = SWING.lasts + THROW.leaves;
/** Which way the hook is from his hand, at a second since he began to swing it; 0 is ahead, and it comes round his right side to the front. */
export function roundAt(s: number): number {
  const x = Math.min(1, Math.max(0, (s - LIFTS) / (WHOLE - LIFTS)));
  const ramp = 0.42;
  return -TURNS * (1 - (x < ramp ? (x * x) / (2 * ramp) : x - ramp / 2) / (1 - ramp / 2));
}
export function swungAt(s: number): Swung {
  const round = roundAt(s);
  const up = flow([[LIFTS - 0.06, -1.3], [0.36, -0.5], [0.52, 0.24], [0.7, 0.36], [WHOLE - 0.14, 0.3], [WHOLE, 0.02]], s);
  return { way: new Vector3(Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up)), rope: 0.06 + 0.62 * smooth(0.2, 0.62, s) - 0.14 * smooth(WHOLE - 0.24, WHOLE, s), free: smooth(0.1, 0.27, s) };
}

// ---------- All of it ----------

/** Water, breath and the weight of brass: never quite still. */
function lives(p: Posture, time: number, seed: number, much: number): Posture {
  const breath = Math.sin(time * 1.9 + seed);
  return plus(plus(plus(p, "hips", [0.012 * much * drift(time, seed, 0.22), 0.005 * much * breath, 0]), "chest", [0.014 * much * breath, 0.02 * much * drift(time, seed + 4, 0.2), 0.012 * much * drift(time, seed + 2, 0.25)]), "shrug", [0.008 * much * breath, 0.008 * much * breath]);
}
/** Now and then he knocks at his own window, twice, as if somebody else might be in there. */
export const KNOCKS = [3.82, 4.12] as const;
function idles(t: number): Posture {
  const up = ease(3.1, 3.7, t) * (1 - ease(4.4, 5.1, t));
  if (up <= 0) return STAND;
  const knock = KNOCKS.reduce((sum, at) => sum + Math.max(0, 1 - Math.abs(t - at) / 0.09), 0);
  return mixed(STAND, posture(STAND, { chest: [0.06, 0.06, 0.02], head: [0.1, 0, 0.05], shrug: [0.07, 0], handL: [0.27, 1.66, 0.5 - 0.05 * knock], elbowL: [1.2, 1.1, 0.3], palmL: [-0.5, 0.6, 0.5], fist: [0.7] }), up);
}

function postureOf(act: string, t: number, moment: Moment): Posture {
  const { time, seed } = moment;
  switch (act) {
    case "idle": return lives(idles(t), time, seed, 1);
    case "walk": return lives(walks(moment), time, seed, 0.5);
    case "windup": {
      // His weight goes against the hook's, all the way round.
      const [round, much] = [roundAt(t), smooth(0.36, 0.6, t)];
      const p = between(KEYS.windup!, t);
      return plus(plus(plus(p, "hips", [-0.035 * much * Math.sin(round), 0, -0.035 * much * Math.cos(round)]), "handR", [0.05 * much * Math.sin(round), 0, 0.05 * much * Math.cos(round)]), "chest", [-0.03 * much * Math.cos(round), 0, 0.03 * much * Math.sin(round)]);
    }
    case "throw": return between(KEYS.throw!, t, true);
    case "haul": {
      const deep = hung(t);
      const set = mixed(PAYS, BRACED, ease(0, 0.24, t));
      const pulls = handOverHand(set, t - HAUL.slack, HAUL.every, 0.26);
      const p = mixed(set, pulls, smooth(0.05, 0.3, t));
      return plus(plus(p, "hips", [0, -0.05 * deep, -0.09 * deep]), "lean", [-0.13 * deep, 0, 0]);
    }
    case "stuck": {
      const p = between(KEYS.stuck!, t);
      return plus(p, "handL", [0, 0.012 * Math.sin(t * 38) * (1 - smooth(1.7, 1.86, t)), 0]);
    }
    case "reel": {
      const pulls = handOverHand(posture(PAYS, { hips: [0, -0.07, 0], lean: [0, 0, 0] }), t, 0.29, 0.14);
      return mixed(mixed(PAYS, pulls, smooth(0, 0.12, t)), STAND, ease(REEL.home - 0.12, REEL.lasts, t));
    }
    case "raise": {
      const p = between(KEYS.raise!, t);
      const shakes = 0.008 * smooth(0.4, 0.6, t) * Math.sin(t * 52);
      const aims = plus(p, "handL", [shakes, 0, 0]);
      return toldOf(moment).holds ? { ...aims, ...HELD } : aims;
    }
    case "fist": {
      const p = between(KEYS.fist!, t, true);
      const off = toldOf(moment).holds ? 1 - ease(0.06, 0.3, t) : 0;
      return mixed(p, { ...p, ...HELD }, off);
    }
    case "dazzled": return plus(plus(lives(SHIELDS, time, seed, 1.5), "hips", [0.035 * Math.sin(time * 2.3), 0, 0]), "chest", [0, 0.06 * Math.sin(time * 1.7), 0.03 * Math.sin(time * 2.3)]);
    case "broken": return lives(between(KEYS.broken!, t), time, seed, smooth(0.7, 1, t) * 2);
    default: return KEYS[act] ? between(KEYS[act]!, t) : STAND;
  }
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const told = toldOf(moment);
  const p = postureOf(act, t, moment);
  take(rig, p, act === "rise" ? -2.75 * (1 - ease(0, 0.98, t)) : 0);

  const keys = KEYS[act];
  // What hangs on him comes after his chest: the hose far behind, the weeds quickly.
  const nod = (s: number): number => (keys ? flow(keys.map(([at, { lean, chest }]) => [at, lean[0] + chest[0]] as const), Math.max(0, s)) : act === "haul" ? -0.13 * hung(Math.max(0, s)) : 0);
  const roll = (s: number): number => (keys ? flow(keys.map(([at, { lean, chest }]) => [at, lean[2] + chest[2] + 0.4 * (lean[1] + chest[1])] as const), Math.max(0, s)) : 0);
  const [now, tips] = [nod(t), roll(t)];
  const lag = (hz: number, damp: number): [number, number] => (keys || act === "haul" ? [swing(nod, t, { hz, damp }) - now, swing(roll, t, { hz, damp }) - tips] : [0, 0]);
  const [slow, quick] = [lag(1.3, 0.28), lag(2.6, 0.24)];
  const gait = act === "walk" ? Math.sin((2 * TAU * (moment.trod ?? moment.way)) / STRIDE) : 0;
  const own = time + seed * 1.7;
  for (const [i, bone] of ["hose1", "hose2", "hose3"].entries()) {
    const wave = 0.03 * (i + 1) * drift(own - 0.12 * i, seed + 7, 0.35) + 0.035 * (i + 1) * gait;
    rig.turn(bone, 0.45 * slow[0] + wave, 0.02 * drift(own, seed + i, 0.3) - 0.03 * (moment.turning ?? 0), 0.4 * slow[1] - 0.6 * wave);
  }
  for (const [i, bone] of ["weedL", "weedR", "weedT"].entries()) rig.turn(bone, 0.9 * quick[0] + 0.05 * drift(own, i + 1, 0.6) + 0.05 * gait, 0, 0.9 * quick[1] + 0.07 * drift(own, i + 5, 0.5));

  const swung = act === "windup" ? swungAt(t) : act === "throw" ? swungAt(SWING.lasts + t) : null;
  const left = act === "windup" ? 1 - 0.25 * smooth(0.3, 0.9, t) : act === "throw" ? lerp(0.75, 0.2, smooth(0, 0.5, t)) : act === "haul" ? 0.2 + 0.4 * smooth(HAUL.slack, HAUL.most, t) : act === "stuck" ? 0.2 : act === "reel" ? 0.2 + 0.8 * smooth(0.1, REEL.home, t) : act === "raise" && told.out ? 0.5 : 1;
  hangs(rig, { swung, shown: !told.out, left, swings: [0.6 * quick[0] + 0.06 * gait + 0.03 * drift(own, 9, 0.4), 0, 0.5 * quick[1] + 0.04 * drift(own, 11, 0.4)] });
}

export function glow(act: string, t: number, { time, seed }: Moment): Glow {
  const pulse = 0.08 * Math.sin(time * 5 + seed);
  const lit = (weak: number, threat = 0.15, gone = 0): Glow => ({ weak: weak + pulse, threat, gone });
  switch (act) {
    case "windup": return lit(0.4, 0.15 + 2 * smooth(0.15, 0.5, t));
    case "throw": return lit(0.4, 2.4);
    // It counts now, and one sees it.
    case "haul": return lit(1.75 + 0.35 * tug(t), 1.4);
    case "stuck": return lit(1.95 + 0.25 * Math.sin(time * 9), 0.6);
    case "reel": return lit(1.2);
    case "raise": case "fist": return lit(0.4, 0.6);
    case "rest": return lit(1.1);
    // It flickers as lamps do that have had water in them.
    case "broken": return lit(1.8 + 0.5 * Math.sin(time * 31) * (1 - smooth(0.3, 1, t)));
    case "stagger": case "dazzled": return lit(1.2);
    case "death": return lit(1.5 * (1 - smooth(0.2, 0.8, t)), 0, smooth(0.5, 1.45, t));
    default: return lit(0.34);
  }
}
export const blend = (act: string): number => ({ throw: 0.05, fist: 0.09, broken: 0.13, haul: 0.12, stuck: 0.14, windup: 0.16, raise: 0.16, reel: 0.18, death: 0.12, stagger: 0.12, rest: 0.1 })[act] ?? 0.28;
