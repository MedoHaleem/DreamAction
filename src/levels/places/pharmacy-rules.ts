import { HERO } from "../../arena/banisher";
import { barOf, isBetween, kindOf } from "../bars";
import { press } from "../boss";
import { FOES } from "../foes";
import { BREAKS } from "../foes/wrongname";
import { lightOf } from "../foes/wrongname-dose";
import { type Pose, type Spot, walk } from "../ground";
import { fell } from "../blows";
import { eyeOf } from "../pilot";
import { bring, RULES } from "../play";
import { chance, clamp, flatGap, type Foe, headingTo, hurt, inZone, layZone, moodOf, type Orders, passes, sees, shove, smooth, turnTo, type World } from "../world";

/**
 * What only the Endless Pharmacy does: its shelves move. Measures that the plan (`pharmacy.ts`), the rules and the
 * picture share, and one step of everything that slides, falls, stamps, opens or goes dark. +x is to his left.
 */

export const BEAT = {
  bell: "the bell over the door", ticket: "take a number", serving: "now serving", under: "under the shelves", narrow: "the aisle narrows", belt: "against the belt",
  press: "the press", quiet: "quiet, and cold", light: "the light fails", drawers: "the wall of drawers", boss: "the wrong name", cellar: "cold-collapse", dose: "unclaimed-dose",
} as const;

// ---------- Measures ----------

/** The line in the waiting hall, an arm's length to his left: twelve wait, and two of them are no patients. */
export const LINE = { x: 4.1, z: 16.4, step: 1.35, count: 12, alive: [3, 7] } as const;
export const waiterAt = (i: number): Spot => ({ x: LINE.x, y: 0, z: LINE.z + (i - 1) * LINE.step });
/** A second line beside it, which has given up on being called; the fifth of them has not. */
export const BEHIND: readonly Spot[] = [17, 18.4, 19.8, 21.3, 22.6, 24.1, 25.5, 26.9, 28.4, 29.8, 31.1].map((z, i) => ({ x: 5.3 + (i % 2) * 0.12, y: 0, z }));
export const BEHIND_ALIVE = 5;
/** Those who hold the number that is called: right below the board, with their backs to him. */
export const CALLED: readonly Spot[] = [{ x: -3.4, y: 0, z: 40.6 }, { x: 0.6, y: 0, z: 41.2 }, { x: 3.6, y: 0, z: 40.4 }];
/** Those who wait in the cold, between him and the way out. */
export const FROZEN: readonly Spot[] = [{ x: -5.8, y: -1, z: 158.4 }, { x: 5.8, y: -1, z: 159 }, { x: 0, y: -1, z: 159.6 }];
/** Belts between posts right across the hall. Nobody goes on before his number is called. */
export const ROPE = { z: 33.7, posts: [-8.4, -6, -3.6, -1.2, 1.2, 3.6, 6, 8.4], high: 0.95, snaps: 0.45 } as const;
/** The machine that gives out numbers, and the windows on both sides of the gate. */
export const MACHINE = { x: -1.3, z: 13 } as const;
export const BOOTH = { x0: 2.7, x1: 7.9, z: 42.7 } as const;
/** The board: how long it counts, when the heads turn and when their owners come. */
export const BOARD = { from: 12, to: 47, his: 48, lets: 1, counts: 1.7, turns: 1.9, comes: 2.9 } as const;
/**
 * Three small boards call for the big one, in turn. While one calls, its amber relay hangs bare; shorted, it calls nobody
 * any more. `from` is where the one it calls gets up.
 */
export const RELAYS = [
  { x: -6.4, y: 2.75, z: 36.6, from: { x: -5.4, z: 38.6 } }, { x: 6.4, y: 2.75, z: 38.4, from: { x: 5.6, z: 39.4 } }, { x: 0, y: 3.95, z: 42.75, from: { x: 0, z: 41.6 } },
] as const;
export const CALLS = { from: 3.2, bare: 2.7, every: 3.2, most: 4, extra: 3, health: 30, r: 0.3 } as const;
/** The shelf on rails that keeps coming between him and the line. */
export const RACK = { x: 2.75, hd: 1.2, high: 2.7, speed: 1.5, from: 17, to: 30.6 } as const;

/** Those who sit there: grey as the others, and they never get up. `x` and `z` are the middle of the seat, and they look into the hall. */
export const SEATS: readonly { x: number; z: number; heading: number }[] = [
  ...[18.9, 23.4, 27.1, 37.3, 39.6].map((z) => ({ x: -7.55, z, heading: Math.PI / 2 })), ...[14.4, 20.6, 24.1, 29.4].map((z) => ({ x: 7.65, z, heading: -Math.PI / 2 })),
  ...[17.1, 19.35, 25.6, 28.6].map((z) => ({ x: -4.24, z, heading: Math.PI / 2 })), ...[18.6, 27.1].map((z) => ({ x: -4.96, z, heading: -Math.PI / 2 })),
];
/** Chairs back to back in the middle of the hall: from where to where. */
export const ROWS = [[15.6, 21.6], [24.1, 30.1]] as const;
/** What stands about, outside of the lanes: half its width and depth, and how high it is. */
export const CLUTTER: readonly { what: "trolley" | "rack" | "pallet" | "ladder" | "plant" | "crates"; x: number; z: number; hw: number; hd: number; high: number; turn?: number }[] = [
  { what: "trolley", x: -2.8, z: 50.4, hw: 0.5, hd: 0.45, high: 0.7, turn: 0.35 }, { what: "trolley", x: 2.8, z: 58.6, hw: 0.5, hd: 0.45, high: 0.7, turn: -2.7 },
  { what: "rack", x: -8.7, z: 94.35, hw: 0.4, hd: 1.4, high: 6 },
  { what: "ladder", x: -3.36, z: 46.7, hw: 0.14, hd: 0.28, high: 4.2 }, { what: "crates", x: 6.55, z: -8.5, hw: 0.45, hd: 0.75, high: 0.9 }, { what: "crates", x: -6.55, z: -0.85, hw: 0.45, hd: 0.7, high: 0.5 },
  ...[[8.6, 10.35], [-8.6, 10.35], [-8.6, 42.75]].map(([x, z]) => ({ what: "plant", x: x!, z: z!, hw: 0.28, hd: 0.28, high: 1 }) as const),
  ...[-1, 1].flatMap((s) => [
    { what: "rack", x: s * 8.7, z: 120.2, hw: 0.4, hd: 2.3, high: 6 } as const,
    { what: "pallet", x: s * 8.38, z: 103.5, hw: 0.72, hd: 0.6, high: 1.6 } as const,
  ]),
];

/** The long aisle: its shelves stand on feet, and under them there is room for something flat. */
export const AISLE = { z0: 44, z1: 65, half: 3.5, deep: 1.4, gap: 0.9, high: 5.5, slots: { left: [48.5, 50.5, 52.5, 54.5, 56.3, 60.7, 62.4], right: [48, 52.6, 56.8, 58.6, 60.5, 62.4] } } as const;
const UNDER = { first: 60.7, fast: 7, least: 0.8, warn: 0.9, out: 3.6, sore: 0.8, rests: 0.9, dives: 2, tough: 1.9 } as const;

/** The aisle that narrows: pairs of shelves, each with the middle and half the width of its opening. */
export const NARROW = { z0: 65, long: 4.6, half: 1.7, hw: 1.5, high: 5, middles: [0, 0.9, -0.9, 0.8, -0.8, 0], patience: 3.4 } as const;
export const narrowEnd = NARROW.z0 + NARROW.long * NARROW.middles.length;
/** Drawers in it: in which pair, how far into it, from which side (1 is his left), and how high. */
export const SHOTS = [
  { pair: 1, z: 2.6, side: -1, low: 0.3 }, { pair: 2, z: 2.2, side: 1, low: 1.05 }, { pair: 3, z: 2.1, side: 1, low: 1.05 }, { pair: 3, z: 3.9, side: -1, low: 0.3 },
  { pair: 4, z: 2.5, side: 1, low: 0.3 }, { pair: 5, z: 2.1, side: -1, low: 1.05 }, { pair: 5, z: 3.9, side: 1, low: 0.3 },
] as const;
export const SHOT = { hw: 0.95, hd: 0.55, high: 0.45, reach: 1.9, sees: 3.6, warn: 0.7, stays: 0.9, back: 0.5, damage: 9 } as const;

/** The two belts: A carries him to his left, B back to where he came from. */
export const BELT = {
  y: 0.25, a: { z0: 96, z1: 102, half: 9, speed: 2.2 }, b: { z0: 105, z1: 117, half: 4.5, speed: 2 },
  box: { half: 0.7, high: 1.55 }, waits: 0.8, falls: 0.4, sinks: 0.5, from: 5,
} as const;
const LANES = { a: [98, 100.2], b: [-2.8, 1.1, 2.9, -0.7] } as const;
const RUN = { a: 7.4, b: [115.9, 106.2] } as const;
export const BOXES = { a: 4, b: 4 } as const;

export const PRESS = { z0: 123, z1: 127, half: 2, hd: 1.6, up: 3.3, every: 4, warns: 1.5, falls: 2.35, lands: 2.5, lifts: 3.6, damage: 20 } as const;
/** So many it has to stamp before its gate opens; or so many are gone by any means, for whoever does not get the knack of it. */
const STAMPS = { needs: 2, gone: 6, again: 1.6 } as const;

/** Beside the second belt, 2 m up: the desk where prescriptions were read. A ramp goes up to it, and one comes down again before the press. */
export const DESK = { x0: 4.9, x1: 9.1, y: 2, z0: 107.4, z1: 117.2, ramp: { x1: 7.7, z0: 102.3, z1: 122.2 } } as const;

/** The cold room lies lower than the store: a ramp down before the drawer with her name, and one up before the gate. */
export const COLD = { y: -1, down: [138.4, 143.6], up: [160.4, 164.6] } as const;
export const MARIAM = { x: 4.5, z: 146, out: 1.1, opens: 2.8, door: 7, sees: 6.5 } as const;
/** Seconds of light, of flicker and of dark. */
export const BLINK = { every: 3, flickers: 1.55, dark: 2, begins: 1.4 } as const;

/** The round hall. The wall turns, with its drawers; a drum outside of it has the only way in. */
export const ROUND = { z: 181.5, r: 13.25, drum: 14, pieces: 24, turns: Math.PI / 4, lasts: 2.3 } as const;
export const DRAWER = { count: 8, hw: 1, hd: 0.85, high: 0.95, out: 1.75, far: 2.7, knob: 0.62 } as const;
/** One drawer that nobody can shut, then one, then two at a time on opposite sides. */
const WALL = { rounds: [1, 1, 2], foes: 3, rattles: 0.8, slides: 0.3, crawls: 1.9, both: 2.5, stays: 0.6, slams: 0.14, pause: 0.4, swings: 2 } as const;
/** When the boss comes near the wall, a drawer comes up behind him: whoever shoots its knob, shoots the drawer into his back. Four of them still have their knobs. */
export const TRAP = { from: 7.6, every: 6.5, stays: 4, points: 85, dazes: 2, near: 3, count: 4 } as const;
/** All eight at once, round the hall, while the heap gets up. */
const WAVE = { apart: 0.16, stays: 0.55, far: 0.6, sweeps: 2, push: 16 } as const;
export const COUNTER = { r: 2.6, pieces: 8, high: 1.3, holds: 1.4 } as const;
/** The boxes that are piled up inside the counter, until they stand up and are somebody: half as wide, and how high, step by step. */
export const PILE = [{ half: 1.47, high: 1.48 }, { half: 1.22, high: 2.46 }, { half: 0.98, high: 3.44 }, { half: 0.6, high: 4.6 }] as const;
export const BOSS_AT = { x: 0, y: 0, z: ROUND.z + 7.4 } as const;
/**
 * Below the counter: as the first bar is empty its floor gives way and lies as a slope in the shaft under it. From there a
 * passage goes down to the cellar where the doses lie that nobody has collected, 3.8 m below the hall.
 */
export const SHAFT = { r: 3.4, half: 3.5, z0: ROUND.z - 3.5, z1: ROUND.z + 3.5, deep: 2.7 } as const;
export const PASSAGE = { half: 1.8, z0: SHAFT.z1, z1: 197, foot: 191, high: 2.9 } as const;
export const CELLAR = {
  y: -3.8, z0: 197, z1: 219, half: 11, high: 6, posts: { x: 3.3, z: [203.6, 212.4], half: 0.62 },
  belts: { from: 5.4, to: 8, z0: 200, z1: 216, up: 0.16, speed: 2.5 }, shuts: 0.7, at: { x: 0, z: 210.5 },
} as const;

/** Shelves and doors that open once: into a slot in the wall beside them, so that nobody is pushed about by them. */
const DOORS = {
  "first wall left": { shut: { x: 2.35, z: 7.98 }, moves: 4.6, seconds: 1.7 },
  "first wall right": { shut: { x: -2.35, z: 7.98 }, moves: -4.6, seconds: 1.7 },
  "second wall left": { shut: { x: 2.35, z: 8.59 }, moves: 4.6, seconds: 1.7 },
  "second wall right": { shut: { x: -2.35, z: 8.59 }, moves: -4.6, seconds: 1.7 },
  "back wall left": { shut: { x: 2.35, z: 9.2 }, moves: 4.6, seconds: 2.2 },
  "back wall right": { shut: { x: -2.35, z: 9.2 }, moves: -4.6, seconds: 2.2 },
  "hall gate": { shut: { x: 0, z: 43.7 }, moves: 4, seconds: 1.8 },
  "store gate": { shut: { x: 0, z: 137.1 }, moves: -4, seconds: 1.8 },
  "cold door": { shut: { x: 0, z: 148.1 }, moves: 2.95, seconds: 2 },
  "cold gate": { shut: { x: 0, z: 165.1 }, moves: 4, seconds: 1.8 },
} as const;
export type DoorName = keyof typeof DOORS;
/** Seconds after the bell at which each wall of the shop goes: behind the first there is one more, and one more. */
const SLIDES = { first: 0.7, second: 2.9, back: 5.1 } as const;
const isCold = (name: DoorName): boolean => name === "cold door";
export const doorNames = Object.keys(DOORS) as DoorName[];

// ---------- What it keeps in mind ----------

interface Pair {
  /** 0 shut, 1 open. */
  open: number;
  state: "shut" | "rattles" | "opens" | "open" | "shuts" | "gone";
  t: number;
}
interface Shot {
  t: number | null;
  out: number;
}
/** What runs under the shelves, while nobody can see it. */
interface Runner {
  foe: Foe;
  side: 1 | -1;
  z: number;
  to: number;
  /** Seconds since the line of light showed, or null while it still runs. */
  slit: number | null;
}
/** A drawer of the round wall that has begun to open. */
export interface Opening {
  drawer: number;
  t: number;
  knob: number | null;
  shut: boolean;
  /** Seconds until somebody crawls out, and whether anything can stop that. */
  crawls: number;
  sure: boolean;
}
export interface PharmacyOwn {
  /** Seconds of the dream since the level began. */
  clock: number;
  /** How far each door is open, 0..1. */
  doors: Record<DoorName, number>;
  bell: number | null;
  /** What the board shows, how far the heads of those it calls have turned to him, 0..1, and the seconds since it called himself. */
  board: { shows: number; t: number | null; heads: number; his: number | null };
  rack: { z: number; way: 1 | -1 };
  under: { runner: Runner | null; foe: Foe | null; out: number; dives: number; diving: number | null };
  pairs: Pair[];
  shots: Shot[];
  /** The boards that call: whether each is shorted, what its relay still stands, and its amber while it hangs bare. */
  relays: { shorted: boolean; health: number; bolt: number | null }[];
  /** Which of them calls, for how long already, and how many have come to it. */
  calls: { board: number; t: number; came: number };
  /** Seconds in the beat of the press, or null while it stays down. */
  press: number | null;
  /** How many the press has stamped, and how many of its beat are gone by any means. */
  stamped: number;
  pressed: { gone: number; wait: number; there: number };
  mariam: number | null;
  /** 1 is light, 0 is dark. */
  light: number;
  blink: number | null;
  ring: { turn: number; from: number; to: number; t: number; swings: number };
  /** The drawers of the round wall: how far each is out, in metres. */
  drawers: number[];
  wall: { open: Opening[]; t: number; round: number; came: number; last: number };
  trap: { drawer: number; t: number; knob: number | null; hit: number | null } | null;
  trapWait: number;
  /** How many drawers still have a knob for him. */
  knobs: number;
  /** Seconds since all drawers began to shoot out, one after the other, as the last one gets up; or null. */
  wave: number | null;
  /** Seconds the boss has leant on each piece of the counter. */
  counter: number[];
  /** Seconds since the boss broke, or null. */
  caves: number | null;
  /** Seconds since the shutter at the foot of the passage began to fall, or null. */
  shutter: number | null;
  /** 1 is light in the cellar, 0 is dark. */
  cellar: number;
}
type Pharmacy = World<PharmacyOwn>;

const says = (w: Pharmacy, what: string, at: { x: number; y?: number; z: number }, loud?: number): void =>
  void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? w.hero.y, z: at.z, ...(loud === undefined ? {} : { loud }) });
const isDone = (w: Pharmacy, beat: string): boolean => w.beats[beat]!.done !== null;
const isOn = (w: Pharmacy, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
const set = (w: Pharmacy, name: string, x: number, y: number, z: number, turn = 0): void => void Object.assign(w.movers[name]!.now, { x, y, z, turn });
const inHall = (a: number, r: number): Spot => ({ x: Math.sin(a) * r, y: 0, z: ROUND.z + Math.cos(a) * r });

// ---------- Movers, where they stand ----------

const pairMovers = (i: number): [string, string] => [`shelf left ${i + 1}`, `shelf right ${i + 1}`];
const faceOf = (i: number, side: 1 | -1, open: number): number => (NARROW.middles[i]! + side * NARROW.half) * smooth(0, 1, open);
export const boxNames = [...Array.from({ length: BOXES.a }, (_, i) => `box a${i + 1}`), ...Array.from({ length: BOXES.b }, (_, i) => `box b${i + 1}`)];
export const shotNames = SHOTS.map((_, i) => `shot ${i + 1}`);
export const drawerNames = Array.from({ length: DRAWER.count }, (_, i) => `drawer ${i + 1}`);
/** The heading of a drawer from the middle of the round hall, before the wall turns. */
export const drawerTurn = (i: number): number => ((i + 0.5) / DRAWER.count) * Math.PI * 2;

export const movers: Record<string, Pose> = Object.fromEntries([
  ...doorNames, "rack", ...NARROW.middles.flatMap((_, i) => pairMovers(i)), ...shotNames, ...boxNames, "press", "mariam", "ring", ...drawerNames,
].map((name) => [name, { x: 0, y: 0, z: 0, turn: 0 }]));

function placeDoors(w: Pharmacy): void {
  for (const name of doorNames) {
    const { shut, moves } = DOORS[name];
    set(w, name, shut.x + moves * smooth(0, 1, w.own.doors[name]), isCold(name) ? COLD.y : 0, shut.z);
  }
}
/** `deep` is how far the last pair has sunk, which goes down with him like a lift. */
export function placePairs(w: Pharmacy, deep = 0): void {
  const { pairs, shots } = w.own;
  pairs.forEach(({ open }, i) => {
    const z = NARROW.z0 + NARROW.long * (i + 0.5);
    const [left, right] = pairMovers(i);
    const y = i === pairs.length - 1 && deep > 0 ? -deep : 0;
    set(w, left, faceOf(i, 1, open) + NARROW.hw, y, z);
    set(w, right, faceOf(i, -1, open) - NARROW.hw, y, z);
  });
  SHOTS.forEach(({ pair, z, side, low }, i) => {
    const face = faceOf(pair, side, pairs[pair]!.open);
    set(w, shotNames[i]!, face + side * (SHOT.hw + 0.02 - shots[i]!.out * SHOT.reach), low, NARROW.z0 + NARROW.long * pair + z);
  });
}
function placeRound(w: Pharmacy): void {
  const { ring, drawers } = w.own;
  set(w, "ring", 0, 0, ROUND.z, ring.turn);
  drawers.forEach((out, i) => {
    const a = ring.turn + drawerTurn(i);
    const { x, z } = inHall(a, ROUND.r + DRAWER.hd - out);
    set(w, drawerNames[i]!, x, 0, z, a);
  });
}
const knobAt = (w: Pharmacy, i: number): Spot => ({ ...inHall(w.own.ring.turn + drawerTurn(i), ROUND.r - w.own.drawers[i]! - 0.12), y: DRAWER.knob });

export function create(w: Pharmacy): PharmacyOwn {
  const past = (beat: string): number => Number(isDone(w, beat));
  const turned = past(BEAT.drawers) ? ROUND.turns : 0;
  const own: PharmacyOwn = {
    clock: 0,
    doors: {
      "first wall left": past(BEAT.bell), "first wall right": past(BEAT.bell), "second wall left": past(BEAT.bell), "second wall right": past(BEAT.bell), "back wall left": past(BEAT.bell), "back wall right": past(BEAT.bell), "hall gate": w.part > 2 ? 0 : past(BEAT.serving), "store gate": 0, "cold door": past(BEAT.quiet), "cold gate": past(BEAT.light),
    },
    bell: past(BEAT.bell) ? 9 : null,
    board: { shows: past(BEAT.serving) ? BOARD.his : BOARD.from, t: null, heads: past(BEAT.serving), his: past(BEAT.serving) ? 9 : null },
    rack: { z: 20, way: 1 },
    under: { runner: null, foe: null, out: 0, dives: 0, diving: null },
    pairs: NARROW.middles.map(() => ({ open: 0, state: past(BEAT.narrow) ? "gone" : "shut", t: 0 })),
    shots: SHOTS.map(() => ({ t: null, out: 0 })),
    relays: RELAYS.map(() => ({ shorted: past(BEAT.serving) === 1, health: CALLS.health, bolt: null })), calls: { board: -1, t: 0, came: 0 },
    press: past(BEAT.press) ? 0 : null, stamped: 0, pressed: { gone: 0, wait: 0, there: 0 },
    mariam: past(BEAT.quiet) ? 9 : null,
    light: 1, blink: null,
    ring: { turn: turned, from: turned, to: turned, t: ROUND.lasts, swings: 0 },
    drawers: drawerNames.map(() => 0),
    wall: { open: [], t: 0, round: 0, came: 0, last: -1 },
    trap: null, trapWait: 4, knobs: TRAP.count, wave: null,
    counter: Array.from({ length: COUNTER.pieces }, () => 0),
    caves: null, shutter: null, cellar: 1,
  };
  w.own = own;
  if (!turned) w.off.add("ring door");
  w.off.add("cellar door");
  if (past(BEAT.serving)) w.off.add("queue belt");
  if (past(BEAT.light)) FROZEN.forEach((_, i) => w.off.add(`frozen ${i + 1}`));
  placeDoors(w);
  placePairs(w);
  placeRound(w);
  moveBoxes(w, 0);
  set(w, "rack", RACK.x, 0, own.rack.z);
  set(w, "press", 0, own.press === null ? 0 : PRESS.up, (PRESS.z0 + PRESS.z1) / 2);
  set(w, "mariam", MARIAM.x + 0.55 - (own.mariam === null ? 0 : MARIAM.out), COLD.y, MARIAM.z);
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return own;
}

// ---------- One step ----------

/** Other places for those who would rise right beside him. In the hall it is somebody else who turns out to be no patient. */
const ELSEWHERE: Readonly<Record<string, readonly { x: number; z: number }[]>> = {
  [BEAT.ticket]: Array.from({ length: LINE.count }, (_, i) => waiterAt(i + 1)),
  [BEAT.belt]: [{ x: 0, z: 121 }, { x: 3.4, z: 121.4 }, { x: -6.8, z: 119.8 }, { x: 0, z: 103.5 }],
  [BEAT.press]: [{ x: -6.2, z: 119.6 }, { x: 3.4, z: 119 }, { x: -4.8, z: 134.8 }, { x: 4.8, z: 134.8 }],
  [BEAT.light]: [{ x: -5.6, z: 159.2 }, { x: 5.6, z: 159.2 }, { x: 0, z: 151 }, { x: -6, z: 152.4 }, { x: 6, z: 152.4 }],
};
function keepAway(w: Pharmacy): void {
  for (const [beat, spots] of Object.entries(ELSEWHERE)) {
    const state = w.beats[beat]!;
    if (state.begun === null || state.queue.length === 0) continue;
    state.queue = state.queue.map((one) => {
      if (flatGap(one, w.hero) > 4.6) return one;
      const free = spots.find((at) => flatGap(at, w.hero) > 5 && !state.queue.some((other) => flatGap(other, at) < 1.5) && !w.foes.some((foe) => flatGap(foe, at) < 1.5));
      return free ? { ...one, ...free } : one;
    });
  }
}

/** Where grey figures stand among whom one more may turn out to be no patient. */
const CROWD = [...Array.from({ length: LINE.count }, (_, i) => ({ name: `standing ${i + 1}`, at: waiterAt(i + 1) })), ...BEHIND.map((at, i) => ({ name: `behind ${i + 1}`, at }))];
/** Radians from the one he looks at, and metres from him, at which the next one stirs. */
const FLANK = { off: (80 * Math.PI) / 180, near: 6, far: 9 } as const;
/** Nobody can look at both: the next one of the hall is a figure that he has passed already, and it creaks as it leaves its place. */
function flank(w: Pharmacy): void {
  const state = w.beats[BEAT.ticket]!;
  const [next, ...others] = state.queue;
  if (!next || !w.foes.some(({ beat }) => beat === BEAT.ticket)) return;
  const { hero } = w;
  const first = w.foes.filter(({ beat }) => beat === BEAT.ticket).reduce((a, b) => (flatGap(b, hero) < flatGap(a, hero) ? b : a));
  const way = headingTo(hero, first);
  const worth = (at: Spot): number => {
    const gap = flatGap(at, hero);
    return Math.max(0, FLANK.off - Math.abs(turnTo(way, headingTo(hero, at)))) * 6 + Math.max(0, FLANK.near - gap, gap - FLANK.far) * 2 + (gap < 4.6 ? 50 : 0);
  };
  const free = CROWD.filter(({ name, at }) => !w.off.has(name) && !others.some((other) => flatGap(other, at) < 0.1));
  if (free.length === 0) return;
  const { at } = free.reduce((a, b) => (worth(b.at) < worth(a.at) ? b : a));
  state.queue = [{ ...next, x: at.x, z: at.z }, ...others];
}

/** What shots are worth in each beat: each idea shall be seen before its last nightmare falls. In the cold they are frozen through. */
const GUARDS: Readonly<Record<string, number>> = { [BEAT.ticket]: 0.42, [BEAT.serving]: 0.6, [BEAT.under]: 1.3, [BEAT.belt]: 1.4, [BEAT.press]: 0.42, [BEAT.light]: 0.32, [BEAT.drawers]: 2 };
function guardThem(w: Pharmacy): void {
  for (const foe of w.foes) if (foe.who === "queuer" || foe.who === "blister") foe.guard ??= GUARDS[foe.beat] ?? 1;
}

const opens = (w: Pharmacy, name: DoorName): boolean => {
  switch (name) {
    case "first wall left":
    case "first wall right": return w.own.bell !== null && w.own.bell > SLIDES.first;
    case "second wall left":
    case "second wall right": return w.own.bell !== null && w.own.bell > SLIDES.second;
    case "back wall left":
    case "back wall right": return w.own.bell !== null && w.own.bell > SLIDES.back;
    case "hall gate": return w.own.board.his !== null && w.own.board.his > BOARD.lets;
    // Frozen shut: the way goes round it, through the glass house.
    case "store gate": return false;
    case "cold door": return w.own.mariam !== null && w.own.mariam > MARIAM.door - 0.9;
    case "cold gate": return isDone(w, BEAT.light);
  }
};
/** While the light fails the cold door is shut behind him, so that he has to stay with them in the dark. Nor does the hall let him through to the aisle again, when he comes into it from the other side. */
const locks = (w: Pharmacy, name: DoorName): boolean => (name === "hall gate" && w.part > 2) || (name === "cold door" && isOn(w, BEAT.light) && w.hero.z > DOORS[name].shut.z + 0.8);
function moveDoors(w: Pharmacy, dt: number): void {
  const { doors, bell } = w.own;
  if (bell !== null) w.own.bell = bell + dt;
  else if (w.hero.z > 0.2) {
    w.own.bell = 0;
    says(w, "bell", { x: 0, y: 2.4, z: 0.4 });
  }
  for (const name of doorNames) {
    const was = doors[name];
    const { seconds } = DOORS[name];
    const shut = { ...DOORS[name].shut, y: isCold(name) ? COLD.y + 1 : w.hero.y };
    if (locks(w, name)) {
      doors[name] = Math.max(0, was - dt / 0.7);
      if (was === 1 && isCold(name)) says(w, "shelf slides", shut, 1.2);
      if (was > 0 && doors[name] === 0 && isCold(name)) says(w, "shelf slams", shut);
      continue;
    }
    if (was >= 1 || !opens(w, name)) continue;
    doors[name] = Math.min(1, was + dt / seconds);
    if (was === 0) says(w, "shelf slides", shut);
    if (doors[name] === 1) says(w, "shelf stands", shut);
  }
  if (!w.flags.has("back wall") && doors["back wall left"] > 0.55) w.flags.add("back wall");
  placeDoors(w);
}

/** Figures that stand about, until one of them is something else. */
const FIGURES = [
  ...Array.from({ length: LINE.count }, (_, i) => ({ name: `standing ${i + 1}`, at: waiterAt(i + 1) })), ...BEHIND.map((at, i) => ({ name: `behind ${i + 1}`, at })),
  ...CALLED.map((at, i) => ({ name: `called ${i + 1}`, at })), ...FROZEN.map((at, i) => ({ name: `frozen ${i + 1}`, at })),
];
function moveHall(w: Pharmacy, dt: number): void {
  const { board, rack } = w.own;
  for (const { name, at } of FIGURES) if (!w.off.has(name) && w.foes.some(({ who, home }) => who === "queuer" && flatGap(home, at) < 0.1)) w.off.add(name);
  if (w.beats[BEAT.ticket]!.begun !== null && !isDone(w, BEAT.serving)) {
    const [lo, hi] = [RACK.from, RACK.to];
    rack.z += rack.way * RACK.speed * dt;
    if ((rack.z > hi && rack.way > 0) || (rack.z < lo && rack.way < 0)) {
      rack.way = rack.way > 0 ? -1 : 1;
      says(w, "rack turns", { x: RACK.x, z: rack.z }, 0.6);
    }
    set(w, "rack", RACK.x, 0, rack.z);
  }
  if (isDone(w, BEAT.serving)) {
    // The next number is his own, and now everybody in the hall looks at him.
    if (board.his === null) {
      Object.assign(board, { his: 0, shows: BOARD.his });
      says(w, "his number", { x: 0, y: 5, z: 43 }, 1.4);
    }
    board.his = (board.his ?? 0) + dt;
    return;
  }
  if (!isOn(w, BEAT.serving)) return;
  const was = board.t ?? 0;
  board.t = was + dt;
  const shown = Math.round(BOARD.from + (BOARD.to - BOARD.from) * clamp(board.t / BOARD.counts, 0, 1));
  if (shown !== board.shows) {
    board.shows = shown;
    if (shown === BOARD.to) says(w, "now serving", { x: 0, y: 5, z: 43 }, 1.4);
    else if (shown % 3 === 0) says(w, "board counts", { x: 0, y: 5, z: 43 }, 0.7);
  }
  if (passes(was, dt, BOARD.turns)) says(w, "heads turn", { x: 0, y: 1.6, z: 38 });
  if (passes(was, dt, BOARD.comes)) {
    w.off.add("queue belt");
    says(w, "belts snap", { x: 0, y: 0.9, z: ROPE.z });
  }
  board.heads = smooth(BOARD.turns, BOARD.turns + 0.35, board.t);
  moveCalls(w, dt);
}

/** One board after the other calls: its cover opens, its amber hangs bare, and one more gets up below it. */
function moveCalls(w: Pharmacy, dt: number): void {
  const { relays, calls, board } = w.own;
  const mine = w.foes.filter(({ beat }) => beat === BEAT.serving);
  for (const [i, relay] of relays.entries()) {
    if (relay.bolt === null) continue;
    const bolt = w.bolts.find(({ id }) => id === relay.bolt);
    relay.health = bolt?.health ?? 0;
    if (bolt) continue;
    Object.assign(relay, { shorted: true, bolt: null });
    says(w, "board shorts", RELAYS[i]!, 1.4);
    // The next one takes over at once: it is seen where to look.
    calls.t = Math.max(calls.t, CALLS.every - 1.8);
  }
  if (relays.every(({ shorted }) => shorted)) {
    if (w.flags.has("boards shorted")) return;
    w.flags.add("boards shorted");
    // Whom nobody calls any more, nobody has called.
    const { queue } = w.beats[BEAT.serving]!;
    queue.length = 0;
    for (const foe of mine) fell(w, foe, false, "away");
    return;
  }
  if (board.t! < CALLS.from) return;
  const was = calls.t;
  calls.t += dt;
  const { board: now } = calls;
  if (now >= 0 && passes(was, dt, CALLS.bare)) {
    const { bolt } = relays[now]!;
    w.bolts = w.bolts.filter(({ id }) => id !== bolt);
    relays[now]!.bolt = null;
    if (bolt !== null) says(w, "relay shuts", RELAYS[now]!, 0.7);
  }
  if (now >= 0 && calls.t < CALLS.every) return;
  const next = [1, 2, 3].map((d) => (now + d) % RELAYS.length).find((i) => !relays[i]!.shorted)!;
  const { from, x, y, z } = RELAYS[next]!;
  const at = { x, y, z };
  const id = w.ids++;
  w.bolts.push({ ...at, was: { ...at }, id, kind: "relay", by: -1, vx: 0, vy: 0, vz: 0, r: CALLS.r, damage: 0, t: 0, lasts: 1e6, weight: 0, homes: 0, health: relays[next]!.health, leaves: null, ghost: true, push: 0 });
  relays[next]!.bolt = id;
  Object.assign(calls, { board: next, t: 0 });
  says(w, "board calls", at, 1.2);
  // The first three have come by themselves.
  if (now < 0 || calls.came >= CALLS.extra || mine.length + w.beats[BEAT.serving]!.queue.length >= CALLS.most) return;
  const spot = [from, ...RELAYS.map((one) => one.from)].find((one) => flatGap(one, w.hero) > 4.6 && !w.foes.some((foe) => flatGap(foe, one) < 1.2));
  if (!spot) return;
  calls.came++;
  bring(w, { who: "queuer", ...spot, y: 0 }, BEAT.serving);
}

const lineX = (side: 1 | -1): number => side * (AISLE.half + AISLE.deep / 2);
/** Under the shelves again: it leaves the level for so long, with all that it has left. */
function goUnder(w: Pharmacy, foe: Foe, side: 1 | -1): void {
  const { under } = w.own;
  const { hero } = w;
  if (w.foes.includes(foe)) w.foes.splice(w.foes.indexOf(foe), 1);
  // Where he looks, and some six metres away: he shall see the light before it comes.
  const worth = (z: number): number => {
    const at = { x: side * AISLE.half, z };
    const gap = flatGap(at, hero);
    return Math.abs(turnTo(hero.yaw, headingTo(hero, at))) * 2.5 + Math.abs(gap - 6) * 0.5 + (gap < 4.4 ? 9 : 0) + (Math.abs(z - foe.z) < 1.9 ? 4 : 0);
  };
  const slots = AISLE.slots[side > 0 ? "left" : "right"];
  const to = under.foe === null ? UNDER.first : slots.reduce<number>((a, b) => (worth(b) < worth(a) ? b : a), slots[0]);
  under.runner = { foe, side, z: foe.z, to, slit: null };
  Object.assign(under, { foe, out: 0, diving: null });
  says(w, "goes under", { x: lineX(side), z: foe.z });
}
function comeOut(w: Pharmacy, { foe, side, to }: Runner): void {
  const at = { x: side * (AISLE.half - 0.3), y: 0, z: to };
  Object.assign(foe, at, { was: { ...at }, home: { ...at }, heading: (-side * Math.PI) / 2, vx: 0, vz: 0, vy: 0, kx: -side * 5, kz: 0, lost: 0 });
  moodOf(foe, "chase");
  w.foes.push(foe);
  w.own.under.runner = null;
  says(w, "comes out", at, 1.2);
}
function moveUnder(w: Pharmacy, dt: number): void {
  const { under } = w.own;
  if (!isOn(w, BEAT.under)) return;
  const { runner } = under;
  if (runner) {
    if (runner.slit === null) {
      const left = runner.to - runner.z;
      const before = Math.floor(runner.z);
      runner.z += clamp(left, -UNDER.fast * dt, UNDER.fast * dt);
      if (Math.floor(runner.z) !== before) says(w, "runs under", { x: lineX(runner.side), z: runner.z }, 0.7);
      under.out += dt;
      if (Math.abs(left) > 0.01 || under.out < UNDER.least) return;
      runner.slit = 0;
      layZone(w, null, { x: runner.side * 2.7, y: 0, z: runner.to }, { kind: "slit", hw: 0.9, hd: 1, warn: UNDER.warn, lasts: 0.12, damage: 8, push: 4, tall: 0.9 });
      says(w, "slit glows", { x: runner.side * AISLE.half, z: runner.to });
      return;
    }
    if ((runner.slit += dt) < UNDER.warn) return;
    under.out = 0;
    comeOut(w, runner);
    return;
  }
  const { foe } = under;
  if (!foe) {
    const first = w.foes.find(({ beat }) => beat === BEAT.under);
    if (!first) return;
    // The first of its kind stands more, or nobody would see it go back under.
    first.health *= UNDER.tough;
    goUnder(w, first, 1);
    return;
  }
  if (!w.foes.includes(foe)) {
    w.flags.add("nothing under the shelves");
    return;
  }
  under.out += dt;
  if (under.diving !== null) {
    const side = foe.x > 0 ? 1 : -1;
    // Flat on the floor and half gone: little of it is left to be hit.
    foe.guard = 0.4;
    if (foe.mood !== "chase") under.diving = null;
    else if ((under.diving += dt) > 1.6 || Math.abs(foe.x) > AISLE.half + 0.25) goUnder(w, foe, side);
    else {
      // Its own mind goes on thinking of him; this is what its legs do.
      foe.t = 0;
      foe.heading += turnTo(foe.heading, (side * Math.PI) / 2) * 0.2;
      walk(w, foe, side * 4.6, 0, kindOf(foe).tune.radius, AISLE.gap - 0.1, dt);
    }
    return;
  }
  foe.guard = GUARDS[BEAT.under]!;
  const sore = under.out > UNDER.rests && foe.health < kindOf(foe).tune.health * UNDER.tough * UNDER.sore ** (under.dives + 1);
  if ((under.out < UNDER.out && !sore) || under.dives >= UNDER.dives || foe.mood !== "chase") return;
  under.dives++;
  under.diving = 0;
  says(w, "dives", foe);
}

function movePairs(w: Pharmacy, dt: number): void {
  const { pairs, shots } = w.own;
  const { hero } = w;
  if ((!w.beats[BEAT.under]!.begun || isDone(w, BEAT.narrow)) && pairs.every(({ state }) => state === "gone" || state === "shut")) return;
  const may = isDone(w, BEAT.under);
  pairs.forEach((pair, i) => {
    const [z0, z1] = [NARROW.z0 + NARROW.long * i, NARROW.z0 + NARROW.long * (i + 1)];
    const middle = { x: NARROW.middles[i]!, y: 0, z: (z0 + z1) / 2 };
    const go = (state: Pair["state"], what?: string): void => {
      [pair.state, pair.t] = [state, 0];
      if (what) says(w, what, middle);
    };
    pair.t += dt;
    const within = hero.z > z0 - 0.45 && hero.z < z1 + 0.45;
    switch (pair.state) {
      case "shut":
        if (may && hero.z > z0 - NARROW.long - 0.1) go("rattles", "shelf rattles");
        break;
      case "rattles":
        if (pair.t > 0.35) go("opens", "shelf slides");
        break;
      case "opens":
        pair.open = Math.min(1, pair.open + dt / 0.75);
        if (pair.open === 1) go("open");
        break;
      case "open":
        if (hero.z > z1 + 0.5) go("shuts", "shelf slides");
        else if (hero.z < z0 + 0.3) pair.t = 0;
        else if (passes(pair.t - dt, dt, NARROW.patience)) {
          says(w, "shelf rattles", middle, 1.3);
          layZone(w, null, middle, { kind: "squeeze", hw: NARROW.half, hd: NARROW.long / 2, warn: 1, lasts: 0.15, damage: 12, tall: 2 });
        } else if (pair.t > NARROW.patience + 1) go("shuts", "shelf slides");
        break;
      case "shuts": {
        // It holds as long as he is between them, and squeezes him on.
        const least = within ? 0.3 : 0;
        const was = pair.open;
        pair.open = Math.max(Math.min(was, least), was - dt / 0.6);
        if (within && passes(pair.t - dt, dt, 2)) {
          pair.t = 0;
          if (hurt(w, 8, { x: hero.x, z: hero.z - 1 })) shove(w, { x: hero.x, z: hero.z - 1 }, 6);
        }
        if (pair.open === 0) go("gone", "shelf slams");
        break;
      }
      case "gone":
    }
  });
  SHOTS.forEach(({ pair, z, side, low }, i) => {
    const one = shots[i]!;
    const at = { x: faceOf(pair, side, pairs[pair]!.open), y: 0, z: NARROW.z0 + NARROW.long * pair + z };
    if (one.t === null) {
      const { state, open } = pairs[pair]!;
      if ((state !== "open" && (state !== "opens" || open < 0.55)) || hero.z < at.z - SHOT.sees || hero.z > at.z) return;
      one.t = 0;
      says(w, "drawer rattles", { ...at, y: low });
      layZone(w, null, { ...at, x: faceOf(pair, side, 1) - side * SHOT.hw }, { kind: "drawer", hw: SHOT.hw, hd: SHOT.hd, warn: SHOT.warn, lasts: 0.12, damage: SHOT.damage, push: 5, tall: 2 });
      return;
    }
    const was = one.t;
    one.t += dt;
    if (passes(was, dt, SHOT.warn)) says(w, "drawer shoots", { ...at, y: low }, 1.2);
    const { warn, stays, back } = SHOT;
    one.out = one.t < warn + stays ? clamp((one.t - warn) / 0.1, 0, 1) : 1 - smooth(warn + stays, warn + stays + back, one.t);
  });
  placePairs(w);
}

/** Where a box on a belt is, so many seconds after its turn began. */
function boxAt(belt: "a" | "b", lane: number, t: number): Spot {
  const { waits, falls, sinks, y, from } = BELT;
  const long = belt === "a" ? RUN.a * 2 : RUN.b[0] - RUN.b[1];
  const { speed } = BELT[belt];
  const goes = clamp(t - waits - falls, 0, long / speed) * speed;
  const down = clamp((t - waits) / falls, 0, 1);
  const sunk = clamp((t - waits - falls - long / speed) / sinks, 0, 1);
  const high = y + from * (1 - down * down) - sunk * (BELT.box.high + 0.1);
  return belt === "a" ? { x: -RUN.a + goes, y: high, z: lane } : { x: lane, y: high, z: RUN.b[0] - goes };
}
const turnOf = (belt: "a" | "b"): number => BELT.waits + BELT.falls + BELT.sinks + (belt === "a" ? RUN.a * 2 : RUN.b[0] - RUN.b[1]) / BELT[belt].speed;
function moveBoxes(w: Pharmacy, dt: number): void {
  const { clock } = w.own;
  const close = w.hero.z > 86 && w.hero.z < 128 && Math.abs(w.hero.x) < 11;
  if (!close && dt > 0) return;
  for (const belt of ["a", "b"] as const) {
    const turn = turnOf(belt);
    for (let i = 0; i < BOXES[belt]; i++) {
      const name = `box ${belt}${i + 1}`;
      const all = clock + (i / BOXES[belt]) * turn;
      const [round, t] = [Math.floor(all / turn), all % turn];
      const lanes = LANES[belt];
      const at = boxAt(belt, lanes[(i + round) % lanes.length]!, t);
      set(w, name, at.x, at.y, at.z);
      // It covers whoever stands behind it, but not him from his own eyes.
      const [dx, dz] = [at.x - w.hero.x, at.z - w.hero.z];
      if (dx * Math.sin(w.hero.yaw) + dz * Math.cos(w.hero.yaw) < BELT.box.half && Math.hypot(dx, dz) < 5) w.off.add(`cover ${name}`);
      else w.off.delete(`cover ${name}`);
      // A new one: it did not fly back there.
      if (t < dt) {
        w.movers[name]!.was = { ...w.movers[name]!.now };
        layZone(w, null, { ...at, y: BELT.y }, { kind: "falling box", r: 0.95, warn: BELT.waits + BELT.falls * 0.8, lasts: 0.12, damage: 8, tall: 2 });
      }
      if (dt > 0 && passes(t - dt, dt, BELT.waits + BELT.falls)) says(w, "box lands", { ...at }, 0.8);
      if (dt > 0 && passes(t - dt, dt, turn - BELT.sinks)) says(w, "box sinks", { ...at }, 0.5);
    }
  }
}
/** Belts take along whoever stands on them. */
function moveBelts(w: Pharmacy, dt: number): void {
  const ride = (body: Foe | typeof w.hero, r: number, tall: number): void => {
    const tag = body.on?.tag;
    if (tag === "belt a") walk(w, body, BELT.a.speed, 0, r, tall, dt);
    else if (tag === "belt b") walk(w, body, 0, -BELT.b.speed, r, tall, dt);
    else if (tag === "cellar belt left") walk(w, body, 0, CELLAR.belts.speed, r, tall, dt);
    else if (tag === "cellar belt right") walk(w, body, 0, -CELLAR.belts.speed, r, tall, dt);
  };
  if (!w.hero.leap) ride(w.hero, HERO.radius, RULES.hero.tall);
  for (const foe of w.foes) {
    const { radius, tall, flies } = kindOf(foe).tune;
    if (!flies) ride(foe, radius, tall);
  }
}

function movePress(w: Pharmacy, dt: number): void {
  const { own, hero } = w;
  const middle = { x: 0, y: 0, z: (PRESS.z0 + PRESS.z1) / 2 };
  if (own.press === null) {
    if (!isOn(w, BEAT.press)) return;
    own.press = PRESS.lifts;
    says(w, "press lifts", middle);
  }
  if (hero.z > PRESS.z1 + 16 || Math.abs(hero.x) > 14) return;
  feedPress(w, dt);
  const was = own.press % PRESS.every;
  own.press += dt;
  const t = own.press % PRESS.every;
  const { warns, falls, lands, lifts, up } = PRESS;
  if (passes(was, dt, warns)) {
    says(w, "press warns", middle);
    layZone(w, null, middle, { kind: "press", hw: PRESS.half, hd: PRESS.hd, warn: lands - warns, lasts: 0.1, damage: PRESS.damage, push: 6, tall: 2.5 });
  }
  if (passes(was, dt, lands)) says(w, "press lands", middle, 1.5);
  if (passes(was, dt, lifts)) says(w, "press lifts", middle);
  const y = t < falls ? up : t < lands ? up * (1 - ((t - falls) / (lands - falls)) ** 2) : t < lifts ? 0 : up * smooth(lifts, PRESS.every, t);
  set(w, "press", 0, y, middle.z);
  // It meets heads before it meets the floor, and whoever it meets it would push aside.
  if (t < falls || t >= lands || y > 2) return;
  const stamp = { id: -1, kind: "", by: -1, ...middle, hw: PRESS.half, hd: PRESS.hd, warn: 0, lasts: 0, damage: 0, every: null, t: 0, hit: null };
  if (inZone(stamp, hero, 0.1)) hurt(w, PRESS.damage, middle, 6);
  for (const foe of [...w.foes]) {
    if (kindOf(foe).boss || !inZone(stamp, foe, 0.1)) continue;
    says(w, "press flattens", foe, 1.4);
    fell(w, foe, true, "shot");
    if (foe.beat === BEAT.press) own.stamped++;
  }
}
/** It wants two. Until it has them, one more keeps coming from beyond it; then its gate opens, and who is left is let go. */
function feedPress(w: Pharmacy, dt: number): void {
  const { own } = w;
  const { pressed } = own;
  if (!isOn(w, BEAT.press)) return;
  const { queue } = w.beats[BEAT.press]!;
  const mine = w.foes.filter(({ beat }) => beat === BEAT.press);
  pressed.gone += Math.max(0, pressed.there - mine.length);
  pressed.there = mine.length;
  if (own.stamped >= STAMPS.needs || pressed.gone >= STAMPS.gone) {
    if (w.flags.has("stamped")) return;
    w.flags.add("stamped");
    says(w, "press is done", { x: 0, y: 2, z: PRESS.z1 }, 1.2);
    queue.length = 0;
    for (const foe of mine) fell(w, foe, false, "away");
    return;
  }
  pressed.wait = queue.length > 0 || mine.length >= 2 ? 0 : pressed.wait + dt;
  if (pressed.wait < STAMPS.again) return;
  pressed.wait = 0;
  // From whichever side of the press he is not on, so that it has to come through below it.
  const z = w.hero.z < (PRESS.z0 + PRESS.z1) / 2 ? 130.6 : 119.4;
  const x = [-1.2, 1.2, 0].find((x) => flatGap({ x, z }, w.hero) > 4.4 && !mine.some((foe) => flatGap(foe, { x, z }) < 1.2));
  if (x === undefined) return;
  pressed.there++;
  bring(w, { who: "queuer", x, y: 0, z }, BEAT.press);
}

/** Nobody waits for the next one longer than it takes to look round. A phone rings before it comes. */
function hurry(w: Pharmacy, beat: string): void {
  const { queue, begun } = w.beats[beat]!;
  const next = queue[0];
  if (!next || begun === null) return;
  const t = w.time - begun;
  if (!w.foes.some((foe) => foe.beat === beat) && (next.after ?? 0) > t + 0.9) queue[0] = { ...next, after: t + 0.9 };
  if (next.who === "phone" && passes(t, 1 / 60, (queue[0]!.after ?? 0) - 0.8)) says(w, "it rings", { x: next.x, y: 1.6 + COLD.y, z: next.z }, 1.3);
}

function moveCold(w: Pharmacy, dt: number): void {
  const { own, hero } = w;
  if (own.mariam === null) {
    if (isOn(w, BEAT.quiet) && Math.hypot(hero.x - MARIAM.x, hero.z - MARIAM.z) < MARIAM.sees) {
      own.mariam = 0;
      says(w, "her drawer opens", { x: MARIAM.x, y: 0, z: MARIAM.z });
    }
  } else if (own.mariam < 9) {
    own.mariam += dt;
    if (own.mariam > MARIAM.door) w.flags.add("her drawer");
    set(w, "mariam", MARIAM.x + 0.55 - MARIAM.out * smooth(0, MARIAM.opens, own.mariam), COLD.y, MARIAM.z);
  }
  if (!isOn(w, BEAT.light)) {
    if (own.blink !== null) says(w, "light returns", { x: 0, y: 4, z: 157 });
    [own.blink, own.light] = [null, 1];
    w.flags.delete("dark");
    return;
  }
  hurry(w, BEAT.light);
  own.blink ??= BLINK.begins;
  const was = own.blink % BLINK.every;
  own.blink += dt;
  const t = own.blink % BLINK.every;
  if (passes(was, dt, BLINK.flickers)) says(w, "light flickers", { x: 0, y: 4, z: 157 });
  if (passes(was, dt, BLINK.dark)) says(w, "light fails", { x: 0, y: 4, z: 157 });
  if (t < was) says(w, "light returns", { x: 0, y: 4, z: 157 }, 0.7);
  const dark = t >= BLINK.dark;
  own.light = dark ? 0 : t < BLINK.flickers ? 1 : Math.floor(t * 16) % 2 ? 0.35 : 0.9;
  if (dark) w.flags.add("dark");
  else w.flags.delete("dark");
  if (!dark) return;
  // Nobody can look at what he does not see: those who stand still for a look come on now, whatever they think of it.
  for (const foe of w.foes) {
    if (foe.who !== "queuer" || foe.mood !== "chase" || flatGap(foe, hero) < 1.9 || Math.hypot(foe.pace.ahead, foe.pace.left) > 1) continue;
    const way = Math.atan2(hero.x - foe.x, hero.z - foe.z);
    const { radius, tall } = FOES.queuer.tune;
    foe.heading += turnTo(foe.heading, way) * 0.2;
    foe.way += 5.5 * dt;
    walk(w, foe, Math.sin(way) * 5.5, Math.cos(way) * 5.5, radius, tall, dt);
  }
}

/** An amber knob on a drawer. The answer is its number: gone means that he shot it. */
function hangKnob(w: Pharmacy, drawer: number): number {
  const at = knobAt(w, drawer);
  const id = w.ids++;
  w.bolts.push({ ...at, was: { ...at }, id, kind: "knob", by: -1, vx: 0, vy: 0, vz: 0, r: 0.32, damage: 0, t: 0, lasts: 1e6, weight: 0, homes: 0, health: 6, leaves: null, ghost: true, push: 0 });
  return id;
}
/** Whether a knob was shot, or he leans on it; otherwise it goes along with its drawer. */
function isPushed(w: Pharmacy, knob: number, drawer: number): boolean {
  const bolt = w.bolts.find(({ id }) => id === knob);
  if (!bolt) return true;
  Object.assign(bolt, knobAt(w, drawer));
  if (flatGap(bolt, w.hero) > 0.85) return false;
  takeKnob(w, knob);
  return true;
}
const takeKnob = (w: Pharmacy, knob: number | null): void => void (w.bolts = w.bolts.filter(({ id }) => id !== knob));

function turnRing(w: Pharmacy, dt: number): void {
  const { ring } = w.own;
  if (ring.t >= ROUND.lasts) return;
  ring.t = Math.min(ROUND.lasts, ring.t + dt);
  ring.turn = ring.from + (ring.to - ring.from) * smooth(0, ROUND.lasts, ring.t);
  if (ring.t === ROUND.lasts) says(w, "ring stands", { x: 0, z: ROUND.z - ROUND.r }, 1.2);
}
/** The first drawer opens where he looks, the later ones beside him: he has to turn. */
function nextDrawer(w: Pharmacy): number {
  const { hero, own } = w;
  const wish = own.wall.round === 0 ? 0.35 : 1.35;
  const worth = (i: number): number => {
    const at = knobAt(w, i);
    return Math.abs(Math.abs(turnTo(hero.yaw, headingTo(hero, at))) - wish) + (flatGap(at, hero) < 5 ? 5 : 0) + (i === own.wall.last ? 9 : 0) + chance(w) * 0.5;
  };
  return own.drawers.map((_, i) => ({ i, much: worth(i) })).reduce((a, b) => (b.much < a.much ? b : a)).i;
}
/** One step of an open drawer. The answer is whether it goes on. */
function moveDrawer(w: Pharmacy, one: Opening, dt: number): boolean {
  const { wall, drawers, ring } = w.own;
  const { rattles, slides, slams, stays } = WALL;
  const { drawer: i, crawls } = one;
  const was = one.t;
  one.t += dt;
  const at = knobAt(w, i);
  if (passes(was, dt, rattles)) {
    says(w, "drawer opens", at, 1.2);
    if (!one.sure) one.knob = hangKnob(w, i);
  }
  if (one.shut || one.t > crawls + stays) {
    drawers[i] = Math.max(0, drawers[i]! - (DRAWER.out * dt) / (one.shut ? slams : 0.6));
    if (drawers[i]! > 0) return true;
    says(w, one.shut ? "drawer slams" : "drawer shuts", at, one.shut ? 1.4 : 0.8);
    return false;
  }
  drawers[i] = DRAWER.out * smooth(rattles, rattles + slides, one.t);
  if (one.knob !== null && isPushed(w, one.knob, i)) {
    Object.assign(one, { knob: null, shut: true });
    return true;
  }
  if (!passes(was, dt, crawls)) return true;
  takeKnob(w, one.knob);
  one.knob = null;
  // Of the last two only one had somebody in it.
  if (wall.came >= WALL.foes) return true;
  wall.came++;
  const a = ring.turn + drawerTurn(i);
  const { x, z } = inHall(a, ROUND.r - DRAWER.out - 0.65);
  bring(w, { who: "blister", x, y: 0, z, heading: a + Math.PI }, BEAT.drawers);
  says(w, "crawls out", at);
  return true;
}
function moveWall(w: Pharmacy, dt: number): void {
  const { wall, ring } = w.own;
  if (!isOn(w, BEAT.drawers)) return;
  if (ring.to === 0) {
    Object.assign(ring, { from: 0, to: ROUND.turns, t: 0 });
    // What was the way in is a way into the dark now: a shutter falls before it.
    w.off.delete("ring door");
    says(w, "ring turns", { x: 0, z: ROUND.z }, 1.4);
  }
  if (ring.t < ROUND.lasts) return;
  if (wall.round > WALL.swings) {
    // From the third on, the wall does not stand still any more; its gap keeps clear of the way in.
    if (ring.swings === 0) says(w, "ring turns", { x: 0, z: ROUND.z }, 1.1);
    ring.swings += dt;
    ring.turn = ROUND.turns + (Math.PI / 8) * (1 - Math.cos(ring.swings * 0.9));
  }
  if (wall.open.length > 0) {
    wall.open = wall.open.filter((one) => moveDrawer(w, one, dt));
    wall.t = 0;
    return;
  }
  wall.t += dt;
  const mine = w.foes.filter(({ beat }) => beat === BEAT.drawers).length;
  const count = WALL.rounds[wall.round];
  if (count === undefined || wall.came >= WALL.foes) {
    if (mine === 0 && wall.t > 0.6) w.flags.add("all drawers shut");
    return;
  }
  if (wall.t < WALL.pause || mine > 1) return;
  const first = nextDrawer(w);
  const half = DRAWER.count / 2;
  const both = count > 1 ? [first, (first + half) % DRAWER.count] : [first];
  wall.open = both.map((drawer) => ({ drawer, t: 0, knob: null, shut: false, crawls: count > 1 ? WALL.both : WALL.crawls, sure: wall.round === 0 }));
  Object.assign(wall, { last: first, round: wall.round + 1 });
  for (const drawer of both) says(w, "drawer rattles", knobAt(w, drawer), 1.2);
}

/** Whoever has his back to the wall as its drawers shoot out goes with them: it does not hurt, and he sees what comes from further in. */
function sweep(w: Pharmacy, i: number): void {
  const { hero, own } = w;
  const out = Math.hypot(hero.x, hero.z - ROUND.z);
  const a = Math.atan2(hero.x, hero.z - ROUND.z);
  const off = own.drawers.map((_, k) => Math.abs(turnTo(own.ring.turn + drawerTurn(k), a)));
  if (out < ROUND.r - WAVE.sweeps || off.some((one) => one < off[i]!)) return;
  shove(w, inHall(a, ROUND.r + 1), WAVE.push);
}
function moveBoss(w: Pharmacy, dt: number): void {
  const { own } = w;
  if (!isOn(w, BEAT.boss)) return;
  const { begun } = w.beats[BEAT.boss]!;
  if (w.time - begun! < 0.02) {
    // On the other side of the counter, wherever he stands.
    const a = Math.atan2(w.hero.x, w.hero.z - ROUND.z) + Math.PI;
    const at = inHall(a, BOSS_AT.z - ROUND.z);
    const state = w.beats[BEAT.boss]!;
    state.queue = state.queue.map((one) => ({ ...one, ...at, heading: a + Math.PI }));
    says(w, "heap gathers", at, 1.4);
    w.off.add("pile");
    // A hair before its first drawer, or that one would never have its moment.
    own.wave = -0.001;
    layZone(w, null, at, { kind: "heap", r: 4, warn: 2, lasts: 0.15, damage: 6, push: 11, tall: 3 });
  }
  const boss = w.foes.find(({ who }) => who === "wrongname");
  const { tune } = FOES.wrongname;
  if (boss && boss.mood !== "rise" && !isBetween(boss)) {
    own.counter.forEach((leant, i) => {
      const name = `counter ${i + 1}`;
      if (w.off.has(name)) return;
      const at = inHall(((i + 0.5) / COUNTER.pieces) * Math.PI * 2, COUNTER.r);
      const gap = flatGap(boss, at) - tune.radius;
      if (gap < 1.25) own.counter[i] = leant + dt * (boss.attack === null ? 1 : 1.6);
      if (own.counter[i]! < COUNTER.holds && boss.health > barOf(boss).health * (0.66 - ((i * 3) % COUNTER.pieces) * 0.05)) return;
      w.off.add(name);
      says(w, "counter breaks", { ...at, y: 0.7 }, 1.4);
    });
  }
  if (own.wave !== null) {
    const was = own.wave;
    own.wave += dt;
    own.drawers = own.drawers.map((_, i) => {
      const t = own.wave! - i * WAVE.apart;
      if (passes(was - i * WAVE.apart, dt, 0)) {
        says(w, "drawer shoots", knobAt(w, i), 0.7);
        sweep(w, i);
      }
      return DRAWER.out * WAVE.far * smooth(0, 0.14, t) * (1 - smooth(WAVE.stays, WAVE.stays + 0.3, t));
    });
    if (own.wave > DRAWER.count * WAVE.apart + WAVE.stays + 0.4) own.wave = null;
    return;
  }
  moveTrap(w, boss, dt);
}
function moveTrap(w: Pharmacy, boss: Foe | undefined, dt: number): void {
  const { own } = w;
  const { drawers, ring } = own;
  const { trap } = own;
  if (!trap) {
    own.trapWait = Math.max(0, own.trapWait - dt);
    if (!boss || boss.mood === "rise" || own.knobs === 0 || own.trapWait > 0 || flatGap(boss, { x: 0, z: ROUND.z }) < TRAP.from) return;
    const a = Math.atan2(boss.x, boss.z - ROUND.z);
    const drawer = drawers.map((_, i) => ({ i, off: Math.abs(turnTo(ring.turn + drawerTurn(i), a)) })).reduce((x, y) => (y.off < x.off ? y : x)).i;
    Object.assign(ring, { from: ring.turn, to: ring.turn + turnTo(ring.turn + drawerTurn(drawer), a), t: ROUND.lasts * 0.45 });
    own.trap = { drawer, t: 0, knob: null, hit: null };
    says(w, "drawer waits", knobAt(w, drawer), 1.2);
    return;
  }
  const { drawer } = trap;
  trap.t += dt;
  if (trap.hit !== null) {
    trap.hit += dt;
    drawers[drawer] = trap.hit < 1.1 ? DRAWER.far * clamp(trap.hit / 0.12, 0, 1) : DRAWER.far * (1 - smooth(1.1, 1.9, trap.hit));
    if (trap.hit > 1.9) [own.trap, own.trapWait] = [null, TRAP.every];
    return;
  }
  if (trap.knob === null && ring.t >= ROUND.lasts) trap.knob = hangKnob(w, drawer);
  if (trap.knob !== null && isPushed(w, trap.knob, drawer)) {
    Object.assign(trap, { knob: null, hit: 0 });
    const front = inHall(ring.turn + drawerTurn(drawer), ROUND.r - DRAWER.far);
    says(w, "drawer shoots", front, 1.5);
    if (!boss || flatGap(boss, front) > TRAP.near || boss.attack === "collapse") return;
    says(w, "drawer strikes him", { ...front, y: 1 }, 1.6);
    own.knobs--;
    press(w, boss, TRAP.points, TRAP.dazes);
    return;
  }
  if (trap.t < TRAP.stays) return;
  takeKnob(w, trap.knob);
  [own.trap, own.trapWait] = [null, TRAP.every * 0.5];
}

/** The counter goes first, then the floor under it; whoever comes down hears the shutter fall behind him. */
function moveCellar(w: Pharmacy, dt: number): void {
  const { own, hero } = w;
  const boss = w.foes.find(({ who }) => who === "wrongname");
  if (own.caves === null) {
    if (!boss || !isBetween(boss)) return;
    Object.assign(own, { caves: 0, trap: null, wave: null, drawers: own.drawers.map(() => 0) });
    says(w, "counter sinks", { x: 0, y: 0.6, z: ROUND.z }, 1.4);
  }
  const was = own.caves!;
  own.caves = was + dt;
  if (boss && isBetween(boss)) {
    // It is dragged in over the counter, and its boxes go down with the floor.
    if (own.caves < BREAKS.falls) {
      const k = 1 - Math.exp(-dt * 5);
      Object.assign(boss, { x: boss.x + (0 - boss.x) * k, z: boss.z + (ROUND.z - boss.z) * k });
    } else if (passes(was, dt, BREAKS.gone)) Object.assign(boss, { x: CELLAR.at.x, y: CELLAR.y, z: CELLAR.at.z, vy: 0, on: null });
  }
  if (passes(was, dt, 0.35)) for (let i = 0; i < COUNTER.pieces; i++) {
    const name = `counter ${i + 1}`;
    if (w.off.has(name)) continue;
    w.off.add(name);
    says(w, "counter breaks", { ...inHall(((i + 0.5) / COUNTER.pieces) * Math.PI * 2, COUNTER.r), y: 0.7 }, 0.8);
  }
  if (passes(was, dt, BREAKS.falls)) {
    w.off.add("counter floor");
    says(w, "floor gives way", { x: 0, y: -0.5, z: ROUND.z }, 1.6);
  }
  if (own.shutter === null && hero.z > CELLAR.z0 + 1.1 && hero.y < CELLAR.y + 1) {
    own.shutter = 0;
    w.off.delete("cellar door");
    w.flags.add("in the cellar");
    says(w, "shutter falls", { x: 0, y: CELLAR.y + 1.5, z: CELLAR.z0 }, 1.4);
  } else if (own.shutter !== null) {
    own.shutter += dt;
    if (passes(own.shutter - dt, dt, CELLAR.shuts)) says(w, "shutter shuts", { x: 0, y: CELLAR.y + 0.2, z: CELLAR.z0 }, 1.3);
  }
  const lit = own.cellar;
  own.cellar = boss && w.won === null ? lightOf(boss) : 1;
  const middle = { x: 0, y: CELLAR.y + 4.5, z: (CELLAR.z0 + CELLAR.z1) / 2 };
  if (lit === 1 && own.cellar < 1) says(w, "light flickers", middle, 1.2);
  if (lit > 0 && own.cellar === 0) says(w, "light fails", middle, 1.2);
  if (lit === 0 && own.cellar > 0) says(w, "light returns", middle);
}

export function step(w: Pharmacy, dt: number): void {
  w.own.clock += dt;
  keepAway(w);
  flank(w);
  guardThem(w);
  moveDoors(w, dt);
  moveHall(w, dt);
  moveUnder(w, dt);
  movePairs(w, dt);
  moveBoxes(w, dt);
  moveBelts(w, dt);
  movePress(w, dt);
  moveCold(w, dt);
  if (w.won !== null) return;
  turnRing(w, dt);
  moveWall(w, dt);
  moveBoss(w, dt);
  moveCellar(w, dt);
  placeRound(w);
}

const turnsAt = 6.5 / 60;
/** The same steps, though he looks another way. */
function looking(w: Pharmacy, orders: Orders, to: number): Orders {
  const yaw = w.hero.yaw + clamp(turnTo(w.hero.yaw, to), -turnsAt, turnsAt);
  const d = orders.yaw - yaw;
  const { ahead, right } = orders;
  return { ...orders, yaw, eye: eyeOf(w, yaw, orders.pitch), ahead: ahead * Math.cos(d) + right * Math.sin(d), right: right * Math.cos(d) - ahead * Math.sin(d), fire: orders.fire && Math.abs(turnTo(yaw, to)) < 0.02 };
}
const walking = (orders: Orders, way: number): Orders => ({ ...orders, ahead: Math.cos(way - orders.yaw), right: -Math.sin(way - orders.yaw) });

/**
 * What a person would do who sees all this: looks after what runs below the shelves, goes round in the round hall while its
 * drawers rattle, holds fire until they are below the press, and steps out of the way of boxes and drawers.
 */
export function pilot(w: Pharmacy, orders: Orders): Orders {
  const { hero, own } = w;
  const { runner } = own.under;
  if (runner && isOn(w, BEAT.under)) {
    const at = { x: runner.side * AISLE.half, z: runner.z };
    const gap = flatGap(at, hero);
    const way = headingTo(hero, at);
    const seen = looking(w, orders, way);
    return gap < 4.6 ? walking(seen, way + Math.PI) : gap > 8 || runner.slit === null ? walking(seen, Math.abs(hero.x) > 1.4 ? headingTo(hero, { x: 0, z: hero.z + 0.5 }) : 0) : { ...seen, ahead: 0, right: 0 };
  }
  const relay = isOn(w, BEAT.serving) ? w.bolts.find(({ kind }) => kind === "relay") : undefined;
  if (relay && !orders.dodge && !w.foes.some((foe) => flatGap(foe, hero) < 3.6)) {
    // As long as an amber hangs bare it goes before those who are still some steps away.
    const way = headingTo(hero, relay);
    const seen = looking(w, orders, way);
    const down = Math.atan2(hero.y + 1.65 - relay.y, flatGap(relay, hero));
    const pitch = hero.pitch + clamp(down - hero.pitch, -turnsAt, turnsAt);
    return { ...seen, pitch, eye: eyeOf(w, seen.yaw, pitch), aim: true, fire: Math.abs(turnTo(seen.yaw, way)) < 0.03 && Math.abs(pitch - down) < 0.03 };
  }
  if (isOn(w, BEAT.drawers) && !w.foes.some((foe) => sees(w, hero, foe))) {
    const a = Math.atan2(hero.x, hero.z - ROUND.z);
    const way = headingTo(hero, inHall(a + 0.4, 6.4));
    const knob = w.bolts.some(({ kind }) => kind === "knob");
    return walking(looking(w, orders, knob ? orders.yaw : way), way);
  }
  if (isOn(w, BEAT.boss) && !w.foes.some(({ mood }) => mood !== "rise") && !orders.dodge) {
    // Nobody turns his back on what gets up there.
    const at = w.foes[0] ?? w.beats[BEAT.boss]!.queue[0] ?? { x: 0, z: ROUND.z };
    const seen = looking(w, orders, headingTo(hero, at));
    return flatGap(at, hero) < 9 && Math.hypot(hero.x, hero.z - ROUND.z) < ROUND.r - 2 ? walking(seen, headingTo(at, hero)) : { ...seen, ahead: 0, right: 0 };
  }
  if (own.caves !== null && isOn(w, BEAT.cellar)) {
    // The gold on the edge of the hole says where it goes on, once it has fallen in.
    const down = hero.y < -0.5;
    const to = !down && own.caves < BREAKS.falls + 0.4 ? null : !down ? { x: 0, z: ROUND.z } : hero.z < PASSAGE.z0 + 0.5 && Math.abs(hero.x) > 0.8 ? { x: 0, z: PASSAGE.z0 } : { x: 0, z: CELLAR.z0 + 3 };
    const seen = looking(w, orders, headingTo(hero, to ?? { x: 0, z: ROUND.z }));
    return to ? { ...walking(seen, headingTo(hero, to)), sprint: true, fire: false, dodge: false } : { ...seen, ahead: 0, right: 0, fire: false };
  }
  if (isOn(w, BEAT.press) && w.time - w.beats[BEAT.press]!.begun! < 30 && !w.foes.some((foe) => foe.z < PRESS.z0 - 0.2 && flatGap(foe, hero) < 6)) {
    const beyond = w.foes.filter(({ z }) => z > PRESS.z0 - 0.2);
    // Not under the stamp while they still have to come through below it, and no shot before they are there.
    if ((beyond.length > 0 || w.beats[BEAT.press]!.queue.length > 1) && hero.z < PRESS.z0 + 0.4) {
      const waits = { x: 0, z: PRESS.z0 - 3.6 };
      // He looks aside until they stand below it, and then at them, so that there they stay.
      const lured = beyond.some(({ z }) => z < PRESS.z1 - 1);
      const seen = looking(w, orders, lured ? 0 : 1.15);
      return { ...(flatGap(waits, hero) > 0.5 ? walking(seen, headingTo(hero, waits)) : { ...seen, ahead: 0, right: 0 }), fire: false, aim: false };
    }
  }
  const draft = Math.abs(turnTo(hero.yaw, orders.yaw)) > turnsAt ? looking(w, orders, orders.yaw) : orders;
  if (hero.z < NARROW.z0 || hero.z > BELT.b.z1 + 1 || Math.abs(hero.x) > 11 || hero.y > 2 || w.foes.length > 0 || orders.dodge) return draft;
  const things = [
    ...boxNames.slice(BOXES.a).map((name) => ({ ...w.movers[name]!.now, hw: BELT.box.half, hd: BELT.box.half })).filter(({ y }) => y > -1 && y < 2),
    ...shotNames.map((name, i) => ({ ...w.movers[name]!.now, hw: SHOT.hw, hd: SHOT.hd, out: own.shots[i]!.out })).filter(({ out }) => out > 0.1),
  ];
  const free = (x: number): boolean => !things.some((one) => one.z > hero.z - 0.6 && one.z - one.hd < hero.z + 3.4 && Math.abs(one.x - x) < one.hw + 0.5);
  if (free(hero.x)) return draft;
  const to = [0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, 3.4, -3.4].map((d) => hero.x + d).find((x) => Math.abs(x) < (hero.z > BELT.b.z0 - 1 ? BELT.b.half - 0.4 : NARROW.half) && free(x));
  if (to === undefined) return draft;
  return walking(draft, Math.atan2(to - hero.x, 0.35));
}
