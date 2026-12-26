import { Quaternion, Vector3 } from "three";
import type { Stance } from "../../../src/levels/foes/cuckoo";
import { lerp, type Rig, through } from "../../arena/creatures/rig";
import { BLADES, SIDES, SWEPT } from "./cuckoo-shape";

/** From a posture to the Cuckoo's bones. Radians; how its body and neck are held comes from its rules. */

export interface Posture {
  /** The body turned to its left, and its left side tipped up. */
  sway: readonly [turn: number, tip: number];
  /** Its head against the body, the same way. */
  gaze: readonly [turn: number, tip: number];
  /** How far beak and roof stand open. */
  opens: readonly [beak: number, roof: number];
  /** Both wings: swept back, raised, turned from upright to flat, and the whole pair pitched forwards against the body. */
  wings: readonly [sweep: number, lift: number, flat: number, pitch: number];
  /** Beyond the elbow: raised further, and folded back in the plane of the blades. Then the fan: 1 as modelled, 0 shut. */
  hands: readonly [lift: number, fold: number, fan: number];
  /** What the left wing has more than the right one: raised and swept back. */
  apart: readonly [lift: number, sweep: number];
  /** How much it beats its wings, 0 to 1. */
  beats: readonly [number];
  tail: readonly [nod: number, turn: number, fan: number];
  /** The spring: ahead, to its left, how long, and how much of this its lower end does over again. */
  spring: readonly [ahead: number, left: number, long: number, curl: number];
}
export const SPREAD: Posture = {
  sway: [0, 0], gaze: [0, 0], opens: [0, 0], wings: [0.42, 0.05, 0.62, 0], hands: [0, 0, 1], apart: [0, 0], beats: [1], tail: [0, 0, 1], spring: [0, 0, 1, 0.5],
};
/** As in the pictures: wings upright. */
export const MODELLED: Posture = { ...SPREAD, wings: [SWEPT, 0, 0, 0], beats: [0] };
const NAMES = Object.keys(SPREAD) as (keyof Posture)[];
/** What hangs on it comes a moment later than what carries it. */
const LATE: Partial<Record<keyof Posture, number>> = { hands: 0.03, tail: 0.04, spring: 0.06, opens: 0 };
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
export function between(keys: Keys, t: number): Posture {
  return Object.fromEntries(NAMES.map((name) => [name, keys[0]![1][name].map((_, i) => through(keys.map(([s, p]) => [s, p[name][i]!] as const), t - (LATE[name] ?? 0)))])) as unknown as Posture;
}

const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const about = (axis: Vector3, by: number): Quaternion => new Quaternion().setFromAxisAngle(axis, by);
/** Out of the plane of the left wing's blades, as modelled. */
const FACE = new Vector3(Math.sin(SWEPT), 0, Math.cos(SWEPT));
const UNSWEPT = about(Y, -SWEPT);
/** The same turn on the other side of its body. */
const mirrored = (q: Quaternion, way: number): Quaternion => (way > 0 ? q : new Quaternion(q.x, -q.y, -q.z, q.w));
/** How far each blade stands from the line of the wing, as modelled. */
const SPLAYED = { 1: 0.66, 2: 0.37, 3: 0.14, 4: -0.1, 5: -0.45, 6: -0.89 } as const;

const TAU = Math.PI * 2;
/** One wing beat: quick down, slower up. 1 is its highest, at round 0. */
const beatAt = (round: number): number => {
  const u = round - Math.floor(round);
  return u < 0.4 ? Math.cos((u / 0.4) * Math.PI) : -Math.cos(((u - 0.4) / 0.6) * Math.PI);
};
/** How far its body rises and sinks with its wings, in metres. */
const HEAVES = 0.022;

export function take(rig: Rig, { up, forth, nod, neck }: Stance, p: Posture, round: number, gear: number): void {
  const [much] = p.beats;
  const [stroke, tips] = [beatAt(round), beatAt(round - 0.11)];
  // The wings press down, and that lifts it: a quarter of a beat later.
  rig.move("body", 0, up - HEAVES * much * beatAt(round - 0.22), forth).turn("body", nod - 0.035 * much * beatAt(round - 0.3), p.sway[0], p.sway[1]);
  rig.turn("head", neck + 0.03 * much * beatAt(round - 0.34), p.gaze[0], p.gaze[1]);
  rig.turn("jaw", Math.max(0, p.opens[0])).turn("roof", -Math.max(0, p.opens[1]));
  rig.turn("gear", 0, 0, gear);
  rig.turn("tail", p.tail[0] + 0.07 * much * beatAt(round - 0.4), p.tail[1]);
  const [ahead, left, long, curl] = p.spring;
  const bob = 0.05 * much * Math.sin(TAU * (round - 0.3));
  // What hangs, hangs down, as far as its body lets it.
  rig.turn("spring1", ahead, 0, left).turn("spring2", ahead * curl + bob, 0, left * curl).turn("spring3", ahead * curl * curl + bob, 0, left * curl);
  rig.size("spring1", 1, long * (1 + bob), 1);
  for (const [side, way] of SIDES) {
    for (const name of ["In", "Out"] as const) rig.turn(`tail${name}${side}`, 0, 0, way * (p.tail[2] - 1) * (name === "In" ? 0.22 : 0.5));
    const [lift, sweep] = [p.wings[1] + 0.72 * much * stroke + (p.apart[0] * way) / 2, p.wings[0] + 0.1 * much * stroke + (p.apart[1] * way) / 2];
    // Down with the broad side, up with the narrow one.
    const flat = p.wings[2] - 0.3 * much * Math.sin(TAU * (round + 0.05));
    const turn = about(X, p.wings[3]).multiply(about(Z, lift)).multiply(about(Y, sweep)).multiply(about(X, flat)).multiply(UNSWEPT);
    rig.turns[rig.at(`wing${side}`)]!.copy(mirrored(turn, way));
    // Upwards is out of the plane of its blades while the wing lies flat, and in it while the wing stands.
    const raised = p.hands[0] + 0.42 * much * tips;
    const hand = about(FACE, raised * Math.cos(p.wings[2]) - p.hands[1]).multiply(about(Y, raised * Math.sin(p.wings[2])));
    rig.turns[rig.at(`hand${side}`)]!.copy(mirrored(hand, way));
    const fan = p.hands[2] + 0.12 * much * (1 - tips);
    for (const i of BLADES) rig.turns[rig.at(`blade${i}${side}`)]!.copy(mirrored(about(FACE, SPLAYED[i] * (fan - 1) + lerp(0, 0.05, much) * Math.sin(TAU * (round - 0.08 * i))), way));
  }
}
