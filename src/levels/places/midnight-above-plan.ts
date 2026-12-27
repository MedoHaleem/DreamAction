import type { Pose, Spot } from "../ground";
import { bars, box, type GateAt, on, post, type Stretch } from "./midnight-base";

/**
 * The end of the third turn: a painted cloud lifts him out of the theatre on to the fly deck, over a beam to the two crosses
 * from which all strings hang, and the last string lets him down into the bell hall. The rules are in `midnight-above.ts`.
 */

export const HIGH = 15;
const between = (way: readonly Spot[], k: number): Spot => {
  const at = Math.max(0, Math.min(1, k)) * (way.length - 1);
  const i = Math.min(way.length - 2, Math.floor(at));
  const [a, b, u] = [way[i]!, way[i + 1]!, at - i];
  return on(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u);
};
const soft = (u: number): number => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};

/** The cloud comes down in so many seconds, waits for him, and goes up. */
export const CLOUD = { r: 2.6, comes: 2.6, waits: 0.7, seconds: 7, way: [on(6, 0.06, -123.4), on(6, 5, -123.3), on(6, 10, -122.4), on(5.6, 14.6, -119.4), on(5, HIGH, -115.4)] } as const;
export const cloudAt = (t: number): Pose => ({ ...between(CLOUD.way, soft(t / CLOUD.seconds)), turn: 0 });
export const cloudComes = (t: number): Pose => ({ ...CLOUD.way[0], y: 0.06 + 13 * (1 - soft(t / CLOUD.comes)), turn: 0 });

export const DECK = { x: 4, z: -110.2, hw: 3.4, hd: 3.2 } as const;
export const BEAMS = [{ x: -0.6, z: -102, hw: 1.8, hd: 6.8, turn: Math.atan2(-9, 18) }, { x: -9, z: -76.8, hw: 1.8, hd: 6.4, turn: Math.atan2(-6, 26) }] as const;
export const CROSS = { x: -6, z: -89.6, r: 7.5 } as const;
/** Amber knots above the heads of those who hang up here. */
export const KNOT = { up: 3.1, r: 0.42, health: 12 } as const;
/** The second cross: a reel winds the strings in. Its floor turns, and now and then everybody is pulled nearer to the drum. */
export const SPOOL = { x: -12, z: -64, r: 7.5, drum: 1.6, high: 2.8, turns: 0.2, every: 6.5, warn: 1, pulls: 0.9, speed: 4.4, reach: 0.75, damage: 15 } as const;

/** The bar on the last string. */
export const BAR = { r: 2.3, waits: 0.8, seconds: 7.5, way: [on(-11.4, HIGH, -54.4), on(-9.6, 13.4, -50.6), on(-7, 8.6, -46.4), on(-5.8, 4, -44.6), on(-5.6, 0, -44.2)] } as const;
export const barAt = (t: number): Pose => ({ ...between(BAR.way, soft(t / BAR.seconds)), turn: Math.max(0, Math.min(BAR.seconds, t)) * 0.5 });

const [, second] = BEAMS;
const GATES: readonly GateAt[] = [{ id: "gate-cross", x: second.x - Math.sin(second.turn) * 5.5, y: HIGH, z: second.z - Math.cos(second.turn) * 5.5, hw: 1.9, turn: second.turn }];
export const ABOVE: Stretch = {
  floors: [
    { shape: "ring", x: 0, z: 0, r0: 0, r1: CLOUD.r, y: 0, id: "cloud", mover: "cloud", tag: "cloud" }, box(DECK, HIGH, { tag: "deck" }), ...BEAMS.map((at) => box(at, HIGH, { turn: at.turn, tag: "beam" })),
    { shape: "ring", x: CROSS.x, z: CROSS.z, r0: 0, r1: CROSS.r, y: HIGH, tag: "cross" }, { shape: "ring", x: 0, z: 0, r0: 0, r1: SPOOL.r, y: 0, mover: "spool", tag: "spool" }, { shape: "ring", x: 0, z: 0, r0: 0, r1: BAR.r, y: 0, mover: "bar", tag: "bar" },
  ],
  walls: [post(SPOOL.x, SPOOL.z, SPOOL.drum, HIGH, HIGH + SPOOL.high), post(CROSS.x, CROSS.z, 0.55, HIGH, HIGH + 7), ...GATES.map(bars)],
  movers: { cloud: cloudComes(0), spool: { x: SPOOL.x, y: HIGH, z: SPOOL.z, turn: 0 }, bar: barAt(0) },
  rides: { cloud: Array.from({ length: 16 }, (_, i) => between(CLOUD.way, i / 15)), bar: Array.from({ length: 16 }, (_, i) => between(BAR.way, i / 15)) },
  gates: GATES,
  off: ["cloud", "gate-cross"],
  leaps: [],
  gifts: [{ what: "heart", x: 6.4, y: HIGH, z: -112 }, { what: "star", x: -12, y: HIGH, z: -92 }, { what: "heart", x: -9.6, y: HIGH, z: -75.4 },
    // On the last string, over the hall of the bell: only the bar comes past it, so it is still there on the third turn.
    { what: "heart", x: -5.8, y: 4, z: -44.6 }, { what: "heart", x: -1.4, y: 0, z: -11.9 }, { what: "star", x: 1.4, y: 0, z: -11.9 }],
};
