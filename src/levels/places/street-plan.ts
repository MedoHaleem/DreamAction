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
export const frameAt = (from: Frame, side: number, forth: number, turn: number): Frame => {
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

export const box = (frame: Frame, side: number, forth: number, hw: number, hd: number, more: Partial<FloorBox> = {}): FloorBox => {
  const { x, z } = put(frame, side, forth);
  return { shape: "box", x, z, hw, hd, turn: frame.turn, y: 0, ...more };
};
/** A slope that begins at `from` metres along a stretch and ends at `to`; it rises by `rise` from `y`. */
export const ramp = (frame: Frame, side: number, hw: number, from: number, to: number, y: number, rise: number, more: Partial<FloorBox> = {}): FloorBox => box(frame, side, (from + to) / 2, hw, (to - from) / 2, { y, rise, ...more });
export const disc = (at: Spot, r: number, id?: string): Floor => ({ shape: "ring", x: at.x, z: at.z, r0: 0, r1: r, y: 0, ...(id && { id }) });
export const block = (frame: Frame, side: number, forth: number, hw: number, hd: number, high: number, more: Partial<WallBox> = {}): WallBox => {
  const { x, z } = put(frame, side, forth);
  return { shape: "box", x, z, hw, hd, turn: frame.turn, low: 0, high, ...more };
};
export const post = (frame: Frame, side: number, forth: number, r: number, high: number, more: Partial<WallPost> = {}): WallPost => {
  const { x, z } = put(frame, side, forth);
  return { shape: "post", x, z, r, low: 0, high, ...more };
};
/** Houses on one side of a stretch, `edge` metres from its middle. */
export const houses = (frame: Frame, hand: 1 | -1, edge: number, from: number, to: number, high = 10, deep = 1.5): WallBox => block(frame, hand * (edge + deep), (from + to) / 2, deep, (to - from) / 2, high, { tag: "house" });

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
/** The fountain stands in a basin: its floor lies so deep, `flat` metres to each side of it, and slopes lead down from `edge` on every side. */
export const BASIN = { deep: 1.4, flat: 4.2, edge: 7.6 } as const;
/** How high the ground of the square lies at so many metres to the side of the fountain and along from it. */
export const basinAt = (side: number, along: number): number => {
  const far = Math.max(Math.abs(side), Math.abs(along));
  return -BASIN.deep * Math.min(1, Math.max(0, (BASIN.edge - far) / (BASIN.edge - BASIN.flat)));
};
function basin(): Floor[] {
  const { deep, flat, edge } = BASIN;
  const [middle, half] = [(edge + flat) / 2, (edge - flat) / 2];
  const turned = (turn: number): Frame => ({ ...FOUNTAIN, turn: STREET.turn + turn });
  return [
    box(STREET, 0, 65, flat + 0.05, flat + 0.05, { y: -deep }),
    // Four slopes as wide as the whole basin: where two of them meet, the higher one counts, and that makes the hips.
    ...[0, 1, 2, 3].map((i) => box(turned((i * Math.PI) / 2), 0, middle, edge, half, { y: -deep, rise: deep })),
    ...([1, -1] as const).flatMap((hand) => [box(STREET, hand * (12 + edge) / 2, 65, (12 - edge) / 2, 12), box(STREET, 0, 65 + hand * (12 + edge) / 2, edge + 0.05, (12 - edge) / 2)]),
  ];
}

/** Slabs of the bridge that leads out of the square, from the near one on. */
export const PAVING = [0, 1, 2, 3].map((i) => ({ id: `paving-${i + 1}`, side: -4, forth: 77.9 + i * 2 }));
/** How high the ropes run from which the buckets come down. */
export const ROPES = 5.6;
/** Paint buckets on their ropes, and how high they hang. */
export const BUCKETS = ([[-1, 71.5], [-9, 70], [1.8, 75.2], [-8.2, 75]] as const).map(([side, forth]) => ({ ...put(STREET, side, forth), y: 2.9 }));

/** The last three buckets hang over the round square, and each holds ground enough to stand on for a while. */
export const PAILS = [0.55, 0.55 + (Math.PI * 2) / 3, 0.55 - (Math.PI * 2) / 3].map((angle) => ({ ...put(TERRACE, Math.sin(angle) * 7.2, 28 + Math.cos(angle) * 7.2), y: 3 }));
export const ISLAND = { r: 3.5, lasts: 12, spreads: 0.35, dries: 3 } as const;

/** The laundry stair, on his left behind the washing: metres to the side and along the alley, and how high it leads. From its top one drops back into the court. */
export const STAIR = { inner: 5, outer: 8, from: 11, to: 15.6, ends: 18.8, high: 1.8, drop: 4.4 } as const;
/** Walls that stand slantwise in the corners behind the washing: what bounces off a wall comes round behind a sheet. */
export const SLANTS = ([[-3.85, 18.3, -1], [-3.85, 8.7, 1]] as const).map(([side, forth, way]) => ({ side, forth, turn: ALLEY.turn + (way * Math.PI) / 4, hw: 1, hd: 0.12, high: 2.6 }));
/** The stoop beside the school door is only drawn: piece by piece the chalk goes on ahead of him, up, along and down again. */
export const STOOP = { high: 1.4, inner: 6.4, outer: 11 } as const;
export const STEPS = ([[8, 11, 3.6, 5.6, 0, 0.7], [8, 11, 5.6, 7.6, 0.7, 0.7], [6.4, 11, 7.6, 12.4, 1.4, 0], [6.4, 9.4, 12.4, 14.4, 1.4, -0.7], [6.4, 9.4, 14.4, 16.4, 0.7, -0.7]] as const).map(([a, b, from, to, y, rise], i) => ({ id: `stoop-${i + 1}`, a, b, from, to, y, rise }));
/** A low fence across the yard: whoever wants to see the dogs has to go over the stoop. */
export const FENCE = { forth: 14.2, from: -11, to: 6.35, high: 1 } as const;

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
export const BENCHES = ([[STREET, -10.9, 61], [STREET, -10.9, 64], [STREET, 10.9, 67.4], [YARD, -10.4, 8.4], [YARD, -10.4, 25]] as const).map(([frame, side, forth]) => ({ frame, side, forth }));
/** Crates on the other side of the court. */
export const PILE = { side: -3.85, forth: 14.7 } as const;
export const TUBS = ([[3.65, 12.2], [-3.8, 12], [3.7, 16.4]] as const).map(([side, forth]) => ({ side, forth }));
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
  ...basin(),
  ...PAVING.map(({ id, side, forth }) => box(STREET, side, forth, 1.7, 1, { id })),
  disc(put(STREET, -4, 87), 2.6),
  box(ALLEY, 0, 4.5, 2.5, 4.5),
  box(ALLEY, 0, 13.5, 4.5, 5.5),
  box(ALLEY, 0, 22, 2.5, 4),
  // The laundry stair: in at the near corner of the court, up along the houses, and down with a jump.
  box(ALLEY, (STAIR.drop + STAIR.outer) / 2, (8.2 + STAIR.from) / 2, (STAIR.outer - STAIR.drop) / 2, (STAIR.from - 8.2) / 2 + 0.03),
  ramp(ALLEY, (STAIR.inner + STAIR.outer) / 2, (STAIR.outer - STAIR.inner) / 2, STAIR.from, STAIR.to, 0, STAIR.high),
  box(ALLEY, (STAIR.drop + STAIR.outer) / 2, (STAIR.to + STAIR.ends) / 2, (STAIR.outer - STAIR.drop) / 2, (STAIR.ends - STAIR.to) / 2 + 0.03, { y: STAIR.high, open: true }),
  disc(put(ALLEY, 0, 26), 2.5),
  // The yard, but for the place where the stoop will stand.
  box(YARD, -2.3, 16.6, 8.7, 15.6), box(YARD, 8.7, 2.3, 2.35, 1.35), box(YARD, 8.7, 24.25, 2.35, 7.95), box(YARD, 10.2, 14.4, 0.8, 2.05), box(YARD, 7.2, 5.6, 0.85, 2.05),
  ...STEPS.map(({ id, a, b, from, to, y, rise }) => ramp(YARD, (a + b) / 2, (b - a) / 2, from - 0.02, to + 0.02, y, rise, { id })),
  disc(put(YARD, 0, 32.5), 3.4),
  box(TERRACE, 0, 10.2, 7, 7),
  disc(ROUND, ROUND.r, "round"),
];

/** Walls that a brush, or the white, takes out of the world. */
export const WIPED: readonly Wall[] = [
  post(CANVAS, LAMP_AT.side, LAMP_AT.forth, 0.14, 5, { id: LAMP, tag: "lamp" }),
  ...CARS, ...ACROSS, CART,
  block(STREET, 10.7, 62.4, 0.88, 2.1, 1.4, { id: "car-4", tag: "parked" }),
  post(STREET, 0, 65, 2.3, 0.75 - BASIN.deep, { id: "fountain", tag: "fountain", low: -BASIN.deep }),
  post(STREET, 0, 65, 0.6, 2.8 - BASIN.deep, { id: "fountain", tag: "fountain", low: -BASIN.deep }),
  block(STREET, 9.1, 72.9, 1.3, 1.1, 2.6, { id: "kiosk", tag: "kiosk" }),
  ...TABLES,
];
export const WALLS: readonly Wall[] = [
  ...WIPED,
  ...POLES.map(({ frame, side, forth }) => post(frame, side, forth, 0.12, 5, { tag: "pole", see: true })),
  // Whatever else stands about: the tree in its bed, benches, tubs, and the posts of two hoops.
  post(STREET, -9.4, 56.6, TREE_BED, 0.5, { tag: "tree" }), post(STREET, -9.4, 56.6, 0.3, 5, { tag: "tree" }),
  ...BENCHES.map(({ frame, side, forth }) => block(frame, side, forth, 0.28, 0.97, 0.5, { tag: "bench" })),
  ...TUBS.map(({ side, forth }) => post(ALLEY, side, forth, 0.45, 0.4, { tag: "tub" })),
  block(ALLEY, PILE.side, PILE.forth, 0.5, 0.45, 0.8, { tag: "crates" }),
  ...SLANTS.map(({ side, forth, turn, hw, hd, high }) => block(ALLEY, side, forth, hw, hd, high, { turn, tag: "slant" })),
  // Beside the stair a wall that grows with it, and what carries its landing.
  block(ALLEY, STAIR.inner - 0.3, 12.3, 0.18, 1.2, 1, { tag: "stair" }), block(ALLEY, STAIR.inner - 0.3, 14.5, 0.18, 1.1, 1.7, { tag: "stair" }),
  block(ALLEY, (STAIR.drop + STAIR.outer) / 2, (STAIR.to + STAIR.ends) / 2, (STAIR.outer - STAIR.drop) / 2, (STAIR.ends - STAIR.to) / 2, STAIR.high - 0.1, { tag: "stair" }),
  block(ALLEY, 6.75, 7.65, 1.35, 0.5, 10, { tag: "house" }), block(ALLEY, 6.75, 19.35, 1.35, 0.5, 10, { tag: "house" }),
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
  houses(ALLEY, 1, STAIR.outer, 8, 19), houses(ALLEY, -1, 4.5, 8, 19),
  houses(ALLEY, 1, 2.5, 19, 24.6), houses(ALLEY, -1, 2.5, 19, 25.2),
  block(ALLEY, 0, 25.2, 2.5, 0.08, 2.4, { id: "yard-gate", tag: "gate", see: true }),
  // The school yard's wall.
  ...([1, -1] as const).flatMap((hand): Wall[] => [
    // On his left the school itself stands where the wall would be.
    block(YARD, hand * 11.2, 16.6, 0.2, 15.8, hand > 0 ? 9 : 2.8, { tag: "yard" }),
    block(YARD, hand * 6.9, 0.8, 4.3, 0.2, 2.8, { tag: "yard" }),
    block(YARD, hand * 6.4, 32.4, 4.8, 0.2, 2.8, { tag: "yard" }),
  ]),
  block(YARD, (FENCE.from + FENCE.to) / 2, FENCE.forth, (FENCE.to - FENCE.from) / 2, 0.12, FENCE.high, { tag: "fence" }),
  // What the landing of the stoop stands on; it comes with it.
  block(YARD, 8.7, 10, 2.3, 2.4, STOOP.high - 0.1, { id: STEPS[2]!.id, tag: "stoop" }),
  block(YARD, BOARD.side, BOARD.forth, BOARD.hw, 0.1, 2.15, { turn: BOARD.turn, tag: "board" }),
  block(YARD, 0, 32.3, 1.6, 0.08, 2.4, { id: "far-gate", tag: "gate", see: true }),
  ...SHEETS.map(({ id, forth, hw }) => block(ALLEY, 0, forth, hw, 0.04, 2.5, { id, low: 0.5, tag: "sheet", see: true })),
  // The rim of the white, flat on the ground: nothing bumps into it. Its mover looks towards what is still there.
  ...(["white", "white-left", "white-right"] as const).map((mover, i): Wall => ({ shape: "box", x: 0, z: i ? 0 : -0.1, hw: i ? TERRACE_LONG / 2 : 12, hd: 0.1, low: 0, high: 0.05, mover, see: true, tag: "white" })),
];

/** The middle of the ground, along which the white follows; the way itself winds about it. */
export const SPINE: readonly Spot[] = [put(CANVAS, 0, -30), put(STREET, 0, 0), put(STREET, 0, 70), put(ALLEY, 0, 0), put(YARD, 0, 0), put(TERRACE, 0, 0), put(TERRACE, 0, 40)];

const up = (at: Spot, y: number): Spot => ({ ...at, y });
export const PATH: readonly Spot[] = [
  put(CANVAS, 0, 0), put(CANVAS, 0, 34), put(STREET, 0, 4), put(STREET, 0, 16), put(STREET, -0.2, 21),
  ...ROWS.map(({ forth, gap }) => put(STREET, gap, forth)),
  put(STREET, 0, 51), put(STREET, -2.6, 57.4), up(put(STREET, -3.6, 60.8), -BASIN.deep), up(put(STREET, -3.9, 69.2), -BASIN.deep), put(STREET, -4, 72.7), put(STREET, -4, 86), put(ALLEY, 0, 3), put(ALLEY, 0, 25.4), put(YARD, 0, 2.2), put(YARD, 9.5, 3), up(put(YARD, 9.5, 7.7), STOOP.high), up(put(YARD, 7.9, 10), STOOP.high), up(put(YARD, 7.9, 12.3), STOOP.high), put(YARD, 7.9, 16.6),
  put(YARD, 9.6, DOGS[0]!.forth), put(YARD, -9.6, DOGS[1]!.forth), put(YARD, 5.4, DOGS[2]!.forth),
  put(YARD, 0, 32.3), put(TERRACE, 0, 3), put(TERRACE, 0, 28),
];
