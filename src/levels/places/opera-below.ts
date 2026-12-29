import type { Floor, Pose, Spot, Wall } from "../ground";
import { arc, box, curve, type GateAt, gate, type Go, on, ring, round, run, runs } from "./opera-draft";

/**
 * The first detour, for whoever cannot leap the gap in the balcony: through the wall behind the boxes, over the laid supper,
 * under the lowered lamps and between mirrors that turn, down the prompter's stair to the canal under the foyer, and up
 * again through the musicians' pit and the stalls, on whose wreck he rises to the edge that was too far.
 */

const HOUSE = { x: 0, z: 320 } as const;
/** Where the chandelier's blow has burst the wall of the balcony, in degrees. */
export const BURST = { from: 216, to: 225 } as const;
export const SALON = { x: -58, y: 3, z: 312, hw: 9, hd: 9 } as const;
export const LAMPS = { x: -58, y: 3, z: 291, hw: 7, hd: 7 } as const;
export const HALL = { x: -56, y: 3, z: 270, hw: 10, hd: 10 } as const;
/** The prompter's stair, around a pillar. */
export const PROMPT = { x: -56, z: 248.5, r0: 4.5, r1: 10, top: 3, foot: -9 } as const;
export const DOCK = { x: -41.6, y: -9, z: 248.5, hw: 4.6, hd: 4 } as const;
export const ISLAND = { x: -8, y: -9, z: 248.5, hw: 6, hd: 6 } as const;
/** Two barges: from the dock to the island, and from there north under the stalls. */
export const BARGES = {
  barge: { from: { x: -33.9, y: -9, z: 248.5 }, to: { x: -17.1, y: -9, z: 248.5 }, hw: 3.1, hd: 2.5, seconds: 13 },
  ferry: { from: { x: -4, y: -9, z: 257.6 }, to: { x: -4, y: -9, z: 299.4 }, hw: 2.5, hd: 3.1, seconds: 24 },
} as const;
export const WATER = -9.55;
/** The musicians' pit, and the slit in it through which the stair comes up. */
export const WELL = { x: 0, z: 325.2, hw: 1.25, hd: 8.15, foot: -9, top: -3.5 } as const;
export const STALLS = -2.2;
/** The wreck of the great chandelier: he rides it from the stalls to the height of the balcony. */
export const RISE = { x: -12.5, z: 307, r: 3.2, low: -1.75, high: 6.2, seconds: 9 } as const;

/** Mirrors on pivots, in two rows: on every third tick all of them turn by a quarter. `open` ones stand end on at first. */
export const PIVOTS = [275, 265].flatMap((z, row) => [-62, -56, -50].map((x, i) => ({ id: `pivot-${row * 3 + i}`, x, z, hw: 1.9, open: (i === 1) === (row === 0) })));
/** Seconds from one quarter turn to the next, seconds that it takes, and the ticks that count it in. */
export const QUARTERS = { every: 4.8, takes: 0.7, ticks: [1.6, 0.8], damage: 8, points: 26, push: 6.5 } as const;

/** Tables of the interval supper, and the rows of seats that are left around the wreck: cover, and no wall. */
export const TABLES = [{ x: -61.2, z: 315.6, hw: 2.9, hd: 0.75 }, { x: -54.6, z: 309, hw: 2.6, hd: 0.75 }, { x: -62.6, z: 307.6, hw: 2.2, hd: 0.75 }] as const;
export const SEATS = [{ x: -4.6, z: 314.2, hw: 2.6 }, { x: -5.4, z: 309.8, hw: 2.2 }, { x: -17.2, z: 313.4, hw: 2.2 }, { x: -6.4, z: 303.2, hw: 1.5 }] as const;
/** What the props are piled into on the island: a painted well, a crate, a throne. */
export const PROPS = [{ x: -11.6, z: 244.9, r: 0.95, high: 1.0 }, { x: -2.9, z: 243.4, r: 0.8, high: 1.5 }, { x: -9.2, z: 252.4, r: 0.6, high: 1.2 }] as const;
/** Chandeliers let down to be cleaned. */
export const LOWERED = [{ x: -62.6, z: 294.6 }, { x: -54, z: 295 }, { x: -63, z: 287.6 }, { x: -53.4, z: 288.2 }] as const;

export const FLOORS: readonly Floor[] = [
  // Through the wall, and along behind the boxes.
  ring(HOUSE, 30.8, 32.4, BURST.from + 0.4, BURST.to - 0.4, 6, { tag: "burst" }), ring(HOUSE, 31.9, 37.5, 214, 267, 6, { tag: "boxes" }), ring(HOUSE, 37, 38.5, 255.5, 264.5, 6, { tag: "boxes" }),
  box(-43.2, 313.5, 2.2, 6.3, 6, { turn: -Math.PI / 2, rise: -3, tag: "salon-steps" }),
  box(SALON.x, SALON.z, SALON.hw, SALON.hd, 3, { tag: "salon" }), box(-60, 300.5, 2, 2.6, 3, { tag: "lamps" }), box(LAMPS.x, LAMPS.z, LAMPS.hw, LAMPS.hd, 3, { tag: "lamps" }), box(-57, 282, 2, 2.2, 3, { tag: "lamps" }),
  box(HALL.x, HALL.z, HALL.hw, HALL.hd, 3, { tag: "hall" }),
  // Down to the water.
  box(-55.3, 258.9, 3.5, 1.5, 3, { tag: "prompt" }), ring(PROMPT, PROMPT.r0, PROMPT.r1, 0, 26, 3, { tag: "prompt" }), ring(PROMPT, PROMPT.r0, PROMPT.r1, 90, 360, -9, { rise: 12, tag: "prompt" }), ring(PROMPT, PROMPT.r0, 10.5, 60, 90, -9, { tag: "dock" }),
  box(DOCK.x, DOCK.z, DOCK.hw, DOCK.hd, -9, { tag: "dock" }), box(ISLAND.x, ISLAND.z, ISLAND.hw, ISLAND.hd, -9, { tag: "island" }),
  ...Object.entries(BARGES).map(([mover, { hw, hd }]) => box(0, 0, hw, hd, 0, { mover, tag: "barge" })),
  box(-4, 307.5, 2.6, 5.1, -9, { tag: "landing2" }), box(3, 316, 9.5, 3.5, -9, { tag: "landing2" }), box(10.3, 323, 2.2, 3.7, -9, { tag: "landing2" }),
  // Up through the pit into the stalls.
  box(WELL.x, WELL.z, WELL.hw, WELL.hd, WELL.foot, { turn: -Math.PI / 2, rise: WELL.top - WELL.foot, tag: "well" }), box(2.4, 322.05, 10.6, 1.85, -3.5, { tag: "pit" }), box(-10.6, 323.3, 2.5, 3.1, -3.5, { tag: "pit" }),
  box(-9.6, 318.9, 1.3, 1.55, -3.5, { turn: Math.PI, rise: 1.3, tag: "pit" }),
  ring(HOUSE, 3, 22.4, 180, 243, STALLS, { tag: "stalls" }), box(-15.8, 315.8, 4.75, 3.8, STALLS, { tag: "stalls" }), box(-9.6, 315.85, 1.4, 1.5, STALLS, { tag: "stalls" }),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: RISE.r, y: 0, mover: "crown", tag: "crown" },
];

const BOXES = { low: 6, high: 10.4, tag: "balcony" } as const;
const ROOM = { low: 3, high: 8.4, tag: "salon" } as const;
const PLAIN = { low: 3, high: 7.6, tag: "wardrobe" } as const;
const GLASS = { low: 3, high: 9.4, tag: "mirror" } as const;
const CANAL = { low: -11, high: -2.6, tag: "canal" } as const;
const SHAFT = { low: -9, high: 7.6, tag: "canal" } as const;
const PIT = { low: -3.5, high: -1.2, tag: "pit" } as const;
const radial = (deg: number): Wall => {
  const [a, b] = [round(HOUSE, 31.6, deg), round(HOUSE, 37.8, deg)];
  return run(a.x, a.z, b.x, b.z, BOXES);
};

export const WALLS: readonly Wall[] = [
  // The bent corridor, and the steps down from it.
  ...curve(HOUSE, 37.8, 214, 256, 6, BOXES), radial(213.6), radial(267.4),
  run(-36.9, 310.9, -48.7, 310.9, { ...ROOM, high: 10.4 }), run(-48.7, 316.1, -37.4, 316.1, { ...ROOM, high: 10.4 }),
  // The interval salon, the lamp room, the rehearsal hall.
  ...runs(ROOM, [-48.7, 316.1], [-48.7, 321.3], [-67.3, 321.3], [-67.3, 302.7], [-62.3, 302.7]), ...runs(ROOM, [-57.7, 302.7], [-48.7, 302.7], [-48.7, 310.9]),
  ...runs(PLAIN, [-62.3, 302.4], [-62.3, 298.3], [-65.3, 298.3], [-65.3, 283.7], [-59.3, 283.7], [-59.3, 280.6]), ...runs(PLAIN, [-54.7, 280.6], [-54.7, 283.7], [-50.7, 283.7], [-50.7, 298.3], [-57.7, 298.3], [-57.7, 302.4]),
  ...runs(GLASS, [-59.3, 280.3], [-66.3, 280.3], [-66.3, 259.7], [-59.1, 259.7]), ...runs(GLASS, [-51.5, 259.7], [-45.7, 259.7], [-45.7, 280.3], [-54.7, 280.3]),
  // Between the pivots stand pieces of the same glass that do not turn.
  ...[275, 265].flatMap((z) => ([[-65, 1], [-59, 0.95], [-53, 0.95], [-47, 1]] as const).map(([x, hw]): Wall => ({ shape: "box", x, z, hw, hd: 0.14, low: 3, high: 6.6, tag: "pivot" }))),
  ...PIVOTS.map(({ id, hw }): Wall => ({ mover: id, shape: "box", x: 0, z: 0, hw, hd: 0.1, low: 0, high: 3.5, tag: "pivot" })),
  // The stair, the dock, the canal and its island.
  ...curve(PROMPT, 10.3, 92, 342, 14, SHAFT), run(-59.2, 258.3, -59.2, 259.7, SHAFT), ...curve(PROMPT, 10.3, 26, 62, 2, SHAFT), run(-51.5, 257.8, -51.5, 259.7, SHAFT),
  { shape: "post", x: PROMPT.x, z: PROMPT.z, r: 4.2, low: -9, high: 7.6, tag: "canal" },
  ...runs(CANAL, [-46.9, 253.2], [-14.6, 253.2], [-14.6, 254.8], [-8.8, 254.8], [-8.8, 302.2], [-6.9, 302.2], [-6.9, 319.8], [7.8, 319.8]),
  ...runs(CANAL, [12.8, 320.1], [12.8, 312.2], [-1.1, 312.2], [-1.1, 302.2], [0.8, 302.2], [0.8, 254.8], [-1.7, 254.8], [-1.7, 242.2], [-14.6, 242.2], [-14.6, 243.9], [-45.8, 243.9]),
  // Under the floor of the pit they end at it, or they would stand up through it and pen in whoever is behind them.
  run(7.8, 319.8, 7.8, 323.65, { ...CANAL, high: PIT.low }), run(12.8, 326.8, 12.8, 320.1, { ...CANAL, high: PIT.low }),
  run(7.8, 323.65, -8.2, 323.65, { low: -9, high: -3.5, tag: "canal" }), run(12.8, 326.8, -8.2, 326.8, { low: -9, high: -3.5, tag: "canal" }),
  ...PROPS.map(({ x, z, r, high }): Wall => ({ shape: "post", x, z, r, low: -9, high: -9 + high, tag: "thing" })),
  // The pit.
  run(-13.4, 320.1, -10.95, 320.1, PIT), run(-8.25, 320.1, 13.4, 320.1, PIT), run(-13.4, 326.9, -13.4, 320.1, PIT), run(13.4, 320.1, 13.4, 326.9, PIT), run(13.4, 326.95, -13.4, 326.95, { ...PIT, high: -0.1 }),
  // The dresser with the swan, tables, lowered lamps and seats.
  { shape: "box", x: -66.4, z: 312, hw: 0.45, hd: 3.5, low: 3, high: 4.2, tag: "thing" },
  // Baskets on the landing under the pit.
  { shape: "box", x: -5.67, z: 318.65, hw: 0.83, hd: 0.75, low: -9, high: -8.26, tag: "thing" }, { shape: "post", x: 11.8, z: 313.4, r: 0.5, low: -9, high: -8.26, tag: "thing" },
  ...TABLES.map((at): Wall => ({ shape: "box", ...at, low: 3, high: 3.95, tag: "thing" })), ...LOWERED.map(({ x, z }): Wall => ({ shape: "post", x, z, r: 0.85, low: 3, high: 5.4, tag: "thing" })),
  ...SEATS.map(({ x, z, hw }): Wall => ({ shape: "box", x, z, hw, hd: 0.34, low: STALLS, high: STALLS + 1.1, tag: "thing" })),
  { mover: "crown", shape: "post", x: 0, z: 0, r: 0.3, low: 0, high: 6, tag: "thing" },
];

export const GATES: readonly GateAt[] = [
  gate("cold-supper", -60, 3, 302.7, 2.3), gate("lamps-down", -57, 3, 283.7, 2.3), gate("on-three", -55.3, 3, 259.7, 3.7), gate("loose-leaves", -9.6, -3.5, 320.1, 1.35)
];

export const MOVERS: Readonly<Record<string, Pose>> = {
  barge: { ...BARGES.barge.from, turn: 0 }, ferry: { ...BARGES.ferry.from, turn: 0 }, crown: { x: RISE.x, y: RISE.low, z: RISE.z, turn: 0 },
  ...Object.fromEntries(PIVOTS.map(({ id, x, z, open }) => [id, { x, y: 3, z, turn: open ? Math.PI / 2 : 0 }])),
};
const stops = (a: Spot, b: Spot, n: number): Spot[] => Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n, z: a.z + ((b.z - a.z) * i) / n }));
export const RIDES: Readonly<Record<string, readonly Spot[]>> = {
  barge: stops(BARGES.barge.from, BARGES.barge.to, 5), ferry: stops(BARGES.ferry.from, BARGES.ferry.to, 12), crown: stops({ ...RISE, y: RISE.low }, { ...RISE, y: RISE.high }, 4),
};

/** Candelabra that rise from the water: where along the canal each red one sweeps over the deck, and over which half of it. */
export const SWEEPS = [{ x: -28.5, side: -1 }, { x: -24.5, side: 1 }, { x: -20.5, side: -1 }] as const;
export const SWEEP = { warn: 1.1, lasts: 0.5, damage: 11 } as const;
/** Gates of the locks: the knots by which they hang over the way of the ferry. */
export const LOCKS = [268, 277, 286].map((z, i) => ({ z, x: -4 + [-1.6, 1.6, 0][i]!, y: -4.9 }));
export const LOCK = { damage: 12, sees: 15 } as const;
/** Bolts that hold the wreck down. */
export const BOLTS = [45, 135, 225, 315].map((deg) => round(RISE, 2.7, deg, STALLS + 1.05));
/** Rows of the audience that clap one after another: a wave from the pit to the back. */
export const CLAPS = { every: 9, warn: 1.3, from: 317, to: 299, speed: 9, hd: 0.55, x: -9, hw: 13, damage: 10, points: 24 } as const;

export function goBelow(go: Go): void {
  go("door", round(HOUSE, 29.4, 219.4, 6), round(HOUSE, 33, 220.6, 6));
  go("boxes", ...arc(HOUSE, 34.75, 224, 257, 5, 6));
  go("salonSteps", on(-36.9, 6, 313.5));
  go("salon", on(-49.5, 3, 313.5), on(-57.4, 3, 311.6), on(-60, 3, 304));
  go("lamps", on(-60, 3, 298), on(-57.8, 3, 291), on(-57, 3, 284));
  go("mirrors", on(-57.05, 3, 280), on(-57.05, 3, 275), on(-57.05, 3, 265), on(-55, 3, 260));
  go("prompt", round(PROMPT, 7.4, 13, 3), ...arc(PROMPT, 7.25, 360, 90, 11, 3, -9), round(PROMPT, 8.4, 80, -9));
  go("dock", on(-44, -9, 249));
  go("barge", on(-37.4, -9, 248.5));
  go("island", on(-13.6, -9, 248.5), on(-5.5, -9, 248.8));
  go("ferry", on(-4, -9, 254));
  go("landing2", on(-4, -9, 303), on(-4, -9, 312.6), on(-1, -9, 315.8), on(8.4, -9, 316), on(10.3, -9, 319), on(10.3, -9, 324.6));
  go("well", on(8.1, -9, 325.2), on(-8.1, -3.5, 325.2));
  go("pit0", on(-9.6, -3.5, 323.6), on(-9.6, -3.5, 320.4));
  go("stalls", on(-9.6, -2.2, 317.3), on(-10.4, -2.2, 312.4));
  go("crown", on(-13.4, RISE.low, 306.7), on(-13.4, RISE.high, 306.7));
}
/** From the rim of the wreck, once it is up, to the edge that he saw when the balcony broke. */
export const LEAP = { id: "crown-leap", from: on(-14.9, RISE.high, 306.4), to: round(HOUSE, 25, 234.6, 6), wide: 2.2, lasts: 0.8, high: 1.2 } as const;
