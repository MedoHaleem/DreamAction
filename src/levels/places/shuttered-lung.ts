import type { Floor, Leap, Pose, Spot, Wall, WallBox } from "../world";
import { around, beside, door, floor, ramp, ROOM, type Stretch, wall, Y } from "./shuttered-base";
import { pit, round } from "./shuttered-bath";

/**
 * Night 3, first round, out of the foundry by its south door and back in by the coal door: a brick throat in which the breath moves him,
 * a bedroom that drifts, beds on chains over nothing, the engine that pumps the draught, and a yard of cinders.
 */

const y = Y.foundry;
const high = y + ROOM;
export const ENGINE_Y = -30.5;

/** The throat: ribs stand out from both walls by turns of the breath, and whoever has one behind him is not dragged back. */
export const THROAT = { x: 36, x0: 33, x1: 39, z0: -9, z1: 16, back: 2.3, on: 2.4 } as const;
export const RIBS: readonly WallBox[] = [11, 7, 3, -1, -5].flatMap((z) => [
  wall(THROAT.x0, THROAT.x0 + 1.9, z - 0.3, z + 0.3, y, high, { tag: "rib" }),
  wall(THROAT.x1 - 1.9, THROAT.x1, z - 0.3, z + 0.3, y, high, { tag: "rib" }),
]);

/** What drifts through the bedroom: where the middle of its way is, how far it goes to either side, and which way with the inhale. */
export const DRIFTS: readonly { x: number; z: number; far: number; way: 1 | -1; what: "wardrobe" | "bed"; hw: number; hd: number; high: number }[] = [
  { x: 43.4, z: -12.6, far: 3.6, way: 1, what: "wardrobe", hw: 1.1, hd: 0.45, high: 2.4 },
  { x: 34.4, z: -18, far: 3, way: 1, what: "bed", hw: 1.1, hd: 0.6, high: 0.75 },
  { x: 40.4, z: -24, far: 4.4, way: -1, what: "wardrobe", hw: 1.1, hd: 0.45, high: 2.4 },
  { x: 44.4, z: -26.8, far: 3.6, way: 1, what: "bed", hw: 1.1, hd: 0.6, high: 0.75 },
];

/** Beds over a black hall. The gaps between them are too wide for him, but for the air at his back as the house lets go. */
export const HALL = { x0: 61, x1: 90, z0: -29, z1: -5.6 } as const;
export const HUNG: readonly { x: number; z: number; hw: number; hd: number }[] = [
  { x: 67.2, z: -20, hw: 2, hd: 2.4 },
  { x: 75.4, z: -20, hw: 2, hd: 2.4 },
  { x: 75.4, z: -11.8, hw: 2.4, hd: 2 },
];
/** Seconds of the breath from and until which the air carries him. */
export const CARRIES = { from: 4.4, to: 7.5, back: 2.6 } as const;
const over = (id: string, from: readonly [number, number], to: readonly [number, number]): Leap => ({ id, from: { x: from[0], y, z: from[1] }, to: { x: to[0], y, z: to[1] }, wide: 2, lasts: 0.95, high: 1.1 });
export const FLIGHTS: readonly Leap[] = [
  over("air", [60.6, -20], [65.7, -20]),
  over("air", [68.8, -20], [73.9, -20]),
  over("air", [75.4, -18], [75.4, -13.3]),
  over("air", [75.4, -10.2], [75.4, -5.0]),
];

/** The iron lung: its slats, the four bolts that hold the bellows, and the stones to stand behind. */
export const ENGINE = { x: 80, z: 24, r: 12.5, him: 2.5, them: 8, bites: 2.2, damage: 16, bite: 55 } as const;
export const SLATS: Spot = { x: 88.6, y: ENGINE_Y, z: 24 };
export const BOLTS: readonly Spot[] = [
  { x: 89.0, y: ENGINE_Y + 1.7, z: 19 },
  { x: 89.0, y: ENGINE_Y + 1.7, z: 29 },
  { x: 89.0, y: ENGINE_Y + 4.1, z: 21.4 },
  { x: 89.0, y: ENGINE_Y + 4.1, z: 26.6 },
];
export const STONES: readonly Wall[] = ([[81.6, 20.4], [81.6, 27.6], [76.2, 24], [73.4, 17.6], [73.4, 30.4]] as const).map(([x, z]) => ({ shape: "post", x, z, r: 0.95, low: ENGINE_Y, high: ENGINE_Y + 1.15, tag: "lung-stone" }));

/** Heaps of slag in the yard of cinders. */
export const SLAG: readonly Wall[] = ([[61.6, 70.2, 1.7, 2.2], [55.4, 63.4, 1.9, 2.6], [50.2, 70, 1.8, 2.4], [61.4, 53.4, 1.8, 2.3], [50.4, 57.8, 1.2, 1.1]] as const).map(([x, z, r, tall]) => ({ shape: "post", x, z, r, low: y, high: y + tall, tag: "slag" }));

const bed = ({ x, z, hw, hd }: (typeof HUNG)[number]): Floor => floor(x - hw, x + hw, z - hd, z + hd, y, { open: true, tag: "hung-bed" });
export const lung: Stretch = {
  floors: [
    floor(THROAT.x0, THROAT.x1, THROAT.z0, 15.5, y),
    floor(34, 38, 15.5, 16, y),
    floor(29, 51, -29, -9, y),
    floor(51, HALL.x0, -23, -17, y),
    ...HUNG.map(bed),
    floor(70, 86, HALL.z1, 3, y),
    ramp(77, 83, 3, 11.8, y, ENGINE_Y),
    pit(ENGINE.x, ENGINE.z, ENGINE.r, ENGINE_Y),
    ramp(77, 83, 45, 36.2, y, ENGINE_Y),
    floor(75, 85, 45, 71, y),
    floor(66, 75, 62, 70, y),
    floor(46, 66, 48, 75, y, { tag: "tall" }),
    floor(42, 46, 50, 54, y),
  ],
  walls: [
    door("throat-door", 34, 38, 15.55, 16, y),
    wall(THROAT.x0, 34, 15.5, 16, y, high),
    wall(38, THROAT.x1, 15.5, 16, y, high),
    ...beside(THROAT.x0, THROAT.x1, THROAT.z0, 15.5, "z", y, high),
    ...RIBS,
    ...around(29, 51, -29, -9, y, high, { n: [[33, 39]], e: [[-22, -18]] }),
    ...DRIFTS.map(({ hw, hd, high: tall, what }, i): WallBox => ({ shape: "box", x: 0, z: 0, hw, hd, low: 0, high: tall, mover: `drift-${i}`, tag: `drift-${what}` })),
    door("hung-door", 51, 51.5, -22, -18, y),
    ...beside(51.5, HALL.x0 - 0.5, -23, -17, "x", y, high),
    ...around(HALL.x0, HALL.x1, HALL.z0, HALL.z1, y - 9, high + 2, { w: [[-23, -17]], n: [[70, 86]] }),
    // Under the two ledges the hall goes on down.
    wall(HALL.x0 - 0.5, HALL.x0, -23, -17, y - 9, y - 0.05),
    wall(70, 86, HALL.z1, HALL.z1 + 0.5, y - 9, y - 0.05),
    ...around(70, 86, HALL.z1 + 0.5, 3, y, high, { n: [[77, 83]], s: [[69, 87]] }),
    ...beside(77, 83, 3.5, 12, "z", ENGINE_Y, high),
    ...round(ENGINE, ENGINE_Y, ENGINE_Y + 9.5, "engine-hall", [[0, 0.25], [Math.PI, 0.25]]),
    ...STONES,
    // The bellows stand out from the east wall.
    wall(89.4, 92.4, 17.5, 30.5, ENGINE_Y, ENGINE_Y + 7, { tag: "bellows" }),
    door("engine-door", 78, 82, 44.6, 45, y),
    ...beside(77, 83, 36, 44.5, "z", ENGINE_Y, high),
    ...around(75, 85, 45, 71, y, high, { s: [[78, 82]], w: [[62, 70]] }),
    ...beside(66.5, 74.5, 62, 70, "x", y, high),
    ...around(46, 66, 48, 75, y, high + 2, { e: [[62, 70]], w: [[50, 54]] }),
    ...SLAG,
    ...beside(42.5, 45.5, 50, 54, "x", y, high),
    door("coal-door", 42, 42.5, 50, 54, y),
  ],
  movers: Object.fromEntries(DRIFTS.map(({ x, z, far, way }, i): [string, Pose] => [`drift-${i}`, { x: x - far * way, y, z, turn: 0 }])),
  leaps: FLIGHTS,
  gifts: [
    { what: "heart", x: 31, y, z: -26.6 },
    { what: "heart", x: 83.4, y, z: 48 },
    { what: "star", x: 77, y, z: 69.4 },
    { what: "heart", x: 48, y, z: 73 },
  ],
};
