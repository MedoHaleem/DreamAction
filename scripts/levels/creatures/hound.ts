// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { stanceOf, type Stance } from "../../../src/levels/foes/hound";
import { type Act, type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { effectsOf } from "./hound-effects";
import { between, gallop, GALLOP, type Keys, posture, STAND, take } from "./hound-rig";
import { BONES, houndParts } from "./hound-shape";

/**
 * The Hound: a dog somebody drew with charcoal, and that got up. It gallops, always with its head turned to him, throws
 * itself round, and leaps. Every act but the gallop is a list of postures; its breast and neck go by its rules.
 */

const TAU = Math.PI * 2;
const share = (x: number): number => x - Math.floor(x);
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, x: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / (to - from))));

/** As painted: hind quarters swung to its left, and no two paws side by side. */
const PAINTED = posture(STAND, {
  breast: [0, -0.13], loin: [0, -0.26, 0], neck: [0.09], gaze: [0, 0.04, 0], jaw: [0.55], tail: [0, -0.22, 0],
  armL: [0, 0.062, 0, 0], armR: [0, -0.045, 0, 0], legL: [0.095, -0.1, 0, -0.02], legR: [-0.088, 0.085, 0, 0],
});
/** How the run arrives in an act that begins out of it. */
const RUNNING = posture(STAND, { armL: [0, 0.1, 0.05, 0.2], armR: [0, 0, 0.05, 0.4], legL: [0, 0, 0.05, 0.3], legR: [0, 0.08, 0.05, 0.2], jaw: [0.2], ears: [0.5, 0.5], tail: [-0.3, 0, 0], rags: [0.7, 0.2] });

// ---------- What it does ----------

/** Flat on the floor and far back on its hind legs, front ones stretched out before it, its rags and tail up. */
const COILED = posture(STAND, {
  loin: [-0.16, 0, 0], gaze: [-0.04, 0, 0], jaw: [0.35], fire: [1], ears: [0.95, 0.95], tail: [0.5, 0, 0.35],
  armL: [0.07, 0.14, 0, 0], armR: [0.07, 0.07, 0, 0], legL: [0.07, 0.1, 0, 0], legR: [0.07, 0.04, 0, 0], ribs: [0.12], rags: [0, 0.7],
});
/** Both front paws far out and wide, its breast between them, its rump and its rags up like hackles. */
const BRACED = posture(STAND, {
  loin: [0.1, 0, 0], gaze: [-0.08, 0, 0], jaw: [0.78], fire: [1], ears: [0.8, 0.8], tail: [0.45, 0, 0.2],
  armL: [0.12, 0.17, 0, 0], armR: [0.12, 0.12, 0, 0], legL: [0.07, -0.08, 0, 0], legR: [0.07, -0.03, 0, 0], ribs: [0.14], rags: [0, 0.9],
});
const FLYING = posture(STAND, {
  loin: [0.2, 0, 0], gaze: [-0.12, 0, 0], jaw: [0.8], fire: [1], ears: [1, 1], tail: [-0.5, 0, -0.2], free: [1, 1], ribs: [0.06], rags: [1.15, 0.5], swing: [-0.7, 0],
  armL: [0.02, 0.27, 0.2, -0.35], armR: [0.02, 0.22, 0.24, -0.3], legL: [0.02, -0.3, 0.1, 1.2], legR: [0.02, -0.34, 0.14, 1.25],
});
/** On its right side, its front legs thrown out past its head and its hind ones behind it: nothing lies across its open ribs. */
const LYING = posture(STAND, {
  loin: [0, 0, 0.1], neck: [0.1], gaze: [0.1, 0.25, -0.35], jaw: [0.5], ears: [0.6, 0.2], tail: [-0.25, -0.3, 0], free: [1, 1], ribs: [0.6], rags: [0.1, 0.25], swing: [0, -0.35],
  armL: [0, 0.54, 0.3, 0.2], armR: [0, 0.4, 0.12, 0.5], legL: [0, -0.25, 0.14, 0.6], legR: [0, -0.2, 0.08, 0.7],
});

/** Off him again, paws first; how high it hangs then is a matter of its rules. */
const PUSHED: Keys = [
  // Teeth in him, paws against him.
  [0, posture(FLYING, { gaze: [0.05, 0.1, 0.2], jaw: [0.08], loin: [0.1, 0, 0], armL: [0.02, 0.2, 0.26, -0.7], armR: [0.02, 0.18, 0.2, -0.7], legL: [0.03, 0.04, 0.08, 0.7], legR: [0.03, 0, 0.08, 0.7], rags: [-0.5, 0.7], swing: [0.8, 0] })],
  [0.12, posture(FLYING, { gaze: [0.05, -0.3, -0.2], jaw: [0], loin: [-0.15, 0, 0], armL: [0.02, 0.12, 0.22, 0.7], armR: [0.02, 0.08, 0.2, 0.7], legL: [0.04, 0.14, 0.08, 0.3], legR: [0.04, 0.1, 0.08, 0.3], rags: [-0.7, 0.5], swing: [0.5, 0], tail: [0.2, 0, 0.3] })],
  [0.27, posture(STAND, { gaze: [0.05, 0.25, 0.2], jaw: [0.1], ears: [0.8, 0.8], armL: [0.05, 0.08, 0, 0], armR: [0.05, 0.05, 0, 0], legL: [0.05, 0.06, 0, 0], legR: [0.05, 0.02, 0, 0], rags: [0, 0.6], swing: [-0.4, 0] })],
  [0.38, posture(STAND, { gaze: [0.02, -0.45, -0.4], jaw: [0.35], ears: [0.2, 0.7], neck: [-0.15], armL: [0.05, 0.08, 0, 0], armR: [0.05, 0.05, 0, 0], legL: [0.05, 0.06, 0, 0], legR: [0.05, 0.02, 0, 0], rags: [0, 0.2] })],
  [0.48, posture(STAND, { gaze: [0.02, 0.3, 0.25], jaw: [0.3], ears: [0.7, 0.2], neck: [0.1], armL: [0.05, 0.08, 0, 0], armR: [0.05, 0.05, 0, 0], legL: [0.05, 0.06, 0, 0], legR: [0.05, 0.02, 0, 0] })],
  [0.6, posture(RUNNING, { rags: [0.2, 0] })],
];

const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: 3.6, loops: true },
  run: { seconds: GALLOP.stride / 5.7, loops: true },
  runL: { seconds: GALLOP.stride / 5.7, loops: true },
  runR: { seconds: GALLOP.stride / 5.7, loops: true },
  rise: { seconds: 1.1, loops: false },
  windup: {
    seconds: 0.66, loops: false, keys: [
      [0, RUNNING],
      // Up first, thrown round on its hind legs,
      [0.1, posture(STAND, { loin: [0.12, 0, 0], jaw: [0.25], ears: [0.5, 0.5], tail: [-0.2, 0.3, 0], armL: [0.03, 0.08, 0.2, 0.7], armR: [0.03, 0.06, 0.16, 0.7], legL: [0.03, 0.1, 0.04, 0.2], legR: [0.03, 0.05, 0.03, 0.2], rags: [0.2, 0.1], swing: [0.3, 0.3] })],
      // then flat down, and slowly further and further back.
      [0.24, posture(COILED, { loin: [-0.02, 0, 0], jaw: [0.1], rags: [0, 0.2], swing: [-0.3, -0.2] })],
      [0.34, COILED],
      [0.54, posture(COILED, { loin: [-0.24, 0, 0], jaw: [0.42], tail: [0.62, 0, 0.4], rags: [0, 0.8] })],
      [0.66, posture(COILED, { loin: [-0.3, 0, 0], jaw: [0.3], tail: [-0.5, 0, 0.3], legL: [0.07, 0.1, 0, 0.1], legR: [0.07, 0.04, 0, 0.1], rags: [0, 0.45] })],
    ],
  },
  leap: {
    seconds: 0.5, loops: false, keys: [
      // Off its hind paws, front ones folded under the breast.
      [0, posture(COILED, { free: [0.6, 0.5], loin: [0, 0, 0], jaw: [0.2], armL: [0.02, 0.06, 0.12, 0.8], armR: [0.02, 0.04, 0.1, 0.8], legL: [0.03, -0.05, 0.02, 0.5], legR: [0.03, -0.09, 0.02, 0.5] })],
      [0.07, posture(FLYING, { loin: [0.12, 0, 0], jaw: [0.45], armL: [0, 0.04, 0.24, 1.3], armR: [0, 0, 0.22, 1.3], legL: [0.02, -0.26, 0, 1.1], legR: [0.02, -0.3, 0.02, 1.1], rags: [0.7, -0.05], swing: [-0.9, 0] })],
      // Stretched from its nose to its toes: the picture he must not see.
      [0.2, FLYING],
      [0.32, posture(FLYING, { gaze: [0, 0, 0], jaw: [0.95], loin: [0.08, 0, 0], armL: [0.03, 0.31, 0.1, -0.5], armR: [0.03, 0.28, 0.13, -0.5], legL: [0.02, -0.2, 0.18, 1.3], legR: [0.02, -0.25, 0.2, 1.3] })],
      [0.4, posture(FLYING, { gaze: [0.12, 0, 0], jaw: [0], loin: [-0.1, 0, 0], armL: [0.03, 0.28, 0.02, -0.3], armR: [0.03, 0.25, 0.04, -0.3], legL: [0.02, 0.0, 0.2, 0.9], legR: [0.02, -0.06, 0.2, 0.9], rags: [0.9, 0.7], swing: [0.3, 0] })],
      [0.5, posture(STAND, { gaze: [0.1, 0, 0], jaw: [0.1], loin: [-0.3, 0, 0], ears: [0.7, 0.7], tail: [0.4, 0, 0.3], free: [0, 0], armL: [0.04, 0.24, 0, -0.1], armR: [0.04, 0.18, 0, -0.1], legL: [0.03, 0.24, 0.14, 0.4], legR: [0.03, 0.18, 0.1, 0.4], rags: [0.5, 0.9], swing: [0.8, 0] })],
    ],
  },
  snarl: {
    seconds: 0.8, loops: false, keys: [
      [0, RUNNING],
      [0.12, posture(STAND, { loin: [-0.1, 0, 0], jaw: [0.3], ears: [0.4, 0.4], tail: [0.4, 0.3, 0], armL: [0.05, 0.12, 0.16, 0.2], armR: [0.05, 0.1, 0.18, 0.2], legL: [0.04, 0, 0.03, 0.2], legR: [0.04, 0.02, 0.03, 0.2], rags: [0.3, 0.5] })],
      // Down hard on both front paws; then it snaps at the air, twice, and its whole breast goes with it.
      [0.25, BRACED],
      [0.31, posture(BRACED, { jaw: [0], gaze: [0.04, 0, 0], rags: [0, 1.05] })],
      [0.41, BRACED],
      [0.47, posture(BRACED, { jaw: [0], gaze: [0.04, 0, 0], rags: [0, 1.05] })],
      [0.58, posture(BRACED, { jaw: [0.7] })],
      [0.7, posture(BRACED, { jaw: [0.45], loin: [-0.12, 0, 0], tail: [0, 0, 0.2], legL: [0.07, 0.02, 0, 0.1], legR: [0.07, 0.05, 0, 0.1], rags: [0, 0.6] })],
      [0.8, posture(BRACED, { jaw: [0.4], loin: [-0.2, 0, 0], tail: [-0.3, 0, 0.2], legL: [0.07, 0.02, 0, 0.15], legR: [0.07, 0.05, 0, 0.15], rags: [-0.1, 0.4] })],
    ],
  },
  snap: {
    seconds: 0.44, loops: false, keys: [
      [0, posture(BRACED, { free: [0.7, 0.5], jaw: [0.3], armL: [0.03, 0.1, 0.05, 0.3], armR: [0.03, 0.08, 0.05, 0.3], legL: [0.05, -0.06, 0, 0.5], legR: [0.05, -0.1, 0, 0.5] })],
      [0.08, posture(FLYING, { gaze: [0.04, 0, 0.25], jaw: [0.5], armL: [0.04, 0.25, 0.06, -0.1], armR: [0.04, 0.2, 0.08, -0.1], legL: [0.04, -0.26, 0, 1], legR: [0.04, -0.3, 0.02, 1], rags: [0.9, 0.2] })],
      // Along the floor, its head on one side, to get a leg between its teeth.
      [0.2, posture(FLYING, { gaze: [0.06, 0.1, 0.75], jaw: [0.9], armL: [0.05, 0.3, 0.1, -0.2], armR: [0.05, 0.24, 0.1, -0.2], legL: [0.04, -0.28, 0.06, 1.2], legR: [0.04, -0.32, 0.07, 1.2], rags: [1.2, 0.2] })],
      [0.29, posture(FLYING, { gaze: [0.05, 0.05, 0.7], jaw: [0.85], loin: [0.05, 0, 0], armL: [0.05, 0.28, 0.08, -0.2], armR: [0.05, 0.26, 0.08, -0.2], legL: [0.04, -0.12, 0.12, 1], legR: [0.04, -0.18, 0.12, 1] })],
      [0.35, posture(FLYING, { gaze: [0, -0.35, 0.5], jaw: [0], loin: [-0.12, 0, 0], armL: [0.05, 0.26, 0.03, -0.2], armR: [0.05, 0.26, 0.04, -0.2], legL: [0.04, 0.06, 0.12, 0.7], legR: [0.04, 0.02, 0.12, 0.7], swing: [0.4, 0] })],
      [0.44, posture(STAND, { gaze: [0.08, -0.1, 0.1], jaw: [0.1], loin: [-0.26, 0, 0], ears: [0.7, 0.7], tail: [0.4, 0, 0.3], armL: [0.05, 0.22, 0, -0.1], armR: [0.05, 0.18, 0, -0.1], legL: [0.04, 0.22, 0.08, 0.4], legR: [0.04, 0.17, 0.06, 0.4], rags: [0.5, 0.7], swing: [0.8, 0] })],
    ],
  },
  spring: { seconds: 0.6, loops: false, keys: PUSHED },
  recoil: { seconds: 0.6, loops: false, keys: PUSHED },
  sprawl: {
    seconds: 1.9, loops: false, keys: [
      [0, posture(STAND, { gaze: [0.1, 0, 0], jaw: [0.1], loin: [-0.2, 0, 0], ears: [0.7, 0.7], tail: [0.4, 0, 0.3], armL: [0.04, 0.24, 0, -0.1], armR: [0.04, 0.18, 0, -0.1], legL: [0.03, 0.18, 0.06, 0.2], legR: [0.03, 0.14, 0.05, 0.2], rags: [0.5, 0.9], swing: [0.8, 0] })],
      // It slides to its right by now: that side's paws brace, and its body leans away from them.
      [0.14, posture(STAND, { breast: [0.03, 0.06], gaze: [0, 0.6, 0.2], neck: [0.12], jaw: [0.5], loin: [-0.1, -0.35, -0.1], ears: [0.2, 0.2], tail: [0.2, -0.6, 0], armL: [0.0, 0.16, 0, 0], armR: [0.18, 0.14, 0, 0], legL: [-0.02, 0.1, 0, 0], legR: [0.24, 0.06, 0, 0], rags: [0.2, 0.9], swing: [0.2, -0.7] })],
      [0.32, posture(STAND, { breast: [0.02, 0.04], gaze: [0, 0.7, 0.1], neck: [0.16], jaw: [0.65], loin: [-0.08, -0.2, 0], ears: [0.1, 0.1], tail: [0.4, -0.5, 0], armL: [0.02, 0.18, 0.06, 0.2], armR: [0.14, 0.12, 0, 0], legL: [0.02, 0.12, 0.05, 0.2], legR: [0.18, 0.08, 0, 0], rags: [0, 0.6], swing: [0, -0.5] })],
      // The paws are gone from under it.
      [0.5, posture(LYING, { gaze: [0.2, 0.1, -0.1], ribs: [0.75], rags: [0, 0.75], armL: [0, 0.5, 0.36, 0], legL: [0, -0.25, 0.24, 0.3] })],
      // Its legs run on in the air;
      [0.66, posture(LYING, { armL: [0, 0.48, 0.16, 0.9], legL: [0, -0.06, 0.12, 1.1], armR: [0, 0.42, 0.16, 0.4], legR: [0, -0.26, 0.08, 0.2] })],
      // it heaves itself up, its nose first, and falls back,
      [0.88, posture(LYING, { gaze: [-0.35, 0.5, -0.2], jaw: [0.85], loin: [0, 0, -0.1], ribs: [0.72], armL: [0, 0.6, 0.42, -0.3], legL: [0, -0.28, 0.26, 0.2], armR: [0, 0.34, 0.12, 1], legR: [0, -0.08, 0.08, 1], rags: [0.1, 0.6] })],
      [1.04, posture(LYING, { gaze: [0.35, 0.2, -0.45], jaw: [0.1], ribs: [0.5], armL: [0, 0.5, 0.18, 0.8], legL: [0, -0.1, 0.12, 0.9], armR: [0, 0.46, 0.12, 0.1], legR: [0, -0.24, 0.08, 0.3], rags: [0.1, 0] })],
      [1.24, posture(LYING, { gaze: [0.1, 0.35, -0.5], armL: [0, 0.58, 0.36, -0.1], legL: [0, -0.26, 0.22, 0.3], armR: [0, 0.38, 0.12, 0.8], legR: [0, -0.12, 0.08, 0.9] })],
      [1.44, posture(LYING, { gaze: [-0.1, 0.35, -0.3], ribs: [0.5], armL: [0, 0.46, 0.18, 0.5], legL: [0, -0.12, 0.1, 0.7] })],
      // Breast first, then the rump, as dogs get up.
      [1.64, posture(STAND, { gaze: [0, 0.3, 0], jaw: [0.3], loin: [-0.15, 0, 0.1], ears: [0.4, 0.4], tail: [-0.3, 0, 0], armL: [0.08, 0.14, 0, 0], armR: [0.06, 0.06, 0, 0], legL: [0.08, 0.12, 0, 0.1], legR: [0.08, 0.1, 0, 0.1], ribs: [0.08], rags: [0, 0.2] })],
      [1.78, posture(STAND, { gaze: [0.05, 0.1, 0.15], jaw: [0.2], loin: [0.12, 0, 0], ears: [0.8, 0.2], armL: [0.05, 0.1, 0, 0], armR: [0.05, 0.06, 0, 0], legL: [0.06, 0.04, 0, 0], legR: [0.06, 0, 0, 0], rags: [0, 0.35] })],
      [1.9, posture(RUNNING, { rags: [0.2, 0.1], legL: [0, 0.02, 0, 0.1], legR: [0, 0.04, 0, 0.1], armL: [0, 0.06, 0.02, 0.1], armR: [0, 0.03, 0, 0] })],
    ],
  },
  flinch: {
    seconds: 0.25, loops: false, keys: [
      [0, RUNNING],
      [0.07, posture(RUNNING, { breast: [0.03, 0.12], gaze: [0.35, 0.3, 0.3], jaw: [0.5], loin: [-0.12, 0.15, 0], ears: [1.1, 1.1], armL: [0.05, 0.14, 0, 0], armR: [0.05, 0.02, 0.06, 0.6], tail: [-0.8, 0, 0], ribs: [0.12], rags: [0.4, 0.8], swing: [0.7, 0.4] })],
      [0.25, RUNNING],
    ],
  },
  stagger: {
    seconds: 0.85, loops: false, keys: [
      [0, RUNNING],
      // The shot goes through the tangle: everything that hangs on it cramps.
      [0.1, posture(STAND, { gaze: [-0.75, 0.2, 0.2], jaw: [0.85], loin: [-0.25, 0.1, 0], ears: [1.1, 1.1], tail: [-1, 0, -0.4], armL: [0.06, 0.12, 0.12, 0.5], armR: [0.02, 0.06, 0.16, 0.7], legL: [0.08, 0.04, 0, 0], legR: [0.08, -0.02, 0, 0], ribs: [0.3], rags: [0.2, 0.9], swing: [1, 0.5] })],
      // Down on its elbows.
      [0.3, posture(STAND, { gaze: [0.5, 0.1, 0.3], jaw: [0.4], loin: [0.05, 0, -0.1], ears: [0.9, 0.9], tail: [-0.9, 0, -0.2], armL: [0.08, 0.1, 0, 0], armR: [0.03, -0.12, 0, 1.2], legL: [0.12, 0.02, 0, 0], legR: [0.08, -0.04, 0, 0], ribs: [0.22], rags: [0, 0.4], swing: [-0.8, -0.4] })],
      [0.48, posture(STAND, { gaze: [0.45, -0.25, -0.3], jaw: [0.25], loin: [0.02, 0, 0], ears: [0.5, 0.9], tail: [-0.8, 0, 0], armL: [0.08, 0.1, 0, 0], armR: [0.03, -0.1, 0, 1.1], legL: [0.12, 0.02, 0, 0], legR: [0.08, -0.04, 0, 0], ribs: [0.14], swing: [0.4, 0.2] })],
      [0.66, posture(STAND, { gaze: [0.2, 0.2, 0.2], jaw: [0.2], ears: [0.8, 0.3], tail: [-0.4, 0, 0], armL: [0.06, 0.08, 0, 0], armR: [0.05, 0.05, 0.05, 0.3], legL: [0.08, 0.02, 0, 0], legR: [0.06, 0, 0, 0], ribs: [0.05] })],
      [0.85, posture(STAND, { armL: [0.03, 0.05, 0, 0], armR: [0.03, 0.05, 0, 0], legL: [0.03, 0.02, 0, 0], legR: [0.03, 0, 0, 0], ears: [0.4, 0.4] })],
    ],
  },
  death: {
    seconds: 1.4, loops: false, keys: [
      [0, STAND],
      [0.12, posture(STAND, { gaze: [-0.95, 0, 0.1], jaw: [0.95], loin: [-0.2, 0, 0], ears: [1.1, 1.1], tail: [-0.8, 0, -0.4], armL: [0.05, 0.1, 0.1, 0.5], armR: [0.02, 0.05, 0.14, 0.7], ribs: [0.4], rags: [0.1, 1], swing: [1.1, 0.3] })],
      [0.36, posture(STAND, { gaze: [0.2, 0.2, 0], jaw: [0.6], loin: [-0.1, 0, 0.1], ears: [0.8, 0.8], tail: [-0.6, 0, 0], armL: [0.1, 0.12, 0, 0], armR: [0, -0.1, 0, 1], legL: [0.12, 0.05, 0, 0], legR: [-0.02, 0.05, 0, 0.2], ribs: [0.3], rags: [0, 0.6], swing: [-0.6, 0] })],
      [0.56, posture(LYING, { gaze: [0.3, 0, 0.1], jaw: [0.4], ribs: [0.7], rags: [0, 0.8], armR: [0, 0.22, 0.3, 0.1], armL: [0, 0.3, 0.2, 0.4], legL: [0, 0.06, 0.2, 0.5] })],
      [0.72, posture(LYING, { gaze: [0.2, 0, 0.1], jaw: [0.6], ribs: [0.95], armR: [0, 0.2, 0.3, 0.1], armL: [0, 0.26, 0.1, 0.7], legL: [0, -0.05, 0.06, 0.8] })],
      [1.4, posture(LYING, { gaze: [0.2, 0, 0.1], jaw: [0.65], ribs: [1.15], armL: [0, 0.3, 0.06, 0.7], legL: [0, -0.1, 0.05, 0.8], armR: [0, 0.22, 0.3, 0.1], legR: [0, -0.16, 0.1, 0.8] })],
    ],
  },
};

/** Breathing, rib after rib, and a nose that goes down to the floor now and then, comes up with a start, and a shiver. */
function idle(rig: Rig, stance: Stance, { time, seed }: Moment, flutter: (n: number) => number): void {
  const round = ACTS.idle!.seconds;
  const t = share(time / round + seed * 0.37) * round;
  const breath = Math.sin((time * TAU) / 1.2 + seed);
  const sniffs = smooth(1.1, 1.6, t) * (1 - smooth(2.5, 2.62, t));
  const starts = hump(2.55, 3.1, t);
  const shiver = hump(2.75, 3.25, t) * Math.sin(t * 70);
  const nose = sniffs * 0.06 * Math.sin(t * 21);
  take(rig, { up: stance.up + 0.006 * breath - 0.05 * sniffs, forth: stance.forth, nod: 0.12 * sniffs, tip: 0.035 * shiver, neck: 0.95 * sniffs - 0.12 * starts + nose }, {
    ...PAINTED, gaze: [0.75 * sniffs - 0.08 * starts, lerp(0.04, 0.3, sniffs) + 0.25 * starts, 0.05 * shiver], jaw: [lerp(0.55 + 0.05 * breath, 0.08, sniffs)],
    ears: [0.5 * hump(0.7, 0.95, t) - 0.12 * starts + 0.25 * sniffs, -0.3 + 0.4 * sniffs - 0.12 * starts + 0.5 * hump(3.2, 3.4, t)],
    loin: [0, PAINTED.loin[1], 0.05 * shiver], tail: [0.08 * breath + 0.25 * starts, -0.22 + 0.12 * Math.sin(time * 1.9), 0.05 + 0.1 * starts], swing: [0.05 * Math.sin(time * 2.3), 0.07 * Math.sin(time * 1.7 + 1)], ribs: [0.022 * breath],
    rags: [0.05 * breath, 0.04 + 0.2 * hump(2.7, 3.3, t)],
  }, flutter);
  for (const i of [0, 1, 2, 3, 4]) for (const [side, way] of [["L", 1], ["R", -1]] as const) rig.turn(`rib${i}${side}`, 0, 0, way * 0.035 * Math.sin((time * TAU) / 1.2 + seed - i * 0.55));
}

/** Round him: it leans in, and its head stays turned to him while its legs run on. */
function run(rig: Rig, stance: Stance, inner: 1 | 0 | -1, { way, seed, time }: Moment, flutter: (n: number) => number): void {
  const p = way / GALLOP.stride + seed * 0.37;
  const { paws, gathered, up, nod } = gallop(p, inner === -1 ? -1 : 1, inner);
  const lag = Math.cos(TAU * (p - 1.02));
  take(rig, { ...stance, up: stance.up + up, nod: stance.nod + nod, tip: -0.16 * inner, neck: stance.neck - nod * 0.8 }, {
    ...STAND, ...paws, breast: [0.075 * inner, 0.05 * inner], loin: [0.03 - 0.36 * gathered, 0.16 * inner, 0],
    neck: [0.5 * inner], gaze: [0.03, 0.62 * inner, -0.12 * inner], jaw: [0.3 + 0.1 * gathered], ears: [0.62 + 0.1 * lag, 0.62 - 0.1 * lag],
    tail: [-0.5 + 0.22 * lag, 0.25 * inner + 0.06 * Math.sin(time * 9 + seed), 0.12 - 0.2 * gathered], ribs: [0.03 * gathered], rags: [0.85 + 0.2 * lag, 0.22 - 0.22 * gathered], swing: [-0.3 * lag, 0.22 * inner],
  }, (n) => flutter(n) * 1.8);
}

/** A drawing on the floor: it folds up at the line of its paws, thin as paper, takes on a body, and shakes itself. */
function rise(rig: Rig, stance: Stance, t: number, flutter: (n: number) => number): void {
  const flat = through([[0, 1.5], [0.34, 1.5], [0.4, 1.56], [0.62, -0.1], [0.72, 0.05], [0.8, 0]], t);
  const thick = through([[0, 0.03], [0.5, 0.04], [0.68, 1.22], [0.78, 0.92], [0.86, 1]], t);
  const shakes = hump(0.76, 1.1, t) * Math.sin((t - 0.76) * 58);
  const crouch = hump(0.56, 0.84, t);
  take(rig, { ...stance, up: -0.09 * crouch, tip: 0.13 * shakes, neck: 0.25 * crouch + 0.1 * hump(0.76, 1.1, t), nod: 0 }, {
    ...PAINTED, breast: [0, PAINTED.breast[1] * smooth(0.6, 0.9, t)], loin: [0, PAINTED.loin[1] * smooth(0.6, 0.9, t), -0.2 * shakes], gaze: [0.12 * crouch, 0.04, -0.4 * hump(0.74, 1.08, t) * Math.sin((t - 0.79) * 58)],
    jaw: [lerp(0.12, 0.55, smooth(0.8, 1, t))], ears: [0.4 * crouch + 0.35 * shakes, 0.4 * crouch - 0.35 * shakes], tail: [0, -0.3 + 0.4 * shakes, 0], rags: [0, 0.1 + 0.6 * hump(0.74, 1.1, t)], swing: [0, 0.5 * shakes],
  }, flutter);
  rig.size("root", thick, 1, 1).turn("root", 0, 0, flat).move("root", 0.5 * Math.sin(Math.max(0, flat)), 0.02 + 0.02 * Math.sin(Math.max(0, flat)), 0);
}

export const creature: Creature = {
  name: "hound",
  height: 1.05,
  shadow: 0.42,
  bones: BONES,
  parts: houndParts,
  acts: ACTS,
  pose(rig, act, t, moment) {
    const stance = stanceOf(act, t);
    const { time, seed } = moment;
    const flutter = (n: number): number => Math.sin(time * (5.3 + (n % 5) * 0.9) + n * 2.1 + seed) * 0.7 + 0.3 * Math.sin(time * 13 + n * 4 + seed);
    if (act === "idle") return idle(rig, stance, moment, flutter);
    if (act === "run" || act === "runL" || act === "runR") return run(rig, stance, act === "runL" ? 1 : act === "runR" ? -1 : 0, moment, flutter);
    if (act === "rise") return rise(rig, stance, t, flutter);
    const { keys } = ACTS[act] ?? {};
    if (!keys) return take(rig, stance, STAND);
    const p = between(keys, t);
    // The growl goes through all of it.
    const growl = act === "windup" ? smooth(0.2, 0.3, t) * (1 - 0.6 * smooth(0.58, 0.66, t)) : act === "snarl" ? smooth(0.22, 0.3, t) * (1 - 0.6 * smooth(0.7, 0.8, t)) : 0;
    const shakes = growl * Math.sin(t * 118);
    take(rig, { ...stance, tip: stance.tip + 0.012 * shakes }, { ...p, jaw: [p.jaw[0] + 0.035 * shakes], gaze: [p.gaze[0], p.gaze[1], p.gaze[2] + 0.02 * shakes], rags: [p.rags[0], p.rags[1] + 0.05 * shakes] }, flutter);
    if (act === "death") {
      // What is left is a drawing again.
      const k = smooth(0.7, 1.05, t);
      rig.size("root", 1 + 0.12 * k, lerp(1, 0.07, k), 1 + 0.12 * k);
    }
  },
  glow(act, t, { time, seed }): Glow {
    const ember = 0.95 + 0.12 * Math.sin(time * 6.1 + seed * 2);
    const amber = 1 + 0.12 * Math.sin(time * 3.7 + seed);
    const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
    const blaze = 2.5 + 0.3 * Math.sin(time * 60);
    switch (act) {
      case "windup": return lit(amber + 0.5 * smooth(0.1, 0.4, t), lerp(ember, blaze, smooth(0, 0.14, t)));
      case "snarl": return lit(amber + 0.5 * smooth(0.1, 0.4, t), lerp(ember, blaze, smooth(0, 0.18, t)));
      case "leap": case "snap": return lit(1.7, 2.6);
      case "spring": case "recoil": return lit(lerp(1.6, amber, smooth(0, 0.5, t)), lerp(2.6, ember, smooth(0, 0.3, t)));
      case "sprawl": return lit(lerp(1.7, 2.3 + 0.25 * Math.sin(time * 11), smooth(0.1, 0.5, t)) * (1 - 0.4 * smooth(1.6, 1.9, t)), lerp(1.8, 0.55, smooth(0, 0.4, t)));
      case "flinch": return lit(1.6, ember);
      case "stagger": return lit(1.9, 0.5 * ember);
      case "rise": return lit(smooth(0.55, 0.8, t), 2 * smooth(0.6, 0.72, t) * (1 - 0.5 * smooth(0.8, 1.1, t)), 1 - smooth(0, 0.32, t));
      case "death": return lit(2.2 * (1 - smooth(0.4, 1, t)), 1.8 * (1 - smooth(0.05, 0.5, t)), smooth(0.85, 1.4, t));
      default: return act === "idle" ? lit(amber, ember) : lit(1.5 * amber, 1.25 * ember);
    }
  },
};

/** Paws, rags, ears and the tail are not its body. */
export const loose = /arm|fore|paw|thigh|shin|hock|toes|Cloth|ear|tail/;
export const effects = effectsOf(creature);
