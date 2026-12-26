import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { RIVER as R } from "../../../src/levels/meets/bridge";
import { eyeAt, flashAt, glowsAt, HIM, near, onHead } from "./bridge-stage";
import { between, blows, held, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { type Stare, stareOf } from "./hero";

/** The cameras of the river that gets up, and what he does before them. In every one of them he stands in the light of one lamp. */

export const CUTS = [R.lamps, R.ebb, R.face, R.below, R.breath, R.wave, R.head, R.whole, R.eyes] as const;
const { x: X, y: Y, z: Z } = HIM;
const BREAST = near(0, 0, 1.2);

/** Up and back behind him, so that the river is all around, and there is less and less of him. */
function rises(t: number, follow: CameraShot): CameraShot {
  const [x, , z] = follow.at.map((v, i) => v - follow.eye[i]!) as P3;
  const long = Math.hypot(x, z) || 1;
  const [fx, fz] = [x / long, z / long];
  const [ex, ey, ez] = follow.eye;
  const first = shoot(t, [ex - fx * 2.4, ey + 1.9, ez - fz * 2.4], [ex + fx * 7, ey - 0.6, ez + fz * 7], 50, { seed: 1 });
  return leaves(t, follow, first, R.lamps + 0.5);
}
/** He before the whole landing: the dark comes up behind him, lamp by lamp, and stops where he stands. */
const lamps = (t: number): CameraShot => shoot(t, rails([97.2, 0.1, 117.2], [96.1, 0.15, 117.6], R.lamps, R.ebb, t), [84, 1.75, 118.6], 44, { seed: 2 });
/** Behind him, over the river as it goes: its white edge runs away from the planks into the dark. */
const ebb = (t: number): CameraShot => shoot(t, rails([95.9, 2.2, 125.6], [96.9, 3.7, 127.2], R.ebb - 0.2, R.face + 0.4, t), between([90, -1.9, 104], [90, -2.7, 106], smooth(R.ebb, R.face, t)), 46, { seed: 3, roll: -0.03 });
/** From below, his lamp over his shoulder: it ducks, and he looks down. */
function face(t: number): CameraShot {
  const k = held((t - R.face) / (R.below - R.face));
  return shoot(t, [X + mix(1.0, 1.15, k), Y + mix(1.32, 1.12, k), Z - mix(1.95, 1.6, k)], [X + 0.02, Y + mix(1.92, 1.82, k), Z + 0.3], 42, { seed: 4, sway: 0.003, light: [X + 0.5, Y + 1.5, Z - 0.8], lit: mix(0.4, 0.75, smooth(5.2, 5.6, t)) });
}
/** Over the bare river, looking back at him: he stands at the edge, and before his feet something comes to rest that is longer than the landing. */
function below(t: number): CameraShot {
  const opens = smooth(R.opens, R.opens + 0.3, t);
  return shoot(t, rails([104.2, 5.9, 110.4], [103.1, 4.6, 111.4], R.below - 0.3, R.breath + 0.2, t), [94.4, mix(-1.8, -1.55, held((t - R.below) / 1.9)), 118.6], 38, { seed: 5, sway: 0.002, shake: blows(t, [[R.opens, 0.35]]), light: BREAST, lit: mix(0.4, 0.62, opens) });
}
/** Silence. He is small, and the horizon gets up. */
const breath = (t: number): CameraShot => shoot(t, rails([84.6, 0.3, 146], [85.2, 0.2, 143.4], R.breath, R.wave, t), [90, 3.2, 104], 21, { seed: 6, sway: 0.0006, light: BREAST, lit: 0.45 });
/** The wave breaks over the landing, and it comes over with it, three times. */
const wave = (t: number): CameraShot => shoot(t, rails([95.6, -0.25, 123.5], [96.4, -0.5, 124.2], R.wave, R.head, t), [83.2, mix(4.6, 3.9, smooth(R.wave, R.head, t)), 109.4], 56, { seed: 7, roll: -0.05, light: BREAST, lit: 0.25, shake: blows(t, [[R.strikes, 1.5], ...R.coils.map((at): [number, number] => [at + 0.12, 1.1])], 5) });
/** Its head comes through the water, and does not stop. */
function head(t: number): CameraShot {
  const [x, y, z] = onHead(t, [0, 0, 0.4]);
  const up = smooth(R.breaks + 0.1, R.whole, t);
  return shoot(t, rails([97.6, -0.75, 125.2], [97.9, -0.95, 125.9], R.head, R.whole, t), [mix(92.9, x, 0.4), Math.max(1, mix(1, y * 0.62, up)), mix(112, z, 0.4)], mix(50, 56, up), { seed: 8, light: BREAST, lit: mix(0.5, 0.72, glowsAt(t)), shake: blows(t, [[R.breaks, 1.6]], 3) });
}
/** All of it, once, and he before it. Nothing else moves. */
const whole = (t: number): CameraShot => shoot(t, rails([100.4, 0.55, 137.6], [99.7, 0.45, 136], R.whole, R.eyes, t), [89.7, 5.6, 113], 42.5, { seed: 9, sway: 0.0012, light: BREAST, lit: mix(0.3, 0.92, held(flashAt(t))), shake: blows(t, [[R.flash, 0.7]], 6) });
/** Over his shoulder until the fight: it comes down until its eye is as high as his, roars, and then it is it that draws back. */
function eyes(t: number, follow: CameraShot): CameraShot {
  const [x, y, z] = onHead(t, [0, -0.1, 0.45]);
  const k = smooth(R.eyes, R.gasps, t);
  // The roar pushes whoever holds the camera back as well.
  const back = smooth(R.roars, R.roars + 0.7, t);
  const eye = near(mix(-2.15, -2.3, k) - 0.8 * back, mix(1.45, 1.4, k) + 0.6 * back, mix(0.8, 0.9, k) + 0.25 * back);
  const to = between([x, y, z], near(6, -0.35, 1.6), 0.22);
  const last = shoot(t, eye, to, mix(mix(44, 41, k), 48, back), { seed: 10, shake: blows(t, [[R.roars, 1.6], [R.name, 0.8]], 1.7) * (1 - smooth(14.7, 15.2, t)), light: [x, y, z], lit: 0.3 * k * (1 - smooth(R.yields, R.stands, t)) });
  return returns(t, last, follow, R.ends, 0.95, { bow: 0 });
}
export function shotAt(t: number, follow: CameraShot): CameraShot {
  if (t < R.lamps) return rises(t, follow);
  const shots: readonly (readonly [number, (t: number) => CameraShot])[] = [[R.eyes, (at) => eyes(at, follow)], [R.whole, whole], [R.head, head], [R.wave, wave], [R.breath, breath], [R.below, below], [R.face, face], [R.ebb, ebb], [R.lamps, lamps]];
  return shots.find(([from]) => t >= from)![1](t);
}

/** He listens; he looks down; he gives way one step, holds his hat, and stays. Before the roar is over he has let go of it, and his weapon comes up. */
export function actsAt(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare {
  // Its head is still under water when he already knows where it will come up.
  const [hx, hy, hz] = onHead(t, [0, 0, 0.8]);
  const risen: P3 = [hx, Math.max(Y + 2.4, hy), hz];
  const [ex, ey, ez] = eyeAt(t);
  const eye: P3 = [ex, ey + 1, ez];
  const looks: P3 = t < R.lamps ? [at.x + 8, 0, at.z - 9] : t < R.below ? between([X + 3, Y + 2.1, Z - 8], [X + 3.2, Y + 0.5, Z - 2.2], soft(5.1, 5.5, t)) : t < R.breath ? eye : t < R.head ? [X - 1, Y + track(t, [R.breath, 3], [R.strikes, 9]), Z - 12] : risen;
  const hat = Math.max(smooth(5.2, 5.55, t) * (1 - smooth(R.breath + 0.3, R.breath + 0.9, t)), smooth(R.roars - 0.02, R.roars + 0.12, t) * (1 - smooth(14.35, 14.7, t)));
  const wind = t < R.wave ? 0.9 * (1 - smooth(0.15, R.hush, t)) : t < R.roars ? track(t, [R.wave, 0.5], [R.strikes, 1.2], [R.whole, 0.8], [R.eyes + 0.3, 0.12]) : track(t, [R.roars, 0.12], [R.roars + 0.08, 1.75], [14.7, 1.5], [R.ends, 0.4]);
  const stare = stareOf(t, at, clock, { stages: R.lamps, ends: R.ends }, { looks, hat, wind, blows: t > R.eyes ? HIM.heading + Math.PI : 0.2, bow: t > R.roars ? 0.2 * smooth(R.roars + 0.1, R.roars + 0.35, t) * (1 - smooth(14.9, 15.5, t)) : 0, shies: R.strikes + 0.04 });
  // He breathes, but for the one time when nobody does.
  const chest = t > R.breath && t < R.wave ? 0 : 0.018 * Math.sin(clock * 2.1);
  // It still roars when his weapon comes up.
  return { ...stare, bow: stare.bow + chest * stare.off, off: stare.off * (1 - soft(14.55, 15, t)) };
}
