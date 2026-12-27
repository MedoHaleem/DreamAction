import type { Floor, Leap, Pose, Spot, Wall, WallBox } from "../world";
import { AISLE, box, CISTERN, corner, floor, FOUNDRY_X, GRATE, NORTH, pier, RAMP, ramp, rampX, ROOM, SHAFT, SOUTH, type Stretch, T, wall, Y } from "./shuttered-base";
import { attic } from "./shuttered-attic";
import { bath } from "./shuttered-bath";
import { bells } from "./shuttered-bells";
import { lung } from "./shuttered-lung";
import { corridor } from "./shuttered-corridor";
import { furniture } from "./shuttered-furniture";
import { keys } from "./shuttered-keys";
import { laundry, WINDOW } from "./shuttered-laundry";
import { letting } from "./shuttered-letting";

export { CISTERN, FOUNDRY_X, GRATE, NORTH, RAMP, ROOM, SHAFT, SOUTH, Y } from "./shuttered-base";
export { LONG, S, way } from "./shuttered-way";

/** What is laid out in files of its own, night by night. */
const STRETCHES: readonly Stretch[] = [corridor, attic, laundry, letting, keys, bath, lung, bells];

/**
 * Where everything lies in the expanded ×4 Shuttered House. One central octagonal shaft runs through every floor,
 * and the route descends through six distinct chapters across eleven elevations: x and z are metres from the shaft's
 * centre axis, y is 0 at the top gallery. Both the geometry builders and `shuttered-rules.ts` read this file.
 */

/** The three 3.6 m breaks across the North Ash Rim. */
export const GAPS = [
  { from: -9.8, to: -6.2 },
  { from: -1.8, to: 1.8 },
  { from: 6.2, to: 9.8 },
] as const;
export const RIM = { z0: NORTH, z1: NORTH + 5.6 } as const;
export const LIFT = { x: 0, z: 26, half: 6, seconds: 28 } as const;
/** The Kept Bed standing on the grate, and where What Slept Under rises in the cistern. */
export const BED: Spot & { heading: number } = { x: 0, y: Y.court, z: 40.5, heading: Math.PI };
export const UNDER: Spot & { heading: number } = { x: 0, y: Y.cistern, z: 78, heading: Math.PI };
/** The 3.6 m glass oculus projecting into the shaft SE bay beside the lift. */
export const OCULUS = { x: 10.5, z: 22, r: 1.8 } as const;

export const floors: readonly Floor[] = [
  // ---------- Part 0: Top gallery (Vestibule, East Parlour, Portrait Rotunda, West Shutter Cloister) ----------
  floor(2, 8, -26, -8, Y.top), // Entry Vestibule
  floor(-4, 28, -8, 2, Y.top), // South vestibule cross-hall into East Parlour
  floor(16, 30, 2, 20, Y.top), // East Parlour
  floor(-16, 16, 10, SOUTH, Y.top), // Portrait Rotunda overlooking shaft
  floor(-3.5, 16, 2, 10, Y.top), // South bay of the Rotunda, where the chandelier has come down
  floor(-42, -16, 2, 26, Y.top), // West Shutter Cloister & Ramp 1 approach
  corner(-1, -1, Y.top),
  // West Ramp 1: Y.top -> Y.paper
  ramp(-RAMP.out, -16, RAMP.from, RAMP.to, Y.top, Y.paper),

  // ---------- Part 1: Wallpaper level (NW Optician's, North Gallery, Dressmaker's, NE Banquet Pantry) ----------
  corner(-1, 1, Y.paper),
  floor(-44, -16, 48, 76, Y.paper), // NW Optician's Parlour
  floor(-16, 24, NORTH, 66.5, Y.paper), // North Wallpaper Gallery (screens & weights)
  corner(1, 1, Y.paper),
  floor(24, 44, 52, 76, Y.paper), // Dressmaker's Workroom
  floor(24, 42, 36, 52, Y.paper), // NE Banquet Pantry
  floor(16, 24, RAMP.to, NORTH, Y.paper), // East gallery landing to Ramp 2
  // East Ramp 2: Y.paper -> Y.ward
  ramp(16, RAMP.out, RAMP.to, RAMP.from, Y.paper, Y.ward),

  // ---------- Part 2: Curtain Ward (East Conservatory, Grand Ward, Catwalk, West Nursery) ----------
  floor(16, RAMP.out, SOUTH, RAMP.from, Y.ward), // East gallery exit
  corner(1, -1, Y.ward),
  floor(24, 44, 4, 26, Y.ward), // East Specimen Conservatory
  floor(-24, 24, 2, SOUTH, Y.ward), // Grand Curtain Ward
  corner(-1, -1, Y.ward),
  floor(-46, -24, 2, 26, Y.ward), // West Rocking Nursery
  floor(-RAMP.out, -16, SOUTH, RAMP.from, Y.ward), // West landing to Ramp 3
  floor(-14, 13.4, 2.2, 4.4, Y.catwalk, { open: true, tag: "catwalk" }), // Matron's Catwalk
  // West Ramp 3: Y.ward -> Y.flue
  ramp(-RAMP.out, -16, RAMP.from, RAMP.to, Y.ward, Y.flue),

  // ---------- Part 3: Flue walk (Broken Ash Rim, Sunken Wax Chapel, Great Flue Foundry) ----------
  floor(-RAMP.out, -16, RAMP.to, RIM.z1, Y.flue),
  corner(-1, 1, Y.flue),
  floor(-16, GAPS[0].from, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }),
  floor(GAPS[0].to, GAPS[1].from, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }),
  floor(GAPS[1].to, GAPS[2].from, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }),
  floor(GAPS[2].to, 28, RIM.z0, RIM.z1, Y.flue, { tag: "rim" }),
  floor(16, 28, RIM.z1, 58, Y.flue), // East rim landing to Chapel Entry Ramp
  // Chapel Entry Ramp: Y.flue -> Y.chapel
  ramp(16, 26, 58, 68, Y.flue, Y.chapel),
  // Sunken Wax Chapel Nave
  floor(-18, 40, 68, 94, Y.chapel),
  // Chapel-to-Foundry Ramp: Y.chapel -> Y.foundry (non-overlapping XZ from entry ramp)
  ramp(28, 38, 68, 56, Y.chapel, Y.foundry),
  // Great Flue Foundry
  floor(16, FOUNDRY_X, 16, 56, Y.foundry),
  // Foundry-to-Linen Ramp: Y.foundry -> Y.linen
  ramp(16, 26, 16, 4, Y.foundry, Y.linen),

  // ---------- Part 4: Quiet Linen Vault, Oculus Bay, Dry Well Court & Lift ----------
  floor(4, 26, -8, 8, Y.linen), // Quiet Linen Vault
  floor(6.5, 15.0, 8, 25, Y.linen, { tag: "bay" }), // Glass Oculus Bay beside shaft SE
  // Linen-to-Well Ramp (westward along x): Y.linen -> Y.well
  rampX(4, -12, -2, 6, Y.linen, Y.well),
  floor(-28, -12, -12, 20, Y.well), // Sunken Dry Well Courtyard
  floor(-12, 4, 6, 8, Y.well), // Transition north of Linen-to-Well ramp
  floor(-12, 6, 8, SOUTH, Y.well), // Lift Waiting Landing
  { ...floor(-LIFT.half, LIFT.half, -LIFT.half, LIFT.half, 0), mover: "lift", tag: "lift" },

  // ---------- Part 5: Great Courtyard, Grate, Spillway Chute & Flooded Sub-Cistern ----------
  floor(-16, 16, SOUTH, GRATE.z0, Y.court),
  floor(-16, -GRATE.hw, GRATE.z0, NORTH, Y.court),
  floor(GRATE.hw, 16, GRATE.z0, NORTH, Y.court),
  floor(-GRATE.hw, GRATE.hw, GRATE.z1, NORTH, Y.court, { id: "grate" }),
  floor(-GRATE.hw, GRATE.hw, GRATE.z0, GRATE.z1, Y.court, { id: "grate" }),
  ramp(-GRATE.hw, GRATE.hw, GRATE.z0, CISTERN.z0, Y.court, Y.cistern, { tag: "chute" }),
  floor(CISTERN.x0, CISTERN.x1, CISTERN.z0, CISTERN.z1, Y.cistern, { tag: "water" }),
  ...STRETCHES.flatMap((one) => one.floors),
];

// ---------- What stands in the way ----------

/** Brick piers in Optician's Parlour (3), Gallery flanks (2), Wax Chapel (4), Foundry chimney breasts (3), and Cistern banks (6). */
export const PIERS: readonly WallBox[] = [
  pier(-26, 62, Y.paper, ROOM), pier(-33, 62, Y.paper, ROOM), pier(-29.5, 69, Y.paper, ROOM),
  pier(-13, 57, Y.paper, ROOM), pier(13, 57, Y.paper, ROOM),
  pier(-6, 75, Y.chapel, ROOM, "pier", 0.75), pier(6, 75, Y.chapel, ROOM, "pier", 0.75),
  pier(-6, 84, Y.chapel, ROOM, "pier", 0.75), pier(6, 84, Y.chapel, ROOM, "pier", 0.75),
  pier(31, 24, Y.foundry, ROOM, "breast", 0.75), pier(31, 34, Y.foundry, ROOM, "breast", 0.75), pier(31, 44, Y.foundry, ROOM, "breast", 0.75),
  ...[68, 76, 84].flatMap((z) => [-9, 9].map((x) => pier(x, z, Y.cistern, CISTERN.high, "bank", 0.9))),
];

/** Linen carts (1.10 m tall — players can shoot over them). */
export const CARTS: readonly WallBox[] = (
  [
    [-8, 13.5, Y.top, 0.2],
    [22, 10, Y.top, -0.3],
    [-25, 9.4, Y.top, 0.15],
    [32, 42, Y.paper, -0.25],
    [10, 17.0, Y.ward, -0.15],
    [-9.5, 12.5, Y.ward, 0.25],
    [18, 0, Y.linen, 0.5],
  ] as const
).map(([x, z, y, turn]) => ({ shape: "box", x, z, hw: 0.75, hd: 0.42, turn, low: y, high: y + 1.1, tag: "cart" }));

/** Eight ward cots tucked beneath the Matron's Catwalk. */
export const COTS: readonly WallBox[] = [-12.5, -9, -5.5, -2, 2, 5.5, 9, 12.5].map((x) => ({
  ...box(x - 0.46, x + 0.46, 2.55, 4.45),
  low: Y.ward,
  high: Y.ward + 0.62,
  tag: "cot",
}));

/** Six cylindrical stone curbs in the Great Courtyard (1.15 m tall, blocking the bed's breath). */
export const CURBS: readonly Wall[] = (
  [
    [-10.5, 35.5],
    [10.5, 35.5],
    [-9.5, 40.5],
    [9.5, 40.5],
    [-8.5, 47.0],
    [8.5, 47.0],
  ] as const
).map(([x, z]) => ({ shape: "post", x, z, r: 0.9, low: Y.court, high: Y.court + 1.15, tag: "curb" }));

/** Six glass-bell hooded lamps across the Curtain Ward and West Nursery. */
export const HOODS: readonly Spot[] = [
  { x: 14.5, y: Y.ward, z: 6.5 },
  { x: 5.5, y: Y.ward, z: 16.0 },
  { x: -3.0, y: Y.ward, z: 16.0 },
  { x: -11.5, y: Y.ward, z: 6.5 },
  { x: -31.0, y: Y.ward, z: 8.5 },
  { x: -36.5, y: Y.ward, z: 18.5 },
];

/** Thin iron columns along the shaft galleries. */
export const COLUMNS: readonly Wall[] = [
  ...[-12, -6, 6, 12].map((x) => ({ x, z: SOUTH, y: Y.top })),
  ...[-11, -5.5, 0, 5.5, 11].map((x) => ({ x, z: NORTH, y: Y.paper })),
  ...[-11, -5.5, 0, 5.5, 11].map((x) => ({ x, z: SOUTH, y: Y.ward })),
].map(({ x, z, y }) => ({ shape: "post", x, z, r: 0.12, low: y, high: y + ROOM, see: true, tag: "column" }));

/** Three gliding iron screens in the North Wallpaper Gallery. */
export const SCREENS = { z: 63.0, at: [-9.0, 0.0, 9.0], glide: 2.0, hw: 1.0, hd: 0.1, high: 2.0 } as const;

export const GATES = {
  "gate-1": wall(-RAMP.out, -16, RAMP.from - 0.15, RAMP.from + 0.15, Y.top, Y.top + ROOM, { id: "gate-1", see: true, tag: "gate" }),
  "fire-gate": wall(16, RAMP.out, RAMP.to + 0.2, RAMP.to + 0.5, Y.paper, Y.paper + ROOM, { id: "fire-gate", see: true, tag: "gate" }),
  "gate-3": wall(-RAMP.out, -16, RAMP.from - 0.15, RAMP.from + 0.15, Y.ward, Y.ward + ROOM, { id: "gate-3", see: true, tag: "gate" }),
  "gate-4": wall(16, 26, 16 - 0.15, 16 + 0.15, Y.foundry, Y.foundry + ROOM, { id: "gate-4", see: true, tag: "gate" }),
  // Behind him, for as long as the foundry has to do with him.
  "ramp-gate": wall(28, 38, 59.85, 60.15, Y.foundry + 1, Y.foundry + 1 + ROOM, { id: "ramp-gate", see: true, tag: "gate" }),
  curtain: wall(-16, 16, 33.7, 34.0, Y.court, Y.court + 5.4, { id: "curtain", tag: "curtain" }),
} as const satisfies Record<string, WallBox>;

/** A cut corner of the octagonal shaft, as a wall. */
const cutWall = (sx: 1 | -1, sz: 1 | -1, low: number, high: number): WallBox => {
  const at = SHAFT.half - SHAFT.cut / 2 + T / 2 / Math.SQRT2;
  return {
    shape: "box",
    x: SHAFT.x + sx * at,
    z: SHAFT.z + sz * at,
    hw: SHAFT.cut / Math.SQRT2 + 0.25,
    hd: T / 2,
    turn: (Math.PI / 4) * sx * sz,
    low,
    high,
    tag: "band",
  };
};
const ROOF = SHAFT.high;

export interface Band {
  side: "south" | "north";
  from: number;
  to: number;
  low: number;
  high: number;
}
export const BANDS: readonly Band[] = [
  // South shaft wall (z = SOUTH = 20)
  { side: "south", from: -16, to: 16, low: Y.top + ROOM, high: ROOF },
  // Between the ward and the top gallery, with the window of the mangle room in it.
  { side: "south", from: -16, to: WINDOW.x0, low: Y.ward + ROOM, high: Y.top - 0.05 },
  { side: "south", from: WINDOW.x0, to: WINDOW.x1, low: Y.ward + ROOM, high: Y.paper - 0.05 },
  { side: "south", from: WINDOW.x0, to: WINDOW.x1, low: Y.paper + ROOM, high: Y.top - 0.05 },
  { side: "south", from: WINDOW.x1, to: 16, low: Y.ward + ROOM, high: Y.top - 0.05 },
  // Below Curtain Ward down to Courtyard, leaving Lift (x:-6..6, Y.well..Y.well+ROOM) and Oculus bay (x:6.5..15, Y.linen..Y.linen+ROOM) open
  { side: "south", from: -16, to: -LIFT.half, low: Y.court, high: Y.ward - 0.05 },
  { side: "south", from: -LIFT.half, to: LIFT.half, low: Y.court, high: Y.well - 0.05 },
  { side: "south", from: -LIFT.half, to: LIFT.half, low: Y.well + ROOM, high: Y.ward - 0.05 },
  { side: "south", from: LIFT.half, to: 6.5, low: Y.court, high: Y.ward - 0.05 },
  { side: "south", from: 6.5, to: 15.0, low: Y.court, high: Y.linen - 0.05 },
  { side: "south", from: 6.5, to: 15.0, low: Y.linen + ROOM, high: Y.ward - 0.05 },
  { side: "south", from: 15.0, to: 16, low: Y.court, high: Y.ward - 0.05 },
  // North shaft wall (z = NORTH = 52)
  { side: "north", from: -16, to: 16, low: Y.paper + ROOM, high: ROOF },
  // Between them the north gallery of the second night, from which one looks down at the bed.
  { side: "north", from: -16, to: -11, low: Y.flue + ROOM, high: Y.paper - 0.05 },
  { side: "north", from: 11, to: 16, low: Y.flue + ROOM, high: Y.paper - 0.05 },
  { side: "north", from: -11, to: 11, low: Y.flue + ROOM, high: Y.ward - 0.05 },
  { side: "north", from: -11, to: 11, low: Y.ward + ROOM, high: Y.paper - 0.05 },
  // And the bars of the third, right over it.
  { side: "north", from: -16, to: -12, low: Y.court, high: Y.flue - 0.05 },
  { side: "north", from: 12, to: 16, low: Y.court, high: Y.flue - 0.05 },
  { side: "north", from: -12, to: 12, low: Y.court, high: Y.well - 0.05 },
  { side: "north", from: -12, to: 12, low: Y.well + ROOM, high: Y.flue - 0.05 },
];
const bandWalls = BANDS.map(({ side, from, to, low, high }) =>
  side === "south" ? wall(from, to, SOUTH - T, SOUTH, low, high, { tag: "band" }) : wall(from, to, NORTH, NORTH + T, low, high, { tag: "band" }),
);

export const walls: readonly Wall[] = [
  // ---------- Part 0 outer walls (Y.top) ----------
  wall(2 - T, 2, -26, -8, Y.top, Y.top + ROOM),
  wall(8, 8 + T, -26, -8, Y.top, Y.top + ROOM),
  wall(2 - T, 8 + T, -26 - T, -26, Y.top, Y.top + ROOM),
  wall(-4 - T, -4, -8, 2, Y.top, Y.top + ROOM),
  wall(-4, 2, -8 - T, -8, Y.top, Y.top + ROOM),
  wall(8, 28 + T, -8 - T, -8, Y.top, Y.top + ROOM),
  wall(28, 28 + T, -8, 2, Y.top, Y.top + ROOM),
  wall(28, 30 + T, 2 - T, 2, Y.top, Y.top + ROOM),
  wall(30, 30 + T, 2, 20 + T, Y.top, Y.top + ROOM),
  wall(16, 30, 20, 20 + T, Y.top, Y.top + ROOM),
  wall(-4, 16, 2 - T, 2, Y.top, Y.top + ROOM),
  wall(-16, -4, 10 - T, 10, Y.top, Y.top + ROOM),
  wall(-4, -4 + T, 2, 10, Y.top, Y.top + ROOM),
  // With the door of the back stair, and that of the corridor.
  wall(-42, -30, 2 - T, 2, Y.top, Y.top + ROOM),
  wall(-26, -16, 2 - T, 2, Y.top, Y.top + ROOM),
  wall(-42 - T, -42, 2, 20, Y.top, Y.top + ROOM),
  wall(-42 - T, -42, 24, 26, Y.top, Y.top + ROOM),
  wall(-42, -RAMP.out, 26, 26 + T, Y.top, Y.top + ROOM),
  // West Ramp 1 outer walls
  wall(-RAMP.out - T, -RAMP.out, RAMP.from, RAMP.to, Y.paper, Y.top + ROOM),
  wall(-16, -16 + T, RAMP.from, RAMP.to, Y.paper, Y.top + ROOM),

  // ---------- Part 1 outer walls (Y.paper) ----------
  wall(-44 - T, -44, 48, 76, Y.paper, Y.paper + ROOM),
  wall(-44, -RAMP.out, 48 - T, 48, Y.paper, Y.paper + ROOM),
  wall(-44, -16, 76, 76 + T, Y.paper, Y.paper + ROOM),
  wall(-16 - T, -16, 66.5, 76, Y.paper, Y.paper + ROOM),
  wall(-16, 24, 66.5, 66.5 + T, Y.paper, Y.paper + ROOM),
  wall(24 - T, 24, 66.5, 76, Y.paper, Y.paper + ROOM),
  wall(24, 44, 76, 76 + T, Y.paper, Y.paper + ROOM),
  wall(44, 44 + T, 52, 76, Y.paper, Y.paper + ROOM),
  wall(42, 44, 52 - T, 52, Y.paper, Y.paper + ROOM),
  // With the door of the rooms to let, and that of the linen chute.
  wall(42, 42 + T, 36, 44, Y.paper, Y.paper + ROOM),
  wall(42, 42 + T, 48, 52, Y.paper, Y.paper + ROOM),
  wall(24, 31, 36 - T, 36, Y.paper, Y.paper + ROOM),
  wall(35, 42, 36 - T, 36, Y.paper, Y.paper + ROOM),
  wall(24 - T, 24, 36, 48, Y.paper, Y.paper + ROOM), // separates Banquet Pantry from East Ramp 2
  // East Ramp 2 outer walls
  wall(RAMP.out, RAMP.out + T, RAMP.from, 36, Y.ward, Y.paper + ROOM),
  wall(RAMP.out, RAMP.out + T, 36, RAMP.to, Y.ward, Y.paper - 0.1),
  wall(16 - T, 16, RAMP.from, RAMP.to, Y.ward, Y.paper + ROOM),

  // ---------- Part 2 outer walls (Y.ward) ----------
  wall(24, 44, 26, 26 + T, Y.ward, Y.ward + ROOM),
  // With the doors of the second night: to the palm house, back from the listening gallery, and north and south out of the nursery.
  wall(44, 44 + T, 4, 12, Y.ward, Y.ward + ROOM),
  wall(44, 44 + T, 16, 26, Y.ward, Y.ward + ROOM),
  wall(24, 29, 4 - T, 4, Y.ward, Y.ward + ROOM),
  wall(33, 44, 4 - T, 4, Y.ward, Y.ward + ROOM),
  wall(24 - T, 24, 2, 4, Y.ward, Y.ward + ROOM),
  wall(-24, 24, 2 - T, 2, Y.ward, Y.ward + ROOM),
  wall(-46, -36, 2 - T, 2, Y.ward, Y.ward + ROOM),
  wall(-32, -24, 2 - T, 2, Y.ward, Y.ward + ROOM),
  wall(-46 - T, -46, 2, 26, Y.ward, Y.ward + ROOM),
  wall(-46, -35, 26, 26 + T, Y.ward, Y.ward + ROOM),
  wall(-31, -RAMP.out, 26, 26 + T, Y.ward, Y.ward + ROOM),
  wall(-24 - T, -24, 16, 20, Y.ward, Y.ward + ROOM), // forces loop through nursery before Ramp 3
  // West Ramp 3 outer walls
  wall(-RAMP.out - T, -RAMP.out, RAMP.from, RAMP.to, Y.flue, Y.ward + ROOM),
  wall(-16, -16 + T, RAMP.from, RAMP.to, Y.flue, Y.ward + ROOM),

  // ---------- Part 3 outer walls (Y.flue, Y.chapel, Y.foundry) ----------
  wall(-RAMP.out - T, -RAMP.out, RAMP.to, RIM.z1, Y.flue, Y.flue + ROOM),
  wall(-RAMP.out, 16, RIM.z1, RIM.z1 + T, Y.flue, Y.flue + ROOM),
  wall(28, 28 + T, NORTH, 58, Y.flue, Y.flue + ROOM),
  wall(16 - T, 16, 58, 68, Y.chapel, Y.flue + ROOM), // Chapel entry ramp west wall
  wall(26, 28, 58, 68, Y.chapel, Y.flue + ROOM), // Divider between entry and exit ramps
  wall(38, 38 + T, 56, 68, Y.foundry, Y.chapel + ROOM), // Chapel exit ramp east wall
  // Sunken Wax Chapel outer walls
  wall(-18, 16, 68 - T, 68, Y.chapel, Y.chapel + ROOM),
  wall(38, 40, 68 - T, 68, Y.chapel, Y.chapel + ROOM),
  wall(-18 - T, -18, 68, 94, Y.chapel, Y.chapel + ROOM),
  wall(40, 40 + T, 68, 94, Y.chapel, Y.chapel + ROOM),
  wall(-18, 40, 94, 94 + T, Y.chapel, Y.chapel + ROOM),
  ...AISLE.xs.map((x): Wall => ({ shape: "post", x, z: AISLE.z, r: 0.24, low: Y.chapel, high: Y.chapel + 1.3, tag: "candle-stand" })),
  // Great Flue Foundry outer walls
  wall(16, 28, 56, 56 + T, Y.foundry, Y.foundry + ROOM),
  wall(38, FOUNDRY_X, 56, 56 + T, Y.foundry, Y.foundry + ROOM),
  // With the coal door, and that of the throat.
  wall(FOUNDRY_X, FOUNDRY_X + T, 16, 50, Y.foundry, Y.foundry + ROOM),
  wall(FOUNDRY_X, FOUNDRY_X + T, 54, 56, Y.foundry, Y.foundry + ROOM),
  wall(26, 34, 16 - T, 16, Y.foundry, Y.foundry + ROOM),
  wall(38, FOUNDRY_X, 16 - T, 16, Y.foundry, Y.foundry + ROOM),
  wall(16 - T, 16, 16, 56, Y.foundry, Y.flue - 0.1), // East boundary between Foundry and Shaft
  // Foundry-to-Linen Ramp outer walls
  wall(16 - T, 16, 4, 16, Y.linen, Y.foundry + ROOM),
  wall(26, 26 + T, 4, 16, Y.linen, Y.foundry + ROOM),

  // ---------- Part 4 outer walls (Y.linen, Y.well) ----------
  wall(26, 26 + T, -8, 8, Y.linen, Y.linen + ROOM),
  wall(4, 26, -8 - T, -8, Y.linen, Y.linen + ROOM),
  wall(15, 16, 8, 8 + T, Y.linen, Y.linen + ROOM),
  wall(4, 6.5, 8, 8 + T, Y.linen, Y.linen + ROOM),
  wall(4 - T, 4, -8, -2, Y.linen, Y.linen + ROOM),
  wall(4 - T, 4, 6, 8, Y.linen, Y.linen + ROOM),
  // Oculus bay walls projecting inside SE shaft
  wall(6.5 - T, 6.5, 8, 25, Y.linen, Y.linen + ROOM),
  wall(15.0, 15.0 + T, 8, 25, Y.linen, Y.linen + ROOM),
  wall(6.5, 15.0, 25, 25 + T, Y.linen, Y.linen + ROOM),
  // Linen-to-Well Ramp walls (z = -2 and z = 6)
  wall(-12, 4, -2 - T, -2, Y.well, Y.linen + ROOM),
  wall(-12, 4, 6, 6 + T, Y.well, Y.linen + ROOM),
  // Sunken Dry Well Courtyard & waiting landing walls
  wall(-28 - T, -28, -12, 20, Y.well, Y.well + ROOM),
  wall(-28, -20, -12 - T, -12, Y.well, Y.well + ROOM),
  wall(-16, -12, -12 - T, -12, Y.well, Y.well + ROOM),
  wall(-12, -12 + T, -12, -2, Y.well, Y.well + ROOM),
  wall(-28, -23, 20, 20 + T, Y.well, Y.well + ROOM),
  wall(-19, -16, 20, 20 + T, Y.well, Y.well + ROOM),
  wall(6, 6 + T, 6, SOUTH, Y.well, Y.well + ROOM),

  // ---------- Shaft cut corners & bands ----------
  cutWall(1, -1, Y.ward + ROOM, ROOF),
  cutWall(1, 1, Y.paper + ROOM, ROOF),
  cutWall(-1, 1, Y.paper + ROOM, ROOF),
  cutWall(-1, -1, Y.top + ROOM, ROOF),
  cutWall(-1, -1, Y.court, Y.ward - 0.05),
  cutWall(1, -1, Y.court, Y.linen - 0.05),
  cutWall(1, -1, Y.linen + ROOM, Y.ward - 0.05),
  cutWall(-1, 1, Y.court, Y.flue - 0.05),
  cutWall(1, 1, Y.court, Y.flue - 0.05),
  ...bandWalls,

  // ---------- Courtyard perimeter, spillway kerbs & cistern ----------
  wall(-16 - T, -16, SOUTH, NORTH, Y.court, Y.flue - 0.5, { tag: "band" }),
  wall(16, 16 + T, SOUTH, NORTH, Y.court, Y.flue - 0.05, { tag: "band" }),
  ...[-1, 1].map((side) =>
    wall(side < 0 ? -GRATE.hw - 0.25 : GRATE.hw, side < 0 ? -GRATE.hw : GRATE.hw + 0.25, GRATE.z0 + 0.4, CISTERN.z0, Y.cistern - 0.2, Y.court + 0.5, {
      id: "kerb",
      see: true,
      tag: "kerb",
    }),
  ),
  wall(CISTERN.x0 - T, CISTERN.x0, CISTERN.z0, CISTERN.z1, Y.cistern, Y.cistern + CISTERN.high),
  wall(CISTERN.x1, CISTERN.x1 + T, CISTERN.z0, CISTERN.z1, Y.cistern, Y.cistern + CISTERN.high),
  wall(CISTERN.x0, CISTERN.x1, CISTERN.z1, CISTERN.z1 + T, Y.cistern, Y.cistern + CISTERN.high),
  wall(CISTERN.x0, -GRATE.hw, CISTERN.z0 - T, CISTERN.z0, Y.cistern, Y.court - 0.1),
  wall(GRATE.hw, CISTERN.x1, CISTERN.z0 - T, CISTERN.z0, Y.cistern, Y.court - 0.1),
  wall(-GRATE.hw, GRATE.hw, CISTERN.z0 - 0.2, CISTERN.z0, Y.cistern, Y.court - 0.4, { id: "cistern-door", see: true, tag: "gate" }),
  // Closes off the shaft lift landing once the lift begins descending
  wall(-LIFT.half, LIFT.half, SOUTH - 0.12, SOUTH, Y.well, Y.well + 2.4, { id: "lift-gate", see: true, tag: "gate" }),

  ...Object.values(GATES),
  ...PIERS,
  ...CARTS,
  ...furniture,
  ...COTS,
  ...CURBS,
  ...COLUMNS,
  ...HOODS.map(({ x, y, z }): Wall => ({ shape: "post", x, z, r: 0.14, low: y, high: y + 2.1, see: true, tag: "hood" })),
  ...SCREENS.at.map((_, i): WallBox => ({ shape: "box", x: 0, z: 0, hw: SCREENS.hw, hd: SCREENS.hd, low: 0, high: SCREENS.high, mover: `screen-${i}`, tag: "screen" })),
  ...STRETCHES.flatMap((one) => one.walls),
];

/** Named walls/floors absent at the start of the level. */
export const off: readonly string[] = ["kerb", "cistern-door", "lift-gate", "ramp-gate", ...STRETCHES.flatMap((one) => one.off ?? [])];

export const movers: Readonly<Record<string, Pose>> = {
  lift: { x: LIFT.x, y: Y.well, z: LIFT.z, turn: 0 },
  ...Object.fromEntries(SCREENS.at.map((x, i) => [`screen-${i}`, { x: x - SCREENS.glide, y: Y.paper, z: SCREENS.z, turn: 0 }])),
  ...Object.assign({}, ...STRETCHES.map((one) => one.movers ?? {})),
};
export const rides: Readonly<Record<string, readonly Spot[]>> = {
  lift: [
    { x: LIFT.x, y: Y.well, z: LIFT.z },
    { x: LIFT.x, y: Y.court, z: LIFT.z },
  ],
};

// ---------- Interactive targets ----------

/** Three transom weights behind the three gliding iron screens in the North Wallpaper Gallery. */
export const WEIGHTS: readonly Spot[] = [
  { x: -10.2, y: Y.paper + 1.35, z: 65.8 },
  { x: 1.2, y: Y.paper + 1.35, z: 65.8 },
  { x: 10.2, y: Y.paper + 1.35, z: 65.8 },
];

/** Six roaring brick flues along the East wall of the Great Flue Foundry (`x = FOUNDRY_X`). */
export const FLUES = [21, 26, 31, 36, 41, 46].map((z) => ({
  wallX: FOUNDRY_X,
  mouth: { x: FOUNDRY_X - 0.6, y: Y.foundry, z },
  wheel: { x: FOUNDRY_X - 0.55, y: Y.foundry + 1.75, z: z + 1.4 },
}));

/** Six layers of nailed mourning cloth + iron bar sealing the Great Courtyard. */
export const SEAL: Spot = { x: 0, y: Y.court + 1.55, z: 33.4 };

/** Six wall dampers in the Great Courtyard (three west, three east). */
export const DAMPERS = (
  [
    [-1, 36],
    [1, 36],
    [-1, 42],
    [1, 42],
    [-1, 48],
    [1, 48],
  ] as const
).map(([side, z]) => ({
  side,
  mouth: { x: side * 15.7, y: Y.court, z },
  wheel: { x: side * 15.65, y: Y.court + 1.8, z: z + (z < 42 ? -1.1 : 1.1) },
}));

// ---------- Soot strips ----------

export interface AshStrip {
  where: "ward" | "rim" | "yard";
  x: number;
  y: number;
  z: number;
  hw: number;
  hd: number;
  to: 1 | -1;
  phase2?: boolean;
}
/** Nine soot strips: 4 in the Curtain Ward, 3 across the North Ash Rim, and 2 outer-lane Courtyard Phase-2 strips. */
export const ASH: readonly AshStrip[] = [
  { where: "ward", x: 10.0, y: Y.ward, z: 11.5, hw: 1.6, hd: 6.5, to: 1 },
  { where: "ward", x: 1.5, y: Y.ward, z: 11.5, hw: 1.6, hd: 6.5, to: 1 },
  { where: "ward", x: -7.0, y: Y.ward, z: 11.5, hw: 1.6, hd: 6.5, to: 1 },
  { where: "ward", x: -15.5, y: Y.ward, z: 13.5, hw: 1.6, hd: 4.5, to: 1 },
  { where: "rim", x: -12.6, y: Y.flue, z: 54.8, hw: 2.0, hd: 2.2, to: -1 },
  { where: "rim", x: -4.0, y: Y.flue, z: 54.8, hw: 2.0, hd: 2.2, to: -1 },
  { where: "rim", x: 4.0, y: Y.flue, z: 54.8, hw: 2.0, hd: 2.2, to: -1 },
  { where: "yard", x: -13.0, y: Y.court, z: 42.0, hw: 2.0, hd: 6.5, to: 1, phase2: true },
  { where: "yard", x: 13.0, y: Y.court, z: 42.0, hw: 2.0, hd: 6.5, to: -1, phase2: true },
];

export const leaps: readonly Leap[] = [
  ...GAPS.map(({ from, to }): Leap => ({ from: { x: from - 0.35, y: Y.flue, z: 54.8 }, to: { x: to + 0.45, y: Y.flue, z: 54.8 }, wide: 2.8 })),
  // Up to the Matron's Catwalk for the tucked star.
  { id: "up", from: { x: 18.0, y: Y.ward, z: 3.3 }, to: { x: 13.0, y: Y.catwalk, z: 3.3 }, wide: 0.9, lasts: 0.9, high: 2.0 },
  ...STRETCHES.flatMap((one) => one.leaps ?? []),
];
/** What lies in the stretches for him to find. */
export const giftsThere = STRETCHES.flatMap((one) => one.gifts ?? []);

