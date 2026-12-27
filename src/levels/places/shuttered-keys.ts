import type { Spot, Wall, WallBox } from "../world";
import { around, beside, door, floor, ramp, rampX, ROOM, type Stretch, T, wall, Y } from "./shuttered-base";

/**
 * Night 2, behind the conservatory: a dead palm house, a dark room, a passage where one lamp walks ahead, a chapel of keys, the hall
 * of locks, a row of confession boxes, the robing room, and the gallery with ears in its wall that leads round to the ward.
 */

const y = Y.ward;
/** The chapel of keys lies two metres lower. */
export const KEYS = -15.5;

/** Beds of dead palms. */
export const PALM_BEDS: readonly WallBox[] = ([[53.6, 14.6, 1.3, 4.6], [60.4, 18.4, 1.3, 6.2]] as const).map(([x, z, hw, hd]) => ({ shape: "box", x, z, hw, hd, low: y, high: y + 0.7, tag: "palm-bed" }));
/** What falls out of the glass roof. */
export const PANE = { r: 1.25, warns: 1.3, damage: 13, them: 45, most: 4, each: 4 } as const;
export const PALMS = { x0: 46, x1: 67, z0: 1, z1: 28 } as const;

/** Where somebody may stand when the lamps come back, and the plate on its line that has shown it. */
export const PLATES: readonly { at: Spot; plate: Spot; turn: number }[] = [
  { at: { x: 72, y, z: 8.4 }, plate: { x: 71.4, y: y + 1.9, z: 1.6 }, turn: 0 },
  { at: { x: 83.6, y, z: 8 }, plate: { x: 75.6, y: y + 1.9, z: 1.6 }, turn: 0 },
  { at: { x: 84, y, z: -4 }, plate: { x: 79.6, y: y + 1.9, z: -3.4 }, turn: Math.PI / 2 },
  { at: { x: 71, y, z: -7.5 }, plate: { x: 72.4, y: y + 1.9, z: -3.6 }, turn: Math.PI },
];
export const DARK_ROOM = { x0: 68, x1: 86, z0: -13, z1: 11 } as const;
export const DEVELOPERS: readonly WallBox[] = [
  { shape: "box", x: 75, z: 0.4, hw: 3.2, hd: 0.7, low: y, high: y + 0.95, tag: "developer" },
  { shape: "box", x: 72.6, z: -5, hw: 1.8, hd: 0.6, low: y, high: y + 0.95, tag: "developer" },
];

/** The lamp on its rail: how far it glides ahead of him, and how wide its ring of light is. */
export const RAIL = { swings: 3.4, r: 3.6, high: 2.7 } as const;

/** Four racks of keys, through which one sees, and the key that hangs still. */
export const RACKS: readonly WallBox[] = ([[65.6, -33.6, 2.6, 0.25], [56, -27.4, 3.4, 0.25], [46.2, -22.2, 0.25, 2.6], [57, -34, 3.4, 0.25]] as const).map(([x, z, hw, hd]) => ({ shape: "box", x, z, hw, hd, low: KEYS, high: KEYS + 3.5, see: true, tag: "key-rack" }));
export const STILL_KEY: Spot = { x: 56, y: KEYS + 2.15, z: -31 };
export const CHAPEL_OF_KEYS = { x0: 42, x1: 70, z0: -37, z1: -18 } as const;

export const HALL_OF_LOCKS = { x0: 12, x1: 34, z0: -37, z1: -18 } as const;
/** The confession boxes along both walls, each looking into the row. */
export const BOXES: readonly (WallBox & { heading: number })[] = [
  ...[-13.4, -8.8, -4.2, 0.4, 5, 9.6].map((x) => [x, -36, 0] as const),
  ...[-5.4, -0.8, 3.8, 8.4].map((x) => [x, -21, Math.PI] as const),
].map(([x, z, heading]) => ({ shape: "box", x, z, hw: 1.25, hd: 0.85, low: y, high: y + 2.7, tag: "confessional", heading }));
/** The robing room: a row of vestments that one walks round. */
export const VESTMENTS: WallBox = { shape: "box", x: -14.4, z: -10, hw: 0.5, hd: 4, low: y, high: y + 2.1, tag: "vestments" };
export const BASIN: Wall = { shape: "post", x: -4.4, z: -14.6, r: 0.55, low: y, high: y + 1, tag: "basin" };
/** Brass ears in the wall of the gallery, by their x. */
export const EARS = [5, 9, 13, 17, 21, 25] as const;

/** Where one does not fall from the galleries. */
const high = y + ROOM;
export const keys: Stretch = {
  floors: [
    floor(44, 46, 12, 16, y),
    floor(PALMS.x0, PALMS.x1, PALMS.z0, PALMS.z1, y),
    floor(67, 68, 4, 8, y),
    floor(68, 86, -13, 11, y),
    ramp(74, 78, -13, -24, y, KEYS),
    floor(70, 78.5, -32, -24, KEYS),
    floor(42, 70, -37, -18, KEYS),
    rampX(42, 34, -30, -26, KEYS, y),
    floor(12, 34, -37, -18, y),
    floor(-16, 12, -37, -20, y),
    floor(-20, 2, -20, 0, y),
    floor(2, 28, -11, -6, y),
    floor(28, 34, -11, 4, y),
  ],
  walls: [
    ...beside(44 + T, 46 - T, 12, 16, "x", y, high),
    door("palm-door", 44, 44 + T, 12, 16, y),
    ...around(46, 67, 1, 28, y, high, { w: [[12, 16]], e: [[4, 8]] }),
    door("dark-door", 67, 67 + T, 4, 8, y),
    ...around(68, 86, -13, 11, y, high, { w: [[4, 8]], s: [[74, 78]] }),
    door("dark-south", 74, 78, -13.5, -13, y),
    ...beside(74, 78, -24, -13, "z", KEYS, high),
    ...around(70, 78.5, -32, -24, KEYS, KEYS + ROOM, { n: [[74, 78]], w: [[-30, -26]] }),
    ...around(42, 70, -37, -18, KEYS, KEYS + ROOM, { e: [[-30, -26]], w: [[-30, -26]] }),
    ...beside(34 + T, 42 - T, -30, -26, "x", KEYS, high),
    ...around(12, 34, -37, -18, y, high, { e: [[-30, -26]], w: [[-30, -26]] }),
    door("lock-door", 41.5, 42, -30, -26, KEYS),
    door("confession-door", 12 - T, 12, -30, -26, y),
    ...around(-16, 12, -37, -20, y, high, { e: [[-30, -26]], n: [[-12, -8]] }),
    ...around(-20, 2, -20, 0, y, high, { s: [[-12, -8]], e: [[-11, -6]] }),
    wall(2, 34 + T, -11 - T, -11, y, high),
    wall(2, 28, -6, -6 + T, y, high),
    wall(28 - T, 28, -6 + T, 4 - T, y, high),
    wall(34, 34 + T, -11, 4 - T, y, high),
    // The conservatory again, from the south.
    door("ward-south", 29, 33, 4 - T, 4, y),
    // Glass between the conservatory and the ward: one has seen it all the while.
    wall(24 - 0.08, 24 + 0.08, 4, 5, y, high, { see: true, tag: "glass-wall" }),
    wall(24 - 0.08, 24 + 0.08, 9, 20, y, high, { see: true, tag: "glass-wall" }),
    wall(24 - 0.08, 24 + 0.08, 5, 9, y, high, { see: true, tag: "glass-door", id: "ward-door" }),
    wall(16, 24, 20 - 0.08, 20 + 0.08, y, high, { see: true, tag: "glass-wall" }),
    wall(16 - 0.08, 16 + 0.08, 20, 26, y, high, { see: true, tag: "glass-wall" }),
    ...PALM_BEDS, ...DEVELOPERS, ...RACKS, ...BOXES.map(({ heading: _, ...box }) => box), VESTMENTS, BASIN,
  ],
  gifts: [
    { what: "heart", x: -16.8, y, z: -3 },
    { what: "star", x: 44.4, y: KEYS, z: -35 },
    { what: "heart", x: 83.6, y, z: -10.6 },
  ],
};
