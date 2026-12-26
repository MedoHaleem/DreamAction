import { HOUR, meeting } from "../../../src/levels/meets/stairwell";
import { type CameraShot, turnTo } from "../../../src/ui/campaign/town/motion";
import { between, blows, glide, held, mix, type P3, rails, returns, shoot, smooth, soft } from "./camera";
import { byBell, byHim, CUT, FLOOR, inTower, LARGE, middleOf, UNDER } from "./stairwell-fall";

/** The cameras of the scene with the Toll. It goes down: from the sky over the tower to the glass at its foot. No WebGL here. */

const { lasts } = meeting;
const BACK = 14.72;
/** Light that is on nobody: all that does not shine by itself is dark. */
const NOBODY = byBell(-40, 0, 0);

/** 1: out of the fight, low behind him, until the pendulum hangs over him above his hat. He may stand anywhere on the dial. */
function first(t: number, follow: CameraShot): CameraShot {
  const [fx, fz] = [follow.at[0] - follow.eye[0], follow.at[2] - follow.eye[2]];
  const flat = Math.hypot(fx, fz) || 1;
  const [sin, cos] = [fx / flat, fz / flat];
  const him = [follow.eye[0] + sin * 3.1 - -cos * 0.62, follow.eye[2] + cos * 3.1 - sin * 0.62] as const;
  const r = Math.hypot(...him);
  const [ox, oz] = r > 1.5 ? [him[0] / r, him[1] / r] : [-sin, -cos];
  // Not into the railing, nor under the last stair.
  const far = Math.min(r + 3.6, 12.6);
  const tight = 1 - smooth(1.2, 3.2, far - r);
  return shoot(t, [ox * far - oz * 0.12, FLOOR + mix(0.5, 2.4, tight), oz * far + ox * 0.12], [0, FLOOR + mix(4.2, 4.0, tight), 0], 60, { seed: 1, shake: blows(t, [[HOUR.stops, 0.5]], 9), lit: 0.35, light: [him[0], FLOOR + 1.1, him[1]] });
}

/** From the player's camera into the first shot round behind him, so that he never leaves the picture. */
function around(t: number, follow: CameraShot, to: CameraShot): CameraShot {
  const k = soft(0, CUT.shaft - 0.5, t);
  const shot = glide(follow, to, k);
  if (k <= 0 || k >= 1) return shot;
  const way = follow.at.map((v, i) => v - follow.eye[i]!) as P3;
  const [long, flat] = [Math.hypot(...way), Math.hypot(way[0], way[2]) || 1];
  const [x, z] = [follow.eye[0] + (way[0] / flat) * 3.1, follow.eye[2] + (way[2] / flat) * 3.1];
  const [a, b] = [follow, to].map(({ eye }) => ({ turn: Math.atan2(eye[0] - x, eye[2] - z), far: Math.hypot(eye[0] - x, eye[2] - z) })) as [{ turn: number; far: number }, { turn: number; far: number }];
  const [turn, far] = [a.turn + turnTo(a.turn, b.turn) * k, mix(a.far, b.far, k)];
  const eye: P3 = [x + Math.sin(turn) * far, shot.eye[1], z + Math.cos(turn) * far];
  // Where each of the two looks, seen from there, past him.
  const tip = mix(Math.asin(way[1] / long), Math.atan2(to.at[1] - to.eye[1], Math.hypot(to.at[0] - to.eye[0], to.at[2] - to.eye[2])), k);
  const [from, ends] = [Math.atan2(way[0], way[2]) - a.turn, Math.atan2(to.at[0] - to.eye[0], to.at[2] - to.eye[2]) - b.turn];
  const look = turn + from + turnTo(from, ends) * k;
  return { ...shot, eye, at: [eye[0] + Math.sin(look) * Math.cos(tip) * 5, eye[1] + Math.sin(tip) * 5, eye[2] + Math.cos(look) * Math.cos(tip) * 5] };
}

export function shotAt(t: number, follow: CameraShot): CameraShot {
  if (t <= 0 || t >= lasts) return follow;
  if (t < CUT.shaft) return around(t, follow, first(t, follow));
  // 2: straight down the whole tower, sinking. He is a speck on the fire, and both hands point at him.
  if (t < CUT.sky) {
    const near = smooth(CUT.shaft, CUT.sky, t);
    return shoot(t, rails([1.5, 9.5, 1.4], [2.1, 1.4, 2.1], CUT.shaft, CUT.sky, t), [mix(2.6, 4.9, near), FLOOR, mix(2.6, 5.2, near)], mix(48, 25, near), { roll: 0.25 * near, sway: 0.0012, seed: 2, lit: 0.3, light: byHim(0.4, 0, 1.6) });
  }
  // 3: up in the open, level with it, the moon at its shoulder. When the chain breaks the camera tips over the edge after it.
  if (t < CUT.ride) {
    const over = soft(HOUR.breaks + 0.02, HOUR.breaks + 0.7, t);
    const eye = between(rails([8.9, 11.6, -3.2], [8.1, 11.9, -2.8], CUT.sky, HOUR.breaks, t), [2.7, 13.2, -0.9], over);
    const at = middleOf(t);
    at[1] += 0.5 * (1 - over);
    const shake = blows(t, [[HOUR.slips[0] + 0.15, 0.5], [HOUR.slips[1] + 0.15, 0.7], [HOUR.breaks, 1]], 6);
    return shoot(t, eye, at, mix(47, 58, over), { roll: 0.05 - 0.2 * over, seed: 3, shake, lit: mix(0.35, 0.85, over), light: middleOf(t) });
  }
  // 4: it falls, and the camera falls over its shoulder until it cannot keep up; the burning dial comes up to meet it.
  if (t < CUT.shade) {
    const s = t - CUT.ride;
    const [until, brakes] = [0.78, CUT.shade - CUT.ride - 0.78];
    const own = Math.min(s, until);
    const q = held((s - until) / brakes);
    const y = -1 - 10 * own - 3.5 * own * own - (10 + 7 * until) * brakes * (q - q * q * 0.5) + 1.45 * LARGE + 4.9;
    const shake = blows(t, [[CUT.ride, 0.35], [HOUR.rips, 1]], 5);
    const at = middleOf(t);
    at[1] -= 0.35;
    return shoot(t, inTower(6, mix(24, 34, s), y), at, 78, { roll: mix(0.1, -0.06, smooth(0, 1.1, s)), seed: 4, shake, lit: 0.3, light: middleOf(t), sway: 0.006 });
  }
  // 5: from where it comes: its shadow grows over the burning glass until he stands at the edge of it.
  if (t < CUT.face) {
    const shake = blows(t, [[HOUR.stone, 0.5], [HOUR.cog, 0.35]], 8);
    return shoot(t, rails(byHim(7.2, 0.4, 9), byHim(6.4, 0.2, 7.2), CUT.shade, CUT.face, t), byHim(0.9, 0, 0), mix(58, 50, smooth(CUT.shade, CUT.face, t)), { roll: 0.1, seed: 5, shake, sway: 0.002, lit: 0.6, light: byHim(0, 0, 1.5) });
  }
  // 6: his face, and the moon clock behind it like a halo that has stopped.
  if (t < CUT.mouth) return shoot(t, rails(byHim(2.35, 0.5, 0.92), byHim(1.75, 0.3, 1.02), CUT.face, CUT.mouth, t), byHim(0.45, 0.02, 1.68), 33, { roll: 0.05, seed: 6, sway: 0.004 * (1 - smooth(HOUR.hush - 0.2, HOUR.hush, t)), lit: 0.85, light: byHim(0.9, 0.1, 1.6) });
  // 7: on the glass behind him, under it.
  if (t < CUT.blow) {
    const k = held((t - CUT.mouth) / (CUT.blow - CUT.mouth));
    return shoot(t, UNDER, byHim(0.6, -0.1, mix(3.35, 3.05, k)), mix(80, 84, k), { roll: mix(-0.05, 0.05, k), seed: 7, shake: 0.35 * k });
  }
  // 8: on the glass where it comes down. Under its lip one sees him; then he stands beside it, black before the light.
  if (t < CUT.star) {
    const back = 0.5 * (1 - Math.exp(-Math.max(0, t - HOUR.lands) * 8));
    return shoot(t, byBell(-2.9 - back, 3.9, 0.42), byBell(2, 1.15, 1.15), 54, { roll: 0.03, seed: 8, shake: blows(t, [[HOUR.lands, 1.6]], 5), lit: t < HOUR.lands ? 0.5 : 0.3 + 0.6 * smooth(HOUR.lands + 0.06, HOUR.lands + 0.25, t), light: NOBODY });
  }
  // 9: the star, the bell on it, and him.
  if (t < CUT.wave) return shoot(t, rails(byBell(-5, 5.1, 1.35), byBell(-5.7, 5.6, 1.55), CUT.star, CUT.wave, t), byBell(1.4, 0.8, 1.85), 55, { lit: 0.95, light: byHim(0.4, 0, 1.2), seed: 9, shake: blows(t, [[HOUR.lands, 1]], 4), sway: 0.002 });
  // 10: the ring goes through him.
  if (t < CUT.still) {
    const pushed = soft(HOUR.meets, HOUR.meets + 0.35, t);
    return shoot(t, byHim(mix(1.5, 1.2, pushed), 2.9, 1.0), byHim(mix(0.4, -0.05, pushed), 0, 1.22), mix(38, 35, pushed), { roll: 0.06 * pushed - 0.03, seed: 10, shake: blows(t, [[HOUR.meets, 1.2]], 5), lit: 0.35, light: byHim(0.4, 0.3, 1.2) });
  }
  // 11: the two of them from the side, and nothing moves. Then he does.
  if (t < CUT.fist) return shoot(t, rails(byHim(3.9, 8, 0.5), byHim(3.5, 6.5, 0.5), CUT.still, CUT.fist, t), byHim(mix(4.2, 3.7, smooth(CUT.still, CUT.fist, t)), 0, 1.95), 50, { seed: 11, sway: 0.0008, lit: 1, light: byHim(0.6, 0, 1.2) });
  // 12: behind it on the glass. A fist comes down before the light, and he stands between it and the bell; then all of it goes up and out of the picture, and the camera tips back after it.
  if (t < CUT.wakes) {
    const up = soft(HOUR.fist + 0.42, HOUR.stands + 0.08, t);
    const shake = blows(t, [[HOUR.fist, 1.2], [HOUR.fist + 0.42, 0.7], [HOUR.stands + 0.1, 0.5]], 6);
    return shoot(t, rails(byBell(-2.3, 4.15, 0.95), byBell(-2.5, 4.25, 0.9), CUT.fist, CUT.wakes, t), byBell(2.6, mix(2.05, 0.7, up), mix(0.95, 2.55, up)), mix(52, 57, up), { roll: 0.03 - 0.08 * up, seed: 12, shake, lit: 1, light: byHim(0.6, 0, 1.2) });
  }
  // 13: its face over the lens; it opens its eyes and strikes the hour. Back into his own eyes while it still rings.
  const rung = blows(t, [[HOUR.peals, 1.4]], 3.2);
  const shot = shoot(t, rails(byBell(3.5, -0.7, 0.62), byBell(3.9, -0.8, 0.7), CUT.wakes, HOUR.peals, t), byBell(0, 0, mix(2.3, 2.15, smooth(HOUR.wakes, HOUR.peals, t))), 46, { roll: -0.03, seed: 13, shake: rung, lit: mix(0.15, 0.5, smooth(HOUR.kindles, HOUR.wakes, t)), light: byBell(1.4, 0, 2) });
  return returns(t, shot, follow, lasts, lasts - BACK, { bow: -1.5, over: 0.35 });
}
export const CUTS: readonly number[] = Object.values(CUT);
