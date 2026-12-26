import { lookOf } from "../../arena/banisher";
import { ATTACKERS } from "../../arena/kinds";
import { face, gapTo, go, mayAttack, nearerThan, wayTo } from "../minds";
import { type Foe, type FoeKind, headingTo, hurt, moodOf, near, passes, PLAIN, sees, smooth, tell, turnTo, type World } from "../world";
import { shapes } from "./queuer-shapes";

/**
 * The Queuer has waited so long that it has turned to stone, as long as somebody looks. Inside 35 degrees of his crosshair
 * and in plain sight it is a statue, in whatever step it was in, and shots at anything but its ticket chip off it. Looked
 * away from, hit at its ticket, or in the dark (`w.flags.has("dark")`), it creaks once and comes, faster than he runs and without a sound.
 * Whoever lets it come within 1.7 m is grabbed, watched or not: it raises both hands, brings them down and holds him, and a
 * dodge tears him loose.
 */

/** In metres, seconds and points: its rules, its movements and its effects agree on these. */
export const QUEUER = {
  /** `angle` from his crosshair, as his camera sees it, which stands so far `behind` him and so `high`; `blinks` is how long he must look away. */
  seen: { angle: (35 * Math.PI) / 180, behind: 2.6, high: 1.65, blinks: 0.1 },
  /** What a shot at the body of a statue is worth. */
  stone: 0.3,
  /** A shot at the ticket of a statue wakes it: so many seconds it comes on, although he looks, and no shot stops it before it raises its hands. */
  roused: 1.1,
  /** The second of its rise at which its ticket is lit: until then that is stone too, though a shot at it costs what one at a body would. */
  wakes: 0.75,
  near: 1.7,
  /** So near it comes while others are at him. */
  halts: 1.45,
  /** Within the first distance its arms are all the way up, and beyond the second they hang. */
  arms: [2.2, 6.5],
  /** It turns after him for `aims` seconds of the warning. `step` is the way it comes with the blow, `runs` the second at which it stands; nearer to him than `short` it does not come. */
  grab: { raise: 0.6, aims: 0.42, hits: 0.1, step: 0.65, runs: 0.24, short: 1.2, lasts: 0.45, reach: 1.35, aside: 0.75, damage: 12 },
  /** It comes so far on while it stops for a grab, within so many seconds. */
  brakes: { way: 0.2, lasts: 0.11 },
  /** It holds him for `lasts` seconds from the hit on; at the second `after` of the blow it has come to a stand and rests on him. */
  hold: { after: 0.2, lasts: 0.85 },
  rest: 1.15,
  /** Once it lets go of him it reels back so far and to its left, in two steps, so that its ticket comes out from behind his back. */
  reels: { way: 0.7, aside: 0.4, from: 0.05, to: 0.42 },
  rise: 1.1,
} as const;
const { seen: SEEN, grab: GRAB, hold: HOLD, brakes: BRAKES, reels: REELS } = QUEUER;
/** What is left of the hold once the blow is over. */
const CLINGS = HOLD.lasts - (HOLD.after - GRAB.hits);

/** Metres that it has come with a blow, by the second of the blow: at full speed until it hits, and then to a stop. */
export function grabStep(t: number): number {
  const speed = GRAB.step / (GRAB.hits + (GRAB.runs - GRAB.hits) / 2);
  const on = Math.min(Math.max(t - GRAB.hits, 0), GRAB.runs - GRAB.hits);
  return speed * (Math.min(t, GRAB.hits) + on - (on * on) / (2 * (GRAB.runs - GRAB.hits)));
}

/** Metres that it has slid on since it began to stop. */
export const brakeWay = (t: number): number => BRAKES.way * (1 - (1 - Math.min(Math.max(t / BRAKES.lasts, 0), 1)) ** 3);
/** How much of its way back it has reeled, 0 to 1, by the second since it let go. */
export const reeled = (t: number): number => smooth(REELS.from, REELS.to, t);

export interface Queuer {
  /** Somebody looks: it is stone. */
  still: boolean;
  /** Seconds since he last looked. */
  unseen: number;
  /** Seconds for which it still comes on although he looks. */
  roused: number;
  /** It stands in the middle of a step, for it has come some way since it last did anything else. */
  strides: boolean;
  /** 0 to 1: how far its arms are up as it comes. */
  arms: number;
  /** The share of its speed that it has already. */
  pace: number;
  /** It has him. */
  holds: boolean;
  /** Struck when a shot moves it no more than a wall, as stone or while it staggers already: what it was doing, and for how long. */
  goes: { mood: Foe["mood"]; t: number } | null;
  /** It wakes among grey figures that do nothing, so the page draws no ring round it as it does. */
  hangs: true;
}

/** Whether he looks at it: near enough to his crosshair, in front of him, and with nothing in between. */
export function isWatched(w: World, foe: Foe): boolean {
  if (w.flags.has("dark")) return false;
  const { hero } = w;
  const [sin, cos] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const [dx, dz] = [foe.x - hero.x, foe.z - hero.z];
  // What stands behind his back can still be before the camera.
  if (dx * sin + dz * cos < 0) return false;
  const [x, y, z] = [dx + sin * SEEN.behind, foe.y + 1.2 - hero.y - SEEN.high, dz + cos * SEEN.behind];
  const [lx, ly, lz] = lookOf(hero.yaw, hero.pitch);
  const off = Math.acos(Math.min(1, (x * lx + y * ly + z * lz) / (Math.hypot(x, y, z) || 1)));
  return off < SEEN.angle && sees(w, foe, hero);
}

export const queuer: FoeKind = {
  tune: {
    ...PLAIN, radius: 0.34, weakRadius: 0.19, faces: 1, health: 60, speed: 5.5, tall: 1.8,
    rise: QUEUER.rise, near: QUEUER.near, ring: QUEUER.halts, windup: GRAB.raise, lunge: GRAB.lasts, lungeSpeed: GRAB.step / 0.17, reach: GRAB.reach, damage: GRAB.damage, rest: QUEUER.rest,
    flinch: 0.28, stagger: 1.05, kick: 2.4, stops: 0,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { still: true, unseen: 0, roused: 0, strides: false, arms: 0, pace: 0, holds: false, goes: null, hangs: true } satisfies Queuer),
  danger: ({ mood, t }) => (mood === "windup" ? GRAB.raise + GRAB.hits - t : mood === "lunge" && t < GRAB.hits ? GRAB.hits - t : null),
  takes(_, foe: Foe<Queuer>, { points, weak, by }) {
    if (by === "angel") return points;
    const { mood, t, own } = foe;
    const sleeps = mood === "rise" && t < QUEUER.wakes;
    const stone = mood === "rise" || (mood === "chase" && own.still);
    // What a shot does to its mood comes after this answer, so it takes up again what it was doing in its next step. One stagger is one stagger, however often it is hit meanwhile.
    if (mood === "stagger" || sleeps || (stone && !weak)) own.goes = { mood, t };
    else if (weak && mood === "chase" && own.still) [own.goes, own.roused] = [{ mood, t }, QUEUER.roused];
    else if (mood === "chase" && own.roused > 0) own.goes = { mood, t };
    if (weak) return sleeps ? points / 2 : points;
    return stone ? points * QUEUER.stone : points;
  },
  think(w, foe: Foe<Queuer>, dt) {
    const { own } = foe;
    const { hero } = w;
    const { tune } = queuer;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    const level = Math.abs(hero.y - foe.y) < 1.4;
    [foe.vx, foe.vz] = [0, 0];
    if (foe.mood !== "chase") own.arms = 0;
    if (own.goes !== null) {
      if (foe.mood === "flinch" || foe.mood === "stagger") Object.assign(foe, { mood: own.goes.mood, t: own.goes.t + dt, struck: false });
      if (own.goes.mood !== "stagger") Object.assign(foe, { kx: 0, kz: 0 });
      own.goes = null;
    }
    const watched = isWatched(w, foe);
    own.unseen = watched ? 0 : own.unseen + dt;
    own.roused = foe.mood === "chase" ? Math.max(0, own.roused - dt) : 0;
    if (foe.mood !== "chase" && foe.mood !== "windup") own.pace = 0;
    switch (foe.mood) {
      case "rise":
        if (foe.t >= tune.rise) moodOf(foe, "chase");
        break;
      case "chase": {
        const free = mayAttack(w, foe);
        if (gap < tune.near && free && level && foe.t > 0.15 && sees(w, foe, hero)) {
          own.still = own.strides = false;
          moodOf(foe, "windup");
          tell(w, "windup", foe);
          break;
        }
        const was = own.still;
        own.still = own.roused === 0 && (watched || (own.unseen < SEEN.blinks && !w.flags.has("dark")));
        if (own.still) {
          // Nobody is lost who is only being looked at.
          foe.lost = own.pace = 0;
          break;
        }
        const way = wayTo(w, foe);
        // Somebody else is at him: it stands right behind them, or behind him.
        const waits = (!free || nearerThan(w, foe) >= ATTACKERS) && gap < 2.1;
        if ((waits || gap < QUEUER.halts) && foe.lost === 0) {
          own.still = true;
          own.pace = 0;
          break;
        }
        if (was) w.events.push({ kind: "own", what: "queuer creaks", x: foe.x, y: foe.y + 1, z: foe.z });
        own.strides = true;
        own.pace = near(own.pace, 1, 0.05, dt);
        own.arms = near(own.arms, 1 - smooth(QUEUER.arms[0], QUEUER.arms[1], gap), 0.07, dt);
        face(foe, way, dt, 0.3);
        go(foe, way, own.pace);
        break;
      }
      case "windup":
        if (foe.t < GRAB.aims) face(foe, to, dt, 0.22);
        // Whoever comes running does not stand from one step to the next. Its feet have stopped, so `way` stands still.
        if (own.pace > 0 && foe.t < BRAKES.lasts && gap > GRAB.short) {
          const slides = (brakeWay(foe.t) - brakeWay(foe.t - dt)) / Math.max(dt, 1e-4);
          go(foe, foe.heading, own.pace, 0, slides);
          foe.way -= own.pace * slides * dt;
        }
        if (foe.t < GRAB.raise) break;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      case "lunge": {
        const run = (grabStep(foe.t) - grabStep(foe.t - dt)) / Math.max(dt, 1e-4);
        // It stops short of him, so that nobody ends up inside him.
        if (gap > GRAB.short) go(foe, foe.heading, 1, 0, run);
        if (passes(foe.t - dt, dt, GRAB.hits) && gap < GRAB.reach && level && Math.abs(turnTo(foe.heading, to)) < GRAB.aside && sees(w, foe, hero)) {
          foe.struck = own.holds = hurt(w, GRAB.damage, foe);
          if (own.holds) hero.snared = HOLD.lasts;
        }
        if (foe.t < (own.holds ? HOLD.after : GRAB.lasts)) break;
        foe.rests = QUEUER.rest + (own.holds ? CLINGS : 0);
        moodOf(foe, "rest");
        break;
      }
      case "rest":
        if (own.holds && (hero.snared === 0 || foe.t >= CLINGS)) {
          own.holds = false;
          // He has torn himself loose: its hands close on nothing.
          foe.t = Math.max(foe.t, CLINGS);
        }
        if (foe.rests > QUEUER.rest + 0.01) {
          const since = foe.t - CLINGS;
          go(foe, foe.heading, -REELS.way, REELS.aside, (reeled(since) - reeled(since - dt)) / Math.max(dt, 1e-4));
        }
        if (foe.t >= foe.rests) moodOf(foe, "chase");
        break;
      case "flinch":
        own.strides = own.holds = false;
        if (foe.t >= tune.flinch) moodOf(foe, "chase");
        break;
      case "stagger":
        if (own.holds) hero.snared = 0;
        own.strides = own.holds = false;
        if (foe.t >= tune.stagger) moodOf(foe, "chase");
        break;
      case "held":
        own.strides = false;
    }
  },
  /** While it holds him, whatever fells it lets him go. */
  falls: (w, foe: Foe<Queuer>) => {
    if (foe.own.holds) w.hero.snared = 0;
  },
  doing({ mood, t, rests, own }: Foe<Queuer>) {
    switch (mood) {
      case "held": return { act: "idle", t: null };
      // It comes as far through this act as its arms are up, and stops wherever it is.
      case "chase": return own.strides ? { act: "run", t: own.arms } : { act: "idle", t: null };
      // From the hit on its hands stay on him.
      case "lunge": return own.holds ? { act: "hold", t: t - GRAB.hits } : { act: "grab", t };
      case "rest": {
        const held = rests > QUEUER.rest + 0.01 ? CLINGS : 0;
        return t < held ? { act: "hold", t: t + HOLD.lasts - CLINGS } : { act: held ? "reel" : "rest", t: t - held };
      }
      default: return { act: mood, t };
    }
  },
};
