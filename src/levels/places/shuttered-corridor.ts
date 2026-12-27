import { around, beside, door, floor, ramp, rampX, ROOM, type Stretch } from "./shuttered-base";

/**
 * Night 1, the Same Corridor: four times a passage with a lamp at its end, a little uphill, and each time a corner to the right.
 * It winds round a room that has no door, from the cloister (0 m) up under the roof (8 m).
 */

/** The landings of the corridor, by how high they lie. */
export const LANDING = { second: 2, third: 4, fourth: 6, last: 8 } as const;
/** The room without a door: one gets into it from behind a cupboard on the third landing. */
export const WALLED_UP = { x0: -64, x1: -50, z0: 27, z1: 37 } as const;

const { second, third, fourth, last } = LANDING;
export const corridor: Stretch = {
  floors: [
    floor(-49, -42, 20, 24, 0),
    rampX(-49, -66, 20, 24, 0, second),
    floor(-70, -66, 20, 24, second),
    ramp(-70, -66, 24, 39, second, third),
    floor(-76, -62, 39, 52, third),
    floor(-64, -62, 37, 39, third),
    floor(WALLED_UP.x0, WALLED_UP.x1, WALLED_UP.z0, WALLED_UP.z1, third),
    rampX(-62, -52, 43, 47, third, fourth),
    floor(-52, -40, 39, 51, fourth),
    ramp(-48, -44, 39, 25, fourth, last),
    floor(-48, -44, 19, 25, last),
  ],
  walls: [
    ...beside(-49, -42, 20, 24, "x", 0, ROOM),
    ...beside(-66, -49, 20, 24, "x", 0, second + ROOM),
    ...around(-70, -66, 20, 24, second, second + ROOM, { e: [[20, 24]], n: [[-70.5, -65.5]] }),
    ...beside(-70, -66, 24, 39, "z", second, third + ROOM),
    ...around(-76, -62, 39, 52, third, third + ROOM, { s: [[-70, -66], [-64, -62]], e: [[43, 47]] }),
    ...beside(-64, -62, 37, 39, "z", third, third + ROOM),
    ...around(WALLED_UP.x0, WALLED_UP.x1, WALLED_UP.z0, WALLED_UP.z1, third, third + ROOM, { n: [[-64, -62]] }),
    ...beside(-62, -52, 43, 47, "x", third, fourth + ROOM),
    ...around(-52, -40, 39, 51, fourth, fourth + ROOM, { w: [[43, 47]], s: [[-48, -44]] }),
    ...beside(-48, -44, 25, 39, "z", fourth, last + ROOM),
    ...around(-48, -44, 19, 25, last, last + ROOM, { n: [[-48.5, -43.5]], e: [[20, 24]] }),
    door("west-door", -42.5, -42, 20, 24, 0),
    // The last door of the fourth corridor: it opens when the telephone has stopped.
    door("loft-door", -48, -44, 38.75, 39.25, fourth),
  ],
  gifts: [{ what: "star", x: -57, y: third, z: 30 }],
};
