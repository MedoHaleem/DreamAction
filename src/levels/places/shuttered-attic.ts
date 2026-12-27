import type { Spot, WallBox } from "../world";
import { around, beside, door, floor, ramp, rampX, ROOM, type Stretch, wall } from "./shuttered-base";

/**
 * Night 1, under the roof: the loft where it rains in, the beams over the Rotunda, the loft with the great weight of gate 1,
 * the nanny's attic, and the back stair down into the cloister again.
 */

export const ATTIC = 8;
/** The floor over the Rotunda is gone but for one strip in the middle, over which a bale of bedding swings with the breath. */
export const BEAMS = { west: -9.4, from: -5.6, to: 3.6, east: 7.4, z0: 9.4, z1: 12.6 } as const;
export const BALE = { x: -1, z: 11, swings: 6.6, r: 1.15, damage: 6, push: 9 } as const;
/** Three ropes that hold the weight. Only in the held second do they hang still, and only then does a shot cut them. */
export const ROPES: readonly Spot[] = [
  { x: 18.6, y: ATTIC + 1.55, z: 14.8 },
  { x: 30.4, y: ATTIC + 1.55, z: 5.5 },
  { x: 18.6, y: ATTIC + 1.55, z: -4.6 },
];
/** The drum on which they are wound. */
export const DRUM = { x: 22, z: 4.5, r: 1.25 } as const;
export const DOLLS = { x: 6.5, z: -12.6 } as const;
/** Tin tubs and buckets that catch the rain. */
export const TUBS: readonly Spot[] = [{ x: -36.6, y: ATTIC, z: 14.5 }, { x: -40.5, y: ATTIC, z: 5.4 }, { x: -30.6, y: ATTIC, z: 14 }, { x: -23, y: ATTIC, z: 23.6 }, { x: -19.7, y: ATTIC, z: 14.6 }];

const low = (x: number, z: number, hw: number, hd: number, high: number, tag: string, turn = 0): WallBox => ({ shape: "box", x, z, hw, hd, turn, low: ATTIC, high: ATTIC + high, tag });
/** Trunks: one shoots over them. */
export const TRUNKS: readonly WallBox[] = [low(-41.8, 13.5, 0.55, 0.95, 0.95, "trunk"), low(-27.2, 5.6, 0.95, 0.55, 0.95, "trunk", 0.3), low(25.2, 14.6, 0.95, 0.55, 0.95, "trunk", -0.2), low(21.5, -4.8, 0.55, 0.95, 0.95, "trunk", 0.4), low(12, -22.4, 0.95, 0.55, 0.95, "trunk", 0.2)];
/** The doll's house, cut open towards the room. */
export const DOLLS_HOUSE = low(DOLLS.x, DOLLS.z, 1.5, 0.75, 2.6, "dolls-house");

export const attic: Stretch = {
  floors: [
    floor(-44, -18, 3, 26, ATTIC),
    floor(-18, BEAMS.west, 3, 18, ATTIC),
    floor(BEAMS.from, BEAMS.to, BEAMS.z0, BEAMS.z1, ATTIC, { open: true, tag: "beam" }),
    floor(BEAMS.east, 16, 3, 18, ATTIC),
    floor(16, 32, -8, 18, ATTIC),
    floor(-7, 32, -26, -8, ATTIC),
    rampX(-7, -24, -20, -16, ATTIC, 4),
    floor(-31, -24, -22, -14, 4),
    ramp(-30, -26, -14, 2, 4, 0),
  ],
  walls: [
    ...around(-44, -18, 3, 26, ATTIC, ATTIC + ROOM, { w: [[18.5, 25.5]], e: [[9, 13]] }),
    // Two partitions of lath, round which the way winds.
    wall(-34.2, -33.8, 12, 26, ATTIC, ATTIC + ROOM),
    wall(-25.2, -24.8, 3, 17, ATTIC, ATTIC + ROOM),
    ...beside(-18, 16, 3, 18, "x", ATTIC, ATTIC + ROOM),
    ...around(16, 32, -8, 18, ATTIC, ATTIC + ROOM, { w: [[3, 18]], s: [[20, 24]] }),
    ...around(-7, 32, -26, -8, ATTIC, ATTIC + ROOM, { n: [[20, 24]], w: [[-20, -16]] }),
    ...beside(-24, -7, -20, -16, "x", 4, ATTIC + ROOM),
    ...around(-31, -24, -22, -14, 4, 4 + ROOM, { e: [[-20, -16]], n: [[-30, -26]] }),
    ...beside(-30, -26, -14, 1.5, "z", 0, 4 + ROOM),
    // Held by the same weight as the gate far below.
    door("weight-door", 20, 24, -8.25, -7.75, ATTIC),
    door("back-door", -30, -26, 1.5, 2, 0),
    ...TRUNKS,
    DOLLS_HOUSE,
    { shape: "post", x: DRUM.x, z: DRUM.z, r: DRUM.r, low: ATTIC, high: ATTIC + 1.9, tag: "drum" },
  ],
  leaps: [
    { from: { x: BEAMS.west - 0.35, y: ATTIC, z: 11 }, to: { x: BEAMS.from + 0.5, y: ATTIC, z: 11 }, wide: 1.5 },
    { from: { x: BEAMS.to - 0.35, y: ATTIC, z: 11 }, to: { x: BEAMS.east + 0.5, y: ATTIC, z: 11 }, wide: 1.5 },
  ],
  gifts: [
    { what: "heart", x: 15.5, y: ATTIC, z: -16.6 },
    { what: "star", x: 25.6, y: ATTIC, z: 11 },
  ],
};
