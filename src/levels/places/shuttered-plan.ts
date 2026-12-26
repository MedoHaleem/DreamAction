import { type Floor, type FloorBox, type Leap, type Pose, type Spot, type Wall, type WallBox } from "../world";

/**
 * Where everything lies in the Shuttered House. One square shaft with cut corners runs through all of it, and the way
 * winds down around that shaft twice: x and z are metres from the front door's axis, y is 0 at the top gallery. The
 * pictures and the rules both read this file; nothing here moves by itself (`shuttered-rules.ts`).
 */

/** The floors, from the top gallery down to the cistern. */
export const Y = { top: 0, paper: -4.2, ward: -9.6, catwalk: -7.6, flue: -15.4, court: -22, cistern: -26.2 } as const;
/** The shaft: its middle, half its width, how much of each corner is cut off, and how far up and down it goes. */
export const SHAFT = { x: 0, z: 24, half: 11, cut: 3.5, high: 7 } as const;
const [NORTH, SOUTH] = [SHAFT.z + SHAFT.half, SHAFT.z - SHAFT.half];
/** Metres of room above a floor. */
export const ROOM = 4.4;
/** Where the ramps begin and end, along z, and how far out they reach. */
export const RAMP = { from: 16.5, to: 31.5, out: 15.5 } as const;

const box = (x0: number, x1: number, z0: number, z1: number): { shape: "box"; x: number; z: number; hw: number; hd: number } => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 });
const floor = (x0: number, x1: number, z0: number, z1: number, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ ...box(x0, x1, z0, z1), y, ...more });
/** A ramp that falls from `high` to `low` while it runs along z from `from` to `to`. */
const ramp = (x0: number, x1: number, from: number, to: number, high: number, low: number, more: Partial<FloorBox> = {}): FloorBox => ({
  ...box(x0, x1, Math.min(from, to), Math.max(from, to)), y: high, rise: low - high, ...(to < from && { turn: Math.PI }), ...more,
});
/** The floor that fills a corner of the shaft: a box at 45 degrees behind the cut. */
const corner = (sx: 1 | -1, sz: 1 | -1, y: number): FloorBox => {
  const deep = SHAFT.cut / Math.SQRT2;
  const at = SHAFT.half - SHAFT.cut / 2 + deep / 2 / Math.SQRT2;
  return { shape: "box", x: SHAFT.x + sx * at, z: SHAFT.z + sz * at, hw: deep, hd: deep / 2, turn: (Math.PI / 4) * sx * sz, y };
};

/** The third of the ways across the flue walk that is not there: from, to. */
export const GAPS = [{ from: -6.8, to: -3.2 }, { from: 2.6, to: 6.2 }] as const;
const RIM = { z0: NORTH, z1: NORTH + 3.4 } as const;
export const LIFT = { x: 0, z: 17.5, half: 4.5, seconds: 18 } as const;
export const GRATE = { hw: 1.9, z0: 24, z1: 32 } as const;
export const CISTERN = { x0: -12, x1: 12, z0: 35.5, z1: 59.5, high: 6.6 } as const;
/** The bed, as it stands on the grate, and where what slept under it gets up. */
export const BED: Spot & { heading: number } = { x: 0, y: Y.court, z: 28.2, heading: Math.PI };
export const UNDER: Spot & { heading: number } = { x: 0, y: Y.cistern, z: 50.5, heading: Math.PI };
/** The glass in the floor through which he sees the bed once more. */
export const OCULUS = { x: 7.2, z: 15.2, r: 1.2 } as const;

export const floors: readonly Floor[] = [
  // 1. The vestibule, in an S, and the top gallery.
  floor(1, 5, -7, 1.5, Y.top), floor(-3, 5, 1.5, 5, Y.top), floor(-RAMP.out, 5, 5, SOUTH, Y.top), floor(-RAMP.out, -11, SOUTH, RAMP.from, Y.top), corner(-1, -1, Y.top),
  ramp(-RAMP.out, -11, RAMP.from, RAMP.to, Y.top, Y.paper),
  // 2. The wallpaper gallery.
  floor(-RAMP.out, -11, RAMP.to, NORTH, Y.paper), corner(-1, 1, Y.paper), floor(-RAMP.out, RAMP.out, NORTH, 43.5, Y.paper), corner(1, 1, Y.paper), floor(11, RAMP.out, RAMP.to, NORTH, Y.paper),
  ramp(11, RAMP.out, RAMP.to, RAMP.from, Y.paper, Y.ward),
  // 3. The curtain ward, and the matron's catwalk above it.
  floor(11, RAMP.out, SOUTH, RAMP.from, Y.ward), corner(1, -1, Y.ward), floor(-RAMP.out, RAMP.out, 4.5, SOUTH, Y.ward), corner(-1, -1, Y.ward), floor(-RAMP.out, -11, SOUTH, RAMP.from, Y.ward),
  floor(-10, 9.4, 4.5, 6.3, Y.catwalk, { open: true, tag: "catwalk" }),
  ramp(-RAMP.out, -11, RAMP.from, RAMP.to, Y.ward, Y.flue),
  // 4. The flue walk: the broken rim, and the hall with the three flues.
  floor(-RAMP.out, -11, RAMP.to, RIM.z1, Y.flue), corner(-1, 1, Y.flue),
  floor(-11, GAPS[0].from, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }), floor(GAPS[0].to, GAPS[1].from, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }), floor(GAPS[1].to, 19.5, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }),
  corner(1, 1, Y.flue), floor(11, 19.5, SOUTH, NORTH, Y.flue),
  // 5. The linen passage, the bay with the glass, and the lift.
  floor(4.7, RAMP.out, 4, SOUTH, Y.flue), floor(4.7, 9.7, SOUTH, 17, Y.flue, { tag: "bay" }), floor(-LIFT.half, 4.7, 7.5, SOUTH, Y.flue),
  { ...floor(-LIFT.half, LIFT.half, -LIFT.half, LIFT.half, 0), mover: "lift", tag: "lift" },
  // 6. The courtyard around the grate, the spillway under it, and the cistern.
  floor(-11, 11, SOUTH, GRATE.z0, Y.court), floor(-11, -GRATE.hw, GRATE.z0, NORTH, Y.court), floor(GRATE.hw, 11, GRATE.z0, NORTH, Y.court), floor(-GRATE.hw, GRATE.hw, GRATE.z1, NORTH, Y.court),
  floor(-GRATE.hw, GRATE.hw, GRATE.z0, GRATE.z1, Y.court, { id: "grate" }),
  ramp(-GRATE.hw, GRATE.hw, GRATE.z0, CISTERN.z0, Y.court, Y.cistern, { tag: "chute" }),
  floor(CISTERN.x0, CISTERN.x1, CISTERN.z0, CISTERN.z1, Y.cistern, { tag: "water" }),
];

// ---------- What stands in the way ----------

const wall = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, more: Partial<WallBox> = {}): WallBox => ({ ...box(x0, x1, z0, z1), low, high, ...more });
/** A pier of brick at 45 degrees: cover, and a bank for the Mirror. */
const pier = (x: number, z: number, y: number, high: number, tag = "pier", half = 0.6): WallBox => ({ shape: "box", x, z, hw: half, hd: half, turn: Math.PI / 4, low: y, high: y + high, tag });
/** One wall for a stretch of a floor's edge, half a metre thick, outside of it. */
const T = 0.5;

/** The two brick piers of the wallpaper gallery, the carts, the breasts of the chimneys, the piers of the cistern. */
export const PIERS: readonly WallBox[] = [
  pier(-7.9, 39.2, Y.paper, ROOM), pier(1.2, 38.4, Y.paper, ROOM),
  pier(13.7, 20.8, Y.flue, ROOM, "breast", 0.7), pier(13.7, 27.2, Y.flue, ROOM, "breast", 0.7),
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => pier(sx * 5.6, 47.5 + sz * 4.8, Y.cistern, CISTERN.high, "bank", 0.8))),
];
/** Linen carts, 1.10 m: one shoots over them. */
export const CARTS: readonly WallBox[] = ([[-6, 7.4, Y.top, 0.2], [6.4, 10.4, Y.ward, -0.15], [-4.8, 9.6, Y.ward, 0.25], [12.4, 40.4, Y.paper, 0.9], [2, 9.9, Y.flue, 1.45]] as const)
  .map(([x, z, y, turn]) => ({ shape: "box", x, z, hw: 0.75, hd: 0.42, turn, low: y, high: y + 1.1, tag: "cart" }));
/** The cots of the ward, under the catwalk: one shoots over them. */
export const COTS: readonly WallBox[] = [7.2, 3.8, -3.6, -7].map((x) => ({ ...box(x - 0.46, x + 0.46, 4.55, 6.45), low: Y.ward, high: Y.ward + 0.62, tag: "cot" }));
/** Round curbs of stone in the courtyard, 1.15 m high, behind which the bed's breath does not reach. */
export const CURBS: readonly Wall[] = [[-6.4, 27.4], [6.4, 27.4], [-4.4, 32.4], [4.4, 32.4]].map(([x, z]) => ({ shape: "post", x: x!, z: z!, r: 0.85, low: Y.court, high: Y.court + 1.15, tag: "curb" }));
/** Lamps under glass: they stay lit, and beside them no ash comes down. */
export const HOODS: readonly Spot[] = [{ x: 10.4, y: Y.ward, z: 5.2 }, { x: 3.4, y: Y.ward, z: 12.2 }, { x: -4.4, y: Y.ward, z: 12.2 }, { x: -11.6, y: Y.ward, z: 5.2 }];
/** Thin iron columns in front of the galleries. */
export const COLUMNS: readonly Wall[] = [
  ...[-7.5, -1.5, 4.5].map((x) => ({ x, z: SOUTH, y: Y.top })), ...[-6, 0, 6].map((x) => ({ x, z: NORTH, y: Y.paper })), ...[-6, 0, 6].map((x) => ({ x, z: SOUTH, y: Y.ward })),
].map(({ x, z, y }) => ({ shape: "post", x, z, r: 0.11, low: y, high: y + ROOM, see: true, tag: "column" }));

/** The screens of the wallpaper gallery: the middle of their rails, how far they glide to each side, and how large they are. */
export const SCREENS = { z: 41.3, at: [-3.4, 4.2, 9.4], glide: 1.6, hw: 0.8, hd: 0.09, high: 1.95 } as const;
export const GATES = {
  "gate-1": wall(-RAMP.out, -11, RAMP.from - 0.15, RAMP.from + 0.15, Y.top, Y.top + ROOM, { id: "gate-1", see: true, tag: "gate" }),
  "fire-gate": wall(11, RAMP.out, RAMP.to + 0.35, RAMP.to + 0.65, Y.paper, Y.paper + ROOM, { id: "fire-gate", see: true, tag: "gate" }),
  "gate-3": wall(-RAMP.out, -11, RAMP.from - 0.15, RAMP.from + 0.15, Y.ward, Y.ward + ROOM, { id: "gate-3", see: true, tag: "gate" }),
  "gate-4": wall(11, 19.5, SOUTH - 0.15, SOUTH + 0.15, Y.flue, Y.flue + ROOM, { id: "gate-4", see: true, tag: "gate" }),
  curtain: wall(-11, 11, 22.55, 22.75, Y.court, Y.court + 5.4, { id: "curtain", tag: "curtain" }),
} as const satisfies Record<string, WallBox>;

/** A cut corner of the shaft, as a wall. */
const cutWall = (sx: 1 | -1, sz: 1 | -1, low: number, high: number): WallBox => {
  const at = SHAFT.half - SHAFT.cut / 2 + T / 2 / Math.SQRT2;
  return { shape: "box", x: SHAFT.x + sx * at, z: SHAFT.z + sz * at, hw: SHAFT.cut / Math.SQRT2 + 0.2, hd: T / 2, turn: (Math.PI / 4) * sx * sz, low, high, tag: "band" };
};
const ROOF = SHAFT.high;
/** Between the rooms the shaft is a wall of brick. `bands` says where, for the pictures as well. */
export interface Band {
  side: "south" | "north";
  /** Along the side, and up. */
  from: number;
  to: number;
  low: number;
  high: number;
}
export const BANDS: readonly Band[] = [
  { side: "south", from: -11, to: 5, low: Y.top + ROOM, high: ROOF }, { side: "south", from: 5, to: 11, low: Y.ward + ROOM, high: ROOF }, { side: "south", from: -11, to: 5, low: Y.ward + ROOM, high: Y.top - 0.05 },
  { side: "south", from: -11, to: 11, low: Y.flue + ROOM, high: Y.ward - 0.05 }, { side: "south", from: -11, to: -LIFT.half, low: Y.court, high: Y.flue + ROOM }, { side: "south", from: 9.7, to: 11, low: Y.flue, high: Y.flue + ROOM },
  { side: "south", from: -LIFT.half, to: 11, low: Y.court, high: Y.flue - 0.05 },
  { side: "north", from: -11, to: 11, low: Y.paper + ROOM, high: ROOF }, { side: "north", from: -11, to: 11, low: Y.flue + ROOM, high: Y.paper - 0.05 }, { side: "north", from: -11, to: 11, low: Y.court, high: Y.flue - 0.05 },
];
const bandWalls = BANDS.map(({ side, from, to, low, high }) => (side === "south" ? wall(from, to, SOUTH - T, SOUTH, low, high, { tag: "band" }) : wall(from, to, NORTH, NORTH + T, low, high, { tag: "band" })));

export const walls: readonly Wall[] = [
  // The vestibule.
  wall(1 - T, 1, -7, 1.5, Y.top, ROOM), wall(5, 5 + T, -7, SOUTH, Y.top, ROOM), wall(1 - T, 5 + T, -7 - T, -7, Y.top, ROOM), wall(-3 - T, 1, 1.5 - T, 1.5, Y.top, ROOM), wall(-3 - T, -3, 1.5, 5, Y.top, ROOM),
  wall(-RAMP.out, -3, 5 - T, 5, Y.top, ROOM), wall(1.2, 5, 4.8, 5.2, Y.top, ROOM),
  // The outer walls: west and east through all the ramps, then room by room.
  wall(-RAMP.out - T, -RAMP.out, 4, 44, Y.flue, ROOM + 1), wall(RAMP.out, RAMP.out + T, 4, 44, Y.flue + ROOM, ROOM + 1),
  wall(-RAMP.out, RAMP.out, 43.5, 43.5 + T, Y.paper, Y.paper + ROOM),
  wall(-RAMP.out, RAMP.out, 4.5 - T, 4.5, Y.ward, Y.ward + ROOM),
  wall(-RAMP.out, 19.5, RIM.z1, RIM.z1 + T, Y.flue, Y.flue + ROOM), wall(19.5, 19.5 + T, SOUTH, RIM.z1 + T, Y.flue, Y.flue + ROOM), wall(RAMP.out, 19.5, SOUTH - T, SOUTH, Y.flue, Y.flue + ROOM),
  // The linen passage, which bends twice so that nobody sees through it.
  wall(RAMP.out, RAMP.out + T, 4, SOUTH, Y.flue, Y.flue + ROOM), wall(4.7, RAMP.out, 4 - T, 4, Y.flue, Y.flue + ROOM), wall(4.7 - T, 4.7, 4, 7.5, Y.flue, Y.flue + ROOM), wall(9.9, 10.5, 7, SOUTH, Y.flue, Y.flue + ROOM),
  wall(-LIFT.half, 4.7, 7.5 - T, 7.5, Y.flue, Y.flue + ROOM), wall(-LIFT.half - T, -LIFT.half, 7.5, SOUTH, Y.flue, Y.flue + ROOM), wall(4.2, 4.7, 11.6, SOUTH, Y.flue, Y.flue + ROOM),
  // The cut corners where no floor fills them, and the bands between the rooms.
  cutWall(1, -1, Y.ward + ROOM, ROOF), cutWall(1, 1, Y.paper + ROOM, ROOF), cutWall(-1, 1, Y.paper + ROOM, ROOF), cutWall(-1, -1, Y.top + ROOM, ROOF),
  cutWall(-1, -1, Y.court, Y.ward - 0.05), cutWall(1, -1, Y.court, Y.flue - 0.05), cutWall(1, -1, Y.flue + ROOM, Y.ward - 0.05), cutWall(-1, 1, Y.court, Y.flue - 0.05), cutWall(1, 1, Y.court, Y.flue - 0.05),
  ...bandWalls,
  // Around the courtyard, and down the spillway.
  wall(-11 - T, -11, SOUTH, NORTH, Y.court, Y.flue - 0.6, { tag: "band" }), wall(11, 11 + T, SOUTH, NORTH, Y.court, Y.flue - 0.05, { tag: "band" }),
  ...[-1, 1].map((side) => wall(side < 0 ? -GRATE.hw - 0.25 : GRATE.hw, side < 0 ? -GRATE.hw : GRATE.hw + 0.25, GRATE.z0 + 0.4, CISTERN.z0, Y.cistern - 0.2, Y.court + 0.5, { id: "kerb", see: true, tag: "kerb" })),
  // The cistern.
  wall(CISTERN.x0 - T, CISTERN.x0, CISTERN.z0, CISTERN.z1, Y.cistern, Y.cistern + CISTERN.high), wall(CISTERN.x1, CISTERN.x1 + T, CISTERN.z0, CISTERN.z1, Y.cistern, Y.cistern + CISTERN.high),
  wall(CISTERN.x0, CISTERN.x1, CISTERN.z1, CISTERN.z1 + T, Y.cistern, Y.cistern + CISTERN.high),
  wall(CISTERN.x0, -GRATE.hw, CISTERN.z0 - T, CISTERN.z0, Y.cistern, Y.court - 0.1), wall(GRATE.hw, CISTERN.x1, CISTERN.z0 - T, CISTERN.z0, Y.cistern, Y.court - 0.1),
  wall(-GRATE.hw, GRATE.hw, CISTERN.z0 - 0.2, CISTERN.z0, Y.cistern, Y.court - 0.4, { id: "cistern-door", see: true, tag: "gate" }),
  // Nobody steps back on to the landing once the lift has gone, and nobody off it.
  wall(-LIFT.half, LIFT.half, SOUTH - 0.12, SOUTH, Y.flue, Y.flue + 2.4, { id: "lift-gate", see: true, tag: "gate" }),
  ...Object.values(GATES), ...PIERS, ...CARTS, ...COTS, ...CURBS, ...COLUMNS,
  ...HOODS.map(({ x, y, z }): Wall => ({ shape: "post", x, z, r: 0.14, low: y, high: y + 2.1, see: true, tag: "hood" })),
  ...SCREENS.at.map((_, i): WallBox => ({ shape: "box", x: 0, z: 0, hw: SCREENS.hw, hd: SCREENS.hd, low: 0, high: SCREENS.high, mover: `screen-${i}`, tag: "screen" })),
];
/** Not there at first. */
export const off: readonly string[] = ["kerb", "cistern-door", "lift-gate"];

export const movers: Readonly<Record<string, Pose>> = {
  lift: { x: LIFT.x, y: Y.flue, z: LIFT.z, turn: 0 },
  ...Object.fromEntries(SCREENS.at.map((x, i) => [`screen-${i}`, { x: x - SCREENS.glide, y: Y.paper, z: SCREENS.z, turn: 0 }])),
};
export const rides: Readonly<Record<string, readonly Spot[]>> = { lift: [{ x: LIFT.x, y: Y.flue, z: LIFT.z }, { x: LIFT.x, y: Y.court, z: LIFT.z }] };

// ---------- What there is to shoot at ----------

/** The two weights that hold the transoms and with them the fire gate, behind the gliding screens. */
export const WEIGHTS: readonly Spot[] = [{ x: -4.5, y: Y.paper + 1.35, z: 43.1 }, { x: 5.3, y: Y.paper + 1.35, z: 43.1 }];
/** The flues of the hall. `x` is the mouth in the wall, the wheel hangs beside it; `into` is the way the draught goes. */
export const FLUES = [17.4, 24, 30.6].map((z) => ({ mouth: { x: 19.1, y: Y.flue, z }, wheel: { x: 19.15, y: Y.flue + 1.75, z: z + 1.35 } }));
/** What closes the courtyard: three layers of nailed cloth, and the iron bar behind them. */
export const SEAL: Spot = { x: 0, y: Y.court + 1.55, z: 22.3 };
/** The dampers in the walls of the courtyard. */
export const DAMPERS = ([[-1, 25.6], [1, 25.6], [-1, 30.6], [1, 30.6]] as const).map(([side, z]) => ({ side, mouth: { x: side * 10.7, y: Y.court, z }, wheel: { x: side * 10.65, y: Y.court + 1.8, z: z + (z < 28 ? -1.2 : 1.2) * 0.9 } }));

// ---------- Where the breath hurts ----------

/** Where soot comes out of the flues as the house breathes out: boxes on the floor, each for its part. */
export const ASH = [
  { part: 2, x: 7, y: Y.ward, z: 8.75, hw: 1.3, hd: 4.2, to: 1 }, { part: 2, x: -0.6, y: Y.ward, z: 8.75, hw: 1.3, hd: 4.2, to: 1 }, { part: 2, x: -8.2, y: Y.ward, z: 8.75, hw: 1.3, hd: 4.2, to: 1 },
  { part: 3, x: -9, y: Y.flue, z: 36.7, hw: 1.7, hd: 1.7, to: -1 }, { part: 3, x: -0.3, y: Y.flue, z: 36.7, hw: 1.7, hd: 1.7, to: -1 }, { part: 3, x: 8.2, y: Y.flue, z: 36.7, hw: 1.7, hd: 1.7, to: -1 },
] as const;

export const leaps: readonly Leap[] = [
  ...GAPS.map(({ from, to }): Leap => ({ from: { x: from - 0.35, y: Y.flue, z: 36.7 }, to: { x: to + 0.45, y: Y.flue, z: 36.7 }, wide: 1.7 })),
  // Up to the matron's catwalk, for whoever wants the star.
  { id: "up", from: { x: 13.2, y: Y.ward, z: 5.4 }, to: { x: 9, y: Y.catwalk, z: 5.4 }, wide: 0.7, lasts: 0.85, high: 1.6 },
];

// ---------- The way through ----------

const path: Spot[] = [];
const marks: Record<string, number> = {};
let s = 0;
const go = (y: number, ...spots: readonly (readonly [number, number])[]): void => {
  for (const [x, z] of spots) {
    const last = path.at(-1);
    if (last) s += Math.hypot(x - last.x, y - last.y, z - last.z);
    path.push({ x, y, z });
  }
};
const mark = (name: string): void => void (marks[name] = Math.round(s * 10) / 10);

go(Y.top, [3, -5.5], [3, 2.6], [-1, 3.6], [-1, 9.6]);
mark("rail");
go(Y.top, [-6.5, 10.6]);
mark("chart");
go(Y.top, [-11.8, 13.4], [-12.6, RAMP.from]);
go(Y.paper, [-12.6, RAMP.to]);
mark("paper");
go(Y.paper, [-11, 36.4]);
mark("peeling");
go(Y.paper, [-3.5, 39.2]);
mark("screens");
go(Y.paper, [5, 39.2], [11.4, 36]);
go(Y.paper, [12.8, RAMP.to]);
go(Y.ward, [12.8, RAMP.from]);
mark("ward");
go(Y.ward, [11.6, 13], [9.4, 9.4]);
mark("lamps");
go(Y.ward, [-3.6, 9]);
mark("unlatched");
go(Y.ward, [-10.4, 9.8], [-12.4, 13], [-12.8, RAMP.from]);
go(Y.flue, [-12.8, RAMP.to]);
mark("flue");
go(Y.flue, [-11.6, 35.6], [-9.6, 36.7]);
mark("ledge");
go(Y.flue, [8.6, 36.7]);
mark("over");
go(Y.flue, [12.6, 34.6]);
mark("trap");
go(Y.flue, [14.9, 31], [16.4, 24], [14.9, 17], [13.2, SOUTH]);
mark("linen");
go(Y.flue, [12.6, 7.6], [9.4, 5.6], [7.2, 8.4], [7.2, 14.4], [6.6, 10.6], [4.4, 9.8], [0, 10.4]);
mark("landing");
go(Y.flue, [0, 14.6]);
mark("lift");
go(Y.flue, [0, 17.5]);
go(Y.court, [0, 17.5]);
mark("sunk");
go(Y.court, [0, 20.6]);
mark("cloth");
go(Y.court, [0, 23.4]);
mark("yard");
go(Y.court, [0, GRATE.z0]);
go(Y.cistern, [0, CISTERN.z0]);
mark("cistern");
go(Y.cistern, [0, 39]);
mark("under");
go(Y.cistern, [0, 47.5]);

export const way: readonly Spot[] = path;
export const S = marks as Readonly<Record<"rail" | "chart" | "paper" | "peeling" | "screens" | "ward" | "lamps" | "unlatched" | "flue" | "ledge" | "over" | "trap" | "linen" | "landing" | "lift" | "sunk" | "cloth" | "yard" | "cistern" | "under", number>>;
export const LONG = s;
