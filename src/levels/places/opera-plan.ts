import type { Floor, FloorBox, FloorRing, Pose, Spot, Wall, WallBox, WallPost } from "../ground";
import type { Leap } from "../world";

/**
 * Where everything in the opera house lies. The way winds once around the stage, anticlockwise as seen from above: in at
 * the box office, up the horseshoe stair, along the balcony, down through the machinery (x below 0), over the dancing floor
 * behind the stage and up the organ's terraces (x above 0). The stage is in the middle and is seen from the balcony long
 * before he stands on it. It stays on x = 0, z = 327 to 363: the singer's scene is told in those metres.
 * In comments z grows to the north and x to the east; from above, with north up, this east lies on the LEFT.
 */

export const DEG = Math.PI / 180;
/** From a middle, so many metres towards a heading in degrees. */
export const round = (c: { x: number; z: number }, r: number, deg: number, y = 0): Spot => ({ x: c.x + Math.sin(deg * DEG) * r, y, z: c.z + Math.cos(deg * DEG) * r });

export const Y = { foyer: 0, landing: 3, balcony: 6, trap: -5, dance: 0, terraces: [0, 2.5, 5], stage: 0 } as const;
/** The court under the horseshoe stair, whose two arms begin in the south and meet again in the north. */
export const COURT = { x: 0, z: 262, r0: 6, r1: 11, mid: 8.5 } as const;
/** The balcony around the stalls. The piece between `lip` and `caught` falls when the great chandelier does. */
export const HOUSE = { x: 0, z: 320, r0: 22, r1: 31, mid: 26.5, from: 155, lip: 222, caught: 232, to: 270 } as const;
export const DECK = { x: -29, z: 341, hw: 8, hd: 11.05 } as const;
export const LIFT = { x: -30, z: 358, hw: 5.6, hd: 6, top: Y.balcony, foot: Y.trap, seconds: 21 } as const;
export const TRAP = { x: -28, z: 374.5, hw: 10, hd: 10.6 } as const;
export const RAMP = { x: -34, z: 392, hw: 3, hd: 7.05 } as const;
export const WARDROBE = { x: -30, z: 405, hw: 8, hd: 6.05 } as const;
/** The dancing floor; its middle turns. */
export const DANCE = { x: 0, z: 405, r: 16, turns: 10 } as const;
export const TERRACES = [
  { x: 33, z: 401.5, hw: 9, hd: 9.5, y: 0 },
  { x: 32, z: 375.5, hw: 10, hd: 8.55, y: 2.5 },
  { x: 32, z: 350, hw: 10, hd: 9.05, y: 5 },
] as const;
export const STAGE = { x: 0, z: 345, hw: 15, hd: 18 } as const;

const box = (x: number, z: number, hw: number, hd: number, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x, z, hw, hd, y, ...more });
const ring = (c: { x: number; z: number }, r0: number, r1: number, from: number, to: number, y: number, more: Partial<FloorRing> = {}): FloorRing => ({ shape: "ring", x: c.x, z: c.z, r0, r1, from: from * DEG, to: to * DEG, y, ...more });

export const FLOORS: readonly Floor[] = [
  // The porch and the foyer.
  box(20.5, 235, 6.6, 4, 0, { tag: "porch" }), box(0, 240, 14, 12.05, 0, { tag: "foyer" }),
  // The two arms of the stair. The court between them is only looked at: once down there, one is below the stair and lost.
  ring(COURT, COURT.r0, COURT.r1, 180, 360, 0, { rise: 3, tag: "stair" }), ring(COURT, COURT.r0, COURT.r1, 0, 180, 3, { rise: -3, tag: "stair" }),
  box(0, 276.3, 9, 4.75, 3, { tag: "landing" }), box(0, 285, 4.5, 4, 3, { rise: 3, tag: "flight" }), box(0, 290, 4.5, 1.1, 6, { tag: "sill" }),
  // The balcony, and the piece of it that falls.
  ring(HOUSE, HOUSE.r0, HOUSE.r1, HOUSE.from, HOUSE.lip, 6, { tag: "balcony" }), ring(HOUSE, HOUSE.r0, HOUSE.r1, HOUSE.caught, HOUSE.to, 6, { tag: "balcony" }),
  ring(HOUSE, HOUSE.r0, HOUSE.r1, HOUSE.lip, HOUSE.caught, 6, { id: "piece", tag: "balcony" }),
  box(-26.5, 325.1, 4.5, 5.15, 6, { tag: "balcony" }),
  // The rope deck, the lift, and the room under the stage.
  box(DECK.x, DECK.z, DECK.hw, DECK.hd, 6, { tag: "deck" }), box(0, 0, LIFT.hw, LIFT.hd, 0, { mover: "lift", tag: "lift" }),
  box(TRAP.x, TRAP.z, TRAP.hw, TRAP.hd, -5, { tag: "trap" }), box(RAMP.x, RAMP.z, RAMP.hw, RAMP.hd, -5, { rise: 5, tag: "ramp" }),
  // The wardrobe and the dancing floor.
  box(WARDROBE.x, WARDROBE.z, WARDROBE.hw, WARDROBE.hd, 0, { tag: "wardrobe" }), box(-18.5, 405, 3.6, 4, 0, { tag: "door" }),
  { shape: "ring", x: DANCE.x, z: DANCE.z, r0: DANCE.turns, r1: DANCE.r, y: 0, tag: "dance" }, { shape: "ring", x: 0, z: 0, r0: 0, r1: DANCE.turns, y: 0, mover: "revolve", tag: "revolve" },
  box(20, 405, 5, 4, 0, { tag: "door" }),
  // Three terraces before the organ, and two flights that change sides.
  ...TERRACES.map(({ x, z, hw, hd, y }) => box(x, z, hw, hd, y, { tag: "terrace" })),
  box(38, 388, 3, 4.05, 0, { turn: Math.PI, rise: 2.5, tag: "steps" }), box(26, 363, 3, 4.05, 2.5, { turn: Math.PI, rise: 2.5, tag: "steps" }),
  box(25, 336, 3, 5.05, 5, { turn: Math.PI, rise: -5, tag: "steps" }),
  // The wings, and the stage.
  box(25, 327, 3.1, 4.05, 0, { tag: "wing" }), box(18.4, 329, 3.6, 6, 0, { tag: "wing" }),
  box(STAGE.x, STAGE.z, STAGE.hw, STAGE.hd, 0, { tag: "stage" }),
];

// ---------- Walls ----------

/** What a wall is made of: whoever draws it goes by this. */
export type Made = "foyer" | "court" | "balcony" | "brick" | "shaft" | "trap" | "wardrobe" | "mirror" | "organ" | "thing" | "silk" | "flat";
interface Upright {
  low?: number;
  high: number;
  tag: Made;
}
/** A wall from one place to another. */
const run = (ax: number, az: number, bx: number, bz: number, { low = 0, high, tag }: Upright): WallBox => ({
  shape: "box", x: (ax + bx) / 2, z: (az + bz) / 2, hw: Math.hypot(bx - ax, bz - az) / 2, hd: 0.3, turn: Math.atan2(az - bz, bx - ax), low, high, tag,
});
const curve = (c: { x: number; z: number }, r: number, from: number, to: number, count: number, how: Upright): WallBox[] => Array.from({ length: count }, (_, i) => {
  const [a, b] = [0, 1].map((k) => round(c, r, from + ((to - from) * (i + k)) / count)) as [Spot, Spot];
  return run(a.x, a.z, b.x, b.z, how);
});

export const PILLARS: readonly WallPost[] = [
  ...[-8.5, 8.5].flatMap((x) => [232.5, 247.5].map((z): WallPost => ({ shape: "post", x, z, r: 0.62, low: 0, high: 8.5, tag: "foyer" }))),
];
/** Where tickets were sold: the first cover. */
export const KIOSK = { x: 0, z: 238.5, r: 1.38, high: 3.1 } as const;
/** Rails of costumes: he and the masks lose sight of one another between them. */
export const RACKS = [{ x: -33.4, z: 407.6 }, { x: -27.6, z: 407.9 }, { x: -29.4, z: 402.4 }].map((at) => ({ ...at, hw: 1.6, hd: 0.42, high: 2.15 }));
/** Painted scenery on the turning floor, in its own metres. */
export const FLATS = [30, 150, 270].map((deg, i) => ({ id: `flat-${i}`, deg, ...round({ x: 0, z: 0 }, 5.6, deg), hw: 2.3, hd: 0.16, high: 3.6, turn: deg * DEG }));
/** The great drum around which the ropes of the machinery run. */
export const CAPSTAN = { x: -24.2, z: 379.6, r: 1.7, high: 3.4 } as const;

export interface GateAt {
  id: string;
  x: number;
  y: number;
  z: number;
  hw: number;
  turn: number;
}
const radial = (id: string, deg: number): GateAt => ({ id, ...round(HOUSE, HOUSE.mid, deg, Y.balcony), hw: 4.5, turn: deg * DEG - Math.PI / 2 });
/** A curtain for every number of the programme: it falls before the way on, and is flown when the last note is over. */
export const GATES: readonly GateAt[] = [
  { id: "silk-tempo", x: 0, y: 0, z: 251.6, hw: 5, turn: 0 },
  { id: "silk-breath", x: 0, y: 3, z: 281.2, hw: 4.5, turn: 0 }, { id: "silk-duet", x: 0, y: 3, z: 281.2, hw: 4.5, turn: 0 },
  radial("silk-strings", 220.6), radial("silk-downbeat", 251.5), { id: "silk-fugue", x: -26.5, y: 6, z: 330, hw: 4.5, turn: 0 },
  { id: "silk-roll", x: -30, y: 6, z: 351.6, hw: 5.7, turn: 0 }, { id: "silk-crossbeat", x: -30, y: -5, z: 364.4, hw: 5.7, turn: 0 },
  { id: "silk-countertime", x: -34, y: -5, z: 385.4, hw: 3, turn: 0 },
  { id: "silk-mask", x: -21.8, y: 0, z: 405, hw: 4, turn: Math.PI / 2 },
  { id: "silk-unmasked", x: 15.6, y: 0, z: 405, hw: 4, turn: Math.PI / 2 }, { id: "silk-canon", x: 15.6, y: 0, z: 405, hw: 4, turn: Math.PI / 2 },
  { id: "silk-pipes", x: 38, y: 0, z: 392.2, hw: 3, turn: 0 }, { id: "silk-fortissimo", x: 26, y: 2.5, z: 367.2, hw: 3, turn: 0 },
  { id: "silk-tutti", x: 25, y: 5, z: 341.2, hw: 3, turn: 0 }, { id: "silk-silent-scream", x: 15.3, y: 0, z: 331, hw: 4, turn: Math.PI / 2 },
];
/** Falls shut behind him once the lift goes down. */
export const LIFT_GATE = "lift-gate";

const FOYER = { high: 8.5, tag: "foyer" } as const;
const COURTS = { high: 10, tag: "court" } as const;
const BOXES = { low: 6, high: 13, tag: "balcony" } as const;
const BRICK = { low: 6, high: 14, tag: "brick" } as const;
const TRAPS = { low: -5, high: 0.6, tag: "trap" } as const;
const DRESS = { high: 4.6, tag: "wardrobe" } as const;
const GLASS = { high: 7.5, tag: "mirror" } as const;

export const WALLS: readonly Wall[] = [
  // The porch, the foyer and the court.
  run(27.3, 230.7, 14, 230.7, FOYER), run(27.3, 239.3, 14, 239.3, FOYER), run(27.4, 239, 27.4, 231, FOYER),
  run(14.3, 230.7, 14.3, 227.7, FOYER), run(14.3, 252, 14.3, 239.3, FOYER), run(14, 227.7, -14, 227.7, FOYER), run(-14.3, 228, -14.3, 252, FOYER),
  run(-14, 252.4, -5.3, 252.4, FOYER), run(5.3, 252.4, 14, 252.4, FOYER),
  ...curve(COURT, 11.3, 211, 323, 6, COURTS), ...curve(COURT, 11.3, 37, 149, 6, COURTS),
  run(-9.3, 271, -9.3, 281.3, COURTS), run(9.3, 281.3, 9.3, 271, COURTS), run(-9.3, 281.4, -4.8, 281.4, COURTS), run(4.8, 281.4, 9.3, 281.4, COURTS),
  run(-4.8, 281.4, -4.8, 288.8, COURTS), run(4.8, 288.8, 4.8, 281.4, COURTS),
  // The outer wall of the balcony, open where the flight comes in, and its two ends.
  ...curve(HOUSE, 31.3, 189, 270, 9, BOXES), ...curve(HOUSE, 31.3, 155, 171, 2, BOXES), run(-31.3, 320, -31.3, 330, BOXES),
  // The rope deck and the shaft.
  run(-37.3, 330, -37.3, 352, BRICK), run(-37.3, 329.8, -31.3, 329.8, BRICK), run(-20.7, 352, -20.7, 330, { ...BRICK, high: 7.1 }),
  run(-37.3, 352.4, -35.9, 352.4, BRICK), run(-24.1, 352.4, -20.7, 352.4, BRICK),
  run(-35.9, 352.2, -35.9, 364.2, { low: -5, high: 12, tag: "shaft" }), run(-24.1, 364.2, -24.1, 352.2, { low: -5, high: 12, tag: "shaft" }),
  run(-24.1, 351.7, -35.9, 351.7, { low: -5, high: 5.6, tag: "shaft" }), run(-35.9, 364.6, -24.1, 364.6, { low: -1.2, high: 12, tag: "shaft" }),
  { id: LIFT_GATE, shape: "box", x: -30, z: 351.8, hw: 5.7, hd: 0.14, low: 6, high: 10, see: true, tag: "shaft" },
  // The room under the stage, and the way out of it.
  run(-38.3, 364, -38.3, 385.4, TRAPS), run(-17.7, 385.4, -17.7, 364, TRAPS), run(-24.1, 363.7, -17.7, 363.7, TRAPS), run(-38.3, 363.7, -35.9, 363.7, TRAPS),
  run(-30.7, 385.4, -17.7, 385.4, TRAPS), run(-38.3, 385.4, -37.3, 385.4, TRAPS),
  run(-37.3, 385.4, -37.3, 398.8, { ...TRAPS, high: 4.6 }), run(-30.7, 398.8, -30.7, 385.4, { ...TRAPS, high: 4.6 }),
  // The wardrobe.
  run(-38.3, 398.7, -38.3, 411.4, DRESS), run(-38.3, 411.4, -21.7, 411.4, DRESS), run(-30.7, 398.7, -21.7, 398.7, DRESS), run(-38.3, 398.7, -37.3, 398.7, DRESS),
  run(-21.7, 411.4, -21.7, 409.3, DRESS), run(-21.7, 400.7, -21.7, 398.7, DRESS), run(-21.7, 409.3, -15.8, 409.3, DRESS), run(-15.8, 400.7, -21.7, 400.7, DRESS),
  // Mirrors all around the dancing floor.
  ...curve(DANCE, 16.3, -75, 75, 10, GLASS), ...curve(DANCE, 16.3, 105, 255, 10, GLASS), run(15.8, 409.3, 24, 409.3, GLASS), run(24, 400.7, 15.8, 400.7, GLASS),
  // The organ stands along the whole east side, and the terraces step up before it.
  run(42.3, 411.3, 42.3, 340.7, { high: 11, tag: "organ" }), run(24, 411.3, 42.3, 411.3, { high: 7, tag: "organ" }), run(23.7, 409.3, 23.7, 411.3, { high: 7, tag: "organ" }), run(23.7, 391.7, 23.7, 400.7, { high: 7, tag: "organ" }),
  run(42.3, 340.6, 28.3, 340.6, { low: 5, high: 10, tag: "organ" }), run(28.3, 340.6, 28.3, 322.7, { high: 8, tag: "organ" }), run(28.3, 322.7, 14.8, 322.7, { high: 8, tag: "organ" }), run(14.7, 322.7, 14.7, 326.9, { high: 8, tag: "organ" }), run(22.1, 335.4, 14.8, 335.4, { high: 9, tag: "thing" }),
  // What stands about.
  ...PILLARS, { shape: "post", x: KIOSK.x, z: KIOSK.z, r: KIOSK.r, low: 0, high: KIOSK.high, tag: "thing" },
  ...RACKS.map(({ x, z, hw, hd, high }): WallBox => ({ shape: "box", x, z, hw, hd, low: 0, high, tag: "thing" })),
  { shape: "post", x: CAPSTAN.x, z: CAPSTAN.z, r: CAPSTAN.r, low: -5, high: -5 + CAPSTAN.high, tag: "thing" },
  ...FLATS.map(({ id, x, z, hw, hd, high, turn }): WallBox => ({ id, mover: "revolve", shape: "box", x, z, hw, hd, turn, low: 0, high, tag: "flat" })),
  ...GATES.map(({ id, x, y, z, hw, turn }): WallBox => ({ id, shape: "box", x, z, hw, hd: 0.12, turn, low: y, high: y + 6, tag: "silk" })),
];
/** Not there at first. */
export const OFF: readonly string[] = [...GATES.map(({ id }) => id), LIFT_GATE, "gap", ...FLATS.map(({ id }) => id)];
export const MOVERS: Readonly<Record<string, Pose>> = { lift: { x: LIFT.x, y: LIFT.top, z: LIFT.z, turn: 0 }, revolve: { x: DANCE.x, y: 0, z: DANCE.z, turn: 0 } };

// ---------- The way ----------

const arc = (c: { x: number; z: number }, r: number, from: number, to: number, count: number, y0: number, y1 = y0): Spot[] =>
  Array.from({ length: count + 1 }, (_, i) => round(c, r, from + ((to - from) * i) / count, y0 + ((y1 - y0) * i) / count));
const way: Spot[] = [];
const marks: Record<string, number> = {};
let come = 0;
function go(name: string | null, ...spots: Spot[]): void {
  for (const [i, spot] of spots.entries()) {
    const last = way.at(-1);
    if (last) come += Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z);
    way.push(spot);
    if (i === 0 && name) marks[name] = come;
  }
}
const on = (x: number, y: number, z: number): Spot => ({ x, y, z });
go("start", on(25, 0, 235));
go("foyer", on(13, 0, 235), on(4.5, 0, 235.5), on(3.2, 0, 243));
go("stair", ...arc(COURT, COURT.mid, 180, 360, 14, 0, 3));
go("landing", on(0, 3, 272.5));
go("flight", on(0, 3, 281));
go("balcony", on(0, 6, 289));
go("ring", ...arc(HOUSE, HOUSE.mid, 180, HOUSE.lip, 5, 6));
go("caught", ...arc(HOUSE, HOUSE.mid, HOUSE.caught, 251, 3, 6));
go("bend", ...arc(HOUSE, HOUSE.mid, 253, 270, 3, 6));
go("deck", on(-26.5, 6, 331), on(-29, 6, 341));
go("lift", on(-30, 6, 352));
go("ride", on(-30, 6, 358), on(-30, -5, 358));
go("trap", on(-30, -5, 365), on(-29, -5, 374), on(-34, -5, 382), on(-34, -5, 385));
go("wardrobe", on(-34, 0, 399), on(-33.4, 0, 404.9), on(-22, 0, 405));
go("dance", on(-16, 0, 405), on(16, 0, 405));
go("terrace", on(24, 0, 405), on(33, 0, 402), on(38, 0, 394), on(38, 0, 392), on(38, 2.5, 384));
go("second", on(37, 2.5, 380), on(27, 2.5, 372), on(26, 2.5, 367), on(26, 5, 359));
go("third", on(28, 5, 355), on(34, 5, 349), on(25, 5, 342.5));
go("down", on(25, 5, 341), on(25, 0, 331));
go("wings", on(24.4, 0, 329), on(18, 0, 330.6));
go("stage", on(13, 0, 331.2), on(4, 0, 332.6), on(0, 0, 338), on(0, 0, 350));
export const PATH: readonly Spot[] = way;
/** Metres along the way at which each place begins. */
export const S = marks as Readonly<Record<"start" | "foyer" | "stair" | "landing" | "flight" | "balcony" | "ring" | "caught" | "bend" | "deck" | "lift" | "ride" | "trap" | "wardrobe" | "dance" | "terrace" | "second" | "third" | "down" | "wings" | "stage", number>>;

export const LEAPS: readonly Leap[] = [{ id: "gap", from: round(HOUSE, HOUSE.mid, HOUSE.lip - 0.8, 6), to: round(HOUSE, HOUSE.mid, HOUSE.caught + 1.6, 6), wide: 4, lasts: 0.8, high: 1.2 }];

// ---------- What moves ----------

/** Sacks of sand on their ropes: they swing across the rope deck, one after another. */
export const SACKS = [335.4, 340.6, 345.8].map((z, i) => ({ x: -29, z, pivot: 16.4, long: 9.2, swing: 0.56, period: 4.4, phase: i * 2.1, r: 0.62, damage: 10, foes: 32 }));
/** The thunder machine: iron balls that roll through the room under the stage in two troughs, one after the other. */
export const THUNDER = { lanes: [370.4, 376.8], from: -37.4, to: -18.6, speed: 5.2, period: 8, warn: 1.1, r: 0.62, damage: 14, foes: 42 } as const;

/** The great chandelier: where it hangs over the stalls, how big it is, and where it comes to lie. */
export const CROWN = { x: -12.5, y: 9, z: 307, scale: 2.2, lies: { x: -13.6, y: -1.7, z: 306.2 }, falls: 0.75 } as const;

/** What hangs on an amber knot, and falls on whoever stands under it once the knot is shot. */
export interface Hung {
  id: string;
  beat: string;
  what: "candles" | "weight";
  x: number;
  y: number;
  z: number;
  /** How high above the floor it hangs, and how high above that its knot. */
  up: number;
  knot: number;
  r: number;
  points: number;
}
export const HUNG: readonly Hung[] = [
  { id: "foyer", beat: "tempo", what: "candles", x: -6, y: 0, z: 240, up: 3.3, knot: 2.45, r: 2.7, points: 70 },
  { id: "landing", beat: "duet", what: "candles", x: 0, y: 3, z: 277, up: 3.3, knot: 2.45, r: 2.7, points: 70 },
  { id: "trap", beat: "countertime", what: "weight", x: -32, y: -5, z: 373.6, up: 4.3, knot: 1.35, r: 2.6, points: 90 },
  { id: "second", beat: "fortissimo", what: "weight", x: 31, y: 2.5, z: 375, up: 4.8, knot: 1.35, r: 2.8, points: 110 },
  { id: "third", beat: "tutti", what: "candles", x: 32, y: 5, z: 350.5, up: 3.5, knot: 2.45, r: 3, points: 130 },
];
/** Pipes that breathe across the terraces, by terrace. */
export const MOUTHS = TERRACES.map(({ z, hd }) => [-0.66, -0.22, 0.22, 0.66].map((k) => z + k * hd));
