// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { CUCKOO, cuckoo, stanceOf, tugAt } from "../../../src/levels/foes/cuckoo";
import { type Act, type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { effectsOf } from "./cuckoo-effects";
import { between, type Keys, MODELLED, type Posture, posture, SPREAD, take } from "./cuckoo-rig";
import { BONES, cuckooParts } from "./cuckoo-shape";

/**
 * The Cuckoo: the bird of a wall clock that has torn itself off its spring. It is clockwork, so its head goes in jerks
 * and its roof claps, and it is a bird, so its wings carry it.
 */

const share = (x: number): number => x - Math.floor(x);
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, x: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / (to - from))));
/** Beats of its wings in a second of the dream; whole ones, so that they keep time with the tower. */
const BEATS = 3;

const FLYING = posture(SPREAD, { wings: [0.45, 0.12, 0.72, 0], tail: [0.12, 0, 0.85], spring: [0.35, 0, 1, 0.6] });
/** Wings laid back like the feathers of an arrow, and its spring behind it. */
const ARROW = posture(SPREAD, {
  wings: [1.3, 0.1, 0.25, -0.72], hands: [-0.05, 0.12, 0.16], beats: [0], tail: [-0.05, 0, 0.2], spring: [0.95, 0, 1.25, 0.12], opens: [0.02, 0],
});
const SHUT = posture(SPREAD, { wings: [1.42, -0.2, 0.1, -0.35], hands: [0, 0.3, 0], beats: [0], tail: [0.1, 0, 0], spring: [0, 0, 0.35, 0.3] });
/** Thrown up and wide, every blade flat to him: a V of brass. Whoever sees this has a quarter of a second. */
const HIGH = posture(SPREAD, { wings: [0, 0.2, 0, 0.5], hands: [0.05, 0, 1.45], beats: [0], tail: [0.5, 0, 1.5], spring: [0.7, 0, 0.85, 0.3], opens: [0.1, 0.12] });
/** Upside down on its beak, and its wings hang down and prop it up. */
const HANDSTAND = posture(SPREAD, { wings: [0.35, -0.3, 0.3, 0], hands: [0.12, 0, 1], beats: [0], tail: [0.2, 0, 1.4], spring: [-0.35, 0, 1, 0.9], opens: [0, 0] });
/** On its nail, between two pulls. */
const LIMP = posture(SPREAD, { wings: [0.5, -0.75, 0.15, 0], hands: [-0.35, 0, 0.7], beats: [0], tail: [0, 0, 0.8], spring: [0, 0, 1.05, 0.8] });

const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: 4, loops: true },
  fly: { seconds: 1, loops: true },
  hack: { seconds: 1, loops: true },
  rise: {
    seconds: 0.9, loops: false, keys: [
      [0, SHUT],
      [0.12, posture(SHUT, { spring: [0, 0, 0.3, 0.3] })],
      // Out of its door like a shot, beak wide, and the spring follows.
      [0.24, posture(SHUT, { opens: [0.62, 0.65], spring: [0.9, 0, 1.7, 0.2], tail: [0, 0, 0.2] })],
      [0.36, posture(SHUT, { wings: [1.1, 0.1, 0.2, 0], opens: [0.1, 0.05], spring: [-0.7, 0.2, 0.7, 0.8], tail: [0.4, 0, 0.7] })],
      // Its wings snap open.
      [0.46, posture(SPREAD, { wings: [0.2, 0.75, 0.3, 0], hands: [0.35, 0, 1.25], beats: [0], opens: [0.05, 0.2], spring: [0.5, -0.2, 1.1, 0.8], tail: [0.3, 0, 1.4] })],
      [0.58, posture(SPREAD, { wings: [0.35, -0.55, 0.75, 0], hands: [-0.3, 0, 1.15], beats: [0], opens: [0, 0], spring: [-0.3, 0, 0.9, 0.7], tail: [-0.1, 0, 1.2] })],
      [0.76, posture(SPREAD, { beats: [0.7], gaze: [0.2, 0.15] })],
      [0.9, SPREAD],
    ],
  },
  windup: {
    seconds: 0.7, loops: false, keys: [
      [0, FLYING],
      // Its first call: head up, beak and roof wide open, and shut again like a door.
      [0.07, posture(FLYING, { opens: [0.66, 0.72], wings: [0.5, -0.35, 0.8, 0], hands: [-0.25, 0, 1.1], beats: [0.2], tail: [0.35, 0, 1.2], spring: [-0.3, 0, 0.85, 0.6] })],
      [0.2, posture(FLYING, { opens: [0.02, 0], wings: [0.4, 0.35, 0.6, 0], hands: [0.2, 0, 1], beats: [0.2], spring: [0.3, 0, 1.15, 0.6] })],
      [0.3, posture(FLYING, { opens: [0, 0], wings: [0.45, 0.1, 0.7, 0], beats: [0.15], spring: [0.1, 0, 1, 0.6] })],
      [0.39, posture(FLYING, { opens: [0.55, 0.6], wings: [0.4, -0.25, 0.75, 0], hands: [-0.2, 0, 1.15], beats: [0.1], tail: [0.4, 0, 1.3], spring: [-0.2, 0, 0.9, 0.6] })],
      // Then all of it goes up and back, and stands still in the air.
      [0.52, HIGH],
      [0.66, posture(HIGH, { opens: [0.02, 0] })],
      [0.7, posture(HIGH, { wings: [0, 0.27, 0, 0.5], opens: [0, 0] })],
    ],
  },
  dive: {
    seconds: CUCKOO.dive, loops: false, keys: [
      [0, posture(HIGH, { wings: [0, 0.28, 0, 0.5], opens: [0, 0] })],
      // Its wings clap back, and throw it.
      [0.05, posture(ARROW, { wings: [0.7, 0.25, 0.1, 0.1], hands: [0.35, 0.05, 0.7], spring: [0.3, 0, 1.3, 0.2] })],
      [0.12, posture(ARROW, { wings: [1.38, 0, 0.25, -0.72] })],
      [0.3, ARROW],
      [CUCKOO.dive, ARROW],
    ],
  },
  stuck: {
    seconds: CUCKOO.stuck, loops: false, keys: [
      [0, ARROW],
      // Everything it has flies on.
      [0.1, posture(HANDSTAND, { wings: [0.9, 0.05, 0.25, -0.3], hands: [0.1, 0, 0.7], tail: [-0.55, 0, 0.7], spring: [0.7, 0, 1.45, 0.4], opens: [0, 0.2] })],
      [0.24, posture(HANDSTAND, { wings: [0.2, -0.24, 0.35, 0], hands: [0.1, 0, 1.2], tail: [0.55, 0, 1.6], spring: [-0.85, 0.15, 0.8, 1] })],
      [0.36, posture(HANDSTAND, { tail: [0, 0.1, 1.3], spring: [0.25, -0.1, 1.1, 0.9] })],
      // Three tugs: the wings reach up, and beat down on the floor all at once.
      [0.43, posture(HANDSTAND, { wings: [0.35, -0.65, 0.4, 0], hands: [-0.2, 0, 1.1], spring: [-0.2, 0, 0.9, 0.9] })],
      [0.52, posture(HANDSTAND, { wings: [0.3, -0.5, 0.25, 0], hands: [0.34, 0, 1.1], tail: [-0.2, 0, 1.2], spring: [-0.6, 0, 1.15, 0.9] })],
      [0.66, HANDSTAND],
      [0.74, posture(HANDSTAND, { wings: [0.35, -0.8, 0.4, 0], hands: [-0.3, 0, 1.15], sway: [0.12, 0.08], spring: [0, 0.1, 0.9, 0.9] })],
      [0.84, posture(HANDSTAND, { wings: [0.3, -0.56, 0.25, 0], hands: [0.4, 0, 1.1], sway: [-0.1, -0.08], tail: [-0.3, 0, 1.2], spring: [-0.7, 0, 1.2, 0.9] })],
      [0.96, HANDSTAND],
      [1.04, posture(HANDSTAND, { wings: [0.35, -1, 0.4, 0], hands: [-0.4, 0, 1.2], sway: [-0.12, 0.06], spring: [0.1, 0, 0.85, 0.9] })],
      [1.14, posture(HANDSTAND, { wings: [0.3, -0.62, 0.2, 0], hands: [0.48, 0, 1.15], sway: [0.06, 0], tail: [-0.45, 0, 1.3], spring: [-0.8, 0, 1.3, 0.9] })],
      [1.27, posture(HANDSTAND, { spring: [-0.2, 0, 1, 0.9] })],
      [1.4, posture(HANDSTAND, { wings: [0.25, -0.95, 0.4, 0], hands: [-0.35, 0, 1.2], spring: [0.1, 0, 0.8, 0.9] })],
    ],
  },
  nailed: {
    seconds: CUCKOO.stuck, loops: false, keys: [
      [0, ARROW],
      // Its body runs up against the boards, and all its brass claps forward on to them.
      [0.1, posture(SPREAD, { wings: [0.9, 0.5, 0.2, -0.2], hands: [0.3, 0, 0.8], beats: [0], tail: [-0.5, 0, 0.6], spring: [0.9, 0, 1.5, 0.4], opens: [0, 0.3] })],
      [0.2, posture(SPREAD, { wings: [-0.2, 0.25, 0, 0], hands: [-0.1, 0, 1.3], beats: [0], tail: [0.8, 0, 1.4], spring: [-1.1, 0, 1.4, 0.5], opens: [0, 0.7] })],
      // It hangs there like a coat.
      [0.38, posture(LIMP, { tail: [-0.3, 0, 0.9], spring: [0.5, 0.1, 0.9, 0.8] })],
      [0.45, posture(LIMP, { wings: [0.2, 0.85, 0.3, 0], hands: [0.3, 0, 1.1] })],
      // Three pulls: a beat of its wings throws it out from the wall, and it claps back.
      [0.53, posture(LIMP, { wings: [-0.1, -0.35, 0.5, 0], hands: [-0.35, 0, 1.3], tail: [0.5, 0, 1.3], spring: [0.6, 0, 1.2, 0.8] })],
      [0.67, posture(LIMP, { wings: [0.1, 0.1, 0, 0], hands: [0.2, 0, 1.2], tail: [-0.4, 0, 1], spring: [-0.8, 0, 1.1, 0.8], opens: [0, 0.3] })],
      [0.78, posture(LIMP, { wings: [0.2, 0.95, 0.3, 0], hands: [0.35, 0, 1.1], sway: [0.07, 0.06] })],
      [0.86, posture(LIMP, { wings: [-0.1, -0.45, 0.55, 0], hands: [-0.4, 0, 1.3], tail: [0.6, 0, 1.4], sway: [-0.08, -0.07], spring: [0.8, 0, 1.25, 0.8] })],
      [1, posture(LIMP, { wings: [0.1, 0.1, 0, 0], hands: [0.2, 0, 1.2], tail: [-0.5, 0, 1], spring: [-0.9, 0, 1.15, 0.8], opens: [0, 0.4] })],
      [1.1, posture(LIMP, { wings: [0.6, 0.7, 0.3, 0], hands: [0.3, 0, 1.1], sway: [-0.06, 0.05] })],
      [1.19, posture(LIMP, { wings: [0.1, -0.6, 0.6, 0], hands: [-0.45, 0, 1.4], tail: [0.8, 0, 1.5], sway: [0.08, -0.05], spring: [0.9, 0, 1.3, 0.8] })],
      [1.29, posture(LIMP, { wings: [0.9, 0.3, 0.4, 0], hands: [0.1, 0, 1], tail: [0.6, 0, 1.2], spring: [0.5, 0, 1.1, 0.8] })],
      [1.4, posture(LIMP, { wings: [0.1, -0.6, 0.6, 0], hands: [-0.4, 0, 1.3], tail: [0.9, 0, 1.5], spring: [0.9, 0, 1.3, 0.8] })],
    ],
  },
  free: {
    seconds: CUCKOO.free, loops: false, keys: [
      [0, posture(HANDSTAND, { wings: [0.25, -0.95, 0.4, 0], hands: [-0.35, 0, 1.2], spring: [0.1, 0, 0.8, 0.9] })],
      // Out like a cork, and head over heels.
      [0.09, posture(HANDSTAND, { wings: [0.4, 0.8, 0.4, 0], hands: [0.45, 0, 1.2], tail: [-0.5, 0, 0.9], spring: [0.8, 0, 1.5, 0.4], opens: [0.45, 0.6] })],
      [0.22, posture(SPREAD, { wings: [0.3, 0.6, 0.4, 0], hands: [0.3, 0, 1.2], beats: [0.2], tail: [0.4, 0, 1.4], spring: [-0.6, 0.2, 0.9, 0.8], opens: [0.1, 0.1], gaze: [0.2, 0.3] })],
      [0.32, posture(SPREAD, { wings: [0.45, -0.3, 0.7, 0], beats: [0.6], gaze: [-0.25, -0.2], spring: [0.4, -0.1, 1.05, 0.7] })],
      [0.4, FLYING],
    ],
  },
  off: {
    seconds: CUCKOO.free, loops: false, keys: [
      [0, posture(LIMP, { wings: [0.1, -0.6, 0.6, 0], hands: [-0.4, 0, 1.3], tail: [0.9, 0, 1.5], spring: [0.9, 0, 1.3, 0.8] })],
      [0.09, posture(SPREAD, { wings: [-0.2, -0.6, 0.4, 0], hands: [-0.4, 0, 1.25], beats: [0], tail: [-0.5, 0, 1.2], spring: [-0.9, 0, 1.4, 0.5], opens: [0.5, 0.6] })],
      [0.22, posture(SPREAD, { wings: [0.3, 0.65, 0.4, 0], hands: [0.3, 0, 1.2], beats: [0.2], sway: [0, 0.25], tail: [0.5, 0, 1.4], spring: [0.6, 0.2, 0.9, 0.8], opens: [0.1, 0.1], gaze: [-0.25, -0.3] })],
      [0.32, posture(SPREAD, { wings: [0.45, -0.3, 0.7, 0], beats: [0.6], gaze: [0.2, 0.15], spring: [-0.3, -0.1, 1.05, 0.7] })],
      [0.4, FLYING],
    ],
  },
  bounce: {
    seconds: CUCKOO.bounce, loops: false, keys: [
      [0, ARROW],
      [0.08, posture(SPREAD, { wings: [-0.15, 0.45, 0.2, 0], hands: [-0.35, 0, 1.25], beats: [0], tail: [0.6, 0, 1.4], spring: [-0.9, 0, 1.4, 0.5], opens: [0.3, 0.7], gaze: [0.25, 0.2] })],
      [0.24, posture(SPREAD, { wings: [0.1, 0.7, 0.3, 0], hands: [0.35, 0, 1.25], apart: [0.5, 0], beats: [0], sway: [0.2, 0.35], tail: [0.2, 0, 1.4], spring: [0.7, 0.2, 0.9, 0.8], opens: [0.1, 0.1], gaze: [-0.2, -0.3] })],
      [0.38, posture(SPREAD, { wings: [0.4, -0.45, 0.7, 0], hands: [-0.2, 0, 1.15], beats: [0.3], sway: [-0.08, -0.2], spring: [-0.3, -0.1, 1.1, 0.8] })],
      [0.55, FLYING],
    ],
  },
  flinch: {
    seconds: 0.25, loops: false, keys: [
      [0, FLYING],
      [0.06, posture(FLYING, { wings: [0.15, 0.35, 0.2, 0], apart: [0.7, -0.3], hands: [-0.2, 0, 1.2], beats: [0], sway: [0.25, 0.4], gaze: [-0.4, -0.3], opens: [0.35, 0.45], tail: [0.4, -0.3, 1.4], spring: [-0.5, 0.4, 1.2, 0.8] })],
      [0.25, FLYING],
    ],
  },
  stagger: {
    seconds: 0.85, loops: false, keys: [
      [0, FLYING],
      // Its works seize: both wings stand still, and it drops.
      [0.08, posture(SPREAD, { wings: [-0.2, 0.55, 0.15, 0], hands: [-0.4, 0, 1.3], beats: [0], opens: [0.6, 0.85], tail: [0.7, 0, 1.6], spring: [-1, 0, 1.4, 0.6], gaze: [0.15, 0.25] })],
      [0.28, posture(SPREAD, { wings: [0.35, 1.05, 0.2, 0], hands: [0.4, 0.2, 0.7], apart: [-0.4, 0.2], beats: [0], sway: [0.35, -0.4], opens: [0.4, 0.3], tail: [0.1, 0.2, 1.1], spring: [0.4, -0.5, 1.2, 0.8], gaze: [-0.35, 0.5] })],
      [0.44, posture(SPREAD, { wings: [0.45, -0.5, 0.6, 0], hands: [-0.35, 0, 1.2], apart: [0.6, 0], beats: [0.25], sway: [-0.25, 0.45], opens: [0.05, 0.4], tail: [-0.2, -0.2, 1.3], spring: [-0.5, 0.5, 0.85, 0.8], gaze: [0.35, -0.45] })],
      [0.62, posture(SPREAD, { wings: [0.35, 0.2, 0.6, 0], beats: [0.9], sway: [0.08, -0.15], opens: [0, 0], spring: [0.3, -0.2, 1.05, 0.8], gaze: [-0.25, 0.25] })],
      [0.74, posture(SPREAD, { gaze: [0.2, -0.15], opens: [0, 0.25] })],
      [0.85, FLYING],
    ],
  },
  spin: { seconds: CUCKOO.spin.lasts, loops: false },
  death: {
    seconds: 0.55, loops: false, keys: [
      [0, SPREAD],
      [0.09, posture(SPREAD, { wings: [-0.2, 0.5, 0.1, 0], hands: [-0.4, -0.3, 1.5], beats: [0], opens: [0.7, 1.1], tail: [0.8, 0, 1.8], spring: [-0.9, 0.3, 1.7, 0.6], gaze: [0.2, 0.3] })],
      [0.3, posture(SPREAD, { wings: [0.2, 0.9, 0.1, 0], hands: [0.2, 0.3, 1.3], apart: [0.6, 0], beats: [0], sway: [0.4, -0.6], opens: [0.4, 1.3], tail: [0.2, 0, 1.6], spring: [0.5, -0.4, 1.9, 0.6], gaze: [-0.3, 0.5] })],
      [0.55, posture(SPREAD, { wings: [0.3, 1, 0.1, 0], hands: [0.2, 0.4, 1.3], apart: [0.6, 0], beats: [0], sway: [0.7, -0.8], opens: [0.4, 1.3], tail: [0.2, 0, 1.6], spring: [0.5, -0.4, 1.9, 0.6], gaze: [-0.3, 0.5] })],
    ],
  },
};

/** A hand of a clock that jerks from one place to the next, with a little too much each time. */
function jerked(places: readonly number[], round: number): number {
  const at = share(round) * places.length;
  const [i, u] = [Math.floor(at), at - Math.floor(at)];
  const [from, to] = [places[(i + places.length - 1) % places.length]!, places[i]!];
  return lerp(from, to, through([[0, 0], [0.09, 1.25], [0.17, 0.9], [0.25, 1]], u));
}
/** One tooth of its gear goes by in each eighth of a second, in jerks. */
const TOOTH = (Math.PI * 2) / 12;
const ticks = (time: number, fast = 4): number => (Math.floor(time * fast) + smooth(0, 0.45, share(time * fast))) * TOOTH;

/** It hovers; its head looks about in jerks, and now and then its roof claps, for nothing. */
function idle(rig: Rig, { time, seed }: Moment): void {
  const own = time + seed * 0.7;
  const round = own / ACTS.idle!.seconds;
  const u = share(round) * ACTS.idle!.seconds;
  const claps = hump(2.98, 3.12, u) + 0.6 * hump(3.16, 3.26, u);
  take(rig, stanceOf("idle", 0), posture(SPREAD, {
    gaze: [jerked([0, 0.45, 0.45, 0, -0.5, -0.5, 0, 0], round), jerked([0, 0, 0.3, 0, 0, -0.35, 0, 0], round)],
    opens: [0.3 * claps, 0.55 * claps], sway: [0.06 * Math.sin(own * 1.3), 0.04 * Math.sin(own * 1.9)],
    spring: [0.08 * Math.sin(own * 2.3), 0.12 * Math.sin(own * 1.7), 1 + 0.12 * claps, 0.8], tail: [0.05 * Math.sin(own * 1.9), 0, 1 + 0.25 * claps],
  }), time * BEATS + seed * 0.37, ticks(time));
}
/** It leans into the bow it flies, and keeps its head level and on him. */
function fly(rig: Rig, { time, seed, speed }: Moment): void {
  const { tune } = cuckoo;
  const aside = Math.max(-1, Math.min(1, speed.left / tune.speed));
  const ahead = Math.max(-1, Math.min(1, speed.ahead / tune.speed));
  const stance = stanceOf("fly", 0);
  take(rig, { ...stance, nod: stance.nod - 0.14 + 0.18 * ahead, neck: stance.neck + 0.1 - 0.14 * ahead }, posture(FLYING, {
    sway: [0.3 * aside, -0.42 * aside], gaze: [-0.3 * aside + jerked([0, 0.12, 0, -0.1], time + seed * 0.3), 0.36 * aside], apart: [0.16 * aside, 0], tail: [0.12, -0.3 * aside, 0.9],
    spring: [0.3 + 0.35 * ahead, -0.42 * aside + 0.1 * Math.sin(time * 4 + seed), 1.05, 0.6],
  }), time * BEATS + seed * 0.37, ticks(time));
}
/** At a chain: its wings pull it back like a hammer, hold it there, and throw all its weight into the blow. */
const HACK: Keys = [
  [0, posture(SPREAD, { wings: [0.5, -0.55, 0.45, 0], hands: [-0.35, 0, 1.2], beats: [0], tail: [-0.35, 0, 0.8], spring: [0.8, 0, 1.3, 0.8] })],
  [0.07, posture(SPREAD, { wings: [0.6, -0.75, 0.4, 0], hands: [-0.5, 0, 1.25], beats: [0], tail: [-0.55, 0, 0.8], spring: [1, 0, 1.4, 0.8], opens: [0, 0.6] })],
  [0.18, posture(SPREAD, { wings: [0.45, -0.3, 0.6, 0], beats: [0], tail: [0.3, 0, 1.1], spring: [-0.7, 0, 0.9, 0.8], opens: [0, 0.05] })],
  [0.3, posture(SPREAD, { wings: [0.45, 0, 0.6, 0], beats: [0.1], tail: [0.1, 0, 1], spring: [0.4, 0, 1.05, 0.8] })],
  [0.62, posture(SPREAD, { wings: [0.15, 0.5, 0.1, 0.4], hands: [0.3, 0, 1.2], beats: [0], tail: [0.6, 0, 1.4], spring: [-0.5, 0, 1, 0.8], opens: [0.25, 0] })],
  [0.76, posture(SPREAD, { wings: [0.1, 0.62, 0.05, 0.45], hands: [0.35, 0, 1.25], beats: [0], tail: [0.75, 0, 1.5], spring: [-0.6, 0, 1, 0.8], opens: [0.3, 0] })],
  [0.9, posture(SPREAD, { wings: [0.1, 0.68, 0.05, 0.45], hands: [0.35, 0, 1.25], beats: [0], tail: [0.8, 0, 1.5], spring: [-0.55, 0, 1, 0.8], opens: [0.3, 0] })],
  [1, posture(SPREAD, { wings: [0.5, -0.55, 0.45, 0], hands: [-0.35, 0, 1.2], beats: [0], tail: [-0.35, 0, 0.8], spring: [0.8, 0, 1.3, 0.8] })],
];
function hack(rig: Rig, t: number, { time, seed }: Moment): void {
  const u = share(t);
  const p = between(HACK, u);
  take(rig, stanceOf("hack", t), { ...p, gaze: [0.07 * Math.exp(-u * 9) * Math.sin(u * 90), 0] }, time * BEATS + seed * 0.37, ticks(t, 4));
}
/** Head over heels, one wing broken wide, the other trailing, and a hole where its gear was. */
function spin(rig: Rig, t: number, { seed, time }: Moment): void {
  const way = seed % 2 ? 1 : -1;
  take(rig, stanceOf("stagger", 0.09), posture(SPREAD, {
    wings: [0.55, 0.45 + 0.25 * Math.sin(time * 31), 0.2, 0], hands: [0.3 * Math.sin(time * 27), 0.3, 0.7], apart: [1.1 * way, 0.5], beats: [0], opens: [0.6, 0.7 + 0.3 * Math.sin(time * 34)],
    tail: [0.4 * Math.sin(time * 22), 0, 0.6], spring: [0.8, 0.5 * way, 1.7, 0.7], gaze: [0.5 * way, 0.4 * Math.sin(time * 25)],
  }), 0, 0);
  const turned = (1 - Math.exp(-t * 1.1)) * 19;
  const body = rig.at("body");
  rig.turn("body", -turned, 0.4 * way * Math.sin(t * 9), way * turned * 0.55);
  rig.moves[body]!.set(0, 0, 0);
  rig.size("gear", 0.001);
}

/** Which acts keep their body in the rules' hands and take only the rest from their keys. */
function keyed(rig: Rig, act: string, t: number, keys: Keys, { time, seed }: Moment): void {
  const p: Posture = between(keys, t);
  const stance = stanceOf(act, t);
  let [round, gear, tip] = [time * BEATS + seed * 0.37, ticks(time), 0];
  switch (act) {
    // It whirrs up like a clock about to strike.
    case "windup": gear += 9 * smooth(0.1, 0.7, t) ** 2; break;
    case "dive": gear += 9 + t * 30; tip = 0.05 * Math.sin(time * 70) * smooth(0.12, 0.25, t); break;
    // The works jam and slip: to and fro over one tooth.
    case "stuck": case "nailed": gear = TOOTH * (0.6 * Math.sin(t * 38) * (0.3 + tugAt(t)) + 1.5 * (1 - smooth(0, 0.3, t))); round = time * 9; break;
    case "stagger": gear = -TOOTH * 3 * smooth(0, 0.2, t) + TOOTH * 3 * smooth(0.45, 0.8, t); break;
  }
  take(rig, stance, { ...p, sway: [p.sway[0], p.sway[1] + tip] }, round, gear);
}

export const creature: Creature = {
  name: "cuckoo",
  height: 0.9,
  shadow: 0.34,
  bones: BONES,
  parts: cuckooParts,
  acts: ACTS,
  pose(rig, act, t, moment) {
    if (act === "idle") return idle(rig, moment);
    if (act === "fly") return fly(rig, moment);
    if (act === "hack") return hack(rig, t, moment);
    if (act === "spin") return spin(rig, t, moment);
    const { keys } = ACTS[act] ?? {};
    if (!keys) return take(rig, { up: 0, forth: 0, nod: 0, neck: 0 }, MODELLED, 0, 0);
    keyed(rig, act, t, keys, moment);
    // The door it comes out of is smaller than a bird with its wings spread.
    if (act === "rise") rig.size("root", lerp(0.45, 1, smooth(0.1, 0.4, t)));
  },
  glow(act, t, { time, seed }): Glow {
    const ember = 0.95 + 0.12 * Math.sin(time * 5.3 + seed * 2);
    const amber = 1 + 0.12 * Math.cos(share(time) * Math.PI * 2);
    const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
    switch (act) {
      case "rise": return lit(1.2, 1 + hump(0.1, 0.5, t), 1 - smooth(0, 0.13, t));
      case "windup": return lit(lerp(amber, 1.25, smooth(0.35, 0.6, t)), ember + 1.2 * Math.max(hump(0.02, 0.2, t), hump(0.32, 0.5, t)) + 1.6 * smooth(0.48, 0.6, t));
      case "dive": return lit(1.25, 2.6);
      case "stuck": case "nailed": return lit(1.12 + 0.14 * Math.sin(time * 13), lerp(2, 0.55, smooth(0, 0.3, t)) + 0.6 * tugAt(t));
      case "free": case "off": return lit(lerp(1.3, amber, smooth(0, 0.4, t)), lerp(0.6, ember, smooth(0, 0.3, t)));
      case "flinch": return lit(1.3, ember);
      case "stagger": return lit(1.4, 0.4 + 0.5 * smooth(0.5, 0.8, t));
      case "spin": return lit(0, 0.5 + 0.5 * Math.sin(time * 40));
      case "death": return lit(1.4 * (1 - smooth(0.1, 0.4, t)), 1.6 * (1 - smooth(0.05, 0.3, t)), smooth(0.12, 0.5, t));
      default: return lit(amber, ember);
    }
  },
};

/** Wings, tail and spring are too thin to be met. */
export const loose = /wing|hand|blade|tail|spring/;
export const effects = effectsOf(creature);
