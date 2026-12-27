import type { Floor, FloorBox, Gift, Leap, Pose, Wall, WallBox } from "../world";

/** The heights of the Shuttered House, its shaft, and the few shapes from which every stretch of it is laid out. */

/** The floors, from the top gallery down to the flooded sub-cistern. */
export const Y = {
  top: 0,
  paper: -6.5,
  ward: -13.5,
  catwalk: -11.0,
  flue: -21.5,
  chapel: -25.5,
  foundry: -28.5,
  linen: -32.0,
  well: -34.0,
  court: -42.0,
  cistern: -48.0,
} as const;

/** The central octagonal shaft: middle, half-width, corner cut, and roof height above `Y.top`. */
export const SHAFT = { x: 0, z: 36, half: 16, cut: 5, high: 8 } as const;
export const NORTH = SHAFT.z + SHAFT.half; // 52
export const SOUTH = SHAFT.z - SHAFT.half; // 20
/** Metres of clear ceiling height above each gallery floor. */
export const ROOM = 4.6;
/** Where the shaft-side ramps begin and end along z, and how far outward they reach. */
export const RAMP = { from: 26, to: 48, out: 24 } as const;
export const GRATE = { hw: 2.6, z0: 36, z1: 45 } as const;
export const CISTERN = { x0: -18, x1: 18, z0: 58, z1: 94, high: 7.0 } as const;
/** East brick wall of the Great Flue Foundry where the six flues sit. */
/** Tall candles along the north aisle of the chapel. They go out before him and light again behind him. */
export const AISLE = { xs: [-12, -8, -4, 0, 4, 8, 12, 16, 20, 24, 28], z: 93.1, before: 5, behind: 2.2 } as const;
export const FOUNDRY_X = 42;

export const box = (x0: number, x1: number, z0: number, z1: number): { shape: "box"; x: number; z: number; hw: number; hd: number } => ({
  shape: "box",
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  hw: (x1 - x0) / 2,
  hd: (z1 - z0) / 2,
});
export const floor = (x0: number, x1: number, z0: number, z1: number, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ ...box(x0, x1, z0, z1), y, ...more });
/** A ramp falling from `high` to `low` while running along z from `from` to `to`. */
export const ramp = (x0: number, x1: number, from: number, to: number, high: number, low: number, more: Partial<FloorBox> = {}): FloorBox => ({
  ...box(x0, x1, Math.min(from, to), Math.max(from, to)),
  y: high,
  rise: low - high,
  ...(to < from && { turn: Math.PI }),
  ...more,
});
/** A ramp falling from `high` to `low` while running along x from `fromX` to `toX`. */
export const rampX = (fromX: number, toX: number, z0: number, z1: number, high: number, low: number, more: Partial<FloorBox> = {}): FloorBox => ({
  shape: "box",
  x: (fromX + toX) / 2,
  z: (z0 + z1) / 2,
  hw: (z1 - z0) / 2,
  hd: Math.abs(toX - fromX) / 2,
  y: high,
  rise: low - high,
  turn: toX > fromX ? Math.PI / 2 : -Math.PI / 2,
  ...more,
});
/** The floor filling a cut corner of the octagonal shaft: a 45-degree box behind the cut. */
export const corner = (sx: 1 | -1, sz: 1 | -1, y: number): FloorBox => {
  const deep = SHAFT.cut / Math.SQRT2;
  const at = SHAFT.half - SHAFT.cut / 2 + deep / 2 / Math.SQRT2;
  return { shape: "box", x: SHAFT.x + sx * at, z: SHAFT.z + sz * at, hw: deep, hd: deep / 2, turn: (Math.PI / 4) * sx * sz, y };
};


export const wall = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, more: Partial<WallBox> = {}): WallBox => ({
  ...box(x0, x1, z0, z1),
  low,
  high,
  ...more,
});
/** A brick pier rotated 45 degrees: cover and a ricochet bank for the Mirror. */
export const pier = (x: number, z: number, y: number, high: number, tag = "pier", half = 0.65): WallBox => ({
  shape: "box",
  x,
  z,
  hw: half,
  hd: half,
  turn: Math.PI / 4,
  low: y,
  high: y + high,
  tag,
});
export const T = 0.5;


/** A piece of the house that is laid out in a file of its own. */
export interface Stretch {
  floors: readonly Floor[];
  walls: readonly Wall[];
  movers?: Readonly<Record<string, Pose>>;
  leaps?: readonly Leap[];
  off?: readonly string[];
  gifts?: readonly Gift[];
}

type Side = "n" | "s" | "e" | "w";
/** The four walls around a room, outside its floor, with the stretches left open that `gaps` names: along x for `n` (high z) and `s`, along z for `e` (high x) and `w`. */
export function around(x0: number, x1: number, z0: number, z1: number, low: number, high: number, gaps: Partial<Record<Side, readonly (readonly [number, number])[]>> = {}): WallBox[] {
  const list: WallBox[] = [];
  for (const side of ["n", "s", "e", "w"] as const) {
    const flat = side === "n" || side === "s";
    let from = flat ? x0 - T : z0;
    const to = flat ? x1 + T : z1;
    for (const [a, b] of [...(gaps[side] ?? []), [to, to]] as const) {
      if (a - from > 0.05) list.push(flat ? wall(from, a, side === "n" ? z1 : z0 - T, side === "n" ? z1 + T : z0, low, high) : wall(side === "e" ? x1 : x0 - T, side === "e" ? x1 + T : x0, from, a, low, high));
      from = b;
    }
  }
  return list;
}
/** The two walls along a corridor, which may climb. */
export const beside = (x0: number, x1: number, z0: number, z1: number, along: "x" | "z", low: number, high: number): WallBox[] =>
  along === "x" ? [wall(x0, x1, z0 - T, z0, low, high), wall(x0, x1, z1, z1 + T, low, high)] : [wall(x0 - T, x0, z0, z1, low, high), wall(x1, x1 + T, z0, z1, low, high)];
/** A door that a beat opens and shuts, by its name. */
export const door = (id: string, x0: number, x1: number, z0: number, z1: number, y: number): WallBox => wall(x0, x1, z0, z1, y, y + ROOM, { id, tag: "door" });
/** A beat as a night writes it down: its part follows from where it begins. */
export type Placed<B extends { part: number }> = Omit<B, "part">;
/** Gives each beat the part in which it begins; one that only follows another begins where that one did. */
export function placed<B extends { part: number; at?: number }>(parts: readonly { at: number }[], beats: readonly Placed<B>[]): B[] {
  let part = 0;
  return beats.map((beat) => {
    const { at } = beat as { at?: number };
    if (at !== undefined) while (parts[part + 1] && parts[part + 1]!.at <= at + 0.01) part++;
    return { ...beat, part } as unknown as B;
  });
}
