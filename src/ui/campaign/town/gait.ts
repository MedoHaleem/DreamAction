/**
 * One running stride, read off a side-view video of a mannequin with a colour for every limb and averaged over four
 * strides; the videos and how they were read are in docs/campaign/reference/run. The foot lands at 0.
 */

/** Share of the stride in which a running foot is on the ground. */
export let RUN_CONTACT = 0.31;
/** For the sprint; see `gait-sprint.ts`. */
export const setRunContact = (share: number): void => {
  RUN_CONTACT = share;
};

/** The foot in the air, from toe-off to landing: the ankle in metres ahead of the hip and above the ground, the shin in degrees forward of straight down. */
export const RUN_SWING = {
  ahead: [-0.3, -0.4, -0.47, -0.5, -0.45, -0.35, -0.22, -0.08, 0.07, 0.22, 0.34, 0.38, 0.36],
  up: [0.12, 0.19, 0.27, 0.34, 0.4, 0.4, 0.38, 0.33, 0.28, 0.23, 0.2, 0.18, 0.15],
  shin: [-25, -36, -52, -68, -83, -87, -80, -61, -37, -14, 7, 22, 23],
};

/** How far the hips sink below standing height, in metres. It repeats with every step, so twice in a stride. */
export const RUN_DROP = [0.043, 0.063, 0.086, 0.102, 0.106, 0.096, 0.078, 0.058, 0.04, 0.03, 0.025, 0.03];

/** The arm on the side of the foot: the upper arm forward of straight down and the bend of the elbow, in degrees. */
export const RUN_ARM = {
  forward: [-56, -46, -31, -14, -1, 5, 7, 7, 2, -6, -19, -30, -44, -54, -59, -60],
  bend: [105, 102, 96, 93, 95, 101, 105, 104, 95, 86, 83, 84, 91, 99, 103, 106],
};

/** A smooth curve through evenly spaced values. A `round` one starts again after its last value; the other ends there, at 1. */
export function along(values: readonly number[], at: number, round = false): number {
  const n = values.length;
  const x = round ? (((at % 1) + 1) % 1) * n : Math.max(0, Math.min(1, at)) * (n - 1);
  const i = Math.floor(x);
  const t = x - i;
  const v = (k: number): number => values[round ? (k + n) % n : Math.max(0, Math.min(n - 1, k))]!;
  const [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
