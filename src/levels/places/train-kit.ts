import { deal } from "../blows";
import { kindOf } from "../bars";
import { isAloft } from "../hits";
import { footing } from "../ground";
import { type Floor, type Foe, moodOf, type Pose, type Spot, type Wall, type WallBox, type World } from "../world";
import { CEILING, HALF } from "./train-plan";

/** What all stretches of the night train have in common: its numbers, what it remembers, and what floors and walls are made with. */

/** Metres a second, and seconds. */
export const RUN = {
  /** The train at first, how it gathers speed beside the platform, and how fast it is out in the night. */
  first: 1.4, gathers: 0.4, beside: 2.9, away: 3.5, full: 26,
  /** The platform: when its first slab cracks, how fast the end behind him comes nearer, and how long a cracked one holds. */
  crumbles: { from: 0.3, fast: 5, holds: 0.6 },
  /** In front of him it breaks off as well, one slab after another, down to `past` metres beyond the open door: that is the last thing left. */
  breaks: { from: 0.6, every: 0.27, holds: 0.6, past: 7 },
  tunnel: { from: 1, lasts: 6 },
  /** A red light shows its arm so long ahead; seconds between two on the run and in the fight. */
  arms: { ahead: 1.5, run: [1.9, 1.45], fight: 4.6, damage: 14, hits: 30 },
  /** The arms that only the Stoker is tall enough for. */
  high: { from: 11, every: 11, ahead: 3.4, hits: 90, dazes: 2.2 },
  wind: 0.64,
  /** The share of a shot that nightmares feel: a Porter by his beat, all others by the part they are met in. */
  guards: { porter: 0.75, headporter: 0.58 } as Readonly<Record<string, number>>,
  deeper: { from: [5, 0.82], then: [9, 0.72], stoker: 0.92 },
  /** The other train is beside him after so many seconds, its hook in the brake van; and then he may leap. */
  robbed: { comes: 2.6, takes: 2.2, may: 3.4 },
  /** The station that does not stop: arms over the open wagon, two at once from the third on. */
  station: { first: 1.4, every: 1.9, lasts: 15 },
  /** The Conductor is worth a duel on his own train: his health in each beat, and how much of it sends him to another door: after a throw, and on the roofs even before one. */
  duels: { health: { tickets: 330, hatches: 380, broadside: 230, firstclass: 240, uncoupled: 180 } as Readonly<Record<string, number>>, leaves: 45, flees: 110 },
  /** The brake van swings out of step with him: `lines` seconds ahead it is in the middle, and he can leap onto it; `lands` seconds ahead it is `left` enough for the whole side of the torn roof. */
  sway: { wide: 3, period: 4.8, lines: 0.8, middle: 1.35, lands: 0.2, left: 1.2, shows: 1.4 },
  /** Each row starts `lag` seconds after the one before it, as a wave from the door; from swing `points` on the slanted rails lead elsewhere. */
  curve: { first: 1.5, every: 5, warn: 1, slides: 1.1, lag: 0.15, points: 2, damage: 12, hits: 22, drift: 1, shuts: 127 },
  /** The quiet place lasts at least so long. */
  quiet: 11,
  /** Once the pin was held the rest goes `hurries` times as fast. */
  boards: { from: 1.8, every: 1.35, holds: 1.1, hurries: 3 },
  /** In his last third the Stoker's fire is too much for the walls of the tender: they crack, and fall outwards. After that a gust comes from one side or the other, seen `warns` seconds before. */
  opens: { falls: 1.3, gone: 2.9 },
  gusts: { first: 3, every: 6, warns: 0.9, lasts: 1.6, push: 1.2 },
} as const;
export interface Arm {
  mover: string;
  lane: number;
  /** The height of the roof or floor that it sweeps. */
  y: number;
  z: number;
  high: boolean;
  /** Seconds since its light went red. */
  t: number;
}
export interface Amber {
  bolt: number | null;
  gone: number;
}
export interface Slide {
  side: 1 | -1;
  t: number;
  hit: number[];
}
export interface Coming {
  came: number | null;
  went: number | null;
}
/** What the picture may want to know besides the movers. */
export interface TrainOwn {
  /** How fast the world runs past, and how many metres have run past so far. */
  speed: number;
  rolled: number;
  /** 0 in the lamplight, 1 in the tunnel. */
  dark: number;
  /** How far the floor leans in the curve, -1 to 1: above 0 towards +x. */
  lean: number;
  /** Signal arms on their way, the seconds until the next, and how many there have been. */
  arms: Arm[];
  next: number;
  signals: number;
  /** How far each hatch is open, 0 to 1. */
  lids: number[];
  /** Whether a leap over the gap would land on the brake van if he ran now: the gold lamp. */
  lined: boolean;
  /** The same for the second leap, from the van to the whole side of the torn roof. */
  lands: boolean;
  /** Seconds since the walls of the tender began to give way, or null while they stand. */
  opens: number | null;
  /** A gust over the open tender: the way it blows, and its seconds; it pushes only after its warning. */
  gust: { way: 1 | -1; t: number } | null;
  /** Slabs of the platform that have cracked, and that are gone: counted from behind him, and `ahead` from its far end. */
  cracked: number;
  gone: number;
  ahead: { cracked: number; gone: number };
  /** The same for the bays of the goods wagon, and the seconds by which they go. */
  boards: { cracked: number; gone: number; t: number };
  /** On which side the tables rest: 1 at +x. */
  side: 1 | -1;
  curved: number;
  /** Swings that are over. */
  swings: number;
  /** Whoever a table has hit in this swing: nightmares by number, and -1 for him. */
  crushed: number[];
  /** Seconds until the next mast stands between the two trains. */
  mast: number;
  /** Seconds since the cord was pulled, or null while the train runs freely. */
  brake: number | null;
  /** Whatever is amber and can be shot: its bolt, or null while it is away, and for how many seconds it has been. */
  ambers: Record<string, Amber>;
  /** The hook that reaches into the mail car, in seconds of its round, and how many rounds there were. */
  hook: number;
  /** How far the curtains of the berths stand open, 0 to 1. */
  curtains: number[];
  /** The rows of coffins: the side on which they rest, whether they slide, and whom they have hit; the same for what rolls down the leaning car. */
  coffins: Slide;
  casks: Slide & { lanes: number[] };
  /** Seconds since the moon came in through each hatch, from below, or null. */
  shafts: (number | null)[];
  /** The wheels on the crane's hook: how far aside they hang, how high, and the seconds since their pin went, or null. */
  wheels: { x: number; y: number; since: number | null };
  /** The low bridge that is on its way: seconds until it is over him, or null. */
  bridge: number | null;
  /** Where the smoke lies in the saloon: its zones by number, and the seconds until one comes back. */
  smoke: { id: number; back: number }[];
  /** Seconds since each valve on the tanks was opened, or null. */
  valves: (number | null)[];
  /** Seconds since each half of the dark train began to come up, and since it began to go; null before that. */
  twin: { rear: Coming; front: Coming };
  /** Seconds since each beat began, on the dream's clock, for as long as the level goes on. */
  clocks: Record<string, number>;
}
export type Train = World<TrainOwn>;

export const own = (w: Train, what: string, at: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y, z: at.z, loud });
/** Seconds since a beat of this visit began, or null; `running` only until it is done. */
export const since = (w: Train, id: string): number | null => w.own.clocks[id] ?? null;
export const running = (w: Train, id: string): number | null => (w.beats[id]!.done === null ? since(w, id) : null);
export const wasDone = (w: Train, id: string): boolean => w.beats[id]!.done !== null;
/** Puts a mover somewhere else at once, instead of moving it there. */
export const jump = (w: Train, name: string, pose: Partial<Pose>): void => {
  const { now, was } = w.movers[name]!;
  Object.assign(now, pose);
  Object.assign(was, now);
};
/** What the train itself does to a nightmare. */
export function batter(w: Train, foe: Foe, points: number, way: [number, number, number]): void {
  const { boss, tune } = kindOf(foe);
  deal(w, foe, boss ? "trap" : "ram", { points, way, push: 1, weak: Boolean(boss) });
  if (!w.foes.includes(foe) || boss || tune.heavy || foe.mood === "stagger") return;
  moodOf(foe, "stagger");
}
export interface Box {
  x: number;
  z: number;
  hw: number;
  hd: number;
  low: number;
  high: number;
}
/** Whether a body as wide as `r` and as high as `tall` stands in a box. */
export const isIn = (at: Spot, r: number, tall: number, { x, z, hw, hd, low, high }: Box): boolean => Math.abs(at.x - x) < hw + r && Math.abs(at.z - z) < hd + r && at.y < high && at.y + tall > low;
/** Hits every nightmare in a box, but for those that `hit` names; and adds them. */
export function batterIn(w: Train, box: Box, points: number, way: [number, number, number], hit: number[] = []): void {
  for (const foe of [...w.foes]) {
    const { tune } = kindOf(foe);
    if (isAloft(foe) || foe.mood === "held" || foe.mood === "rise" || hit.includes(foe.id) || !isIn(foe, tune.radius * 0.7, tune.tall, box)) continue;
    hit.push(foe.id);
    batter(w, foe, points, way);
  }
}

/** Something amber that a shot breaks. The answer says whether it broke just now. Without `at` it is not there. */
export function amber(w: Train, name: string, at: Spot | null, dt: number, { kind = "amber", health = 6, r = 0.32 } = {}): boolean {
  const state = (w.own.ambers[name] ??= { bolt: null, gone: Infinity });
  const bolt = w.bolts.find(({ id }) => id === state.bolt);
  if (state.bolt !== null && !bolt) {
    [state.bolt, state.gone] = [null, 0];
    return true;
  }
  if (state.bolt === null) state.gone += dt;
  if (!at) {
    if (bolt) w.bolts = w.bolts.filter((one) => one !== bolt);
    state.bolt = null;
  } else if (bolt) Object.assign(bolt, at);
  else {
    state.bolt = w.ids++;
    w.bolts.push({ id: state.bolt, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 });
  }
  return false;
}
export const goneFor = (w: Train, name: string): number => w.own.ambers[name]?.gone ?? Infinity;

const LASTING = ["rear", "front", "jib", "landing"];
/** Floors with a name or a mover are no place to come back to by themselves (`isSteady`): on the dark train and on the wagons he is kept here. */
export function keepsSteady(w: Train): void {
  const { hero } = w;
  if (!hero.on || hero.leap || !LASTING.includes(hero.on.id ?? "")) return;
  const holds = [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([dx, dz]) => {
    const under = footing(w, { x: hero.x + dx!, y: hero.y, z: hero.z + dz! });
    return under !== null && Math.abs(under.y - hero.y) < 0.7;
  });
  if (holds) hero.steady = { x: hero.x, y: hero.y, z: hero.z, yaw: hero.yaw };
}

/** Out of sight, for what is not needed at present. */
export const AWAY = -300;
// ---------- What it is made of ----------

export const floor = (x: number, z0: number, z1: number, hw: number, more: Partial<Floor> = {}): Floor => ({ shape: "box", x, z: (z0 + z1) / 2, hw, hd: (z1 - z0) / 2, y: 0, ...more }) as Floor;
export const wall = (x: number, z: number, hw: number, hd: number, high: number, more: Partial<WallBox> = {}): Wall => ({ shape: "box", x, z, hw, hd, low: 0, high, ...more });
/** Side walls and a ceiling. */
export const sides = ([z0, z1]: readonly [number, number], more: Partial<WallBox> = {}, x = 0): Wall[] => [
  ...[-1, 1].map((side) => wall(x + side * (HALF + 0.1), (z0 + z1) / 2, 0.1, (z1 - z0) / 2, CEILING, more)), roof([z0, z1], more, x),
];
export const roof = ([z0, z1]: readonly [number, number], more: Partial<WallBox> = {}, x = 0): Wall => wall(x, (z0 + z1) / 2, HALF + 0.2, (z1 - z0) / 2, CEILING + 0.25, { low: CEILING, tag: "ceiling", ...more });
/** A wall across, with a doorway in the middle. */
/** A side wall with one wide door in it. */
export const sideDoor = (x: number, [z0, z1]: readonly [number, number], { z, half }: { z: number; half: number }, more: Partial<WallBox> = {}): Wall[] => [
  wall(x, (z0 + z - half) / 2, 0.1, (z - half - z0) / 2, CEILING, more), wall(x, (z + half + z1) / 2, 0.1, (z1 - z - half) / 2, CEILING, more), wall(x, z, 0.1, half, CEILING, { low: 2.7, ...more }),
];
export const DOORWAY = 1.4;
export const across = (z: number, more: Partial<WallBox> = {}, x = 0): Wall[] => [
  ...[-1, 1].map((side) => wall(x + side * ((HALF + 0.2 + DOORWAY) / 2), z, (HALF + 0.2 - DOORWAY) / 2, 0.1, CEILING, more)), wall(x, z, DOORWAY, 0.1, CEILING, { low: 2.5, ...more }),
];
export const door = (id: string, z: number, more: Partial<WallBox> = {}, x = 0): Wall => wall(x, z, DOORWAY, 0.07, 2.5, { id, tag: "door", ...more });
