import { CALL } from "../../../src/levels/meets/pharmacy";
import { ROUND } from "../../../src/levels/places/pharmacy-rules";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { between, blows, held, leaves, mix, type P3, rails, returns, shoot, smooth, soft, track } from "./camera";
import { FIRST, frontAt } from "./pharmacy-wave";

/** The cameras of the Wrong Name. Every cut falls on a bell, a drawer or a blow. */

/** Where he stands until he gives way, and his face there. */
const FACE: P3 = [0.06, 1.62, 176.52];
/** In the red part the light leaves the hall for him alone, and draws a warm edge round him. */
const LONE = { light: [0, 1.5, 176], lit: 1.15 } as const satisfies { light: P3; lit: number };
/** On the edge of the counter, before him. */
export const BELL: P3 = [0, 1.3, 178.72];
/** Where the slip comes to lie. */
export const LIES: P3 = [0.08, 0.02, 177.3];
/** Where the two fists come down on the floor. */
export const FISTS: readonly P3[] = [[-2.35, 0, 176.2], [2.35, 0, 176.2]];

export const CUTS = [CALL.rings[1], CALL.drawers[0] - 0.12, CALL.above, CALL.face, CALL.below, CALL.still, CALL.slip, CALL.bursts, CALL.clench, CALL.rears, CALL.leans, CALL.back] as const;
/** What shakes the lens, and how much. */
export const HITS = [
  [CALL.bursts, 0.5], [CALL.clench, 1], ...CALL.stacks.map((when, i) => [when, 0.45 + 0.13 * i] as const), [CALL.faces, 0.3], [CALL.slams, 1], [CALL.fists[0], 0.8], [CALL.fists[1], 1], [CALL.lands, 0.8],
] as const;
const onWall = (a: number, r: number, y: number): P3 => [Math.sin(a) * r, y, ROUND.z + Math.cos(a) * r];

export function shotAt(t: number, follow: CameraShot): CameraShot {
  const shake = blows(t, HITS, 7);
  // 1: out of the fight and straight to the one thing in the hall that is still lit: a bell on a counter, that rings.
  if (t < CALL.rings[1]) return leaves(t, follow, shoot(t, [0.62, 1.74, 176.9], [0, 1.38, 178.72], 36, { seed: 1, sway: 0.002 }), CALL.rings[1] - 0.06, { over: 0.25 });
  // 2: the bell, as whoever serves here sees it. Nobody has touched it. He is small behind it, and the hall goes dark towards him.
  if (t < CUTS[1]) return shoot(t, rails([1.42, 1.64, 179.42], [1.2, 1.56, 179.3], CUTS[0], CUTS[1], t), [-0.1, 1.46, 178.0], 40, { seed: 2, sway: 0.003, shake: 0.35 * blows(t, [[CALL.rings[1], 1]]) });
  // 3: along the wall. One drawer, another, and then all of them come after the lens, which flies backwards before them, until they have it.
  if (t < CALL.above) {
    const front = frontAt(t);
    const flies = smooth(0, 0.5, front);
    const ahead = FIRST - front;
    return shoot(t, onWall(ahead - mix(0.3, 0.2, flies) + 0.42 * smooth(CALL.above - 0.75, CALL.above + 0.1, t), mix(9.7, 10.3, flies), mix(2.1, 2.3, flies)), onWall(ahead + mix(0.02, 0.27, flies) + 0.5 * smooth(CALL.above - 0.95, CALL.above + 0.05, t), 12.7, mix(2.5, 2.75, flies)), track(t, [CUTS[1], 36], [CALL.drawers[1] + 0.1, 33], [CALL.drawers[2] + 0.7, 66]), { seed: 3, roll: -0.09 * flies, sway: 0.002, shake: 0.35 * flies, light: onWall(FIRST, 12.6, 2.4), lit: 0.75 * (1 - smooth(CALL.drawers[1], CALL.drawers[2] + 0.15, t)) });
  }
  // 4: straight from above, as the clock of it all: he is what it turns about.
  if (t < CALL.face) {
    const k = mix(held((t - CALL.above) / (CALL.face - CALL.above)), smooth(CALL.above, CALL.face, t), 0.4);
    const [turn, z] = [mix(0.5, -0.35, k), mix(177.2, 176.6, k)];
    // Below the ring of tubes, or its iron would lie across the picture.
    return shoot(t, [Math.sin(turn) * 0.6, mix(6.7, 5.6, k), z - Math.cos(turn) * 0.6], [0, 0, z], 72, { seed: 4, sway: 0.003 });
  }
  // 5: from below into his face, his hand at his hat.
  if (t < CALL.below) return shoot(t, rails([-1.5, 0.92, 178.1], [-1.16, 1.12, 177.86], CALL.face, CALL.below, t), FACE, 33, { seed: 5, roll: -0.09, lit: 0.75, light: FACE });
  // 6: at his feet, straight up: the swarm winds itself up into the dome, faster and faster, and stops.
  if (t < CALL.still) {
    const k = smooth(CALL.below - 0.3, CALL.stops, t);
    return shoot(t, [mix(0.95, 0.86, k), 0.22, mix(175.3, 175.42, k)], [mix(0.3, -0.1, k), 13, mix(178.6, 180.2, k)], mix(84, 70, k), { seed: 6, roll: mix(0.5, -0.1, k), sway: 0.003 * (1 - smooth(CALL.stops - 0.2, CALL.stops, t)) });
  }
  // 7: the held breath. The slips hang like stars over a dark hall, and one comes down to him.
  if (t < CALL.slip) return shoot(t, [mix(-6.6, -6.4, held((t - CALL.still) / 0.9)), 0.5, 171.2], [0.9, 3.5, 178.6], 50, { sway: 0 });
  // 8: it settles before his feet.
  if (t < CALL.bursts) return shoot(t, rails([-0.6, 1.0, 178.4], [-0.36, 0.72, 178.05], CALL.slip, CALL.bursts, t), [0.05, 0.05, 177.16], 40, { seed: 8, sway: 0.002, roll: 0.05, shake: 0.3 * blows(t, [[CALL.struck, 1]]) });
  // 9: from above again, and falling: the whole swarm closes over the counter like a fist.
  if (t < CALL.clench) {
    const k = ((t - CALL.bursts) / (CALL.clench - CALL.bursts)) ** 2.2;
    const turn = mix(0.1, 0.75, k);
    const [x, z] = [0, mix(179.4, 180.9, k)];
    return shoot(t, [x + Math.sin(turn) * 0.7, mix(7.7, 5.6, k), z - Math.cos(turn) * 0.7], [x, 0.6, z], mix(84, 62, k), { seed: 9, shake, sway: 0.002 });
  }
  // 10: from the floor, over his shoulder: blow upon blow it is stacked up, higher than the picture, and turns its head.
  if (t < CALL.rears) {
    const k = smooth(CALL.stacks[0], CALL.stacks[4], t);
    return shoot(t, between([3.8, 0.34, 172], [3.4, 0.3, 172.6], held((t - CALL.clench) / 1.7)), [0.3, mix(2, 4, k), 180.4], mix(50, 47, smooth(CALL.stacks[4], CALL.faces, t)), { ...LONE, seed: 10, shake: 1.2 * shake, roll: -0.05, sway: 0.003 });
  }
  // 11: low beside him: a fist goes up until it stands alone against the red dome. A beat. It comes down on the bell, and the lens with it.
  if (t < CALL.leans) {
    const down = soft(CALL.slams - 0.17, CALL.slams + 0.03, t);
    return shoot(t, rails([3, 0.5, 172.1], [2.85, 0.52, 172.4], CALL.rears, CALL.leans, t), [mix(0.95, 0.5, down), mix(4.85, 3.3, down), 180], 57, { ...LONE, seed: 11, shake: 1.9 * shake, sway: 0.003 });
  }
  // 12: the floor behind his boots. A fist on either side of him, and over him a box that wears a name.
  const loom = shoot(t, between([1.1, 0.24, 172.6], [1, 0.2, 172.9], smooth(CALL.leans, CALL.over + 0.3, t)), [0.05, mix(2.35, 2.25, smooth(CALL.fists[1], CALL.over, t)), 176.4], 74, { light: LONE.light, lit: mix(1.15, 1.45, smooth(CALL.fists[1], CALL.over, t)), seed: 12, shake, sway: 0.0012 });
  if (t < CALL.back) return loom;
  // 13: it lands where it fights, close before the lens. This falls back over the counter to him while the lamps come on, one after another.
  return returns(t, shoot(t, [-4.1, 0.6, 183.9], [-0.35, mix(3, 1.75, smooth(CALL.back, CALL.lands + 0.03, t)), 188.9], 50, { seed: 13, shake: 1.6 * shake, sway: 0.003, light: LONE.light, lit: 1.1 * (1 - smooth(CALL.lands + 0.08, CALL.ends - 0.25, t)) }), follow, CALL.ends, 0.8, { over: 1.1, leads: 0.1 });
}
