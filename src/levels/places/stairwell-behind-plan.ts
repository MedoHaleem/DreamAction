import type { Floor, Pose, Spot, Wall, WallBox } from "../ground";
import { at, DEG, off, Y } from "./stairwell-plan";

/**
 * Where the beat is made: the rooms behind the wall of the shaft, from the balcony round to the third wheel. Metres of the level;
 * a room is told by its middle, half its sizes and the height of its floor.
 */

export interface Room {
  x: number;
  z: number;
  hw: number;
  hd: number;
  y: number;
  /** How high its ceiling is. */
  high: number;
}
interface Opening {
  /** On which wall: north is towards +z, west towards +x, his left hand as he looks north. */
  side: "n" | "e" | "s" | "w";
  /** Its middle, x or z, half its width, its sill, and how high it is. */
  at: number;
  hw: number;
  y: number;
  high?: number;
}
const THICK = 0.3;
/** Four walls around a room, with what is open in them. */
function around({ x, z, hw, hd, y, high }: Room, openings: readonly Opening[], tag: string, low = y - 0.5): WallBox[] {
  const box = (cx: number, cz: number, w: number, d: number, a: number, b: number): WallBox => ({ shape: "box", x: cx, z: cz, hw: w, hd: d, low: a, high: b, tag });
  return (["n", "e", "s", "w"] as const).flatMap((side) => {
    const along = side === "n" || side === "s";
    const [middle, half] = along ? [x, hw + 2 * THICK] : [z, hd];
    const fixed = side === "n" ? z + hd + THICK : side === "s" ? z - hd - THICK : side === "w" ? x + hw + THICK : x - hw - THICK;
    const piece = (from: number, to: number, a: number, b: number): WallBox => (along ? box((from + to) / 2, fixed, (to - from) / 2, THICK, a, b) : box(fixed, (from + to) / 2, THICK, (to - from) / 2, a, b));
    const mine = openings.filter((one) => one.side === side).sort((a, b) => a.at - b.at);
    const out: WallBox[] = [];
    let from = middle - half;
    for (const one of mine) {
      out.push(piece(from, one.at - one.hw, low, y + high), piece(one.at - one.hw, one.at + one.hw, one.y + (one.high ?? 3), y + high));
      if (one.y > low + 0.6) out.push(piece(one.at - one.hw, one.at + one.hw, low, one.y));
      from = one.at + one.hw;
    }
    out.push(piece(from, middle + half, low, y + high));
    return out;
  });
}
const floorOf = ({ x, z, hw, hd, y }: Room, tag: string): Floor => ({ shape: "box", x, z, hw, hd, y, tag });
/** A straight way from one place to another, flat or sloping. */
export function lane(a: Spot, b: Spot, hw: number, tag = "lane"): Floor {
  return { shape: "box", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hw, hd: Math.hypot(b.x - a.x, b.z - a.z) / 2, turn: Math.atan2(b.x - a.x, b.z - a.z), y: a.y, ...(a.y === b.y ? {} : { rise: b.y - a.y }), tag };
}
const spot = (x: number, y: number, z: number): Spot => ({ x, y, z });
/** Low walls or bars on both sides of a lane, so that nobody looks out of the world there. */
function sides(a: Spot, b: Spot, hw: number, high: number, tag: string, see = false): WallBox[] {
  const turn = Math.atan2(b.x - a.x, b.z - a.z);
  return [-1, 1].map((side) => ({
    shape: "box", x: (a.x + b.x) / 2 + Math.cos(turn) * (hw + 0.15) * side, z: (a.z + b.z) / 2 - Math.sin(turn) * (hw + 0.15) * side, hw: 0.15, hd: Math.hypot(b.x - a.x, b.z - a.z) / 2, turn,
    low: Math.min(a.y, b.y) - 0.5, high: Math.max(a.y, b.y) + high, tag, ...(see ? { see: true } : {}),
  }));
}

// ---------- The chime room ----------

export const CHIME_ROOM: Room = { x: 27, z: 13, hw: 8, hd: 7, y: Y.gears, high: 9 };
/** Eight tubes hang in two rows; where they end, over his head, and how far their sound goes. */
export const TUBES: readonly Spot[] = Array.from({ length: 8 }, (_, i) => ({ x: 21.6 + (i % 4) * 3.6, y: CHIME_ROOM.y, z: i < 4 ? 16.9 : 9.1 }));
export const TUBE = { r: 0.24, low: 1.5, heart: 2.1, far: 3.5 } as const;
/** In which order they ring, one on each beat: near him, far from him, across the room and back. */
export const TUNE = [0, 5, 2, 7, 4, 1, 6, 3] as const;

// ---------- The foundry ----------

export const FOUNDRY: Room = { x: 50, z: 10, hw: 8, hd: 13, y: -14, high: 8 };
/** A wall with one opening parts the hearth from the hall in which the hours ride by. */
export const PARTS = { z: 8.5, from: 51.2, to: 55.8 } as const;
/** Four gutters across the way to the furnace. The first and the third run together, and then the second and the fourth. */
export const GUTTERS = [46.2, 48.9, 51.6, 54.3].map((x, i) => ({ x, z: 15.6, hw: 0.55, hd: 5.6, pair: i % 2 }));
export const FURNACE = { x: 57.2, z: 16, hw: 0.8, hd: 2.2, high: 3.4 } as const;
/** Moulds, as high as his shoulders. */
export const MOULDS = [{ x: 47.55, z: 12.4 }, { x: 50.25, z: 18.6 }, { x: 56.7, z: 12.2 }] as const;
/** Cast hours on a chain, four metres apart: they go by on one line, and stand still on every fourth beat. */
export const HOURS = { z: 2.9, first: 38, count: 6, apart: 4, hw: 0.92, hd: 0.27, high: 2.7 } as const;

// ---------- The two glasses ----------

export interface Glass {
  x: number;
  z: number;
  r: number;
  /** Where its sand lies at first, and at last. */
  from: number;
  to: number;
  /** Beats that takes. */
  beats: number;
}
export const UPPER: Glass = { x: 51, z: -17, r: 9, from: -14, to: -18.5, beats: 14 };
export const LOWER: Glass = { x: 30.5, z: -20, r: 9, from: -18.5, to: -14.5, beats: 18 };
/** The sand that falls through the roof of the lower one: how wide it is, and what is left of his speed in it. */
export const STREAM = { r: 1.7, slows: 0.45 } as const;
/** A tall clock that somebody lost in the sand of the upper one: it stands askew there, and runs like mad for as long as somebody lends it time. */
export const LOST_CLOCK = { x: 0.4, z: -1.6, turn: -0.93, hw: 0.95, hd: 0.34, high: 2.7 } as const;
const GLASS_SIDES = 18;
/** Its round wall, in sides of 20 degrees, with doors in the middle of some. */
function bulb({ x, z, r }: Glass, low: number, high: number, doors: readonly { deg: number; y: number }[]): WallBox[] {
  return Array.from({ length: GLASS_SIDES }, (_, i) => i).flatMap((i) => {
    const deg = (i * 360) / GLASS_SIDES;
    const p = off({ x, y: 0, z }, deg, r + 0.2);
    const door = doors.find((one) => (one.deg - deg) % 360 === 0);
    const piece = (a: number, b: number): WallBox => ({ shape: "box", x: p.x, z: p.z, hw: (r + 0.4) * Math.tan(Math.PI / GLASS_SIDES), hd: 0.2, turn: deg * DEG, low: a, high: b, tag: "glass" });
    return door ? [piece(low, door.y), piece(door.y + 3, high)] : [piece(low, high)];
  });
}
/**
 * Before he goes into the first of them he walks round it: a gallery on the wall of the hall that holds both, `south` its open side, and at its
 * west end a landing, from which a plank leads to the door in the glass. There he sees all that he is about to go through, and nobody comes.
 */
export const GALLERY_OUT = { west: 38.7, east: 52.3, north: -4.4, south: -7.5, landing: 42.3, end: -12.2, plank: { deg: -60, from: 12.4, to: 8.6, hw: 1.6 } } as const;
const { plank: PLANK } = GALLERY_OUT;
/** The short way between them. */
export const NECK = { from: spot(42.6, -18.5, -18.6), to: spot(38.9, -18.5, -18.5), hw: 1.7 } as const;

// ---------- The loft of weights ----------

export const LOFT: Room = { x: 30, z: -40, hw: 8, hd: 7, y: -14.5, high: 13 };
export interface Lead extends Spot {
  hw: number;
  /** How far it goes up. */
  lifts: number;
  /** The sacks on the weight across from it: he shoots them off, and it is lighter than he is. */
  sacks: readonly Spot[];
}
export const LEADS: readonly Lead[] = [
  { ...spot(34, -14.5, -39), hw: 1.7, lifts: 3, sacks: [spot(29.6, -11.9, -45), spot(30.6, -12.3, -45)] },
  { ...spot(27.4, -11.5, -41.6), hw: 1.7, lifts: 3, sacks: [spot(23.4, -8.9, -45.4), spot(24.4, -9.3, -45.4)] },
];
/** Two sacks hang on a line in front of whoever stands there. */
export const SACK = { r: 0.36, health: 12 } as const;

// ---------- The noon parade ----------

/** A round stage under the sky. Nine places on it, one of them for each hour of the working day; figures stand on all, and three are alive. */
export const PARADE = { x: 12, z: -30, r: 6.5, y: -8.5, stands: 4.9, places: 9, alive: [1, 4, 7], figure: 0.42, box: 1.1, turn: 20 } as const;
export const placeOf = (i: number): number => (i * 360) / PARADE.places;

// ---------- Floors and walls ----------

const LANES = {
  works: [at(14.6, 60, Y.gears), at(23, 60, Y.gears), 1.6], foundry: [spot(35, -12, 14), spot(42, -14, 14), 1.8], glasses: [spot(50.2, -14, -3), spot(50.2, -14, -4.6), 1.8],
  plank: [off(spot(UPPER.x, UPPER.from, UPPER.z), PLANK.deg, PLANK.from), off(spot(UPPER.x, UPPER.from, UPPER.z), PLANK.deg, PLANK.to), PLANK.hw],
  neck: [NECK.from, NECK.to, NECK.hw], weights: [spot(30.5, -14.5, -28.8), spot(30.9, -14.5, -33.2), 1.7],
  parade: [spot(22.2, -8.5, -40.8), spot(16.6, -8.5, -34), 1.8], down: [spot(12.2, -8.5, -24.2), spot(17, -10.4, -16.2), 1.8], foot: [spot(17, -10.4, -16.2), spot(17.5, -12, -10.6), 1.7],
} as const satisfies Record<string, readonly [Spot, Spot, number]>;

export const floors: readonly Floor[] = [
  lane(...LANES.works), floorOf(CHIME_ROOM, "chimes"),
  lane(...LANES.foundry), floorOf(FOUNDRY, "foundry"),
  lane(...LANES.glasses),
  { shape: "box", x: (GALLERY_OUT.west + GALLERY_OUT.east) / 2, z: (GALLERY_OUT.north + GALLERY_OUT.south) / 2, hw: (GALLERY_OUT.east - GALLERY_OUT.west) / 2, hd: (GALLERY_OUT.north - GALLERY_OUT.south) / 2, y: UPPER.from, tag: "gallery-out" },
  { shape: "box", x: (GALLERY_OUT.west + GALLERY_OUT.landing) / 2, z: (GALLERY_OUT.south + GALLERY_OUT.end) / 2, hw: (GALLERY_OUT.landing - GALLERY_OUT.west) / 2, hd: (GALLERY_OUT.south - GALLERY_OUT.end) / 2, y: UPPER.from, tag: "gallery-out" },
  lane(...LANES.plank, "plank"),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: UPPER.r, y: 0, mover: "sand-a", tag: "sand" }, lane(...LANES.neck, "neck"),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: LOWER.r, y: 0, mover: "sand-b", tag: "sand" }, lane(...LANES.weights),
  // The first weight goes up from a strip of floor before the door; between the two lies a stage of planks, and beyond the second a door.
  { shape: "box", x: 32, z: -35, hw: 6, hd: 2.3, y: LOFT.y, tag: "loft" }, { shape: "box", x: 30.7, z: -40.6, hw: 1.7, hd: 2.6, y: LEADS[1]!.y, tag: "loft" },
  { shape: "box", x: 26.4, z: -37.4, hw: 4.3, hd: 0.7, y: LEADS[1]!.y, tag: "loft" },
  { shape: "box", x: 23.9, z: -41, hw: 1.9, hd: 2.6, y: LEADS[1]!.y + LEADS[1]!.lifts, tag: "loft" },
  ...LEADS.map(({ hw }, i): Floor => ({ shape: "box", x: 0, z: 0, hw, hd: hw, y: 0, mover: `lead-${i}`, tag: "lead" })),
  lane(...LANES.parade), { shape: "ring", x: 0, z: 0, r0: 0, r1: PARADE.r, y: 0, mover: "parade", tag: "parade" },
  lane(...LANES.down), lane(...LANES.foot), lane(at(20.6, 120, Y.gears), at(13.7, 120, Y.gears), 1.65),
];

/** The railings of the gallery and its plank, each from one corner to the next. */
const beside = (far: number, side: 1 | -1): Spot => off(off(spot(UPPER.x, UPPER.from, UPPER.z), PLANK.deg, far), PLANK.deg + 90, PLANK.hw * side);
export const OUT_RAILS: readonly (readonly [Spot, Spot])[] = [
  [spot(GALLERY_OUT.east, -14, GALLERY_OUT.north), spot(GALLERY_OUT.east, -14, GALLERY_OUT.south)], [spot(GALLERY_OUT.east, -14, GALLERY_OUT.south), spot(GALLERY_OUT.landing, -14, GALLERY_OUT.south)],
  [spot(GALLERY_OUT.landing, -14, GALLERY_OUT.south), spot(GALLERY_OUT.landing, -14, -10.13)], [spot(GALLERY_OUT.landing, -14, -10.13), beside(9.5, 1)],
  [beside(9.5, -1), beside(PLANK.from, -1)], [spot(39.46, -14, GALLERY_OUT.end), spot(GALLERY_OUT.west, -14, GALLERY_OUT.end)], [spot(GALLERY_OUT.west, -14, GALLERY_OUT.end), spot(GALLERY_OUT.west, -14, GALLERY_OUT.north)],
];
const open = (side: Opening["side"], middle: number, hw: number, y: number, high = 3): Opening => ({ side, at: middle, hw, y, high });
export const walls: readonly Wall[] = [
  ...sides(at(16.8, 60, Y.gears), at(21, 60, Y.gears), 1.6, 3.4, "lane"),
  ...around(CHIME_ROOM, [open("e", 11.2, 1.9, Y.gears), open("w", 14, 1.8, Y.gears)], "chimes"),
  ...TUBES.map(({ x, z, y }): Wall => ({ shape: "post", x, z, r: TUBE.r, low: y + TUBE.low, high: y + 7.5, tag: "tube" })),
  ...sides(LANES.foundry[0], LANES.foundry[1], 1.8, 3.4, "lane"),
  ...around(FOUNDRY, [open("e", 14, 1.8, -14), open("s", 50, 1.8, -14)], "foundry"),
  { shape: "box", x: (42 + PARTS.from) / 2, z: PARTS.z, hw: (PARTS.from - 42) / 2, hd: 0.25, low: -14, high: -6, tag: "foundry" },
  { shape: "box", x: (58 + PARTS.to) / 2, z: PARTS.z, hw: (58 - PARTS.to) / 2, hd: 0.25, low: -14, high: -6, tag: "foundry" },
  { shape: "box", x: (PARTS.from + PARTS.to) / 2, z: PARTS.z, hw: (PARTS.to - PARTS.from) / 2, hd: 0.25, low: -11, high: -6, tag: "foundry" },
  { shape: "box", x: FURNACE.x, z: FURNACE.z, hw: FURNACE.hw, hd: FURNACE.hd, low: -14, high: -14 + FURNACE.high, tag: "furnace" },
  ...MOULDS.map(({ x, z }): Wall => ({ shape: "box", x, z, hw: 0.75, hd: 0.55, low: -14, high: -12.65, tag: "mould" })),
  ...Array.from({ length: HOURS.count }, (_, i): Wall => ({ id: `hour-${i}`, shape: "box", x: i * HOURS.apart, z: 0, hw: HOURS.hw, hd: HOURS.hd, low: 0, high: HOURS.high, mover: "hours", tag: "hour" })),
  ...sides(spot(50.2, -14, -3.5), spot(50.2, -14, -4.4), 1.8, 3.4, "lane"),
  // The wall at its back, and railings wherever one looks out over the hall.
  ...([[GALLERY_OUT.west - 0.4, 48.4], [52, GALLERY_OUT.east + 0.4]] as const).map(([a, b]): Wall => ({ shape: "box", x: (a + b) / 2, z: GALLERY_OUT.north + 0.2, hw: (b - a) / 2, hd: 0.2, low: -14.5, high: -6, tag: "lane" })),
  ...OUT_RAILS.map(([a, b]): Wall => ({ shape: "box", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hw: 0.05, hd: Math.hypot(b.x - a.x, b.z - a.z) / 2, turn: Math.atan2(b.x - a.x, b.z - a.z), low: a.y, high: a.y + 0.95, see: true, tag: "rail" })),
  ...bulb(UPPER, -19, -6, [{ deg: PLANK.deg, y: -14 }, { deg: -100, y: -18.5 }]),
  { shape: "box", x: LOST_CLOCK.x, z: LOST_CLOCK.z, hw: LOST_CLOCK.hw, hd: LOST_CLOCK.hd, turn: LOST_CLOCK.turn, low: -1, high: LOST_CLOCK.high, mover: "sand-a", tag: "clock" },
  ...sides(NECK.from, NECK.to, NECK.hw, 3, "glass"),
  ...bulb(LOWER, -19, -7, [{ deg: 80, y: -18.5 }, { deg: 180, y: -14.5 }]),
  ...sides(LANES.weights[0], LANES.weights[1], 1.7, 3.2, "lane"),
  ...around(LOFT, [open("n", 31, 1.7, LOFT.y), open("e", -41, 1.8, -8.5)], "loft", -20),
  // Rails: on both sides of the ways under the sky, and around the stage of the parade.
  ...sides(LANES.parade[0], LANES.parade[1], 1.8, 0.95, "rail", true), ...sides(LANES.down[0], LANES.down[1], 1.8, 0.95, "rail", true),
  { shape: "post", x: PARADE.x, z: PARADE.z, r: PARADE.box, low: PARADE.y, high: PARADE.y + 3.2, tag: "music-box" },
  ...Array.from({ length: PARADE.places }, (_, i) => i).filter((i) => !(PARADE.alive as readonly number[]).includes(i)).map((i): Wall => {
    const p = off(spot(0, 0, 0), placeOf(i), PARADE.stands);
    return { shape: "post", x: p.x, z: p.z, r: PARADE.figure, low: 0, high: 2, mover: "parade", tag: "figure" };
  }),
];

export const movers: Readonly<Record<string, Pose>> = {
  hours: { x: HOURS.first, y: FOUNDRY.y, z: HOURS.z, turn: 0 },
  "sand-a": { x: UPPER.x, y: UPPER.from, z: UPPER.z, turn: 0 }, "sand-b": { x: LOWER.x, y: LOWER.from, z: LOWER.z, turn: 0 },
  ...Object.fromEntries(LEADS.map(({ x, y, z }, i) => [`lead-${i}`, { x, y, z, turn: 0 }])),
  parade: { x: PARADE.x, y: PARADE.y, z: PARADE.z, turn: 0 },
};
/** What carries him along the way there. */
export const rides: Readonly<Record<string, readonly Spot[]>> = {
  "sand-a": [spot(UPPER.x, UPPER.from, UPPER.z), spot(UPPER.x, UPPER.to, UPPER.z)], "sand-b": [spot(LOWER.x, LOWER.from, LOWER.z), spot(LOWER.x, LOWER.to, LOWER.z)],
  ...Object.fromEntries(LEADS.map(({ x, y, z, lifts }, i) => [`lead-${i}`, [spot(x, y, z), spot(x, y + lifts, z)]])),
};
