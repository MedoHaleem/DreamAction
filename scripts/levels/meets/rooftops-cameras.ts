import { CISTERN_MEETS as T, meeting } from "../../../src/levels/meets/rooftops";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { between, blows, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { type Stare, stareOf } from "./hero";
import { onEye } from "./rooftops-eye";

/** Where the picture is taken from while the Cistern wakes. The tower stands at z 177, he at 168.4, and the red moon hangs behind it. */

const { stages, lasts } = meeting;
/** Every picture of the scene begins on a sound. */
export const CUTS = {
  puddle: T.drops[0], him: T.hat - 0.28, above: T.beats[0], hangs: T.hangs, mirror: T.mirror - 0.35,
  first: T.wakes, second: T.feet[1] - 0.05, third: T.feet[2] - 0.05, fourth: T.feet[3] - 0.05, moon: T.moon, stamps: T.stamps - 0.32, stays: T.stays, face: T.face,
} as const;
const C = CUTS;
const { feet } = T;
/** Where he stands to be looked at, and from where each foot is seen come down beside him. */
export const HIM: P3 = [13.7, 4.4, 168.86];
const GAPS: readonly { eye: P3; at: P3; fov: number }[] = [
  { eye: [10.4, 4.7, 176.6], at: [13.05, 5.75, 170], fov: 40 },
  { eye: [17.7, 4.62, 177.6], at: [13.4, 5.9, 170.6], fov: 46 },
  { eye: [17.4, 4.7, 165.2], at: [14, 6.5, 172.5], fov: 54 },
  { eye: [13.3, 4.7, 183.6], at: [13.7, 7.4, 172], fov: 46 },
];
/** Far off among the roofs, where a long lens makes one thing of him, the tower and the moon. */
export const POSTER: P3 = [-6, 6, 131.5];

/** The drop that hangs before his face, and how it goes up again. */
export const HANGS: P3 = [13.96, 6.0, 169.8];
export const lifted = (t: number): number => (t < T.lifts ? 0 : 0.5 * 5.2 * (t - T.lifts) ** 2);

const footAt = (t: number): number => (t < C.second ? 0 : t < C.third ? 1 : t < C.fourth ? 2 : 3);
/** Where the lens stands while the feet come out. */
export const seenFrom = (t: number): P3 | null => (t >= C.first && t < C.moon ? GAPS[footAt(t)]!.eye : null);

function staged(t: number): CameraShot {
  if (t < C.him) return shoot(t, rails([15.45, 5.5, 168.1], [15.25, 4.98, 168.9], C.puddle, C.him, t), rails([14.72, 4.4, 171.2], [14.62, 4.42, 171.7], C.puddle, C.him, t), 44, { seed: 2, roll: -0.05 });
  if (t < C.above) return shoot(t, rails([14.75, 5.3, 170.5], [14.55, 5.42, 170.2], C.him, C.above, t), [13.8, 6.1 + 0.05 * smooth(C.him, C.above, t), 168.86], 36, { seed: 3, roll: 0.05, light: [14.0, 6, 169.5], lit: 0.8 });
  if (t < C.hangs) {
    // Straight down, with him at the lower edge of the picture; it turns a little and drops by a jerk with every beat.
    const [turn, knock] = [mix(0.34, -0.06, smooth(C.above - 0.4, C.hangs, t)), blows(t, T.beats.map((at) => [at, 1] as const), 8)];
    const down = shoot(t, rails([13.7, 34, 174.3], [13.7, 29.5, 174.3], C.above, C.hangs, t), [13.7, 4.4, 174.5], 46 - 1.6 * knock, { seed: 4, sway: 0.001 });
    return { ...down, up: [Math.sin(turn), 0, Math.cos(turn)] };
  }
  // Nothing moves, not even the hand that holds the camera.
  if (t < C.mirror) return shoot(0, [13.86, 5.93, 170.42], [13.78, 6.05, 168.86], 28, { sway: 0, light: [13.7, 6.1, 169.1], lit: 0.75 });
  if (t < C.first) return shoot(t, rails([16.3, 5.1, 164.5], [16.1, 4.95, 165], C.mirror, C.first, t), [13.6, mix(4.35, 4.25, smooth(C.mirror, C.first, t)), 177], 66, { seed: 6, sway: 0.0015 });
  // Four feet, four pictures: each time he stands in the gap beside it, and each time he is of another size.
  if (t < C.moon) {
    const n = footAt(t);
    const { eye, at, fov } = GAPS[n]!;
    return shoot(t, [eye[0], eye[1], eye[2] + (n === 2 ? -0.5 : 0.5) * (t - feet[n]!)], at, fov, { seed: 7 + n, shake: blows(t, [[feet[n]!, 0.7 + 0.1 * n]], 8), roll: n % 2 ? -0.05 : 0.05, light: [HIM[0], 5.6, HIM[2] + 0.6], lit: 0.75 });
  }
  if (t < C.stamps) return shoot(t, POSTER, rails([13.9, 7.5, 177], [13.9, 7.95, 177], C.moon, T.top, t), 11.5, { seed: 8, sway: 0.0006, light: [13.7, -40, 170], lit: 0.95 });
  // Over its shoulder, down on him: the wall of water runs to a man as big as a thumb.
  if (t < C.stays) {
    const jolts = blows(t, [[T.stamps, 1]], 5) + 0.35 * smooth(T.roars, T.roars + 0.08, t);
    return shoot(t, rails([18.8, 9.6, 181.6], [18.6, 9.9, 180.9], C.stamps, C.stays, t), [14.6, 5.9, 170.2], 54, { seed: 9, shake: Math.min(1, jolts), roll: -0.05, light: [13.7, 5.6, 169.6], lit: 0.5 });
  }
  // He does not go.
  if (t < C.face) return shoot(t, rails([15.3, 4.75, 171.2], [15.05, 4.85, 170.75], C.stays, C.face, t), [13.62, 5.8, 168.5], 46, { seed: 11, shake: 0.4 * (1 - smooth(C.stays, C.face, t)), roll: -0.09, light: [13.9, 5.9, 169.4], lit: 0.65 });
  const near = smooth(C.face, T.finds + 0.25, t);
  const middle = onEye(t, 0, 0, 0);
  const before = onEye(t, 0.25, -0.35, 2.1);
  return shoot(t, between([14.75, 4.72, 172.5], before, near), between([13.6, 7.4, 175.6], middle, smooth(C.face, T.finds - 0.1, t)), mix(62, 27, near), { seed: 10, roll: 0.05, sway: 0.003 });
}

export function shot(t: number, follow: CameraShot): CameraShot {
  if (t < stages) return leaves(t, follow, shoot(t, rails([15.95, 5.55, 163.7], [15.75, 5.35, 164.4], 0, stages, t), [13.6, 6.35, 177], 46, { seed: 1 }), 1.5);
  return returns(t, staged(Math.min(t, lasts)), follow, lasts, 0.72, { bow: 1.1, over: 0.5 });
}

export function stare(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare {
  const tower: P3 = [13.7, track(t, [0, 6.4], [T.wakes, 6.2], [T.top, 9], [T.stamps, 8.4]), 175.6];
  const puddle: P3 = [14.6, 4.4, 171];
  // First at the puddle, then from under the brim up to the tower, and at the drop that will not fall.
  const down = t < stages ? 0 : 1 - soft(4.15, 4.65, t);
  const looks: P3 = t >= C.hangs && t < C.mirror ? [HANGS[0], HANGS[1] + lifted(t), HANGS[2]] : [mix(tower[0], puddle[0], down), mix(tower[1], puddle[1], down), mix(tower[2], puddle[2], down)];
  const roar = smooth(T.roars, T.roars + 0.12, t) * (1 - smooth(T.face, T.face + 0.7, t));
  const before = t >= C.moon && t < C.stamps;
  return stareOf(t, at, clock, { stages, ends: lasts }, {
    looks, wind: 0.22 + 0.25 * blows(t, [[feet[0], 1], [feet[2], 1]], 3) + 1.1 * roar + (before ? 0.75 : 0), blows: before ? 1.9 : Math.PI,
    hat: Math.max(smooth(T.hat + 0.05, T.hat + 0.4, t) * (1 - smooth(5.2, 5.5, t)), smooth(T.stamps + 0.02, T.stamps + 0.28, t) * (1 - smooth(T.stays + 0.22, T.stays + 0.5, t))),
    bow: 0.16 * roar + 0.16 * smooth(T.stays + 0.1, T.stays + 0.4, t) * (1 - smooth(T.face + 0.3, T.ends - 0.8, t)), shies: T.stamps,
  });
}
