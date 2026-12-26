import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { blows, held, leaves, mix, rails, returns, shoot, smooth, soft, track } from "./camera";
import { by, CHAIR as T, foldedAt, GAP, SEAT } from "./street-way";

/** The cameras of the Empty Chair. The fuller the white, the stiller they are. No WebGL here. */

export const CUTS = [T.leaves, T.near, T.empty, T.seat, T.boots, T.eyes, T.holds, T.drives[2], T.stands, T.looks] as const;

/** What its feet and its fall do to the camera. */
const shaken = (t: number): number => blows(t, [...T.drives.map((at, i) => [at, 0.4 + 0.12 * i] as const), [T.lands, 1.6]], 7);

/** From behind and above him, wherever he has come from: a square in the light of a coffee house, and a chair that somebody has left there. */
const square = (t: number, { eye: [x, , z] }: CameraShot): CameraShot => {
  const [dx, dz] = [x - SEAT.x, z - SEAT.z];
  const off = Math.hypot(dx, dz) || 1;
  const far = Math.min(24, Math.max(13, off + 4.5));
  return shoot(t, [SEAT.x + (dx / off) * far, 4.1, SEAT.z + (dz / off) * far], by(0, 0.7, GAP), 32, { seed: 1 });
};
/** The whole night, and one small chair into which it runs. */
const drains = (t: number): CameraShot => shoot(t, rails(by(1.5, 0.62, -3.6), by(1.9, 0.5, -6.6), T.leaves, T.near, t), by(0.2, 4.6, GAP + 4), mix(66, 72, smooth(T.leaves, T.near, t)), { sway: 0.003, seed: 2, roll: mix(-0.03, 0.05, held((t - T.leaves) / 2)) });
/** His face against the last of the colours. */
const face = (t: number): CameraShot => shoot(t, rails(by(1.0, 1.28, 2.75), by(0.72, 1.42, 2.15), T.near, T.empty, t), by(0.06, 1.62, 0.5), mix(36, 31, smooth(T.near, T.empty, t)), { sway: 0.005, seed: 3, roll: -0.05 });
/** Straight from above: a chair, a man, and a shadow that grows from one to the other. */
const above = (t: number): CameraShot => {
  const k = mix(held((t - T.empty) / (T.seat - T.empty)), smooth(T.empty, T.seat, t), 0.4);
  const shot = shoot(t, by(0, mix(17.5, 14.6, k), GAP / 2 + 0.05), by(0, 0, GAP / 2), 43, { sway: 0 });
  // The way from him to the chair rises from the lower left to the upper right, and turns a little.
  const turn = mix(-1.02, -0.86, k);
  const [o, u] = [by(0, 0, 0), by(Math.sin(turn), 0, Math.cos(turn))];
  return { ...shot, up: [u[0] - o[0], 0, u[2] - o[2]] };
};
/** A pipe on a seat of straw, which sinks: from some way off, with a long lens, as one looks at a painting. */
const seat = (t: number): CameraShot => shoot(t, rails(by(2.5, 3.0, GAP - 3.6), by(2.2, 2.7, GAP - 3.5), T.seat, T.boots, t), by(0, 0.87, GAP - 0.1), mix(19.5, 17.5, smooth(T.seat, T.boots, t)), { sway: 0.001, seed: 5 });
/** Down at his boots: a hand comes in from the edge of the picture and closes. */
const boots = (t: number): CameraShot => shoot(t, rails(by(1.25, 1.12, 2.2), by(1.05, 0.98, 2.0), T.boots, T.eyes, t), by(0.02, 0.1, mix(0.86, 0.66, smooth(T.boots, T.takes, t))), 34, { sway: 0.002, seed: 6, roll: 0.03, shake: blows(t, [[T.takes, 0.6]], 11) });
/** His face: down to what holds him, and up to what sits there. */
const eyes = (t: number): CameraShot => shoot(t, rails(by(0.42, 1.16, 2.25), by(0.3, 1.5, 1.85), T.eyes, T.holds, t), by(0.02, 1.6, 0.46), mix(27, 25, smooth(T.eyes, T.holds, t)), { sway: 0.003, seed: 12 });
/** From very far with a very long lens: a man and a chair. It does not move, until what sat there stands up. */
const holds = (t: number): CameraShot => {
  const k = soft(T.wakes - 0.06, T.drives[0] + 0.04, t);
  return shoot(t, by(24, mix(6.4, 5, k), GAP / 2 - 0.2), by(0, mix(0.62, 2.55, k), GAP / 2 + mix(-0.2, 0.7, k)), mix(16.4 - 0.4 * smooth(T.holds, T.wakes, t), 27.5, k), { sway: 0, shake: shaken(t) });
};
/** From the ground close behind him, up at what stands over him: too large for the picture at first, which falls back until it holds all of it. */
const gate = (t: number): CameraShot => {
  const k = 0.8 * soft(T.drives[2], T.drives[3], t) + 0.2 * soft(T.drives[3], T.drives[4], t);
  return shoot(t, by(mix(4.2, 6.2, k), 0.2, mix(-3.2, -3.9, k)), by(-1.4, mix(3.65, 4.8, k), 5), mix(55, 63, k), { sway: 0.002, seed: 8, shake: 0.6 * shaken(t) });
};
/** From far behind him: he is alone on the white, and feet come down on both sides of him. The lens is thrown back and goes up what they carry, as high as a house, before the one light in the sky; and then it only looks. */
const towers = (t: number): CameraShot => {
  const since = Math.max(0, t - T.lands);
  const hit = since > 0 ? 1 : 0;
  const up = soft(0.03, 0.5, since);
  // Where it goes down to him, the camera goes too.
  const down = foldedAt(t);
  return shoot(t, by(-1.7, 0.5, -17.5 - 2.5 * up + 0.3 * since + 5 * down), by(0.3, mix(2.1, 7.15, up) - 4.6 * down, GAP + 1.4), mix(23 - 1.5 * smooth(T.stands, T.lands, t), 42.5, up) - 1.6 * held((since - 0.4) / 0.8) - 12 * down, { sway: 0.0015, seed: 9, shake: shaken(t), roll: 0.035 * Math.exp(-since * 7) * Math.sin(since * 23) * hit });
};
/** What is not there leans down to him. */
const looks = (t: number): CameraShot => {
  const k = smooth(T.looks, T.ends - 0.9, t);
  return shoot(t, by(mix(0.85, 0.55, k), mix(0.95, 1.1, k), mix(2.5, 3.0, k)), by(0, track(t, [T.looks, 2.75], [T.looks + 0.9, 2.2]), GAP - 1.7), mix(46, 41, k), { seed: 10, roll: -0.03 });
};

export function shotAt(t: number, follow: CameraShot): CameraShot {
  if (t < T.leaves) return leaves(t, follow, square(t, follow), T.leaves - 0.1);
  if (t < T.near) return drains(t);
  if (t < T.empty) return face(t);
  if (t < T.seat) return above(t);
  if (t < T.boots) return seat(t);
  if (t < T.eyes) return boots(t);
  if (t < T.holds) return eyes(t);
  if (t < T.drives[2]) return holds(t);
  if (t < T.stands) return gate(t);
  if (t < T.looks) return towers(t);
  return returns(t, looks(t), follow, T.ends, 0.78);
}
