import { FURNACE as T, meeting } from "../../../src/levels/meets/train";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { blows, held, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { AHEAD, type Stare, stareOf } from "./hero";

/** The cameras of the furnace, and what he does before it. No WebGL here. */

const { hero: HIM, lasts } = meeting;
const FACE: P3 = [0.04, 1.63, HIM.z + AHEAD + 0.05];
/** The middle of the furnace door. */
const DOOR: P3 = [0, 1.45, 191.5];

export const CUTS = [T.whistles, T.country, T.swallows, T.breathes, T.grips, T.bursts, T.looms, T.comes, T.over, T.faces] as const;
const shaken = (t: number): number => blows(t, [[T.shuts, 1.3], ...T.fingers.map((at) => [at, 0.25] as const), [T.thumb, 0.3], ...T.taps.map((at) => [at, 0.12] as const), [T.other, 0.7], [T.bursts, 1.6], [T.lands, 1.6], [T.steps[0], 0.9], [T.steps[1], 0.8], [T.roars, 1.4]], 6) + 0.35 * smooth(T.roars, T.roars + 0.1, t) * (1 - smooth(T.roars + 0.6, T.roars + 0.9, t));
/** What the car does on its springs: down at once, and up again in two swings. */
const sunk = (t: number): number => [[T.lands, 1], [T.steps[0], 0.45], [T.steps[1], 0.4], [T.roars, 0.4]].reduce((sum, [at, much]) => (t < at! ? sum : sum + much! * Math.exp(-(t - at!) * 4.2) * Math.sin((t - at!) * 13)), 0);

/** How far beside the crack the camera stands before the hands: it sees the first one from the side, and the pull from the front. */
export const asideAt = (t: number): number => mix(0.85, 0.02, soft(T.thumb, T.draws, t));
function shotOf(t: number): CameraShot {
  const shake = shaken(t);
  // The whistle, from the line ahead: the engine comes on faster than the camera can back away.
  if (t < T.country) {
    const k = smooth(T.whistles, T.country, t);
    return shoot(t, rails([-3.1, -1, 247], [-2.2, -0.85, 229], T.whistles, T.country, t), [mix(0.6, 0.2, k), mix(4.2, 5.5, k), 211], 30, { sway: 0.003, roll: mix(0.02, 0.09, k), shake: 0.35, seed: 2, lit: 0.5, light: [0, 4, 214] });
  }
  // From far above: one line of fire through a dark country.
  if (t < T.swallows) {
    const k = mix(held((t - T.country) / (T.swallows - T.country)), soft(T.country, T.swallows, t), 0.4);
    return shoot(t, [mix(-58, -30, k), mix(47, 20, k), mix(251, 226, k)], [mix(4, 0, k), mix(-6, 1, k), mix(170, 185, k)], mix(40, 31, k), { sway: 0.002, roll: mix(-0.16, -0.04, k), seed: 3, lit: 0.3, light: [0, 1.4, 178] });
  }
  // His face, and the smoke running away behind him.
  if (t < T.breathes) return shoot(t, rails([-1.22, 1.24, 179.95], [-0.86, 1.4, 179.42], T.swallows, T.breathes, t), FACE, mix(33, 27, smooth(T.swallows, T.breathes, t)), { sway: 0.006, roll: -0.08, seed: 4, shake: 0.2, lit: 0.95, light: FACE });
  // The held breath: dead straight down the line, closer and closer. He stands in the arch of the door, and over him something wakes.
  if (t < T.grips) {
    const k = smooth(T.breathes, T.grips - 0.25, t);
    return shoot(t, [0, mix(3.5, 3.1, k), mix(140, 150, k)], [0, mix(1.7, 1.72, k), DOOR[2]], mix(13, 8, k), { sway: 0.0005, lit: 0.35, light: [0, 1.4, 178] });
  }
  if (t < T.bursts) return shoot(t, [asideAt(t), mix(1.12, 1.62, soft(T.thumb, T.draws, t)), mix(189.6, 189.2, smooth(T.grips, T.bursts, t))], [mix(0.32, 0, soft(T.thumb, T.draws, t)), mix(1.47, 1.5, soft(T.thumb, T.draws, t)), DOOR[2]], mix(46, 53, soft(T.thumb, T.draws + 0.1, t)), { sway: 0.004, roll: mix(-0.09, 0, soft(T.thumb, T.draws, t)), seed: 5, shake, lit: 0.55, light: [0, 1.5, 191] });
  // The blow throws the camera back over the plates.
  if (t < T.looms) {
    const since = t - T.bursts;
    const back = 1.7 * (1 - Math.exp(-since * 5));
    return shoot(t, [mix(1.55, 1.3, smooth(0, 0.85, since)), 0.5 + 0.1 * back, 173.4 - back], [0.1, 2.1, 189], mix(47, 40, soft(0.3, 0.85, since)) + 9 * Math.exp(-since * 8), { roll: 0.09 * Math.exp(-since * 5) * Math.cos(since * 21), seed: 6, shake, lit: 0.5, light: [0, 1.2, 178] });
  }
  // He stands in the fire. It is held, and hardly moves.
  if (t < T.comes) return shoot(t, rails([0.7, 5.3, 130], [0.5, 5.05, 134], T.looms, T.comes, t), [0, mix(2.05, 1.9, smooth(T.looms, T.comes, t)), 190], mix(9.6, 9, smooth(T.looms, T.comes, t)), { sway: 0.0003, lit: 1, light: [0, 1.75, HIM.z] });
  // He comes out: from his foot up to his face, and the light goes up him with the look.
  if (t < T.over) {
    const up = soft(T.lands + 0.06, T.over - 0.12, t);
    return shoot(t, [mix(1.05, -1, up), mix(0.24, 1.25, up) + 0.1 * sunk(t), mix(186.6, 184.4, up)], [mix(0.42, 0.05, up), mix(0.6, 2.4, up), 189.4], mix(38, 40, up), { roll: mix(-0.04, 0.06, up) + 0.05 * sunk(t), seed: 7, shake, lit: 0.9, light: [mix(0.4, 0, up), mix(0.2, 2.7, up), mix(188.9, 188.6, up)] });
  }
  // At him, as the giant sees him: he stands in its light, everything flies away behind him, and he takes aim.
  if (t < T.faces) return shoot(t, rails([0.95, 0.62, 181.6], [0.6, 0.8, 180.7], T.over, T.faces, t).map((v, i) => (i === 1 ? v + 0.05 * sunk(t) : v)) as P3, [0.02, 1.34, 177.9], 35, { roll: 0.03 * sunk(t) + 0.05, seed: 8, shake: shake * 0.8, lit: 0.9, light: [0, 1.4, 178] });
  // One slow push into the open belly, and up to the face over it.
  const k = mix(held((t - T.faces) / (T.ends - 0.8 - T.faces)), smooth(T.faces, T.ends - 0.7, t), 0.5);
  const kick = 0.35 * Math.exp(-Math.max(0, t - T.roars) * 5) * smooth(T.roars, T.roars + 0.05, t);
  return shoot(t, [mix(0.85, 0.3, k), mix(0.7, 1.35, k) + 0.1 * sunk(t), mix(180.6, 182.5, k) - kick], [mix(-0.12, 0, k), mix(1.75, 1.95, k), 186.4], mix(45, 37, k), { roll: mix(0.05, -0.02, k), seed: 9, shake, lit: 0.45, light: [0, 2.2, 185.4] });
}
export function shot(t: number, follow: CameraShot): CameraShot {
  if (t <= 0 || t >= lasts) return follow;
  if (t < T.whistles) return leaves(t, follow, shoot(t, [1.75, 1.35, 168.4], [-0.15, 2.25, DOOR[2]], 37, { shake: shaken(t), seed: 1 }), T.whistles - 0.12);
  const back = returns(t, shotOf(t), follow, lasts, 0.8, { bow: -1.2, over: 0.35 });
  // On its way back it keeps its eye on him, and only at the end looks where the player does.
  const lets = smooth(lasts - 0.36, lasts - 0.02, t);
  if (t <= lasts - 0.8 || lets >= 1) return back;
  const [dx, dy, dz] = [-back.eye[0], 1.95 - back.eye[1], 186.5 - back.eye[2]];
  const far = 5 / Math.hypot(dx, dy, dz);
  const takes = smooth(lasts - 0.8, lasts - 0.55, t) * (1 - lets);
  return { ...back, at: [dx, dy, dz].map((v, i) => mix(back.at[i]!, back.eye[i]! + v * far, takes)) as P3 };
}

/** The wind of the ride: it dies with the breath, turns round as the fire draws it in, and comes back as a storm. Below 0 it blows towards the engine. */
export const windAt = (t: number): number => track(t, [0, 0.5], [T.whistles, 0.75], [T.swallows, 1.05], [T.breathes, 0.8], [T.eyes + 0.6, 0.05], [T.draws, 0], [T.bursts - 0.05, -0.95], [T.bursts + 0.09, 1.5], [T.looms, 1.15], [T.faces, 0.8], [T.roars - 0.05, 0.3], [T.roars + 0.08, 1.5], [T.roars + 0.8, 1], [lasts, 0.4]);
/** When he has seen enough, and brings his weapon up. */
const AIMS = T.steps[0] + 0.2;
export function stare(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare {
  const wind = windAt(t);
  // To the door, up at the smoke, at the eyes over the slits, and then as high as this one is.
  const high = track(t, [T.whistles, 1.7], [T.country, 7], [T.swallows, 2.2], [T.bursts, 1.9], [T.looms, 3.4], [T.over, 3]);
  // Hand at the hat in the wind; it sinks as the eyes open, and comes up against the heat.
  const hat = smooth(T.swallows + 0.1, T.swallows + 0.5, t) * (1 - smooth(T.eyes + 0.1, T.eyes + 0.9, t)) + smooth(T.bursts + 0.04, T.bursts + 0.24, t) * (1 - smooth(T.stood, T.stood + 0.5, t));
  const own = stareOf(t, at, clock, { stages: T.whistles, ends: lasts }, {
    looks: [0, high, t < T.lands ? DOOR[2] : 187.5], hat, wind: Math.abs(wind), blows: wind < 0 ? 0 : Math.PI, bow: 0.2 * smooth(T.bursts, T.bursts + 0.15, t) * (1 - smooth(T.stood, T.stood + 0.5, t)), shies: T.finds + 0.12,
  });
  // He aims at what is twice his height, before it has even roared.
  return { ...own, off: own.off * (1 - soft(AIMS, AIMS + 0.32, t)) };
}
