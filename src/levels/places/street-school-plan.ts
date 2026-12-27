import type { Floor, Spot, Wall } from "../world";
import { block, box, type Frame, frameAt, post, put, ramp, YARD } from "./street-plan";

/**
 * The school left of the yard: in at a small door, past the register, up through its rooms, over its roof, down along a
 * drawn stair and out through the entrance hall to the stoop. `forth` leads away from the yard, `side` to the left of that.
 */
export const SCHOOL: Frame = frameAt(YARD, 11, 29, YARD.turn + Math.PI / 2);
export const school = (side: number, forth: number, y = 0): Spot => ({ ...put(SCHOOL, side, forth), y });
/** Its floors: the yard, the hall behind the stoop, the laboratory, and all that lies high. */
export const [HALL_Y, LAB_Y, HIGH] = [1.4, 3.5, 7];
/** The two doors in the wall of the yard, by the metres along it, and half their width. */
export const YARD_DOORS = { small: 29, smallHalf: 1.1, stoop: 10, stoopHalf: 1.6 } as const;

export const REGISTER = { half: 2.2, from: 0, to: 16, names: 40 } as const;

// ---------- The room of the sponge, and the forty desks ----------

export const CLASS = { right: -6, left: 8, from: 16, middle: 31, to: 46 } as const;
/** The sponge goes to and fro on its rail across the way; half of its width and depth, and seconds there and back. */
export const SPONGE = { forth: 21.4, from: -0.2, to: 2.2, hw: 1.1, hd: 0.45, seconds: 4.4 } as const;
/** Racks with coats leave a gap to it: between their ends it fills nearly everything. */
export const GAP_SPONGE = [-1.2, 3.2] as const;
/** Pails of blue: under each he has his colour back. */
export const BLUES = [
  { id: "blue-class", ...school(-3.6, 28, 0) },
  { id: "blue-desks", ...school(5.6, 40.5, 0) },
  { id: "blue-lab", ...school(-4.4, 68, LAB_Y) },
  { id: "blue-long", ...school(27.6, 45.5, HIGH) },
  { id: "blue-hall", ...school(13.8, 6.4, HALL_Y) },
] as const;
/** Wet sponges in a bucket on the floor: whoever walks through one loses his colour. */
export const BUCKETS_WET = [
  { id: "wet-desks", ...school(-0.4, 33, 0) },
  { id: "wet-long-1", ...school(27.8, 53.2, HIGH) },
  { id: "wet-long-2", ...school(24.4, 38, HIGH) },
  { id: "wet-hall", ...school(23, 12.6, HALL_Y) },
] as const;
export const WET_R = 0.75;
/** Desks in rows of two; the lanes run along the walls and through the middle. */
export const DESKS = [34.6, 36.8, 39, 41.2, 43.4].flatMap((forth, row) => [-4.3, -2, 3.8, 6.1].map((side, column) => ({ side: side + ((row * 7 + column * 3) % 5) * 0.06, forth, row, column })));
export const DESK = { hw: 0.75, hd: 0.42, high: 0.8 } as const;
/** Which of them have teeth, one after another. */
export const JAWS = [2, 5, 11, 12, 17] as const;

// ---------- The laboratory, the map, the long windows ----------

export const LAB = { right: -6, left: 7, from: 55, to: 70 } as const;
export const BENCHES_LAB = ([[-2.6, 65.6, 1.5, 0.5], [2.6, 58.6, 1.5, 0.5], [3.4, 67.6, 1.5, 0.5]] as const).map(([side, forth, hw, hd]) => ({ side, forth, hw, hd }));
export const MAP = { from: 55, to: 72, right: 16, left: 33 } as const;
/** The river is never wiped: by its bends. */
export const RIVER = [[16, 63], [22, 67], [29, 62], [26, 54.8]] as const;
export const RIVER_HALF = 1.35;
/** Nine provinces, three by three. They go in this order, two that lie apart at a time. */
export const PROVINCES = [0, 1, 2].flatMap((column) => [0, 1, 2].map((row) => ({
  id: `province-${column * 3 + row + 1}`, side: MAP.right + ((column + 0.5) * 17) / 3, forth: MAP.from + ((row + 0.5) * 17) / 3, half: 17 / 6,
})));
export const FORGETS = { order: [0, 5, 7, 2, 3, 8, 1, 6], first: 2.5, every: 3.4, pales: 1.8, gone: 5 } as const;
export const LONG = { right: 23, left: 29, from: 35.5, to: 55 } as const;
export const WINDOWS_LONG = [38, 42.6, 47.2, 51.8] as const;
export const THIRD = { right: 20, left: 32, from: 23, to: 35.5 } as const;

// ---------- The roof, the drawn stair, the hall ----------

export const ROOF = { right: 34, left: 54, from: 18, to: 40 } as const;
/** Two Kites and their pegs: each stands within the circle of the other, behind something low. */
export const PEGS = [{ side: 41, forth: 32.4 }, { side: 47, forth: 27.4 }] as const;
/** Water tanks on legs: he can stand under them. */
export const TANKS = [{ side: 38.6, forth: 27.4 }, { side: 49.6, forth: 32.6 }] as const;
export const TANK = { r: 1.5, low: 2.35, high: 3.9 } as const;
/** Low walls about the pegs. */
export const PARAPETS = [{ side: 39.6, forth: 33.6, hw: 1.2, hd: 0.15 }, { side: 47.2, forth: 29, hw: 1.2, hd: 0.15 }] as const;

const down = (side: number, forth: number): Frame => frameAt(SCHOOL, side, forth, SCHOOL.turn - Math.PI / 2);
/** Pieces of the stair, as the pencil draws them, from the roof to the hall. */
export const PENCIL = [
  { id: "pencil-1", ...school(44, 16.4, 6.6) }, { id: "pencil-2", ...school(43, 13.7, 6) }, { id: "pencil-3", ...school(39.6, 13.7, 5) }, { id: "pencil-4", ...school(36, 13.7, 4) }, { id: "pencil-5", ...school(32.4, 13.7, 3) },
  { id: "pencil-6", ...school(28.4, 13.4, 2) },
] as const;
/** The way it draws and crosses out again: it leads straight on over nothing. */
export const CROSSED = { id: "pencil-wrong", ...school(44, 9.6, 6) } as const;
/** Seconds between two pieces, how far ahead of him it draws, and how long the rubber leaves what he has passed. */
export const DRAWS = { each: 0.8, ahead: 5.4, doubts: 2.6, rubs: 1.6 } as const;
export const HALL = { right: 12, left: 25, from: 2, to: 16.5 } as const;

/** Pieces of the river: boxes from bend to bend, with a disc at each. */
const river = RIVER.slice(1).map((to, i) => {
  const from = RIVER[i]!;
  const [a, b] = [put(SCHOOL, from[0], from[1]), put(SCHOOL, to[0], to[1])];
  const turn = Math.atan2(b.x - a.x, b.z - a.z);
  return box({ ...a, turn }, 0, Math.hypot(b.x - a.x, b.z - a.z) / 2, RIVER_HALF, Math.hypot(b.x - a.x, b.z - a.z) / 2, { y: HIGH, tag: "river" });
});
const bends: Floor[] = RIVER.slice(1).map(([side, forth]) => ({ shape: "ring", ...put(SCHOOL, side, forth), y: HIGH, r0: 0, r1: RIVER_HALF + 0.25, tag: "river" }));

export const SCHOOL_FLOORS: readonly Floor[] = [
  box(SCHOOL, 0, 8, 2.2, 8.4),
  box(SCHOOL, 1, 31, 7, 15.05),
  ramp(SCHOOL, 1, 1.8, 46, 55, 0, LAB_Y),
  box(SCHOOL, 0.5, 62.5, 6.5, 7.55, { y: LAB_Y }),
  ramp(frameAt(SCHOOL, 6.95, 63, SCHOOL.turn + Math.PI / 2), 0, 1.7, 0, 9.05, LAB_Y, LAB_Y),
  ...PROVINCES.map(({ id, side, forth, half }) => box(SCHOOL, side, forth, half, half, { y: HIGH, id })),
  ...river, ...bends,
  box(SCHOOL, 26, 45.25, 3, 9.8, { y: HIGH }), box(SCHOOL, 26, 29.25, 6, 6.3, { y: HIGH }),
  box(SCHOOL, 33, 29, 1.1, 1.7, { y: HIGH }), box(SCHOOL, 44, 29, 10, 11, { y: HIGH }),
  // The drawn stair.
  ramp(frameAt(SCHOOL, 44, 18, SCHOOL.turn + Math.PI), 0, 1.5, -0.02, 2.9, HIGH, -1, { id: "pencil-1" }),
  box(SCHOOL, 43.6, 13.7, 1.9, 1.5, { y: 6, id: "pencil-2" }),
  ...[0, 1, 2].map((i) => ramp(down(41.8 - i * 3.6, 13.7), 0, 1.5, -0.05, 3.65, 6 - i, -1, { id: `pencil-${i + 3}` })),
  ramp(down(31, 13.4), 0, 1.6, -0.05, 6.1, 3, HALL_Y - 3, { id: "pencil-6" }),
  box(SCHOOL, 44, 9.6, 1.5, 2.65, { y: 6, id: CROSSED.id }),
  box(SCHOOL, 18.5, 9.25, 6.55, 7.3, { y: HALL_Y }), box(SCHOOL, 19, 0.9, 1.65, 1.2, { y: HALL_Y }),
];

const wall = (side: number, forth: number, hw: number, hd: number, low: number, high: number, more: Partial<Wall> = {}): Wall => block(SCHOOL, side, forth, hw, hd, high, { low, tag: "school", ...more } as never);
/** Along `forth`, and across. */
const along = (side: number, from: number, to: number, low: number, high: number, more: Partial<Wall> = {}): Wall => wall(side, (from + to) / 2, 0.15, (to - from) / 2, low, high, more);
const across = (forth: number, from: number, to: number, low: number, high: number, more: Partial<Wall> = {}): Wall => wall((from + to) / 2, forth, (to - from) / 2, 0.15, low, high, more);

export const SCHOOL_WALLS: readonly Wall[] = [
  // The corridor of the register.
  along(-2.35, 0.2, 16, 0, 3.6), along(2.35, 0.2, 16, 0, 3.6),
  // The two class rooms, with a wide opening between them.
  across(15.85, -6.3, -1.3, 0, 4), across(15.85, 1.3, 8.3, 0, 4), along(-6.15, 16, 46, 0, 4), along(8.15, 16, 46, 0, 4),
  across(31, -6, -1.6, 0, 4), across(31, 3.4, 8, 0, 4), across(46.15, -6.3, -0.8, 0, 4), across(46.15, 2.8, 8.3, 0, 4),
  ...DESKS.map(({ side, forth }) => wall(side, forth, DESK.hw, DESK.hd, 0, DESK.high, { tag: "desk" })),
  across(SPONGE.forth, -6, GAP_SPONGE[0], 0, 2, { tag: "rack" }), across(SPONGE.forth, GAP_SPONGE[1], 8, 0, 2, { tag: "rack" }),
  wall(5.9, 18.6, 1, 0.5, 0, 0.85, { tag: "desk" }),
  along(-0.95, 46.3, 55, 0, 7), along(2.95, 46.3, 55, 0, 7),
  // The laboratory, and the stair up to the map.
  across(54.85, -6.3, -0.8, LAB_Y, 7.4), across(54.85, 2.8, 7.3, LAB_Y, 7.4), across(70.15, -6.3, 7.3, LAB_Y, 7.4), along(-6.15, 55, 70, LAB_Y, 7.4), along(7.15, 55, 61.2, LAB_Y, 7.4), along(7.15, 64.8, 70, LAB_Y, 7.4),
  ...BENCHES_LAB.map(({ side, forth, hw, hd }) => wall(side, forth, hw, hd, LAB_Y, LAB_Y + 0.95, { tag: "bench" })),
  across(61.15, 7.3, 15.7, LAB_Y, 11), across(64.85, 7.3, 15.7, LAB_Y, 11),
  // The room of the map.
  along(15.85, 55, 61.2, HIGH - 1, 11.5), along(15.85, 64.8, 72, HIGH - 1, 11.5), along(33.15, 55, 72, HIGH - 1, 11.5), across(72.15, 15.7, 33.3, HIGH - 1, 11.5), across(54.85, 15.7, 24.4, HIGH - 1, 11.5), across(54.85, 27.6, 33.3, HIGH - 1, 11.5),
  // The passage of the long windows: on its left stands the light.
  along(22.85, 35.6, 54.7, HIGH, 11), along(29.15, 35.6, 54.7, HIGH, 11),
  // The third floor.
  across(35.6, 19.7, 24.4, HIGH, 11), across(35.6, 27.6, 32.3, HIGH, 11), across(22.85, 19.7, 32.3, HIGH, 11), along(19.85, 23, 35.5, HIGH, 11), along(32.15, 23, 27.4, HIGH, 11), along(32.15, 30.6, 35.5, HIGH, 11),
  wall(23.4, 25.2, 0.9, 0.45, HIGH, HIGH + 0.85, { tag: "desk" }), wall(29.6, 33.4, 0.75, 0.42, HIGH, HIGH + 0.8, { tag: "desk" }), wall(22.6, 31.6, 0.75, 0.42, HIGH, HIGH + 0.8, { tag: "desk" }), wall(22.6, 33.8, 0.75, 0.42, HIGH, HIGH + 0.8, { tag: "desk" }),
  // The roof: a parapet all round but where he comes out and where the stair begins.
  along(33.95, 18, 27.4, HIGH, HIGH + 1), along(33.95, 30.6, 40, HIGH, HIGH + 1), across(40.05, 34, 54, HIGH, HIGH + 1), along(54.05, 18, 40, HIGH, HIGH + 1), across(17.95, 34, 42.4, HIGH, HIGH + 1), across(17.95, 45.6, 54, HIGH, HIGH + 1),
  ...PARAPETS.map(({ side, forth, hw, hd }) => wall(side, forth, hw, hd, HIGH, HIGH + 0.75, { tag: "stump" })),
  ...TANKS.flatMap(({ side, forth }) => [
    post(SCHOOL, side, forth, TANK.r, HIGH + TANK.high, { low: HIGH + TANK.low, tag: "tank" }),
    ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([a, b]) => post(SCHOOL, side + a * 1.05, forth + b * 1.05, 0.08, HIGH + TANK.low, { low: HIGH, tag: "tank", see: true })),
  ]),
  // The entrance hall.
  along(11.85, 2, 16.5, HALL_Y, 6), across(16.65, 11.7, 25.3, HALL_Y, 6), along(25.15, 2, 11.7, HALL_Y, 6), along(25.15, 15.1, 16.5, HALL_Y, 6), across(1.85, 11.7, 17.3, HALL_Y, 6), across(1.85, 20.7, 25.3, HALL_Y, 6),
  along(17.2, 0, 1.8, HALL_Y, 6), along(20.8, 0, 1.8, HALL_Y, 6),
  ...([[15.4, 10], [21.8, 6.6]] as const).map(([side, forth]) => post(SCHOOL, side, forth, 0.4, 6, { low: HALL_Y, tag: "column" })),
];
export const SCHOOL_OFF = [...PENCIL.map(({ id }) => id), CROSSED.id] as const;

export const SCHOOL_WAY = [
  school(-0.1, 0.2), school(0, 16), school(1, 18.5), school(1, 24), school(1, 31), school(1, 46), school(1, 55, LAB_Y), school(0.6, 62, LAB_Y), school(6.95, 63, LAB_Y), school(16, 63, HIGH), school(22, 67, HIGH), school(29, 62, HIGH), school(26, 55, HIGH),
  school(26, 35, HIGH), school(27, 29, HIGH), school(34, 29, HIGH), school(43, 33.8, HIGH), school(44.4, 24, HIGH), school(44, 18, HIGH), school(44, 15.1, 6), school(43.6, 13.7, 6), school(41.8, 13.7, 6), school(31, 13.4, 3), school(24.95, 13.4, HALL_Y), school(19, 9.4, HALL_Y), school(19, 0, HALL_Y),
] as const;
