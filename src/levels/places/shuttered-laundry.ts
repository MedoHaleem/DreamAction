import type { Pose, Spot, Wall, WallBox } from "../world";
import { around, beside, door, floor, ROOM, type Stretch, T, wall, Y } from "./shuttered-base";

/**
 * Night 1, where the house does its washing, on the floor of the Wallpaper Gallery: the passage under the linen chute, the
 * drying hall, the mangle whose carpet is the floor, and the copper with its four steam cocks.
 */

const y = Y.paper;
/** Bundles fall here, two with every breath, as it lets go. */
export const CHUTE: readonly { x: number; z: number }[] = [{ x: 32.2, z: 32.6 }, { x: 34, z: 29.8 }, { x: 32, z: 27 }, { x: 34.2, z: 24.2 }, { x: 32.4, z: 21.6 }, { x: 33.8, z: 34 }];
export const BUNDLE = { r: 1.15, warns: 1.4, damage: 14 } as const;

/** Five rows of sheets on their lines, two in each, and how far the breath takes them to either side. */
export const WASH = { rows: [2.4, 5.2, 8, 10.8, 13.6], at: [28.4, 34.6], glide: 1.8, hw: 1.65, hd: 0.06, high: 2.15, rope: y + 2.45, x0: 25.4, x1: 38.4 } as const;
export const sheetName = (row: number, k: number): string => `wash-${row}-${k}`;
/** The lines themselves: roads for what flies on them. */
export const WASH_LINES: readonly (readonly [Spot, Spot])[] = [
  ...WASH.rows.map((z) => [{ x: WASH.x0, y: WASH.rope, z }, { x: WASH.x1, y: WASH.rope, z }] as const),
  ...[WASH.x0, WASH.x1].map((x) => [{ x, y: WASH.rope, z: WASH.rows[0] }, { x, y: WASH.rope, z: WASH.rows[4] }] as const),
];

/** Two rollers, and before them the carpet that they take in with every inhale and give back flat. */
export const MANGLE = { x0: -2, x1: 8, rollers: 4.9, back: 3.4, end: 19, high: 2.3, draws: 2.7, foes: 3.5, bites: 0.75, damage: 24, push: 8, them: 70 } as const;
/** The gap in the wall of the shaft behind the carpet. */
export const WINDOW = { x0: 0, x1: 10 } as const;

/** The copper, as big as a room, and the four cocks round it; each blows a white wall across the floor. */
export const COPPER = { x: -3.5, z: -17, r: 4.3, high: 3.3 } as const;
export const STEAM = { warns: 1, lasts: 4, damage: 12, every: 1.4, them: 15 } as const;
const OUT = COPPER.r + 0.3;
export interface Cock {
  at: Spot;
  heading: number;
  wall: { x: number; z: number; hw: number; hd: number };
}
export const COCKS: readonly Cock[] = [
  { at: { x: COPPER.x, y: y + 1.55, z: COPPER.z + OUT }, heading: 0, wall: { x: COPPER.x, z: -5, hw: 1.3, hd: 7.6 } },
  { at: { x: COPPER.x + OUT, y: y + 1.55, z: COPPER.z }, heading: Math.PI / 2, wall: { x: 7.3, z: COPPER.z, hw: 6.3, hd: 1.3 } },
  { at: { x: COPPER.x, y: y + 1.55, z: COPPER.z - OUT }, heading: Math.PI, wall: { x: COPPER.x, z: -24.6, hw: 1.3, hd: 3.1 } },
  { at: { x: COPPER.x - OUT, y: y + 1.55, z: COPPER.z }, heading: -Math.PI / 2, wall: { x: -10.8, z: COPPER.z, hw: 2.9, hd: 1.3 } },
];

const high = y + ROOM;
/** Baskets of wet washing and coal: one shoots over them. */
export const BASKETS: readonly WallBox[] = ([[22, 16.4, 0.3], [41.8, 7, 1.4], [25, -2.6, -0.2], [13.4, 7, 0.4], [-10.6, 16.8, 0.8], [10.8, -4.6, 0.2], [9.8, -25.4, -0.4]] as const).map(([x, z, turn]) => ({ shape: "box", x, z, turn, hw: 0.8, hd: 0.5, low: y, high: y + 0.95, tag: "basket" }));

export const laundry: Stretch = {
  floors: [
    floor(30, 36, 19, 36, y),
    floor(18, 44, -5, 19, y),
    floor(-13, 18, 3, 19.5, y),
    floor(WINDOW.x0, WINDOW.x1, 19.5, 20, y),
    floor(-14, 14, -28, 3, y),
  ],
  walls: [
    ...beside(30, 36, 19, 36, "z", y, high),
    door("pantry-south", 31, 35, 36 - T, 36, y),
    ...around(18, 44, -5, 19, y, high, { n: [[31, 35]], w: [[10, 14]] }),
    ...around(-13, 18, 3, 19.5, y, high, { n: [[WINDOW.x0, WINDOW.x1]], e: [[10, 14]], s: [[-10, -6]] }),
    ...around(-14, 14, -28, 3, y, high, { n: [[-10, -6]], e: [[-24, -20]] }),
    // One leans on it and looks down; nobody climbs over.
    wall(WINDOW.x0, WINDOW.x1, 19.75, 20, y, y + 1.05, { see: true, tag: "sill" }),
    wall(MANGLE.x0, MANGLE.x1, MANGLE.back, MANGLE.rollers, y, y + MANGLE.high, { tag: "mangle" }),
    { shape: "post", x: COPPER.x, z: COPPER.z, r: COPPER.r, low: y, high: y + COPPER.high, tag: "copper" },
    ...BASKETS,
    ...WASH.rows.flatMap((_, row) => WASH.at.map((__, k): Wall => ({ shape: "box", x: 0, z: 0, hw: WASH.hw, hd: WASH.hd, low: 0.2, high: WASH.high, mover: sheetName(row, k), tag: "wash" }))),
  ],
  movers: Object.fromEntries(WASH.rows.flatMap((z, row) => WASH.at.map((x, k): [string, Pose] => [sheetName(row, k), { x, y, z, turn: 0 }]))),
};
