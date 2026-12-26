import type { Mood } from "../../arena/fight";
import { gapTo, face, mayAttack, nearerThan, wayTo } from "../minds";
import { ahead, chance, clamp, type Foe, type FoeKind, headingTo, hurt, isSafe, moodOf, PLAIN, sees, smooth, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./trunk-shapes";

/**
 * The Trunk: luggage that waits for him. Shut, its lid is its armour, and the lock lies under the hasp; to bite, it has to
 * open. An arrival's `own` may say:
 * - `placed: true`: it has always stood there. Without it, it falls off a luggage rack, 1.4 m above its place.
 * - `wakes: 6`: from how near it wakes, in metres. A shot wakes it from anywhere.
 * - `awake: true`: does not wait at all, and comes as soon as it has landed.
 * - `glows: true`: waits with its lid a finger open, so that its embers show. In a dark carriage it does so by itself.
 */
export const TRUNK = { wakes: 6, snaps: 0.1, snares: 0.8, wake: 1, gulp: 1, sprawl: 1.2, torn: 1.2, duck: 0.32, falls: 1.4, bare: 11, hide: 0.3, steady: 1.4 } as const;

// ---------- How it holds itself ----------

/** Metres and degrees: the case up from where it was modelled, and forth; its front down; and how far the lid stands open, 9 being the model's own. */
export interface Stance {
  up: number;
  forth: number;
  nod: number;
  gape: number;
}
type Keys = readonly (readonly [second: number, value: number])[];
function led(keys: Keys, t: number): number {
  const next = keys.findIndex(([at]) => at > t);
  if (next < 0) return keys[keys.length - 1]![1];
  if (next === 0) return keys[0]![1];
  const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
  return a + (b - a) * smooth(t0, t1, t);
}
/** The case as it was modelled: the point it turns about, the hinge, and half of it. */
export const CASE = { up: 0.426, low: 0.226, rim: 0.684, back: -0.27, deep: 0.275, high: 0.2 } as const;
/** On its hands it is a little bowed, so that the lid looks at him, and never quite shut: its embers show, and the lock does not. */
const STANDS: Stance = { up: -0.05, forth: 0, nod: 6, gape: 7 };
/** How far the lid is pulled down over the rim like a hat, in metres; as soon as it lifts, that is over. */
export const pulled = (gape: number): number => 0.052 * (1 - smooth(0, 4, gape));
const DOWN = -CASE.low;

const STANCES: Readonly<Record<string, Readonly<Record<keyof Stance, Keys>>>> = {
  wake: {
    up: [[0, DOWN], [0.4, DOWN], [0.56, 0.06], [0.7, -0.08], [0.84, -0.03], [1, STANDS.up]], forth: [[0, 0], [0.4, 0], [0.56, -0.03], [0.74, 0.02], [1, 0]],
    // It looks out from under the lid, and never so far that the lock is bare.
    nod: [[0, 0], [0.16, -3], [0.4, 3], [0.56, -13], [0.72, 9], [0.86, 3], [1, STANDS.nod]], gape: [[0, 0], [0.1, 7], [0.3, 8.5], [0.4, 0], [0.56, 8.5], [0.68, 0], [0.8, 8.5], [0.9, 2], [1, STANDS.gape]],
  },
  idle: { up: [[0, STANDS.up]], forth: [[0, 0]], nod: [[0, STANDS.nod]], gape: [[0, STANDS.gape]] },
  scuttle: { up: [[0, -0.075]], forth: [[0, 0]], nod: [[0, 13]], gape: [[0, STANDS.gape]] },
  duck: { up: [[0, -0.05], [0.07, -0.16], [0.18, -0.15], [0.32, -0.05]], forth: [[0, 0], [0.07, -0.05], [0.32, 0]], nod: [[0, 6], [0.07, 19], [0.18, 16], [0.32, 6]], gape: [[0, STANDS.gape], [0.05, 0], [0.2, 0], [0.32, STANDS.gape]] },
  windup: {
    up: [[0, STANDS.up], [0.15, -0.15], [0.36, 0.21], [0.45, 0.13], [0.65, 0.17]], forth: [[0, 0], [0.15, 0.04], [0.36, -0.1], [0.65, -0.17]],
    nod: [[0, STANDS.nod], [0.15, 18], [0.36, -36], [0.45, -28], [0.65, -36]], gape: [[0, STANDS.gape], [0.12, 0], [0.24, 6], [0.36, 78], [0.45, 60], [0.65, 69]],
  },
  // In the air it tips over, until the mouth stands open towards him: rim below, lid above.
  pounce: {
    up: [[0, 0.17], [0.13, 0.38], [0.22, 0.43], [0.3, 0.32], [0.42, -0.16]], forth: [[0, -0.17], [0.14, 0.08], [0.42, 0.1]],
    nod: [[0, -36], [0.1, 10], [0.2, 38], [0.3, 42], [0.42, 12]], gape: [[0, 69], [0.12, 95], [0.28, 80], [0.42, 62]],
  },
  // The first `TRUNK.snaps` seconds the jaws only close; what follows is three hauls, each harder.
  hold: {
    up: [[0, 0.3], [0.1, 0.16], [0.24, 0.1], [0.9, 0.1]], forth: [[0, 0.1], [0.1, 0.16], [0.24, 0.03], [0.34, 0.12], [0.52, -0.02], [0.62, 0.1], [0.8, -0.06], [0.9, 0.04]],
    nod: [[0, 38], [0.1, 20], [0.24, -22], [0.34, -6], [0.52, -28], [0.62, -10], [0.8, -34], [0.9, -20]], gape: [[0, 72], [0.035, 68], [0.1, 0], [0.15, 15], [0.2, 12], [0.9, 12]],
  },
  // Its head thrown back like a bird's, down with it in one, and a last bit that comes up again.
  gulp: {
    up: [[0, 0.1], [0.16, 0.2], [0.25, 0.22], [0.34, -0.15], [0.45, -0.03], [0.55, -0.08], [0.7, STANDS.up], [1, STANDS.up]], forth: [[0, 0.04], [0.18, -0.15], [0.25, -0.16], [0.34, 0.07], [0.5, 0], [1, 0]],
    nod: [[0, -20], [0.16, -45], [0.25, -49], [0.34, 15], [0.43, -5], [0.54, 9], [0.62, 1], [0.72, 8], [1, STANDS.nod]], gape: [[0, 12], [0.06, 9], [0.18, 64], [0.25, 70], [0.325, 0], [0.38, 15], [0.45, 0], [0.57, 0], [0.63, 9], [0.7, 0], [1, STANDS.gape]],
  },
  sprawl: {
    up: [[0, -0.16], [0.05, DOWN], [0.14, -0.17], [0.24, DOWN], [0.86, DOWN], [1.02, 0.03], [1.12, -0.08], [1.2, STANDS.up]], forth: [[0, 0.1], [0.1, 0.12], [0.9, 0.08], [1.2, 0]],
    nod: [[0, 12], [0.05, 2], [0.14, 9], [0.24, 0], [0.84, 0], [1, -12], [1.12, 10], [1.2, STANDS.nod]], gape: [[0, 62], [0.05, 46], [0.17, 112], [0.3, 91], [0.44, 104], [0.58, 97], [0.86, 98], [1, 44], [1.09, 0], [1.2, STANDS.gape]],
  },
  torn: {
    up: [[0, 0.1], [0.12, 0.18], [0.3, 0.02], [0.74, 0.03], [0.92, 0.04], [1.02, -0.1], [1.2, STANDS.up]], forth: [[0, 0.05], [0.14, -0.22], [0.3, -0.26], [0.74, -0.22], [1, 0], [1.2, 0]],
    nod: [[0, -20], [0.13, -52], [0.3, -36], [0.44, -43], [0.6, -36], [0.76, -42], [0.98, 13], [1.1, 2], [1.2, STANDS.nod]], gape: [[0, 12], [0.13, 78], [0.28, 46], [0.44, 66], [0.6, 48], [0.78, 60], [0.98, 24], [1.08, 0], [1.2, STANDS.gape]],
  },
  flinch: { up: [[0, -0.05], [0.05, -0.1], [0.24, -0.05]], forth: [[0, 0], [0.05, -0.07], [0.24, 0]], nod: [[0, 6], [0.05, -9], [0.13, 9], [0.24, 6]], gape: [[0, STANDS.gape], [0.05, 9], [0.12, 0], [0.24, STANDS.gape]] },
  // Hit in the lock, it claps shut before anything else; thrown up on its hind edge, it teeters there, and comes down with all its weight.
  stagger: {
    up: [[0, -0.05], [0.1, 0.17], [0.22, 0.08], [0.32, 0.11], [0.44, 0.09], [0.54, -0.17], [0.65, 0.01], [0.76, -0.09], [0.95, STANDS.up]], forth: [[0, 0], [0.1, -0.16], [0.26, -0.24], [0.42, -0.2], [0.54, 0.05], [0.7, 0], [0.95, 0]],
    nod: [[0, 0], [0.1, -46], [0.2, -36], [0.32, -52], [0.43, -45], [0.54, 17], [0.64, -6], [0.76, 11], [0.95, STANDS.nod]],
    gape: [[0, 0], [0.08, 58], [0.19, 0], [0.26, 7], [0.32, 0], [0.54, 0], [0.6, 9], [0.67, 0], [0.8, 0], [0.95, STANDS.gape]],
  },
};
const FALL = { hangs: 0.2, g: 9.8 } as const;
const LANDS = FALL.hangs + Math.sqrt((2 * TRUNK.falls) / FALL.g);
/** Off the rack, flat onto the floor, one hop, and then it is luggage. */
function falling(t: number): Stance {
  const since = t - LANDS;
  if (since < 0) return { up: DOWN + TRUNK.falls - (FALL.g / 2) * Math.max(0, t - FALL.hangs) ** 2, forth: 0, nod: -9 * smooth(0.05, LANDS, t), gape: 5 * smooth(FALL.hangs, LANDS, t) };
  const hop = Math.max(0, 1.15 * since - 6 * since * since);
  return { up: DOWN + hop, forth: 0, nod: -9 * Math.exp(-since * 13) + 3.4 * Math.sin(since * 25) * Math.exp(-since * 9), gape: 20 * Math.sin(Math.min(1, since / 0.17) * Math.PI) * Math.exp(-since * 5) };
}
/** Now and then what waits lifts its lid by a finger, looks out, and shuts it again. */
export const PEEK = { round: 5, from: 3.1, to: 4.2 } as const;
const peeks = (t: number): number => {
  const at = ((t % PEEK.round) + PEEK.round) % PEEK.round;
  return 6 * smooth(PEEK.from, PEEK.from + 0.35, at) * (1 - smooth(PEEK.to - 0.08, PEEK.to, at)) + 1.2 * Math.sin(at * 9) * smooth(PEEK.from + 0.3, PEEK.from + 0.5, at) * (1 - smooth(PEEK.to - 0.2, PEEK.to, at));
};

/** Where its case and its lid are at a moment of an act. Its body is put there by the same numbers, so that a shot meets what is seen. */
export function stanceOf(act: string, t: number): Stance {
  if (act === "hide") return { up: DOWN, forth: 0, nod: 0, gape: peeks(t) };
  if (act === "glows") return { up: DOWN, forth: 0, nod: 0, gape: 3.6 + 0.5 * Math.sin((t / PEEK.round) * Math.PI * 4) };
  const keys = STANCES[act];
  const stance = act === "rise" ? falling(t) : keys ? { up: led(keys.up, t), forth: led(keys.forth, t), nod: led(keys.nod, t), gape: led(keys.gape, t) } : { ...STANDS };
  // No corner of it goes into the floor.
  const a = (stance.nod * Math.PI) / 180;
  stance.up = Math.max(stance.up, CASE.high * Math.cos(a) + CASE.deep * Math.abs(Math.sin(a)) - CASE.up + 0.002);
  return stance;
}

// ---------- What it does ----------

type Rest = "hide" | "wake" | "gulp" | "sprawl" | "torn";
export interface Luggage {
  /** What it does while it rests; `hide` until he comes. */
  why: Rest;
  placed: boolean;
  wakes: number;
  awake: boolean;
  /** Its embers show while it waits; `embers` when its arrival says so, whatever the light. */
  glows: boolean;
  embers: boolean;
  /** Shot at while it waited. */
  knocked: boolean;
  /** What it was doing when a shot met it that does not hold it up, and for how long. */
  goesOn: { mood: Mood; t: number } | null;
  /** Its jaws are around him, and close; once they have (`struck`), it has him by the coat. That lasts as a windup, so that it counts as one who attacks, and a hit on its lock breaks it. */
  holds: boolean;
  /** Has not attacked yet, or was broken off: it does so out of its next dash. */
  fresh: boolean;
  /** A hit in the lock costs it double, but does not break off its first attack, nor the one after an attack that was broken off: everybody gets to see it leap. */
  stubborn: boolean;
  /** Seconds left of this dash, or below 0 of standing before the next one; and the heading of the dash. */
  dash: number;
  to: number;
  zig: 1 | -1;
  /** Seconds for which a shot at the case does not make it flinch again. */
  steady: number;
  /** Seconds for which it still ducks under its lid. */
  duck: number;
  /** Metres a second at which it throws itself. */
  fast: number;
}
type Case = Foe<Luggage>;
const DASH = 0.56;
const STOPS = 0.8;
/** From how far it still attacks whoever runs from it, and how fast that has to be. */
const [CHASES, RUNS] = [5, 2.2];

const tells = (w: World, foe: Foe, what: string, up = 0.6, forth = 0.3): void => void w.events.push({ kind: "own", what, ...ahead(foe, forth, 0, up) });
function rests(foe: Case, why: Rest): void {
  moodOf(foe, "rest");
  [foe.own.why, foe.own.holds] = [why, false];
}
/** It had its mouth open for him, and falls on its belly. */
function misses(w: World, foe: Case): void {
  rests(foe, "sprawl");
  tells(w, foe, "trunk-lands", 0.05, 0.2);
}
/** It stands a moment before each dash; `least` for a longer look. */
function stand(w: World, foe: Case, least = 0.16): void {
  foe.own.dash = -(least + chance(w) * 0.14);
}
function letsGo(w: World, foe: Case): void {
  if (foe.own.holds && foe.struck) w.hero.snared = 0;
  foe.own.holds = false;
}

/** Where he will be in so many seconds, as it sees it: which way, and how far. Whoever comes towards it is never behind it. */
function lead(w: World, foe: Foe, seconds: number): { way: number; far: number } {
  const [gap, to] = [gapTo(w, foe), headingTo(foe, w.hero)];
  const [s, c] = [Math.sin(to), Math.cos(to)];
  const [out, left] = [(w.hero.vx * s + w.hero.vz * c) * seconds, (w.hero.vx * c - w.hero.vz * s) * seconds];
  const straight = Math.max(gap + out, gap * 0.6, STOPS);
  return { way: to + Math.atan2(left, straight), far: Math.hypot(left, straight) };
}
/** Rears up, when he is near enough and in front of it. */
function rears(w: World, foe: Case, within: number): boolean {
  const { hero } = w;
  if (gapTo(w, foe) >= within || Math.abs(hero.y - foe.y) >= 1.2 || Math.abs(turnTo(foe.heading, headingTo(foe, hero))) >= 0.35 || !mayAttack(w, foe) || !sees(w, foe, hero)) return false;
  foe.own.fresh = false;
  moodOf(foe, "windup");
  tell(w, "windup", foe);
  return true;
}
function stalk(w: World, foe: Case, dt: number): void {
  const { tune } = trunk;
  const { hero } = w;
  const { own } = foe;
  const [gap, to] = [gapTo(w, foe), headingTo(foe, hero)];
  const runs = hero.vx * Math.sin(to) + hero.vz * Math.cos(to) > RUNS;
  if (own.dash > 0) {
    own.dash = Math.max(0, own.dash - dt);
    const t = DASH - own.dash;
    face(foe, own.to, dt, 0.3);
    // Right in front of him it digs its hands in.
    const near = Math.abs(turnTo(own.to, to)) < 1 ? clamp((gap - 1.5) / 0.9, 0, 1) : 1;
    const speed = tune.speed * smooth(-0.04, 0.12, t) * (1 - smooth(DASH - 0.14, DASH, t)) * near;
    [foe.vx, foe.vz] = [Math.sin(foe.heading) * speed, Math.cos(foe.heading) * speed];
    if (own.dash > 0) return;
    if ((!runs && !own.fresh) || !rears(w, foe, CHASES)) stand(w, foe);
    return;
  }
  own.dash = Math.min(0, own.dash + dt);
  // Whoever runs from it gets no rest.
  if (runs) own.dash = Math.max(own.dash, -0.06);
  const way = wayTo(w, foe);
  const seen = foe.lost === 0 && Math.abs(turnTo(way, to)) < 0.3;
  const after = runs && seen ? lead(w, foe, 0.5).way : way;
  face(foe, after, dt, 0.16);
  if (own.dash > -0.12 && rears(w, foe, tune.near)) return;
  if (own.dash < 0) return;
  own.dash = DASH;
  own.zig = own.zig === 1 ? -1 : 1;
  const waits = !mayAttack(w, foe) || nearerThan(w, foe) >= 2;
  if (waits && seen) {
    // While others are at him, it runs along a ring around him.
    if (chance(w) < 0.2) foe.side = foe.side === 1 ? -1 : 1;
    own.to = to + foe.side * (Math.PI / 2 - clamp((gap - tune.ring) * 0.6, -1.1, 1.1));
  } else own.to = after + own.zig * (gap > 4.5 && !runs ? 0.38 : 0.12);
}

export const trunk: FoeKind = {
  tune: {
    ...PLAIN, radius: 0.46, weakRadius: 0.15, faces: 1, health: 80, speed: 6.8, tall: 0.95, rise: 1.15, near: 4.2, ring: 4.2,
    windup: 0.65, lunge: 0.42, lungeSpeed: 8, reach: 0.85, damage: 11, rest: TRUNK.sprawl, flinch: 0.24, stagger: 0.95, kick: 1.6, stops: 0,
  },
  shapes,
  starts(w, foe: Case, own) {
    foe.own = {
      why: "hide", placed: own.placed === true, wakes: typeof own.wakes === "number" ? own.wakes : TRUNK.wakes, awake: own.awake === true,
      glows: own.glows === true, embers: own.glows === true, knocked: false, goesOn: null, holds: false, fresh: true, stubborn: true, dash: -0.2, to: foe.heading, zig: chance(w) < 0.5 ? 1 : -1, steady: 0, duck: 0, fast: 0,
    };
    if (foe.own.placed) moodOf(foe, "rest");
  },
  think(w, foe: Case, dt) {
    const { tune } = trunk;
    const { hero } = w;
    const { own } = foe;
    const gap = gapTo(w, foe);
    [foe.vx, foe.vz] = [0, 0];
    [own.duck, own.steady] = [Math.max(0, own.duck - dt), Math.max(0, own.steady - dt)];
    if (foe.mood !== "windup") letsGo(w, foe);
    if (own.goesOn && (foe.mood === "flinch" || foe.mood === "stagger")) [foe.mood, foe.t] = [own.goesOn.mood, own.goesOn.t + foe.t];
    own.goesOn = null;
    // Whatever strikes it while it waits only wakes it.
    if (!own.awake && (foe.mood === "flinch" || foe.mood === "stagger")) {
      own.knocked = true;
      rests(foe, "hide");
    }
    if (foe.mood === "flinch" && foe.t <= dt) {
      if (own.steady > 0) moodOf(foe, "chase");
      else own.steady = TRUNK.steady;
    }
    switch (foe.mood) {
      case "rise":
        if (foe.t >= tune.rise) rests(foe, "hide");
        break;
      case "rest": {
        if (own.why === "hide") {
          own.glows = own.embers || (typeof w.own?.dark === "number" && w.own.dark > 0.3);
          if (!own.awake && !own.knocked && (gap > own.wakes || Math.abs(hero.y - foe.y) > 2)) break;
          own.awake = true;
          rests(foe, "wake");
          tells(w, foe, "trunk-wakes");
          break;
        }
        if (own.why === "wake" && foe.t > 0.45) face(foe, headingTo(foe, hero), dt, 0.1);
        if (foe.t < TRUNK[own.why]) break;
        moodOf(foe, "chase");
        stand(w, foe);
        // With a piece of him in it, it first runs off.
        if (own.why === "gulp") [own.dash, own.to] = [DASH, headingTo(hero, foe) + foe.side * 0.6];
        break;
      }
      case "chase":
        stalk(w, foe, dt);
        break;
      case "windup":
        if (own.holds) {
          // It hangs on to him, and gives way only as far as he does.
          face(foe, headingTo(foe, hero), dt, 0.2);
          const pull = clamp((gap - STOPS) * 8, -2, 5);
          [foe.vx, foe.vz] = [Math.sin(foe.heading) * pull, Math.cos(foe.heading) * pull];
          if (!foe.struck) {
            // Until its jaws meet it goes with him, wherever he runs: only a dodge gets him out from between them.
            const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
            const [out, left] = [Math.max(0, hero.vx * s + hero.vz * c), hero.vx * c - hero.vz * s];
            [foe.vx, foe.vz] = [foe.vx + s * out + c * left, foe.vz + c * out - s * left];
            if (foe.t < TRUNK.snaps) break;
            // The lid claps shut: on him, or on nothing.
            if (gap < tune.reach + 0.25 && hurt(w, tune.damage, ahead(foe, 0.5, 0, 0.8))) {
              foe.struck = true;
              hero.snared = TRUNK.snares;
              tells(w, foe, "trunk-bites", 0.8, 0.5);
            } else misses(w, foe);
          } else if (hero.dodging !== null) {
            rests(foe, "torn");
            tells(w, foe, "trunk-torn", 0.8, 0.5);
          } else if (foe.t >= TRUNK.snaps + TRUNK.snares || hero.snared === 0) {
            letsGo(w, foe);
            rests(foe, "gulp");
          }
          break;
        }
        // It looks where he is going, until shortly before it leaps: to run on straight does not help, a turn or a dodge does.
        if (foe.t < tune.windup * 0.78) face(foe, lead(w, foe, tune.windup - foe.t + 0.4).way, dt, 0.25);
        if (foe.t < tune.windup) break;
        // It throws itself at the place where he stands now, and a little further if he runs from it.
        own.fast = clamp(lead(w, foe, tune.lunge * 0.5).far - 0.3, 1.5, CHASES) / tune.lunge;
        own.stubborn = false;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      case "lunge":
        [foe.vx, foe.vz] = [Math.sin(foe.heading) * own.fast, Math.cos(foe.heading) * own.fast];
        if (gap < STOPS) [foe.vx, foe.vz] = [0, 0];
        if (foe.t > 0.1 && gap < tune.reach && !isSafe(hero) && Math.abs(hero.y - foe.y) < 1.2 && Math.abs(turnTo(foe.heading, headingTo(foe, hero))) < 0.9) {
          moodOf(foe, "windup");
          own.holds = true;
          break;
        }
        if (foe.t >= tune.lunge) misses(w, foe);
        break;
      case "flinch":
      case "stagger":
        if (foe.t < tune[foe.mood]) break;
        // Broken off, it tries again as soon as it can.
        if (foe.mood === "stagger") own.fresh = own.stubborn = true;
        moodOf(foe, "chase");
        stand(w, foe, 0.14);
        break;
      case "held":
    }
  },
  takes(w, foe: Case, { points, weak }) {
    if (foe.own.why === "hide" && foe.mood === "rest") foe.own.knocked = true;
    if ((foe.own.why === "wake" && foe.mood === "rest") || (foe.own.stubborn && foe.mood === "windup" && !foe.own.holds)) foe.own.goesOn = { mood: foe.mood, t: foe.t };
    if (weak) letsGo(w, foe);
    if (points > 0) return points;
    // The lid holds: it ducks under it.
    if (foe.mood === "chase" && foe.own.duck === 0) foe.own.duck = TRUNK.duck;
    tells(w, foe, "trunk-clang", 0.8, 0.2);
    return 0;
  },
  falls: (w, foe: Case) => letsGo(w, foe),
  volumes(foe: Case, w) {
    const { act, t } = trunk.doing(foe, w);
    const { up, forth, nod, gape } = stanceOf(act, t ?? 0);
    const turned = (y: number, z: number, about: readonly [number, number], degrees: number): [number, number] => {
      const [a, dy, dz] = [(degrees * Math.PI) / 180, y - about[0], z - about[1]];
      return [about[0] + dy * Math.cos(a) - dz * Math.sin(a), about[1] + dy * Math.sin(a) + dz * Math.cos(a)];
    };
    const at = (x: number, y: number, z: number): { x: number; y: number; z: number } => {
      const [high, out] = turned(y, z, [CASE.up, 0], nod);
      return ahead(foe, out + forth, x, high + up);
    };
    const list: Volume[] = [];
    for (const x of [-0.19, 0.19]) for (const z of [-0.07, 0.07]) list.push({ ...at(x, 0.44, z), r: 0.23, worth: gape > TRUNK.bare ? 1 : TRUNK.hide });
    // Pulled down over the rim while it is shut, and away over the hinge when it opens.
    const slid = pulled(gape);
    for (const x of [-0.21, 0, 0.21]) {
      for (const z of [-0.1, 0.1]) list.push({ ...at(x, ...turned(CASE.rim + 0.09 - slid, z, [CASE.rim - slid, CASE.back], -gape)), r: 0.175, worth: 0 });
    }
    const facing = Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < 1.35;
    if (gape > TRUNK.bare && facing) list.push({ ...at(0, 0.577, 0.3), r: trunk.tune.weakRadius, weak: true });
    return list;
  },
  danger: ({ mood, t, own, struck }: Case) => (own.holds ? (struck ? null : TRUNK.snaps - t) : mood === "windup" ? trunk.tune.windup - t : mood === "lunge" ? 0 : null),
  doing(foe: Case) {
    const { mood, t, own } = foe;
    switch (mood) {
      // In the arms of starlight it dangles, wide open.
      case "held": return { act: "stagger", t: 0.3 };
      case "chase": return own.duck > 0 ? { act: "duck", t: TRUNK.duck - own.duck } : { act: Math.hypot(foe.pace.ahead, foe.pace.left) > 0.5 ? "scuttle" : "idle", t: null };
      case "windup": return { act: own.holds ? "hold" : "windup", t };
      case "lunge": return { act: "pounce", t };
      case "rest": return own.why === "hide" ? { act: own.glows ? "glows" : "hide", t: t + ((foe.id * 1.7) % PEEK.round) } : { act: own.why, t };
      default: return { act: mood, t };
    }
  },
};
