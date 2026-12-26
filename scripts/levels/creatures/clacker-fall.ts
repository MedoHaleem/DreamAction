import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Moment } from "../../arena/creatures/rig";
import { idle, treads } from "./clacker-gait";
import type { Shape } from "./clacker-pose";
import { still } from "./clacker-pose";
import { END, timing } from "./clacker-rig";
import { flow, swing } from "./motion";
import { SIDES } from "./terror-kit";

/** Hits, the coat that has lost its dummy, and how it comes and goes. */

type Curve = (t: number) => number;
const { tune } = timing;

/** A short knock: from the head, which is hit, down into the coat. */
export function flinch(t: number, moment: Moment): Shape {
  const shape = idle(0, moment);
  const [far, late] = [flow([[0, 0], [0.08, 1], [tune.flinch, 0]], t), flow([[0, 0], [0.11, 1], [tune.flinch, 0.1]], t)];
  shape.head[0] -= 0.17 * far;
  shape.head[2] += 0.1 * far;
  shape.trunk[0] -= 0.13 * far;
  shape.sit[0] -= 0.05 * late;
  shape.chest[0] -= 0.05 * late;
  shape.hip[1] -= 0.02 * late;
  shape.lids = Math.max(shape.lids, 0.8 * far);
  shape.jaw = 0.7 * far;
  for (const hand of shape.hands) { hand[1] += 0.05 * far; hand[2] -= 0.04 * late; }
  return shape;
}

const reel: Curve = (t) => flow([[0, 0], [0.15, 1], [0.25, 0.87], [0.5, 0.12], [0.7, 0]], t);
/** It reels: the dummy is flung back on its seat, the coat catches both of them with a sleeve. */
export function stagger(t: number, moment: Moment): Shape {
  const shape = idle(0, moment);
  const [own, body, limbs] = [reel(t), reel(t - 0.03), swing(reel, t, { hz: 2.6, damp: 0.35 }) * flow([[0.5, 1], [0.7, 0]], t)];
  shape.hip = [0.05 * body, -0.07 * body, -0.13 * body];
  shape.lean = [-0.15 * body, 0.12 * body, 0.09 * body];
  shape.chest = [-0.14 * body, 0.12 * limbs, 0.06 * limbs];
  shape.sit = [-0.1 * own, 0, 0.07 * limbs];
  shape.trunk = [-0.24 * own, 0.1 * limbs, 0.14 * limbs];
  shape.head = [-0.3 * own + 0.1 * limbs, 0.25 * limbs, 0.1 * (1 - own) + 0.3 * limbs];
  shape.jaw = -0.5 * own;
  shape.lids = 0.7 * flow([[0, 0], [0.11, 1], [0.2, 0.9], [0.38, 0]], t);
  shape.brows = 1.4 * own;
  SIDES.forEach((s, i) => {
    Object.assign(shape.sleeves[i]!, s > 0 ? { stands: 1 - 0.95 * body, up: 0.5 + 0.5 * limbs, out: 0.28 + 0.75 * body, long: 0.88 } : { place: [END(s)[0] - 0.05 * body, END(s)[1], END(s)[2] - 0.16 * body] });
    shape.hands[i] = [-0.03 - 0.05 * limbs, (s > 0 ? 0.055 : -0.075) + 0.2 * limbs, 0.07 * limbs];
    shape.wrists[i] = [-0.4 * limbs, 0, 0.3 * limbs];
    shape.legs[i] = [0.32 * limbs, 0.05 + 0.14 * limbs, 0.05 + 0.45 * swing(reel, t - 0.04, { hz: 2.2, damp: 0.4 }) * flow([[0.5, 1], [0.7, 0]], t), 0];
  });
  return shape;
}

/** Broken: a rod slips, the dummy spins half round on its stick, goes over and hangs head down before the breast, its face to him, and the coat runs about and strikes at whatever it feels. */
export function broken(t: number, moment: Moment): Shape {
  const shape = still();
  const { time, seed } = moment;
  const topples: Curve = (x) => flow([[0, 0], [0.08, -0.04], [0.43, 1.05], [0.58, 0.94], [0.74, 1.02], [0.92, 1], [1.68, 1], [1.8, 1.03], [2.1, -0.03], [2.2, 0]], x);
  const over = topples(t);
  const wild = flow([[0.08, 0], [0.42, 1], [1.62, 1], [2.02, 0]], t);
  const beat = (hz: number, own: number): number => Math.sin(t * hz + own + seed) * 0.72 + Math.sin(t * hz * 1.63 + own * 2.1) * 0.28;
  const [stumble, sway] = [beat(6.2, 0), beat(4.1, 1.2)];
  treads(shape, moment, 0.8 * wild * (moment.speed.ahead || moment.speed.left ? 1 : 0), 0.05);
  shape.hip = [0.06 * wild * sway, -0.03 * Math.abs(over) - 0.04 * wild * (1 + stumble) / 2, 0.04 * wild * beat(5, 2)];
  shape.lean = [0.05 * over + 0.11 * wild * stumble, 0.3 * wild * sway, 0.1 * wild * beat(5.3, 0.6)];
  shape.chest = [-0.1 * over + 0.09 * wild * beat(6.2, -0.8), 0.24 * wild * beat(4.1, 0.4), 0.09 * wild * beat(5.3, -0.4)];
  // It hangs by its seat, a pendulum that the coat drags about.
  const hangs = wild * 0.13 * beat(6.8, -1.6) + 0.12 * (swing(topples, t, { hz: 1.7, damp: 0.25 }) - over);
  shape.seat = [0, 0.02 * over, 0.26 * over];
  shape.sit = [-2.2 * over - hangs, Math.PI * flow([[0.03, 0], [0.45, 1], [1.64, 1], [2.1, 0]], t) + 0.1 * wild * beat(4.1, -0.6), 0.2 * wild * beat(5, -1.1)];
  shape.trunk = [-0.28 * over - 0.6 * hangs, 0, 0.12 * wild * beat(5, -1.8)];
  shape.head = [-0.22 * over - 0.7 * hangs, 0.35 * wild * beat(4.6, -2), 0.1 * (1 - over) + 0.18 * wild * beat(5, -2.4)];
  shape.jaw = -0.75 * over + 0.25 * wild * beat(9, 0);
  shape.gaze = [0.25 * wild * beat(7, 1), 0.4 * wild * beat(5.4, 2)];
  shape.brows = 1.3 * over;
  shape.reed = 0.85 + 0.3 * over;
  SIDES.forEach((s, i) => {
    const own = s > 0 ? 0 : 2.3;
    Object.assign(shape.sleeves[i]!, { stands: 1 - flow([[0.05, 0], [0.3, 1], [1.7, 1], [2.05, 0]], t), up: 1.25 + 0.95 * wild * beat(8.2, own), out: 0.62 + 0.42 * wild * beat(6.4, own + 1.4), long: 0.87 + 0.05 * beat(7, own) });
    // Its hands hang down from the shoulders, past its head, as far as the rods let them.
    shape.hands[i] = [-0.17 * over + 0.03 * wild * beat(6, own), 0.3 * over + (s > 0 ? 0.055 : -0.075) * (1 - over), -0.06 * over + 0.05 * wild * beat(6.8, own - 1)];
    shape.wrists[i] = [0.35 * wild * beat(6.8, own - 1.8), 0, 0.25 * over];
    shape.legs[i] = [1.35 * over + 0.12 * wild * beat(6, own), 0.05 + 0.42 * over, 0.75 * over + 0.2 * wild * beat(6, own - 1), 0.3 * over];
  });
  shape.fists = 0.5 * over + 0.05 * Math.sin(time * 3);
  return shape;
}

/** An empty heap of cloth on the floor, 0, that stands up, 1. */
function heap(shape: Shape, stands: number, bends: number): void {
  const down = 1 - stands;
  shape.hip[1] -= 0.35 * down;
  shape.breast = [0, -0.3 * down, 0.02 * down];
  shape.lean[0] += 0.12 * bends;
  shape.chest[0] += 1.05 * bends;
  for (const foot of shape.feet) foot.size = [1 + 0.16 * down, 1 - 0.45 * down, 1 + 0.12 * down];
}

/** It is a coat on the floor. Something takes it by the collar and lifts it; then the dummy shoots out of its neck. */
export function rise(t: number, moment: Moment): Shape {
  const shape = idle(0, moment);
  const stands = flow([[0, 0], [0.1, 0.03], [0.5, 0.93], [0.6, 1.04], [0.78, 0.98], [0.92, 1]], t);
  const pops = flow([[0.44, 0], [0.66, 1.07], [0.78, 0.96], [0.92, 1]], t);
  heap(shape, stands, flow([[0, 1], [0.16, 0.92], [0.56, 0.02], [0.68, -0.08], [0.9, 0]], t));
  shape.size = Math.max(0.02, pops);
  shape.seat[1] += -0.42 * (1 - flow([[0.42, 0], [0.64, 1.16], [0.8, 0.97], [0.95, 1]], t));
  shape.sit[0] -= shape.lean[0] + shape.chest[0];
  const whips = swing((x) => flow([[0.42, 0], [0.64, 1], [0.76, 0]], x), t, { hz: 3, damp: 0.4 });
  shape.trunk[0] += 0.3 * whips;
  shape.head[0] += 0.4 * whips;
  shape.jaw = flow([[0.6, 1], [0.7, -0.5], [0.84, 0.9], [0.94, 0.2], [1.1, 0]], t);
  shape.lids = flow([[0.72, 1], [0.82, 0]], t);
  shape.rods = flow([[0.46, 0], [0.82, 1]], t);
  SIDES.forEach((_, i) => {
    shape.hands[i] = [shape.hands[i]![0] - 0.18 * whips, shape.hands[i]![1] + 0.26 * whips, shape.hands[i]![2]];
    shape.legs[i] = [0.5 * whips, 0.05, 0.6 * whips, 0];
  });
  return shape;
}

/** Whoever was in it is gone: the coat drops empty, the dummy sits in the air for a moment and falls after it, and its head rolls away, still clacking. */
export function death(t: number, moment: Moment): Shape {
  const shape = idle(0, moment);
  const calm = flow([[0, 1], [0.2, 0]], t);
  shape.head = [shape.head[0] * calm, shape.head[1] * calm, 0.1 * calm];
  const falls: Curve = (x) => flow([[0, 0], [0.08, -0.05], [0.42, 0.9], [0.5, 1.03], [0.62, 1]], x);
  const after: Curve = (x) => flow([[0, 0], [0.12, 0.01], [0.2, 0.05], [0.5, 1.02], [0.6, 0.94], [0.72, 1]], x);
  const [down, sinks] = [falls(t), after(t)];
  const bends = flow([[0.04, 0], [0.46, 0.8], [0.62, 1]], t);
  heap(shape, 1 - down, bends);
  // It falls on its own: what the coat does under it is taken back.
  shape.seat = [0.02 * sinks, 0.65 * down - 0.72 * sinks, -0.1 * bends];
  const slumps = flow([[0.42, 0], [0.62, 1.08], [0.74, 0.96], [0.86, 1]], t);
  shape.sit = [-(shape.lean[0] + shape.chest[0]) - 0.18 * slumps, 0, 0.1 * slumps];
  shape.trunk = [0.75 * slumps, 0, 0.22 * slumps];
  const rolls = flow([[0.36, 0], [0.5, 0.32], [0.68, 0.8], [0.95, 1]], t);
  shape.neck = [0.34 * rolls, 0.1 * flow([[0.36, 0], [0.45, 1], [0.54, 0]], t) - 0.62 * flow([[0.42, 0], [0.64, 1]], t), 0.42 * rolls];
  shape.head = [shape.head[0] + 1.5 * rolls, 0.5 * rolls, shape.head[2] - 1.1 * rolls];
  shape.jaw = 0.5 - 0.5 * Math.cos(t * 26) * flow([[0, 0], [0.1, 1], [0.7, 1], [1, 0]], t);
  shape.gaze = [0.3 * rolls, 0.35 * Math.sin(t * 9) * down];
  shape.rods = 1;
  const drops = (x: number): number => flow([[0.3, 0], [0.6, 1.05], [0.72, 0.95], [0.85, 1]], x);
  SIDES.forEach((s, i) => {
    const lies: Vec3 = [s * (0.7 + 0.1 * down), 0.11, 0.05 + 0.3 * down * (s > 0 ? 1 : 0.4)];
    Object.assign(shape.sleeves[i]!, { stands: 1, place: [lies[0], lies[1] + 0.16 * Math.sin(Math.PI * Math.min(1, down)), lies[2]] });
    const arm = drops(t - (s > 0 ? 0 : 0.05));
    shape.hands[i] = [shape.hands[i]![0] - 0.1 * arm, shape.hands[i]![1] + 0.12 * flow([[0, 0], [0.22, 1], [0.45, 0]], t) - 0.42 * arm, shape.hands[i]![2] - 0.02 * arm];
    shape.wrists[i] = [0.6 * arm, 0, 0.2 * arm];
    shape.legs[i] = [0.2 * sinks, 0.05 + 0.22 * slumps, 0.9 * flow([[0.3, 0], [0.55, 1]], t), 0.3 * slumps];
  });
  return shape;
}
