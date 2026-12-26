import { POSTS } from "../../../src/arena/place";
import { MIDNIGHT } from "../../../src/arena/waves";
import { type CameraShot, turnTo } from "../../../src/ui/campaign/town/motion";
import { GREAT } from "./clock";

/** The cameras of midnight. Every one is worked out from the second alone, and cuts fall on the strokes of the bell. No WebGL here. */

type P3 = [number, number, number];
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const held = (k: number): number => Math.max(0, Math.min(1, k));
/** From 0 to 1 between two moments, gently at both ends; `soft` even more so. */
export const smooth = (from: number, to: number, t: number): number => {
  const k = held((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};
export const soft = (from: number, to: number, t: number): number => {
  const k = held((t - from) / (to - from));
  return k * k * k * (k * (k * 6 - 15) + 10);
};
const between = (a: P3, b: P3, k: number): P3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

const { strikes: S, hero: HIM, boss: IT, opens, rises, lands, ends } = MIDNIGHT;
/** How the camera hangs behind his shoulder: the page's own `CAMERA`. Only to guess where he stands before he is set in his place. */
const BOOM = 3.1;
const ASIDE = 0.62;
/** With the light out there everything on the floor is dark before the clock. */
const BEYOND: P3 = [0, 0.5, 13];
/** Where the camera goes round behind it: the Marionette hangs halfway down. */
export const HALFWAY = 10.1;

/** When it throws up its head out of the bow. */
export const LOOKS = lands + 0.42;
/** How high its feet hang while it is let down, in three hauls: as its act "rise" has it. */
export function liftAt(t: number): number {
  const keys = [[0, 9.4], [0.55, 6.6], [0.68, 6.7], [1.2, 3.6], [1.34, 3.7], [1.95, 0.75], [2.06, 0.82], [lands - rises, 0]] as const;
  return keys.slice(1).reduce<number>((high, [when, to], i) => high + (to - keys[i]![1]) * smooth(keys[i]![0], when, t - rises), keys[0][1]);
}

/** Seconds at which the picture jumps to another place, or closer. */
export const CUTS = [S[0], S[2], S[4], S[5], S[6], S[7], S[8], S[9], S[10], opens, rises, HALFWAY, lands] as const;

/** What the last stroke of the bell still does to the camera, 0..1: it comes at once and dies away. */
export const struck = (t: number): number => S.reduce((sum, when, i) => (t < when ? sum : Math.max(sum, (0.6 + 0.035 * i) * Math.exp(-(t - when) * 7.5))), 0);

/** A hand holds the camera: three slow swings that never repeat, in metres for something a metre away. */
const living = (t: number, seed: number): P3 => [
  0.6 * Math.sin(t * 1.3 + seed) + 0.4 * Math.sin(t * 2.9 + seed * 2.1),
  0.6 * Math.sin(t * 1.7 + seed * 1.7) + 0.4 * Math.sin(t * 3.3 + seed),
  0.5 * Math.sin(t * 1.1 + seed * 0.7),
];
/** What is up for a camera that is tipped sideways by `roll` radians, clockwise in the picture's own eyes. */
function upright(eye: P3, at: P3, roll: number): P3 {
  const f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
  const flat = Math.hypot(f[0]!, f[2]!) || 1;
  return [(-f[2]! / flat) * Math.sin(roll), Math.cos(roll), (f[0]! / flat) * Math.sin(roll)];
}
/** A camera that drifts a little in the hand; `sway` is how much, as a share of how far off it looks. */
function shoot(t: number, eye: P3, at: P3, fov: number, { sway = 0.004, roll = 0, lit = 0, seed = 1, light }: { sway?: number; roll?: number; lit?: number; seed?: number; light?: P3 } = {}): CameraShot {
  const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
  const [x, y, z] = living(t, seed);
  // Every stroke shakes it, and opens the lens a little.
  const bell = sway > 0 ? struck(t) : 0;
  fov *= 1 + 0.045 * bell;
  const to: P3 = [at[0] + x * far * sway, at[1] + (y * sway + 0.007 * bell * Math.sin(t * 52)) * far, at[2] + z * far * sway];
  return { eye, at: to, fov, up: upright(eye, to, roll), lit: { at: light ?? [HIM.x, 1.1, HIM.z], amount: lit } };
}

/** On which side of him the first camera comes to rest, so that no tall post stands before the dial. */
function clearSide(him: { x: number; z: number }): number {
  const free = (right: number): boolean => {
    const [x, z] = [him.x - right, him.z - 4.7];
    const clock = Math.atan2(GREAT.x - x, GREAT.z - z);
    return POSTS.every((post) => post.h < 2 || post.z < z + 0.5 || Math.abs(Math.atan2(post.x - x, post.z - z) - clock) > 0.16 + post.r / Math.hypot(post.x - x, post.z - z));
  };
  return [1.1, -1.1, 2, -2, 2.9, -2.9].find(free) ?? 1.1;
}

/** 1: out of the fight, up over his shoulder and round to the clock. He may stand anywhere and look anywhere. */
function leaving(t: number, follow: CameraShot): CameraShot {
  const k = soft(0, 1.42, t);
  if (k <= 0) return follow;
  const { eye, at } = follow;
  const [fx, fy, fz] = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
  const flat = Math.hypot(fx, fz);
  const [yaw, tip] = [Math.atan2(fx, fz), Math.atan2(fy, flat)];
  const him = { x: eye[0] + Math.sin(yaw) * BOOM + Math.cos(yaw) * ASIDE, z: eye[2] + Math.cos(yaw) * BOOM - Math.sin(yaw) * ASIDE };
  const turn = turnTo(yaw, Math.atan2(GREAT.x - him.x, GREAT.z - him.z)) * k;
  const [sin, cos] = [Math.sin(yaw + turn), Math.cos(yaw + turn)];
  const [back, right] = [mix(BOOM, 4.7, k), mix(ASIDE, clearSide(him), k)];
  const from: P3 = [him.x - sin * back - cos * right, mix(eye[1], 2.35, k), him.z - cos * back + sin * right];
  // Where a post stands in its way it rises over it, and comes down behind.
  const over = Math.max(0, ...POSTS.map((post) => (post.h + 0.45 - from[1]) * (1 - smooth(post.r + 0.35, post.r + 2.8, Math.hypot(from[0] - post.x, from[2] - post.z)))));
  from[1] += over * smooth(0, 0.2, t);
  // The eye is led to the dial as the hands are, and the head turns a little before the body has come round.
  const goal = { yaw: Math.atan2(GREAT.x - from[0], GREAT.z - from[2]), tip: Math.atan2(GREAT.y - 7 - from[1], Math.hypot(GREAT.x - from[0], GREAT.z - from[2])) };
  // It never leads by so much that he would slide out of the picture.
  const [y, p] = [yaw + turn + Math.max(-0.2, Math.min(0.2, turnTo(yaw + turn, goal.yaw) * k)), mix(tip, goal.tip, k)];
  return {
    eye: from, at: [from[0] + Math.sin(y) * Math.cos(p) * 5, from[1] + Math.sin(p) * 5, from[2] + Math.cos(y) * Math.cos(p) * 5], fov: mix(follow.fov, 51, k),
    lit: { at: [him.x, 1.1, him.z], amount: 0.55 * k },
  };
}

/** At the end the landing throws the camera back past him to where the player looks from, and it is exactly there when the scene is over. */
function returning(shot: CameraShot, follow: CameraShot, t: number): CameraShot {
  const k = smooth(ends - 0.6, ends, t);
  if (k >= 1) return follow;
  if (k <= 0) return shot;
  const lit = shot.lit!;
  // Both look as far as each other, or the turn would not be even.
  const far = (one: CameraShot): P3 => {
    const d = [0, 1, 2].map((i) => one.at[i]! - one.eye[i]!);
    const l = Math.hypot(...d);
    return [one.eye[0] + (d[0]! / l) * 5, one.eye[1] + (d[1]! / l) * 5, one.eye[2] + (d[2]! / l) * 5];
  };
  // In a bow around him.
  const bow = 1.45 * Math.sin(Math.PI * k) * (1 - 0.35 * k);
  const eye = between(shot.eye, follow.eye, k);
  const [from, to] = [far(shot), far(follow)];
  const at: P3 = [0, 1, 2].map((i) => eye[i]! + mix(from[i]! - shot.eye[i]!, to[i]! - follow.eye[i]!, k)) as P3;
  return {
    eye: [eye[0] - 1.05 * bow, eye[1] + 0.4 * bow, eye[2]], at: [at[0] - 1.05 * bow, at[1] + 0.4 * bow, at[2]], fov: mix(shot.fov, follow.fov, k),
    up: between(shot.up as P3, [0, 1, 0], k), lit: { at: lit.at, amount: lit.amount * (1 - k) },
  };
}

/** Goes a little closer all the time, in the eased way of a heavy camera on rails. */
const rails = (a: P3, b: P3, from: number, to: number, t: number): P3 => between(a, b, mix(held((t - from) / (to - from)), smooth(from, to, t), 0.5));

/** The camera, `t` seconds into it. `follow` is the player's own camera, which it leaves and comes back to. */
export function shotAt(t: number, follow: CameraShot): CameraShot {
  if (t <= 0 || t >= ends) return follow;
  if (t < S[0]) return leaving(t, follow);
  // 2, strokes one and two: he is tiny and dark, the dial is colossal and bright. A long lens from far beyond the floor.
  if (t < S[2]) return shoot(t, rails([-3.6, 1.05, -29.5], [-2.7, 0.8, -26], S[0], S[2], t), [0.9, 12.6, 60], 29, { sway: 0.002, lit: 0.9, light: BEYOND });
  // 3, three and four: the floor is a clock too, and he is what its hand turns about. Straight from above; the camera sinks towards him and turns with the hand.
  if (t < S[4]) {
    const k = mix(held((t - S[2]) / (S[4] - S[2])), smooth(S[2], S[4], t), 0.4);
    const turn = mix(-0.2, 0.3, k);
    const [x, z] = [mix(-1.6, -2.2, k), mix(0.9, -0.9, k)];
    return shoot(t, [x + Math.sin(turn) * 2.6, mix(22, 15.5, k), z - Math.cos(turn) * 2.6], [x, 0, z], 60, { sway: 0.003, lit: 0.95, seed: 2 });
  }
  // 4, five and six: from below into his face with the storm behind him, and at the sixth into his eyes.
  const face: P3 = [0.1, 1.64, HIM.z + 0.47];
  if (t < S[5]) return shoot(t, rails([-1.45, 0.72, -2.0], [-1.32, 0.8, -2.2], S[4], S[5], t), [0.12, 1.6, HIM.z + 0.46], 35, { sway: 0.005, roll: -0.09, lit: 0.95, seed: 3, light: face });
  if (t < S[6]) return shoot(t, rails([-1.12, 1.18, -1.75], [-1.06, 1.2, -1.85], S[5], S[6], t), [0.08, 1.69, HIM.z + 0.5], 20, { sway: 0.004, roll: -0.05, lit: 1, seed: 3, light: face });
  // 5, seven to ten: up at the hands, and closer with every stroke, until there is only the heart. Each time it strikes, the lens slams in.
  if (t < S[10]) {
    const nth = S.filter((when) => when <= t).length - 7;
    const creep = t - S[6 + nth]!;
    const fov = [62, 41, 25, 13][nth]!;
    return shoot(t, [9, 1.5, 38], between([GREAT.x, GREAT.y + 0.4, GREAT.z - 1], [GREAT.x, GREAT.y - 0.2, GREAT.z - 3], held(nth / 3)), fov * (1 - 0.14 * creep + 0.1 * Math.exp(-creep * 16)), { sway: 0.003, roll: [-0.16, 0.1, -0.06, 0][nth]!, lit: 0.6, seed: 4 });
  }
  // 6, the held breath after eleven: the whole clock and one small man, dead still, and dead straight.
  if (t < opens) return shoot(t, [0, 0.62, mix(-26.5, -26.1, smooth(S[10], opens, t))], [0, 15.1, 60], 38, { sway: 0, lit: 0.95, light: BEYOND });
  // 7, twelve: low behind him, and the blow throws it back; the strings come out of the clock, over him and over the camera, and the eye goes up with them.
  if (t < rises) {
    const since = t - opens;
    const up = soft(opens + 0.55, rises - 0.04, t);
    const jolt = Math.exp(-since * 9);
    const back = 1.5 * (1 - Math.exp(-since * 6)) * (1 - 0.6 * smooth(0.3, 1.3, since));
    return shoot(t, [mix(1.35, 1.15, up), mix(0.42, 0.36, up), -7.2 - back], between([0.4, 12.5, 60], [0.1, 20, 6], up), mix(38, 72, up) + 9 * jolt, { roll: 0.07 * jolt * Math.cos(since * 24), lit: mix(0.85, 0.5, up), seed: 5, light: between(BEYOND, [HIM.x, 1.1, HIM.z], up) });
  }
  // 8: on the floor under the hole, on its back: the soles of its feet come down at the lens, and stop above it.
  if (t < HALFWAY) {
    const k = held((t - rises) / (HALFWAY - rises));
    const lift = liftAt(t - 0.03);
    return shoot(t, between([0.62, 0.34, 4.85], [0.42, 0.36, 4.6], k), [0.02, lift + mix(0.5, 1.5, soft(rises + 0.1, HALFWAY, t)), IT.z], mix(27, 37, soft(rises + 0.05, HALFWAY, t)), { sway: 0.004, roll: mix(-0.5, 0.12, smooth(rises - 0.2, HALFWAY, t)), lit: 0.35, seed: 6, light: [IT.x, 6, IT.z] });
  }
  // 9: behind it on the floor. The feet come down into the picture before him, and he is as tall as its shin.
  if (t < lands) {
    const down = smooth(HALFWAY + 0.12, rises + 1.98, t);
    return shoot(t, rails([1, 0.36, 7.7], [0.02, 0.42, 5.8], HALFWAY, lands - 0.2, t), [0.06, mix(3.8, 1.85, down), HIM.z], mix(51, 42, down), { sway: 0.003, roll: 0.03, lit: 0.55, seed: 7, light: [IT.x, 1.4, IT.z] });
  }
  // 10: it has landed. Before it, low; it bows, and as it throws up its head the lens slams into its face, with the dial of the clock around it.
  const hit = Math.exp(-(t - lands) * 9);
  const shake = hit * Math.sin((t - lands) * 70);
  const looks = soft(lands + 0.2, LOOKS + 0.05, t);
  const eye: P3 = [mix(-0.35, 0.02, looks), mix(0.62, 1.42, looks), mix(-1.62, -1.5, looks)];
  const face_ = mix(2.12, 2.95, smooth(LOOKS + 0.02, LOOKS + 0.2, t));
  const shot = shoot(t, eye, [0.04, mix(1.75, face_, looks) + 0.12 * shake, IT.z - 0.5], mix(56, 33, looks) + 6 * hit, { sway: 0.004, roll: 0.05 * shake + 0.03 * looks, lit: 0.45, seed: 8, light: [IT.x, 2, IT.z] });
  return returning(shot, follow, t);
}
