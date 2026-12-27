import type { Floor, FloorBox, Pose, Spot, WallBox, WallPost } from "../ground";
import type { Gift, Leap, Wall } from "../world";

/** What all plans of the Puppet Causeway are written with. Metres and headings as in `ground.ts`; `z` grows to the north and `x` to the west. */

export const DEG = Math.PI / 180;
export const on = (x: number, y: number, z: number): Spot => ({ x, y, z });
/** From a middle, so many metres towards a heading in degrees. */
export const round = (c: { x: number; z: number }, r: number, deg: number, y = 0): Spot => ({ x: c.x + Math.sin(deg * DEG) * r, y, z: c.z + Math.cos(deg * DEG) * r });
export const arc = (c: { x: number; z: number }, r: number, from: number, to: number, count: number, y0: number, y1 = y0): Spot[] =>
  Array.from({ length: count + 1 }, (_, i) => round(c, r, from + ((to - from) * i) / count, y0 + ((y1 - y0) * i) / count));
export interface Area {
  x: number;
  z: number;
  hw: number;
  hd: number;
}
export const box = ({ x, z, hw, hd }: Area, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x, z, hw, hd, y, ...more });

/** What a wall belongs to, so that the picture leaves it to whoever builds that place. */
export type Made = "house" | "shelf" | "shop" | "doll" | "cellar" | "back" | "low";
export const run = (ax: number, az: number, bx: number, bz: number, low: number, high: number, tag: Made, more: Partial<WallBox> = {}): WallBox => ({
  shape: "box", x: (ax + bx) / 2, z: (az + bz) / 2, hw: Math.hypot(bx - ax, bz - az) / 2, hd: 0.3, turn: Math.atan2(az - bz, bx - ax), low, high, tag, ...more,
});
export const post = (x: number, z: number, r: number, low: number, high: number): WallPost => ({ shape: "post", x, z, r, low, high });
/** Something to stand behind: so much above the floor at `y`. */
export const thing = ({ x, z, hw, hd }: Area, y: number, high: number, tag: Made = "low", turn = 0): WallBox => ({ shape: "box", x, z, hw, hd, turn, low: y, high: y + high, tag });

export interface GateAt {
  id: string;
  x: number;
  y: number;
  z: number;
  hw: number;
  turn: number;
}
/** One sees and shoots through the bars. */
export const bars = ({ id, x, y, z, hw, turn }: GateAt): Wall => ({ id, shape: "box", x, z, hw, hd: 0.4, turn, low: y, high: y + 5.4, see: true });

/** One turn of the way: everything it adds to the level. */
export interface Stretch {
  floors: readonly Floor[];
  walls: readonly Wall[];
  movers: Readonly<Record<string, Pose>>;
  rides: Readonly<Record<string, readonly Spot[]>>;
  gates: readonly GateAt[];
  /** Which of its gates stand open at first, and what else is not there. */
  off: readonly string[];
  leaps: readonly Leap[];
  gifts: readonly Gift[];
}
