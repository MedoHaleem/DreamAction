import { BROKEN, isBetween } from "../bars";
import type { Leviathan } from "../foes/leviathan";
import { lengthOf as metresOf, pour } from "../foes/leviathan-beached";
import { CRAWLS, LONG } from "../foes/leviathan-crawl";
import { type Floor, type Leap, layZone, type Spot, type Wall, type World } from "../world";
import { type BridgeOwn, HUB, say, WATER } from "./bridge-plan";

/**
 * Where the Leviathan is beached. The landing before the far gate tears apart, and he runs and leaps over a listing scow down into
 * a drained dock beside it. It comes in after him, over the sill and all of its length, and the lock gate falls behind its tail.
 *
 * Floors that go: `strip-1` to `strip-5`, the landing cut across; the fourth is where he leaps, and goes last. `scow`, which the
 * serpent sinks. Walls: a bollard goes with its strip; `lock-gate` comes. Leaps that come: `to-scow`, `to-dock`.
 * Zones: `strip`, planks that are about to go; they burn a little.
 * It says: `strip-cracks`, `strip-falls` at the middle of each, `scow-sinks`, `sill` as it comes over it, `lock-falls`, `lock-shut`.
 */

const FAR = -1;
const Z = HUB.z;
/** Where he leaps, along x. */
export const LANE = 86.5;
/** The landing, cut across: from x to x. */
export const STRIPS = [
  { id: "strip-1", from: 69, to: 73.5 }, { id: "strip-2", from: 73.5, to: 78 }, { id: "strip-3", from: 78, to: 82 }, { id: "strip-4", from: 82, to: 89.4 }, { id: "strip-5", from: 89.4, to: 93 },
] as const;
const LANDING = { from: Z - 7, to: Z + 7 } as const;
/** In this order they go: from both ends towards the lane. The seconds are those after its bar was empty. */
const GOES = [{ strip: 0, at: 1.5 }, { strip: 4, at: 2.3 }, { strip: 1, at: 2.7 }, { strip: 2, at: 3.9 }, { strip: 3, at: 5.6 }] as const;
const CRACKS = { warn: 1.3, damage: 6 } as const;

export const SCOW = { x: LANE, z: 128.7, hw: 2.7, hd: 1.9, y: -1.12, lists: -0.3 } as const;
/** The dock: its floor, its walls inside, the sill he leaps over and the opening above it. */
export const DOCK = { x0: 78, x1: 102, z0: 133.8, z1: 155.8, y: -2.6, coping: 0.1, thick: 0.9, sill: -1.32, door: 2.4 } as const;
/** Dry stone along its middle, where no water comes. */
export const SPINE = { x: 90, hw: 1.4, z0: 138, z1: 152, y: -2.1 } as const;
export const MOORINGS = [{ x: 84.2, z: 145.6 }, { x: 95.6, z: 140.6 }, { x: 96, z: 150 }] as const;
export const MOORING = { r: 0.55, high: 1.6 } as const;
/** Where it comes to rest, and the way there: from under the scow over the sill, and round along the wall. */
const REST: Spot = { x: 90.5, y: DOCK.y, z: 153.6 };
export const ROUTE: readonly Spot[] = [
  { x: LANE, y: -7, z: 126.6 }, { x: LANE, y: -3.2, z: 128 }, { x: LANE, y: -0.95, z: 131.4 }, { x: LANE, y: -1.2, z: 133.6 }, { x: 85.6, y: DOCK.y, z: 136.2 }, { x: 82.6, y: DOCK.y, z: 139 }, { x: 80.7, y: DOCK.y, z: 143 },
  { x: 80.7, y: DOCK.y, z: 147.8 }, { x: 82.6, y: DOCK.y, z: 151.8 }, { x: 86.2, y: DOCK.y, z: 153.6 }, REST,
];
/** Metres of its way until its chest is over the sill. */
const OVER = metresOf(ROUTE.slice(0, 4));
export const BEACHED = { ...REST, heading: Math.PI / 2 };
export const BASIN = { x0: DOCK.x0, x1: DOCK.x1, z0: DOCK.z0, z1: DOCK.z1, y: DOCK.y };

const middle = ({ from, to }: { from: number; to: number }): number => (from + to) / 2;
export const dockFloors: readonly Floor[] = [
  ...STRIPS.map(({ id, from, to }): Floor => ({ shape: "box", id, x: middle({ from, to }), z: Z, hw: (to - from) / 2, hd: 7, y: FAR })),
  { shape: "box", id: "scow", x: SCOW.x, z: SCOW.z, hw: SCOW.hw, hd: SCOW.hd, y: SCOW.y, rise: SCOW.lists, tag: "scow" },
  { shape: "box", x: (DOCK.x0 + DOCK.x1) / 2, z: (DOCK.z0 + DOCK.z1) / 2, hw: (DOCK.x1 - DOCK.x0) / 2, hd: (DOCK.z1 - DOCK.z0) / 2, y: DOCK.y, tag: "dock" },
  { shape: "box", x: SPINE.x, z: (SPINE.z0 + SPINE.z1) / 2, hw: SPINE.hw, hd: (SPINE.z1 - SPINE.z0) / 2, y: SPINE.y, tag: "spine" },
];
const side = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, more: Partial<Wall> = {}): Wall => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, low, high, tag: "dock", ...more } as Wall);
const { x0, x1, z0, z1, y: LOW, coping, thick, sill, door } = DOCK;
export const dockWalls: readonly Wall[] = [
  // Bollards, high enough to stand behind. Each goes with the planks that carry it.
  ...([["strip-2", 75, -4.4], ["strip-2", 75.5, 4.6], ["strip-4", 86.8, -1.9], ["strip-4", 88, 2.4]] as const).map(([id, x, z]): Wall => ({ shape: "post", id, x, z: Z + z, r: 0.5, low: FAR, high: FAR + 1.5, tag: "bollard" })),
  side(x0 - thick, x0, z0 - thick, z1 + thick, LOW, coping), side(x1, x1 + thick, z0 - thick, z1 + thick, LOW, coping), side(x0, x1, z1, z1 + thick, LOW, coping),
  side(x0, LANE - door, z0 - thick, z0, LOW, coping), side(LANE + door, x1, z0 - thick, z0, LOW, coping),
  side(LANE - door, LANE + door, z0 - 0.5, z0, LOW, sill), side(LANE - door, LANE + door, z0 - 0.5, z0, sill, coping + 1.2, { id: "lock-gate", tag: "lock" }),
  ...MOORINGS.map(({ x, z }): Wall => ({ shape: "post", x, z, r: MOORING.r, low: LOW, high: LOW + MOORING.high, tag: "bollard" })),
];
export const dockLeaps: readonly Leap[] = [
  { id: "to-scow", from: { x: LANE, y: FAR, z: LANDING.to - 0.2 }, to: { x: LANE, y: SCOW.y, z: SCOW.z - SCOW.hd + 0.3 }, wide: 2.6 },
  { id: "to-dock", from: { x: LANE, y: SCOW.y + SCOW.lists, z: SCOW.z + SCOW.hd - 0.3 }, to: { x: LANE, y: LOW, z: z0 + 1.2 }, wide: 2.3, high: 1.5 },
];
/** The end of the way: over the landing to its edge, and down. */
export const dockPath: readonly Spot[] = [
  { x: LANE, y: FAR, z: Z }, { x: LANE, y: FAR, z: LANDING.to - 0.2 }, { x: LANE, y: SCOW.y - 0.03, z: SCOW.z - SCOW.hd + 0.3 }, { x: LANE, y: SCOW.y + SCOW.lists + 0.03, z: SCOW.z + SCOW.hd - 0.3 }, { x: LANE, y: LOW, z: z0 + 1.2 },
  { x: SPINE.x, y: LOW, z: SPINE.z0 - 0.4 }, { x: SPINE.x, y: SPINE.y, z: SPINE.z0 + 0.4 }, { x: SPINE.x, y: SPINE.y, z: 146 },
];

export interface DockOwn {
  /** Seconds since its first bar was empty, or null. */
  t: number | null;
  /** For each strip the seconds since it cracked, and since it fell: null as long as it has not. */
  strips: { cracks: number | null; falls: number | null }[];
  /** Seconds that he has been in the dock, and how far the gate has come down, 0 to 1. */
  inside: number;
  gate: number;
  /** Whether its chest has come over the sill. */
  over: boolean;
  /** Seconds since the scow went down, or null. */
  scow: number | null;
}
export const dockOwn = (): DockOwn => ({ t: null, strips: STRIPS.map(() => ({ cracks: null, falls: null })), inside: 0, gate: 0, over: false, scow: null });

const inDock = ({ x, y, z }: Spot): boolean => z > z0 - 0.2 && z < z1 + 0.2 && x > x0 - 0.2 && x < x1 + 0.2 && y < -1.4;
/** One step of the landing that breaks, and of what comes after him. */
export function moveDock(w: World<BridgeOwn>, dt: number): void {
  const { hero } = w;
  const { dock } = w.own;
  for (const strip of dock.strips) {
    if (strip.cracks !== null) strip.cracks += dt;
    if (strip.falls !== null) strip.falls += dt;
  }
  if (dock.scow !== null) dock.scow += dt;
  if (!w.flags.has(BROKEN) || w.flags.has("lock-shut")) return;
  if (dock.t === null) {
    dock.t = 0;
    w.off.delete("to-scow");
    w.off.delete("to-dock");
  }
  dock.t += dt;
  for (const [i, { strip: n, at }] of GOES.entries()) {
    const [plan, strip] = [STRIPS[n]!, dock.strips[n]!];
    const last = i === GOES.length - 1;
    const spot = { x: middle(plan), y: FAR, z: Z };
    if (strip.cracks === null && dock.t >= at) {
      strip.cracks = 0;
      say(w, "strip-cracks", spot);
      // The one he leaps from only trembles for as long as he needs it.
      if (!last) layZone(w, null, spot, { kind: "strip", hw: (plan.to - plan.from) / 2, hd: 7, turn: 0, warn: CRACKS.warn, lasts: 30, damage: CRACKS.damage, every: 1.1 });
    }
    if (strip.falls !== null || strip.cracks === null || strip.cracks < CRACKS.warn) continue;
    // No strip goes from under him, nor one that he still has to cross.
    const beyond = hero.y > FAR - 0.5 && hero.z < LANDING.to + 0.4 && (last || (plan.to <= LANE ? hero.x < plan.to + 0.35 : hero.x > plan.from - 0.35));
    if (beyond && !hero.leap) continue;
    if (last && hero.leap && hero.z < LANDING.to + 1.5) continue;
    strip.falls = 0;
    w.off.add(plan.id);
    w.zones = w.zones.filter((zone) => zone.kind !== "strip" || Math.abs(zone.x - spot.x) > 0.1);
    say(w, "strip-falls", spot);
  }
  // Whoever falls now comes out on what is still there, on the way he has to go.
  if (hero.on?.id === "scow") hero.steady = { x: LANE, y: SCOW.y - 0.15, z: SCOW.z, yaw: 0 };
  else if (inDock(hero)) hero.steady = { x: SPINE.x, y: SPINE.y, z: 145, yaw: 0 };
  else if (hero.on?.id !== undefined) hero.steady = { x: LANE, y: FAR, z: Z + 3, yaw: 0 };
  const beast = w.foes.find(isBetween) as Leviathan | undefined;
  if (inDock(hero) && hero.on) dock.inside += dt;
  if (!beast) return;
  if (!beast.own.pours) {
    if (dock.inside > 1.7 || (dock.inside > 0.2 && hero.z > z0 + 6.5)) {
      pour(beast, ROUTE);
      dock.scow = 0;
      w.off.add("scow");
      say(w, "scow-sinks", { x: SCOW.x, y: WATER, z: SCOW.z });
    }
    return;
  }
  const far = beast.own.come;
  if (!dock.over && far >= OVER) {
    dock.over = true;
    say(w, "sill", { x: LANE, y: sill, z: z0 });
  }
  // As its tail is through, the gate comes down.
  if (dock.gate === 0 && far > OVER + LONG - 4.2) say(w, "lock-falls", { x: LANE, y: 1, z: z0 });
  if (far > OVER + LONG - 4.2 && dock.gate < 1) {
    const up = dock.gate;
    dock.gate = Math.min(1, dock.gate + dt / 0.55);
    if (up < 1 && dock.gate >= 1) {
      w.off.delete("lock-gate");
      say(w, "lock-shut", { x: LANE, y: LOW, z: z0 });
    }
  }
  if (dock.gate >= 1 && beast.own.pours.t >= CRAWLS.pours.seconds) w.flags.add("lock-shut");
}
