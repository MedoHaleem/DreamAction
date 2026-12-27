import { KEPT, meeting, second, SLEPT } from "../../../src/levels/meets/shuttered";
import { BED, UNDER, Y } from "../../../src/levels/places/shuttered-plan";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { between, blows, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";

/** The cameras of both scenes with the Kept Bed. They come close slowly and stay too long. No WebGL here. */

/** From the bed, and from where what was under it lies: metres ahead of it, to its left, and up. Both look back down the level. */
export const byBed = (ahead: number, left: number, up: number): P3 => [BED.x - left, BED.y + up, BED.z - ahead];
export const byIt = (ahead: number, left: number, up: number): P3 => [UNDER.x - left, UNDER.y + up, UNDER.z - ahead];

export const KEPT_CUTS: readonly number[] = [KEPT.cut, KEPT.room, KEPT.sheet, KEPT.floor, KEPT.towers, KEPT.name];
export function keptShot(t: number, follow: CameraShot): CameraShot {
  const { ends } = KEPT;
  if (t <= 0 || t >= ends) return follow;
  const { x, y, z } = meeting.hero;
  // 1: a little back from him, and up: he has heard something above him.
  if (t < KEPT.cut) return leaves(t, follow, shoot(t, [x + 1.3, y + 1.1, z - 1.6], [x, y + 3.4, z + 8], 56, { seed: 1, lit: 0.3, light: [x, y + 1, z + 1] }), KEPT.cut);
  // 2: up the whole shaft from beside his feet. The dark comes down it, one floor at a time.
  if (t < KEPT.room) {
    const shake = blows(t, KEPT.slams.map((at, i) => [at, 0.45 + i * 0.22] as const), 7);
    return shoot(t, rails([x - 1.5, y + 0.55, z - 2.5], [x - 1.3, y + 0.35, z - 2.2], KEPT.cut, KEPT.room, t), between([x + 0.4, y + 9.5, z + 7.4], [x + 0.2, y + 6.6, z + 7.4], smooth(KEPT.cut, KEPT.room, t)), 74, { roll: mix(0.1, -0.05, smooth(KEPT.cut, KEPT.room, t)), seed: 2, shake, lit: 0.35, light: [x, y + 1.2, z] });
  }
  // 3: him, the moonlight, and a bed that somebody has made.
  if (t < KEPT.sheet) return shoot(t, rails([x + 1.35, y + 1.25, z - 3.4], [x + 0.95, y + 1.3, z - 1.9], KEPT.room, KEPT.sheet, t), [x - 0.1, y + 1.5, BED.z], 42, { seed: 3, sway: 0.005, lit: 0.55, light: byBed(0.6, 0, 1.6) });
  // 4: from the foot of it, over whoever lies there, through the bars at the man who watches. It breathes; it stops; it sits up.
  if (t < KEPT.floor) {
    const shies = 1 - Math.exp(-Math.max(0, t - KEPT.sits) * 8);
    const eye = rails(byBed(-3.9, 0.75, 2.35), byBed(-3.1, 0.5, 2.05), KEPT.sheet, KEPT.sits, t);
    return shoot(t, [eye[0], eye[1] + 0.12 * shies, eye[2] + 0.35 * shies], byBed(1.2, -0.1, 1.5 + 0.2 * shies), 40, { roll: 0.04, seed: 4, sway: 0.003, shake: blows(t, [[KEPT.sits, 1.1]], 5), lit: 0.55, light: byBed(-0.4, 0, 1.8) });
  }
  // 5: on the stone, where its feet come down.
  if (t < KEPT.towers) {
    const up = soft(KEPT.stilts[2], KEPT.stands + 0.1, t);
    const shake = blows(t, [...KEPT.stilts.map((at) => [at, 1] as const), [KEPT.stands, 0.5]], 6);
    return shoot(t, rails(byBed(4.5, -2.2, 0.22), byBed(4.2, -1.9, 0.28), KEPT.floor, KEPT.towers, t), byBed(1.4, -0.2, mix(0.85, 2.3, up)), mix(50, 60, up), { roll: mix(-0.09, 0.04, up), seed: 5, shake, lit: 0.6, light: byBed(2, -0.7, 0.8) });
  }
  // 6: under it. It leans back, and then all of it comes forward.
  if (t < KEPT.name) {
    const cries = blows(t, [[KEPT.screams, 2]], 1.1) * smooth(KEPT.screams, KEPT.screams + 0.04, t);
    const back = 0.5 * soft(KEPT.screams, KEPT.screams + 0.2, t);
    return shoot(t, rails(byBed(5 + back, -1.1, 0.5), byBed(4.4 + back, -0.75, 0.55), KEPT.towers, KEPT.screams, t), byBed(0.6, 0, 2.75), 58 + 7 * back, { roll: mix(-0.1, 0.06, smooth(KEPT.towers, KEPT.screams, t)), seed: 6, shake: cries, lit: 0.75, light: byBed(2.4, 0, 2.4) });
  }
  // 7: the two of them.
  const shot = shoot(t, rails([x - 1.35, y + 0.95, z - 3.1], [x - 1.2, y + 1.05, z - 2.9], KEPT.name, ends, t), [x + 0.3, y + 2.15, BED.z], 44, { roll: -0.04, seed: 7, shake: blows(t, [[KEPT.screams, 1.6]], 1.1), lit: 0.7, light: byBed(1.9, 0, 2.7) });
  return returns(t, shot, follow, ends, 1.7, { over: 0.2 });
}

/** Its face while it is beside him, and behind its front. */
const faceAt = (t: number): P3 => [0.38, Y.cistern + track(t, [SLEPT.face, 1.58], [SLEPT.cracks[0] + 0.15, 1.68], [SLEPT.cracks[2] + 0.1, 1.98]), second.hero.z - 0.78];
export const SLEPT_CUTS: readonly number[] = [SLEPT.cut, SLEPT.hands, SLEPT.him, SLEPT.face, SLEPT.rears, SLEPT.name];
export function sleptShot(t: number, follow: CameraShot): CameraShot {
  const { ends } = SLEPT;
  if (t <= 0 || t >= ends) return follow;
  const { x, y, z } = second.hero;
  // 1: the gate has shut behind him, and there is one light.
  if (t < SLEPT.cut) return leaves(t, follow, shoot(t, [x + 1.2, y + 1.5, z - 2.9], [x, y + 1.2, UNDER.z], 50, { seed: 1, shake: blows(t, [[SLEPT.gate, 0.8]], 6), lit: 0.1 }), SLEPT.cut);
  // 2: over the water, with him, towards what is left of the bed.
  if (t < SLEPT.hands) return shoot(t, rails([x - 1.9, y + 0.4, z - 3.6], [x - 1.45, y + 0.45, z - 1.7], SLEPT.cut, SLEPT.hands, t), [x + 0.1, y + 1.35, UNDER.z], 38, { roll: 0.03, seed: 2, sway: 0.005, lit: 0.12, light: byIt(2.2, 0, 1.2) });
  // 3: on the floor before it. Something reaches out from under the bed.
  if (t < SLEPT.him) {
    const shake = blows(t, [...SLEPT.lays.map((at) => [at, 0.6] as const), [SLEPT.pulls + 0.15, 0.9]], 7);
    return shoot(t, rails(byIt(5.1, -1.2, 0.36), byIt(4.7, -0.95, 0.4), SLEPT.hands, SLEPT.him, t), byIt(1.5, 0.05, mix(0.62, 0.85, soft(SLEPT.pulls, SLEPT.him, t))), 40, { roll: -0.07, seed: 3, shake, lit: mix(0.4, 0.75, smooth(SLEPT.pulls, SLEPT.pulls + 0.2, t)), light: byIt(3, -0.3, 0.5) });
  }
  // 4: his face. Its light goes out, and comes on again behind him.
  if (t < SLEPT.face) {
    const lit = t < SLEPT.out ? 0.75 : 0.7 * smooth(SLEPT.kindles, SLEPT.kindles + 0.4, t);
    return shoot(t, rails([x - 0.75, y + 1.62, z + 2.6], [x - 0.35, y + 1.6, z + 2.25], SLEPT.him, SLEPT.face, t), [x + 0.3, y + 1.58, z], mix(35, 32, smooth(SLEPT.him, SLEPT.face, t)), { seed: 4, sway: 0.004, lit, light: t < SLEPT.out ? [x, y + 1.7, z + 0.3] : [0.45, y + 1.8, z - 0.35] });
  }
  // 5: too close. It turns its head, and turns it on.
  if (t < SLEPT.rears) {
    const shake = blows(t, [...SLEPT.cracks.map((at) => [at, 0.5] as const), [SLEPT.lunges, 2]], 6);
    const [fx, fy, fz] = faceAt(t);
    const near = smooth(SLEPT.face, SLEPT.lunges, t);
    return shoot(t, [fx + mix(0.62, 0.45, near), fy + mix(-0.12, 0.02, near), fz + mix(1.5, 1.12, near)], [fx, fy, fz], 38, { roll: mix(0.04, 0.22, near), seed: 5, sway: 0.003, shake, lit: 0.8, light: [fx + 0.1, fy, fz + 0.5] });
  }
  // 6: before it, as it gets up.
  if (t < SLEPT.name) {
    const cries = blows(t, [[SLEPT.shrieks, 2]], 1.1) * smooth(SLEPT.shrieks, SLEPT.shrieks + 0.04, t);
    const back = 0.5 * soft(SLEPT.shrieks, SLEPT.shrieks + 0.2, t);
    return shoot(t, rails(byIt(5 + back, 0.9, 0.45), byIt(4.5 + back, 0.7, 0.5), SLEPT.rears, SLEPT.shrieks, t), byIt(0.6, 0, 1.95), 52 + 7 * back, { roll: 0.08, seed: 6, shake: cries, lit: 0.8, light: byIt(1.8, 0, 2) });
  }
  // 7: the two of them.
  const shot = shoot(t, rails([x + 1.3, y + 1.05, z - 3], [x + 1.15, y + 1.1, z - 2.8], SLEPT.name, ends, t), [x - 0.35, y + 1.75, UNDER.z], 36, { roll: 0.04, seed: 7, shake: blows(t, [[SLEPT.shrieks, 1.6]], 1.1) + blows(t, [[SLEPT.falls, 0.7]], 6), lit: 0.75, light: byIt(1.6, 0, 1.9) });
  return returns(t, shot, follow, ends, 1.7, { over: 0.2 });
}
