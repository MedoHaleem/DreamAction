import { type Attack, type BossOwn, type BossPlan, bossMind } from "../boss";
import { castRay, facing, footing, isClear } from "../ground";
import { face } from "../minds";
import { ahead, blow, chance, flatGap, type Foe, type FoeTune, headingTo, hurt, layZone, leadOn, passes, PLAIN, type Spot, strikeUp, throwBolt, turnTo, type World } from "../world";

/**
 * The Unclaimed Dose: what is left of the Wrong Name when its boxes have fallen from it. A thin figure of blister foil,
 * bent round the one bottle that nobody has ever collected. It is quick, keeps its distance and comes out of the dark:
 * every few seconds the light fails, and then only its bottle is seen. The seconds and metres are the model's as well.
 */

export const DOSE: FoeTune = { ...PLAIN, radius: 0.7, weakRadius: 0.36, faces: 1, health: 1450, speed: 2.7, tall: 2.9, heavy: true, rise: 1, stagger: 2.8, near: 9, reach: 2.9, damage: 18 };

/** The light fails once in every round, after a buzz. `sprints` is how fast it runs meanwhile, in metres a second. */
export const FLICK = { every: 5, buzz: 0.85, dark: 1, sprints: 6.2 } as const;
/** It lets the light fail, runs round him in the dark, crouches with its arms crossed like shears, and is a needle. */
export const DISPENSE = { seconds: 4.5, dark: 0.85, light: 1.85, lunges: 2.6, arrives: 2.88, long: 6.5, wide: 0.95, opens: 3.1, runs: 9, slows: { seconds: 1.5, share: 0.6 } } as const;
/** Three vials from beside its elbow, along lines that the floor shows; each may come back once from a pillar. */
export const AMPOULES = { seconds: 2.4, shows: 0.3, throws: 1, fast: 10.5, up: 1.2, from: 0.95, sees: 15, fan: 0.34 } as const;
/** Both arms close before it, and it springs back. */
export const SHEARS = { seconds: 2.7, closes: 0.85, reach: 2.9, wide: 1.15, springs: [1.05, 1.4], back: 2.6 } as const;
/** It winds itself up and lets go: strips of foil unroll from it all round, and every pill in them goes off. */
export const OVERDOSE = { seconds: 3.1, bursts: 1.25, strips: 8, long: 9, from: 0.7, wide: 0.52 } as const;
const DAMAGE = { needle: 18, vial: 14, shears: 16, strip: 14 } as const;

/** What both forms keep in mind, and at the end what only this one does. */
export interface WrongOwn extends BossOwn {
  /** Where the heap goes, or where it runs in the dark. */
  goal: Spot | null;
  /** Its own clock for standing about, in seconds of the round. */
  stands: number;
  /** Seconds since it began to break at a mark on its bar; null while it does not. */
  cracks: number | null;
  /** Seconds in the round of the light, how often it has failed, and whether it owes him a needle. */
  clock: number;
  flicks: number;
  due: boolean;
  /** Vials that will come back from a wall. */
  legs: { after: number; from: Spot; heading: number }[];
  /** Seconds for which the needle's cut still slows him. */
  cut: number;
}
type Dose = Foe<WrongOwn>;

/** Whether the light is out because of it. */
export const isDark = ({ own, attack, at }: Dose): boolean => (attack === "dispense" ? at >= DISPENSE.dark && at < DISPENSE.light : own.clock >= FLICK.every - FLICK.dark);
/** How much of the light is left, 0..1: it buzzes before it goes. */
export function lightOf(foe: Dose): number {
  if (foe.own.form !== 1 || foe.own.between) return 1;
  if (isDark(foe)) return 0;
  const left = foe.attack === "dispense" ? (foe.at < DISPENSE.dark ? DISPENSE.dark - foe.at : 9) : FLICK.every - FLICK.dark - foe.own.clock;
  return left < FLICK.buzz ? (Math.floor(left * 17) % 2 ? 0.4 : 0.95) : 1;
}

const forth = (foe: Foe, heading: number, speed: number): void => void ([foe.vx, foe.vz] = [Math.sin(heading) * speed, Math.cos(heading) * speed]);
const level = (w: World, foe: Foe): boolean => Math.abs(w.hero.y - foe.y) < 1.5;

/** A place so far from him, well to the side of where it is now, with floor under it and nothing between him and it. */
function besideHim(w: World, foe: Foe, far: number): Spot {
  const { hero } = w;
  const now = headingTo(hero, foe);
  const side = chance(w) < 0.5 ? 1 : -1;
  for (const out of [far, far - 1, far + 1.2]) for (const off of [1.35, -1.35, 1, -1, 1.8, -1.8, 0.6, -0.6, 2.4, 0]) {
    const a = now + off * side;
    const at = { x: hero.x + Math.sin(a) * out, y: foe.y, z: hero.z + Math.cos(a) * out };
    const stands = [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([dx, dz]) => footing(w, { x: at.x + dx!, y: at.y + 0.3, z: at.z + dz! }, 0.6) !== null);
    if (stands && isClear(w, [hero.x, hero.y + 1.2, hero.z], [at.x, hero.y + 1.2, at.z])) return at;
  }
  return { x: foe.x, y: foe.y, z: foe.z };
}
/** Runs to its goal; the answer is how far it still is. */
function run(foe: Dose, speed: number, dt: number): number {
  const { goal } = foe.own;
  if (!goal) return 0;
  const left = flatGap(foe, goal);
  const way = headingTo(foe, goal);
  if (left > 0.15) forth(foe, way, Math.min(speed, left / Math.max(dt, 1e-3)));
  if (left > 0.6) face(foe, way, dt, 0.3);
  return left;
}

interface Route {
  heading: number;
  far: number;
  /** Its way back from what it meets, if that brings it to him. */
  back: number | null;
}
/** Where a vial flies that is thrown so, and whether it comes back past him. */
function routeOf(w: World, from: Spot, heading: number): Route & { misses: number } {
  const way: [number, number, number] = [Math.sin(heading), 0, Math.cos(heading)];
  const { far, what } = castRay(w, [from.x, from.y, from.z], way, AMPOULES.sees);
  if (!what) return { heading, far, back: null, misses: 99 };
  const at = { x: from.x + way[0] * (far - 0.12), y: from.y, z: from.z + way[2] * (far - 0.12) };
  const [nx, , nz] = facing(w, what, [from.x + way[0] * far, from.y, from.z + way[2] * far], way);
  const into = way[0] * nx + way[2] * nz;
  const back = Math.atan2(way[0] - 2 * into * nx, way[2] - 2 * into * nz);
  const gap = flatGap(at, w.hero);
  const misses = Math.cos(turnTo(back, headingTo(at, w.hero))) > 0 ? Math.abs(Math.sin(turnTo(back, headingTo(at, w.hero)))) * gap : 99;
  return { heading, far, back, misses };
}
/** One vial straight at him; for each of the others the wall beside him from which it comes back best, or else a little past him. */
function routes(w: World, foe: Foe): Route[] {
  const from = ahead(foe, AMPOULES.from, 0, AMPOULES.up);
  const to = headingTo(from, leadOn(w, flatGap(from, w.hero) / AMPOULES.fast, 0.5));
  return [routeOf(w, from, to), ...([1, -1] as const).map((side) => {
    const best = Array.from({ length: 34 }, (_, i) => routeOf(w, from, to + side * (0.16 + i * 0.03))).reduce((a, b) => (b.misses < a.misses ? b : a));
    return best.misses < 0.9 ? best : routeOf(w, from, to + side * AMPOULES.fan);
  })];
}
const line = (w: World, foe: Foe, from: Spot, heading: number, long: number, warn: number, lasts: number): void =>
  void layZone(w, foe, { x: from.x + (Math.sin(heading) * long) / 2, y: foe.y, z: from.z + (Math.cos(heading) * long) / 2 }, { kind: "wrong-way", hw: 0.06, hd: long / 2, turn: heading, warn, lasts, damage: 0 });
const vial = (w: World, foe: Foe, from: Spot, heading: number): void =>
  void throwBolt(w, foe, from, { vx: Math.sin(heading) * AMPOULES.fast, vy: 0, vz: Math.cos(heading) * AMPOULES.fast }, { kind: "wrong-vial", damage: DAMAGE.vial, r: 0.17, lasts: 1.7, push: 2 });

/** The routes that the floor shows are those on which they fly, so they are settled as they are shown. */
const shown = new WeakMap<Foe, Route[]>();

const attacks: Record<string, Attack<WrongOwn>> = {
  dispense: {
    seconds: DISPENSE.seconds, warn: DISPENSE.lunges, near: 3, far: 16,
    // Every second time the light fails it begins this by itself.
    may: () => false,
    step(w, foe, at, dt) {
      const { own } = foe;
      const { dark, light, lunges, arrives, long, wide } = DISPENSE;
      if (at < dark) face(foe, headingTo(foe, w.hero), dt, 0.06);
      if (passes(at - dt, dt, dark)) own.goal = besideHim(w, foe, 5.4);
      if (at >= dark && at < light) run(foe, DISPENSE.runs, dt);
      else if (at >= light && at < lunges - 0.16) face(foe, headingTo(foe, w.hero), dt, 0.3);
      if (passes(at - dt, dt, lunges - 0.5)) own.goal = null;
      if (passes(at - dt, dt, lunges)) {
        foe.struck = false;
        blow(w, foe, ahead(foe, 2));
      }
      if (at < lunges || at >= arrives) return;
      forth(foe, foe.heading, long / (arrives - lunges));
      if (foe.struck || !level(w, foe)) return;
      const off = turnTo(foe.heading, headingTo(foe, w.hero));
      const gap = flatGap(foe, w.hero);
      if (Math.abs(Math.sin(off)) * gap > wide || Math.cos(off) * gap > 1.7 || Math.cos(off) * gap < -0.6) return;
      foe.struck = hurt(w, DAMAGE.needle, foe, 5);
      if (foe.struck) own.cut = DISPENSE.slows.seconds;
    },
  },
  ampoules: {
    seconds: AMPOULES.seconds, warn: AMPOULES.throws, near: 3.6, far: 18, weight: 1.5,
    step(w, foe, at, dt) {
      const { shows, throws, fast, up, from: out } = AMPOULES;
      if (at < shows) face(foe, headingTo(foe, w.hero), dt, 0.2);
      else if (at < throws) face(foe, headingTo(foe, w.hero), dt, 0.01);
      const from = ahead(foe, out, 0, up);
      if (passes(at - dt, dt, shows)) {
        const all = routes(w, foe);
        shown.set(foe, all);
        for (const { heading, far, back } of all) {
          line(w, foe, from, heading, far, throws - shows, far / fast);
          if (back !== null) line(w, foe, { x: from.x + Math.sin(heading) * (far - 0.12), y: from.y, z: from.z + Math.cos(heading) * (far - 0.12) }, back, 7, throws - shows, far / fast + 0.6);
        }
      }
      if (!passes(at - dt, dt, throws)) return;
      blow(w, foe, from);
      for (const { heading, far, back } of shown.get(foe) ?? []) {
        vial(w, foe, from, heading);
        if (back !== null) foe.own.legs.push({ after: far / fast, from: { x: from.x + Math.sin(heading) * (far - 0.2), y: from.y, z: from.z + Math.cos(heading) * (far - 0.2) }, heading: back });
      }
    },
  },
  shears: {
    seconds: SHEARS.seconds, warn: SHEARS.closes, far: 3.9, weight: 3,
    step(w, foe, at, dt) {
      const { closes, reach, wide, springs: [leaves, lands], back } = SHEARS;
      if (at < closes - 0.2) face(foe, headingTo(foe, w.hero), dt, 0.12);
      if (at > 0.3 && at < closes) forth(foe, foe.heading, 1.6);
      if (passes(at - dt, dt, closes)) {
        blow(w, foe, ahead(foe, 1.6));
        if (flatGap(foe, w.hero) < reach && Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < wide && level(w, foe)) hurt(w, DAMAGE.shears, foe, 6);
      }
      if (at >= leaves && at < lands) forth(foe, foe.heading, -back / (lands - leaves));
    },
  },
  overdose: {
    seconds: OVERDOSE.seconds, warn: OVERDOSE.bursts, from: 1, weight: 1.3,
    step(w, foe, at, dt) {
      const { bursts, strips, long, from, wide } = OVERDOSE;
      if (at < 0.3) face(foe, headingTo(foe, w.hero), dt, 0.1);
      // One of the gaps lies towards him: whoever stands still between two strips stands well.
      if (passes(at - dt, dt, 0.35)) for (let i = 0; i < strips; i++) {
        const turn = foe.heading + ((i + 0.5) / strips) * Math.PI * 2;
        layZone(w, foe, { x: foe.x + Math.sin(turn) * (from + long / 2), y: foe.y, z: foe.z + Math.cos(turn) * (from + long / 2) }, { kind: "wrong-strip", hw: wide, hd: long / 2, turn, warn: bursts - 0.35, lasts: 0.3, damage: DAMAGE.strip, push: 4 });
      }
      if (passes(at - dt, dt, bursts)) blow(w, foe);
    },
  },
};
export const dosePlan: BossPlan<WrongOwn> = {
  keeps: 6.5, pause: [0.95, 0.75], falters: 360, hide: 0.8, turns: 0.11,
  // Half empty, it lets go of everything at once.
  changes: (w, foe) => void (foe.own.only === null && strikeUp(w, foe, "overdose")),
  attacks,
};

/** The round of the light: it goes on whatever it does, except while it falters or lets the light fail by an attack. */
function flicker(w: World, foe: Dose, dt: number): void {
  const { own } = foe;
  if (foe.mood === "stagger" || own.shows > 0 || foe.attack === "dispense") {
    own.clock = Math.min(own.clock, FLICK.every - FLICK.dark - FLICK.buzz);
    if (foe.attack === "dispense") own.clock = 0;
    return;
  }
  const { every, dark, buzz } = FLICK;
  const was = own.clock;
  own.clock += dt;
  if (passes(was, dt, every - dark - buzz)) {
    own.flicks++;
    own.due ||= own.flicks % 2 === 1 && own.only === null;
  }
  if (passes(was, dt, every - dark)) own.goal = besideHim(w, foe, 7.4);
  if (own.clock >= every) [own.clock, own.goal] = [0, null];
  const gap = flatGap(foe, w.hero);
  if (own.due && foe.attack === null && !isDark(foe) && gap > 2.5 && gap < 15 && w.won === null) {
    own.due = false;
    own.last = "dispense";
    strikeUp(w, foe, "dispense");
  }
}

export function doseMind(w: World, foe: Dose, dt: number): void {
  const { own } = foe;
  for (const leg of own.legs) if ((leg.after -= dt) <= 0) vial(w, foe, leg.from, leg.heading);
  own.legs = own.legs.filter(({ after }) => after > 0);
  if (own.cut > 0) {
    own.cut -= dt;
    w.hero.slowed = Math.min(w.hero.slowed, DISPENSE.slows.share);
  }
  flicker(w, foe, dt);
  const runs = isDark(foe) && foe.attack === null && foe.mood === "chase";
  // Nothing begins in the dark that he could not see coming.
  if (runs) own.wait = Math.max(own.wait, 0.25);
  bossMind(w, foe, dt, dosePlan);
  if (runs && foe.attack === null) run(foe, FLICK.sprints, dt);
}
