import { footing, pushOut } from "../ground";
import { face, gapTo, go, mayAttack, wayTo } from "../minds";
import {
  ahead, aimAt, blow, chance, clamp, type Foe, type FoeKind, flatGap, headingTo, hurt, isClear, moodOf, passes, PLAIN, sees, type Spot, tell, throwBolt, type World,
} from "../world";
import { shapes } from "./conductor-shapes";

/**
 * The Conductor keeps his distance and throws tickets, three at a time with room to step between; whoever comes close
 * gets his ticket punch. After two attacks, or one that cost him dearly, he steps backwards into the dark and comes out of it elsewhere. His watch
 * runs him: hit while he winds up, it stops, and so does he. Then his time catches up, and his next attack goes through.
 *
 * His arrival may say `own: { doors: [{ x, z, y? }, …] }`: the places where he comes out, more than 4.5 m from the
 * banisher. Without them it is about 4 m to one side. With `hatch: true` the dark lies on the floor, and he drops into
 * it and climbs out of it, as through the hatches of a roof.
 */

/** In metres, seconds and points: his rules, his movements and his effects agree on these. */
export const CONDUCTOR = {
  /** Metres that he keeps between them. */
  keeps: [7, 10],
  tickets: { near: 12, windup: 0.9, throws: 0.5, leaves: 0.1, rest: 1.1, spread: 0.24, speed: 8.5, up: 1.05, low: 0.62, r: 0.2, lasts: 2.4, damage: 9 },
  /** He steps forward with the blow; `reach` is where the jaws close, from where he then stands. */
  punch: { near: 3, windup: 0.7, lasts: 0.4, hits: 0.12, speed: 5, reach: 1.8, wide: 0.45, damage: 13, push: 6, rest: 0.8, missed: 1.35 },
  /** From the first step back until he is gone, and the moment from which nothing reaches him. He goes `after` so many attacks, or after one if it cost him `hurt` points. */
  leaves: { lasts: 1.1, gone: 0.62, after: 2, hurt: 130, aside: 4, clear: 4.5 },
  stopped: 1.5,
  /** Seconds after a stagger or a stop for which neither can happen again: he gets to act. */
  firm: 1.2,
  /** Metres that two of them keep between each other, and how clear the way to the banisher has to be of another. */
  apart: 3, clear: 1.5,
  /** The share of a warning after which he no longer turns: where he looks then, it goes. */
  aims: 0.65,
} as const;
/** Where a fan goes: the headings of the three tickets. */
export const fanOf = (heading: number): readonly number[] => [-1, 0, 1].map((n) => heading + n * CONDUCTOR.tickets.spread);
const { tickets: TICKETS, punch: PUNCH, leaves: LEAVES } = CONDUCTOR;

export interface Conductor {
  doors: readonly Spot[];
  hatch: boolean;
  /** The door he last came out of. */
  door: number;
  does: "tickets" | "punch";
  /** Attacks since he last changed his place, and the health he brought there. */
  done: number;
  whole: number;
  leaves: boolean;
  /** Seconds that he stands before he strolls back the other way. */
  pause: number;
  /** Seconds for which his time still stands. */
  stopped: number;
  /** Seconds for which nothing staggers him, and what he was doing when a shot tried to. */
  firm: number;
  kept: { mood: Foe["mood"]; t: number; struck: boolean } | null;
  /** Seconds on his feet since his last attack: a flinch does not make him wait anew. */
  ready: number;
}

const isRoomy = (w: World, at: Spot): boolean => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([x, z]) => {
  const under = footing(w, { x: at.x + x!, y: at.y, z: at.z + z! }, 0.6);
  return under !== null && Math.abs(under.y - at.y) < 0.4;
});

const othersOf = (w: World, foe: Foe): readonly Foe[] => w.foes.filter((other) => other !== foe && other.who === foe.who);
const isApart = (w: World, foe: Foe, at: Spot): boolean => othersOf(w, foe).every((other) => flatGap(at, other) >= CONDUCTOR.apart);
/** Whether another of them stands before him in the way of his tickets. */
function isCovered(w: World, foe: Foe): boolean {
  const [dx, dz] = [w.hero.x - foe.x, w.hero.z - foe.z];
  const far = Math.hypot(dx, dz) || 1;
  return othersOf(w, foe).some((other) => {
    const [ox, oz] = [other.x - foe.x, other.z - foe.z];
    const along = (ox * dx + oz * dz) / far;
    return along > 0 && along < far && Math.abs(ox * dz - oz * dx) / far < CONDUCTOR.clear;
  });
}

/** Where he comes out next. */
function elsewhere(w: World, foe: Foe<Conductor>): Spot & { door: number } {
  const { doors, door } = foe.own;
  const { hero } = w;
  const other = doors.map((at, i) => ({ x: at.x, y: at.y, z: at.z, door: i })).filter(({ door: i }) => i !== door);
  if (other.length) {
    const clear = other.filter((at) => flatGap(at, hero) >= LEAVES.clear);
    const free = clear.filter((at) => isApart(w, foe, at));
    const far = free.length ? free : clear;
    if (!far.length) return other.reduce((a, b) => (flatGap(a, hero) > flatGap(b, hero) ? a : b));
    // Most often where he can throw at once, and never quite surely.
    return far.map((at) => ({ at, miss: Math.abs(flatGap(at, hero) - 8.5) + chance(w) * 5 })).reduce((a, b) => (a.miss < b.miss ? a : b)).at;
  }
  const to = headingTo(foe, hero);
  // To one side of him, seen from the banisher, and next time to the other.
  for (const aside of [LEAVES.aside, LEAVES.aside * 0.75]) {
    for (const side of [foe.side, -foe.side]) {
      for (const back of [0, 1.5, -1.5]) {
        const at = ahead({ ...foe, heading: to }, -back, side * aside);
        if (flatGap(at, hero) < LEAVES.clear || !isApart(w, foe, at) || !isRoomy(w, at) || !isClear(w, [foe.x, foe.y + 0.8, foe.z], [at.x, at.y + 0.8, at.z])) continue;
        const free = { ...at };
        if (!pushOut(w, free, conductor.tune.radius, conductor.tune.tall)) return { ...at, door: -1 };
      }
    }
  }
  return { x: foe.x, y: foe.y, z: foe.z, door };
}

function comesOut(w: World, foe: Foe<Conductor>): void {
  const { x, y, z, door } = elsewhere(w, foe);
  Object.assign(foe, { x, y, z, was: { x, y, z }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, lost: 0, side: -foe.side });
  foe.on = footing(w, foe, 1)?.floor ?? null;
  foe.heading = headingTo(foe, w.hero);
  Object.assign(foe.own, { door, done: 0, whole: foe.health, leaves: false, ready: 0 });
  moodOf(foe, "rise");
  tell(w, "rise", foe);
}

/** Three tickets at once, from his left hand, low enough for a bench to stop them. */
function throwFan(w: World, foe: Foe): void {
  const hand = ahead(foe, 0.75, 0.15, TICKETS.up);
  const far = clamp(flatGap(foe, w.hero), 3, TICKETS.near);
  for (const way of fanOf(foe.heading)) {
    const to = { x: foe.x + Math.sin(way) * far, y: w.hero.y + TICKETS.low, z: foe.z + Math.cos(way) * far };
    throwBolt(w, foe, hand, aimAt(hand, to, TICKETS.speed), { kind: "ticket", damage: TICKETS.damage, r: TICKETS.r, lasts: TICKETS.lasts });
  }
}

/** The jaws close: whoever stands before him within the reach of that long arm is punched. */
function bite(w: World, foe: Foe): void {
  const { hero } = w;
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
  const [forth, aside] = [dx * sin + dz * cos, Math.abs(dx * cos - dz * sin)];
  blow(w, foe, ahead(foe, PUNCH.reach, 0.1, 1.4));
  if (forth > 0 && forth < PUNCH.reach + 0.32 && aside < PUNCH.wide + 0.32 && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, PUNCH.damage, foe, PUNCH.push);
}

export const conductor: FoeKind = {
  tune: {
    ...PLAIN, radius: 0.34, weakRadius: 0.2, faces: 1, health: 230, speed: 2.2, tall: 2.2, ranged: true,
    rise: 1.2, near: TICKETS.near, ring: 8.5, windup: TICKETS.windup, lunge: TICKETS.throws, lungeSpeed: PUNCH.speed, reach: PUNCH.reach, damage: TICKETS.damage, rest: TICKETS.rest,
    flinch: 0.25, stagger: 0.9, kick: 2.2, stops: 0,
  },
  shapes,
  starts(_, foe, { doors = [], hatch = false }) {
    const places = (doors as readonly { x: number; y?: number; z: number }[]).map(({ x, y, z }) => ({ x, y: y ?? foe.y, z }));
    foe.own = { doors: places, hatch: Boolean(hatch), door: places.findIndex((at) => flatGap(at, foe) < 1), does: "tickets", done: 0, whole: foe.health, leaves: false, pause: 0, stopped: 0, firm: 0, kept: null, ready: 0 } satisfies Conductor;
  },
  aloft: ({ mood, t, own }: Foe<Conductor>) => mood === "rest" && own.leaves && t > LEAVES.gone,
  danger: ({ mood, t, own }: Foe<Conductor>) => {
    const { windup, hits } = own.does === "punch" ? PUNCH : { windup: TICKETS.windup, hits: TICKETS.leaves };
    return mood === "windup" ? windup + hits - t : mood === "lunge" && t < hits ? hits - t : null;
  },
  takes(w, foe: Foe<Conductor>, { weak, points }) {
    if (points >= foe.health) return points;
    if (!weak || foe.mood !== "windup" || foe.own.firm > 0) {
      // The stagger comes after this answer, so he goes on from here in his next step.
      if (foe.own.firm > 0 && foe.mood !== "stagger") foe.own.kept ??= { mood: foe.mood, t: foe.t, struck: foe.struck };
      return points;
    }
    foe.own.kept = null;
    foe.own.stopped = CONDUCTOR.stopped;
    w.events.push({ kind: "own", what: "conductor stops", x: foe.x, y: foe.y + 1.4, z: foe.z });
    return points;
  },
  think(w, foe: Foe<Conductor>, dt) {
    const { own } = foe;
    const { hero } = w;
    const { tune } = conductor;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    [foe.vx, foe.vz] = [0, 0];
    if (own.kept) Object.assign(foe, own.kept);
    own.kept = null;
    if (foe.mood !== "stagger") own.stopped = 0;
    own.firm = Math.max(0, own.firm - dt);
    if (foe.mood === "chase" || foe.mood === "flinch") own.ready += dt;
    switch (foe.mood) {
      case "rise":
        face(foe, to, dt, 0.12);
        if (foe.t < tune.rise) break;
        // He comes out of the dark to throw, not to stroll.
        own.ready = 0.5;
        moodOf(foe, "chase");
        break;
      case "chase": {
        own.leaves = false;
        if (own.done >= LEAVES.after || (own.done > 0 && own.whole - foe.health >= LEAVES.hurt)) {
          own.leaves = true;
          moodOf(foe, "rest");
          w.events.push({ kind: "own", what: "conductor leaves", x: foe.x, y: foe.y + 1, z: foe.z });
          break;
        }
        const way = wayTo(w, foe);
        face(foe, way, dt, 0.14);
        const seen = sees(w, foe, hero);
        const steep = Math.abs(hero.y - foe.y);
        const does = gap < PUNCH.near && steep < 1.2 ? "punch" : "tickets";
        if (seen && steep < 3 && gap < TICKETS.near && own.ready > (does === "punch" ? 0.25 : 0.7) && !isCovered(w, foe) && mayAttack(w, foe)) {
          own.does = does;
          moodOf(foe, "windup");
          tell(w, "windup", foe);
          break;
        }
        if (!seen) {
          // Whoever hides is looked for, but not visited.
          go(foe, way, gap > 5 ? 1 : 0.4);
          break;
        }
        const [least, most] = CONDUCTOR.keeps;
        const inward = gap > most ? 1 : gap < least ? -1 : 0;
        const other = othersOf(w, foe).filter((one) => flatGap(foe, one) < CONDUCTOR.apart).sort((a, b) => flatGap(foe, a) - flatGap(foe, b))[0];
        if (other) {
          // Two of them do not stand in one place: each goes to his own side.
          const aside = (foe.x - other.x) * Math.cos(to) - (foe.z - other.z) * Math.sin(to);
          foe.side = (Math.abs(aside) > 0.1 ? aside > 0 : foe.id > other.id) ? 1 : -1;
          own.pause = 0;
          go(foe, to, inward * 0.7, 0.7 * foe.side);
          break;
        }
        own.pause -= dt;
        go(foe, to, inward, inward || own.pause > 0 ? 0 : 0.5 * foe.side);
        // Where a wall ends his stroll he goes the other way.
        if (!inward && own.pause < -0.4 && foe.t > 0.4 && Math.abs(foe.pace.left) < 0.15) {
          foe.side = foe.side === 1 ? -1 : 1;
          own.pause = 0.25;
        }
        break;
      }
      case "windup": {
        const { windup } = own.does === "punch" ? PUNCH : TICKETS;
        if (foe.t < windup * CONDUCTOR.aims) face(foe, to, dt, 0.2);
        if (foe.t < windup) break;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      }
      case "lunge":
        if (own.does === "punch") {
          if (foe.t <= PUNCH.hits) go(foe, foe.heading, 1, 0, PUNCH.speed);
          if (passes(foe.t - dt, dt, PUNCH.hits)) bite(w, foe);
        } else if (passes(foe.t - dt, dt, TICKETS.leaves)) throwFan(w, foe);
        if (foe.t < (own.does === "punch" ? PUNCH.lasts : TICKETS.throws)) break;
        foe.rests = own.does === "tickets" ? TICKETS.rest : foe.struck ? PUNCH.rest : PUNCH.missed;
        own.done++;
        own.ready = 0;
        moodOf(foe, "rest");
        break;
      case "rest":
        if (!own.leaves) {
          if (foe.t >= foe.rests) moodOf(foe, "chase");
        } else if (foe.t >= LEAVES.lasts) comesOut(w, foe);
        break;
      case "flinch":
        if (foe.t >= tune.flinch) moodOf(foe, "chase");
        break;
      case "stagger":
        if (own.stopped > 0) {
          own.stopped -= dt;
          if (own.stopped > 0) break;
        } else if (foe.t < tune.stagger) break;
        // His time catches up: what comes now nobody stops.
        own.firm = CONDUCTOR.firm;
        own.ready = Math.max(own.ready, 0.6);
        moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing({ mood, t, rests, pace, own }: Foe<Conductor>) {
    const { does, hatch, leaves, stopped } = own;
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "rise": return { act: hatch ? "emerge" : "rise", t };
      case "chase": {
        const [ahead, aside] = [Math.abs(pace.ahead), Math.abs(pace.left)];
        return { act: Math.max(ahead, aside) < 0.25 ? "idle" : aside > ahead ? "sidewalk" : "walk", t: null };
      }
      case "windup": return { act: does === "punch" ? "raise" : "windup", t };
      case "lunge": return { act: does === "punch" ? "punch" : "throw", t };
      case "rest":
        if (leaves) return { act: hatch ? "sink" : "leave", t };
        // After a hit he has nothing to pull out of the floor.
        return does === "punch" ? { act: "pull", t: t + PUNCH.missed - rests } : { act: "deal", t };
      case "stagger": return stopped > 0 ? { act: does === "punch" ? "raise stopped" : "windup stopped", t: CONDUCTOR.stopped - stopped } : { act: "stagger", t };
      default: return { act: mood, t };
    }
  },
};
