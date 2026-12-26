import type { Floor, FloorBox, Spot, Wall, WallBox, WallPost } from "../world";

/**
 * The ground plan of the erased street. Every stretch has a frame of its own: `forth` metres along it and `side` metres to
 * its left, so that its places can be told, and drawn, as if it ran straight ahead.
 */
export interface Frame {
  x: number;
  z: number;
  turn: number;
}
export const put = ({ x, z, turn }: Frame, side: number, forth: number): Spot => ({ x: x + side * Math.cos(turn) + forth * Math.sin(turn), y: 0, z: z - side * Math.sin(turn) + forth * Math.cos(turn) });
/** Metres to the left and along, from a place in the world. */
export function inFrame({ x, z, turn }: Frame, at: { x: number; z: number }): { side: number; forth: number } {
  const [dx, dz] = [at.x - x, at.z - z];
  return { side: dx * Math.cos(turn) - dz * Math.sin(turn), forth: dx * Math.sin(turn) + dz * Math.cos(turn) };
}
const frameAt = (from: Frame, side: number, forth: number, turn: number): Frame => {
  const { x, z } = put(from, side, forth);
  return { x, z, turn };
};

/** Bare canvas, then the first drawn houses. */
export const CANVAS: Frame = { x: 0, z: 0, turn: 0 };
/** The street of the parked cars, and the small square at its end. */
export const STREET = frameAt(CANVAS, 0, 36, 0.6);
export const ALLEY = frameAt(STREET, -4, 85, -0.3);
export const YARD = frameAt(ALLEY, 0, 26, 0.2);
/** The terrace of the coffee house, and the round square behind it. */
export const TERRACE = frameAt(YARD, 0, 32.5, 0.65);
export const ROUND = { ...put(TERRACE, 0, 28), r: 12 };

const box = (frame: Frame, side: number, forth: number, hw: number, hd: number, more: Partial<FloorBox> = {}): FloorBox => {
  const { x, z } = put(frame, side, forth);
  return { shape: "box", x, z, hw, hd, turn: frame.turn, y: 0, ...more };
};
const disc = (at: Spot, r: number, id?: string): Floor => ({ shape: "ring", x: at.x, z: at.z, r0: 0, r1: r, y: 0, ...(id && { id }) });
const block = (frame: Frame, side: number, forth: number, hw: number, hd: number, high: number, more: Partial<WallBox> = {}): WallBox => {
  const { x, z } = put(frame, side, forth);
  return { shape: "box", x, z, hw, hd, turn: frame.turn, low: 0, high, ...more };
};
const post = (frame: Frame, side: number, forth: number, r: number, high: number, more: Partial<WallPost> = {}): WallPost => {
  const { x, z } = put(frame, side, forth);
  return { shape: "post", x, z, r, low: 0, high, ...more };
};
/** Houses on one side of a stretch, `edge` metres from its middle. */
const houses = (frame: Frame, hand: 1 | -1, edge: number, from: number, to: number, high = 10, deep = 1.5): WallBox => block(frame, hand * (edge + deep), (from + to) / 2, deep, (to - from) / 2, high, { tag: "house" });

/** Strokes of the brush that paint the first metres of street, one after another. */
export const STROKES = [0.7, -0.8, 0.8, -0.7, 0.8, -0.8, 0.5].map((side, i) => ({ id: `stroke-${i + 1}`, side, forth: 4.9 + i * 2.2 }));
export const LAMP = "lamp-1";
/** Out on the road and right of his way, so that he himself never stands before it nor before whoever wipes it away. */
export const LAMP_AT = { side: -1.7, forth: 30 } as const;

const PIECES = ["front", "middle", "back"] as const;
/** Three parked cars, each of three pieces that a brush can take. */
const CARS = ([[2.3, 10, 0.06], [-2.2, 14.2, -0.1], [2.7, 18.4, 0.2]] as const).flatMap(([side, forth, askew], car) =>
  PIECES.map((piece, i) => {
    const k = (1 - i) * 1.4;
    return block(STREET, side + k * Math.sin(askew), forth + k * Math.cos(askew), 0.88, 0.7, piece === "middle" ? 1.45 : 1, { id: `car-${car + 1}-${piece}`, turn: STREET.turn + askew, tag: "car" });
  }));

/** Rows of cars across the street, each with a gap of three metres that lies on the other side than the last one. */
export const ROWS = [25, 31.5, 38, 44.5].map((forth, i) => ({ forth, gap: i % 2 ? -2.4 : 2.4 }));
const ACROSS = ROWS.flatMap(({ forth, gap }, i) => {
  const hand = Math.sign(gap);
  const id = `row-${i + 1}`;
  return [
    block(STREET, -hand * 1.25, forth, 2.15, 0.88, 1.45, { id: `${id}-car`, tag: "car" }),
    block(STREET, -hand * 4.45, forth, 1.05, 0.9, 2.1, { id: `${id}-van`, tag: "van" }),
    block(STREET, hand * 4.7, forth, 0.8, 0.7, 1.2, { id: `${id}-crates`, tag: "crates" }),
  ];
});
/** Stands in the first gap until the fight before it is won. */
const CART = block(STREET, 2.4, 25, 1.45, 0.6, 1.5, { id: "cart", tag: "cart" });

export const FOUNTAIN = put(STREET, 0, 65);
/** Slabs of the bridge that leads out of the square, from the near one on. */
export const PAVING = [0, 1, 2, 3].map((i) => ({ id: `paving-${i + 1}`, side: -4, forth: 77.9 + i * 2 }));
/** How high the ropes run from which the buckets come down. */
export const ROPES = 5.6;
/** Paint buckets on their ropes, and how high they hang. */
export const BUCKETS = ([[-1, 71.5], [-9, 70], [1.8, 75.2], [-8.2, 75]] as const).map(([side, forth]) => ({ ...put(STREET, side, forth), y: 2.9 }));

/** Washing across the alley: half of how wide each sheet hangs. */
export const SHEETS = ([[5.5, 2.5], [9.5, 4.5], [13.2, 4.5], [17, 4.5]] as const).map(([forth, hw], i) => ({ id: `sheet-${i + 1}`, forth, hw }));

/** Dogs drawn with chalk, each on a lead that lies across the yard: `slope` metres along it for each metre across. */
export const DOGS = ([[-9.4, 18.6, 0.05, 7, 1.4, 0.8], [9.4, 22.8, -0.03, 7, 1.4, 0.95], [-9.4, 27, 0.04, 4.6, 3.6, 0.6]] as const).map(([side, forth, slope, reach, swings, pace]) => ({ side, forth, slope, reach, swings, pace, at: put(YARD, side, forth) }));
/**
 * How far across the yard a lead reaches just now: its end swings to and fro, and one passes beyond it. The first two leave
 * a gap at the wall; the last one sweeps, and opens half of the yard to whoever waits for it.
 */
export function leadEnd(dog: number, seconds: number): Spot & { side: number; forth: number } {
  const { side, forth, slope, reach, swings, pace } = DOGS[dog]!;
  const to = -Math.sign(side) * (reach + swings * Math.sin(seconds * pace + dog * 2.1));
  const on = forth + slope * (to - side);
  return { side: to, forth: on, ...put(YARD, to, on) };
}
/**
 * The child's drawing of an old man on a chair: his feet. He is drawn so long that he sits upright for whoever comes in at
 * the gate, and right of the way, where nobody covers him by walking on.
 */
export const DRAWING = put(YARD, -2.3, 5.2);
export const DRAWN = { size: 2.1, long: 2, turn: YARD.turn - 0.12 } as const;
/** The blackboard on its wheels that somebody has pushed out into the yard; the Phone stands behind it. */
export const BOARD = { side: -7.1, forth: 29, turn: YARD.turn + Math.PI - 0.47, hw: 1.45 } as const;

/** Poles of the street lamps, close to the houses. */
export const POLES = ([[CANVAS, -4.45, 22.5], [STREET, 4.95, 7], [STREET, -4.95, 15.6], [STREET, 4.95, 28.2], [STREET, -4.95, 41.2], [STREET, 4.95, 50.4], [STREET, 11.35, 57.6], [STREET, -11.35, 67], [STREET, 11.35, 76], [STREET, -6, 57]] as const).map(([frame, side, forth]) => ({ frame, side, forth }));

const TREE_BED = 1.6;
export const BENCHES = ([[STREET, -10.9, 61], [STREET, -10.9, 64], [STREET, 10.9, 67.4], [YARD, 10.4, 8], [YARD, -10.4, 25]] as const).map(([frame, side, forth]) => ({ frame, side, forth }));
export const TUBS = ([[3.7, 8.7], [-3.8, 12], [3.75, 17.9]] as const).map(([side, forth]) => ({ side, forth }));
export const HOOPS = ([[-6.6, 1.6], [-6.6, 31.6]] as const).map(([side, forth]) => ({ side, forth }));

/** Tables turned over on the terrace: cover, until a brush takes them. */
export const TABLES = ([[2.2, 4.6, 0.2], [-1.9, 7.4, -0.15], [1.7, 10.4, -0.1], [-2, 13, 0.2]] as const).map(([side, forth, askew], i) => block(TERRACE, side, forth, 0.8, 0.12, 1.15, { id: `table-${i + 1}`, turn: TERRACE.turn + askew, tag: "table" }));
export const TERRACE_LONG = 17;
/** Metres along the yard to its back wall: the terrace lies askew to it, and nothing that stands beside the terrace reaches in here. */
export const YARD_ENDS = 32.4;

export const FLOORS: readonly Floor[] = [
  box(CANVAS, 0, 1, 2.2, 3.2),
  ...STROKES.map(({ id, side, forth }) => box(CANVAS, side, forth, 1.9, 1.3, { id })),
  box(CANVAS, 0, 27, 5, 8.6, { id: "street-1" }),
  disc(put(CANVAS, 0, 36), 5, "street-1"),
  box(STREET, 0, 28, 5.5, 25.5, { id: "street-2" }),
  box(STREET, 0, 65, 12, 12),
  ...PAVING.map(({ id, side, forth }) => box(STREET, side, forth, 1.7, 1, { id })),
  disc(put(STREET, -4, 87), 2.6),
  box(ALLEY, 0, 4.5, 2.5, 4.5),
  box(ALLEY, 0, 13.5, 4.5, 5.5),
  box(ALLEY, 0, 22, 2.5, 4),
  disc(put(ALLEY, 0, 26), 2.5),
  box(YARD, 0, 16.6, 11, 15.6),
  disc(put(YARD, 0, 32.5), 3.4),
  box(TERRACE, 0, 10.2, 7, 7),
  disc(ROUND, ROUND.r, "round"),
];

/** Walls that a brush, or the white, takes out of the world. */
export const WIPED: readonly Wall[] = [
  post(CANVAS, LAMP_AT.side, LAMP_AT.forth, 0.14, 5, { id: LAMP, tag: "lamp" }),
  ...CARS, ...ACROSS, CART,
  block(STREET, 10.7, 62.4, 0.88, 2.1, 1.4, { id: "car-4", tag: "parked" }),
  post(STREET, 0, 65, 2.3, 0.75, { id: "fountain", tag: "fountain" }),
  post(STREET, 0, 65, 0.6, 2.8, { id: "fountain", tag: "fountain" }),
  block(STREET, 8.2, 72.5, 1.3, 1.1, 2.6, { id: "kiosk", tag: "kiosk" }),
  ...TABLES,
];
export const WALLS: readonly Wall[] = [
  ...WIPED,
  ...POLES.map(({ frame, side, forth }) => post(frame, side, forth, 0.12, 5, { tag: "pole", see: true })),
  // Whatever else stands about: the tree in its bed, benches, tubs, and the posts of two hoops.
  post(STREET, -9.4, 56.6, TREE_BED, 0.5, { tag: "tree" }), post(STREET, -9.4, 56.6, 0.3, 5, { tag: "tree" }),
  ...BENCHES.map(({ frame, side, forth }) => block(frame, side, forth, 0.28, 0.97, 0.5, { tag: "bench" })),
  ...TUBS.map(({ side, forth }) => post(ALLEY, side, forth, 0.45, 0.4, { tag: "tub" })),
  block(ALLEY, -3.85, 18.2, 0.5, 0.45, 0.8, { tag: "crates" }),
  ...HOOPS.map(({ side, forth }) => post(YARD, side, forth, 0.12, 3, { tag: "pole", see: true })),
  houses(CANVAS, 1, 5, 18, 33),
  houses(CANVAS, -1, 5, 18, 37),
  houses(STREET, 1, 5.5, 3.6, 53),
  houses(STREET, -1, 5.5, 1, 53),
  // The square: houses to both sides and beside the street that led in.
  houses(STREET, 1, 12, 53, 77),
  houses(STREET, -1, 12, 53, 77),
  block(STREET, 10, 51.5, 3, 1.5, 10, { tag: "house" }),
  block(STREET, -10, 51.5, 3, 1.5, 10, { tag: "house" }),
  // The alley, with the court where the washing hangs.
  houses(ALLEY, 1, 2.5, 1, 8), houses(ALLEY, -1, 2.5, 3.4, 8),
  houses(ALLEY, 1, 4.5, 8, 19), houses(ALLEY, -1, 4.5, 8, 19),
  houses(ALLEY, 1, 2.5, 19, 24.6), houses(ALLEY, -1, 2.5, 19, 25.2),
  block(ALLEY, 0, 25.2, 2.5, 0.08, 2.4, { id: "yard-gate", tag: "gate", see: true }),
  // The school yard's wall.
  ...([1, -1] as const).flatMap((hand): Wall[] => [
    // On his left the school itself stands where the wall would be.
    block(YARD, hand * 11.2, 16.6, 0.2, 15.8, hand > 0 ? 9 : 2.8, { tag: "yard" }),
    block(YARD, hand * 6.9, 0.8, 4.3, 0.2, 2.8, { tag: "yard" }),
    block(YARD, hand * 6.4, 32.4, 4.8, 0.2, 2.8, { tag: "yard" }),
  ]),
  block(YARD, BOARD.side, BOARD.forth, BOARD.hw, 0.1, 2.15, { turn: BOARD.turn, tag: "board" }),
  block(YARD, 0, 32.3, 1.6, 0.08, 2.4, { id: "far-gate", tag: "gate", see: true }),
  ...SHEETS.map(({ id, forth, hw }) => block(ALLEY, 0, forth, hw, 0.04, 2.5, { id, low: 0.5, tag: "sheet", see: true })),
  // The rim of the white, flat on the ground: nothing bumps into it. Its mover looks towards what is still there.
  ...(["white", "white-left", "white-right"] as const).map((mover, i): Wall => ({ shape: "box", x: 0, z: i ? 0 : -0.1, hw: i ? TERRACE_LONG / 2 : 12, hd: 0.1, low: 0, high: 0.05, mover, see: true, tag: "white" })),
];

/** The middle of the ground, along which the white follows; the way itself winds about it. */
export const SPINE: readonly Spot[] = [put(CANVAS, 0, -30), put(STREET, 0, 0), put(STREET, 0, 70), put(ALLEY, 0, 0), put(YARD, 0, 0), put(TERRACE, 0, 0), put(TERRACE, 0, 40)];

export const PATH: readonly Spot[] = [
  put(CANVAS, 0, 0), put(CANVAS, 0, 34), put(STREET, 0, 4), put(STREET, 0, 16), put(STREET, -0.2, 21),
  ...ROWS.map(({ forth, gap }) => put(STREET, gap, forth)),
  put(STREET, 0, 51), put(STREET, -4.4, 60), put(STREET, -4, 86), put(ALLEY, 0, 3), put(ALLEY, 0, 25.4), put(YARD, 0, 4), put(YARD, 0, 14.5),
  put(YARD, 9.6, DOGS[0]!.forth), put(YARD, -9.6, DOGS[1]!.forth), put(YARD, 5.4, DOGS[2]!.forth),
  put(YARD, 0, 32.3), put(TERRACE, 0, 3), put(TERRACE, 0, 28),
];
