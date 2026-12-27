import type { FloorBox, Pose, Spot, Wall, WallBox } from "../world";

/** Boxes from edge to edge, which is how the floors and walls of the Storm Bridge are told. */

export const deck = (x0: number, x1: number, z0: number, z1: number, y = 0, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, y, ...more });
/** A slope along +x: `y` is its height at x0, and `rise` how much higher it is at x1. */
export const slopeX = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (z1 - z0) / 2, hd: (x1 - x0) / 2, turn: Math.PI / 2, y, rise, ...more });
/** A slope along +z. */
export const slopeZ = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number, more: Partial<FloorBox> = {}): FloorBox => deck(x0, x1, z0, z1, y, { rise, ...more });
/** A slope from one place to another, `half` metres to each side of the line between them. */
export function slopeTo(from: Spot, to: Spot, half: number, more: Partial<FloorBox> = {}): FloorBox {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  return { shape: "box", x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, hw: half, hd: Math.hypot(dx, dz) / 2, turn: Math.atan2(dx, dz), y: from.y, rise: to.y - from.y, ...more };
}

export const rail = (x0: number, x1: number, z0: number, z1: number, y = 0, more: Partial<Wall> = {}): Wall => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: Math.max(0.05, (x1 - x0) / 2), hd: Math.max(0.05, (z1 - z0) / 2), low: y, high: y + 1.1, see: true, tag: "rail", ...more } as Wall);
export const block = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, tag: string, see = false, id?: string): WallBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, low, high, tag, see, id });
export const post = (x: number, z: number, r: number, low: number, high: number, tag: string, more: Partial<Wall> = {}): Wall => ({ shape: "post", x, z, r, low, high, tag, ...more } as Wall);

/** The same floor or wall, carried by a mover that stands at `pose` at first. */
export function aboard<Thing extends { x: number; z: number }>(mover: string, pose: Pose, thing: Thing): Thing {
  return { ...thing, mover, x: thing.x - pose.x, z: thing.z - pose.z };
}
