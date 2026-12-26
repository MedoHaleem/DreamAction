import { type Attack, type BossOwn, bossDanger, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes } from "../boss";
import { footing } from "../ground";
import { face, gapTo, go } from "../minds";
import { ahead, aimAt, blow, chance, clamp, type Foe, type FoeKind, headingTo, hurt, isSafe, layZone, leadOn, near, passes, PLAIN, shove, type Spot, smooth, strikeUp, throwBolt, type World } from "../world";
import { shapes } from "./chair-shapes";

/**
 * The Empty Chair: a coffee-house chair on four spider legs, two long and two short, each pair on one diagonal. It knows
 * where each of its feet stands, so that none of them slides, whatever the body above does; `chair-acts.ts` draws them there.
 */

// ---------- Where and when it strikes: the movements are cut to the same numbers ----------

export const STAB = {
  seconds: 4.2, far: 4.45, near: 1.9,
  hits: [{ marks: 0.2, at: 0.9, r: 0.8, damage: 14 }, { marks: 1, at: 1.65, r: 0.8, damage: 14 }, { marks: 1.8, at: 2.5, r: 1.15, damage: 18 }],
} as const;
export const SIT = { seconds: 5, jumps: 0.62, marks: 1, lands: 1.8, r: 1.9, damage: 20, ring: { r: 2.2, wide: 0.6, fast: 7.5, lasts: 0.5, damage: 10 } } as const;
export const SLEEVES = { seconds: 3.7, runs: 0.1, marks: 0.58, at: 1.38, keeps: 2.2, ahead: 1.6, r: 1.6, damage: 16 } as const;
export const SCRAPE = { seconds: 4.5, runs: 0.55, stops: 1.7, marks: 1.72, narrows: 2.06, narrow: 0.7, rams: 2.4, ends: 2.86, fast: 13.5, wide: 1.3, reach: 1.7, damage: 18 } as const;
export const CANE = { seconds: 3.7, locks: 0.45, shots: [1.05, 1.7], count: 7, fan: 0.2, fast: 9.5, damage: 11, ahead: 1.05, up: 2.65 } as const;
export const CHAIRS = { seconds: 4.6, marks: 0.3, stamps: 1.05, ahead: 2, wide: 1.45, first: 0.95, every: 0.34, count: 4, out: 1.4, r: 1.3, damage: 16 } as const;

/** Not an attack: at each mark on its bar something in it bursts, and while it rears its lamp is bare. */
export const BREAKS = { act: "breaks", seconds: 1.9, at: 0.62 } as const;

export type Leg = "FL" | "FR" | "BL" | "BR";
export const LEGS = ["FL", "FR", "BL", "BR"] as const satisfies readonly Leg[];
/** Where its feet stand when it stands still, to its left and ahead of it. */
export const HOME: Readonly<Record<Leg, readonly [left: number, ahead: number]>> = { FL: [1.8, 1.8], FR: [-1.4, 1.42], BL: [1.4, -1.42], BR: [-1.8, -1.8] };

export interface Foot {
  x: number;
  z: number;
  /** Metres above the floor. */
  up: number;
  /** A step: from where, and how far it is in it, 0..1; null while it stands. */
  from: { x: number; z: number } | null;
  k: number;
  /** The attack moves it, not the walk. */
  held: boolean;
}
export interface ChairOwn extends BossOwn {
  feet: Record<Leg, Foot>;
  /** Where it strikes: one place, or one after another. */
  aim: Spot | null;
  /** Where its stabs of this attack went, and will go. */
  stabs: Spot[];
  /** The way its splinters go. */
  base: number;
  side: 1 | -1;
  /** Its last two attacks: it goes through all it knows before it repeats itself. */
  done: string[];
  /** Which two feet went last. */
  pair: 0 | 1;
}
type Chair = Foe<ChairOwn>;

const homeOf = (foe: Foe, leg: Leg): Spot => ahead(foe, HOME[leg][1], HOME[leg][0]);
const PAIRS = [["FL", "BR"], ["FR", "BL"]] as const;

/** Which feet its attack moves by itself. */
function holds({ mood, attack, at, t }: Foe, leg: Leg): boolean {
  if (mood === "rise") return true;
  if (mood === "stagger") return leg === "FR" && t > 0.12 && t < 2.55;
  if (attack === "stab") return leg === "FL" && at > 0.15 && at < 4;
  if (attack === "sit") return at > SIT.jumps - 0.05 && at < 4.75;
  if (attack === "scrape") return at >= SCRAPE.narrows && at < SCRAPE.ends;
  if (attack === "chairs") return leg[0] === "F" && at > 0.25 && at < 1.6;
  return false;
}
/** Every foot stands until the body has gone too far from it; then it steps, with the one across from it. */
function walkOn(w: World, foe: Chair, dt: number): void {
  const { feet } = foe.own;
  const speed = Math.hypot(foe.vx, foe.vz);
  const lead = Math.min(0.22, 0.62 / Math.max(speed, 0.1));
  const lasts = speed > 4.5 ? 0.12 : 0.2;
  const goal = (leg: Leg): Spot => {
    const home = homeOf(foe, leg);
    return { x: home.x + foe.vx * lead, y: home.y, z: home.z + foe.vz * lead };
  };
  let landed: Spot | null = null;
  for (const leg of LEGS) {
    const foot = feet[leg];
    const held = holds(foe, leg);
    if (foot.held && !held && foe.attack !== "scrape") {
      // The attack has set it down where it belongs.
      const home = homeOf(foe, leg);
      Object.assign(foot, { x: home.x, z: home.z, up: 0, from: null, k: 0 });
    }
    foot.held = held;
    if (held && foe.attack === "scrape" && foe.at < SCRAPE.rams) {
      // It draws its feet in, one pair after the other, until none of them stands wider than what it is going to hurt.
      const k = clamp((foe.at - SCRAPE.narrows - (leg === "FL" || leg === "BR" ? 0 : 0.13)) / 0.14, 0, 1);
      if (k === 0) continue;
      foot.from ??= { x: foot.x, z: foot.z };
      const to = ahead(foe, HOME[leg][1], HOME[leg][0] * SCRAPE.narrow);
      const on = smooth(0, 1, k);
      Object.assign(foot, { x: foot.from.x + (to.x - foot.from.x) * on, z: foot.from.z + (to.z - foot.from.z) * on, up: Math.sin(Math.PI * k) * 0.24 });
      continue;
    }
    if (held) foot.from = null;
    if (held && foe.attack === "scrape") {
      // Too fast for steps: all four scrape over the ground, and hang back a little.
      const at = ahead(foe, HOME[leg][1] - 0.35, HOME[leg][0] * SCRAPE.narrow);
      Object.assign(foot, { x: near(foot.x, at.x, 0.02, dt), z: near(foot.z, at.z, 0.02, dt), up: 0 });
    }
    if (!foot.from) continue;
    const to = goal(leg);
    foot.k = Math.min(1, foot.k + dt / lasts);
    const k = smooth(0, 1, foot.k);
    [foot.x, foot.z, foot.up] = [foot.from.x + (to.x - foot.from.x) * k, foot.from.z + (to.z - foot.from.z) * k, Math.sin(Math.PI * foot.k) * (0.22 + Math.min(0.25, speed * 0.06))];
    if (foot.k < 1) continue;
    [foot.from, foot.up] = [null, 0];
    landed = { x: foot.x, y: foe.y, z: foot.z };
  }
  if (landed) w.events.push({ kind: "own", what: "chair-foot", ...landed, loud: speed > 0.4 ? 0.8 : 0.4 });
  if (LEGS.some((leg) => feet[leg].from)) return;
  const off = (leg: Leg): number => {
    const [foot, to] = [feet[leg], goal(leg)];
    return foot.held ? 0 : Math.hypot(foot.x - to.x, foot.z - to.z);
  };
  const [first, second] = PAIRS.map((pair) => Math.max(...pair.map(off))) as [number, number];
  const next = Math.abs(first - second) < 0.2 ? (1 - foe.own.pair) as 0 | 1 : first > second ? 0 : 1;
  if (Math.max(first, second) < (speed > 0.4 ? 0.55 : 0.2)) return;
  foe.own.pair = next;
  for (const leg of PAIRS[next]) if (!feet[leg].held && off(leg) > 0.06) Object.assign(feet[leg], { from: { x: feet[leg].x, z: feet[leg].z }, k: 0 });
}

// ---------- The six attacks ----------

const standsAt = (w: World, at: Spot): boolean => footing(w, { x: at.x, y: at.y + 0.3, z: at.z }, 0.8) !== null;

/** It comes for him as it raises its arm: he can walk away from it, but not from this. */
function comes(w: World, foe: Chair, to: Spot, keeps: number, at: number, until: number): void {
  const gap = Math.hypot(to.x - foe.x, to.z - foe.z);
  if (gap > keeps && standsAt(w, ahead(foe, 1.5))) go(foe, headingTo(foe, to), smooth(0, 0.2, at) * smooth(until, until - 0.15, at) * clamp((gap - keeps) * 1.2, 0, 1), 0, 7.2);
}

const stab: Attack<ChairOwn> = {
  seconds: STAB.seconds, warn: STAB.hits[0].at, far: 8, weight: 1.3,
  step(w, foe, at, dt) {
    const { own } = foe;
    if (passes(at - dt, dt, dt)) own.stabs = [];
    if (at < 0.8) {
      face(foe, headingTo(foe, w.hero), dt, 0.09);
      comes(w, foe, own.aim && own.stabs.length ? own.aim : w.hero, 3, at, 0.8);
    } else if (own.aim && at < STAB.hits[2].at) face(foe, headingTo(foe, own.aim), dt, 0.1);
    for (const { marks, at: lands, r, damage } of STAB.hits) {
      if (passes(at - dt, dt, marks)) {
        const way = headingTo(foe, w.hero);
        // With the first one it is still on its way to him.
        const far = clamp(gapTo(w, foe), STAB.near, STAB.far + (at < 0.5 ? 2 : 0));
        own.aim = { x: foe.x + Math.sin(way) * far, y: foe.y, z: foe.z + Math.cos(way) * far };
        own.stabs.push(own.aim);
        layZone(w, foe, own.aim, { kind: "chair-stab", r, warn: lands - marks, lasts: 0.1, damage, push: 3 });
      }
      if (passes(at - dt, dt, lands)) blow(w, foe, own.aim!);
    }
  },
};

const sit: Attack<ChairOwn> = {
  seconds: SIT.seconds, warn: SIT.lands, far: 11,
  step(w, foe, at, dt) {
    const { own } = foe;
    if (at < SIT.jumps) {
      face(foe, headingTo(foe, w.hero), dt, 0.08);
      own.aim = { x: foe.x, y: foe.y, z: foe.z };
    } else if (at < SIT.marks) {
      // Its shadow runs after him, and then stays where it is.
      own.aim = { x: near(own.aim!.x, w.hero.x, 0.05, dt), y: w.hero.y, z: near(own.aim!.z, w.hero.z, 0.05, dt) };
    }
    if (passes(at - dt, dt, SIT.marks)) {
      const to = leadOn(w, 0.4, 0.5);
      own.aim = standsAt(w, to) ? to : { x: w.hero.x, y: w.hero.y, z: w.hero.z };
      layZone(w, foe, own.aim, { kind: "chair-sit", r: SIT.r, warn: SIT.lands - SIT.marks, lasts: 0.1, damage: SIT.damage, push: 7 });
    }
    // In the air and while it tips over it still turns to him, so that he always gets to see what hangs under it.
    if (at > 0.8 && at < 2.35) face(foe, headingTo(foe, w.hero), dt, 0.07);
    if (at > 0.75 && at < SIT.lands - 0.1) {
      const left = Math.max(dt, SIT.lands - 0.12 - at);
      const [dx, dz] = [own.aim!.x - foe.x, own.aim!.z - foe.z];
      const k = Math.min(1 / left, 15 / (Math.hypot(dx, dz) || 1));
      [foe.vx, foe.vz] = [dx * k, dz * k];
    }
    if (passes(at - dt, dt, SIT.lands)) {
      const { r, wide, fast, lasts, damage } = SIT.ring;
      blow(w, foe);
      // Whoever dodges through just then is thrown out beside it ahead of the ring, safe until that has gone by.
      if (gapTo(w, foe) < SIT.r && Math.abs(w.hero.y - foe.y) < 1.4 && isSafe(w.hero)) {
        [w.hero.dodging, w.hero.safe] = [null, Math.max(w.hero.safe, SIT.ring.lasts)];
        shove(w, foe, 8);
      }
      layZone(w, foe, foe, { kind: "chair-dust", r, inner: r - wide, warn: 0, lasts, grows: fast, damage, tall: 0.7, push: 3 });
    }
  },
};

const sleeves: Attack<ChairOwn> = {
  seconds: SLEEVES.seconds, warn: SLEEVES.at, far: 7, weight: 1.3,
  step(w, foe, at, dt) {
    if (at < SLEEVES.marks) {
      face(foe, headingTo(foe, w.hero), dt, 0.14);
      comes(w, foe, w.hero, SLEEVES.keeps, at, SLEEVES.marks);
    }
    if (passes(at - dt, dt, SLEEVES.marks)) layZone(w, foe, ahead(foe, SLEEVES.ahead), { kind: "chair-clap", r: SLEEVES.r, warn: SLEEVES.at - SLEEVES.marks, lasts: 0.1, damage: SLEEVES.damage, tall: 1.7, push: 4 });
    if (passes(at - dt, dt, SLEEVES.at)) blow(w, foe, ahead(foe, SLEEVES.ahead + 0.6, 0, 1.2));
  },
};

const scrape: Attack<ChairOwn> = {
  seconds: SCRAPE.seconds, warn: SCRAPE.rams, near: 2.4, far: 9,
  step(w, foe, at, dt) {
    const { own } = foe;
    const { runs, stops, marks, rams, ends, fast, wide, reach, damage } = SCRAPE;
    const way = headingTo(foe, w.hero);
    if (at < marks) face(foe, way, dt, 0.16);
    if (passes(at - dt, dt, dt)) {
      own.side = chance(w) < 0.5 ? 1 : -1;
      // It runs where there is ground to run on.
      const to = (side: number): Spot => ({ x: w.hero.x + Math.cos(way) * 5 * side, y: foe.y, z: w.hero.z - Math.sin(way) * 5 * side });
      if (!standsAt(w, to(own.side)) && standsAt(w, to(-own.side))) own.side = own.side === 1 ? -1 : 1;
    }
    if (at >= runs && at < stops) {
      const gap = gapTo(w, foe);
      const k = smooth(runs, runs + 0.2, at) * (1 - smooth(stops - 0.16, stops, at));
      go(foe, way, clamp(gap - 5, -1, 1) * 0.35 * k, own.side * k, ((Math.PI / 2) * clamp(gap, 3.6, 5.6)) / (stops - runs - 0.18));
    }
    if (passes(at - dt, dt, marks)) {
      foe.heading = way;
      const long = fast * (ends - rams) + reach;
      layZone(w, foe, ahead(foe, long / 2), { kind: "chair-ram", hw: wide, hd: long / 2, turn: foe.heading, warn: rams - marks, lasts: ends - rams, damage: 0 });
    }
    if (at >= rams && at < ends) {
      go(foe, foe.heading, 1 - 0.65 * smooth(ends - 0.14, ends, at), 0, fast);
      const [dx, dz] = [w.hero.x - foe.x, w.hero.z - foe.z];
      const [forth, aside] = [dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading), dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading)];
      if (!foe.struck && forth > -0.6 && forth < reach + 0.2 && Math.abs(aside) < wide + 0.1 && Math.abs(w.hero.y - foe.y) < 1.4 && hurt(w, damage, foe, 8)) foe.struck = true;
    }
    if (passes(at - dt, dt, ends)) blow(w, foe, ahead(foe, 1.5));
  },
};

const cane: Attack<ChairOwn> = {
  seconds: CANE.seconds, warn: CANE.shots[0], near: 3.4, far: 15,
  step(w, foe, at, dt) {
    const { own } = foe;
    if (at < CANE.locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, CANE.locks)) own.base = foe.heading;
    CANE.shots.forEach((second, n) => {
      if (!passes(at - dt, dt, second)) return;
      const from = ahead(foe, CANE.ahead, 0, CANE.up);
      const far = clamp(gapTo(w, foe), 5, 12);
      for (let i = 0; i < CANE.count; i++) {
        // Those of the second row fly where the gaps of the first one were.
        const way = own.base + (i - (CANE.count - 1) / 2 + n * 0.5 * own.side) * CANE.fan;
        const to = { x: foe.x + Math.sin(way) * far, y: w.hero.y + 0.95, z: foe.z + Math.cos(way) * far };
        throwBolt(w, foe, from, aimAt(from, to, CANE.fast), { kind: "chair-splinter", r: 0.16, damage: CANE.damage, lasts: 2.4 });
      }
      blow(w, foe, from);
    });
  },
};

const chairs: Attack<ChairOwn> = {
  seconds: CHAIRS.seconds, warn: CHAIRS.stamps, near: 2.2, far: 14, from: 1, weight: 1.8,
  step(w, foe, at, dt) {
    const { marks, stamps, ahead: forth, wide, first, every, count, out, r, damage } = CHAIRS;
    if (at < marks) face(foe, headingTo(foe, w.hero), dt, 0.12);
    if (passes(at - dt, dt, marks)) layZone(w, foe, ahead(foe, forth), { kind: "chair-stamp", r: wide, warn: stamps - marks, lasts: 0.1, damage: 12, push: 4 });
    if (!passes(at - dt, dt, stamps)) return;
    blow(w, foe, ahead(foe, forth));
    // They come up on all four sides of him and shut one after another, so that there is always one that is still open.
    const [turn, way] = [chance(w) * Math.PI * 2, chance(w) < 0.5 ? 1 : -1];
    for (let i = 0; i < count; i++) {
      const heading = turn + ((way * i) / count) * Math.PI * 2;
      const at_ = { x: w.hero.x + Math.sin(heading) * out, y: w.hero.y, z: w.hero.z + Math.cos(heading) * out };
      if (standsAt(w, at_)) layZone(w, foe, at_, { kind: "chair-snap", r, turn: heading + Math.PI, warn: first + every * i, lasts: 0.45, damage });
    }
  },
};

const breaks: Attack<ChairOwn> = {
  seconds: BREAKS.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    if (at < BREAKS.at) face(foe, headingTo(foe, w.hero), dt, 0.08);
    if (passes(at - dt, dt, BREAKS.at)) w.events.push({ kind: "own", what: "chair-breaks", ...ahead(foe, -0.4, 0, 3.4) });
  },
};

const fresh = (name: string, attack: Attack<ChairOwn>): Attack<ChairOwn> => ({ ...attack, may: (_, { own }) => !own.done.includes(name) });
const plan: BossPlan<ChairOwn> = {
  attacks: { ...Object.fromEntries(Object.entries({ stab, sit, sleeves, scrape, cane, chairs }).map(([name, attack]) => [name, fresh(name, attack)])), breaks },
  keeps: 3.6, pause: [1.5, 1.1, 0.7], falters: 700, hide: 0.4, turns: 0.05,
  changes: (w, foe) => strikeUp(w, foe, BREAKS.act),
};

export const chair: FoeKind = {
  tune: { ...PLAIN, radius: 1.2, weakRadius: 0.36, faces: 0, health: 3200, speed: 2.7, tall: 4, near: 7, rise: 3.2, stagger: 2.8, heavy: true },
  shapes,
  boss: { title: "The Empty Chair", marks: [0.66, 0.33], ends: 4.5 },
  starts(_, foe: Chair, own) {
    const feet = Object.fromEntries(LEGS.map((leg) => {
      const { x, z } = homeOf(foe, leg);
      return [leg, { x, z, up: 0, from: null, k: 0, held: false }];
    })) as Record<Leg, Foot>;
    foe.own = { ...bossOwn(own), feet, aim: null, stabs: [], base: foe.heading, side: 1, pair: 0, done: [] };
  },
  think(w, foe: Chair, dt) {
    const had = foe.attack;
    bossMind(w, foe, dt, plan);
    if (foe.attack !== null && foe.attack !== had && foe.attack !== BREAKS.act) foe.own.done = [foe.attack, ...foe.own.done].slice(0, 2);
    // From mark to mark it stalks him faster.
    if (foe.attack === null) [foe.vx, foe.vz] = [foe.vx, foe.vz].map((v) => v * (1 + 0.22 * foe.own.phase)) as [number, number];
    // As it has stood up it drops all its weight on its feet: whoever has run in under it is pushed out.
    if (foe.mood === "rise" && passes(foe.t - dt, dt, 2.66) && gapTo(w, foe) < 2.6 && Math.abs(w.hero.y - foe.y) < 1.4) shove(w, foe, 8);
    walkOn(w, foe, dt);
  },
  takes(w, foe: Chair, hit) {
    const points = bossTakes(w, foe, hit, plan);
    // What it had only threatened with does not happen any more.
    if (foe.mood === "stagger" || foe.health <= points) w.zones = w.zones.filter(({ by, t, warn }) => by !== foe.id || (t >= warn && foe.attack !== null));
    return points;
  },
  doing: bossDoing,
  danger: (foe: Chair) => bossDanger(foe, plan),
  aloft: ({ attack, at }) => attack === "sit" && at > 0.72 && at < SIT.lands - 0.04,
};

/** How far a place in the world lies to its left and ahead of it. */
export const ownPlace = (foe: Foe, { x, z }: { x: number; z: number }): [left: number, ahead: number] => {
  const [dx, dz, s, c] = [x - foe.x, z - foe.z, Math.sin(foe.heading), Math.cos(foe.heading)];
  return [dx * c - dz * s, dx * s + dz * c];
};
