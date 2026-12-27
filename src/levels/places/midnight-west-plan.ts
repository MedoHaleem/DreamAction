import type { Pose, Spot, WallBox } from "../ground";
import { bars, box, DEG, type GateAt, on, post, round, run, type Stretch, thing } from "./midnight-base";

/**
 * The second turn of the Puppet Causeway: out of the carousel to the toy station, by clockwork train round the south-west,
 * through the paint shop and over three paint tins into the doll's house, and from its upper floor across the music box and
 * past the great key back to the carousel. The rules are in `midnight-west.ts`.
 */

export const STATION = { x: 45.95, z: -67, hw: 7.45, hd: 6, y: 6 } as const;
/** Luggage scales in the middle of the platform. */
export const SCALES = { x: 45.6, z: -65, hw: 1.3, hd: 1 } as const;

// ---------- The railway ----------

export const TRACK = { x: 54, z: -99, r: 30, high: 6, low: 2 } as const;
/** Headings, in degrees about the middle of the track, between which the train goes, and at which it halts for so many seconds. */
export const TRAIN = { from: 7.8, to: 81.5, halts: [27, 44, 72], dwell: 2.4, fast: 8.4, eases: 0.9, hw: 1.7, hd: 2.4, apart: 2.5, waits: 0.7 } as const;
/** The books lean over the line here. */
export const TUNNEL = { from: 51, to: 64 } as const;
export const heightOn = (deg: number): number => TRACK.high + (TRACK.low - TRACK.high) * Math.max(0, Math.min(1, (deg - TRAIN.from) / (TRAIN.to - TRAIN.from)));
const LEGS = [...TRAIN.halts, TRAIN.to].map((to, i) => {
  const from = i ? TRAIN.halts[i - 1]! : TRAIN.from;
  return { from, to, lasts: (to - from) / TRAIN.fast + TRAIN.eases };
});
/** Seconds after it set off at which the train comes to a halt, and at last to its end. */
export const HALTS_AT = LEGS.map((_, i) => LEGS.slice(0, i + 1).reduce((sum, { lasts }) => sum + lasts, 0) + i * TRAIN.dwell);
export const TRAIN_RIDES = HALTS_AT.at(-1)!;
export function trainAt(t: number): Pose & { deg: number } {
  let [left, deg] = [Math.max(0, t), TRAIN.from as number];
  for (const [i, { from, to, lasts }] of LEGS.entries()) {
    if (left <= lasts) {
      const u = left / lasts;
      deg = from + (to - from) * u * u * (3 - 2 * u);
      break;
    }
    [deg, left] = [to, left - lasts];
    if (i === LEGS.length - 1 || left <= TRAIN.dwell) break;
    left -= TRAIN.dwell;
  }
  return { ...round(TRACK, TRACK.r, deg, heightOn(deg)), turn: deg * DEG + Math.PI / 2, deg };
}
export const HALTS: readonly Spot[] = TRAIN.halts.map((deg) => round(TRACK, 26.4, deg, heightOn(deg)));
export const DOCKS = { x: 84, z: -104, hw: 2.4, hd: 5, y: 2 } as const;

// ---------- The paint shop ----------

export const SHOP = { x: 86, z: -119, hw: 11, hd: 10.1, y: 2 } as const;
/** The line on which blank dolls ride past the brushes; `wakes` is where they step down with a face. */
export const BELT = { x: 77.5, z: -119, hw: 0.8, hd: 8.6, high: 0.9, pace: 1.1, each: 2.4, wakes: { x: 80.3, z: -119 } } as const;
export const POTS: readonly Spot[] = [-114.6, -119, -123.4].map((z) => on(BELT.x, SHOP.y + 3.5, z));
export const POT = { r: 0.5, health: 16 } as const;
/** Colour on the floor: nobody can stop there. */
export const POOLS = [{ x: 88.6, z: -119.6, r: 3 }, { x: 82.4, z: -115.4, r: 2.5 }, { x: 90.2, z: -126, r: 2.2 }] as const;
export const SLIDES = { keeps: 0.5, points: 30, reach: 0.75, fast: 4.6 } as const;

// ---------- Three tins in the night ----------

export const LEDGE = { x: 99.4, z: -118.4, hw: 2.6, hd: 1.8 } as const;
export const SILL = { x: 102, z: -91.1, hw: 3, hd: 3.3 } as const;
export const TIN = { r: 2.4, sinks: 0.22, most: 0.9, rises: 0.5 } as const;
export const TINS: readonly Spot[] = [on(106.6, 2, -114.4), on(107.4, 2, -106.8), on(103.4, 2, -100.2)];
const towards = (from: { x: number; z: number }, to: { x: number; z: number }, far: number): Spot => {
  const long = Math.hypot(to.x - from.x, to.z - from.z);
  return on(from.x + ((to.x - from.x) / long) * far, 2, from.z + ((to.z - from.z) / long) * far);
};
const hop = (from: Spot, to: Spot): { from: Spot; to: Spot; wide: number; high: number } => ({ from, to, wide: 1.6, high: 1.1 });
const LEAPS = [
  hop(towards(LEDGE, TINS[0]!, 2.5), towards(TINS[0]!, LEDGE, 1.4)), hop(towards(TINS[0]!, TINS[1]!, 2), towards(TINS[1]!, TINS[0]!, 1.4)),
  hop(towards(TINS[1]!, TINS[2]!, 2), towards(TINS[2]!, TINS[1]!, 1.4)), hop(towards(TINS[2]!, { x: 102, z: -93.4 }, 2), on(102.2, 2, -93.2)),
];

// ---------- The doll's house ----------

export const HOME = { x0: 95, x1: 109, z0: -88, z1: -58, ground: 2, upper: 7.6, roof: 11.6, mid: -74.5, stair: 105.8 } as const;
export const STAIR = { x: 107.4, z: -66.8, hw: 1.6, hd: 6.6 } as const;
/** The steps clap flat once in so many seconds, after a rattle, and stay flat for a while. */
export const FOLDS = { every: 6.8, warn: 1, flat: 1.3, slides: 7.5 } as const;
/** Small ones run through here; he does not. */
export const MOUSEHOLES = [{ x: 96.6, hw: 0.5 }, { x: 103.6, hw: 0.5 }] as const;
export const HOLE_HIGH = 1.15;
export const BEDS: readonly Spot[] = [on(97.2, 7.6, -85.7), on(101.4, 7.6, -85.7), on(105.8, 7.6, -85.7)];
export const FURNITURE = {
  table: { x: 104.6, z: -80.6, hw: 1.4, hd: 0.95, high: 1 }, stove: { x: 107.7, z: -86.4, hw: 1.1, hd: 1.3, high: 1.7 }, dresser: { x: 96, z: -83.4, hw: 0.7, hd: 1.6, high: 1.9 },
  sofa: { x: 97, z: -66.4, hw: 0.9, hd: 1.8, high: 1 }, clock: { x: 105, z: -73.4, hw: 0.6, hd: 0.6, high: 3 }, chest: { x: 96.2, z: -72.2, hw: 0.8, hd: 1, high: 1.1 },
  wardrobe: { x: 96.1, z: -61.2, hw: 0.8, hd: 1.4, high: 2.6 },
} as const;
const { x0, x1, z0, z1, ground, upper, roof, mid, stair } = HOME;
const [LOW, UP] = [upper - 0.25, roof];
const inHouse = (ax: number, az: number, bx: number, bz: number, low: number, high: number): WallBox => run(ax, az, bx, bz, low, high, "doll", { hd: 0.18 });
const HOUSE_WALLS: readonly WallBox[] = [
  // Below: the front door, the wall with the mouse holes, and the side of the stair.
  inHouse(x0, z0, 99.6, z0, ground, LOW), inHouse(102.4, z0, x1, z0, ground, LOW), inHouse(99.6, z0, 102.4, z0, 5, LOW),
  inHouse(x1, z0, x1, z1, ground, UP), inHouse(x0, z1, x1, z1, ground, LOW),
  inHouse(x0, mid, 96.1, mid, ground, LOW), inHouse(96.1, mid, 97.1, mid, ground + HOLE_HIGH, LOW), inHouse(97.1, mid, 98.6, mid, ground, LOW),
  inHouse(101.4, mid, 103.1, mid, ground, LOW), inHouse(98.6, mid, 101.4, mid, 5, LOW), inHouse(103.1, mid, 104.1, mid, ground + HOLE_HIGH, LOW), inHouse(104.1, mid, x1, mid, ground, LOW),
  inHouse(stair, mid, stair, -61, ground, LOW),
  // Above: nursery and bedroom, and the window that is a door.
  inHouse(x0, z0, x1, z0, upper, UP), inHouse(x0, mid, 98, mid, upper, UP), inHouse(100.8, mid, stair, mid, upper, UP), inHouse(98, mid, 100.8, mid, 10.4, UP),
  inHouse(x0, z1, 98.6, z1, upper, UP), inHouse(101.4, z1, x1, z1, upper, UP), inHouse(98.6, z1, 101.4, z1, 10.6, UP),
  { ...inHouse(stair, mid, stair, z1, upper, upper + 1), see: true },
];

// ---------- The works ----------

export const BRIDGE = { x: 100, z: -53, hw: 2.2, hd: 5.2 } as const;
export const BARREL = { x: 87.4, z: -42.4, hw: 13.4, hd: 5.4 } as const;
/** Rows of pins that come over the barrel towards him, each with one gap: metres a second, half the gap. */
export const PINS = { rows: 3, from: 75, to: 96.6, pace: 1.9, half: 1.35, high: 0.9, thick: 0.3, damage: 14, gaps: [-2.6, 0.4, 3.2, 0.6, -2, -3.4, -0.4, 2.4] } as const;
/** Where each row is now, and the middle of its gap. */
export function pinsAt(time: number): { x: number; gap: number; nth: number }[] {
  const long = PINS.to - PINS.from;
  return Array.from({ length: PINS.rows }, (_, i) => {
    const come = time * PINS.pace + (i * long) / PINS.rows;
    // Those further on came first over the edge: they are counted as they come.
    const nth = Math.floor(come / long) * PINS.rows + (PINS.rows - i);
    return { x: PINS.from + (come % long), gap: BARREL.z + PINS.gaps[nth % PINS.gaps.length]!, nth };
  });
}
export const LINK = { x: 72.5, z: -41, hw: 1.8, hd: 2.6 } as const;
/** Four turns of the great key: seconds on its plate, and the share of it that runs back each second without him. */
export const KEY = { x: 62, z: -40, r: 9, plate: 4.3, shaft: 0.9, winds: 20, slips: 0.3 } as const;
export const RIBBON = [
  { x: 48, z: -43.6, hw: 2.6, hd: 6.6, turn: Math.atan2(-11.6, -4.2), y: 7.6, rise: -1 }, { x: 37, z: -50.2, hw: 2.6, hd: 7.2, turn: Math.atan2(-8.6, -7.6), y: 6.6, rise: -0.6 },
] as const;

/** The carousel as he comes back to it: its horses run the other way, and faster. */
export const BACKWARDS = { pace: -0.64, champion: 0.65, downs: 3.6, bare: 2 } as const;

const RING = { x: 24, z: -66 };
const GATES: readonly GateAt[] = [
  { id: "gate-west", ...round(RING, 13.7, 107, 6), hw: 3.4, turn: 107 * DEG }, { id: "gate-ribbon", ...round(RING, 13.4, 36, 6), hw: 3.4, turn: 36 * DEG },
  { id: "gate-shop", x: 97, y: 2, z: -118.4, hw: 1.8, turn: Math.PI / 2 }, { id: "gate-stair", x: stair, y: 2, z: -59.5, hw: 1.5, turn: Math.PI / 2 },
  { id: "gate-nursery", x: 99.4, y: 7.6, z: mid, hw: 1.4, turn: 0 }, { id: "gate-key", x: 52.2, y: 7.6, z: -42.1, hw: 2.9, turn: 70 * DEG },
];
export const WEST: Stretch = {
  floors: [
    // It touches the carousel nowhere but behind its gate.
    box(STATION, 6, { tag: "station" }), box({ ...round(RING, 14.4, 107), hw: 2.7, hd: 1.6 }, 6, { turn: 107 * DEG, tag: "station" }),
    ...[-1, 1].map((side) => box({ x: 0, z: side * TRAIN.apart, hw: TRAIN.hw, hd: TRAIN.hd + 0.12 }, 0, { mover: "train", tag: "wagon" })),
    ...TRAIN.halts.map((deg) => ({ shape: "ring" as const, x: TRACK.x, z: TRACK.z, r0: 24.4, r1: 28.35, from: (deg - 5) * DEG, to: (deg + 5) * DEG, y: heightOn(deg), tag: "halt" })),
    box(DOCKS, 2, { tag: "docks" }), box(SHOP, 2, { tag: "shop" }), box(LEDGE, 2, { tag: "ledge" }),
    ...TINS.map((_, i) => ({ shape: "ring" as const, x: 0, z: 0, r0: 0, r1: TIN.r, y: 0, mover: `tin-${i}`, tag: "tin" })), box(SILL, 2, { tag: "sill" }),
    box({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 }, ground, { tag: "house" }),
    box(STAIR, upper, { rise: ground - upper, tag: "stair" }),
    box({ x: (x0 + stair) / 2, z: (z0 + z1) / 2, hw: (stair - x0) / 2, hd: (z1 - z0) / 2 }, upper, { tag: "house" }), box({ x: STAIR.x, z: (z0 - 73.4) / 2, hw: 1.6, hd: (-73.4 - z0) / 2 }, upper, { tag: "house" }),
    box(BRIDGE, 7.6, { tag: "bridge" }), box(BARREL, 7.6, { tag: "barrel" }), box(LINK, 7.6, { tag: "works" }), { shape: "ring", x: KEY.x, z: KEY.z, r0: 0, r1: KEY.r, y: 7.6, tag: "key" },
    ...RIBBON.map(({ x, z, hw, hd, turn, y, rise }) => box({ x, z, hw, hd }, y, { turn, rise, tag: "ribbon" })),
  ],
  walls: [
    thing(SCALES, 6, 0.9), thing({ x: 41.4, z: -61.7, hw: 1.7, hd: 0.5 }, 6, 2.2), thing({ x: 50.6, z: -72.2, hw: 1.5, hd: 0.5 }, 6, 1),
    // The sides of the wagons hold him, not his shots.
    ...[-1, 1].map((side): WallBox => ({ shape: "box", x: side * (TRAIN.hw - 0.08), z: 0, hw: 0.08, hd: 4.6, low: 0, high: 0.32, see: true, mover: "train", tag: "low" })),
    // The paint shop: a door in the north, one in the west, the line in the east.
    run(75, -108.9, 82, -108.9, 2, 8.6, "shop"), run(86, -108.9, 97, -108.9, 2, 8.6, "shop"), run(75, -129.1, 97, -129.1, 2, 8.6, "shop"), run(75, -108.9, 75, -129.1, 2, 8.6, "shop"),
    run(97, -108.9, 97, -116.6, 2, 8.6, "shop"), run(97, -120.2, 97, -129.1, 2, 8.6, "shop"),
    { ...thing({ x: 76.65, z: BELT.z, hw: 1.65, hd: 9.9 }, 2, BELT.high), see: true }, thing({ x: 93.6, z: -112, hw: 1.5, hd: 1.1 }, 2, 2.4), post(86.2, -123.6, 0.8, 2, 4.2), post(93.8, -122.6, 0.7, 2, 3.6),
    ...HOUSE_WALLS, ...Object.values(FURNITURE).map(({ high, ...at }) => thing(at, ground, high)), ...BEDS.map(({ x, y, z }) => thing({ x, z, hw: 1, hd: 1.7 }, y, 0.9)),
    post(KEY.x, KEY.z, KEY.shaft, 7.6, 14), post(66.5, -46.6, 0.7, 7.6, 10.2), post(56.8, -34.4, 0.7, 7.6, 10.2),
    ...GATES.map(bars),
  ],
  movers: { train: trainAt(0), ...Object.fromEntries(TINS.map((at, i) => [`tin-${i}`, { ...at, turn: 0 }])) },
  rides: { train: Array.from({ length: 41 }, (_, i) => round(TRACK, TRACK.r, i * 2.25, heightOn(i * 2.25))) },
  gates: GATES,
  // Two gates of the carousel are shut from the beginning.
  off: ["gate-shop", "gate-stair", "gate-nursery", "gate-key"],
  leaps: LEAPS,
  gifts: [
    { what: "star", x: 41.4, y: 6, z: -63 }, { what: "heart", x: 79.6, y: 2, z: -110.6 }, { what: "star", x: 95.4, y: 2, z: -127.4 }, { what: "heart", x: 108, y: 2, z: -83.6 },
    { what: "star", x: 101.4, y: 7.6, z: -83.4 }, { what: "heart", x: 96.3, y: 7.6, z: -60 }, { what: "star", x: 76, y: 7.6, z: -46.4 }, { what: "heart", x: 66, y: 7.6, z: -33.4 }, { what: "heart", x: 26.8, y: 6, z: -51 },
  ],
};
