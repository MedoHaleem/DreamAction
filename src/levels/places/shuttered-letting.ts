import type { Spot, WallBox } from "../world";
import { around, beside, door, floor, ROOM, type Stretch, Y } from "./shuttered-base";

/**
 * Night 1, the rooms to let: the hats of those who came to stay, a board of bells, the corridor of numbered doors, the landing
 * where the doors open by themselves, and the way back into the pantry.
 */

const y = Y.paper;
const high = y + ROOM;
/** A door in a wall: where its threshold is, and which way one goes out of it. */
export interface DoorAt extends Spot {
  heading: number;
}
const [N, E, S, W] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const at = (x: number, z: number, heading: number): DoorAt => ({ x, y, z, heading });
/** The numbered doors of the long corridor, in the order in which he passes them, each with a bell on the board. */
export const NUMBERED: readonly DoorAt[] = [-9, -4.5, 0, 4.5, 9].flatMap((z) => [at(47, z, E), at(53, z + 1.4, W)]);
/** Seven doors of the landing that slam. The eighth is none. */
export const SLAMS: readonly DoorAt[] = [at(45.5, 18.5, E), at(45.5, 26.5, E), at(62, 17.5, W), at(62, 22.6, W), at(62, 27.7, W), at(57.8, 14, N), at(57.8, 31, S)];
export const EIGHTH = at(46.7, 22.5, E);
export const SLAM = { hw: 0.95, deep: 1.7, warns: 1.4, damage: 16, push: 7, them: 45, eighth: 55 } as const;
/** The doors whose handles turn as he goes by. */
export const HANDLES: readonly DoorAt[] = [33.5, 36.2, 38.9, 41.6].flatMap((z) => [at(47, z, E), at(53, z, W)]);
/** The board of bells hangs on the wall of the passage before the corridor. */
export const BOARD = { x: 41.5, z: -12.55 } as const;

/** Shelves of folded linen, with a hat on each pile. */
export const RACKS: readonly WallBox[] = ([[20.5, -26.6], [26.5, -26.6], [20.5, -14.6], [25.2, -14.6]] as const).map(([x, z]) => ({ shape: "box", x, z, hw: 2.1, hd: 0.4, low: y, high: y + 2.4, tag: "rack" }));

export const letting: Stretch = {
  floors: [
    floor(14, 36, -30, -9, y),
    floor(36, 47, -17.5, -12.5, y),
    floor(47, 53, -19, 14, y),
    floor(45.5, 62, 14, 31, y),
    floor(47, 53, 31, 50, y),
    floor(42, 47, 43.5, 48.5, y),
  ],
  walls: [
    ...around(14, 36, -30, -9, y, high, { w: [[-24, -20]], e: [[-17, -13]] }),
    ...beside(36, 47, -17.5, -12.5, "x", y, high),
    ...around(47, 53, -19, 14, y, high, { w: [[-17.5, -12.5]], n: [[46.5, 53.5]] }),
    ...around(45.5, 62, 14, 31, y, high, { s: [[47, 53]], n: [[47, 53]] }),
    ...around(47, 53, 31, 50, y, high, { s: [[46.5, 53.5]], w: [[43.5, 48.5]] }),
    ...beside(42, 47, 43.5, 48.5, "x", y, high),
    door("pantry-east", 42, 42.5, 44, 48, y),
    ...RACKS,
  ],
  gifts: [
    { what: "heart", x: 23, y, z: -23.4 },
    { what: "heart", x: 35.6, y, z: 48.6 },
  ],
};
