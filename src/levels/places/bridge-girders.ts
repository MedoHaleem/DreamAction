import type { Orders } from "../../arena/banisher";
import { type Beat, flatGap, type Floor, type Gift, headingTo, layZone, type Leap, passes, smooth, type Spot, type Wall, type World } from "../world";
import { block, deck, post, slopeX } from "./bridge-build";
import { type BridgeOwn, isOpen, PART, say, WATER } from "./bridge-plan";
import { at, TOWER } from "./bridge-way";

/**
 * From the lighthouse back to the bridge, high above it: the signalman's foot bridge over the barges, the top of the girders
 * over the stranded cars, and down over the torn gap with the girder that hung out of reach from below.
 *
 * Mover: `hanger`, which goes down with him in three jerks. Zones: `spout`, where the river strikes up between two frames.
 * It says: `spout-draws` and `spout-strikes`, `brake-off` as the hanger lets go, `girder-down` at each jerk, `eye-opens` in the
 * water below it, `girder-set` as it hangs still.
 */

export const TOP = 6.9;
/** The foot bridge: from x to x, how wide it is, its two platforms, and what stands on them. */
export const WIRE = { x0: 1.4, x1: 37.8, z: 52, half: 1.5 } as const;
export const PLATFORMS = [{ x: 27, hw: 2.8, half: 3.5 }, { x: 13, hw: 2.8, half: 3.5 }] as const;
export const wireAt = (x: number): number => TOP + ((TOWER.top - TOP) * (x - WIRE.x0)) / (WIRE.x1 - WIRE.x0);
const plank = (x0: number, x1: number, half: number): Floor => slopeX(x0, x1, WIRE.z - half, WIRE.z + half, wireAt(x0), wireAt(x1) - wireAt(x0), { tag: "wire" });
/** The painters' plank beside the middle of the bridge, from platform to platform: lower, so narrow that one cannot step aside, and behind a cloth that hides him from the wire. */
export const LEDGE = { x0: 15.75, x1: 24.25, z: 49.1, half: 0.62, steps: 2.4, down: 0.95, cloth: { x0: 17.8, x1: 22.4, z: 49.86, high: 1.75 } } as const;
export const ledgeAt = (x: number): number => wireAt(x) - LEDGE.down * Math.min(1, Math.max(0, Math.min(x - LEDGE.x0, LEDGE.x1 - x) / LEDGE.steps));
const ledge = (x0: number, x1: number): Floor => slopeX(x0, x1, LEDGE.z - LEDGE.half, LEDGE.z + LEDGE.half, ledgeAt(x0), ledgeAt(x1) - ledgeAt(x0), { tag: "wire" });
export const CABINETS = [{ x: 27.6, z: 53.9 }, { x: 25.9, z: 49.7 }, { x: 12.2, z: 50 }, { x: 14, z: 54.2 }] as const;
export const GIRDER_TOP = { half: 1.8, z0: 48, z1: 74.3 } as const;
/** The frames of the road, on which one stands dry, and what strikes up between them. */
export const FRAMES: readonly number[] = [48, 54, 60, 66, 72];
export const SPOUT = { every: 4.6, draws: 1.6, lasts: 0.55, hd: 1.75, damage: 12 } as const;
/** Seconds after he stands on it: each jerk begins, and how high it hangs after that. */
export const RIDE = { waits: 0.7, falls: 0.75, jerks: [{ at: 0.7, to: 3.7 }, { at: 2.1, to: 1.8 }, { at: 3.6, to: 0 }], from: 5.5, eye: 1.6, ends: 4.4 } as const;

export const girderFloors: readonly Floor[] = [
  plank(WIRE.x0, WIRE.x1, WIRE.half), ...PLATFORMS.map(({ x, hw, half }) => plank(x - hw, x + hw, half)),
  ledge(LEDGE.x0 - 0.1, LEDGE.x0 + LEDGE.steps), ledge(LEDGE.x0 + LEDGE.steps, LEDGE.x1 - LEDGE.steps), ledge(LEDGE.x1 - LEDGE.steps, LEDGE.x1 + 0.1),
  deck(-GIRDER_TOP.half, GIRDER_TOP.half, GIRDER_TOP.z0, GIRDER_TOP.z1, TOP, { tag: "top" }),
];
export const girderWalls: readonly Wall[] = [
  ...CABINETS.map(({ x, z }) => block(x - 0.42, x + 0.42, z - 0.32, z + 0.32, wireAt(x) - 0.1, wireAt(x) + 1.7, "cabinet")),
  block(LEDGE.cloth.x0, LEDGE.cloth.x1, LEDGE.cloth.z - 0.05, LEDGE.cloth.z + 0.05, ledgeAt(20) - 0.2, ledgeAt(20) + LEDGE.cloth.high, "cloth"),
  // Masts of the wire, one on each platform.
  post(29.2, 50, 0.16, wireAt(29), wireAt(29) + 3.4, "mast"), post(11, 54, 0.16, wireAt(11), wireAt(11) + 3.4, "mast"),
  // A signal box on the girders' end, whose corner breaks the Horn's sight.
  block(-1.75, -0.85, 55.2, 56.4, TOP, TOP + 1.5, "cabinet"),
];
export const girderLeaps: readonly Leap[] = [{ id: "to-hanger", from: { x: 0, y: TOP, z: 73.8 }, to: { x: -0.8, y: RIDE.from, z: 76.4 }, wide: 1.8, lasts: 0.6, high: 0.5 }];
export const girderGifts: readonly Gift[] = [{ what: "star", x: 20, y: ledgeAt(20), z: LEDGE.z }];
export const HANGER_STOPS: readonly Spot[] = [{ x: -0.8, y: RIDE.from, z: 77.2 }, { x: -0.8, y: 0, z: 77.2 }];
export const girderBeats: readonly Beat[] = [
  {
    id: "on-the-wire", part: PART.girders, at: at("wire", 4), idea: "A foot bridge for the signalman, high over the barges: two Telephones hang on its wire, and at its end an Ear-Horn takes down every shot. They have to be hit, and he must not be loud.", says: "They're listening up here—conserve your shots and make them count.",
    comes: [{ who: "phone", x: 24.4, y: wireAt(24.4), z: 52.4, after: 0.3 }, { who: "earhorn", x: 9.6, y: wireAt(9.6), z: 52, after: 1.6 }, { who: "phone", x: 14.4, y: wireAt(14.4), z: 51.6, after: 5 }, { who: "cloche", x: 18, y: wireAt(18), z: 52, after: 4 }, { who: "cloche", x: 12, y: wireAt(12), z: 52, after: 9, left: 3 }],
  },
  { id: "above-the-cars", part: PART.girders, after: "on-the-wire", at: at("above", 1), idea: "The road again, from the top of its girders. The wave still comes, only higher now, and strikes up between the frames: when it draws back below, he stands on a frame and not between two.", says: "The surge is rising from below—stay on the iron crossbeams.", until: { reach: at("edge", -6) } },
  { id: "rides-down", part: PART.gap, after: "above-the-cars", at: at("edge", -5), idea: "The girder that hung out of reach is now under his feet, and goes down with him in three jerks, past an eye that opens in the water and closes again.", says: "Leap onto the suspended girder—it will drop you down.", until: { flag: "girder-set" } },
];

export interface GirdersOwn {
  /** Seconds of the wave below the frames, and between which two of them it strikes now. */
  spout: number;
  /** Seconds since the hanging girder let go, or null. */
  ride: number | null;
}
export const girdersOwn = (part: number): GirdersOwn => ({ spout: SPOUT.every - SPOUT.draws - 1, ride: part > PART.gap ? 99 : null });

export function moveGirders(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { girders } } = w;
  if (isOpen(w, "above-the-cars") || (w.part === PART.gap && hero.y > TOP - 0.5 && hero.z < 70)) {
    const was = girders.spout;
    girders.spout += dt;
    if (passes(was, dt, SPOUT.every - SPOUT.draws)) {
      say(w, "spout-draws", { x: 4, y: WATER, z: hero.z });
      FRAMES.slice(1).forEach((z, i) => {
        const middle = (z + FRAMES[i]!) / 2;
        if (Math.abs(middle - hero.z) < 11) layZone(w, null, { x: 0, y: TOP, z: middle }, { kind: "spout", hw: GIRDER_TOP.half, hd: SPOUT.hd, warn: SPOUT.draws, lasts: SPOUT.lasts, damage: SPOUT.damage, tall: 2.4 });
      });
    }
    if (girders.spout >= SPOUT.every) {
      girders.spout -= SPOUT.every;
      say(w, "spout-strikes", { x: 0, y: TOP, z: hero.z });
    }
  }
  ride(w, dt);
}

function ride(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { girders } } = w;
  const hanger = w.movers.hanger!.now;
  const on = hero.on?.mover === "hanger";
  if (girders.ride === null) {
    hanger.x = -0.8 + Math.sin(w.dream * 0.9) * 0.05;
    if (!on) return;
    girders.ride = 0;
  }
  const was = girders.ride;
  const t = (girders.ride += dt);
  if (t > RIDE.ends) {
    if (was <= RIDE.ends) {
      w.flags.add("girder-set");
      say(w, "girder-set", hanger);
    }
    [hanger.x, hanger.y] = [-0.8 + Math.sin(w.dream * 1.1) * 0.12, 0];
    // The road above is out of reach now: whoever falls comes out on the girder.
    if (w.part === PART.gap && on) hero.steady = { x: -0.8, y: 0, z: 77.2, yaw: 0 };
    return;
  }
  if (passes(was, dt, RIDE.waits - 0.25)) say(w, "brake-off", { ...hanger, y: hanger.y + 1.5 });
  if (passes(was, dt, RIDE.eye)) say(w, "eye-opens", { x: -4.6, y: WATER, z: 85.5 });
  let y: number = RIDE.from;
  for (const { at: from, to } of RIDE.jerks) {
    if (passes(was, dt, from)) say(w, "girder-down", hanger);
    // It falls, and is caught hard.
    y += (to - y) * smooth(from, from + RIDE.falls, t) ** 1.5;
  }
  hanger.y = y;
}

/** On a frame while the river draws breath below. */
export function pilotGirders(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero } = w;
  if (hero.y < TOP - 0.4 || Math.abs(hero.x) > 2.2 || (!isOpen(w, "above-the-cars") && w.part !== PART.gap)) return null;
  const spout = w.zones.some(({ kind }) => kind === "spout");
  if (!spout) return null;
  const frame = FRAMES.reduce((best, z) => (Math.abs(z - hero.z) < Math.abs(best - hero.z) ? z : best));
  const to = { x: 0, z: frame };
  if (flatGap(to, hero) < 0.4) return { ...draft, ahead: 0, right: 0, dodge: false };
  const d = headingTo(hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, dodge: false };
}
