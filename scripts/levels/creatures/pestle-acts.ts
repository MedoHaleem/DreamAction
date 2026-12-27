import "../../../src/levels/foes";
import { Quaternion } from "three";
import { HOP, PESTLE, pestle } from "../../../src/levels/foes/pestle";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { add, between, carry, clutches, type Grip, hangs, holds, PAWS, reachFor, STAFF, stand, sub } from "./pestle-rig";
import { LIDS } from "./pestle-shape";
import { TURN } from "./terror-kit";

/** How the Pestle moves: the feet and the pestle bear it, the bowl follows them with all its weight, and the powder follows the bowl. */

const { stamp, grind, broken, sneezes } = PESTLE;
const { tune } = pestle;
export const DIES = { falls: 0.32, lands: 0.66, burns: 0.85, seconds: 1.7 } as const;
export const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 5.2, loops: true }, hop: { seconds: HOP.long / tune.speed, loops: true }, rise: { seconds: tune.rise, loops: false },
  windup: { seconds: stamp.warn, loops: false }, stamp: { seconds: stamp.lasts, loops: false }, rest: { seconds: stamp.rest, loops: false },
  grind: { seconds: grind.warn, loops: false }, puff: { seconds: grind.lasts, loops: false }, settle: { seconds: grind.rest, loops: false },
  flinch: { seconds: tune.flinch, loops: false }, stagger: { seconds: tune.stagger, loops: false }, broken: { seconds: broken, loops: false }, death: { seconds: DIES.seconds, loops: false },
};
/** What a body in a fight knows of itself: metres it has hopped, and how much of its powder is left. */
export interface Told { hopped: number; powder: number }

type Keys = readonly (readonly [second: number, value: number])[];
const read = (keys: Keys | undefined, t: number, or = 0): number => (keys ? flow(keys, t) : or);

/** What an act does to the bowl: up, forwards and to its left in metres; nodding, turning to its left, tipping its left side up. */
interface Score { up?: Keys; on?: Keys; side?: Keys; nod?: Keys; spin?: Keys; tip?: Keys; lids?: Keys }
const LAZY = 0.6;
const { hits } = stamp;
const SCORES: Readonly<Record<string, Score>> = {
  // Down first, as whoever lifts something heavy; then up behind it, leaned back under its weight.
  windup: {
    up: [[0, 0], [0.2, -0.075], [0.3, -0.07], [0.66, 0.05], [1, 0.07]], on: [[0, 0], [0.22, 0.05], [0.66, -0.1], [1, -0.13]], side: [[0, 0], [0.2, 0.05], [0.7, -0.06], [1, -0.07]],
    nod: [[0, 0], [0.22, 0.11], [0.68, -0.15], [1, -0.19]], tip: [[0, 0], [0.22, -0.06], [0.7, 0.06], [1, 0.075]], spin: [[0, 0], [0.24, 0.1], [0.7, -0.13], [1, -0.16]], lids: [[0, LAZY], [0.2, 0.35], [0.6, 0.8], [1, 0.85]],
  },
  stamp: {
    up: [[0, 0.07], [0.05, 0.1], [hits, -0.05], [0.18, -0.09], [0.3, -0.03], [stamp.lasts, -0.045]], on: [[0, -0.13], [hits, 0.1], [0.2, 0.13], [stamp.lasts, 0.09]], side: [[0, -0.07], [hits, 0.03], [stamp.lasts, 0.02]],
    nod: [[0, -0.19], [0.03, -0.18], [hits, 0.17], [0.19, 0.21], [0.33, 0.1], [stamp.lasts, 0.12]], tip: [[0, 0.075], [hits, -0.06], [0.22, -0.04], [stamp.lasts, -0.05]], spin: [[0, -0.16], [hits, 0.12], [0.24, 0.1], [stamp.lasts, 0.09]], lids: [[0, 0.85], [hits, 0.1], [0.2, 0.15], [stamp.lasts, 0.7]],
  },
  // It hangs on its pestle, tugs once in vain, and has it out at the second go.
  rest: {
    up: [[0, -0.045], [0.4, -0.07], [0.55, -0.02], [0.68, -0.06], [0.86, 0.035], [1.02, -0.04], [1.18, 0]], on: [[0, 0.09], [0.4, 0.08], [0.55, 0.02], [0.68, 0.07], [0.88, -0.09], [1.1, 0.01], [1.25, 0]],
    nod: [[0, 0.12], [0.36, 0.13], [0.55, -0.02], [0.68, 0.09], [0.88, -0.13], [1.08, 0.04], [1.25, 0]], tip: [[0, -0.05], [0.4, -0.03], [0.58, 0.03], [0.7, -0.02], [0.9, 0.05], [1.12, -0.015], [1.27, 0]], spin: [[0, 0.09], [0.6, 0.02], [0.9, -0.06], [1.2, 0]], lids: [[0, 0.7], [0.4, 0.55], [0.55, 0.3], [0.68, 0.6], [0.84, 0.3], [1, 0.75], [1.3, LAZY]],
  },
  grind: {
    up: [[0, 0], [0.12, -0.06], [0.34, 0.03], [0.48, -0.05], [0.6, -0.03], [grind.warn, -0.03]], side: [[0, 0], [0.14, 0.05], [0.4, -0.05], [0.6, -0.02], [grind.warn, -0.02]],
    nod: [[0, 0], [0.13, 0.07], [0.33, -0.06], [0.5, 0.03], [grind.warn, 0.03]], tip: [[0, 0], [0.13, -0.08], [0.36, 0.09], [0.52, 0.03], [grind.warn, 0.03]], lids: [[0, LAZY], [0.12, 0.3], [0.22, 0.3], [grind.opens, 1.04], [grind.warn, 1.04]],
  },
  puff: { up: [[0, -0.03], [0.05, 0.02], [0.12, -0.11], [0.26, 0.01], [grind.lasts, -0.01]], side: [[0, -0.02], [grind.lasts, -0.02]], nod: [[0, 0.03], [0.05, -0.03], [0.12, 0.08], [0.28, 0], [grind.lasts, 0.02]], tip: [[0, 0.03], [grind.lasts, 0.03]], lids: [[0, 1.04], [0.16, 1.04], [0.26, 0.45], [grind.lasts, 0.7]] },
  settle: {
    up: [[0, -0.01], [0.2, -0.05], [0.44, 0.035], [0.72, -0.02], [0.84, -0.045], [1.02, 0]], side: [[0, -0.02], [0.4, -0.06], [0.78, 0.04], [1.05, 0]],
    nod: [[0, 0.02], [0.42, -0.05], [0.8, 0.05], [1.04, 0]], tip: [[0, 0.03], [0.4, 0.09], [0.8, -0.055], [1.05, 0]], lids: [[0, 0.7], [0.4, 0.45], [1, LAZY]],
  },
  flinch: { up: [[0, 0], [0.07, -0.03], [0.3, 0]], on: [[0, 0], [0.07, -0.05], [0.3, 0]], nod: [[0, 0], [0.07, -0.08], [0.17, 0.02], [0.3, 0]], lids: [[0, LAZY], [0.05, 0], [0.14, 0.1], [0.3, LAZY]] },
  stagger: {
    up: [[0, 0], [0.12, 0.05], [0.3, -0.08], [0.5, 0.01], [0.66, -0.03], [0.9, 0]], on: [[0, 0], [0.16, -0.17], [0.4, -0.13], [0.9, 0]], side: [[0, 0], [0.3, -0.05], [0.6, 0.04], [0.9, 0]],
    nod: [[0, 0], [0.13, -0.24], [0.34, 0.07], [0.52, -0.05], [0.9, 0]], tip: [[0, 0], [0.18, 0.1], [0.42, -0.09], [0.64, 0.05], [0.9, 0]], spin: [[0, 0], [0.18, 0.16], [0.5, -0.08], [0.9, 0]], lids: [[0, LAZY], [0.06, 0], [0.3, 0.15], [0.42, 0.9], [0.55, 0.4], [0.9, LAZY]],
  },
  // Powder in its eye: twice it draws breath, each time further back; then it sneezes, and swims for a while.
  broken: {
    up: [[0, -0.03], [0.1, 0.05], [0.24, -0.06], [0.45, 0.03], [0.56, 0], [0.86, 0.09], [sneezes - 0.02, 0.09], [sneezes + 0.08, -0.07], [1.2, 0.05], [1.4, -0.05], [1.7, -0.01], [broken, 0]],
    on: [[0, 0], [0.12, -0.12], [0.45, -0.09], [0.86, -0.17], [sneezes + 0.08, 0.16], [1.22, -0.13], [1.5, 0], [broken, 0]], side: [[0, -0.02], [0.4, 0], [1.3, 0], [1.6, -0.08], [1.95, 0.07], [2.25, -0.02], [broken, 0]],
    nod: [[0, 0.03], [0.1, -0.12], [0.24, 0.07], [0.45, -0.14], [0.56, -0.07], [0.86, -0.3], [sneezes - 0.02, -0.31], [sneezes + 0.08, 0.34], [1.22, -0.12], [1.42, 0.09], [1.7, 0], [broken, 0]],
    tip: [[0, 0.03], [0.14, 0.12], [0.4, -0.03], [0.9, 0.02], [1.3, 0], [1.58, 0.11], [1.92, -0.1], [2.22, 0.04], [broken, 0]], spin: [[0, 0], [0.8, -0.1], [1.05, 0.08], [1.55, -0.14], [1.95, 0.12], [2.3, 0], [broken, 0]],
    lids: [[0, 1.04], [0.07, 0], [0.16, 0.35], [0.24, 0.05], [0.45, 0.75], [0.56, 0.45], [0.84, 1], [sneezes - 0.04, 0.95], [sneezes + 0.05, 0], [1.14, 0], [1.34, 0.85], [2.3, 0.75], [broken, LAZY]],
  },
  rise: { spin: [[0, -1.5], [0.7, -0.05], [0.9, 0]], nod: [[0, 0], [0.66, -0.05], [0.84, 0.08], [1.04, -0.015], [1.2, 0]], lids: [[0, 0], [0.86, 0], [1.02, 0.8], [1.2, LAZY]] },
  // It goes over to its right, slowly at first and then like a stone.
  death: {
    up: [[0, 0], [0.12, 0.04], [0.3, 0.05], [0.56, 0.42], [DIES.lands, 0.35], [0.78, 0.4], [0.92, 0.35], [1.7, 0.35]], side: [[0, 0], [0.2, 0.06], [DIES.falls, 0.02], [DIES.lands, -0.5], [1, -0.56], [1.7, -0.56]], on: [[0, 0], [0.14, -0.08], [0.7, 0.05], [1.7, 0.05]],
    nod: [[0, 0], [0.12, -0.16], [0.36, 0.04], [0.8, 0], [1.7, 0]], tip: [[0, 0], [0.16, -0.12], [DIES.falls, 0.14], [DIES.lands, 1.56], [0.78, 1.46], [0.92, 1.57], [1.7, 1.57]], spin: [[0, 0], [0.7, 0.18], [1.7, 0.2]], lids: [[0, LAZY], [0.08, 1], [0.5, 1], [0.7, 0.35], [1, 0], [1.7, 0]],
  },
};

/** Where the pestle is: its tip, how far its head leans forwards and to its left, and how far above the tip the hand is. `in` is how much of it goes with the bowl. */
interface Held { x: Keys; y: Keys; z: Keys; fore?: Keys; left?: Keys; grip?: Keys; roll?: Keys; in?: Keys }
const [SX, , SZ] = STAFF;
const GRIP = 1.25;
const { forth: HZ, left: HX } = stamp.at;
/** In the bowl, before it is stirred. */
const POT = { x: 0.04, y: 1.33, z: 0.02, left: 0.5, grip: 0.74 } as const;
const HELD: Readonly<Record<string, Held>> = {
  windup: {
    x: [[0, SX], [0.2, 0.86], [0.45, 0.62], [0.72, 0.36], [1, 0.33]], y: [[0, 0], [0.14, 0.03], [0.26, 0.12], [0.68, 1.12], [0.82, 1.2], [1, 1.24]], z: [[0, SZ], [0.24, 0.62], [0.5, 1.02], [0.72, 0.98], [1, 0.94]],
    fore: [[0, 0], [0.24, 0.12], [0.6, -0.14], [1, -0.24]], left: [[0, 0], [0.3, -0.06], [0.7, 0.08], [1, 0.1]], grip: [[0, GRIP], [0.12, GRIP], [0.42, 0.66], [1, 0.62]], roll: [[0, 0], [0.5, 0.6], [1, 0.7]],
  },
  stamp: { x: [[0, 0.33], [hits, HX], [0.5, HX]], y: [[0, 1.24], [0.03, 1.25], [hits, 0], [0.5, 0]], z: [[0, 0.94], [hits, HZ], [0.5, HZ]], fore: [[0, -0.24], [hits, 0.05], [0.2, 0.08], [0.5, 0.05]], left: [[0, 0.1], [hits, 0.02], [0.5, 0.02]], grip: [[0, 0.62], [hits, 0.7], [0.5, 0.78]], roll: [[0, 0.7], [0.5, 0.6]] },
  rest: {
    x: [[0, HX], [0.76, HX], [0.95, 0.46], [1.14, 0.76], [1.28, SX]], y: [[0, 0], [0.76, 0], [0.92, 0.26], [1.06, 0.2], [1.2, 0], [1.35, 0]], z: [[0, HZ], [0.76, HZ], [0.95, 1], [1.16, 0.62], [1.28, SZ]],
    fore: [[0, 0.05], [0.4, 0.08], [0.55, -0.06], [0.68, 0.05], [0.88, -0.16], [1.1, 0.03], [1.28, 0]], left: [[0, 0.02], [0.46, -0.05], [0.58, 0.07], [0.7, -0.03], [0.9, 0.1], [1.25, 0]], grip: [[0, 0.78], [0.76, 0.8], [1.22, GRIP]], roll: [[0, 0.6], [0.8, 0.5], [1.25, 0]],
  },
  grind: {
    x: [[0, SX], [0.12, 0.86], [0.26, 0.96], [0.36, 0.55], [0.48, POT.x], [1.2, POT.x]], y: [[0, 0], [0.08, 0.05], [0.29, 1.62], [0.36, 1.66], [0.49, POT.y], [1.2, POT.y]], z: [[0, SZ], [0.24, 0.42], [0.46, POT.z], [1.2, POT.z]],
    left: [[0, 0], [0.14, 0.1], [0.34, 0.3], [0.5, POT.left], [1.2, POT.left]], grip: [[0, GRIP], [0.05, GRIP], [0.28, 0.46], [0.5, POT.grip], [1.2, POT.grip]], in: [[0, 0], [0.4, 0], [0.5, 1], [1.2, 1]],
  },
  puff: { x: [[0, POT.x], [0.45, POT.x]], y: [[0, POT.y], [0.05, POT.y + 0.12], [0.12, POT.y - 0.05], [0.24, POT.y + 0.02], [0.45, POT.y]], z: [[0, POT.z], [0.45, POT.z]], left: [[0, POT.left], [0.45, POT.left]], grip: [[0, POT.grip], [0.45, POT.grip]], in: [[0, 1], [0.45, 1]] },
  settle: {
    x: [[0, POT.x], [0.16, POT.x], [0.38, 0.6], [0.5, 0.95], [0.74, 0.84], [0.9, SX]], y: [[0, POT.y], [0.1, POT.y], [0.3, 1.62], [0.4, 1.64], [0.52, 1.2], [0.78, 0], [1.1, 0]], z: [[0, POT.z], [0.2, POT.z], [0.6, 0.48], [0.86, SZ]],
    left: [[0, POT.left], [0.2, 0.42], [0.5, 0.18], [0.8, 0]], grip: [[0, POT.grip], [0.3, 0.48], [0.56, 0.72], [0.9, GRIP]], in: [[0, 1], [0.1, 1], [0.26, 0], [1.1, 0]],
  },
  broken: {
    x: [[0, POT.x], [0.1, 0.4], [0.22, 0.98], [0.42, 0.95], [2.2, 0.95], [2.42, SX]], y: [[0, POT.y], [0.1, 1.66], [0.2, 1.55], [0.42, 0], [0.9, 0], [2.2, 0], [2.3, 0.05], [2.42, 0]], z: [[0, POT.z], [0.24, 0.4], [0.42, 0.45], [2.2, 0.45], [2.42, SZ]],
    fore: [[0, 0], [0.45, 0], [0.88, -0.1], [1.03, 0.1], [1.3, -0.03], [2.4, 0]], left: [[0, POT.left], [0.2, 0.32], [0.45, -0.08], [0.9, -0.1], [1.5, -0.14], [1.95, -0.02], [2.4, 0]], grip: [[0, POT.grip], [0.16, 0.48], [0.45, 1.1], [2.2, 1.1], [2.42, GRIP]],
  },
  stagger: { x: [[0, SX], [0.2, 0.93], [0.6, 0.9], [0.85, SX]], y: [[0, 0], [0.12, 0.14], [0.26, 0], [0.62, 0], [0.74, 0.05], [0.85, 0]], z: [[0, SZ], [0.22, 0.36], [0.6, 0.38], [0.85, SZ]], fore: [[0, 0], [0.16, -0.16], [0.4, 0.05], [0.85, 0]], left: [[0, 0], [0.2, -0.1], [0.85, 0]] },
  rise: { x: [[0, SX]], y: [[0, -2.1], [0.36, 0.3], [0.5, 0.28], [0.62, 0], [1.2, 0]], z: [[0, SZ]] },
  // It slips out of its hand and falls the other way.
  death: { x: [[0, SX], [0.3, 0.84], [0.7, 0.95], [1.7, 0.98]], y: [[0, 0], [0.3, 0], [0.62, 0.14], [0.74, 0.13], [1.7, 0.13]], z: [[0, SZ], [1.7, 0.6]], fore: [[0, 0], [0.3, 0.1], [0.72, 0.5], [1.7, 0.5]], left: [[0, 0], [0.25, 0.05], [0.72, 1.52], [0.84, 1.44], [0.96, 1.52], [1.7, 1.52]] },
};

/** How far round it has stirred. Before each second at which a cloud comes it has gone round once, in as many seconds as lie between two of them. */
const stirred = (t: number): number => TURN * ((t - grind.warn) / grind.every);
/** 0 to 1: how much it stirs. */
const stirs = (act: string, t: number): number => (act === "grind" ? ease(0.46, 0.62, t) : act === "puff" ? 1 - ease(0.02, 0.1, t) : 0);

/** Metres from where a foot would stand: it goes back under the bowl while it stands, and forwards through the air. */
function hopped(k: number): { along: number; up: number } {
  const { long, stands } = HOP;
  if (k < stands) return { along: long * (stands / 2 - k), up: 0 };
  const { along, up } = stride((k - stands) / (1 - stands));
  return { along: long * stands * lerp(-0.5, 0.5, along), up };
}
const whole = (x: number): number => x - Math.floor(x);
const clip = (value: number, most: number): number => Math.min(most, Math.max(-most, value));

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, way, trod = way, speed, surge, turning } = moment;
  const told = moment.own as Told | undefined;
  const score = SCORES[act] ?? {};
  const held = HELD[act];
  const goes = act === "hop";
  const k = whole((told?.hopped ?? trod) / HOP.long);
  const fast = Math.hypot(speed.ahead, speed.left);
  const [ahead, left] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const still = act === "idle" ? 1 : 0;
  const breath = Math.sin(time * 1.7 + seed);
  /** Its habit: now and then it knocks on the floor with its pestle, twice, and listens. */
  const habit = whole(time / 5.2 + seed * 0.37) * 5.2;
  const knock = still * (Math.sin(Math.PI * smooth(3.1, 3.5, habit)) ** 2 + 0.8 * Math.sin(Math.PI * smooth(3.55, 3.9, habit)) ** 2);
  const listens = still * ease(3.9, 4.2, habit) * (1 - ease(4.7, 5.1, habit));
  // One hop: it lands and gives, heaves itself over its feet, and is thrown on.
  const round = (keys: Keys): number => (goes ? flow(keys, k) : 0);
  const heave = round([[0, -0.01], [0.09, -0.065], [HOP.stands, 0.015], [0.66, 0.13], [0.93, 0.035], [1, -0.01]]);
  const rocks = round([[0, -0.06], [0.1, -0.03], [HOP.stands, 0.13], [0.7, 0.03], [1, -0.06]]);
  const waddle = goes ? 0.05 * Math.sin(((told?.hopped ?? trod) / HOP.long) * Math.PI) : 0;
  const stir = stirs(act, t);
  const angle = stirred(act === "puff" ? grind.warn + t : t);
  const held1 = act === "windup" ? 0.006 * smooth(0.7, 0.85, t) * Math.sin(t * 61) : 0;
  const sunk = act === "rise" ? flow([[0, -2.5], [0.16, -2.3], [0.66, 0.16], [0.72, 0.16], [0.84, -0.1], [1.02, 0.02], [1.2, 0]], t) : 0;

  rig.move("bowl",
    read(score.side, t) + rocks * left * 0.4 + still * 0.014 * drift(time, seed + 2, 0.17) - 0.022 * stir * Math.cos(angle),
    read(score.up, t) + heave + sunk + still * (0.008 * breath - 0.012 * knock) + 0.012 * stir * Math.sin(angle * 2) + held1,
    read(score.on, t) + rocks * ahead * 0.45 + still * 0.012 * drift(time, seed + 1, 0.2) - 0.022 * stir * Math.sin(angle));
  rig.turn("bowl",
    read(score.nod, t) + rocks * ahead + still * (0.012 * drift(time, seed + 3, 0.2) + 0.02 * knock) + 0.035 * stir * Math.sin(angle) + 0.006 * clip(surge?.ahead ?? 0, 8) + held1,
    read(score.spin, t) + still * 0.05 * drift(time, seed + 5, 0.12) + 0.05 * stir * Math.sin(angle + 1),
    read(score.tip, t) - rocks * left + waddle + still * (0.012 * drift(time, seed + 4, 0.16) + 0.055 * listens) - 0.035 * stir * Math.cos(angle) + 0.02 * clip(turning ?? 0, 3));

  feet(rig, act, t, { k, ahead, left, goes, sunk });
  look(rig, score, act, t, moment, listens);
  powder(rig, act, t, stir, angle, told?.powder ?? 1);

  // ---------- The pestle ----------
  let [tip, fore, aside]: [Vec3, number, number] = [[SX, 0, SZ], 0, 0];
  let [grip, roll] = [GRIP, 0];
  if (held) {
    tip = [read(held.x, t), read(held.y, t), read(held.z, t)];
    [fore, aside, grip, roll] = [read(held.fore, t), read(held.left, t), read(held.grip, t, GRIP), read(held.roll, t)];
    const within = read(held.in, t);
    if (within > 0) {
      const at = rig.point("bowl", [tip[0] + 0.14 * stir * Math.cos(angle), tip[1] + 0.025 * stir * Math.sin(angle * 2 + 1), tip[2] + 0.14 * stir * Math.sin(angle)]);
      tip = add(tip, sub(at, tip), within);
      aside += 0.17 * stir * Math.cos(angle + 0.5);
      fore += 0.2 * stir * Math.sin(angle + 0.5);
    }
    tip = add(tip, [0, held1 * 2, 0]);
  } else if (goes) {
    // It punts itself along: the pestle stands a little longer than its feet do, and comes forwards as they land.
    const [from, stays] = [whole(k + 0.06), HOP.stands + 0.1];
    const { along, up } = stride(Math.max(0, (from - stays) / (1 - stays)));
    const on = from < stays ? HOP.long * (stays / 2 - from) : HOP.long * stays * lerp(-0.5, 0.5, along);
    // When it goes back or aside, there is less room for it beside the bowl.
    const room = lerp(0.45, 1, Math.max(0, ahead));
    tip = [SX + 0.06 + on * left * 0.5 + 0.05 * up, 0.12 * up, SZ + 0.05 + on * ahead * room];
    fore = Math.atan2(SZ + 0.03 - tip[2] + 0.5 * rocks, 1.25);
    aside = Math.atan2(SX + 0.03 - tip[0], 1.25);
  } else if (still) {
    tip = [SX, 0.13 * knock, SZ];
    fore = 0.015 * drift(time, seed + 6, 0.2) - 0.05 * knock;
  } else if (act === "flinch") fore = 0.5 * read(score.nod, t);
  carry(rig, tip, fore, 0, -aside);

  // ---------- Its hands ----------
  const own = holds(rig, grip, roll);
  if (act === "death") {
    // The hand opens and goes with the arm.
    const loose = ease(0.2, 0.45, t);
    const flung: Grip = { at: rig.point("bowl", [1.2, 1.25, 0.3]), out: [0, 0, -1], forth: [0.3, 0.95, 0] };
    reachFor(rig, 1, between(own, flung, loose));
  } else reachFor(rig, 1, own);
  reachFor(rig, -1, right(rig, act, t, moment, { k, goes, rocks, listens }));
}

/** The free hand: it hangs and swings late, balances the lift, steadies the bowl by its lip, and wipes its eye. */
function right(rig: Rig, act: string, t: number, { time, seed }: Moment, { k, goes, rocks, listens }: { k: number; goes: boolean; rocks: number; listens: number }): Grip {
  const nods = (s: number): number => read(SCORES[act]?.nod, Math.max(0, s));
  const lags = act === "idle" || goes ? 0 : swing(nods, t, { hz: 1.7, damp: 0.35 });
  const swings = goes ? 0.35 * Math.sin((k - 0.25) * TURN) - rocks : 0.05 * drift(time, seed + 9, 0.23) - 0.9 * lags;
  const out = act === "windup" ? flow([[0, 0], [0.24, 0.3], [0.7, 1], [1, 1.05]], t) : act === "stamp" ? 1.05 * (1 - ease(0.02, 0.3, t)) : act === "stagger" ? flow([[0, 0], [0.16, 0.9], [0.5, 0.4], [0.9, 0]], t) : act === "rise" ? 0.5 * (1 - ease(0.8, 1.1, t)) : 0;
  const rest = hangs(rig, [-0.3 * out, 0.42 * out + (goes ? 0.04 * Math.sin(k * TURN) : 0) + 0.3 * listens, -0.05 * out], swings - 0.55 * out);
  if (act === "death") return between(rest, { at: rig.point("bowl", [-0.7, 1.75, 0.35]), out: [0, 1, 0], forth: [-1, 0, 0.2] }, ease(0.08, 0.62, t));
  // How far it is on its way to the lip.
  const lip = act === "grind" ? ease(0.08, 0.5, t) : act === "puff" ? 1 : act === "settle" ? 1 - ease(0.2, 0.75, t) : act === "broken" ? (t < 0.5 ? 1 : 0) : act === "rest" ? ease(0.02, 0.46, t) * (1 - ease(0.88, 1.3, t)) : 0;
  const hold = clutches(rig, 0.78);
  // Its fingers point down as it hangs and up as it holds on, so it goes there in a bow, with its fingers forwards.
  const past: Grip = { at: rig.point("bowl", [-1.12, 1.12, 0.42]), out: [-1, 0, 0], forth: [0, 0.1, 1] };
  const steadied = lip > 0 ? between(between(rest, past, lip), between(past, hold, lip), lip) : rest;
  if (act !== "broken") return steadied;
  // Knuckles before the eye, wiping from side to side.
  const wipes = Math.max(ease(0.06, 0.4, t) * (1 - ease(0.6, 0.84, t)), ease(1.3, 1.52, t) * (1 - ease(1.98, 2.25, t)));
  const rub = 0.09 * Math.sin(t * 17);
  const before: Grip = { at: rig.point("bowl", [-0.19 + rub, 0.93 + 0.3 * rub, 0.86]), out: [-0.25, -0.1, 0.96], forth: [0.96, 0.15, 0.25] };
  return wipes > 0 ? between(steadied, before, wipes) : steadied;
}

function feet(rig: Rig, act: string, t: number, { k, ahead, left, goes, sunk }: { k: number; ahead: number; left: number; goes: boolean; sunk: number }): void {
  const over = act === "death" ? ease(0.24, 0.5, t) : act === "rise" ? 1 - ease(0.62, 0.8, t) : 0;
  const e = rig.world("bowl");
  const bent = new Quaternion().setFromRotationMatrix(e);
  PAWS.forEach((paw, i) => {
    let [x, y, z] = [0, 0, 0];
    let nod = 0;
    const back = paw.name === "0";
    if (goes) {
      // The hind foot lands a moment before those in front.
      const { along, up } = hopped(whole(k + (back ? 0.05 : i * 0.02)));
      [x, y, z] = [along * left, 0.13 * up, along * ahead];
      nod = (back ? -0.5 : 0.4) * up;
    } else if (act === "windup") {
      // Leaned back, it stands on the hind foot, and the toes in front come off the floor.
      const up = ease(0.4, 0.75, t);
      if (!back) [y, nod] = [0.035 * up, -0.28 * up];
      else z = -0.04 * up;
    } else if (act === "stamp") {
      const up = 1 - ease(0.03, hits, t);
      if (!back) [y, nod] = [0.035 * up, -0.28 * up];
      else [y, z] = [0.09 * Math.sin(Math.PI * smooth(0.05, 0.36, t)), -0.04 * up];
    } else if (act === "stagger" || act === "broken") {
      // Every foot saves itself once, one after another.
      const hop = (from: number, long: number, high: number): number => high * Math.sin(Math.PI * smooth(from, from + long, t)) ** 2;
      const late = back ? 0 : 0.05 + 0.05 * i;
      if (act === "stagger") {
        y = hop(0.02 + late, 0.2, 0.1) + hop(0.46 + late, 0.2, 0.06);
        z = -0.13 * (ease(0.02 + late, 0.22 + late, t) - ease(0.46 + late, 0.66 + late, t));
      } else {
        y = hop(late, 0.2, 0.08) + hop(sneezes + 0.02 + late, 0.22, 0.12) + hop(1.5 + 0.22 * i, 0.22, 0.07) + hop(2.1 + 0.05 * i, 0.2, 0.05);
        const wide = ease(1.5 + 0.22 * i, 1.72 + 0.22 * i, t) - ease(2.1 + 0.05 * i, 2.3 + 0.05 * i, t);
        [x, z] = [paw.ankle[0] * 0.16 * wide, paw.ankle[2] * 0.16 * wide];
      }
    }
    if (over <= 0) return stand(rig, paw, [x, y + Math.min(0, act === "rise" ? sunk : 0), z], nod);
    // While it lies or comes up, its feet go with the bowl.
    const at = sub(rig.point("bowl", add(paw.ankle, [0, act === "rise" ? -0.04 : -0.02, 0])), paw.ankle);
    stand(rig, paw, [x + (at[0] - x) * over, y + (at[1] - y) * over, z + (at[2] - z) * over], nod);
    const own = rig.turns[rig.at(`paw${paw.name}`)]!;
    own.slerp(bent, act === "death" ? over : 0);
  });
}

/** Its lids, and where it looks. */
function look(rig: Rig, score: Score, act: string, t: number, { time, seed }: Moment, listens: number): void {
  const blink = whole(time / 3.4 + seed * 0.61);
  const shut = act === "idle" || act === "hop" ? 1 - Math.sin(Math.PI * smooth(0.93, 1, blink)) ** 2 : 1;
  const open = (read(score.lids, t, LAZY) + 0.35 * listens) * shut;
  // The upper lid does most of it.
  rig.turn("lid1", LIDS * (1 - Math.min(1, open))).turn("lid-1", -LIDS * Math.max(0, 1 - 1.16 * open));
  const stares = act === "grind" ? ease(grind.opens - 0.1, grind.opens + 0.12, t) : act === "puff" ? 1 - ease(0.16, 0.3, t) : 0;
  const swells = 1 + 0.09 * stares + (act === "broken" ? 0.05 * Math.sin(t * 23) * (1 - ease(0.2, 0.8, t)) : 0);
  rig.size("eye", swells).move("eye", 0, 0, 0.045 * stares);
}

/** The heap: it slides after the bowl, goes round as it is ground, and is less once it has been spilled. */
function powder(rig: Rig, act: string, t: number, stir: number, angle: number, left: number): void {
  const spills = act === "broken" ? flow([[0, 0], [0.1, 1], [0.3, 0.2], [sneezes - 0.02, 0.1], [sneezes + 0.05, 1], [1.3, 0], [broken, 0]], t) : 0;
  const jumps = act === "puff" ? flow([[0, 0], [0.05, -0.25], [0.13, 0.55], [0.3, -0.12], [grind.lasts, 0]], t) : act === "stamp" ? flow([[0, 0], [hits, -0.12], [hits + 0.07, 0.34], [0.34, -0.06], [0.5, 0]], t) : 0;
  const high = Math.max(0.08, left * (1 + jumps) * (act === "death" ? 1 - 0.8 * ease(0.4, 0.7, t) : 1) + 0.12 * spills - 0.22 * stir);
  const nods = (s: number): number => read(SCORES[act]?.nod, Math.max(0, s));
  const lags = act === "idle" || act === "hop" ? 0 : swing(nods, t, { hz: 2.6, damp: 0.3 }) - nods(t);
  rig.size("heap", 1 - 0.04 * jumps, high, 1 - 0.04 * jumps).turn("heap", clip(0.35 * lags, 0.12) + 0.05 * stir * Math.sin(angle), 0.25 * stir * Math.sin(angle), 0.05 * stir * Math.cos(angle));
}
