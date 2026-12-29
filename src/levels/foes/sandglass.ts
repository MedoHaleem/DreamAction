import { slowOf } from "../../arena/cards";
import { kindOf, tuneOf } from "../bars";
import { carry, footing, pushOut, type Walker, walk } from "../ground";
import { isAloft } from "../hits";
import { face, gapTo, go, isMoving, plainMind, wayTo } from "../minds";
import { bring } from "../play";
import { ahead, blow, clamp, type Foe, type FoeKind, type FoeName, flatGap, headingTo, hurt, moodOf, PLAIN, sees, type World } from "../world";
import { dangerOf, isBefore, strikesAt } from "./night-terror";
import { shapes } from "./sandglass-shapes";

/**
 * The Sandglass lends the others its time. While its sand runs, whoever of them is near it walks quicker and rests for less long; their
 * warnings and their blows stay as they are. Once the sand has run out it stands on its hands until it has run back, and calls one that fell
 * near it meanwhile: that one gets up again with half its health, once and never twice. Hit in the glass while the sand runs, it falters
 * and lends nothing for a moment; hit there while it stands on its hands, it topples, and whoever it called stays down for good.
 * It keeps behind the others, and with nobody left it comes itself, with one slow blow.
 *
 * What an arrival may say in `own`:
 * - `sand`: how much of it is still to run as it comes, 0 to 1; 1 when left out. With 0.3 it turns itself over soon.
 * - `runs`: seconds that all of its sand takes; 8 when left out.
 * - `raises: false`: it only quickens, and calls nobody.
 * - `stays: true`: it keeps to where it arrived, within a step or two, also when it is alone: across a gap, on a ledge. The banisher has
 *   to be able to shoot it there.
 * A level that has something of its own hurried (a pendulum, a broken clock) asks `hurries(foe)`; and `helped(w, foe)` says whom it quickens.
 *
 * It calls only those who came in a beat of the level, walked or flew there, and are neither a boss, nor a champion (`guard`), nor one of
 * `NEVER`. Whoever gets up belongs to the beat of the Sandglass. So no beat can go on for ever: each comes back once at the most.
 */

/** In metres, seconds and points: its rules, its movements and its effects agree on these. */
export const SANDGLASS = {
  runs: 8, reach: 7, high: 3, quick: 1.3,
  /** Seconds for which it lends nothing after its glass was hit. */
  jams: 2.6,
  /** It bends down, stands on its hands from `stands` to `drops` while the sand runs back, and is on its feet again at `lasts`. */
  turn: { stands: 0.95, drops: 3.2, lasts: 3.85 },
  topples: 2.5, least: 0.35,
  /** The share of its health with which somebody gets up. */
  half: 0.5,
  /** Metres that it keeps from him, how far from the nearest of the others it strays, and from its place when it stays there. */
  keeps: [5.2, 8], strays: 5, stays: 0.8,
  /** Seconds into its blow, metres from its middle, and radians to either side. */
  hits: 0.1, reaches: 1.95, wide: 0.42,
} as const;
const { turn: TURN } = SANDGLASS;
/** Whoever is more than one, or is called by others, is not called by it. */
const NEVER: readonly FoeName[] = ["sandglass", "nestdoll"];

/** One that fell near it, and what it takes to bring it back. */
export interface Fallen extends Walker {
  id: number;
  who: FoeName;
  flies: boolean;
  own: Record<string, unknown>;
}
export interface Sandglass {
  /** How much sand is still above, 0 to 1. */
  sand: number;
  runs: number;
  raises: boolean;
  stays: boolean;
  /** Seconds for which its sand sticks. */
  jam: number;
  /** Seconds since it began to turn itself over, and since it toppled; null while it does neither. */
  turn: number | null;
  down: number | null;
  /** Its glass was hit as it turned, and it has not answered to it yet. */
  cracked: boolean;
  /** Whom it calls now. */
  calls: Fallen | null;
  fallen: Fallen[];
  /** Who was there in the last step. */
  near: readonly Foe[];
}

/** Those that were called once, by whichever of them. */
const called = new WeakMap<World, Set<number>>();
const calledIn = (w: World): Set<number> => {
  const ids = called.get(w) ?? new Set<number>();
  called.set(w, ids);
  return ids;
};

/** Whether its sand runs and hurries what is near it. */
export const hurries = ({ mood, own }: Foe<Sandglass>): boolean =>
  own.sand > 0 && own.jam <= 0 && own.turn === null && own.down === null && mood !== "rise" && mood !== "stagger" && mood !== "held";
const isNear = (foe: Foe, at: { x: number; y: number; z: number }): boolean => flatGap(foe, at) < SANDGLASS.reach && Math.abs(foe.y - at.y) < SANDGLASS.high;
/** Whom it quickens now. */
export const helped = (w: World, foe: Foe<Sandglass>): readonly Foe[] =>
  hurries(foe) ? w.foes.filter((other) => other.who !== "sandglass" && !kindOf(other).boss && other.mood !== "held" && !isAloft(other) && isNear(foe, other) && slowOf(w, other) >= 1) : [];
/** How far the one it calls has come, 0 to 1, or null. */
export const callOf = ({ own: { calls, turn } }: Foe<Sandglass>): number | null => (calls && turn !== null ? clamp((turn - TURN.stands) / (TURN.drops - TURN.stands), 0, 1) : null);

const says = (w: World, what: string, at: { x: number; y: number; z: number }, up = 0): void => void w.events.push({ kind: "own", what: `sandglass ${what}`, x: at.x, y: at.y + up, z: at.z });

/** The others get a little more of their time: steps, and the end of their rests. Two of them lend no more than one. */
function lend(w: World, foe: Foe<Sandglass>, dt: number): void {
  const more = (SANDGLASS.quick - 1) * dt;
  for (const other of helped(w, foe)) {
    if (w.foes.some((one) => one !== foe && one.who === "sandglass" && one.id < foe.id && hurries(one) && isNear(one, other))) continue;
    if (other.mood === "rest" && other.rests > 0 && other.t < other.rests && other.t > other.rests / SANDGLASS.quick) other.t = other.rests;
    const tune = tuneOf(other);
    if (other.mood !== "chase" || tune.rooted) continue;
    const from = { x: other.x, z: other.z };
    if (tune.flies) {
      [other.x, other.z] = [other.x + other.vx * more, other.z + other.vz * more];
      if (!tune.ghost) pushOut(w, other, tune.radius, tune.tall);
    } else if (other.on) walk(w, other, other.vx, other.vz, tune.radius, tune.tall, more);
    // Its feet keep step with the ground.
    other.way += (other.x - from.x) * Math.sin(other.heading) + (other.z - from.z) * Math.cos(other.heading);
  }
}

/** Notes who falls near it. */
function watch(w: World, foe: Foe<Sandglass>): void {
  const { own } = foe;
  for (const one of own.fallen) carry(w, one);
  if (own.calls) carry(w, own.calls);
  if (!own.raises) return;
  for (const one of own.near) {
    // Whoever still had health went away, and did not fall.
    if (w.foes.includes(one) || one.health > 0 || NEVER.includes(one.who) || !isNear(foe, one) || calledIn(w).has(one.id)) continue;
    const { boss, tune } = kindOf(one);
    if (boss || tune.rooted || tune.ghost || (one.guard ?? 1) !== 1) continue;
    const arrival = w.level.beats.flatMap(({ comes = [] }) => comes).find(({ who, x, z }) => who === one.who && x === one.home.x && z === one.home.z);
    if (arrival) own.fallen.push({ id: one.id, who: one.who, x: one.x, y: one.y, z: one.z, vy: 0, on: one.on, flies: tune.flies === true, own: arrival.own ?? {} });
  }
  own.near = w.foes.filter((one) => one !== foe);
}
/** Where one that fell would get up, or null when there is no floor any more. */
function placeOf(w: World, one: Fallen): number | null {
  if (one.flies) return one.y;
  const under = footing(w, one, 0.6);
  return under && one.y - under.y < 1.5 ? under.y : null;
}

function turns(w: World, foe: Foe<Sandglass>): void {
  const { own } = foe;
  const [ids, one] = [calledIn(w), own.fallen.filter((it) => !calledIn(w).has(it.id) && isNear(foe, it) && placeOf(w, it) !== null).at(-1) ?? null];
  if (one) ids.add(one.id);
  Object.assign(own, { turn: 0, sand: 0, cracked: false, calls: one, fallen: [] });
  moodOf(foe, "rest");
  says(w, "turns", foe, 1);
}
function raise(w: World, foe: Foe<Sandglass>, one: Fallen): void {
  const y = placeOf(w, one);
  if (y === null || w.won !== null) return;
  const back = bring(w, { who: one.who, x: one.x, y, z: one.z, heading: headingTo(one, w.hero), own: one.own }, foe.beat);
  back.health = kindOf(back).tune.health * SANDGLASS.half;
  calledIn(w).add(back.id);
  says(w, "raised", back);
}

/** One step on its hands. The answer says whether it has nothing else in mind. */
function isTurning(w: World, foe: Foe<Sandglass>, dt: number): boolean {
  const { own } = foe;
  if (own.turn === null) return false;
  if (own.cracked || foe.mood === "stagger") {
    const up = own.turn > TURN.stands * 0.75 && own.turn < TURN.drops + 0.2;
    Object.assign(own, { turn: null, cracked: false, calls: null, sand: Math.max(own.sand, SANDGLASS.least), jam: SANDGLASS.jams, down: up ? 0 : null });
    moodOf(foe, "stagger");
    says(w, "breaks off", foe, 0.8);
    return up;
  }
  const was = own.turn;
  own.turn += dt;
  own.sand = clamp((own.turn - TURN.stands) / (TURN.drops - TURN.stands), 0, 1);
  if (was < TURN.stands && own.turn >= TURN.stands && own.calls) says(w, "calls", own.calls);
  if (was < TURN.drops && own.turn >= TURN.drops && own.calls) {
    raise(w, foe, own.calls);
    own.calls = null;
  }
  [foe.vx, foe.vz] = [0, 0];
  if (own.turn < TURN.lasts) {
    // What only scratches its brass does not disturb it.
    [foe.mood, foe.t, foe.rests] = ["rest", own.turn, TURN.lasts];
    return true;
  }
  own.turn = null;
  moodOf(foe, "chase");
  return false;
}
function isDown(foe: Foe<Sandglass>, dt: number): boolean {
  const { own } = foe;
  if (own.down === null) return false;
  own.down += dt;
  [foe.vx, foe.vz] = [0, 0];
  if (own.down < SANDGLASS.topples) {
    foe.mood = "stagger";
    return true;
  }
  own.down = null;
  moodOf(foe, "chase");
  return false;
}

/** It keeps behind the others, away from him, and strolls. */
function keepsBack(w: World, foe: Foe<Sandglass>, others: readonly Foe[], dt: number): void {
  const { hero } = w;
  const [gap, to] = [gapTo(w, foe), headingTo(foe, hero)];
  const { speed } = sandglass.tune;
  const seen = sees(w, foe, hero);
  if (!seen) {
    const way = wayTo(w, foe);
    face(foe, way, dt, 0.14);
    return go(foe, way, gap > 6 ? 1 : 0.5);
  }
  face(foe, to, dt, 0.14);
  // It means to stand here, and is not lost.
  foe.lost = 0;
  const one = others.reduce((a, b) => (flatGap(foe, a) < flatGap(foe, b) ? a : b));
  if (flatGap(foe, one) > SANDGLASS.strays && gap > 3.5) return go(foe, headingTo(foe, one), 0.9);
  const [least, most] = SANDGLASS.keeps;
  const inward = clamp(gap > most ? gap - most : gap < least ? (gap - least) * 1.4 : 0, -1, 1);
  if (foe.t > 0.6 && Math.abs(foe.pace.left) < 0.12 && Math.abs(inward) < 0.3) [foe.side, foe.t] = [foe.side === 1 ? -1 : 1, 0];
  go(foe, to, inward, 0.42 * foe.side * (1 - Math.abs(inward)), speed);
}

export const sandglass: FoeKind = {
  says: "Its falling sand hastens every nearby nightmare — shatter the glass before it flips to raise the dead.",
  tune: {
    ...PLAIN, tall: 2, radius: 0.36, weakRadius: 0.24, faces: 0, health: 80, speed: 2.9, rise: 1.1,
    near: 1.9, ring: 4.5, windup: 1.05, lunge: 0.5, lungeSpeed: 0, reach: SANDGLASS.reaches, stops: 0, damage: 9, rest: 1.7, flinch: 0.26, stagger: 0.95, kick: 1.3,
  },
  shapes,
  starts(_, foe, { sand = 1, runs = SANDGLASS.runs, raises = true, stays = false }) {
    foe.own = { sand: clamp(Number(sand), 0, 1), runs: Math.max(3, Number(runs)), raises: raises !== false, stays: Boolean(stays), jam: 0, turn: null, down: null, cracked: false, calls: null, fallen: [], near: [] } satisfies Sandglass;
  },
  takes(w, foe: Foe<Sandglass>, { weak, points }) {
    const { own } = foe;
    if (weak && own.turn !== null) own.cracked = true;
    else if (weak && own.down === null) {
      if (own.jam <= 0) says(w, "sticks", foe, 1.2);
      own.jam = SANDGLASS.jams;
    }
    return points;
  },
  danger: dangerOf(1.05, SANDGLASS.hits),
  think(w, foe: Foe<Sandglass>, dt) {
    const { own } = foe;
    watch(w, foe);
    if (isTurning(w, foe, dt) || isDown(foe, dt)) return;
    own.jam = Math.max(0, own.jam - dt);
    if (hurries(foe)) own.sand = Math.max(0, own.sand - dt / own.runs);
    lend(w, foe, dt);
    if (foe.mood === "lunge") {
      if (!strikesAt(foe, SANDGLASS.hits)) return;
      blow(w, foe, ahead(foe, 1.6, -0.1));
      if (isBefore(w, foe, SANDGLASS.reaches, SANDGLASS.wide)) hurt(w, sandglass.tune.damage, foe, 2);
      return;
    }
    if (foe.mood !== "chase") return plainMind(w, foe, dt);
    if (own.sand <= 0) return turns(w, foe);
    // Two of them alone have nobody to hurry.
    const others = w.foes.filter((one) => one !== foe && one.who !== "sandglass" && one.mood !== "held" && flatGap(one, foe) < 22 && Math.abs(one.y - foe.y) < 4);
    plainMind(w, foe, dt);
    if (foe.mood !== "chase") return;
    if (own.stays) {
      foe.lost = 0;
      face(foe, headingTo(foe, w.hero), dt, 0.14);
      go(foe, headingTo(foe, foe.home), flatGap(foe, foe.home) > SANDGLASS.stays ? 0.7 : 0);
    } else if (others.length > 0) keepsBack(w, foe, others, dt);
  },
  doing(foe: Foe<Sandglass>) {
    const { mood, t, own } = foe;
    if (own.turn !== null) return { act: "turn", t: own.turn };
    if (own.down !== null) return { act: "topple", t: own.down };
    if (mood === "held" || mood === "chase") return { act: mood === "chase" && isMoving(foe) ? "stalk" : "idle", t: null };
    return { act: mood === "lunge" ? "strike" : mood, t };
  },
};
