import type { Shape } from "./clacker-pose";
import { still } from "./clacker-pose";
import { timing } from "./clacker-rig";
import { flow, swing } from "./motion";
import { SIDES } from "./terror-kit";

/** Its blow from the first jerk of the rods until it stands again, in one line of seconds, so that nothing jumps where warning, slap and rest meet. */

const { tune, hits } = timing;
/** The seconds at which the slap begins, lands, and at which it begins to rest. */
export const SLAP = tune.windup, LANDS = tune.windup + hits, RESTS = tune.windup + tune.lunge;

type Curve = (t: number) => number;
const curve = (...keys: (readonly [number, number])[]): Curve => (t) => flow(keys, t);
/** How far something that hangs on it stays behind its lead, and then runs past it. */
const drag = (lead: Curve, t: number, hz: number, damp: number): number => swing(lead, t, { hz, damp }) - lead(t);

// Down and back first; up on its hems while the rods are high; then all its weight forward and down, and slowly out of it.
const low = curve([0, 0], [0.33, -0.13], [0.56, 0.05], [0.74, 0.07], [LANDS, -0.1], [1.04, -0.15], [1.45, -0.1], [1.95, 0.012], [2.25, 0]);
const forth = curve([0, 0], [0.33, -0.09], [0.76, -0.17], [LANDS, 0.12], [1.04, 0.15], [1.5, 0.06], [2.1, 0]);
const lean = curve([0, 0], [0.31, 0.09], [0.56, -0.13], [0.76, -0.19], [LANDS, 0.17], [1.02, 0.22], [1.5, 0.12], [2.05, -0.02], [2.3, 0]);
const chest = curve([0, 0], [0.34, 0.16], [0.6, -0.17], [0.77, -0.22], [LANDS + 0.01, 0.34], [1.04, 0.4], [1.5, 0.2], [2.1, -0.02], [2.35, 0]);
const pitch: Curve = (t) => lean(t) + chest(t);
/** The rods: hands down as it gathers, then torn up over its head. */
const jerk = curve([0, 0], [0.3, -0.7], [0.4, -0.62], [0.6, 1.05], [0.68, 0.97], [SLAP - 0.02, 1], [LANDS + 0.05, -0.4], [1.08, -0.6], [1.5, -0.4], [2.1, 0.03], [2.3, 0]);
const hop = curve([0, 0], [0.33, -0.012], [0.46, 0], [0.6, 0.1], [0.77, 0.085], [LANDS, 0], [1.0, -0.012], [1.2, 0]);
const drops = curve([0, 0], [0.09, 0.9], [0.16, 0.35], [0.24, 0.95], [0.34, 0.8], [0.52, -1.35], [0.6, -1.2], [SLAP + 0.05, -1.25], [LANDS + 0.05, 1], [1.06, 0.55], [1.13, 1], [1.3, 0.9], [1.42, 0.6], [1.5, 0.85], [1.62, 0.5], [2.1, 0]);

/** A sleeve on its way: it leaves the floor, is flung out and up, comes down in front, falls back and stands. The second one lands a beat after the first. */
const later = (s: number, t: number): number => (s > 0 || t < SLAP - 0.02 ? t : t - 0.065 * flow([[SLAP - 0.02, 0], [LANDS, 1], [1.2, 1], [2.2, 0]], t));
const stands = curve([0, 1], [0.05, 1], [0.24, 0], [1.42, 0], [1.86, 1]);
const up = curve([0, 0.13], [0.3, -0.62], [0.36, -0.6], [0.6, 2.62], [SLAP - 0.02, 2.78], [LANDS, 1.42], [0.99, 1.22], [1.2, 1.02], [1.5, 0.34], [1.85, 0.05], [2.1, 0.13]);
const out = curve([0, 0.28], [0.3, 0.42], [0.45, 1.28], [0.6, 0.62], [SLAP - 0.02, 0.6], [LANDS, 0.06], [1.0, -0.1], [1.25, 0.04], [1.6, 0.3], [2.1, 0.28]);
const long = curve([0, 0.93], [0.3, 0.8], [0.6, 0.91], [LANDS, 0.938], [1.1, 0.9], [1.5, 0.84], [2, 0.93]);

export function blow(t: number, time: number, seed: number): Shape {
  const shape = still();
  const held = flow([[0.52, 0], [0.64, 1], [SLAP, 1], [LANDS, 0]], t);
  const shiver = held * Math.sin(t * 51 + seed) * 0.012;
  shape.hip = [0, low(t), forth(t)];
  shape.lean = [lean(t), 0, shiver];
  shape.chest = [chest(t), 0.12 * flow([[SLAP, 0], [LANDS, -1], [1.0, 0.7], [1.3, 0]], t), -shiver];
  // The dummy does not go with it: it is thrown back as the coat strikes, whips after, and sits up again.
  shape.seat = [0, hop(t), -0.03 * flow([[SLAP, 0], [LANDS, 1], [1.3, 0]], t)];
  shape.sit = [-0.92 * swing(pitch, t, { hz: 4.5, damp: 0.7 }) - 0.1 * flow([[SLAP, 0], [LANDS, 1], [1.5, 0.6], [2, 0]], t), 0, 0];
  shape.trunk = [0.32 * drag(pitch, t, 1.9, 0.4) + 0.12 * flow([[0, 0], [0.32, 1], [0.58, -1.1], [SLAP, -1], [LANDS, 0], [1.05, 0.9], [1.6, 0.4], [2.1, 0]], t), 0, 0.03 * Math.sin(time * 1.3 + seed)];
  shape.head = [0.3 * drag(pitch, t, 1.6, 0.35) + 0.16 * flow([[0, 0], [0.32, 1], [0.6, 0.9], [SLAP, 1], [LANDS, -0.6], [1.08, 1.2], [1.7, 0.4], [2.2, 0]], t), 0.05 * held * Math.sin(t * 23), 0.1 * (1 - held) + 1.4 * shiver];
  shape.jaw = drops(t);
  shape.gaze = [-0.12 * held + 0.1 * flow([[1, 0], [1.2, 1], [1.8, 0]], t), 0];
  shape.lids = flow([[SLAP + 0.04, 0], [LANDS + 0.04, 1], [1.02, 0.95], [1.22, 0.1], [1.36, 0.12], [1.48, 1], [1.64, 0]], t) - 0.12 * held;
  shape.brows = 0.4 * flow([[0, 0], [0.3, -1], [0.56, 2.4], [SLAP, 2.4], [1, -0.6], [2, 0]], t);
  shape.reed = 0.85 + 0.6 * flow([[0.4, 0], [0.56, 1], [LANDS, 0.9], [LANDS + 0.06, 0]], t);
  shape.fists = 0.1 + 0.75 * flow([[0, 0], [0.3, 1], [0.5, 0.9], [0.64, -0.2], [SLAP - 0.03, -0.2], [LANDS + 0.03, 0.2], [1.5, 0.1], [2, 0]], t);
  SIDES.forEach((s, i) => {
    const own = later(s, t);
    Object.assign(shape.sleeves[i]!, { stands: stands(t), up: up(own) + shiver, out: out(own), long: long(own) });
    // A long step into the slap, and two short ones back.
    const lands = s > 0 ? 0.2 : 0.02;
    const steps = flow(s > 0 ? [[SLAP, 0], [LANDS + 0.02, 1], [1.45, 1], [1.72, 0]] : [[SLAP, 0], [LANDS + 0.02, 1], [1.68, 1], [1.95, 0]], t);
    const lifts = flow(s > 0 ? [[SLAP, 0], [0.84, 1], [LANDS + 0.02, 0], [1.45, 0], [1.59, 0.6], [1.72, 0]] : [[SLAP, 0], [0.86, 0.8], [LANDS + 0.04, 0], [1.68, 0], [1.82, 0.6], [1.95, 0]], t);
    shape.feet[i] = { at: [0.03 * s * steps, 0.09 * lifts, lands * steps], turn: [-0.22 * lifts, 0, 0], size: [1, 1, 1] };
    // Hands go where the rods push them.
    const [j, high] = [jerk(t - (s > 0 ? 0 : 0.012)), s > 0 ? 0.055 : -0.075];
    const calm = flow([[0, 1], [0.3, 0.3], [1.5, 0.3], [2.2, 1]], t);
    shape.hands[i] = [(s > 0 ? -0.03 : 0.02) * calm - 0.19 * Math.max(0, j) - 0.08 * Math.max(0, -j), high * calm + 0.3 * Math.max(0, j) - 0.22 * Math.max(0, -j), -0.07 * Math.max(0, j) + 0.1 * Math.max(0, -j)];
    shape.wrists[i] = [0.4 * drag(jerk, t, 2.6, 0.45), 0, (s > 0 ? 0.1 : -0.12) * calm + 0.24 * drag(jerk, t, 2.4, 0.45)];
    // Its legs fly up with it and slap down on the cloth.
    const fly = swing(jerk, t - 0.02 * i, { hz: 3, damp: 0.42 });
    shape.legs[i] = [0.42 * Math.max(-0.2, fly), 0.05 + 0.2 * Math.max(0, fly), 0.05 + 0.5 * Math.max(-0.25, swing(jerk, t - 0.05, { hz: 2.4, damp: 0.35 })), 0.25 * fly];
  });
  return shape;
}
