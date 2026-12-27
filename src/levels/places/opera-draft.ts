import type { FloorBox, FloorRing, Spot, WallBox } from "../ground";

/** What the plans of the opera house are drawn with: floors, walls and the way from place to place. Headings in degrees. */

export const DEG = Math.PI / 180;
export interface Middle {
  x: number;
  z: number;
}
/** From a middle, so many metres towards a heading in degrees. */
export const round = (c: Middle, r: number, deg: number, y = 0): Spot => ({ x: c.x + Math.sin(deg * DEG) * r, y, z: c.z + Math.cos(deg * DEG) * r });

export const box = (x: number, z: number, hw: number, hd: number, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x, z, hw, hd, y, ...more });
export const ring = (c: Middle, r0: number, r1: number, from: number, to: number, y: number, more: Partial<FloorRing> = {}): FloorRing => ({ shape: "ring", x: c.x, z: c.z, r0, r1, from: from * DEG, to: to * DEG, y, ...more });

/** What a wall is made of: whoever draws it goes by this. */
export type Made =
  | "foyer" | "court" | "balcony" | "brick" | "shaft" | "trap" | "wardrobe" | "mirror" | "organ" | "thing" | "silk" | "flat" | "forest" | "veil" | "chamber"
  | "salon" | "canal" | "pit" | "library" | "sea" | "store" | "vault" | "pivot" | "stack" | "rib" | "cloth";
export interface Upright {
  low?: number;
  high: number;
  tag: Made;
}
/** A wall from one place to another. */
export const run = (ax: number, az: number, bx: number, bz: number, { low = 0, high, tag }: Upright): WallBox => ({
  shape: "box", x: (ax + bx) / 2, z: (az + bz) / 2, hw: Math.hypot(bx - ax, bz - az) / 2, hd: 0.3, turn: Math.atan2(az - bz, bx - ax), low, high, tag,
});
/** Walls from corner to corner. */
export const runs = (how: Upright, ...corners: readonly (readonly [number, number])[]): WallBox[] => corners.slice(1).map(([x, z], i) => run(corners[i]![0], corners[i]![1], x, z, how));
export const curve = (c: Middle, r: number, from: number, to: number, count: number, how: Upright): WallBox[] => Array.from({ length: count }, (_, i) => {
  const [a, b] = [0, 1].map((k) => round(c, r, from + ((to - from) * (i + k)) / count)) as [Spot, Spot];
  return run(a.x, a.z, b.x, b.z, how);
});

export const on = (x: number, y: number, z: number): Spot => ({ x, y, z });
export const arc = (c: Middle, r: number, from: number, to: number, count: number, y0: number, y1 = y0): Spot[] =>
  Array.from({ length: count + 1 }, (_, i) => round(c, r, from + ((to - from) * i) / count, y0 + ((y1 - y0) * i) / count));
/** Adds corners to the way. The first of them gets the name. */
export type Go = (name: string | null, ...spots: Spot[]) => void;

/** A curtain that falls before the way on, and is flown when the number is over. */
export interface GateAt extends Spot {
  id: string;
  hw: number;
  turn: number;
}
export const gate = (beat: string, x: number, y: number, z: number, hw: number, turn = 0): GateAt => ({ id: `silk-${beat}`, x, y, z, hw, turn });
export const across = (beat: string, c: Middle, r: number, deg: number, y: number, hw: number): GateAt => ({ id: `silk-${beat}`, ...round(c, r, deg, y), hw, turn: deg * DEG - Math.PI / 2 });
