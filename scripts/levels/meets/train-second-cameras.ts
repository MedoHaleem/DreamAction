import { second, UNCOUPLED as T } from "../../../src/levels/meets/train";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { blows, held, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { AHEAD, type Stare, stareOf } from "./hero";

/** Cameras, wind, and Banisher posture for the second-stage cutscene ("The Uncoupled Engine"). No WebGL here. */

const { hero: HIM, lasts } = second;
const BOSS: P3 = [0, 0, 274.5];
const FACE: P3 = [0.04, 1.62, HIM.z + AHEAD + 0.05];

export const SECOND_CUTS = [T.split, T.wings, T.him, T.core, T.wheels, T.weapons, T.roars] as const;

const shaken = (t: number): number =>
  blows(
    t,
    [
      [T.tremor, 0.85],
      [T.cracks, 0.7],
      [T.bursts, 1.85],
      [T.locks, 1.15],
      [T.ignite, 0.65],
      [T.slams, 1.65],
      [T.halberd, 0.85],
      [T.flail, 0.75],
      [T.blasts, 1.55],
      [T.names, 0.9],
    ],
    6.5,
  ) +
  0.32 * smooth(T.blasts, T.blasts + 0.08, t) * (1 - smooth(T.blasts + 0.65, T.blasts + 1.0, t));

const deckBounce = (t: number): number =>
  [[T.bursts, 0.65], [T.slams, 1.05], [T.blasts, 0.55]].reduce(
    (sum, [at, amp]) => (t < at! ? sum : sum + amp! * Math.exp(-(t - at!) * 4.5) * Math.sin((t - at!) * 14)),
    0,
  );

function shotOf(t: number): CameraShot {
  const shake = shaken(t);

  // Cut 1 (1.35..2.95): Tight low angle pushing onto the boiler chest splitting open vertically in blinding amber light.
  if (t < T.wings) {
    const k = smooth(T.split, T.wings, t);
    const kick = 0.65 * (1 - Math.exp(-Math.max(0, t - T.bursts) * 6)) * smooth(T.bursts, T.bursts + 0.05, t);
    return shoot(
      t,
      [mix(0.45, -0.35, k), mix(1.35, 1.85, k) + 0.07 * deckBounce(t), mix(270.4, 269.6, k) - kick],
      [0, mix(2.25, 2.65, k), BOSS[2]],
      mix(36, 44, k) + 7 * Math.exp(-Math.max(0, t - T.bursts) * 7) * smooth(T.bursts, T.bursts + 0.04, t),
      { sway: 0.004, roll: mix(-0.04, 0.05, k), seed: 11, shake, lit: 0.85, light: [0, 2.5, 273.6] },
    );
  }

  // Cut 2 (2.95..4.30): High sweeping rear-side 3/4 view as both blown-open boiler-drum wings lock wide onto the shoulders.
  if (t < T.him) {
    const k = soft(T.wings, T.him, t);
    return shoot(
      t,
      [mix(-3.2, -2.55, k), mix(4.35, 3.85, k), mix(271.2, 272.2, k)],
      [0.15, mix(3.1, 3.35, k), BOSS[2] - 0.15],
      mix(42, 36, k),
      { sway: 0.003, roll: mix(0.08, 0.02, k), seed: 12, shake, lit: 0.75, light: [-1.2, 3.4, 273.4] },
    );
  }

  // Cut 3 (4.30..5.55): Reverse close-up on the Banisher bracing against the scorching golden updraft, eyes lifting to 4.1 m.
  if (t < T.core) {
    const k = smooth(T.him, T.core, t);
    return shoot(
      t,
      rails([1.12, 1.18, 268.25], [0.82, 1.38, 267.62], T.him, T.core, t),
      FACE,
      mix(34, 28, k),
      { sway: 0.005, roll: -0.06, seed: 13, shake: shake * 0.65, lit: 0.95, light: FACE },
    );
  }

  // Cut 4 (5.55..7.15): Tight macro across the splayed boiler ribs onto the pulsing amber firebox core & two spinning brass governor orbs.
  if (t < T.wheels) {
    const k = soft(T.core, T.wheels, t);
    return shoot(
      t,
      [mix(-0.92, 0.72, k), mix(2.55, 3.35, k), mix(271.75, 271.55, k)],
      [0, mix(2.68, 3.22, k), BOSS[2] + 0.1],
      mix(34, 30, k),
      { sway: 0.003, roll: mix(-0.05, 0.04, k), seed: 14, shake, lit: 0.95, light: [0, 3.0, 273.5] },
    );
  }

  // Cut 5 (7.15..8.60): Low deck-level side-3/4 tracking shot on the vertical 12-spoke locomotive driving wheels slamming onto the steel plates.
  if (t < T.weapons) {
    const k = soft(T.wheels, T.weapons, t);
    return shoot(
      t,
      [mix(2.65, 2.05, k), mix(0.62, 1.05, k) + 0.11 * deckBounce(t), mix(273.1, 271.9, k)],
      [0.2, mix(0.95, 1.35, k), BOSS[2] + 0.15],
      mix(38, 35, k),
      { sway: 0.004, roll: mix(0.06, -0.03, k) + 0.05 * deckBounce(t), seed: 15, shake, lit: 0.85, light: [0.6, 1.0, 273.6] },
    );
  }

  // Cut 6 (8.60..10.30, = again): Heroic low 3/4 weapon reveal — 4.1 m red-hot clinker-hook halberd & hanging spiked coupling flail.
  if (t < T.roars) {
    const k = soft(T.weapons, T.roars, t);
    return shoot(
      t,
      [mix(-2.45, 2.15, k), mix(1.45, 1.85, k), mix(269.6, 269.2, k)],
      [mix(-0.5, 0.35, k), mix(2.25, 2.45, k), BOSS[2]],
      mix(42, 46, k),
      { sway: 0.004, roll: mix(-0.05, 0.04, k), seed: 16, shake, lit: 0.75, light: [0, 2.2, 273.2] },
    );
  }

  // Cut 7 (10.30..14.80): Towering low-angle confrontation push-in as wings flare wide, whistle-roar blasts, and title card burns in.
  const k = mix(held((t - T.roars) / (T.ends - 0.8 - T.roars)), smooth(T.roars, T.ends - 0.75, t), 0.5);
  const kick = 0.42 * Math.exp(-Math.max(0, t - T.blasts) * 5) * smooth(T.blasts, T.blasts + 0.05, t);
  return shoot(
    t,
    [mix(-0.95, -0.22, k), mix(0.85, 1.48, k) + 0.09 * deckBounce(t), mix(268.2, 269.8, k) - kick],
    [mix(0.12, 0, k), mix(2.25, 2.35, k), BOSS[2]],
    mix(48, 42, k),
    { sway: 0.003, roll: mix(-0.04, 0, k), seed: 17, shake, lit: 0.65, light: [0, 2.8, 273.2] },
  );
}

export function secondShot(t: number, follow: CameraShot): CameraShot {
  if (t <= 0 || t >= lasts) return follow;
  if (t < T.split) {
    return leaves(
      t,
      follow,
      shoot(t, [1.55, 1.35, 261.2], [0, 2.1, BOSS[2]], 40, { shake: shaken(t), seed: 10 }),
      T.split - 0.12,
    );
  }
  const back = returns(t, shotOf(t), follow, lasts, 0.82, { bow: -1.0, over: 0.32 });
  const lets = smooth(lasts - 0.36, lasts - 0.02, t);
  if (t <= lasts - 0.82 || lets >= 1) return back;
  const [dx, dy, dz] = [-back.eye[0], 2.35 - back.eye[1], BOSS[2] - back.eye[2]];
  const far = 5 / Math.hypot(dx, dy, dz);
  const takes = smooth(lasts - 0.82, lasts - 0.55, t) * (1 - lets);
  return { ...back, at: [dx, dy, dz].map((v, i) => mix(back.at[i]!, back.eye[i]! + v * far, takes)) as P3 };
}

export const secondWindAt = (t: number): number =>
  track(
    t,
    [0, 0.6],
    [T.split, 0.85],
    [T.bursts - 0.06, -0.8],
    [T.bursts + 0.08, 1.75],
    [T.him, 1.35],
    [T.core, 0.7],
    [T.slams, 1.2],
    [T.roars, 0.5],
    [T.blasts - 0.05, -0.5],
    [T.blasts + 0.08, 1.85],
    [T.blasts + 0.9, 1.15],
    [lasts, 0.55],
  );

export function secondStare(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare {
  const wind = secondWindAt(t);
  // Gaze climbs as the 3.4 m boiler splits open into the towering 4.1 m Uncoupled Engine.
  const high = track(t, [0, 1.8], [T.bursts, 2.6], [T.wings, 3.6], [T.wheels, 1.4], [T.weapons, 3.5], [T.roars, 3.9]);
  const hat =
    smooth(T.bursts, T.bursts + 0.2, t) * (1 - smooth(T.core - 0.2, T.core + 0.3, t)) +
    smooth(T.blasts, T.blasts + 0.18, t) * (1 - smooth(T.aims - 0.2, T.aims + 0.3, t));
  const own = stareOf(
    t,
    at,
    clock,
    { stages: T.split, ends: lasts },
    {
      looks: [0, high, BOSS[2]],
      hat,
      wind: Math.abs(wind),
      blows: wind < 0 ? 0 : Math.PI,
      bow:
        0.22 * smooth(T.bursts, T.bursts + 0.14, t) * (1 - smooth(T.core - 0.2, T.core + 0.3, t)) +
        0.16 * smooth(T.blasts, T.blasts + 0.14, t) * (1 - smooth(T.aims, T.aims + 0.35, t)),
      shies: T.bursts + 0.06,
    },
  );
  // Raises his weapon cleanly right after the forged title card strikes.
  return { ...own, off: own.off * (1 - soft(T.aims, T.aims + 0.32, t)) };
}
