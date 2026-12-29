import { footing } from "../ground";
import { face, gapTo, go, isMoving, mayAttack, wayTo } from "../minds";
import { ahead, aimAt, blow, chance, DIVE, type Foe, type FoeKind, flatGap, headingTo, hurt, leadOn, moodOf, passes, PLAIN, sees, type Spot, tell, throwBolt, turnTo, type World } from "../world";
import { shapes } from "./chimekeeper-shapes";

/**
 * The Chime-Keeper does not circle and does not wait: he comes straight on, and has something for every distance. Up close his claw
 * cleaves from above or sweeps across, and his hoof strikes the hour; from a few metres he throws himself forward, dial first; and whoever
 * keeps away gets cogs out of his own chest, which a shot breaks. Who stands his ground after a blow gets the next at once, and who
 * loads is rushed. Below half his health his clock runs fast.
 *
 * What stops him is his clockwork: enough hits there while he gathers for a blow, and it jams.
 *
 * His arrival may say `own: { first: "cogs" }`: what he opens with, whatever the distance; or `only`, and then he has nothing else.
 */

/** In metres, seconds and points: his rules, his movements and his effects agree on these. Seconds are those of his own clock, see `fast`. */
export const CHIME = {
  /** Claw from above: a narrow strip before him, and he steps into it. */
  cleave: { near: 2.6, warn: 0.85, hits: 1, ends: 1.6, reach: 2.05, half: 0.5, damage: 14, push: 5, steps: 0.5 },
  /** Claw across: all that is before him. As the second of two blows it skips its first `skips` seconds. */
  sweep: { near: 2.4, warn: 0.85, hits: 0.96, ends: 1.65, reach: 2.2, half: 1.25, damage: 12, push: 6, skips: 0.25 },
  /** Hoof: a ring about him, also behind his back. */
  stomp: { near: 2.3, warn: 0.85, hits: 0.96, ends: 1.65, r: 2.7, damage: 11, push: 8 },
  /** Dial first: he gathers, runs for as long as `runs`, and throws himself into it when he is there. Whoever is gone leaves him bent over. */
  bash: { from: 3.2, to: 8, warn: 0.65, runs: 0.8, speed: 9, throws: 1.9, hits: 0.1, reach: 1.7, half: 0.6, damage: 13, push: 8, ends: 0.95, missed: 1.45, waits: 3.4 },
  /** Three cogs with room to step between; when he is hurt, two more that go where the gaps were. They leave his claw at `leaves`, then `again`. */
  cogs: { from: 4.4, to: 15, warn: 0.8, leaves: 0.12, again: 0.6, ends: 0.8, twice: 1.3, spread: 0.2, speed: 13, r: 0.24, damage: 10, health: 8, lasts: 1.7, up: 1.2, forth: 1.05, waits: 2.6 },
  /** The share of a warning after which he no longer turns: where he looks then, it goes. */
  aims: 0.72,
  /** Metres from him at which he stands while others have their turn, and how much faster he comes at whoever is loading. */
  waits: 2.9, rushes: 1.25,
  /** From this share of his health down his clock runs so many times as fast. */
  hurt: 0.5, fast: 1.18,
  /** Points on his clockwork during a warning that jam it, how fast they are forgotten each second, and for how long it holds after a jam. */
  jams: 85, forgets: 14, holds: 6,
} as const;
const { cleave: CLEAVE, sweep: SWEEP, stomp: STOMP, bash: BASH, cogs: COGS } = CHIME;

export type Blow = "cleave" | "sweep" | "stomp" | "bash" | "cogs";
export interface ChimeKeeper {
  does: Blow;
  /** Seconds in this blow on his own clock, from the first of its warning. */
  at: number;
  /** Once he has thrown himself: seconds since then. */
  thrown: number | null;
  /** Whether this blow follows hard on another, and whether he throws a second time. */
  second: boolean;
  twice: boolean;
  /** The second of the blow at which he goes on to something else. */
  until: number;
  first: Blow | null;
  only: Blow | null;
  last: Blow | null;
  /** Seconds until he may run at him or throw again. */
  bashWait: number;
  cogWait: number;
  /** What his clockwork has taken lately, and seconds for which it will not jam. */
  strain: number;
  holds: number;
}
type Keeper = Foe<ChimeKeeper>;

export const isFast = (foe: Foe): boolean => foe.health < chimekeeper.tune.health * CHIME.hurt;
const paceOf = (foe: Foe): number => (isFast(foe) ? CHIME.fast : 1);
/** The headings of a volley: three cogs, or the two that go between. */
export const volley = (heading: number, again: boolean): readonly number[] => (again ? [-0.5, 0.5] : [-1, 0, 1]).map((n) => heading + n * COGS.spread);

/** Seconds until he can dodge again. A blow from up close that nobody could dodge is not begun; what he does instead is come nearer. */
function dodgesIn({ hero }: World): number {
  return hero.diving ? DIVE.total - hero.diving.t + DIVE.wait : hero.dodgeWait;
}
/** Whether there is floor, and nothing in the way, for the run that ends in his dial. */
function isOpenGround(w: World, foe: Foe, to: number, far: number): boolean {
  for (let on = 0.8; on < far; on += 0.8) {
    const under = footing(w, { x: foe.x + Math.sin(to) * on, y: foe.y, z: foe.z + Math.cos(to) * on }, 0.6);
    if (!under || Math.abs(under.y - foe.y) > 0.5) return false;
  }
  return !w.foes.some((other) => other !== foe && flatGap(foe, other) < far && Math.abs(turnTo(to, headingTo(foe, other))) * flatGap(foe, other) < 0.8);
}

/** What he does from here, or null while there is nothing for this distance and he comes nearer. */
function chooses(w: World, foe: Keeper, gap: number, to: number): Blow | null {
  const { own } = foe;
  const { hero } = w;
  const level = Math.abs(hero.y - foe.y) < 1.2;
  if (own.first) return own.first;
  const dodges = dodgesIn(w);
  if (level && gap < CLEAVE.near && dodges < CLEAVE.warn) {
    if (Math.abs(turnTo(foe.heading, to)) > 1.7) return "stomp";
    const near = ([["cleave", CLEAVE.near], ["sweep", SWEEP.near], ["stomp", STOMP.near]] as const).filter(([name, reach]) => name !== own.last && gap < reach).map(([name]) => name);
    if (near.length) return near[Math.floor(chance(w) * near.length)]!;
  }
  const mayBash = level && own.bashWait <= 0 && gap > BASH.from && gap < BASH.to && dodges < BASH.warn && isOpenGround(w, foe, to, gap);
  const mayThrow = own.cogWait <= 0 && gap > (level ? COGS.from : 1.5) && gap < COGS.to;
  if (mayBash && mayThrow) return own.last === "bash" ? "cogs" : own.last === "cogs" || hero.reloading > 0 ? "bash" : chance(w) < 0.5 ? "bash" : "cogs";
  return mayBash ? "bash" : mayThrow ? "cogs" : null;
}

function begins(w: World, foe: Keeper, does: Blow, second = false): void {
  const { own } = foe;
  Object.assign(own, { does, second, thrown: null, at: second && does === "sweep" ? SWEEP.skips : 0, first: own.only, last: does, twice: does === "cogs" && isFast(foe), until: 0 });
  if (does === "bash") own.bashWait = BASH.waits;
  if (does === "cogs") own.cogWait = COGS.waits;
  moodOf(foe, "windup", does, w);
  tell(w, "windup", foe);
}
/** Whether he stands within a blow from where the keeper looks. */
function isMet(w: World, foe: Foe, reach: number, half: number): boolean {
  const gap = gapTo(w, foe);
  return gap < reach + 0.32 && Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < half + Math.min(0.6, 0.35 / gap) && Math.abs(w.hero.y - foe.y) < 1.6 && sees(w, foe, w.hero);
}
/** Where a blow lands, for its dust and its sound. */
const landsAt = (foe: Keeper): Spot => (foe.own.does === "stomp" ? ahead(foe, 0.55, -0.7) : foe.own.does === "bash" ? ahead(foe, 1.1, 0.2, 1) : ahead(foe, 1.35, foe.own.does === "sweep" ? -0.5 : 0, foe.own.does === "sweep" ? 0.9 : 0.4));

function strikes(w: World, foe: Keeper): void {
  const { does } = foe.own;
  foe.struck = true;
  w.events.push({ kind: "own", what: `chimekeeper ${does}`, ...landsAt(foe) });
  blow(w, foe, landsAt(foe));
  if (does === "stomp") {
    if (gapTo(w, foe) < STOMP.r + 0.15 && Math.abs(w.hero.y - foe.y) < 0.9 && sees(w, foe, w.hero)) hurt(w, STOMP.damage, foe, STOMP.push);
    return;
  }
  const { reach, half, damage, push } = CHIME[does as "cleave" | "sweep" | "bash"];
  if (isMet(w, foe, reach, half)) hurt(w, damage, foe, push);
}

/** Out of his claw, straight at his breast: the middle one of three leads him a little, the two that follow do not. */
function throwCogs(w: World, foe: Keeper, again: boolean): void {
  const { hero } = w;
  const hand = ahead(foe, COGS.forth, -0.35, COGS.up);
  const to = again ? hero : leadOn(w, flatGap(foe, hero) / COGS.speed, 0.5);
  // He may not throw to where he no longer looks.
  const way = foe.heading + Math.max(-0.35, Math.min(0.35, turnTo(foe.heading, headingTo(hand, to))));
  const far = Math.max(2, flatGap(hand, to));
  for (const heading of volley(way, again)) {
    const at = { x: hand.x + Math.sin(heading) * far, y: hero.y + 1.05, z: hand.z + Math.cos(heading) * far };
    throwBolt(w, foe, hand, aimAt(hand, at, COGS.speed), { kind: "chime cog", damage: COGS.damage, r: COGS.r, lasts: COGS.lasts, health: COGS.health });
  }
}

/** One step of a blow, on his own clock. */
function works(w: World, foe: Keeper, dt: number): void {
  const { own } = foe;
  const { does } = own;
  const step = dt * paceOf(foe);
  const from = own.at;
  own.at += step;
  const to = headingTo(foe, w.hero);
  const { warn } = CHIME[does];
  if (foe.mood === "windup") {
    if (own.at < warn * CHIME.aims) face(foe, to, dt, 0.22);
    // He goes on coming while he raises his claw: nobody gets out of it by walking backwards slowly.
    if ((does === "cleave" || does === "sweep") && own.at < warn * CHIME.aims && gapTo(w, foe) > 1.5) go(foe, foe.heading, 0.45);
    if (own.at < warn) return;
    moodOf(foe, "lunge", "strike", w);
    tell(w, "lunge", foe);
  }
  switch (does) {
    case "cleave":
      if (own.at < CLEAVE.hits && gapTo(w, foe) > 1.1) go(foe, foe.heading, 1, 0, CLEAVE.steps / (CLEAVE.hits - CLEAVE.warn));
      if (!foe.struck && own.at >= CLEAVE.hits) strikes(w, foe);
      return rests(w, foe, CLEAVE.hits + 0.12, CLEAVE.ends);
    case "sweep":
    case "stomp": {
      const { hits, ends } = CHIME[does];
      if (!foe.struck && own.at >= hits) strikes(w, foe);
      return rests(w, foe, hits + 0.12, ends);
    }
    case "bash": {
      if (own.thrown === null) {
        face(foe, to, dt, 0.035);
        go(foe, foe.heading, 1, 0, BASH.speed);
        const ran = own.at - BASH.warn;
        const held = ran > 0.15 && foe.pace.ahead < BASH.speed * 0.35;
        if (gapTo(w, foe) < BASH.throws || ran >= BASH.runs || held) own.thrown = 0;
        return;
      }
      own.thrown += step;
      if (own.thrown < BASH.hits && gapTo(w, foe) > 1) go(foe, foe.heading, 0.7, 0, BASH.speed);
      if (!foe.struck && own.thrown >= BASH.hits) {
        const before = w.lostHealth;
        strikes(w, foe);
        own.until = w.lostHealth > before ? BASH.ends : BASH.missed;
      }
      if (foe.struck && own.thrown >= BASH.hits + 0.15) rests(w, foe, 0, own.until);
      return;
    }
    case "cogs": {
      if (passes(from, step, warn + COGS.leaves)) throwCogs(w, foe, false);
      if (own.twice && own.at < warn + COGS.again) face(foe, to, dt, 0.1);
      if (own.twice && passes(from, step, warn + COGS.again)) throwCogs(w, foe, true);
      return rests(w, foe, warn + (own.twice ? COGS.again : COGS.leaves) + 0.1, warn + (own.twice ? COGS.twice : COGS.ends));
    }
  }
}
/** The blow is done at `falls`, and he goes on at `ends`. */
function rests(w: World, foe: Keeper, falls: number, ends: number): void {
  if (foe.own.at < falls) return;
  foe.own.until = ends;
  moodOf(foe, "rest", "recover", w);
}

/** Whoever neither dodged nor stepped away from a blow gets the next at once; two in a row are all there are. */
function followsUp(w: World, foe: Keeper): Blow | null {
  const { own } = foe;
  if (own.only || own.second || dodgesIn(w) > 0 || gapTo(w, foe) > SWEEP.near || Math.abs(w.hero.y - foe.y) > 1.2) return null;
  return own.does === "cleave" ? "sweep" : own.does === "sweep" ? "stomp" : null;
}

/** The second of two blows needs no new leave while nobody else is at him. */
const mayAttackAgain = (w: World, foe: Foe): boolean => !w.foes.some((other) => other !== foe && (other.mood === "windup" || other.mood === "lunge"));

export const chimekeeper: FoeKind = {
  tune: {
    ...PLAIN, tall: 2.4, radius: 0.5, weakRadius: 0.27, faces: 1, health: 380, speed: 3.9, rise: 1.5, near: COGS.to, ring: CHIME.waits, windup: CLEAVE.warn, lunge: CLEAVE.hits - CLEAVE.warn,
    lungeSpeed: BASH.speed, reach: CLEAVE.reach, stops: 1, damage: CLEAVE.damage, rest: CLEAVE.ends - CLEAVE.hits, flinch: 0.25, stagger: 1.7, kick: 0.6,
  },
  shapes,
  says: "He hurls cogs from his own chest — shoot the glowing clockwork behind his door to jam his strike.",
  starts(_, foe, { first = null, only = null }) {
    foe.own = { does: "cleave", at: 0, thrown: null, second: false, twice: false, until: 0, first: (only ?? first) as Blow | null, only: only as Blow | null, last: null, bashWait: 1.2, cogWait: 0.4, strain: 0, holds: 0 } satisfies ChimeKeeper;
  },
  takes(_, foe: Keeper, { weak, points }) {
    if (weak && foe.mood === "windup" && foe.own.holds <= 0) foe.own.strain += points;
    return points;
  },
  /** Nothing makes him flinch: only a jammed clockwork stops him. */
  canReel: (_, foe: Keeper) => (foe.mood === "stagger" || (foe.own.strain >= CHIME.jams && foe.own.holds <= 0) ? true : "firm"),
  danger(foe: Keeper) {
    const { does, at, thrown } = foe.own;
    if ((foe.mood !== "windup" && foe.mood !== "lunge") || foe.struck || does === "cogs") return null;
    if (does !== "bash") return (CHIME[does].hits - at) / paceOf(foe);
    // How long he will run is not known here: until he throws himself it is a run's end away.
    return thrown === null ? BASH.warn + 0.35 - at : BASH.hits - thrown;
  },
  think(w, foe: Keeper, dt) {
    const { own } = foe;
    const { hero } = w;
    const { tune } = chimekeeper;
    [foe.vx, foe.vz] = [0, 0];
    own.bashWait = Math.max(0, own.bashWait - dt * paceOf(foe));
    own.cogWait = Math.max(0, own.cogWait - dt * paceOf(foe));
    own.strain = Math.max(0, own.strain - CHIME.forgets * dt);
    if (foe.mood !== "stagger") own.holds = Math.max(0, own.holds - dt);
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    switch (foe.mood) {
      case "rise":
        face(foe, to, dt, 0.06);
        if (foe.t >= tune.rise) moodOf(foe, "chase", "rise-done", w);
        break;
      case "chase": {
        const seen = sees(w, foe, hero);
        const does = seen ? chooses(w, foe, gap, to) : null;
        if (does && mayAttack(w, foe)) {
          begins(w, foe, does);
          break;
        }
        const way = wayTo(w, foe);
        face(foe, way, dt, 0.16);
        const hurries = paceOf(foe) * (seen && (hero.reloading > 0 || hero.casting) ? CHIME.rushes : 1);
        if (!seen || gap > CHIME.waits + 0.3) go(foe, way, hurries);
        // Another has his turn, or the banisher lies on the ground: he stays on his heels, and to one side.
        else if (does || dodgesIn(w) > CLEAVE.warn) go(foe, to, gap < 1.6 ? -0.4 : gap > 2.2 ? 0.6 : 0, 0.4 * foe.side);
        else go(foe, way, gap > 1.3 ? hurries : 0);
        break;
      }
      case "windup":
      case "lunge":
        works(w, foe, dt);
        break;
      case "rest": {
        const step = dt * paceOf(foe);
        own.at += step;
        if (own.thrown !== null) own.thrown += step;
        const now = own.thrown ?? own.at;
        const next = now > own.until - 0.45 && (own.does === "cleave" || own.does === "sweep") && sees(w, foe, hero) ? followsUp(w, foe) : null;
        if (next && mayAttackAgain(w, foe)) begins(w, foe, next, true);
        else if (now >= own.until) moodOf(foe, "chase", "rest-done", w);
        break;
      }
      case "flinch":
        if (foe.t >= tune.flinch) moodOf(foe, "chase", "flinch-done", w);
        break;
      case "stagger":
        [own.strain, own.holds] = [0, CHIME.holds];
        if (foe.t >= tune.stagger) moodOf(foe, "chase", "stagger-done", w);
        break;
      case "held":
    }
  },
  doing(foe: Keeper) {
    const { mood, t, own } = foe;
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": return { act: isMoving(foe) ? "walk" : "idle", t: null };
      case "windup": case "lunge": case "rest":
        if (own.does === "cogs") return own.at < COGS.warn ? { act: "windup", t: own.at } : { act: own.twice ? "volley" : "throw", t: own.at - COGS.warn };
        if (own.does !== "bash") return { act: own.does, t: own.at };
        return own.thrown !== null ? { act: "bashed", t: own.thrown } : own.at < BASH.warn ? { act: "bash", t: own.at } : { act: "charge", t: null };
      default: return { act: mood, t };
    }
  },
};
