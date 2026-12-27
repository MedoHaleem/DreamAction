import type { Floor, Pose, Wall } from "../ground";
import type { Leap } from "../world";
import { across, arc, box, curve, type GateAt, gate, type Go, on, ring, round, runs } from "./opera-draft";

/**
 * The third detour, since the stair from the last terrace has broken off: up through the inside of the organ, around the rim
 * of the dome over the stalls, along the paint bridge among flying scenery, over the stage on ropes, and down to the wings
 * on a counterweight.
 */

const HOUSE = { x: 0, z: 320 } as const;
export const TOP = 17;
export const TURRET = { x: 42, z: 322, r0: 4.5, r1: 9.5, foot: 5 } as const;
export const RIM = { ...HOUSE, r0: 19.5, r1: 25.5, mid: 22.5 } as const;
export const BRIDGE = { z: 342, hw: 1.8, planks: [-10.8, -7.2, -3.6, 3.6, 7.2, 10.8], half: 1.8 } as const;
export const PAINT = { x: -18, z: 338, hw: 5.5, hd: 8.6 } as const;
/** The counterweight that takes him down to the wings. */
export const PLATE = { x: 24.5, z: 329, hw: 2.8, hd: 3.2, top: TOP, foot: 0, seconds: 9 } as const;

/** Mouths of pipes across the winding stair, in degrees, and the scale in which they open. */
export const SCALE = { degs: Array.from({ length: 9 }, (_, i) => 366 + i * 28), each: 0.62, rests: 2.6, warn: 1, lasts: 0.45, damage: 9, hd: 0.85 } as const;
export const stairAt = (deg: number): number => TURRET.foot + (12 * (deg - 340)) / 290;
/** Angels with trumpets on the rim, in degrees, and the ribs beside them that keep their breath off. */
export const TRUMPETS = [184, 200, 216] as const;
export const BREATH = { every: 5.2, warn: 1.25, lasts: 0.6, damage: 10, points: 30, half: 6 } as const;
export const RIBS = [120, 148, 176, 192, 208, 244] as const;
/** Backcloths over the paint bridge, let down and flown by turns: seconds for which each hangs, and between two changes. */
export const CLOTHS = [334.4, 338.2, 342].map((z, i) => ({ id: `cloth-${i}`, x: PAINT.x + [-2.2, 2.2, -2.2][i]!, z, hw: 3.1 }));
export const CHANGES = { every: 5, warn: 1.1 } as const;
/** Seconds for which a plank holds once he has stepped off it. */
export const PLANK = { holds: 1.15 } as const;
export const plankId = (i: number): string => `plank-${i}`;

export const FLOORS: readonly Floor[] = [
  box(36.5, 334.2, 2.6, 6.8, 5, { tag: "organ-door" }), ring(TURRET, TURRET.r0, TURRET.r1, 314, 341, 5, { tag: "turret" }), ring(TURRET, TURRET.r0, TURRET.r1, 340, 630, 5, { rise: 12, tag: "turret" }), ring(TURRET, TURRET.r0, TURRET.r1, 269, 292, TOP, { tag: "turret" }),
  box(30, 320.9, 5.2, 2.3, TOP, { tag: "rim" }), ring(HOUSE, RIM.r0, RIM.r1, 86, 297, TOP, { tag: "rim" }),
  box(PAINT.x, PAINT.z, PAINT.hw, PAINT.hd, TOP, { tag: "paint" }),
  ...BRIDGE.planks.map((x, i) => box(x, BRIDGE.z, BRIDGE.half + 0.03, BRIDGE.hw, TOP, { id: plankId(i), tag: "plank" })),
  box(16, 338, 3.4, 8, TOP, { tag: "gallery" }), box(20.6, 330, 1.35, 2.2, TOP, { tag: "gallery" }), box(0, 0, PLATE.hw, PLATE.hd, 0.02, { mover: "plate", tag: "plate" }),
];

const ORGAN = { low: 5, high: 10, tag: "organ" } as const;
export const WALLS: readonly Wall[] = [
  ...runs(ORGAN, [39.4, 340.6], [39.4, 331.4]), ...runs(ORGAN, [33.6, 327.4], [33.6, 340.6]),
  ...curve(TURRET, 9.9, -17, 244, 13, { low: 5, high: 21, tag: "organ" }), { shape: "post", x: TURRET.x, z: TURRET.z, r: 4.2, low: 5, high: 21, tag: "thing" },
  // Ribs of the dome reach half across the rim, from the outside.
  ...RIBS.map((deg): Wall => {
    const at = round(HOUSE, 24.3, deg);
    return { shape: "box", x: at.x, z: at.z, hw: 1.5, hd: 0.32, turn: deg * (Math.PI / 180) - Math.PI / 2, low: TOP, high: TOP + 4.6, tag: "rib" };
  }),
  ...CLOTHS.map(({ id, x, z, hw }): Wall => ({ id, shape: "box", x, z, hw, hd: 0.12, low: TOP, high: TOP + 5.4, tag: "cloth" })),
];

export const GATES: readonly GateAt[] = [
  gate("tutti", 36.5, 5, 340.6, 2.6), across("angels", HOUSE, RIM.mid, 170, TOP, 3), across("trumpets", HOUSE, RIM.mid, 238, TOP, 3), gate("scene-change", -12.7, TOP, 342, 1.9, Math.PI / 2),
];
export const MOVERS: Readonly<Record<string, Pose>> = { plate: { x: PLATE.x, y: PLATE.top, z: PLATE.z, turn: 0 } };
export const LEAP: Leap = { id: "bridge-leap", from: on(-2.4, TOP, BRIDGE.z), to: on(2.9, TOP, BRIDGE.z), wide: 1.8, lasts: 0.85, high: 1.3 };

export function goAbove(go: Go): void {
  go("turret", on(36.5, 5, 341), on(37, 5, 331), round(TURRET, 7, 326, 5), ...arc(TURRET, 7, 340, 630, 12, 5, TOP), round(TURRET, 7.4, 278, TOP));
  go("rimIn", on(31, TOP, 321), on(26, TOP, 320.6));
  go("dome", ...arc(HOUSE, RIM.mid - 0.6, 92, 280, 13, TOP));
  go("flies", round(HOUSE, RIM.mid, 291, TOP), on(-16, TOP, 333.2), on(-15.6, TOP, 336.4), on(-20.6, TOP, 337.4), on(-20.6, TOP, 339.8));
  go("bridge", on(-13.4, TOP, BRIDGE.z));
  go("bridgeEnd", on(13, TOP, BRIDGE.z));
  go("east", on(16, TOP, 339), on(17.4, TOP, 332), on(20.4, TOP, 330));
  go("weight", on(PLATE.x, TOP, PLATE.z), on(PLATE.x, 0, PLATE.z));
}
