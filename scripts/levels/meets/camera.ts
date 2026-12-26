import { type CameraShot, turnTo } from "../../../src/ui/campaign/town/motion";
import { held, mix, smooth, soft } from "../../arena/midnight/scene-cameras";

/** Tools for the cameras of a scene. A camera is worked out from the second alone, so that a scene can be stopped, skipped and measured. No WebGL here. */

export { held, mix, smooth, soft };
export type P3 = [number, number, number];
export const between = (a: P3, b: P3, k: number): P3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** Goes a little closer all the time, in the eased way of a heavy camera on rails. */
export const rails = (a: P3, b: P3, from: number, to: number, t: number): P3 => between(a, b, mix(held((t - from) / (to - from)), smooth(from, to, t), 0.5));
/** Through (second, value) points, gently at each. */
export function track(t: number, ...points: readonly (readonly [at: number, value: number])[]): number {
  let value = points[0]![1];
  for (let i = 1; i < points.length; i++) value += (points[i]![1] - points[i - 1]![1]) * smooth(points[i - 1]![0], points[i]![0], t);
  return value;
}
/** What blows still do at `t`, 0..1: each comes at once and dies away. */
export const blows = (t: number, hits: readonly (readonly [at: number, much: number])[], dies = 7.5): number =>
  hits.reduce((sum, [at, much]) => (t < at ? sum : Math.max(sum, much * Math.exp(-(t - at) * dies))), 0);

/** A hand holds the camera: three slow swings that never repeat, in metres for something a metre away. */
const living = (t: number, seed: number): P3 => [
  0.6 * Math.sin(t * 1.3 + seed) + 0.4 * Math.sin(t * 2.9 + seed * 2.1),
  0.6 * Math.sin(t * 1.7 + seed * 1.7) + 0.4 * Math.sin(t * 3.3 + seed),
  0.5 * Math.sin(t * 1.1 + seed * 0.7),
];
/** What is up for a camera that is tipped sideways by `roll` radians. */
export function upright(eye: P3, at: P3, roll: number): P3 {
  const [x, z] = [at[0] - eye[0], at[2] - eye[2]];
  const flat = Math.hypot(x, z) || 1;
  return [(-z / flat) * Math.sin(roll), Math.cos(roll), (x / flat) * Math.sin(roll)];
}
export interface Shooting {
  /** How much it drifts in the hand, as a share of how far off it looks; 0.004 when left out, 0 for dead still. */
  sway?: number;
  /** Radians by which the picture is tipped. */
  roll?: number;
  /** Another number, another drift: one for each shot. */
  seed?: number;
  /** How hard something shakes it now, 0..1: give it `blows(t, ...)`. */
  shake?: number;
  /** Lifts what is there out of the dark: the light of a talk, on a face or a body. */
  light?: P3;
  lit?: number;
}
export function shoot(t: number, eye: P3, at: P3, fov: number, { sway = 0.004, roll = 0, seed = 1, shake = 0, light, lit = 0 }: Shooting = {}): CameraShot {
  const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
  const [x, y, z] = living(t, seed);
  const to: P3 = [at[0] + (x * sway + 0.004 * shake * Math.sin(t * 61 + seed)) * far, at[1] + (y * sway + 0.009 * shake * Math.sin(t * 52)) * far, at[2] + z * far * sway];
  return { eye, at: to, fov: fov * (1 + 0.045 * shake), up: upright(eye, to, roll + 0.012 * shake * Math.sin(t * 47)), lit: { at: light ?? to, amount: lit } };
}

const wayOf = ({ eye, at }: CameraShot): { yaw: number; tip: number } => {
  const [x, y, z] = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
  return { yaw: Math.atan2(x, z), tip: Math.atan2(y, Math.hypot(x, z)) };
};
/**
 * From one shot into another without a cut: `k` 0..1, eased by whoever calls. The eye goes in a bow (`bow` metres aside and
 * `over` metres up in the middle), and the look turns the shorter way round, leading a little.
 */
export function glide(from: CameraShot, to: CameraShot, k: number, { bow = 0, over = 0, leads = 0.25 } = {}): CameraShot {
  if (k <= 0) return from;
  if (k >= 1) return to;
  const [a, b] = [wayOf(from), wayOf(to)];
  const look = Math.min(1, k + leads * k * (1 - k) * 2);
  const [yaw, tip] = [a.yaw + turnTo(a.yaw, b.yaw) * look, mix(a.tip, b.tip, look)];
  const eye = between(from.eye, to.eye, k);
  const arch = 4 * k * (1 - k);
  const [dx, dz] = [to.eye[0] - from.eye[0], to.eye[2] - from.eye[2]];
  const long = Math.hypot(dx, dz) || 1;
  eye[0] += (-dz / long) * bow * arch;
  eye[1] += over * arch;
  eye[2] += (dx / long) * bow * arch;
  const [was, will] = [from.lit?.amount ?? 0, to.lit?.amount ?? 0];
  return {
    eye, at: [eye[0] + Math.sin(yaw) * Math.cos(tip) * 5, eye[1] + Math.sin(tip) * 5, eye[2] + Math.cos(yaw) * Math.cos(tip) * 5], fov: mix(from.fov, to.fov, k),
    up: between([...(from.up ?? [0, 1, 0])] as P3, [...(to.up ?? [0, 1, 0])] as P3, k), lit: { at: to.lit?.at ?? from.lit?.at ?? to.at, amount: mix(was, will, k) },
  };
}
/** Out of the fight: from his own camera into the first shot of the scene, there at `until`. He may stand anywhere and look anywhere. */
export const leaves = (t: number, follow: CameraShot, first: CameraShot, until: number, how?: Parameters<typeof glide>[3]): CameraShot => glide(follow, first, soft(0, until, t), how);
/** Back into his own eyes: exactly there when the scene is over. */
export const returns = (t: number, last: CameraShot, follow: CameraShot, ends: number, takes = 0.7, how?: Parameters<typeof glide>[3]): CameraShot => glide(last, follow, smooth(ends - takes, ends, t), how);
