import type { BargesOwn } from "./bridge-barges";
import type { BedOwn } from "./bridge-bed";
import type { DockOwn } from "./bridge-dock";
import type { GirdersOwn } from "./bridge-girders";
import type { HoldOwn } from "./bridge-ships";
import type { HallOwn } from "./bridge-sluices";
import type { TowerOwn } from "./bridge-tower";
import type { TramOwn } from "./bridge-tram";
import type { Foe, FloorBox, Spot, Wall, WallBox, World } from "../world";

/**
 * Numbers of the Storm Bridge that its rules and its picture share, and what its rules keep in mind.
 *
 * Movers: `hanger` (girder on cables; high above the gap until he stands on it, then it goes down with him), `span` (turns by 90 degrees), and four that carry no floor:
 * `coil-1` to `coil-3` (arches of the serpent along their own z; at y = WATER wholly out, 5 m lower hidden) and `head` (neck
 * and head, its foot at y; at WATER wholly out, 8 m lower hidden).
 * Floors that go: `tip` (its height and slope are in `own.tip.floor`, not in the plan), `neck` (torn off as the boss comes).
 * Walls that go: `false-lamp`, `false-car` (each becomes a nightmare), `barrier`, `span-near` (comes), `span-far`, `hut-door`, `jam`.
 * Zones: `wave` (the open deck, for as long as the river draws back; without damage of its own) and `bite` (the whole tipping girder).
 * What falls and what comes as the boss is beached, `bridge-dock.ts` says.
 * The fixed decks beside the span need rounded ends of radius `SPAN.rim`: its corners pass over them.
 *
 * What it says with `own` events:
 * `lamp-out` a street lamp dies, at its light. `swell` a wave breaks at the left rail only. `wave-draw` the river goes back,
 * 1.5 s before `wave-strike`, when it comes over the left rail; `wave-hit` it has him; `swept` it takes a nightmare over the edge.
 * `girder-down`, `girder-set` the hanger jerks down, and hangs. `head-up` the head rises beside the tipping girder,
 * `girder-bitten` its jaws take the girder, `girder-back` another bobs up. `lamp-passes` the other eel shines now.
 * `span-sweep` its tail comes up over the span, `span-swept` it falls on it.
 * `span-draw` the coil rises to push, `span-struck` the span turns on, `span-met` it meets the bank with a jolt.
 * `hut-coil` the serpent passes the window of the hut, `hut-door` the wind pushes its far door open.
 * `hammer-again` another crab comes, `gate-broken` it broke the wrecks, `neck-gone` the deck behind him falls into the river.
 */

/** The height of the river; the roadway lies at 0. */
export const WATER = -1.6;
/** The middle of the swinging span. Up to there the way goes along +z, and from there along +x. */
export const HUB = { x: 0, z: 116 } as const;
/** `half` is how far its arms reach, `rim` how far their rounded ends, `drum` the round middle. */
export const SPAN = { half: 12, rim: 12.7, wide: 4.2, drum: 7.5, turn: Math.PI / 2, waves: 5, first: 2.4, every: 5, draws: 1.3, eases: 1.5 } as const;
/** `lee` is how far behind a car one keeps standing. */
export const WAVES = { every: 6, draws: 1.5, crosses: 0.7, half: 4.9 as number, from: 36, to: 72, lee: 2.4, carries: 0.6, metres: 4, damage: 8 } as const;
/** Half of a car, long and wide, and how high its body is: over bonnet and boot one can shoot. */
export const CAR = { long: 2.1, wide: 0.85, high: 0.92 } as const;

const along = (x: number, z: number): WallBox => ({ shape: "box", x, z, hw: CAR.wide, hd: CAR.long, low: 0, high: CAR.high, tag: "car" });
const across = (x: number, z: number): WallBox => ({ shape: "box", x, z, hw: CAR.long, hd: CAR.wide, low: 0, high: CAR.high, tag: "car" });
export const CARS: readonly WallBox[] = [along(3.4, 39.4), along(-3.5, 41.6), along(3.5, 50.2), along(-3.4, 51.4), along(1.6, 57.2), along(-2.4, 61.6), across(1.9, 65.2), along(2.5, 68.7)];
/** Those with luggage on their roofs. */
export const LOADED: ReadonlySet<number> = new Set([0, 4, 6]);
/** Which way a car looks: one half drove into the town, the other out of it. */
export const headingOf = ({ x, hw, hd }: WallBox): number => (hw > hd ? Math.PI / 2 : x > 0 ? Math.PI : 0);
/** Where the ninth stands, the one that walks. */
export const FALSE_CAR = { x: 0.6, z: 48, turn: 0.5 } as const;
/** A box on a car, told along it from its middle: the cabin under its roof, or the luggage. */
const upon = (car: { x: number; z: number }, turn: number, from: number, to: number, hw: number, low: number, high: number, more: Partial<WallBox> = {}): WallBox => {
  const mid = (from + to) / 2;
  return { shape: "box", x: car.x + Math.sin(turn) * mid, z: car.z + Math.cos(turn) * mid, hw, hd: (to - from) / 2, turn, low, high, tag: "cabin", ...more };
};
/** What rises above the bodies of the cars. */
export const CABINS: readonly WallBox[] = [
  ...CARS.flatMap((car, i) => [upon(car, headingOf(car), -1.4, 1, 0.72, 0.9, 1.42), ...(LOADED.has(i) ? [upon(car, headingOf(car), -1.05, 0.35, 0.55, 1.42, 1.78)] : [])]),
  upon(FALSE_CAR, FALSE_CAR.turn, -0.7, 0.6, 0.55, 0.9, 1.35, { id: "false-car" }),
];

/** Street lamps along the promenade, in the order in which they go out. */
export const LAMPS: readonly { x: number; z: number }[] = [5, 9.5, 14, 18.5, 23, 27.5, 32].map((z, i) => ({ x: i % 2 ? -4.5 : 4.5, z }));
/** The one that is held by a mouth. */
export const FALSE_LAMP = { x: 0, z: 27 } as const;
/** What the town left on the promenade. */
const left = (x: number, z: number, hw: number, hd: number, high: number, turn = 0): WallBox => ({ shape: "box", x, z, hw, hd, turn, low: 0, high, tag: "left" });
export const LEFT = { kiosk: left(-6.05, -5, 0.8, 1.3, 2.4), cart: left(5.95, -4.2, 0.75, 0.85, 0.9), boat: left(-3.85, 22.8, 0.66, 2.2, 0.75, 0.1), bags: left(4.25, 18.6, 0.5, 1.7, 0.7), notice: left(3.7, 32.9, 0.52, 0.1, 1.3) } as const;
/** The winches of the span, in its own directions: four, outside its kerb and clear of its arms. */
export const WINCHES: readonly { a: number; r: number }[] = [0.92, Math.PI - 0.92, Math.PI + 0.92, -0.92].map((a) => ({ a, r: 8.4 }));
/** What stands out of the water beside the three wrecks of the sunken deck: the bus's axle, the ferry's bow, the lorry's cab. */
export const WRECKAGE: readonly Wall[] = [
  { shape: "post", x: 30.9, z: HUB.z - 3.4, r: 0.45, low: -2.1, high: -0.4, tag: "wreck" },
  { shape: "box", x: 38.6, z: HUB.z + 4.5, hw: 1.5, hd: 0.36, low: -2.1, high: 0.5, tag: "wreck" },
  { shape: "box", x: 47.1, z: HUB.z - 2.7, hw: 0.95, hd: 0.72, turn: -0.5, low: -2.1, high: 0.4, tag: "wreck" },
];
/**
 * The girder beside the pier behind the gap: no way on, but a place above the two eels, with a star at its end. `up` and `down`
 * are the leaps onto it and back.
 */
export const GIRDER = {
  x0: 4.95, x1: 7.55, z0: 95.4, z1: 103.4, y: 1.6, star: { x: 6.4, z: 101.6 },
  up: { from: { x: 3.3, z: 94.9 }, to: { x: 6.2, z: 97 } }, down: { from: { x: 5.5, z: 102.6 }, to: { x: 2.6, z: 102.6 } },
} as const;
/** The wrecks in the gate. */
export const JAM = { x: 65, z: HUB.z, hw: 0.9, hd: 5.5 } as const;

/** The parts, by name: what the rules and the picture do depends on where he is. */
export const PART = { promenade: 0, cars: 1, barges: 2, graveyard: 3, bed: 4, tower: 5, gallery: 6, girders: 7, gap: 8, span: 9, tram: 10, wheels: 11, sunken: 12, gate: 13 } as const;

export interface BridgeOwn {
  /** Metres along z that the serpent has come beside the promenade, and how many lamps are out. */
  swims: number;
  lampsOut: number;
  /** The wave: `draw` while the water goes back, `cross` while its `front` (an x) runs over the deck; `struck` counts them. */
  wave: { phase: "calm" | "draw" | "cross"; t: number; front: number; struck: number };
  swell: number;
  /** Seconds for which it still carries him, and nightmares by their ids. */
  carried: number;
  swept: Map<number, number>;
  /** The girder that tips: its own floor, which changes in every step. `tilt` is how much higher its far end is than its middle. */
  tip: { floor: FloorBox; rest: number; tilt: number; held: number };
  /** Seconds since the head rose beside the girder, or null. */
  bite: number | null;
  /** The eel whose lamp shines, by its id. */
  pair: { lit: number | null; t: number };
  span: { struck: number; t: number; moves: boolean };
  /** How fast the crab was a moment ago, and seconds without one. */
  crab: { fast: number; gone: number };
  /** Seconds that he has been in the keeper's hut. */
  hut: number;
  /** The serpent's tail across the turning span: where it falls, and the second of its blow (`WHEN.coil`). `sweeps` counts them. */
  sweep: { x: number; y: number; z: number; turn: number; t: number } | null;
  sweeps: number;
  dock: DockOwn;
  barges: BargesOwn;
  hold: HoldOwn;
  bed: BedOwn;
  tower: TowerOwn;
  girders: GirdersOwn;
  tram: TramOwn;
  hall: HallOwn;
  /** 0 to 1: how much of a metre the river stands higher than it did, from the hut until the wheels are turned. */
  flood: number;
  /** For the machine that plays: whether it waits at the gate to be charged, or runs a round first. */
  lures: boolean;
  /** Seconds for which each nightmare that walks has not been able to reach him, by its id. */
  lost: Map<number, number>;
  /** Beats whose beginning has been answered. */
  seen: Set<string>;
}

export const say = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });
export const isOpen = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
export const ofBeat = (w: World, beat: string): Foe[] => w.foes.filter((foe) => foe.beat === beat);
