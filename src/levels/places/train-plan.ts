import type { Spot } from "../world";

/**
 * Where everything on the night train is, in metres: for its rules and for its picture. The train itself stands still and
 * points along +z; the world runs past it. Floors of the carriages lie at 0, their roofs at `ROOF`.
 */

export const ROOF = 3.6;
/** Metres by which the engine stands further forward than it did when the train was a third as long. All that belongs to the Stoker goes with it. */
export const SHIFT = 88;
/** Half the width of a carriage within its side walls, and the height of its ceiling. */
export const HALF = 4;
export const CEILING = 3.3;

/** Where each piece of the train begins and ends. */
export const CARS = {
  mail: [-14, 9.6], van: [10, 25], passengers: [27, 55], stairsUp: [55, 60.5], sleeperBack: [60.5, 82.5], sleeperFront: [84, 104.2], brake: [108, 111.4], diningRoof: [115.2, 118],
  stairsDown: [118, 123.5], dining: [123.5, 143.5], goods: [145.5, 167.5], tender: [169.5 + SHIFT, 191.5 + SHIFT],
} as const;

/** The platform he starts from, in metres of its own: it slides back past the train, and its slabs fall one by one, from behind him and from in front. */
export const PLATFORM = { x: -6.8, half: 2.2, from: -9, slab: 3, count: 30 } as const;
/** What stands on it, along its outer edge and beside the train. It falls with its slab. */
export const ON_PLATFORM = { posts: [2, 16, 30, 44, 58, 72], benches: [9, 37], carts: [[-5.5, 23.5], [-8.2, 50]] } as const;
export const slabOf = (z: number): number => Math.floor((z - PLATFORM.from) / PLATFORM.slab);
/** The open door of the luggage van, in its wall on the platform's side. */
export const VAN_DOOR = { z: 17.5, half: 1.4 } as const;

/** Lanes on the roofs and on the tender: left, middle and right of whoever runs forward. */
export const LANES = [{ name: "left", x: 2.6 }, { name: "middle", x: 0 }, { name: "right", x: -2.6 }] as const;
/** What a signal arm sweeps: half its width, a little into the next lane, so that nobody is safe between two; and how high above the roof. The high arms pass over his head, and meet only what is tall. */
export const ARM = { half: 1.25, low: 0.8, high: 2.2, tall: [2.5, 3.3] } as const;

/** Roof hatches, with y on the roof. The lid opens forwards and stands `LID.ahead` in front of the middle. */
export const HATCHES: readonly Spot[] = [{ x: -2.3, y: ROOF, z: 88.5 }, { x: 2.3, y: ROOF, z: 92.5 }, { x: -2.3, y: ROOF, z: 97 }, { x: 2.3, y: ROOF, z: 101 }];
export const LID = { ahead: 0.85, half: 0.75, thick: 0.07, high: 1.25 } as const;

/** The near end of the dining roof is torn open from its right edge to `to`: whoever leaps lands beside that. */
export const TORN = { to: 0.2, end: 116.5 } as const;
/** A plank along the edge of the stair well, for whoever is curious: it leads from the roof to a star. */
export const PLANK = { x: 3.3, half: 0.7, from: 118, to: 123.3 } as const;

/** What slides in the dining carriage: each keeps to its row, and rests `out` metres from the middle. The rails of a row that is `slanted` lead half a metre further forward, once the points are set. A row makes way by `gives` metres for whoever stands behind it, closer than `pocket` along the train, when the curve is over. */
export const SLIDES = { out: 2.4, slant: 0.5, pocket: 1.1, gives: 1.1, rows: [
  { name: "table 0", z: 124.9, hw: 0.8, hd: 0.65, high: 0.85, slanted: false }, { name: "luggage 0", z: 128.4, hw: 0.7, hd: 0.45, high: 1.1, slanted: true }, { name: "table 1", z: 131.6, hw: 0.8, hd: 0.65, high: 0.85, slanted: false },
  { name: "luggage 1", z: 134.8, hw: 0.7, hd: 0.45, high: 1.1, slanted: true }, { name: "table 2", z: 138, hw: 0.8, hd: 0.65, high: 0.85, slanted: false }, { name: "luggage 2", z: 141.2, hw: 0.7, hd: 0.45, high: 1.1, slanted: false },
] } as const;
/** Small tables that are screwed to the floor under the windows, a chair at each end: along both walls, between the rows. */
export const FIXED = { x: 3.66, hw: 0.34, hd: 0.86, high: 0.78, at: [126.75, 130.05, 133.3, 136.45, 139.65] } as const;

/** The goods wagon falls apart from behind, bay by bay: floor, walls and roof. Firm ground is from `firm` on. Its doors are as wide as the bays from `open[0]` to `open[1]`. */
export const BOARDS = { count: 12, from: 145.5, long: 19 / 12, firm: 164.5, open: [1, 6] } as const;
export const bayAt = (i: number): number => BOARDS.from + BOARDS.long * (i + 0.5);
/** How long the coupling pin holds, and when each of the three lamps over the forward door lights up. */
export const PIN = { holds: 18, lamps: [6, 12, 18] } as const;
/** What stands in it: x, z, half sizes, height and the bay it falls with (null: none). */
export const GOODS = {
  crates: [{ x: -2.9, z: 157.4, hw: 0.65, hd: 0.6, high: 1.2, bay: 7 }, { x: -3.1, z: 162.1, hw: 0.6, hd: 0.6, high: 1.2, bay: 10 }, { x: 3.25, z: 166.3, hw: 0.55, hd: 0.7, high: 1.1, bay: null }],
  bale: { x: 3.4, z: 157.45, hw: 0.45, hd: 0.62, high: 0.62, bay: 7 },
} as const;

/** Back-to-back benches: `x` and `z` of the middle, across the carriage. Seat and back. */
export const BENCHES = {
  at: [[2.55, 31], [2.55, 34], [2.55, 37], [-2.55, 32.5], [-2.55, 35.5], [-2.55, 38.5], [2.55, 40.4], [-2.55, 42], [2.55, 43.8], [2.55, 47.6], [2.55, 51.6], [-2.55, 46.8], [-2.55, 50.8]], half: 1.25, seat: { hd: 0.6, high: 0.48 }, back: { hd: 0.1, high: 1.3 },
} as const;
/** Trunks in the van that are only trunks, with the way they are turned. */
export const DECOYS = [[-3.15, 10.5, 0], [-1.7, 10.5, 0], [2.9, 12.4, 1.4], [3.2, 15.2, 1.7], [3.1, 19.2, 1.5], [1.7, 22.3, 0.3], [-3.3, 20.2, 1.5], [3.2, 23.8, -0.1]] as const;
export const COAL = { heaps: [[-2.7, 175.6 + SHIFT], [2.7, 180.4 + SHIFT], [-2.7, 185.2 + SHIFT]], r: 0.9, high: 1.6, side: 4.5, sideHigh: 1.1 } as const;
