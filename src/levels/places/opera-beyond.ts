import type { Floor, Pose, Wall } from "../ground";
import { arc, box, curve, DEG, type GateAt, gate, type Go, on, ring, round, run, runs } from "./opera-draft";

/**
 * The second detour, out of the ballroom through one of its mirrors: the library with its sliding stacks, the shop of the
 * tailor's dummies, a sea of boards with a ship on it, the machines that make weather, over the roof of the thunder room
 * into the scenery store, and up a golden stair to the same ballroom, which he now walks upside down.
 */

const DANCE = { x: 0, z: 405, r: 16 } as const;
/** The mirror that swings open to the north. */
export const GLASS_DOOR = { id: "glass-door", z: 421.15, hw: 2.1 } as const;
export const LIBRARY = { x: 0, z: 445, hw: 12, hd: 11 } as const;
export const SHOP = { x: -28, z: 449, hw: 10, hd: 6 } as const;
export const SEA = { x: -50, z: 426, hw: 8, hd: 19.7 } as const;
/** The ship: its deck tips from end to end, by so much at each. */
export const SHIP = { x: -50, y: 1, z: 425, hw: 5, hd: 6, tips: 0.45, period: 9, slides: 1.5 } as const;
export const NOISES = { x: -50, z: 392, hw: 7, hd: 9 } as const;
export const ROOF = { x: -29.9, y: 1.2, z: 374, hw: 11.1, hd: 5 } as const;
export const STORE = { x: -7.2, z: 377.6, hw: 9.4, hd: 10.4 } as const;
export const REVUE = { x: 10, z: 377, r0: 4, r1: 8 } as const;
/** The ballroom's ceiling, which is a floor now. */
export const OVERHEAD = { ...DANCE, y: 9 } as const;

/** Stacks of the library on their rails. `to` is how far each runs once its brake is shot; the knot hangs at its end. */
export const STACKS = ([[438.4, 7.4, -5.6], [441.9, -5.6, 7.2], [445.6, 7, -5.8], [451.6, 2.6, 7.4]] as const).map(([z, x, to], i) => ({ id: `stack-${i}`, x, z, to, hw: 3.6, hd: 0.5, high: 3.4, seconds: 1.1, points: 80, damage: 14 }));
/** Waves of board: rows that roll from side to side. In each row crests follow one another at `apart`. */
export const WAVES = [442, 438.6, 435.2, 413.6, 410.2].map((z, i) => ({ z, way: i % 2 ? 1 : -1, speed: 2.5 + (i % 3) * 0.25, apart: 8.2, phase: i * 3.1, r: 0.85, damage: 9, points: 26, push: 6 }));
/** Coats and wooden heads in the shop: rows of them, waist high to a shot. */
export const RAILS = [{ x: -24.4, z: 446.4 }, { x: -31.2, z: 451.6 }, { x: -33.4, z: 446 }].map((at) => ({ ...at, hw: 1.9, hd: 0.4, high: 2.1 }));
/** Painted scenery in the store: what hides him from the Ear-Horn, and two counterweights above. */
export const SCENES = [{ x: -10.6, z: 372.4, turn: 0.45 }, { x: -11.2, z: 383, turn: -0.4 }, { x: -3.2, z: 377.4, turn: Math.PI / 2 + 0.25 }].map((at) => ({ ...at, hw: 1.9, hd: 0.2, high: 3.6 }));
export const LOADS = [{ x: -6.8, z: 371.6 }, { x: -6.4, z: 383.4 }].map((at) => ({ ...at, y: 0, up: 5.2, knot: 1.35, r: 2.8, points: 35 }));
/** The beam of limelight that goes round the ceiling, and what a shot counts beside it. */
export const BEAM = { r: 3.4, round: 8.6, period: 16, beside: 0.4 } as const;
/** Chandeliers that stand on the ceiling like trees. */
export const TREES = [0, 72, 144, 216, 288].map((deg) => ({ ...round(DANCE, 7.4, deg + 20), r: 0.75 }));
/** Boards of the roof that leap where a ball of the thunder room rolls below, and hoods that make him cross both lines. */
export const BOARDS = { damage: 9, reach: 0.95 } as const;

export const HOODS = [{ x: -35, z: 372, hw: 0.45, hd: 3 }, { x: -26.6, z: 376, hw: 0.45, hd: 3 }] as const;

export const FLOORS: readonly Floor[] = [
  box(0, 427.4, 2.2, 6.9, 0, { tag: "behind" }), box(LIBRARY.x, LIBRARY.z, LIBRARY.hw, LIBRARY.hd, 0, { tag: "library" }), box(-15, 449, 3.1, 2.6, 0, { tag: "library" }),
  box(SHOP.x, SHOP.z, SHOP.hw, SHOP.hd, 0, { tag: "shop" }), box(-46, 449, 8.1, 3.4, 0, { tag: "quay" }),
  box(SEA.x, SEA.z, SEA.hw, SEA.hd, 0, { tag: "sea" }),
  // The deck tips: `opera-beyond-play.ts` gives every night a copy of it.
  box(SHIP.x, SHIP.z, SHIP.hw, SHIP.hd, SHIP.y, { tag: "ship" }), box(-50, 432.4, 1.4, 1.5, 0, { turn: Math.PI, rise: 1, tag: "plank" }), box(-50, 417.6, 1.4, 1.5, 1, { turn: Math.PI, rise: -1, tag: "plank" }),
  box(-50, 403.5, 2.6, 3.1, 0, { tag: "noises" }), box(NOISES.x, NOISES.z, NOISES.hw, NOISES.hd, 0, { tag: "noises" }), box(-49, 377.4, 3, 5.9, 0, { tag: "noises" }),
  box(-43.5, 374, 2.2, 2.6, 0, { turn: Math.PI / 2, rise: ROOF.y, tag: "roof" }), box(ROOF.x, ROOF.z, ROOF.hw, ROOF.hd, ROOF.y, { tag: "roof" }), box(-17.2, 374, 2.2, 1.7, ROOF.y, { turn: Math.PI / 2, rise: -ROOF.y, tag: "roof" }),
  box(STORE.x, STORE.z, STORE.hw, STORE.hd, 0, { tag: "store" }), ring(REVUE, 3.6, 9.6, 262, 288, 0, { tag: "store" }),
  ring(REVUE, REVUE.r0, REVUE.r1, 285, 630, 0, { rise: OVERHEAD.y, tag: "revue" }), box(3, 383.5, 2.2, 7, 9, { tag: "revue" }),
  { shape: "ring", x: DANCE.x, z: DANCE.z, r0: 0, r1: 16.1, y: 9, tag: "overhead" },
  ring(DANCE, 15.8, 21.5, -16, 0.5, 9, { tag: "outer" }), ring(DANCE, 17.5, 21.5, 0, 77, 9, { rise: -9, tag: "outer" }), ring(DANCE, 17.5, 21.5, 76, 88, 0, { tag: "outer" }),
];

const BOOKS = { high: 7.4, tag: "library" } as const;
const NARROW = { high: 4.4, tag: "library" } as const;
const DRESS = { high: 4.8, tag: "wardrobe" } as const;
const HULL = { high: 9, tag: "sea" } as const;
const BRICK = { high: 6, tag: "brick" } as const;
const CLOTH = { high: 8.2, tag: "store" } as const;
const VAULT = { low: 9, high: 14.4, tag: "vault" } as const;

export const WALLS: readonly Wall[] = [
  { id: GLASS_DOOR.id, shape: "box", x: 0, z: GLASS_DOOR.z, hw: GLASS_DOOR.hw, hd: 0.1, low: 0, high: 5.6, tag: "pivot" },
  run(-2.5, 421.3, -2.5, 434, NARROW), run(2.5, 434, 2.5, 421.3, NARROW),
  ...runs(BOOKS, [2.5, 433.7], [12.3, 433.7], [12.3, 456.3], [-12.3, 456.3], [-12.3, 451.8]), ...runs(BOOKS, [-12.3, 446.2], [-12.3, 433.7], [-2.5, 433.7]),
  run(-12.3, 446.1, -17.7, 446.1, NARROW), run(-17.7, 451.9, -12.3, 451.9, NARROW),
  ...STACKS.map(({ id, hw, hd, high }): Wall => ({ mover: id, shape: "box", x: 0, z: 0, hw, hd, low: 0, high, tag: "stack" })),
  // The shop with its cutting table, the quay and the sea.
  { shape: "box", x: -27.5, z: 443.5, hw: 2.5, hd: 0.6, low: 0, high: 0.95, tag: "thing" },
  // Barrels at the back of the quay.
  { shape: "box", x: -52.43, z: 451.9, hw: 0.9, hd: 0.45, low: 0, high: 0.95, tag: "thing" }, { shape: "post", x: -40.4, z: 451.9, r: 0.42, low: 0, high: 0.95, tag: "thing" },
  ...runs(DRESS, [-17.7, 446.1], [-17.7, 442.7], [-38.3, 442.7], [-38.3, 445.3]), ...runs(DRESS, [-38.3, 452.7], [-38.3, 455.3], [-17.7, 455.3], [-17.7, 451.9]),
  ...RAILS.map((at): Wall => ({ shape: "box", x: at.x, z: at.z, hw: at.hw, hd: at.hd, low: 0, high: at.high, tag: "thing" })),
  ...runs(HULL, [-41.7, 406], [-41.7, 445.3], [-38.3, 445.3]), ...runs(HULL, [-38.3, 452.7], [-54.3, 452.7], [-54.3, 446], [-58.3, 446], [-58.3, 406], [-52.8, 406]), run(-47.2, 406, -41.7, 406, HULL),
  { shape: "post", x: SHIP.x + 0.2, z: SHIP.z + 0.4, r: 0.34, low: 0.4, high: 8, tag: "thing" },
  // The sides of the ship, which the ends of its deck climb and sink behind.
  ...[-1, 1].map((s): Wall => ({ shape: "box", x: SHIP.x + s * (SHIP.hw + 0.12), z: SHIP.z, hw: 0.12, hd: SHIP.hd, low: 0, high: 1.7, see: true, tag: "thing" })),
  ...[-1, 1].flatMap((s) => [-1, 1].map((e): Wall => ({ shape: "box", x: SHIP.x + s * 3.3, z: SHIP.z + e * (SHIP.hd + 0.1), hw: 1.75, hd: 0.12, low: 0, high: 1.9, see: true, tag: "thing" }))),
  // Below the ends of the deck, or he walks in under it from the sea while that end is up.
  ...[-1, 1].map((e): Wall => ({ shape: "box", x: SHIP.x, z: SHIP.z + e * (SHIP.hd - 0.12), hw: SHIP.hw, hd: 0.12, low: 0, high: 0.85, see: true, tag: "thing" })),
  // And the sides of both gangways where they are higher than a step, for the same reason.
  ...[-1, 1].flatMap((s) => [-1, 1].map((e): Wall => ({ shape: "box", x: SHIP.x + s * 1.33, z: SHIP.z + e * (SHIP.hd + 0.6), hw: 0.08, hd: 0.7, low: 0, high: 0.5, see: true, tag: "thing" }))),
  // The machines that make weather, and the roof of the thunder room.
  run(-52.9, 406, -52.9, 401.3, BRICK), run(-47.1, 401.3, -47.1, 406, BRICK), ...runs(BRICK, [-52.9, 401.3], [-57.3, 401.3], [-57.3, 382.7], [-52.3, 382.7], [-52.3, 371.3], [-45.7, 371.3]), ...runs(BRICK, [-45.7, 376.7], [-45.7, 382.7], [-42.7, 382.7], [-42.7, 401.3], [-47.1, 401.3]),
  ...runs(BRICK, [-45.7, 371.3], [-41.3, 371.3], [-41.3, 368.7], [-16.9, 368.7], [-16.9, 371.7]), ...runs(BRICK, [-16.9, 376.3], [-16.9, 379.3], [-41.3, 379.3], [-41.3, 376.7], [-45.7, 376.7]),
  { shape: "post", x: -54, z: 395.6, r: 1.3, low: 0, high: 2.9, tag: "thing" }, { shape: "box", x: -45, z: 390, hw: 1.2, hd: 1.7, low: 0, high: 2.4, tag: "thing" }, { shape: "box", x: -55, z: 386.6, hw: 1.2, hd: 1.1, low: 0, high: 2.2, tag: "thing" },
  ...HOODS.map((at): Wall => ({ shape: "box", ...at, low: ROOF.y, high: ROOF.y + 1.5, tag: "thing" })),
  // The store.
  ...runs(CLOTH, [-16.9, 376.3], [-16.9, 388.3], [2.5, 388.3], [2.5, 383.4]), ...runs(CLOTH, [2.5, 371], [2.5, 366.9], [-16.9, 366.9], [-16.9, 371.7]),
  ...SCENES.map(({ x, z, turn, hw, hd, high }): Wall => ({ shape: "box", x, z, turn, hw, hd, low: 0, high, tag: "thing" })),
  // Around the ceiling.
  ...curve(DANCE, 16.7, 1, 158, 11, VAULT), ...curve(DANCE, 16.7, 181, 344, 11, VAULT),
  ...TREES.map(({ x, z, r }): Wall => ({ shape: "post", x, z, r, low: 9, high: 13, tag: "thing" })),
];

export const GATES: readonly GateAt[] = [
  gate("silence-please", -12.3, 0, 449, 2.6, Math.PI / 2), gate("staves", -12.3, 0, 449, 2.6, Math.PI / 2), gate("dummies", -38.4, 0, 449, 3.6, Math.PI / 2), gate("shipwreck", -50, 0, 406, 2.7),
  gate("listener", 2.7, 0, 377.2, 6, Math.PI / 2), { id: "silk-limelight", ...round(DANCE, 16.7, 352.5, 9), hw: 2.5, turn: 352.5 * DEG }, { id: "silk-last-lamps", ...round(DANCE, 16.7, 352.5, 9), hw: 2.5, turn: 352.5 * DEG },
];
export const MOVERS: Readonly<Record<string, Pose>> = Object.fromEntries(STACKS.map(({ id, x, z }) => [id, { x, y: 0, z, turn: 0 }]));

export function goBeyond(go: Go): void {
  go("behind", on(0, 0, 421));
  go("library", on(0, 0, 434.4), on(-1, 0, 436.1), on(-10.6, 0, 436.3), on(-10.7, 0, 448.6));
  go("passage", on(-13, 0, 449));
  go("dummies", on(-19, 0, 449), on(-36, 0, 449));
  go("quay", on(-43, 0, 449), on(-50, 0, 447.5));
  go("sea", on(-50, 0, 444.4), on(-50, 0, 433.9));
  go("ship", on(-50, 1, 430.9), on(-48.6, 1, 425), on(-50, 1, 419.1));
  go("ashore", on(-50, 0, 416.1), on(-50, 0, 406));
  go("noises", on(-50, 0, 401), on(-49.6, 0, 383));
  go("over", on(-49, 0, 375.4), on(-46.4, 0, 374), on(-40.9, ROOF.y, 374));
  go(null, on(-36.6, ROOF.y, 376.9), on(-33.4, ROOF.y, 376.9), on(-28.6, ROOF.y, 371), on(-25, ROOF.y, 371));
  go("overEnd", on(-19.2, ROOF.y, 374), on(-15.2, 0, 374));
  go("store", on(-13.4, 0, 376), on(-8, 0, 378), on(-6, 0, 380.6), on(-0.5, 0, 379.4));
  go("revue", round(REVUE, 6.4, 283), ...arc(REVUE, 6, 288, 630, 14, 0.08, 9));
  go("overhead", on(3.2, 9, 387), round(DANCE, 12.4, 176, 9), ...arc(DANCE, 11.8, 196, 338, 7, 9), round(DANCE, 14.4, 352, 9));
  go("round", round(DANCE, 19.5, 355, 9), ...arc(DANCE, 19.5, 360, 437, 6, 9, 0), on(19.6, 0, 406));
}
