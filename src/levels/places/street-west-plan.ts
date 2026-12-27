import type { Floor, Spot, Wall } from "../world";
import { block, box, type Frame, frameAt, post, put, ramp, STREET } from "./street-plan";

/**
 * Behind the houses right of the small square: a lane of fronts without houses, a limed court, the dyers' yard, an empty
 * lot with a house that has been rubbed out, and high up along its rooms back to the square. `forth` leads away from the
 * square, and `side` runs along the street from which he comes.
 */
export const WEST: Frame = frameAt(STREET, -12, 69, STREET.turn - Math.PI / 2);
/** A frame whose `forth` leads towards the right of another. */
export const rightOf = (frame: Frame, side: number, forth: number): Frame => frameAt(frame, side, forth, frame.turn - Math.PI / 2);
const raised = (at: Spot, y: number): Spot => ({ ...at, y });
export const west = (side: number, forth: number, y = 0): Spot => raised(put(WEST, side, forth), y);

/** How deep the yard of the dyers lies, and how high the floors of the house are. */
export const [DEEP, FIRST, SECOND] = [-3, 3.5, 7];
/** The two doors in the row of the square, by the metres along the street, and half their width. */
export const ROW_DOORS = { out: 74.5, back: 60.5, half: 1.7 } as const;

// ---------- Fronts ----------

export const LANE = { left: 8.5, right: 3.5, from: 3, to: 20 } as const;
/** Flat fronts on props: they stand on the left or on the right, and fall across the lane. `hole` is where their window comes to lie. */
export const FRONTS = ([[6.2, 1, -0.9], [10, -1, 0.9], [14, 1, -0.6], [17.6, -1, 0.7]] as const).map(([forth, hand, hole], i) => ({ id: `front-${i + 1}`, forth, hand, hole, half: 1.7 }));
/** How wide the window is that he may stand in, and how long a front falls. */
export const FALLS = { hole: 0.95, seconds: 1.5, damage: 12 } as const;

// ---------- The limed court ----------

export const COURT = { right: 1, left: 14, from: 20, to: 34.5 } as const;
/** Humps under the lime of the back wall: a door, a window that looks back, and a door that is only painted. */
export const LIME_DOOR = { side: 4, half: 1.5, id: "lime-door" } as const;
export const HUMPS = [{ side: 8.4, what: "eye" }, { side: 11.7, what: "painted" }] as const;

// ---------- The dyers' yard ----------

export const YARD_ = { half: 11, from: 43, to: 65 } as const;
export const VAT = { r: 1.25, high: 0.85 } as const;
export const VATS = ([
  [8.6, 46.2], [8.8, 51], [8.6, 55.8], [8.4, 60.8], [3.8, 53.8], [3.4, 59], [-1, 62.6], [0.2, 46.3], [-4.6, 46.2], [-8.8, 48.6], [-8.6, 53.2], [-1.2, 57.2],
] as const).map(([side, forth], i) => ({ id: i, side, forth }));
/** Hoists over two of the vats: their hooks hold wet cloth. How high a hook hangs above the yard. */
export const HOISTS = [{ vat: 4, high: 3.5 }, { vat: 11, high: 3.5 }] as const;

// ---------- The empty lot, and the house ----------

export const LOT = { left: -19.5, right: -40, from: 49, to: 69 } as const;
/** The peg of the first Kite stands behind the stump of a wall: from where he comes in only its string is to be seen. */
export const PEG_1 = { side: -33.4, forth: 55 } as const;
export const STUMP = { side: -31.2, forth: 56.4, hw: 0.16, hd: 1.3, high: 1.1, askew: 0.35 } as const;
/** A porch without a house: a roof on four posts. */
export const PORCH = { side: -36.6, forth: 62.4, hw: 1.5, hd: 1.4, high: 2.55 } as const;
export const HOUSE = { left: -22, right: -39, from: 31, to: 49 } as const;
export const STAIR_1 = { side: -36, half: 1.6, from: 48.4, to: 40 } as const;
export const STAIR_2 = { side: -24, half: 1.6, from: 34.5, to: 43 } as const;
/** Pails over the plan of the house, and what each gives back. The third hangs over the first floor and is the ceiling of it. */
export const HOUSE_PAILS = [
  { ...west(-31.5, 47.5, 3), gives: ["house-stair"], says: "stair" },
  { ...west(-27, 39, 2.9), gives: ["house-floor", "house-wall"], says: "floor" },
  { ...west(-31, 36, FIRST + 2.7), gives: ["house-ceiling", "house-stair-2"], says: "ceiling" },
] as const;
/** Where the string of the second Kite is tied: to the rail of the first floor, low behind the parapet. */
export const PEG_2 = { side: -27.6, forth: 33.6 } as const;

// ---------- High up ----------

export const GALLERY = { left: -23, right: -37, from: 13, to: 31 } as const;
const [COLUMNS, ROWS_] = [[-37, -32.3, -27.7, -23], [13, 19, 25, 31]] as const;
/** Which pieces of the wet floor a can of turpentine takes: column and row. The middle column stays. */
export const CANS = ([[0, 2], [2, 1], [0, 0]] as const).map(([column, row], i) => ({
  id: `wet-${i + 1}`, side: (COLUMNS[column]! + COLUMNS[column + 1]!) / 2, forth: (ROWS_[row]! + ROWS_[row + 1]!) / 2, hw: (COLUMNS[column + 1]! - COLUMNS[column]!) / 2, hd: 3, high: SECOND + 3.1,
}));
/** Seconds between the drop and the hole. */
export const DISSOLVES = 0.9;
export const BALCONY = { left: -27.5, right: -32.5, from: 3.2, to: 13 } as const;
export const CATWALK = { from: 3.2, to: 7, top: -27.5, middle: [-21, -18], foot: -9.4 } as const;

/** Goes down to the left, along +side. */
const leftwards = (side: number, forth: number): Frame => frameAt(WEST, side, forth, WEST.turn + Math.PI / 2);

export const WEST_FLOORS: readonly Floor[] = [
  // The door, the lane and the court.
  box(WEST, 5.5, 1.5, 1.7, 1.7), box(WEST, 6, 11.6, 2.5, 8.6), box(WEST, 9.9, 14, 1.5, 1.7),
  box(WEST, 7.5, 27.25, 6.5, 7.3),
  ramp(WEST, 4, 1.7, 34.5, 43, 0, DEEP),
  box(WEST, 0, 54, 11, 11, { y: DEEP }),
  ramp(rightOf(WEST, -11, 57), 0, 1.7, 0, 8.5, DEEP, -DEEP),
  box(WEST, -29.75, 59, 10.3, 10),
  // The house: its plan on the ground, and what comes back.
  box(WEST, -30.5, 40, 8.5, 9.05),
  ramp(frameAt(WEST, STAIR_1.side, STAIR_1.from, WEST.turn + Math.PI), 0, STAIR_1.half, 0, STAIR_1.from - STAIR_1.to, 0, FIRST, { id: "house-stair" }),
  box(WEST, -30.5, 35.5, 8.5, 4.55, { y: FIRST, id: "house-floor" }),
  ramp(WEST, STAIR_2.side, STAIR_2.half, STAIR_2.from, STAIR_2.to, FIRST, FIRST, { id: "house-stair-2" }),
  box(WEST, -30.2, 40, 3.7, 9, { y: SECOND, id: "house-ceiling" }), box(WEST, -24.5, 46, 2.1, 3, { y: SECOND, id: "house-ceiling" }),
  // The gallery of wet paint, in nine pieces of which three can go.
  ...[0, 1, 2].flatMap((column) => [0, 1, 2].map((row) => {
    const can = CANS.find(({ side, forth }) => side > COLUMNS[column]! && side < COLUMNS[column + 1]! && forth > ROWS_[row]! && forth < ROWS_[row + 1]!);
    return box(WEST, (COLUMNS[column]! + COLUMNS[column + 1]!) / 2, (ROWS_[row]! + ROWS_[row + 1]!) / 2, (COLUMNS[column + 1]! - COLUMNS[column]!) / 2 + (can ? 0 : 0.02), 3 + (can ? 0 : 0.02), { y: SECOND, ...(can && { id: can.id }) });
  })),
  box(WEST, -30, 8.1, 2.5, 4.95, { y: SECOND }),
  ramp(leftwards(-27.55, 5.1), 0, 1.9, 0, 6.55, SECOND, -FIRST),
  box(WEST, -19.5, 5.1, 1.55, 1.9, { y: FIRST }),
  ramp(leftwards(-18, 5.1), 0, 1.9, 0, 8.6, FIRST, -FIRST),
  box(WEST, -8.5, 5.1, 1.7, 1.9), box(WEST, -8.5, 1.5, 1.7, 1.75),
];

/** A wall along `forth`, from one place to another; and one across. */
const along = (side: number, from: number, to: number, high: number, more: Partial<Wall> = {}): Wall => block(WEST, side, (from + to) / 2, 0.15, (to - from) / 2, high, { tag: "brick", ...more } as never);
const across = (forth: number, from: number, to: number, high: number, more: Partial<Wall> = {}): Wall => block(WEST, (from + to) / 2, forth, (to - from) / 2, 0.15, high, { tag: "brick", ...more } as never);

export const WEST_WALLS: readonly Wall[] = [
  // The lane: on its right the backs of the square, on its left what the fronts are propped against.
  along(LANE.right - 0.15, 3, 20, 7), along(LANE.left + 0.15, 3, 12.3, 7), along(LANE.left + 0.15, 15.7, 20, 7),
  { ...block(WEST, LANE.left + 0.15, 14, 0.15, 1.7, 6), id: FRONTS[2]!.id, tag: "front" },
  along(11.5, 12.2, 15.8, 6), across(12.2, 8.65, 11.5, 6), across(15.8, 8.65, 11.5, 6),
  // The court.
  across(19.85, COURT.right, LANE.right, 5), across(19.85, LANE.left, COURT.left, 5), along(COURT.right - 0.15, 20, 34.5, 5), along(COURT.left + 0.15, 20, 34.5, 5),
  across(34.65, COURT.right - 0.3, LIME_DOOR.side - LIME_DOOR.half, 5), across(34.65, LIME_DOOR.side + LIME_DOOR.half, COURT.left + 0.3, 5),
  across(34.65, LIME_DOOR.side - LIME_DOOR.half, LIME_DOOR.side + LIME_DOOR.half, 5, { low: 2.6 }),
  across(34.62, LIME_DOOR.side - LIME_DOOR.half, LIME_DOOR.side + LIME_DOOR.half, 2.6, { id: LIME_DOOR.id, tag: "lime" }),
  // Down into the yard; its walls reach up to the ground above it.
  along(2.15, 34.8, 43, 4.5, { low: DEEP }), along(5.85, 34.8, 43, 4.5, { low: DEEP }),
  across(42.85, -11.3, 2.3, 4.5, { low: DEEP }), across(42.85, 5.7, 11.3, 4.5, { low: DEEP }), across(65.15, -11.3, 11.3, 4.5, { low: DEEP }), along(11.15, 43, 65, 4.5, { low: DEEP }),
  along(-11.15, 43, 55.15, 2.2, { low: DEEP }), along(-11.15, 58.85, 65, 2.2, { low: DEEP }),
  ...VATS.map(({ side, forth }) => post(WEST, side, forth, VAT.r, DEEP + VAT.high, { low: DEEP, tag: "vat" })),
  across(55.15, -19.5, -11.3, 2.2, { low: DEEP }), across(58.85, -19.5, -11.3, 2.2, { low: DEEP }),
  // The lot, and what is left in it.
  along(-19.35, 49, 55.15, 5), along(-19.35, 58.85, 69, 5), across(69.15, -40.2, -19.2, 5), along(-40.15, 49, 69, 5), across(49, -22, -19.2, 5),
  block(WEST, STUMP.side, STUMP.forth, STUMP.hw, STUMP.hd, STUMP.high, { turn: WEST.turn + STUMP.askew, tag: "stump" }),
  ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([a, b]) => post(WEST, PORCH.side + a * (PORCH.hw - 0.12), PORCH.forth + b * (PORCH.hd - 0.12), 0.09, PORCH.high, { tag: "porch", see: true })),
  block(WEST, PORCH.side, PORCH.forth, PORCH.hw, PORCH.hd, PORCH.high + 0.25, { low: PORCH.high, tag: "porch" }),
  // The house: outer walls that never went, as high as the ground floor, and the one that comes back.
  along(-39.15, 31, 49, 3.4), along(-21.85, 31, 49, 3.4), across(30.85, -39.3, -21.7, 3.4),
  across(30.9, -39, -33.4, FIRST + 2.6, { low: FIRST, id: "house-wall", tag: "window" }), along(-39.1, 31, 40, FIRST + 2.6, { low: FIRST, id: "house-wall", tag: "window" }),
  // A parapet keeps the gallery, the balcony and the catwalk; one looks over it.
  along(-37.1, 13, 31, SECOND + 1, { low: SECOND - 0.3, tag: "rail" }), along(-22.9, 13, 31, SECOND + 1, { low: SECOND - 0.3, tag: "rail" }),
  across(12.95, -37, -32.5, SECOND + 1, { low: SECOND - 0.3, tag: "rail" }), across(12.95, -27.5, -23, SECOND + 1, { low: SECOND - 0.3, tag: "rail" }),
  along(-32.6, 3.2, 13, SECOND + 1, { low: SECOND - 0.3, tag: "rail", see: true }), along(-27.4, 7.1, 13, SECOND + 1, { low: SECOND - 0.3, tag: "rail", see: true }),
  across(7.1, -27.4, -6.8, 3, { tag: "plank", see: true }), along(-6.7, 3, 7.1, 7),
];
/** Whatever is not there before something brings it. */
export const WEST_OFF = ["house-stair", "house-floor", "house-wall", "house-ceiling", "house-stair-2"] as const;

export const WEST_WAY = {
  out: [west(5.5, 0), west(5.5, 5), west(6, 19), west(8, 24), west(5, 31), west(4, 34), west(4, 43, DEEP), west(5, 48.6, DEEP), west(-3.4, 52, DEEP), west(-6, 58, DEEP), west(-11, 57, DEEP), west(-19.5, 57), west(-27, 61), west(-35.2, 57.6), west(-36, 48.6)],
  up: [west(-36, 40, FIRST), west(-33, 35, FIRST), west(-24, 33, FIRST), west(-24, 34.5, FIRST), west(-24, 43, SECOND), west(-24.4, 45.6, SECOND), west(-29.6, 46, SECOND), west(-30, 31, SECOND), west(-30, 13, SECOND), west(-30, 5.1, SECOND), west(-27.55, 5.1, SECOND), west(-21, 5.1, FIRST), west(-18, 5.1, FIRST), west(-9.4, 5.1), west(-8.5, 0)],
} as const;
