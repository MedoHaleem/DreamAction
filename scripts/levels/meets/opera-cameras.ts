import { HUSH as T, meeting } from "../../../src/levels/meets/opera";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { blows, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { AHEAD, type Stare, stareOf } from "./hero";

export const CUTS = [T.petal, T.above, T.opens, T.jewel, T.eyes, T.breath, T.mouth, T.screams, T.hits, T.name];
const FACE: P3 = [0, 1.61, meeting.hero.z + AHEAD + 0.06];
const JEWEL: P3 = [0, 2.9, 349.24];
const HITS = [[T.opens, 0.65], [T.jewel, 0.14], [T.screams, 0.8], [T.hits, 1.32], [T.name, 0.4]] as const;

/** This one hangs before him, then goes back to the stage against the fall of the others. */
export function petalAt(t: number): P3 {
  const fall = soft(T.petal - 0.25, T.petal + 0.55, t);
  const rise = smooth(T.lifts, T.above + 0.35, t);
  const goes = smooth(T.lifts, T.opens, t);
  return [mix(-0.36, -0.18, fall) + 1.25 * rise * Math.sin(goes * 6), 1.46 + 0.47 * (1 - fall) + 2.7 * rise, mix(338.96, 350, goes)];
}

export function shot(t: number, follow: CameraShot): CameraShot {
  const shake = blows(t, HITS, 6);
  // The spectator's view. High enough to clear him whatever way he was looking.
  if (t < T.petal) return leaves(t, follow, shoot(t, [-1.6, 3.75, 332.8], [0, 2.2, 349], 33, { lit: 0.35 }), T.petal, { over: 1.15 });
  if (t < T.above) {
    const k = smooth(T.petal, T.lifts, t);
    const up = smooth(T.lifts, T.above + 0.2, t);
    return shoot(t, rails([0.52, 1.38, 340.47], [0.26, 1.54, 340.14], T.petal, T.above, t), [-0.08, 1.61 - 0.06 * k + 0.16 * up, FACE[2]], 27.5 - 3.3 * k + 5 * up, { roll: -0.06 + 0.08 * k, lit: 0.83, light: FACE, seed: 2 });
  }
  // Look into the whorl. The last of the petals closes over an empty mark.
  if (t < T.opens) {
    const k = smooth(T.above, T.opens, t);
    return shoot(t, rails([-6, 14.2, 337], [-1.25, 12.8, 345], T.above, T.opens, t), [0, 0.7 + 1.4 * k, mix(344.1, 350, k)], 43 - 8.5 * k, { roll: -0.15 + 0.3 * k, sway: 0.002, seed: 3, lit: 0.5 });
  }
  // On the cut she is there. Pass him on the right, keeping her whole silhouette against the organ.
  if (t < T.jewel) {
    const k = smooth(T.opens, T.jewel, t);
    return shoot(t, rails([-1, 1.5, 335.6], [-2.5, 0.76, 340.45], T.opens, T.jewel, t), [0, 2.48 + 0.45 * k, 349.65], 28.5 + 10 * k, { roll: 0.045 * (1 - k), light: [0, 3.6, 348.6], lit: 0.6, shake, seed: 4 });
  }
  if (t < T.eyes) {
    const k = soft(T.jewel, T.eyes, t);
    return shoot(t, rails([1.22, 3.2, 346.85], [0.19, 2.76, 347.35], T.jewel, T.eyes, t), JEWEL, 27 - 5 * k, { roll: 0.1 * (1 - k), shake, sway: 0.002, lit: 0.4, seed: 5 });
  }
  if (t < T.breath) return shoot(t, rails([-0.8, 1.45, 339.87], [-0.45, 1.48, 339.7], T.eyes, T.breath, t), FACE, 26.5, { roll: 0.045, light: FACE, lit: 0.94, seed: 6 });
  // Second time through, begin with a new intake of breath, not the end of the last one.
  if (t < T.mouth) {
    const k = smooth(T.breath, T.mouth, t);
    return shoot(t, rails([-2.3, 1.7, 342.2], [0.65, 3.4, 344.3], T.breath, T.mouth, t), [0, 3.13 + 0.86 * k, 349.5], 42 - 7 * k, { roll: -0.055 * (1 - k), lit: 0.63, seed: 7 });
  }
  if (t < T.screams) {
    const k = smooth(T.mouth, T.still, t);
    return shoot(t, rails([0.49, 5.05, 346.6], [0.02, 4.52, 347.3], T.mouth, T.still, t), [0, 4.28 - 0.37 * smooth(T.still, T.screams, t), 349.2], 37 - 5 * k, { sway: 0.003 * (1 - k), lit: 0.46, seed: 8 });
  }
  // Across the stage: a wall of air travels all the way from her lips to his hat in absolute silence.
  if (t < T.hits) {
    const k = smooth(T.screams, T.hits, t);
    return shoot(t, rails([8.4, 4.18, 339.8], [7, 1.44, 335.7], T.screams, T.hits, t), [0, 2.64 - 0.54 * k, 345.45 - 2.3 * k], 46, { roll: 0.085 - 0.14 * k, shake, lit: 0.5, light: [0, 3.6, 348.4], seed: 9 });
  }
  if (t < T.name) {
    const k = smooth(T.hits, T.hits + 0.42, t);
    return shoot(t, rails([1.73, 1.25, 340.67], [2.26, 0.84, 341.45], T.hits, T.name, t), [0, 1.32 - 0.16 * k, FACE[2] - AHEAD * k], 34, { roll: -0.08 + 0.1 * k, sway: 0.007, shake, lit: 1, seed: 10 });
  }
  // Leave the bottom third to the name. The lens goes back past his right shoulder, not through the hat.
  const k = soft(T.name, T.ends - 1, t);
  // Widen the farewell by 15% so crown and hem breathe inside the letterbox above the title.
  const last = shoot(t, [-0.08 - 0.99 * k, 0.93 + 0.45 * k, 340.4 - 1.2 * k], [0, 2.82, 349.5], 54 - 7 * k, { shake, sway: 0.002, lit: 0.56, light: [0, 3.7, 349], seed: 11 });
  return returns(t, last, follow, T.ends, 1, { bow: -0.27, over: 0.25 });
}

export function stare(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare {
  const wind = track(t, [0, 0.16], [T.lifts, 0], [T.above, 0.95], [T.opens, 1.1], [T.jewel, 0.17], [T.breath, 0.3], [T.still, 1.2], [T.screams, 0], [T.hits - 0.08, 0], [T.hits + 0.05, 1.45], [T.name, 0.92], [T.ends, 0]);
  const looks: P3 = t < T.petal ? [0, 2, 349] : t < T.opens ? petalAt(t) : [0, track(t, [T.opens, 3.1], [7, 4.5], [T.jewel, 2.9], [T.eyes + 0.44, 4.85], [T.still, 5], [T.hits, 3.6], [T.name, 4.4]), 349];
  return stareOf(t, at, clock, { stages: T.petal, ends: T.ends }, {
    looks, shies: T.hits, wind, blows: t < T.opens ? -0.5 : t < T.screams ? 0 : Math.PI,
    hat: smooth(T.lifts + 0.1, T.above + 0.13, t) * (1 - smooth(T.opens + 0.32, T.jewel, t)) + smooth(T.breath, T.breath + 0.56, t) * (1 - smooth(T.name, T.name + 0.73, t)),
    bow: 0.08 * smooth(T.petal, T.lifts, t) * (1 - smooth(T.lifts, T.above, t)) - 0.07 * smooth(T.eyes, T.breath, t) + 0.25 * smooth(T.screams, T.hits, t) * (1 - smooth(T.hits + 0.25, T.name + 0.3, t)),
  });
}
