import type { Floor, Spot, Wall, WallBox } from "../world";
import { around, beside, door, floor, ROOM, rampX, ramp, type Stretch, T, wall, Y } from "./shuttered-base";

/**
 * Night 2, round the north and the west: the vestibule once more, a gallery over the empty bed, the operating theatre, a cabinet of
 * jars, the bath house down to its great drain, the ward the wrong way round, the little lung, and the boots.
 */

const y = Y.ward;
export const PIT = -16;
export const POOL_FLOOR = -15;

export const THEATRE = { x: 0, z: 73.5, r: 11.5, back: 15.6 } as const;
export const DOME = { x: -60, z: 9, r: 13 } as const;
/** A round wall in straight pieces, with openings where `gaps` say so: their heading from the middle, and half their width in radians. */
export function round({ x, z, r }: { x: number; z: number; r: number }, low: number, high: number, tag: string, gaps: readonly (readonly [number, number])[]): WallBox[] {
  const n = 40;
  const half = (r + 0.3) * Math.tan(Math.PI / n) + 0.05;
  return Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * Math.PI * 2)
    .filter((a) => !gaps.some(([at, wide]) => Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) < wide))
    .map((a) => ({ shape: "box", x: x + Math.sin(a) * (r + 0.3), z: z + Math.cos(a) * (r + 0.3), hw: half, hd: 0.3, turn: a, low, high, tag }));
}

/** The operating table, and the lamp that swings over the pit: how far, and how wide its light is on the floor. */
export const OPERATING: WallBox = { shape: "box", x: 0, z: 73.5, hw: 0.55, hd: 1.25, low: PIT, high: PIT + 0.95, tag: "operating-table" };
export const LAMP_TOP = 6.8;
export const BIG_LAMP = { r: 4.2, swings: 5.4, high: 4.4 } as const;

export const SHELVES: readonly WallBox[] = ([[28.4, 73.4, 3, 0.4, 0], [38.6, 76, 0.4, 4.6, 0], [22.6, 79.4, 0.4, 2.6, 0]] as const).map(([x, z, hw, hd]) => ({ shape: "box", x, z, hw, hd, low: y, high: y + 2.5, tag: "jar-shelf" }));

/** Bath tubs under laced canvas. Some of those in them are awake. */
export const TUBS: readonly WallBox[] = ([[29.5, 90], [29.5, 93.2], [29.5, 96.4], [22, 93.4], [22, 96.6], [22, 99.8], [37.8, 89.4], [37.8, 93], [37.8, 96.6], [37.8, 100.2], [13.6, 89.6], [13.6, 92.8]] as const).map(([x, z]) => ({
  shape: "box", x, z, hw: 1.15, hd: 0.55, low: y, high: y + 0.8, tag: "canvas-tub",
}));

/** The cold plunge: its water stands to the knee as the house lets go, and runs out as it draws in. */
export const PLUNGE = { x0: -20, x1: 4, z0: 86, z1: 104, slows: 0.62 } as const;
/** Tiles that come up first, under his feet. */
export const TILES: readonly (readonly [number, number])[] = [[2.5, 96], [0, 94], [-2.4, 92], [-4.4, 90.6], [-6.4, 92.6], [-8.6, 95.6], [-10.8, 98.8], [-13.4, 98.4], [-16, 97], [-18.4, 95.8]];

/** Rings of pipes across the needle bath, and the second of the breath at which each begins to shoot. */
export const NEEDLES: readonly { x: number; from: number; high: number }[] = [{ x: -29.4, from: 0.3, high: 0.5 }, { x: -35, from: 1.9, high: 1.2 }, { x: -40.6, from: 5.4, high: 1.9 }];
export const JET = { warns: 1, lasts: 1.2, damage: 13, hw: 0.75 } as const;

/** The great drain, and the three wheels that open it. */
export const DRAIN = { x: -58, z: 93.5, r: 2, bites: 1.5, damage: 20, them: 60, him: 1.7, foes: 3.6, lasts: 5 } as const;
export const VALVES: readonly { at: Spot; heading: number }[] = [
  { at: { x: -50, y: y + 1.6, z: 103.7 }, heading: Math.PI },
  { at: { x: -69.7, y: y + 1.6, z: 94 }, heading: Math.PI / 2 },
  { at: { x: -64.6, y: y + 1.6, z: 83.3 }, heading: 0 },
];

/** The cots of the wrong ward along both walls, and the bells of glass that go dark here instead of the lamps. */
export const WRONG_COTS: readonly WallBox[] = [48.5, 53, 57.5, 62, 66.5, 71, 75.5, 80].flatMap((z) => [-66.9, -51.1].map((x): WallBox => ({ shape: "box", x, z, hw: 1, hd: 0.46, low: y, high: y + 0.62, tag: "wrong-cot" })));
export const WRONG_HOODS: readonly Spot[] = [{ x: -59.4, y, z: 75 }, { x: -57.4, y, z: 64 }, { x: -61, y, z: 54 }];

export const CHART_DESK: WallBox = { shape: "box", x: -63.6, z: 37.4, hw: 0.55, hd: 1.4, low: y, high: y + 0.85, tag: "chart-desk" };

/** Four stone tubs in the dome to stand behind while the little lung draws, and two dampers in its wall. */
export const STONE_TUBS: readonly Wall[] = ([[-60, 13.6], [-60, 4.4], [-64.2, 9], [-54.6, 9]] as const).map(([x, z]) => ({ shape: "post", x, z, r: 1.25, low: y, high: y + 1.15, tag: "stone-tub" }));
export const LUNG = { draws: 1.9, damper: 70, again: 9 } as const;
export const LUNG_WHEELS: readonly { at: Spot; heading: number }[] = [
  { at: { x: DOME.x + 12.6, y: y + 1.8, z: DOME.z }, heading: -Math.PI / 2 },
  { at: { x: DOME.x - 12.6, y: y + 1.8, z: DOME.z }, heading: Math.PI / 2 },
];
export const LUNG_AT: Spot & { heading: number } = { x: -60, y, z: 1.2, heading: 0 };

const high = y + ROOM;
export const pit = (x: number, z: number, r: number, at: number): Floor => ({ shape: "ring", x, z, r0: 0, r1: r + 0.5, y: at, tag: "round" });
export const bath: Stretch = {
  floors: [
    // The vestibule once more, and the hall behind it.
    floor(-35, -31, 26, 26.5, y),
    floor(-36, -30, 26.5, 45, y),
    floor(-46, -25, 45, 57, y),
    floor(-25, 14, 52, 58.5, y),
    ramp(-2.5, 2.5, 58.5, 65, y, PIT),
    pit(THEATRE.x, THEATRE.z, THEATRE.r, PIT),
    rampX(10.5, 19, 71, 76, PIT, y),
    floor(19, 42, 62, 84, y),
    floor(31, 35, 84, 86, y),
    // The bath house.
    floor(9, 42, 86, 104, y),
    rampX(9, 4, 88, 102, y, POOL_FLOOR),
    floor(PLUNGE.x0, PLUNGE.x1, PLUNGE.z0, PLUNGE.z1, POOL_FLOOR, { tag: "pool" }),
    rampX(-20, -25, 93, 97, POOL_FLOOR, y),
    floor(-46, -25, 90, 100, y),
    floor(-70, -46, 83, 104, y),
    // The west.
    floor(-68, -50, 45, 83, y),
    floor(-66, -50, 23, 45, y),
    floor(-62, -58, 21, 23, y),
    pit(DOME.x, DOME.z, DOME.r, y),
    floor(-68, -50, -23, -4, y),
    floor(-50, -31, -17, -11, y),
    floor(-37, -31, -11, 1.5, y),
    floor(-36, -32, 1.5, 2, y),
  ],
  walls: [
    door("nursery-north", -35, -31, 26, 26.5, y),
    // The gate stands open, and black water stands in the stair behind it.
    wall(-24, -16, 26.3, 26.6, y, y + ROOM, { id: "flood", see: true, tag: "flood" }),
    ...around(-36, -30, 26.5, 45, y, high, { s: [[-36.5, -29.5]], n: [[-36.5, -29.5]] }),
    ...around(-46, -25, 45, 57, y, high, { s: [[-36, -30]], e: [[52, 57]] }),
    wall(-25, -2.5, 58.5, 59, y, high),
    wall(2.5, 14, 58.5, 59, y, high),
    wall(14, 14 + T, 52, 59, y, high),
    wall(-25, -11, 52 - T, 52, y, high),
    wall(11, 14, 52 - T, 52, y, high),
    wall(-25 - T, -25, 57, 59, y, high),
    // One leans on it and looks down.
    wall(-11, 11, 51.85, 52, y, y + 1.05, { see: true, tag: "rail" }),
    ...beside(-2.5, 2.5, 59, 62.5, "z", PIT, high),
    ...round(THEATRE, PIT, high, "theatre", [[Math.PI, 0.24], [Math.PI / 2, 0.24]]),
    OPERATING,
    ...beside(11.6, 19, 71, 76, "x", PIT, high),
    ...around(19, 42, 62, 84, y, high, { w: [[71, 76]], n: [[31, 35]] }),
    ...SHELVES,
    ...beside(31, 35, 84.5, 85.5, "z", y, high),
    ...around(9, 42, 86, 104, y, high, { s: [[31, 35]], w: [[88, 102]] }),
    ...TUBS,
    ...beside(4.5, 8.5, 88, 102, "x", POOL_FLOOR, high),
    ...around(-20, 4, 86, 104, POOL_FLOOR, high, { e: [[88, 102]], w: [[93, 97]] }),
    ...beside(-24.5, -20.5, 93, 97, "x", POOL_FLOOR, high),
    door("needle-door", -25, -24.5, 93, 97, y),
    ...around(-46, -25, 90, 100, y, high, { e: [[93, 97]], w: [[93, 97]] }),
    ...around(-70, -46, 83, 104, y, high, { e: [[93, 97]], s: [[-60, -56]] }),
    ...around(-68, -50, 45, 83, y, high, { n: [[-60, -56]], s: [[-60, -56]] }),
    door("wrong-door", -60, -56, 82.5, 83, y),
    ...WRONG_COTS,
    ...WRONG_HOODS.map(({ x, z }): Wall => ({ shape: "post", x, z, r: 0.14, low: y, high: y + 2.1, see: true, tag: "hood" })),
    ...around(-66, -50, 23, 45, y, high, { n: [[-60, -56]], s: [[-62, -58]] }),
    CHART_DESK,
    ...round(DOME, y, high, "dome", [[0, 0.17], [Math.PI, 0.17]]),
    door("dome-north", -62, -58, 22.3, 22.8, y),
    door("dome-south", -62, -58, -4.5, -4, y),
    ...STONE_TUBS,
    ...around(-68, -50, -23, -4, y, high, { n: [[-62, -58]], e: [[-17, -11]] }),
    wall(-50 + T, -31 + T, -17 - T, -17, y, high),
    wall(-50 + T, -37, -11, -11 + T, y, high),
    wall(-37 - T, -37, -11 + T, 1.5, y, high),
    wall(-31, -31 + T, -17, 1.5, y, high),
    door("nursery-south", -36, -32, 1.5, 2, y),
  ],
  gifts: [
    { what: "star", x: 21, y, z: 82.4 },
    { what: "heart", x: -52.4, y, z: 38.5 },
    { what: "heart", x: -59.6, y, z: 26 },
  ],
};
