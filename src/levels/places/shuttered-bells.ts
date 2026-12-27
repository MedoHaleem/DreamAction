import type { Spot, Wall, WallBox } from "../world";
import { around, beside, door, floor, rampX, ROOM, type Stretch, wall, Y } from "./shuttered-base";

/**
 * Night 3, second round, out of the well court by its south door and back in from the north: there is no lift, so he has to ring for it,
 * three times. An alley of bedsteads, forty people asleep, doors in a ring, a bed made up for him, beds heaped like bones, and bars over the bed.
 */

const y = Y.well;
const high = y + ROOM;
const frame = (x: number, z0: number, z1: number): WallBox => wall(x - 0.12, x + 0.12, z0, z1, y, y + 2.7, { see: true, tag: "bedstead" });

/** Bedsteads on end, side by side: one sees through them, and does not get through. */
export const FRAMES: readonly WallBox[] = [frame(-29, -31, -21), frame(-36, -27, -17), frame(-43, -31, -21)];

/** The three night bells: where each hangs, and how large it is. */
export const BELLS: readonly (Spot & { r: number })[] = [
  { x: -63, y: y + 3.1, z: -23.6, r: 0.55 },
  { x: -63, y: y + 2.1, z: 31, r: 0.5 },
  { x: -9, y: y + 1.9, z: 82, r: 1.1 },
];
/** The chimney of bed frames that the first one hangs in: four posts to go round. */
export const CHIMNEY: readonly Wall[] = ([[-66, -26.6], [-60, -26.6], [-66, -20.6], [-60, -20.6]] as const).map(([x, z]) => ({ shape: "post", x, z, r: 0.55, low: y, high: y + 8, tag: "chimney" }));

/** Forty beds, and somebody in each. */
export const SLEEPERS: readonly { x: number; z: number; out: 1 | -1 }[] = Array.from({ length: 10 }, (_, i) => -9.6 + i * 3.1).flatMap((z) => ([[-70.6, 1], [-66.6, 1], [-57.4, -1], [-53.4, -1]] as const).map(([x, out]) => ({ x, z, out })));

export const RING = { x: -63, z: 31, r: 3.6 } as const;

/** Six wooden horses, taken off their roundabout and turned to the walls. */
export const HORSES: readonly (Pick<Spot, "x" | "z"> & { west: boolean })[] = [-73, -53].flatMap((x) => [23, 28.4, 34].map((z) => ({ x, z, west: x < -60 })));

/** The bed that has been made up for him. */
export const MADE = { x: -64.3, z: 53 } as const;

/** Beds heaped to the vault: one heap that parts the room and has a way round at both ends, and three that hang on a wire. */
export const HEAP: WallBox = wall(-58.6, -55.4, 68.4, 79.5, y, y + 7, { tag: "heap" });
/** What lies along the walls of the same room, thrown there, and how high. */
export const LAID: readonly { x: number; z: number; hw: number; hd: number; high: number }[] = [
  { x: -73.2, z: 86, hw: 0.8, hd: 4.5, high: 3.6 },
  { x: -73.2, z: 98, hw: 0.8, hd: 4, high: 4.4 },
  { x: -67.6, z: 102.2, hw: 4.6, hd: 0.8, high: 4.2 },
  { x: -51, z: 102.2, hw: 4.5, hd: 0.8, high: 3.2 },
  { x: -46.8, z: 84, hw: 0.8, hd: 5.5, high: 3.8 },
];
export const STACKS: readonly { x: number; z: number; knot: Spot }[] = [
  { x: -71, z: 74, knot: { x: -72.6, y: y + 2.6, z: 78 } },
  { x: -64.5, z: 88, knot: { x: -60.6, y: y + 2.6, z: 101.6 } },
  { x: -50, z: 80, knot: { x: -46.5, y: y + 2.6, z: 76.6 } },
];
/** The mattresses that did not fit on the slope lie along both its walls, nearly up to the roof. */
export const BANKS: readonly WallBox[] = [wall(-44.4, -27.6, 91, 91.9, y, y + 3.95, { tag: "heap" }), wall(-44.4, -27.6, 96.1, 97, y, y + 3.95, { tag: "heap" })];
export const FALLS = { r: 3.3, warns: 0.9, him: 18, them: 90 } as const;

/** The third bell swings so low that it sweeps the floor, once over and once back in every breath. */
export const SWEEP = { swings: 7, r: 1.35, him: 14, them: 60, push: 9 } as const;
export const COLUMNS_THREE: readonly Wall[] = ([[-20.6, 72], [3, 72], [-20.6, 91], [3, 91]] as const).map(([x, z]) => ({ shape: "post", x, z, r: 0.9, low: y, high, tag: "bell-pier" }));

/** Three lanes in the bearers' passage. With every exhale two stretchers come down it, and one lane stays free. */
export const LANES = { x: [-23.2, -21, -18.8], z0: 21.5, z1: 51.5, hw: 0.95, damage: 12, warns: 1.2, lasts: 1.5 } as const;

export const bells: Stretch = {
  floors: [
    floor(-20, -16, -12.5, -12, y),
    floor(-22, -14, -31, -12.5, y),
    floor(-53, -22, -31, -17, y),
    floor(-73, -53, -34, -13, y, { tag: "tall" }),
    floor(-65, -61, -13, -12.5, y),
    floor(-73, -51, -12.5, 20, y),
    floor(-74, -52, 20, 42, y),
    floor(-66, -60, 42, 64.5, y),
    floor(-74, -46, 64.5, 103, y, { tag: "tall" }),
    rampX(-36, -46, 91, 97, y + 2.6, y),
    rampX(-36, -26, 91, 97, y + 2.6, y),
    floor(-26, 9, 64, 99, y, { tag: "tall" }),
    floor(-7, -1, 60, 64, y),
    floor(-24.5, 13, 52.5, 60, y),
    floor(-24.5, -17.5, 20, 52.5, y),
  ],
  walls: [
    door("court-south", -20, -16, -12.5, -12, y),
    ...around(-22, -14, -31, -12.5, y, high, { n: [[-20, -16]], w: [[-31, -17]] }),
    ...beside(-52.5, -22.5, -31, -17, "x", y, high),
    ...FRAMES,
    ...around(-73, -53, -34, -13, y, y + 8, { e: [[-31, -17]], n: [[-65, -61]] }),
    ...CHIMNEY,
    door("sleepers-door", -65, -61, -13, -12.5, y),
    ...around(-73, -51, -12, 20, y, high, { s: [[-65, -61]], n: [[-66, -60]] }),
    ...SLEEPERS.map(({ x, z }): Wall => ({ shape: "box", x, z, hw: 1.05, hd: 0.5, low: y, high: y + 0.65, tag: "sleeper-bed" })),
    ...around(-74, -52, 20.5, 42, y, high, { s: [[-66, -60]], n: [[-65, -61]] }),
    ...HORSES.map(({ x, z }): Wall => ({ shape: "box", x, z, hw: 0.95, hd: 0.3, low: y, high: y + 1.4, tag: "horse" })),
    door("ring-door", -65, -61, 42, 42.5, y),
    ...beside(-66, -60, 42.5, 64, "z", y, high),
    wall(MADE.x - 0.8, MADE.x + 0.8, MADE.z - 1.3, MADE.z + 1.3, y, y + 0.8, { tag: "made-bed" }),
    ...around(-74, -46, 64.5, 103, y, y + 7, { s: [[-66, -60]], e: [[92, 96]] }),
    HEAP,
    ...LAID.map(({ x, z, hw, hd, high: tall }): Wall => ({ shape: "box", x, z, hw, hd, low: y, high: y + tall, tag: "heap" })),
    ...STACKS.map(({ x, z }, i): Wall => ({ shape: "post", x, z, r: 1.5, low: y, high: y + 5.4, id: `stack-${i}`, tag: "stack" })),
    door("heap-door", -46, -45.5, 92, 96, y),
    ...beside(-45.4, -26.5, 91, 97, "x", y, y + 7),
    ...BANKS,
    ...around(-26, 9, 64, 99, y, y + 7, { w: [[91, 97]], s: [[-6, -2]] }),
    ...COLUMNS_THREE,
    door("bell-south", -6, -2, 63.5, 64, y),
    ...beside(-7, -1, 60.5, 63.5, "z", y, high),
    ...around(-24.5, 13, 52.5, 60, y, high, { n: [[-7, -1]], s: [[-25, -17.5], [-12, 12]] }),
    // One looks down at the bed between them.
    wall(-12, 12, 51.9, 52.05, y, high, { see: true, tag: "bars" }),
    ...beside(-24.5, -17.5, 20.5, 52, "z", y, high),
    door("bearers-door", -23, -19, 20, 20.5, y),
    // The landing of the lift stays barred until it has been rung for.
    wall(-12.1, -11.9, 6.5, 20, y, high, { id: "landing-bars", see: true, tag: "landing-bars" }),
    // Once he has gone to ring, there is no way back up to the linen.
    wall(-12.2, -12, -2, 6, y, high, { id: "linen-bars", see: true, tag: "landing-bars" }),
  ],
  off: ["linen-bars"],
  gifts: [
    { what: "heart", x: -71, y, z: -32 },
    { what: "star", x: -14.8, y, z: -29.8 },
    { what: "heart", x: -65, y, z: 57 },
    { what: "heart", x: -61, y, z: 57 },
    { what: "star", x: -48, y, z: 67 },
    { what: "heart", x: 11, y, z: 58 },
    { what: "heart", x: -18.4, y, z: 23 },
    { what: "heart", x: -54.4, y, z: -33 },
  ],
};
