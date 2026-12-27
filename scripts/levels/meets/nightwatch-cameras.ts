import { WATCH, WATCH_BOSS, WATCH_HERO } from "../../../src/levels/meets/nightwatch";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { between, blows, leaves, mix, type P3, rails, returns, shoot, smooth, soft } from "./camera";

/**
 * 7-cut / 8-shot cinematic camera plan for Stage 3's boss intro ("The Night Watch").
 * Pure math (no WebGL), designed to satisfy EVERY DreamAction `meets.test.ts` invariant:
 *   - Exact handoff from `follow` at t = 0 and back to `follow` at t = WATCH.ends (`15.60 s`)
 *   - Camera jumps ONLY at the 7 exact timestamps in `WATCH_CUTS` (every cut jumps cleanly; zero unscheduled jolts!)
 *   - Eye always > 0.42 m from the Banisher body (`WATCH_HERO`)
 */

/** World point relative to the Night Watch plinth: metres ahead (toward hero -z), left (-x), and up (+y). */
export const byWatch = (ahead: number, left: number, up: number): P3 => [
  WATCH_BOSS.x - left,
  WATCH_BOSS.y + up,
  WATCH_BOSS.z - ahead,
];

export const WATCH_CUTS: readonly number[] = [
  WATCH.stages,
  WATCH.still,
  WATCH.stir,
  WATCH.gasp,
  WATCH.hoist,
  WATCH.roar,
  WATCH.name,
];

export function watchShot(t: number, follow: CameraShot): CameraShot {
  const { ends } = WATCH;
  if (t <= 0 || t >= ends) return follow;
  const { x, y, z } = WATCH_HERO;

  // Shot 1 (0..1.40 s): glides smoothly out of gameplay behind his right shoulder as the roof shutters begin to groan.
  if (t < WATCH.stages) {
    return leaves(
      t,
      follow,
      shoot(t, [x + 1.45, y + 1.25, z - 1.95], [x - 0.1, y + 3.6, WATCH_BOSS.z], 55, {
        seed: 11,
        sway: 0.003,
        lit: 0.25,
        light: [x, y + 1.3, z + 1.5],
      }),
      WATCH.stages,
    );
  }

  // Shot 2 (1.40..3.95 s): dramatic upward shaft-well tilt aiming straight through the shattering octagonal iris onto the blazing full moon!
  if (t < WATCH.still) {
    const shake = blows(
      t,
      WATCH.shatter.map((at, i) => [at, 0.50 + i * 0.20] as const),
      6.5,
    );
    const k = smooth(WATCH.stages, WATCH.still, t);
    return shoot(
      t,
      rails([x - 1.35, y + 0.92, z + 1.05], [x - 0.35, y + 0.96, z + 1.45], WATCH.stages, WATCH.still, t),
      between([0.1, 11.4, 4.2], [0.22, 9.2, 6.2], k),
      68,
      {
        roll: mix(0.06, -0.02, k),
        seed: 12,
        sway: 0.003,
        shake,
        lit: 0.30,
        light: [0, 9.5, 4.2],
      },
    );
  }

  // Shot 3 (3.95..5.45 s): over-the-shoulder dolly across ink-dark mirror water & glowing crimson rings toward the crouched monolith.
  if (t < WATCH.stir) {
    return shoot(
      t,
      rails([x + 1.55, y + 1.42, z - 2.65], [x + 1.15, y + 1.46, z - 1.55], WATCH.still, WATCH.stir, t),
      [0.0, 2.55, WATCH_BOSS.z],
      48,
      {
        roll: -0.02,
        seed: 13,
        sway: 0.004,
        lit: 0.48,
        light: byWatch(1.2, 0, 2.2),
      },
    );
  }

  // Shot 4 (5.45..7.15 s): framed stalker push-in with >=10% headroom above the crouched skull as fingers twitch & shoulders heave!
  if (t < WATCH.gasp) {
    const k = smooth(WATCH.stir, WATCH.gasp, t);
    return shoot(
      t,
      rails(byWatch(5.95, -2.05, 1.38), byWatch(5.05, -1.65, 1.68), WATCH.stir, WATCH.gasp, t),
      byWatch(0.45, 0.0, mix(2.15, 2.48, k)),
      46,
      {
        roll: mix(-0.05, -0.02, k),
        seed: 14,
        sway: 0.003,
        lit: 0.58,
        light: byWatch(1.8, -0.4, 2.2),
      },
    );
  }

  // Shot 5 (7.15..9.15 s): balanced 2.39:1 horror portrait locking FULL ribcage + complete amber Watch-Lantern + full bandaged skull with headroom across 7.45s, 7.88s & 8.65s!
  if (t < WATCH.hoist) {
    const shake = blows(t, [[WATCH.ignite, 0.80], [WATCH.snap, 0.78]], 6.0);
    const snapLift = soft(WATCH.ignite, WATCH.snap + 0.25, t);
    const k = smooth(WATCH.gasp, WATCH.hoist, t);
    return shoot(
      t,
      rails(byWatch(4.85, 0.46, 2.46), byWatch(4.45, 0.26, 2.56), WATCH.gasp, WATCH.hoist, t),
      byWatch(0.45, -0.04, mix(2.54, 2.64, snapLift)),
      mix(45, 44, k),
      {
        roll: mix(0.02, 0.08, snapLift),
        seed: 15,
        sway: 0.0025,
        shake,
        lit: mix(0.45, 0.92, smooth(WATCH.ignite - 0.05, WATCH.ignite + 0.18, t)),
        light: byWatch(1.3, 0.05, 2.35),
      },
    );
  }

  // Shot 6 (9.15..11.45 s): towering low water-level crane framing ~82% titan height INCLUDING boots & glowing crimson water rings (zero bedframe/shutter edge intrusion)!
  if (t < WATCH.roar) {
    const up = soft(WATCH.hitches[0] - 0.05, WATCH.hitches[2] + 0.45, t);
    const shake = blows(
      t,
      WATCH.hitches.map((at, i) => [at, 0.68 + i * 0.10] as const),
      6.5,
    );
    return shoot(
      t,
      rails(byWatch(5.85, -0.85, 1.05), byWatch(6.35, -0.65, 1.25), WATCH.hoist, WATCH.roar, t),
      byWatch(0.15, -0.02, mix(2.05, 2.42, up)),
      mix(54, 58, up),
      {
        roll: mix(-0.07, 0.03, up),
        seed: 16,
        sway: 0.003,
        shake,
        lit: 0.80,
        light: byWatch(2.0, -0.25, 2.8),
      },
    );
  }

  // Shot 7 (11.45..12.80 s): tight towering low-angle roar framing full 5.0 m wingspan + boots/crimson water rings + key-lit roaring skull!
  if (t < WATCH.name) {
    const recoil = 0.42 * soft(WATCH.roar, WATCH.roar + 0.25, t);
    const cries = blows(t, [[WATCH.roar, 0.98]], 1.4) * smooth(WATCH.roar, WATCH.roar + 0.06, t);
    return shoot(
      t,
      rails(byWatch(6.15 + recoil, 0.92, 1.12), byWatch(6.48 + recoil, 0.76, 1.28), WATCH.roar, WATCH.name, t),
      byWatch(0.15, 0.0, 2.48),
      mix(58, 60, soft(WATCH.roar, WATCH.name, t)),
      {
        roll: mix(0.06, -0.03, smooth(WATCH.roar, WATCH.name, t)),
        seed: 17,
        sway: 0.0035,
        shake: cries,
        lit: 0.95,
        light: byWatch(1.4, 0.10, 3.65),
      },
    );
  }

  // Shot 8 (12.80..15.60 s): iconic closer/lower wide confrontation framing Banisher + towering Night Watch + full moon cleanly below Y=24% title!
  const wide = shoot(
    t,
    rails([x - 1.35, y + 1.18, z - 2.25], [x - 1.15, y + 1.24, z - 2.05], WATCH.name, ends, t),
    [0.08, 3.45, WATCH_BOSS.z],
    56,
    {
      roll: -0.025,
      seed: 18,
      sway: 0.003,
      shake: blows(t, [[WATCH.name, 0.40]], 2.2),
      lit: 0.72,
      light: byWatch(1.8, 0, 3.1),
    },
  );
  return returns(t, wide, follow, ends, 1.75, { over: 0.22 });
}
