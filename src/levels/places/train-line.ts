import type { Spot } from "../world";

/**
 * Where everything is that the night train has gained: the dark twin that runs beside it, the rooms under its own roofs, and
 * the wagons before the engine. For the rules and for the picture; `train-plan.ts` has the rest.
 */

/** The middle of the dark train, half its hull, and where the masts pass between the two. */
export const TWIN = { x: -12, hull: 4.2, masts: -6.4 } as const;
/** One mast every so many metres of the line. The lamp over a leap is gold for as long as the next is at least so many seconds away. */
export const MASTS = { every: 78, clear: 1.05, half: 0.75 } as const;

/** Its rear half, his own carriages once more, without a lamp: from the roof backwards to a door that he knows. */
export const REAR = { roof: [84, 106], stairs: [78, 84], mail: [56, 78], sleeper: [32, 54], mourning: [8, 30] } as const;
export const VENTILATORS = { at: [[-9.3, 90.5], [-9.3, 97.5], [-13.6, 94], [-14.6, 88]], r: 0.45, high: 1.6 } as const;
/** The sorting rack stands in the middle of the mail car and leaves two aisles; the hook comes in between two open doors. */
export const MAIL = {
  rack: { z: [65.6, 74], half: 0.42, high: 2.3 }, doors: { z: 62.4, half: 1.5 }, cage: { x: -13.7, z: [57.7, 60], high: 2.2 }, sacks: [[-9, 76.4], [-15, 75.6], [-9.1, 58.4]],
  hook: { every: 4, first: 1.5, warns: 1.15, lasts: 0.4, half: 1.05, damage: 13, hits: 55 },
} as const;
/** Bunks on both sides, and between them berths behind curtains: middle of each, along the train. */
export const BUNKS = {
  blocks: [34, 38.5, 43, 47.5, 52], hd: 1, berths: [36.25, 40.75, 45.25, 49.75], half: 1.25, from: 2.25, high: 2.4,
  swings: { first: 1.4, every: 4.6, lasts: 1.5, near: 2.3 },
} as const;
export const CORD = { y: 2.35, at: [[-10.6, 41], [-13.4, 37.4], [-10.6, 33.8]], health: 6, back: 7, throws: 7, hits: 32, slows: 7 } as const;
/** Coffins on rollers: each keeps to its row, as the tables of the dining carriage do. */
export const COFFINS = { out: 2.3, hw: 1, hd: 0.45, high: 1.75, rows: [26.4, 22.9, 20.3, 13.6, 10.6], first: 3, every: 6, warns: 1, slides: 1.2, damage: 10, hits: 24 } as const;

/** What is left of the passenger carriage: a run between two heaps of benches, under the open sky. */
export const HEAPS = [[3.2, 31, 0.8, 1.9, 1.5], [-3.25, 34.6, 0.75, 1.6, 1.3], [3.3, 40.4, 0.7, 1.7, 1.2], [-3.2, 44.2, 0.8, 1.8, 1.6], [3.2, 49.4, 0.8, 1.7, 1.4], [-3.35, 51.4, 0.65, 1.1, 1.1]] as const;
export const POSTS = [[-1.1, 38.8], [1.2, 45.6]] as const;
export const BURNT = { walls: 1.05 } as const;
export const LANDING = { board: 5.2, trunk: { x: -2.95, z: 58.85 } } as const;
/** First class: small rooms along a passage, then an open one. Their partitions, and how far these stand out from the walls. */
export const FIRST = { rooms: [60.7, 82.5], salon: [84, 101.6], partitions: [62.6, 66.2, 69.8, 73.4], from: 1.7, sofas: [[3.3, 79.4], [-3.3, 78.2], [3.3, 92.6], [-3.3, 87.6]], ramp: { z: [96, 101.6], half: 1.3 } } as const;

/** Its front half, on fire. */
export const FRONT = { saloon: [176, 198], deck: [200, 219], leaning: [221, 243], last: [243, 252], house: [214.3, 221] } as const;
export const OPEN_WAGON = [169.5, 191.5] as const;
export const FIRE_DOOR = { z: 186, half: 1.4 } as const;
export const SALOON = { chairs: [[-14.9, 180], [-9.2, 181.4], [-15, 188.6], [-14.9, 194.4], [-9.1, 192.2]], tables: [[-13.4, 191.4], [-10.6, 179.4]], smoke: { r: 2.7, back: 6 } } as const;
/** A pair of wheels on the hook of the crane: it swings, and falls once its pin is shot. */
export const WHEELS = { z: 203.6, y: 2.75, wide: 2.5, swings: 1.05, r: 1.45, health: 6, falls: 0.42, lies: 3.2, hoists: 1.6, damage: 18, hits: 120 } as const;
export const DECK = { crates: [[-15, 201.6], [-9.1, 208.6], [-14.9, 211.4]] } as const;
/** The floor lies lower at -x by `low`, and what is loose rolls down it: lanes along the train. */
export const LEANS = { low: 0.7, lanes: [224.4, 229.2, 234, 238.8], first: 2.4, every: 3.6, warns: 1, rolls: 1.15, hw: 0.45, hd: 0.8, damage: 11, hits: 30, tables: [[-8.45, 226.8], [-8.45, 231.6], [-8.45, 236.4], [-15.5, 226.8], [-15.5, 236.4]] } as const;
export const LAST = { stairs: { x: -9.6, half: 0.95, z: [242.8, 248.6] } } as const;
/** Holes in the burning roof, deep enough to stand in while a bridge passes. */
export const HOLES = { z: [236, 230, 224], x: [-16, -12.2], half: 1.2, step: 0.5, deep: 1 } as const;
export const BRIDGES = { first: 2.6, every: 4.8, warns: 2.3, low: 4.45, damage: 22 } as const;
/** The turntable of the crane. Its jib slopes down to the tank wagons once it has come round; until then it points back along the dark train. */
export const CRANE = {
  x: -12, y: 5.2, z: 209.5, r: 4.8, cab: { x: -13.7, z: 207.9, r: 0.95, high: 2.4 }, jib: { from: 4.4, to: 11.4, half: 1.4, drop: 1.6 },
  turns: [4, 8.5, 13, 17.5], lasts: 0.9, warns: 1.3, holds: 20, weight: { r: 3.9, hw: 1.7, hd: 1.7 }, damage: 14, hits: 45, begins: Math.PI, ends: Math.PI / 2,
} as const;

/** Before the engine: tank wagons with a way over their backs, and the car in which the Stoker lives. */
export const TANKS = { top: [193.5, 232], half: 3.6, stairs: [232, 237.5], crew: [237.5, 255.5], domes: [[-1.9, 217.4], [1.9, 226]], r: 0.6 } as const;
export const VALVES = { at: [[3.1, 214.2], [-3.1, 219.6], [3.1, 224.4], [-3.1, 229.2]], y: 4.55, health: 6, half: 1.05, warns: 0.5, lasts: 2, back: 6.5, damage: 8, hits: 13 } as const;
export const CREW = { bed: { x: -2.95, z: 243.6 }, stove: { x: 3.2, z: 249 }, table: { x: 2.9, z: 243 } } as const;

const [R, C, D] = [3.6, CRANE.y, TWIN.x];
/** The corners of the way, by name. */
const CORNERS = [
  ["start", -6.8, 0, 0], ["door", -6.8, 0, 17.5], ["in", -1.2, 0, 17.5], ["van", 0, 0, 19.9], ["stairs", 0, 0, 55], ["roof", 0, R, 60.5], ["over", 0, R, 100],
  ["dark", D, R, 100], ["down", D, R, 84], ["mail", D, 0, 78], ["aisle", -14.2, 0, 74.6], ["past", -14.2, 0, 65], ["cross", D, 0, 62.4], ["back", D, 0, 17.5], ["again", -1.2, 0, 17.5], ["van2", 0, 0, 19.9], ["hatch", 0, 0, 96], ["up", 0, R, 101.6],
  ["dineTop", 0, R, 118], ["dine", 0, 0, 123.5], ["jump", 0, 0, 186], ["fire", D, 0, 186], ["deck", D, 0, 243.6], ["turn", -14.2, 0, 245.4], ["buffer", -14.2, 0, 249.8], ["foot", -9.6, 0, 249.8],
  ["climb", -9.6, 0, 248.6], ["top", -9.6, R, 242.8], ["ridge", -11.6, R, 240.5], ["ramp", D, R, 218.3], ["high", D, C, 214.3], ["crane", D, C, 209.5], ["tank", -1.2, R, 209.5], ["tank2", 0, R, 211], ["tankEnd", 0, R, 232],
  ["crew", 0, 0, 237.5], ["end", 0, 0, 276],
] as const satisfies readonly (readonly [string, number, number, number])[];
export type Corner = (typeof CORNERS)[number][0];
export const PATH: readonly Spot[] = CORNERS.map(([, x, y, z]) => ({ x, y, z }));
/** Metres along the way of each corner. */
export const S = ((): Record<Corner, number> => {
  let s = 0;
  return Object.fromEntries(CORNERS.map(([name], i) => {
    const [a, b] = [PATH[Math.max(0, i - 1)]!, PATH[i]!];
    s += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    return [name, s];
  })) as Record<Corner, number>;
})();
/** Metres along the way of a place that lies `z` along the train, on the straight piece that ends or begins at a corner. */
export const onWay = (corner: Corner, z: number): number => S[corner] + Math.abs(z - CORNERS.find(([name]) => name === corner)![3]);
