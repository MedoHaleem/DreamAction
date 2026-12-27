import { type BossOwn, press } from "../boss";
import { kindOf } from "../bars";
import { type BellOwn, blowsLeft } from "../foes/bell";
import type { Winder } from "../foes/winder";
import { footing, into, isClear } from "../ground";
import { deal, fell } from "../blows";
import { isAloft } from "../hits";
import { type Bolt, clamp, type Foe, headingTo, hurt, inZone, moodOf, passes, type Pose, smooth, type Spot, strikeUp, tell, turnTo, type World, type Zone } from "../world";
import { at, BOARDS, CHAINS, CLOCKS, DEG, FLIGHTS, HANDS, HINGE, HOUSE, MASTERS, MEET, off, PENDULUM, PERCHES, PLATE, RIDE, STAIR, TREADS, TURN, WHEELS, WINDOW, Y } from "./stairwell-plan";
import { hasBegun, HURRY, isDone, isOn, rateOf, say as own, ticked } from "./stairwell-beat";
import { movers as behindMovers } from "./stairwell-behind-plan";
import { createWorks, placeWorks, stepWorks, type Works } from "./stairwell-behind-rules";
import { BARS, BARS_NAMES, type BarsName, barsMovers, RISES } from "./stairwell-gates";
import { movers as underMovers, OUT, QUICK } from "./stairwell-under-plan";
import { createUnder, placeUnder, stepUnder, type Under } from "./stairwell-under-rules";

/**
 * What only the clock tower does: it keeps a beat, and everything that moves in it moves on that beat. The shaft and the dial are here;
 * `stairwell-behind-rules.ts` has what lies behind its wall, `stairwell-under-rules.ts` what lies outside and under the dial.
 */

/** One of the forty clocks. */
export interface ClockState {
  silent: boolean;
  /** Seconds until it falls silent after the one it goes by, or null. */
  hush: number | null;
  /** What there is to shoot at on one that leads, for as long as the clocks are the matter. */
  heart: Bolt | null;
  /** Its bird, for as long as it can be shot, and the strip of floor that it threatens. */
  bolt: Bolt | null;
  zone: Zone | null;
}
export interface ChainState {
  cut: boolean;
  /** The cuckoo that hacks at it, how often it has been hacked, and the health of its cuckoo as it began. */
  foe: number | null;
  hacks: number;
  health: number;
  /** The first of them is nearly through as he comes, and parts even if its cuckoo is driven off: so he sees what they are after. */
  sure: boolean;
}
export interface Tower {
  /** Beats on the clock of the tower. One falls on every whole one; how fast they go says `rateOf`. */
  t: number;
  /** Metres of the pendulum from the middle, towards the gap where they are above 0. */
  swing: number;
  /** The twelve little doors: how far they are open, 0 to 1, for how long, and behind which one something lives. */
  doors: { open: number; t: number | null; lived: number; seen: Set<number> };
  /** How far each step of the second stair has come out of the wall, 0 to 1. */
  treads: number[];
  treadsFrom: number | null;
  clocks: ClockState[];
  /** The big hand among the clocks: a share of its round, 0 to 1. It strikes as it comes round, at `next` on this clock. */
  round: number;
  next: number | null;
  /** Seconds since the last strike, or null, and the clocks that struck then. */
  struck: number | null;
  birds: readonly number[];
  chains: ChainState[];
  /** The cuckoos that have been at a chain: none goes back to one. */
  held: Set<number>;
  /** Metres by which the inner side of the hanging stair has sunk. */
  sag: number;
  /**
   * `run` is how fast the hands go, 0 to 1; `warn` how near they are to moving on, 0 to 1. `tick` counts the seconds of a tick
   * of the big one alone, its warning with it; `ticked` is when the last one began.
   */
  hands: { run: number; warn: number; move: number | null; marks: number; hit: Map<number, number>; tick: number | null; ticked: number };
  gates: Record<GateName, number>;
  /** Those that have begun to open for good. */
  opened: Set<GateName>;
  aligned: Set<string>;
  /** Seconds that he has stood at the open louvre and looked out. */
  gazes: number;
  /** How far each flight between the balcony and the hanging stair has come out, 0 to 1, and when the first did. */
  flights: number[];
  flightsFrom: number | null;
  /** Seconds for which nobody could meet a nightmare, by its number. */
  away: Map<number, number>;
  /** The bars of the new stretches, 0 down to 1 up. */
  bars: Record<BarsName, number>;
  works: Works;
  under: Under;
}

/** The gates of the old way, and the beats that open them. */
const GATES = { grille: "cuckoo", case: "clocks", drawbridge: "wheel", hatch: "chains" } as const;
type GateName = keyof typeof GATES;

const LAUNCH = { every: 8, open: 2.2, damage: 12, lasts: 0.15 } as const;
/** Seconds for which the little doors stand open. */
const DOORS_STAY = 1.6;
/**
 * A clock that leads has a heart of amber: its points, how large it is, and how many seconds the others take, one after the other,
 * to fall silent after it. Three shots of the revolver with all its loading,
 * or six grains of the Nightlight, which goes along the wall like a hose.
 */
const HEART = { health: 24, r: 0.3, each: 0.13 } as const;
const HACKS = 5;
/** Seconds for which the hanging stair has to be held, twenty of its hurried beats: with every one of them the hatch at its end sinks a notch, as far as `opens`, and then for good. */
export const HOLD = { seconds: 15, opens: 0.4 } as const;
/** Degrees around the shaft that the first cuckoos do not fly past. */
const STAYS = TURN.grille + 7;
export const LOUVRE = at(WINDOW.r, WINDOW.deg, Y.hanging);
/** The share of a shot that the first Winder feels at most until he winds himself for the first time, and less the fewer points he has left: what he is about has to be seen. */
const FRESH = 0.45;
/** The share of every shot that a nightmare feels, by the part it comes in: the works wind them tighter the nearer they are to the beat. */
const HARDENS: Readonly<Record<number, number>> = { 3: 0.8, 4: 0.7, 5: 0.65, 6: 0.65, 7: 0.65, 8: 0.65, 9: 0.65, 10: 0.75, 11: 0.7, 12: 0.75 };
/** Instead of a cuckoo: the one that hacked at this chain has let go of it, or has cut it. */
const GONE = -1;
/** Seconds after which the attic door swings open: as the first step falls. */
const OPENS = 0.35;
const BLADE = { damage: 14, foes: 30 } as const;
const HAND = { damage: 12, push: 6, foes: 14, minute: 26, hour: -17, warn: 1.3, moves: 3.2, turns: 180 } as const;
/**
 * After the last mark the big hand goes on by itself, a tick at a time and each on a beat: how far, how long it flashes before
 * and how quickly it goes, and how many beats lie between two. What it costs him, and the Toll; and how long the Toll then
 * reels. Where it would strike him it waits until nothing else does so within `apart` seconds.
 */
export const ESCAPE = { turns: 30, warn: 1, jerks: 0.24, every: 3, damage: 16, presses: 50, dazes: 0.9, apart: 1.2 } as const;
/** Where the hands stand at first: well away from where he comes on to the dial. */
const HANDS_AT = { minute: TURN.foot + 100, hour: TURN.foot + 215 } as const;

/**
 * How far the pendulum is out at a time, and how high its blade is then. It begins on the side of the ledge, so that it is there
 * again, right beside him, as he comes past.
 */
export const swingAt = (t: number): number => -Math.cos((t * Math.PI * 2) / PENDULUM.period) * PENDULUM.far;
export const bladeAt = (out: number): Spot => at(out, PENDULUM.deg, PENDULUM.pivot - Math.sqrt(PENDULUM.long ** 2 - out ** 2));

/** Whether a wheel has a plate of its rim at a heading, `deg`, at a time. */
export function hasPlate(which: "a" | "b", deg: number, t: number, spare = 0): boolean {
  const middle = (which === "a" ? MEET.ab : MEET.ab + 180) + WHEELS[which].beat * ticked(t);
  const beside = (((deg - middle) % 90) + 90) % 90;
  return Math.min(beside, 90 - beside) < PLATE - spare;
}

export function create(w: World): Tower {
  const gates = Object.fromEntries((Object.keys(GATES) as GateName[]).map((name) => [name, isDone(w, GATES[name]) ? 1 : 0])) as Record<GateName, number>;
  const out = isDone(w, "winder") ? 1 : 0;
  const tower: Tower = {
    t: 0, swing: swingAt(0), doors: { open: 0, t: null, lived: -1, seen: new Set() }, treads: Array.from({ length: TREADS }, () => out), treadsFrom: out ? -99 : null,
    clocks: CLOCKS.map(() => ({ silent: false, hush: null, heart: null, bolt: null, zone: null })), round: 0.5, next: null, struck: null, birds: [],
    chains: CHAINS.map(() => ({ cut: false, foe: null, hacks: 0, health: 0, sure: false })), held: new Set(), sag: 0, hands: { run: 0, warn: 0, move: null, marks: 0, hit: new Map(), tick: null, ticked: -9 }, gates, opened: new Set(), aligned: new Set(), gazes: 0,
    flights: Array.from({ length: FLIGHTS }, () => (isDone(w, "overwound") ? 1 : 0)), flightsFrom: isDone(w, "overwound") ? -99 : null,
    away: new Map(), bars: Object.fromEntries(BARS_NAMES.map((name) => [name, isRaised(w, name) ? 1 : 0])) as Record<BarsName, number>, works: createWorks(w), under: createUnder(w),
  };
  if (isDone(w, "overwound")) for (let i = 0; i < FLIGHTS; i++) w.off.delete(`flight-${i}`);
  if (out) for (let i = 0; i < TREADS; i++) w.off.delete(`tread-${i}`);
  // Behind another door each time.
  const { queue } = w.beats.cuckoo!;
  const first = Math.floor((((w.luck * 0.618034) % 1) + 1) * 12) % 12;
  w.beats.cuckoo!.queue = queue.map((one, i) => {
    const door = doorAt((first + i * 5) % 12);
    return { ...one, x: door.x, y: door.y - 0.45, z: door.z };
  });
  if (w.part > 0) w.movers["attic-door"]!.now.turn = HINGE.turn + 1.75;
  w.own = tower;
  place(w, tower);
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return tower;
}
/** Whether the bars are up: from the end of one beat to the beginning of another, if they fall shut again. */
const isRaised = (w: World, name: BarsName): boolean => {
  const { opens, shuts } = BARS[name] as (typeof BARS)[BarsName] & { shuts?: string };
  return isDone(w, opens) && !(shuts && hasBegun(w, shuts));
};
/** Before the little door of an hour, 0 being one o'clock. */
function doorAt(hour: number): Spot {
  const turn = (hour + 1) * 30 * DEG;
  const spot = off(at(HOUSE.r - 0.35, HOUSE.deg, HOUSE.y + Math.cos(turn) * HOUSE.doors), HOUSE.deg - 90, Math.sin(turn) * HOUSE.doors);
  return spot;
}

/** Sets every mover where the clock of the tower has it. */
function place(w: World, tower: Tower): void {
  const { t, gates, sag } = tower;
  const set = (name: string, pose: Partial<Pose>): void => void Object.assign(w.movers[name]!.now, pose);
  set("pendulum", { ...bladeAt(tower.swing), turn: PENDULUM.deg * DEG });
  for (const which of ["a", "b"] as const) set(`wheel-${which}`, { turn: WHEELS[which].beat * ticked(t) * DEG });
  // The second wheel falls away as soon as he is on the third: there is no way back.
  const { begun } = w.beats.wheel!;
  set("wheel-b", { y: Y.gears - (begun === null ? 0 : smooth(0.3, 2.4, isDone(w, "wheel") ? 9 : w.time - begun) * 3) });
  set("grille", { y: Y.attic + gates.grille * 3.3 });
  set("case-outer", { turn: (TURN.doors + gates.case * 88) * DEG });
  set("case-inner", { turn: (TURN.doors - gates.case * 88) * DEG });
  const slid = off({ x: 0, y: Y.gears - 0.01, z: 0 }, MEET.off, (1 - gates.drawbridge) * 2.9);
  set("drawbridge", { ...slid, y: slid.y - (gates.drawbridge < 1 ? 0.05 : 0) });
  set("hatch", { y: Y.hanging - gates.hatch * 3.1 });
  for (let i = 0; i < BOARDS.count; i++) {
    const sway = Math.sin(((t - i * 0.08) * Math.PI * 2) / PENDULUM.period) * BOARDS.sways;
    set(`board-${i}`, { y: Y.hanging - (sag * (BOARDS.count - 1 - i)) / (BOARDS.count - 1), turn: sway });
  }
  for (const name of BARS_NAMES) set(`bars-${name}`, { y: BARS[name].y + tower.bars[name] * RISES });
  placeWorks(w, tower.works, t);
  placeUnder(w, tower.under);
  const { begun: onDial } = w.beats.hands!;
  set("grate", { y: Y.dial + (onDial === null ? 3.2 : 3.2 * (1 - smooth(0, 0.35, w.time - onDial))) });
}

export function step(w: World<Tower>, dt: number): void {
  const tower = w.own;
  const { hero } = w;
  const before = tower.t;
  tower.t += dt * rateOf(w);
  const beat = Math.floor(tower.t) > Math.floor(before);
  if (beat) own(w, Math.floor(tower.t) % 2 ? "tick" : "tock", { x: 0, y: hero.y, z: 0 }, 0.5);

  // Whoever comes, comes on the beat.
  for (const [id, state] of Object.entries(w.beats)) {
    if (state.begun === null || state.done !== null || tower.aligned.has(id)) continue;
    tower.aligned.add(id);
    const rate = rateOf(w);
    const late = rate > 0 ? (Math.ceil(tower.t) - tower.t) / rate : 0;
    state.queue = state.queue.map((one) => ({ ...one, after: (one.after ?? 0) + late }));
  }

  for (const foe of w.foes) if (foe.who !== "bell" && foe.who !== "sandglass" && foe.beat !== "winder" && foe.beat !== "rises") foe.guard ??= HARDENS[w.level.beats.find(({ id }) => id === foe.beat)?.part ?? 0] ?? 1;

  closer(w);
  strays(w, dt);
  arrivals(w);
  // The first two stay on this side of the gate, where he can see and reach them.
  if (isOn(w, "cuckoo")) {
    for (const foe of w.foes) {
      const [r, deg] = [Math.hypot(foe.x, foe.z), Math.atan2(foe.x, foe.z) / DEG];
      if (foe.who !== "cuckoo" || foe.mood !== "chase" || deg > STAYS || deg < -170) continue;
      const { x, z } = at(r, Math.min(STAYS, deg + 40 * dt), 0);
      Object.assign(foe, { x, z, side: -1 });
    }
  }
  if (isOn(w, "winder")) {
    for (const foe of w.foes) {
      if (foe.who !== "winder") continue;
      const { mood, own: winder } = foe as Foe<Winder>;
      if (mood === "rest" && winder.phase === "wind") foe.guard = 1;
      else if (foe.guard !== 1) foe.guard = FRESH * clamp((foe.health - 25) / 100, 0.08, 1);
    }
  }
  if (hero.on?.mover === "wheel-c") w.flags.add("on-wheel");

  // As he steps up to the louvre the town's own clock strikes the third quarter.
  if (isOn(w, "quiet") && Math.hypot(hero.x - LOUVRE.x, hero.z - LOUVRE.z) < 1.3) {
    if (tower.gazes === 0) own(w, "town-clock", at(30, WINDOW.deg - 28, Y.hanging + 2), 1);
    tower.gazes += dt;
  }

  // The attic door opens before him.
  const door = w.movers["attic-door"]!.now;
  const wish = HINGE.turn + (w.time > OPENS || w.part > 0 ? 1.75 : 0);
  if (door.turn === HINGE.turn && wish !== door.turn) own(w, "door", door);
  door.turn += clamp(wish - door.turn, -2.6 * dt, 2.6 * dt);

  swings(w, tower);
  gatesOpen(w, tower, dt);
  if (w.part <= 1) littleDoors(w, tower, dt);
  clocks(w, tower, dt);
  chains(w, tower, beat, dt);
  hands(w, tower, dt);
  stepWorks(w, tower.works, tower.t, before, dt);
  stepUnder(w, tower.under, tower.t, before, dt);
  place(w, tower);
  for (const which of ["ab", "bc"] as const) {
    const ready = (which === "ab"
      ? [0, 0.25, 0.5].every((s) => hasPlate("a", MEET.ab, tower.t + s * 0.2, 6) && hasPlate("b", MEET.ab + 180, tower.t + s, 6))
      : [0, 0.1].every((s) => hasPlate("b", MEET.bc, tower.t + s, 6))) && w.beats.wheel!.begun === null;
    if (ready) w.off.delete(`leap-${which}`);
    else w.off.add(`leap-${which}`);
  }
  if (beat && w.part === 3 && !isDone(w, "wheel")) own(w, "gears", WHEELS.b, 0.8);
}

/** Where else somebody may come up, in the beats in which he may stand anywhere. */
const places = (n: number, middle: Spot, r: number): Spot[] => Array.from({ length: n }, (_, i) => off(middle, (i * 360) / n, r));
const ELSEWHERE: Readonly<Record<string, readonly Spot[]>> = {
  wheel: places(8, WHEELS.c, 4.7), chains: [at(10.5, -396, Y.hanging), at(10.5, -344, Y.hanging)], hands: places(8, at(0, 0, Y.dial), 8), toll: places(12, at(0, 0, Y.dial), 5.5),
};
/** In these fights whoever comes later comes out near him, before him and behind him by turns: so nobody is shot on a long way to him. */
const CLOSER: Readonly<Record<string, number>> = { foundry: 1, numerals: 2, sinks: 2, rises: 2, figures: 3, overwound: 2, gusts: 2, shadows: 1, escapement: 1, unhook: 0, hands: 1 };
const NEARBY = { wish: 5, turns: 14 } as const;
function closer(w: World<Tower>): void {
  const { hero } = w;
  for (const [id, first] of Object.entries(CLOSER)) {
    if (!isOn(w, id)) continue;
    const state = w.beats[id]!;
    for (const one of state.queue) {
      if (one.who === "cuckoo" || one.who === "sandglass" || (one.after ?? 0) <= first || one.after! > w.time - state.begun! + 0.05 || Math.hypot(one.x - hero.x, one.z - hero.z) < NEARBY.wish + 1.5) continue;
      const spot = nearHim(w, state.queue.length % 2 ? 1 : -1);
      if (spot) Object.assign(one, { ...spot, y: spot.y + (one.who === "mourner" ? 0.3 : 0) });
    }
  }
}
/** A place in his sight, a leap away from him and before all before him, or null: where there is a floor as high as his, and nothing between them. */
function nearHim(w: World, side: 1 | -1): Spot | null {
  const { hero } = w;
  for (let i = 0; i < NEARBY.turns; i++) {
    const a = hero.yaw + side * 0.9 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / NEARBY.turns);
    const spot = { x: hero.x + Math.sin(a) * NEARBY.wish, y: hero.y, z: hero.z + Math.cos(a) * NEARBY.wish };
    const under = footing(w, { ...spot, y: hero.y + 0.6 }, 0.4);
    if (under && Math.abs(under.y - hero.y) < 0.9 && isClear(w, [hero.x, hero.y + 1.2, hero.z], [spot.x, under.y + 1.2, spot.z])) return { ...spot, y: under.y };
  }
  return null;
}
/** Seconds after which somebody whom he cannot see, or who is on another floor than he, comes out again where he can be met: or a beat would never end. */
const STRAYS = 7;
const STAY: ReadonlySet<string> = new Set(["cuckoo", "clocks", "chains", "hand", "sandglass", "sister", "toll"]);
function strays(w: World<Tower>, dt: number): void {
  const { hero, own: { away } } = w;
  for (const foe of w.foes) {
    const meets = STAY.has(foe.beat ?? "") || foe.mood === "rise" || foe.mood === "held" || (Math.abs(foe.y - hero.y) < 2.6 && isClear(w, [hero.x, hero.y + 1.5, hero.z], [foe.x, foe.y + 1.2, foe.z]));
    const gone = meets ? 0 : (away.get(foe.id) ?? 0) + dt;
    away.set(foe.id, gone);
    if (gone < STRAYS || hero.leap || !hero.on) continue;
    const spot = nearHim(w, foe.id % 2 ? 1 : -1);
    if (!spot) continue;
    Object.assign(foe, { ...spot, was: { ...spot }, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, lost: 0 });
    foe.on = footing(w, foe, 1)?.floor ?? null;
    strikeUp(w, foe, null);
    moodOf(foe, "rise");
    tell(w, "rise", foe);
    away.delete(foe.id);
  }
}
/** Nobody comes up beside him, and best of all he sees it. */
function arrivals(w: World<Tower>): void {
  const { hero } = w;
  const far = (spot: Spot): number => Math.hypot(spot.x - hero.x, spot.y - hero.y, spot.z - hero.z);
  for (const one of w.beats.cuckoo!.queue) {
    // From another door, when he stands right below this one.
    if (far({ x: one.x, y: one.y!, z: one.z }) > 4.5) continue;
    const door = Array.from({ length: 12 }, (_, hour) => doorAt(hour)).reduce((a, b) => (far(b) > far(a) ? b : a));
    Object.assign(one, { x: door.x, y: door.y - 0.45, z: door.z });
  }
  for (const [id, list] of Object.entries(ELSEWHERE)) {
    if (!isOn(w, id)) continue;
    for (const one of w.beats[id]!.queue) {
      if (one.who === "cuckoo" || (one.who !== "bell" && Math.hypot(one.x - hero.x, one.z - hero.z) > 5)) continue;
      const worth = (spot: Spot): number => {
        const gap = Math.hypot(spot.x - hero.x, spot.z - hero.z);
        return Math.min(gap, 8) + 3 * Math.cos(headingTo(hero, spot) - hero.yaw) - (gap < 4.5 ? 99 : 0);
      };
      const { x, z } = list.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      Object.assign(one, { x, z });
    }
  }
}

/** The pendulum: it strikes whoever is where it goes. A leap does not save him from it: he falls. */
function swings(w: World<Tower>, tower: Tower): void {
  const { hero } = w;
  const was = tower.swing;
  tower.swing = swingAt(tower.t);
  if (was * tower.swing < 0) own(w, "whoosh", bladeAt(0), 0.9);
  const blade: Pose = { ...bladeAt(tower.swing), turn: PENDULUM.deg * DEG };
  const { out, up, thick } = PENDULUM.half;
  const meets = (body: Spot, r: number, tall: number): boolean => {
    const local = into(blade, body);
    return Math.abs(local.x) < thick + r && Math.abs(local.z) < out + r && local.y < up && local.y + tall > -up;
  };
  // Over the gallery it goes through the notch that it has cut, and touches nobody.
  if (tower.swing <= 0) return;
  if (w.won === null && !w.over && hero.safe === 0 && meets(hero, 0.3, 1.7)) {
    own(w, "blade", blade);
    if (hero.leap) {
      // Inwards, where nothing holds him.
      const push = 5;
      const a = headingTo(hero, { x: 0, z: 0 });
      Object.assign(hero, { leap: null, on: null, vy: 1.5, vx: 0, vz: 0, kx: Math.sin(a) * push, kz: Math.cos(a) * push, safe: 0.4 });
    } else hurt(w, BLADE.damage, blade, 6);
  }
  for (const foe of [...w.foes]) {
    const { tune } = kindOf(foe);
    if (foe.mood === "rise" || (tower.hands.hit.get(foe.id) ?? -9) > tower.t - 1.5 || !meets(foe, tune.radius, tune.tall)) continue;
    tower.hands.hit.set(foe.id, tower.t);
    own(w, "blade", blade);
    deal(w, foe, "trap", { points: BLADE.foes, way: [Math.sin(blade.turn) * Math.sign(tower.swing - was), 0, Math.cos(blade.turn) * Math.sign(tower.swing - was)], push: 1 });
  }
}

/** Every gate opens in its own way, as soon as its beat is done. */
function gatesOpen(w: World<Tower>, tower: Tower, dt: number): void {
  const places: Record<GateName, Spot> = { grille: at(STAIR.mid, TURN.grille, Y.attic), case: at(STAIR.mid, TURN.doors, Y.gallery), drawbridge: off(WHEELS.c, MEET.off, 7), hatch: at(14.4, TURN.hatch, Y.hanging) };
  // While he holds the stair the hatch goes down with the beats, a notch at a time.
  if (isOn(w, "chains")) tower.gates.hatch = (HOLD.opens * Math.min(HOLD.seconds, ticked(Math.max(0, w.time - w.beats.chains!.begun!) * HURRY) / HURRY)) / HOLD.seconds;
  for (const name of Object.keys(GATES) as GateName[]) {
    // While the Overwound is at it there is no way off his wheel.
    if (name === "drawbridge" && isOn(w, "overwound")) {
      if (tower.gates[name] === 1) own(w, "bars-fall", places[name]);
      tower.gates[name] = Math.max(0, tower.gates[name] - dt / 0.8);
      tower.opened.delete(name);
      continue;
    }
    if (!isDone(w, GATES[name]) || tower.gates[name] >= 1) continue;
    if (!tower.opened.has(name)) own(w, `opens-${name}`, places[name]);
    tower.opened.add(name);
    tower.gates[name] = Math.min(1, tower.gates[name] + dt / 1.1);
  }
  for (const name of BARS_NAMES) {
    const wish = isRaised(w, name) ? 1 : 0;
    if (tower.bars[name] === wish) continue;
    if (tower.bars[name] === 1 - wish) own(w, wish ? "bars-rise" : "bars-fall", BARS[name]);
    tower.bars[name] = clamp(tower.bars[name] + (wish ? dt / 1.1 : -dt / 0.45), 0, 1);
  }
  // The flights that he saw gone come out for him, although no clock goes.
  if (isDone(w, "overwound") && tower.flights.at(-1)! < 1) {
    tower.flightsFrom ??= w.time + 1;
    for (let i = 0; i < FLIGHTS; i++) {
      const out = clamp((w.time - tower.flightsFrom - i * 0.7) / 0.35, 0, 1);
      if (out > 0 && tower.flights[i] === 0) own(w, "tread", at(STAIR.mid, TURN.balcony[1] - 4 - i * 8, Y.gears - i * 0.5));
      tower.flights[i] = out;
      if (out >= 1) w.off.delete(`flight-${i}`);
    }
  }
  // The second stair comes out of the wall, one flight at each beat.
  if (!isDone(w, "winder")) return;
  tower.treadsFrom ??= Math.ceil(tower.t);
  for (let i = 0; i < TREADS; i++) {
    const out = clamp((tower.t - tower.treadsFrom - i) / 0.35, 0, 1);
    if (out === tower.treads[i]) continue;
    if (tower.treads[i] === 0) own(w, "tread", at(STAIR.mid, TURN.landing + ((TURN.gallery[0] - TURN.landing) * (i + 0.5)) / TREADS, Y.landing + ((Y.gallery - Y.landing) * (i + 0.5)) / TREADS));
    tower.treads[i] = out;
    if (out >= 1) w.off.delete(`tread-${i}`);
  }
  if (isOn(w, "hands") && passes(w.time - w.beats.hands!.begun! - dt, dt, 0.3)) own(w, "grate", at(14.4, TURN.grate, Y.dial), 1.3);
}

/** All twelve doors open together, and only one of them is lived in. */
function littleDoors(w: World<Tower>, tower: Tower, dt: number): void {
  const { doors } = tower;
  for (const foe of w.foes) {
    if (foe.beat !== "cuckoo" || doors.seen.has(foe.id)) continue;
    doors.seen.add(foe.id);
    const gap = (hour: number): number => { const p = doorAt(hour); return Math.hypot(p.x - foe.x, p.y - 0.45 - foe.y, p.z - foe.z); };
    doors.lived = Array.from({ length: 12 }, (_, hour) => hour).reduce((a, b) => (gap(b) < gap(a) ? b : a));
    doors.t = 0;
    own(w, "doors", at(HOUSE.r, HOUSE.deg, HOUSE.y), 1.2);
  }
  if (doors.t === null) return;
  doors.t += dt;
  const wasOpen = doors.open;
  doors.open = smooth(0, 0.18, doors.t) * (1 - smooth(DOORS_STAY, DOORS_STAY + 0.3, doors.t));
  if (doors.open === 0 && wasOpen > 0) {
    own(w, "doors-shut", at(HOUSE.r, HOUSE.deg, HOUSE.y));
    [doors.t, doors.lived] = [null, -1];
  }
}

/** Forty clocks: at every full round of the hand each throws its bird on to the floor, unless it has been shot. */
function clocks(w: World<Tower>, tower: Tower, dt: number): void {
  const { hero } = w;
  if (tower.struck !== null) {
    tower.struck += dt;
    if (tower.struck < LAUNCH.lasts) {
      for (const i of tower.birds) {
        const { patch } = CLOCKS[i]!;
        const under: Zone = { id: 0, by: -1, kind: "bird", ...patch, warn: 0, lasts: 1, damage: LAUNCH.damage, every: null, t: 0, hit: null };
        if (inZone(under, hero, 0.05) && hurt(w, LAUNCH.damage, CLOCKS[i]!, 2)) break;
      }
    }
    if (tower.struck > 1.2) [tower.struck, tower.birds] = [null, []];
  }
  const shut = (one: ClockState): void => {
    if (one.bolt) w.bolts = w.bolts.filter((bolt) => bolt !== one.bolt);
    if (one.zone) w.zones = w.zones.filter((zone) => zone !== one.zone);
    [one.bolt, one.zone] = [null, null];
  };
  if (!isOn(w, "clocks")) {
    if (isDone(w, "clocks")) {
      for (const one of tower.clocks) {
        shut(one);
        [one.silent, one.heart, one.hush] = [true, null, null];
      }
      sendAway(w, "clocks");
    }
    return;
  }
  for (const i of MASTERS) {
    const one = tower.clocks[i]!;
    if (one.silent || one.heart) continue;
    const spot = off(CLOCKS[i]!, CLOCKS[i]!.deg + 180, 0.16);
    one.heart = { id: w.ids++, kind: "clock-heart", by: -1, ...spot, was: { ...spot }, vx: 0, vy: 0, vz: 0, r: HEART.r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health: HEART.health, leaves: null, ghost: true, push: 0 };
    w.bolts.push(one.heart);
  }
  for (const [i, one] of tower.clocks.entries()) {
    const gone = (bolt: Bolt | null): boolean => bolt !== null && !w.bolts.includes(bolt);
    if (one.hush !== null) one.hush -= dt;
    if (one.silent || !(gone(one.bolt) || gone(one.heart) || (one.hush !== null && one.hush <= 0))) continue;
    // Its own bird is the heart of a clock as well: whoever hits that needs no second shot.
    if (one.heart) w.bolts = w.bolts.filter((bolt) => bolt !== one.heart);
    [one.silent, one.heart, one.hush] = [true, null, null];
    shut(one);
    own(w, CLOCKS[i]!.leads ? "master-silenced" : "silenced", CLOCKS[i]!);
    if (!CLOCKS[i]!.leads) continue;
    let after = 0;
    for (const [k, other] of tower.clocks.entries()) if (CLOCKS[k]!.master === i && !other.silent) other.hush = after += HEART.each;
  }
  if (MASTERS.every((i) => tower.clocks[i]!.silent)) {
    if (!w.flags.has("clocks-silenced")) own(w, "clocks-silenced", at(12, -327, Y.gallery + 3), 1.5);
    w.flags.add("clocks-silenced");
  }
  // It goes on with the beats, eight to a round, and is half round as he comes.
  tower.next ??= Math.ceil(tower.t) + LAUNCH.every / 2;
  const left = tower.next - tower.t;
  tower.round = 1 - (tower.next - ticked(tower.t)) / LAUNCH.every;
  if (passes(-left - dt, dt, -LAUNCH.open)) {
    own(w, "clocks-open", at(12, -327, Y.gallery + 3), 1.2);
    // The nearest first, so that whoever looks for one finds his own.
    const list = CLOCKS.map((clock, i) => ({ clock, i, far: Math.hypot(clock.patch.x - hero.x, clock.patch.z - hero.z) })).sort((a, b) => a.far - b.far);
    for (const { clock, i } of list) {
      const one = tower.clocks[i]!;
      if (one.silent || one.hush !== null) continue;
      const spot = off(clock, clock.deg + 180, 0.2);
      one.bolt = { id: w.ids++, kind: "clock-bird", by: -1, ...spot, was: { ...spot }, vx: 0, vy: 0, vz: 0, r: 0.26, damage: 0, t: 0, lasts: 99, weight: 0, homes: 0, health: 1, leaves: null, ghost: true, push: 0 };
      one.zone = { id: w.ids++, kind: "clock-bird", by: -1, ...clock.patch, warn: LAUNCH.open + 0.05, lasts: 9, damage: LAUNCH.damage, every: null, t: 0, hit: null };
      w.bolts.push(one.bolt);
      w.zones.push(one.zone);
    }
  }
  if (left > 0) return;
  tower.next += LAUNCH.every;
  tower.birds = tower.clocks.flatMap(({ silent, hush }, i) => (silent || hush !== null ? [] : [i]));
  tower.struck = 0;
  tower.clocks.forEach(shut);
  own(w, "clocks-strike", at(12, -327, Y.gallery + 3), 1.5);
  // Two of the birds are alive and stay out; with the first two strikes only.
  const state = w.beats.clocks!;
  const free = tower.birds.filter((i) => CLOCKS[i]!.row === 1 && Math.hypot(CLOCKS[i]!.x - hero.x, CLOCKS[i]!.z - hero.z) > 4.2);
  for (const [k, one] of state.queue.slice(0, 2).entries()) {
    const clock = CLOCKS[free[Math.floor(((k + 0.5) / 2) * free.length)] ?? 0]!;
    const spot = off(clock, clock.deg + 180, 0.7);
    Object.assign(one, { x: spot.x, y: spot.y - 0.45, z: spot.z, after: 0 });
  }
}

/** Whoever is left over when a beat ends on its own has nothing more to do here. */
function sendAway(w: World, beat: string): void {
  for (const foe of w.foes.filter((one) => one.beat === beat)) fell(w, foe, false, "away");
}

/** The chains of the hanging stair, and the cuckoos that hack at them. One that is hit lets go. */
function chains(w: World<Tower>, tower: Tower, beat: boolean, dt: number): void {
  const { hero } = w;
  if (isDone(w, "chains")) sendAway(w, "chains");
  if (isOn(w, "chains")) {
    const isFree = (i: number): boolean => !tower.chains[i]!.cut && !tower.chains[i]!.sure && (tower.chains[i]!.foe ?? GONE) === GONE;
    // Whoever comes looks for a chain at which nobody is yet, and best of all for the one furthest from him.
    for (const one of w.beats.chains!.queue) {
      if (one.who !== "cuckoo" || PERCHES.some((perch, i) => isFree(i) && perch.x === one.x && perch.z === one.z)) continue;
      const free = PERCHES.filter((_, i) => isFree(i)).sort((a, b) => Math.hypot(b.x - hero.x, b.z - hero.z) - Math.hypot(a.x - hero.x, a.z - hero.z))[0];
      if (free) Object.assign(one, { x: free.x, y: free.y, z: free.z, heading: free.turn });
    }
    for (const foe of w.foes) {
      if (foe.who !== "cuckoo" || foe.beat !== "chains" || foe.mood !== "rise") continue;
      const i = PERCHES.findIndex((perch) => Math.hypot(perch.x - foe.x, perch.z - foe.z) < 0.6);
      const chain = tower.chains[i];
      if (chain && !chain.cut && !chain.sure && (chain.foe === null || (chain.foe === GONE && !tower.held.has(foe.id)))) {
        const sure = tower.chains.every(({ foe: other, cut }) => other === null && !cut);
        Object.assign(chain, { foe: foe.id, hacks: sure ? HACKS - 2 : 0, health: foe.health, sure });
        tower.held.add(foe.id);
      }
    }
  }
  for (const [i, chain] of tower.chains.entries()) {
    if (chain.foe === null || chain.cut || (chain.foe === GONE && !chain.sure)) continue;
    const foe = w.foes.find(({ id }) => id === chain.foe);
    if (foe?.mood === "rise") continue;
    if (chain.foe !== GONE && (!foe || foe.health < chain.health || foe.mood === "stagger" || foe.mood === "flinch")) {
      if (!chain.sure) own(w, "chain-saved", CHAINS[i]!);
      chain.foe = GONE;
      if (!chain.sure) continue;
    }
    if (foe && chain.foe !== GONE) sits(foe, PERCHES[i]!, tower.t, tower.sag);
    if (!beat) continue;
    // What is left of the first one tears by itself.
    chain.hacks++;
    own(w, "chain-hacked", { ...CHAINS[i]!, y: Y.hanging + 2.2 });
    if (chain.hacks < HACKS) continue;
    [chain.cut, chain.foe] = [true, GONE];
    own(w, "chain-cut", { ...CHAINS[i]!, y: Y.hanging + 1 }, 1.5);
  }
  const wish = tower.chains.filter(({ cut }) => cut).length * BOARDS.sinks;
  tower.sag += clamp(wish - tower.sag, -dt, dt * 2.2);
  // What hangs askew lets him slide, towards the abyss.
  if (tower.sag > 0.1 && hero.on?.tag === "board" && hero.dodging === null) {
    const [a, pull] = [headingTo(hero, { x: 0, z: 0 }), tower.sag * 4.2 * dt];
    hero.kx += Math.sin(a) * pull;
    hero.kz += Math.cos(a) * pull;
  }
}
/** It holds on to its chain and hacks: a jerk outwards on every beat. */
function sits(foe: Foe, perch: Pose, t: number, sag: number): void {
  const peck = Math.max(0, 1 - ((t % 1) / 0.25)) * 0.3;
  Object.assign(foe, { x: perch.x + Math.sin(perch.turn) * peck, y: perch.y - sag * 0.5, z: perch.z + Math.cos(perch.turn) * peck, heading: perch.turn, mood: "rest", rests: 1, t: 0, lost: 0, vy: 0 });
}

/** Whether somebody stands where the big hand will go in its next tick. */
export function inTick(minute: Pose, body: Spot, r = 0.35): boolean {
  const far = Math.hypot(body.x, body.z);
  const beside = turnTo(minute.turn, Math.atan2(body.x, body.z)) / DEG;
  const spare = (r + HANDS.minute.wide) / Math.max(far, 0.5) / DEG;
  return far < HANDS.minute.long + r && beside > -spare && beside < ESCAPE.turns + spare;
}
/** The tick of the big hand in the last part of the fight: how far it goes in this step, as a share of its usual speed. */
function ticks(w: World<Tower>, tower: Tower, bell: Foe<BellOwn>, dt: number): number {
  const own_ = tower.hands;
  const minute = w.movers["hand-minute"]!.now;
  if (own_.tick === null) {
    const beat = Math.floor(tower.t);
    const { phase, breaks } = bell.own;
    // Its twelve strokes have the dial to themselves.
    if (phase < 2 || (breaks !== null && breaks < 0.6) || bell.attack === "twelve" || bell.own.must !== null || own_.move !== null) return 0;
    // Two steps after the beat, when it is known what the Toll begins on it.
    const late = (tower.t - beat) / dt;
    if (late < 1.5 || late > 3.5 || tower.t - own_.ticked < ESCAPE.every - 0.1) return 0;
    if (inTick(minute, w.hero) && blowsLeft(w, bell).some((s) => Math.abs(s - ESCAPE.warn) < ESCAPE.apart)) return 0;
    [own_.tick, own_.ticked] = [0, tower.t];
    own(w, "hand-warns", at(6, minute.turn / DEG, Y.dial), 1.2);
  }
  const was = own_.tick;
  own_.tick += dt;
  own_.warn = Math.min(1, own_.tick / ESCAPE.warn);
  if (passes(was, dt, ESCAPE.warn)) own(w, "hand-ticks", at(6, minute.turn / DEG, Y.dial), 1.4);
  const gone = (t: number): number => clamp((t - ESCAPE.warn) / ESCAPE.jerks, 0, 1) * ESCAPE.turns;
  const share = (gone(own_.tick) - gone(was)) / Math.max(dt, 1e-5) / HAND.minute;
  if (own_.tick >= ESCAPE.warn + ESCAPE.jerks) [own_.tick, own_.warn] = [null, 0];
  return share;
}

/** The hands of the dial: they sweep, or, while the Toll is there, stand still, move on once as it breaks at its first mark, and tick from the last one on. */
function hands(w: World<Tower>, tower: Tower, dt: number): void {
  const { hero } = w;
  const own_ = tower.hands;
  const [minute, hour] = [w.movers["hand-minute"]!.now, w.movers["hand-hour"]!.now];
  const runs = isOn(w, "hands") && w.time - w.beats.hands!.begun! > 1.4;
  if (runs && own_.run === 0) own(w, "hands-start", at(0, 0, Y.dial));
  own_.run = clamp(own_.run + (runs ? dt / 1.2 : -dt / 0.8), 0, 1);
  own_.warn = isOn(w, "hands") && !runs ? 1 : 0;
  let share = own_.run * (1 + 0.5 * Math.cos(tower.t * Math.PI * 2));
  let tick = 0;
  const bell = w.foes.find((foe): foe is Foe<BellOwn> => foe.who === "bell");
  if (bell) {
    // As it breaks at a mark, and not before: it may still be ringing twelve.
    if (bell.own.phase === 1 && own_.marks === 0) {
      [own_.marks, own_.move] = [1, 0];
      own(w, "hands-warn", at(0, 0, Y.dial), 1.3);
    }
    tick = ticks(w, tower, bell, dt);
  } else if (isDone(w, "toll")) [own_.move, own_.tick] = [null, null];
  if (own_.move !== null) {
    const was = own_.move;
    own_.move += dt;
    own_.warn = own_.move < HAND.warn ? own_.move / HAND.warn : 0;
    if (passes(was, dt, HAND.warn)) own(w, "hands-start", at(0, 0, Y.dial), 1.3);
    const gone = (t: number): number => smooth(HAND.warn, HAND.warn + HAND.moves, t) * HAND.turns;
    share = (gone(own_.move) - gone(was)) / Math.max(dt, 1e-5) / HAND.minute;
    if (own_.move > HAND.warn + HAND.moves) [own_.move, share] = [null, 0];
  }
  minute.turn += HAND.minute * DEG * (share + tick) * dt;
  hour.turn += HAND.hour * DEG * share * dt;
  for (const [name, pose, way, speed] of [["minute", minute, 1, share + tick], ["hour", hour, -1, share]] as const) {
    if (speed < 0.15) continue;
    const { long, wide } = HANDS[name];
    const meets = (body: Spot, r: number): boolean => {
      const { x, y, z } = into(pose, body);
      return Math.abs(x) < wide + r && z > 0.7 && z < long + r * 0.5 && y < 0.4 && y > -0.5;
    };
    // It throws whom it meets the way it goes.
    const behind = (body: Spot): Spot => ({ x: body.x - Math.cos(pose.turn) * way, y: body.y + 0.4, z: body.z + Math.sin(pose.turn) * way });
    if (meets(hero, 0.24) && hurt(w, tick > 0 ? ESCAPE.damage : HAND.damage, behind(hero), HAND.push)) own(w, "hand-hit", hero);
    for (const foe of [...w.foes]) {
      const { tune, boss } = kindOf(foe);
      if (isAloft(foe) || (own_.hit.get(foe.id) ?? -9) > tower.t - 2 || !meets(foe, tune.radius)) continue;
      own_.hit.set(foe.id, tower.t);
      own(w, boss ? "bell-struck" : "hand-hit", foe);
      if (!boss) deal(w, foe, "trap", { points: HAND.foes, way: [Math.cos(pose.turn) * way, 0, -Math.sin(pose.turn) * way], push: 1 });
      // What breaks at a mark, or rings twelve, stands too firmly to reel.
      else if (foe === bell && (bell.own.breaks !== null || bell.attack === "twelve")) bell.health = Math.max(1, bell.health - ESCAPE.presses);
      else press(w, foe as Foe<BossOwn>, ESCAPE.presses, ESCAPE.dazes);
    }
  }
}

export const movers: Readonly<Record<string, Pose>> = {
  ...behindMovers, ...underMovers, ...barsMovers,
  "attic-door": HINGE,
  pendulum: { x: 0, y: 0, z: 0, turn: 0 },
  grille: { x: 0, y: 0, z: 0, turn: 0 },
  "case-outer": { ...at(STAIR.r1, TURN.doors, Y.gallery), turn: TURN.doors * DEG },
  "case-inner": { ...at(STAIR.r0, TURN.doors, Y.gallery), turn: TURN.doors * DEG },
  "wheel-a": { x: WHEELS.a.x, y: Y.gears, z: WHEELS.a.z, turn: 0 },
  "wheel-b": { x: WHEELS.b.x, y: Y.gears, z: WHEELS.b.z, turn: 0 },
  "wheel-c": { x: WHEELS.c.x, y: Y.gears, z: WHEELS.c.z, turn: 0 },
  drawbridge: { x: 0, y: Y.gears, z: 0, turn: 0 },
  ...Object.fromEntries(Array.from({ length: BOARDS.count }, (_, i) => [`board-${i}`, { x: 0, y: Y.hanging, z: 0, turn: 0 }])),
  hatch: { x: 0, y: Y.hanging, z: 0, turn: 0 },
  grate: { x: 0, y: Y.dial + 3.2, z: 0, turn: 0 },
  "hand-minute": { x: 0, y: Y.dial, z: 0, turn: HANDS_AT.minute * DEG },
  "hand-hour": { x: 0, y: Y.dial, z: 0, turn: HANDS_AT.hour * DEG },
};

/** Where he leaps; those between the wheels are there only while both rims are. */
export const LEAPS = [
  { from: at(12, TURN.gap[0] - 0.4, Y.landing), to: at(12, TURN.gap[1] - 4, Y.landing), wide: 3, lasts: 0.72 },
  { id: "leap-wind", from: at(OUT.path, OUT.gap[0], OUT.first.low), to: at(19.6, OUT.gap[1] - 5, OUT.broad.y), wide: 2.2, lasts: 0.95, high: 0.7 },
  { from: at(12, QUICK.gap[0] + 0.3, QUICK.brink), to: at(12.2, QUICK.gap[1] - 4, QUICK.y), wide: 3, lasts: 0.62, high: 0.7 },
  { id: "leap-ab", from: off(WHEELS.a, MEET.ab, RIDE), to: off(WHEELS.b, MEET.ab + 180, 3.3), wide: 1, lasts: 0.45, high: 0.5 },
  { id: "leap-bc", from: off(WHEELS.b, MEET.bc, RIDE), to: off(WHEELS.c, MEET.bc + 180, 4.6), wide: 1, lasts: 0.5, high: 0.5 },
];
