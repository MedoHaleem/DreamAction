import { HERO } from "../../arena/banisher";
import { fell } from "../blows";
import { kindOf } from "../bars";
import { type Walker, walk } from "../ground";
import { attackersOf, gapTo, go, isMoving, mayAttack, nearerThan, wayTo } from "../minds";
import { bring } from "../play";
import { ahead, blow, clamp, type Foe, type FoeKind, type FoeTune, flatGap, headingTo, hurt, moodOf, PLAIN, sees, STEP, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./nestdoll-shapes";
import { BEATS, DOLL, placed, type Stance, stanceOf, turned } from "./nestdoll-stance";

/**
 * The Nesting Doll: one in the other in the other. When the large one is opened two middle ones jump out of it, and out of each of
 * these two small ones. The large one is slow and falls on him with all its length; the middle one glides, and snaps with its seam;
 * the small ones hop, and roll when he is far, and one or two shots end them. There are two ways to open one. Shoot its wood, from as
 * far away as one likes: that takes long, and what comes out is wide awake. Or hit the amber knob in its belly, which only shows from
 * the front: it falls open at once, whatever health it had left, and what comes out lies dazed on its back for a while. Whatever
 * comes out does nothing for its first 0.8 s. A small one has nothing in it: a hit in its knob ends it.
 *
 * What comes out belongs to the same beat, so a beat that waits until all are gone waits for them too, and `most` counts them.
 * They come out where the opened one stood and are thrown over the floor there, around walls and never over an edge. One that is lost
 * in the depths, or goes as the night is won, takes with it what it had inside.
 *
 * What an arrival may say in `own`:
 * - `size`: `"large"` (2.0 m; so it is when left out), `"middle"` (1.35 m) or `"small"` (0.85 m).
 * - `inside`: how many times it still opens, 0 to 2; a large one 2, a middle one 1 when left out. With 1 a large one lets out two
 *   middle ones with nothing in them; with 0 it is a hollow doll, and its knob only counts double.
 * - `stands: true`: it has always stood there, still as a toy, and only its head turns after him, until he is near or it is hit.
 * - `wakes`: from how near, in metres; 6 when left out.
 * Whole families have 194 health: 78, two times 32, four times 13. A large one takes 1.3 m of width, a middle one 0.85 m, a small one
 * 0.55 m, and as much height as it is tall: a hole that wide and 0.95 m high lets only small ones through.
 * A champion (`guard`) hands its guard on to what it had inside.
 */
export const NESTDOLL = {
  /** Seconds after it came out in which it does nothing. */
  grace: BEATS.out.lasts,
  /** Metres over which it is thrown out: a middle one, a small one. */
  flies: [0, 1.5, 1.1],
  /** A small one rolls when he is further away than the second, until he is nearer than the first. */
  rolls: { until: 4.2, from: 6, quick: 1.3 },
  /** The floor that the large one covers as it falls, and how fast it turns, radians a second. */
  slam: { long: 2.45, half: 0.62 },
  turns: [1.7, 5, 8],
  /** The middle and the small one catch him so near to their middle, this far beside where they look. */
  beside: 0.85,
} as const;
export type Size = 0 | 1 | 2;
export const NAMES = ["large", "middle", "small"] as const;

const shared: FoeTune = {
  ...PLAIN, tall: 0.85, radius: 0.27, weakRadius: 0.16, faces: 1, health: 78, speed: 1.5, rise: BEATS.rise,
  near: 2.35, ring: 4.2, windup: BEATS.windup, lunge: BEATS.slam.lasts, lungeSpeed: 0, reach: NESTDOLL.slam.long, stops: 1.3, damage: 15, rest: BEATS.rest, flinch: BEATS.flinch, stagger: BEATS.stagger, kick: 1,
};
/** The three of them. The engine knows one tune for each kind; see `keepsRoom`. */
export const SIZES: readonly (FoeTune & { scale: number })[] = [
  { ...shared, scale: 1, tall: 2, radius: 0.6, kick: 0.45 },
  {
    ...shared, scale: 0.675, tall: 1.35, radius: 0.41, weakRadius: 0.13, health: 32, speed: 3.5, kick: 1.1,
    near: 3.2, ring: 4.4, windup: BEATS.gape, lunge: BEATS.snap.lasts, lungeSpeed: 9.5, reach: 1.2, stops: 0.95, damage: 11, rest: BEATS.settle,
  },
  {
    ...shared, scale: 0.425, tall: 0.85, radius: 0.26, weakRadius: 0.1, health: 13, speed: 3.9, kick: 2,
    near: 3.1, ring: 3.8, windup: BEATS.crouch, lunge: BEATS.leap.lasts, lungeSpeed: 6.6, reach: 0.78, stops: 0.62, damage: 9, rest: BEATS.sprawl,
  },
];
const HITS = [BEATS.slam.hits, BEATS.snap.hits, BEATS.leap.hits] as const;

export interface Nested {
  size: Size;
  inside: number;
  /** Still a toy on its shelf, and from how near it wakes. */
  stands: boolean;
  wakes: number;
  /** Seconds since it came. */
  age: number;
  /** Seconds since it jumped out of the larger one, or null; which way, and how fast. */
  out: number | null;
  way: number;
  fast: number;
  /** Whether it was let out by a hit in the knob, and the seconds it has lain dazed for it. */
  dizzy: boolean;
  dazed: number | null;
  /** Its knob was hit, and it has not opened yet. */
  opens: boolean;
  /** It was hit since its last step. */
  hit: boolean;
  /** What it was at in its last step. */
  last: Pick<Foe, "mood" | "t">;
  /** Metres it has gone in whatever direction, and in the last step. */
  trod: number;
  trodden: number;
  rolls: boolean;
  /** How far its head is turned to its left, while it stands. */
  look: number;
}
type Doll = Foe<Nested>;

export const sizeOf = (foe: Doll): (typeof SIZES)[number] => SIZES[foe.own.size]!;
const says = (w: World, what: string, foe: Foe, up: number): void => void w.events.push({ kind: "own", what: `nestdoll ${what}`, x: foe.x, y: foe.y + up, z: foe.z });

// ---------- How it stands there ----------

function doing(foe: Doll): { act: string; t: number | null } {
  const { mood, own, pace } = foe;
  const t = Math.max(0, foe.t);
  if (own.out !== null) return { act: "out", t: own.out };
  if (own.dazed !== null) return { act: "dazed", t: own.dazed };
  if (own.stands) return { act: "stand", t: null };
  switch (mood) {
    case "held": return { act: "idle", t: null };
    case "chase": return { act: own.rolls ? "roll" : isMoving({ pace }) ? (["rock", "glide", "hop"] as const)[own.size] : "idle", t: null };
    case "windup": return { act: (["windup", "gape", "crouch"] as const)[own.size], t };
    case "lunge": return { act: (["slam", "snap", "leap"] as const)[own.size], t };
    case "rest": return { act: (["rest", "settle", "sprawl"] as const)[own.size], t };
    default: return { act: mood, t };
  }
}
export function stanceNow(foe: Doll): Stance {
  const { act, t } = doing(foe);
  return stanceOf(act, t ?? 0, { way: foe.own.trod / sizeOf(foe).scale, clock: foe.own.age, seed: foe.id });
}
/** Its wood as balls down its axis: how high, how thick, and whether it is the upper half. */
const WOOD = [[0.36, 0.45, false], [0.78, 0.57, false], [1.2, 0.49, true], [1.58, 0.42, true]] as const;
function volumesOf(foe: Doll, w: World): Volume[] {
  const { scale, weakRadius } = sizeOf(foe);
  const stance = stanceNow(foe);
  const at = ([x, y, z]: readonly [number, number, number]) => ahead(foe, z * scale, x * scale, y * scale);
  const list: Volume[] = WOOD.map(([up, r, lid]) => ({ ...at(placed(stance, [0, up, 0], lid)), r: r * scale }));
  const knob = at(placed(stance, [0, DOLL.knob.up, DOLL.knob.out - 0.03]));
  // Only whoever stands before its belly can hit it there.
  const [x, y, z] = turned(stance, [0, 0, 1]);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const [dx, dy, dz] = [w.hero.x - knob.x, w.hero.y + 1.45 - knob.y, w.hero.z - knob.z];
  if ((x * cos + z * sin) * dx + y * dy + (z * cos - x * sin) * dz > 0.12 * Math.hypot(dx, dy, dz)) list.push({ ...knob, r: weakRadius, weak: true });
  return list;
}

/**
 * The engine asks a kind, and not one of them, how wide and how tall it is. It is told the smallest here, so that a small one gets
 * through a small hole; the larger ones keep their own room themselves: from walls, from the others and from him.
 */
function keepsRoom(w: World, foe: Doll): void {
  const { radius, tall, scale } = sizeOf(foe);
  if (foe.on && foe.own.size < 2) walk(w, foe, 0, 0, radius, tall, 0);
  if (foe.mood === "rise") return;
  if (foe.on && foe.own.size < 2) {
    for (const other of w.foes) {
      const { tune, boss } = kindOf(other);
      if (other === foe || other.mood === "rise" || tune.ghost || Math.abs(other.y - foe.y) > 1.5) continue;
      const doll = other.who === "nestdoll";
      const least = radius + (doll ? sizeOf(other as Doll).radius : tune.radius) + 0.1;
      const apart = flatGap(foe, other);
      if (apart >= least) continue;
      // Two that a level sets down on one spot part to either side.
      const [x, z] = apart > 1e-3 ? [(other.x - foe.x) / apart, (other.z - foe.z) / apart] : [Math.cos(foe.heading) * (other.id > foe.id ? 1 : -1), 0];
      const much = (least - apart) * 0.5 / STEP;
      if (other.on && !boss && !tune.rooted && !tune.heavy) walk(w, other, x * much, z * much, doll ? sizeOf(other as Doll).radius : tune.radius, tune.tall, STEP);
      if (foe.own.size === 1 || boss || tune.rooted || tune.heavy) walk(w, foe, -x * much, -z * much, radius, tall, STEP);
    }
  }
  const { hero } = w;
  if (hero.leap || hero.diving || !hero.on || hero.y > foe.y + tall || foe.y > hero.y + 1.75) return;
  const stance = stanceNow(foe);
  for (const [up, r, lid] of WOOD) {
    const [x, y, z] = placed(stance, [0, up, 0], lid);
    const at = ahead(foe, z * scale, x * scale, y * scale);
    const least = r * scale + HERO.radius;
    const gap = flatGap(at, hero);
    if (gap >= least || gap < 1e-3 || at.y - r * scale > hero.y + 1.75) continue;
    const much = ((least - gap) / gap) * 0.5 / STEP;
    walk(w, hero, (hero.x - at.x) * much, (hero.z - at.z) * much, HERO.radius, 1.75, STEP);
  }
}

// ---------- One in the other ----------

/** Two come out of it, to either side of the line to him, where there is most room. */
function spills(w: World, foe: Doll, dizzy: boolean): void {
  const { own } = foe;
  const size = (own.size + 1) as Size;
  const { radius, tall } = SIZES[size]!;
  const far = NESTDOLL.flies[size]!;
  const to = headingTo(foe, w.hero);
  const stride = 0.1;
  const tries = [1.5, 1.9, 1.1, 2.4, 0.7, 2.9].map((turn) => (side: number) => to + side * turn);
  for (const side of [-1, 1]) {
    let best = { way: to + side * 1.5, room: -1, at: { x: foe.x, y: foe.y, z: foe.z } };
    for (const way of tries) {
      if (!foe.on || best.room > far * 0.9) break;
      const heading = way(side);
      const probe: Walker = { x: foe.x, y: foe.y, z: foe.z, vy: 0, on: foe.on };
      let at = best.at;
      for (let gone = 0; gone < far; gone += stride) {
        walk(w, probe, (Math.sin(heading) * stride) / STEP, (Math.cos(heading) * stride) / STEP, radius, tall, STEP);
        if (Math.round(gone / stride) === 2) at = { x: probe.x, y: probe.y, z: probe.z };
      }
      const room = flatGap(probe, foe);
      if (room > best.room + 0.05) best = { way: heading, room, at };
    }
    const one = bring(w, { who: "nestdoll", ...best.at, heading: to, own: { size: NAMES[size], inside: own.inside - 1 } }, foe.beat) as Doll;
    Object.assign(one.own, { out: 0, way: best.way, fast: far / BEATS.out.lands, dizzy });
    if (foe.guard !== undefined) one.guard = foe.guard;
  }
}

/** One that was only grazed goes on with what it did, and gets no shorter a rest for it; one that lies there cannot be knocked over. */
function goesOn(foe: Doll): void {
  const { own, mood } = foe;
  const { mood: was, t } = own.last;
  const lies = was === "rest" && (own.size === 0 ? t < 1.25 : own.size === 2 && t < BEATS.sprawl - 0.42);
  if ((mood === "flinch" && (was === "rest" || own.size === 0)) || (mood === "stagger" && lies)) [foe.mood, foe.t] = [was, was === "rest" ? t + STEP : 0];
}

/** Its first moments out in the world. The answer says whether it has nothing else in mind. */
function isNew(foe: Doll, dt: number): boolean {
  const { own } = foe;
  if (own.out !== null) {
    own.out += dt;
    const { lands, lasts } = BEATS.out;
    if (own.out < lands) {
      go(foe, own.way, 1, 0, own.fast);
      return true;
    }
    // From where it lands on it can be hit.
    if (foe.mood === "rise") moodOf(foe, "rest");
    if (own.dizzy) [own.out, own.dazed] = [null, 0];
    else if (own.out < lasts && foe.mood !== "stagger") return true;
    else {
      own.out = null;
      if (foe.mood !== "stagger") moodOf(foe, "chase");
    }
  }
  if (own.dazed === null) return false;
  own.dazed += dt;
  if (own.dazed < BEATS.dazed) {
    if (foe.mood !== "stagger") moodOf(foe, "stagger");
    return true;
  }
  own.dazed = null;
  moodOf(foe, "chase");
  return false;
}

// ---------- What it does ----------

const turns = (foe: Doll, to: number, dt: number, share = 1): void => {
  const most = NESTDOLL.turns[foe.own.size]! * share * dt;
  foe.heading += clamp(turnTo(foe.heading, to) * Math.min(1, 14 * dt), -most, most);
};

function waits(w: World, foe: Doll, dt: number): boolean {
  const { own } = foe;
  if (!own.stands) return false;
  [foe.lost, foe.t] = [0, 0];
  const gap = gapTo(w, foe);
  const seen = gap < own.wakes * 2.2 && sees(w, foe, w.hero, 0.7);
  const to = seen ? clamp(turnTo(foe.heading, headingTo(foe, w.hero)), -1.9, 1.9) : 0;
  own.look += clamp(to - own.look, -1.1 * dt, 1.1 * dt);
  if (!seen || gap > own.wakes || Math.abs(w.hero.y - foe.y) > 2.5) return true;
  wakes(w, foe);
  return false;
}
function wakes(w: World, foe: Doll): void {
  foe.own.stands = false;
  says(w, "wakes", foe, sizeOf(foe).tall);
}

function comes(w: World, foe: Doll, dt: number): void {
  const { own } = foe;
  const tune = sizeOf(foe);
  const { hero } = w;
  const [gap, to, way] = [gapTo(w, foe), headingTo(foe, hero), wayTo(w, foe)];
  const lost = foe.lost > 0;
  const free = mayAttack(w, foe);
  if (free && !lost && gap < tune.near && own.age >= NESTDOLL.grace && Math.abs(hero.y - foe.y) < 1.4 && Math.abs(turnTo(foe.heading, to)) < 0.4 && sees(w, foe, hero, tune.tall * 0.6)) {
    own.rolls = false;
    moodOf(foe, "windup");
    return tell(w, "windup", foe);
  }
  const waiting = (!free || nearerThan(w, foe) >= attackersOf(w).near) && !lost && Math.abs(turnTo(way, to)) < 0.3;
  if (own.size === 0) {
    turns(foe, way, dt);
    // It turns on the spot before it comes on, and whoever waits stands like the toy it is.
    const on = Math.cos(turnTo(foe.heading, way));
    if (waiting && gap < tune.ring) foe.lost = 0;
    else if (on > 0.5 && (lost || gap > tune.stops)) go(foe, foe.heading, on, 0, tune.speed);
    return;
  }
  const { until, from, quick } = NESTDOLL.rolls;
  own.rolls = own.size === 2 && !lost && gap > (own.rolls ? until : from);
  turns(foe, way, dt);
  if (own.rolls) return go(foe, foe.heading, 1, 0, tune.speed * quick);
  if (!waiting) return go(foe, way, lost || gap > tune.stops ? 1 : 0, 0, tune.speed);
  const inward = clamp((gap - tune.ring) * 1.5, -1, 1);
  go(foe, to, inward, 0.55 * foe.side * (1 - Math.abs(inward) * 0.6), tune.speed);
}

function strikes(w: World, foe: Doll): void {
  const { own } = foe;
  const tune = sizeOf(foe);
  const { hero } = w;
  const gap = gapTo(w, foe);
  const level = Math.abs(hero.y - foe.y) < 1.3;
  if (own.size === 0) {
    if (foe.struck || foe.t < BEATS.slam.hits) return;
    foe.struck = true;
    blow(w, foe, ahead(foe, 1.5));
    const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    const [forth, aside] = [dx * sin + dz * cos, Math.abs(dx * cos - dz * sin)];
    const { long, half } = NESTDOLL.slam;
    if (level && forth > 0 && forth < long + 0.15 && aside < half + 0.2 && sees(w, foe, hero)) hurt(w, tune.damage, foe, 5);
    return;
  }
  const on = own.size === 2 || foe.t < BEATS.snap.hits + 0.08;
  if (on) go(foe, foe.heading, gap > tune.stops ? 1 : 0, 0, tune.lungeSpeed);
  if (foe.struck || !on || foe.t < 0.06 || !level || gap > tune.reach || Math.abs(turnTo(foe.heading, headingTo(foe, hero))) > NESTDOLL.beside) return;
  if (hurt(w, tune.damage, foe, own.size === 1 ? 3.5 : 2)) foe.struck = true;
}

export const nestdoll: FoeKind = {
  says: "Each shell hides two more — shoot the amber knob on its belly to spill them out dazed.",
  tune: shared,
  shapes,
  swells: (foe: Doll) => sizeOf(foe).scale,
  starts(_, foe, { size = "large", inside, stands = false, wakes: near = 6 }) {
    const which = Math.max(0, (NAMES as readonly unknown[]).indexOf(size)) as Size;
    foe.own = {
      size: which, inside: clamp(Math.round(Number(inside ?? 2)), 0, 2 - which), stands: stands === true, wakes: Number(near), age: 0, out: null, way: 0, fast: 0, dizzy: false, dazed: null,
      opens: false, hit: false, last: { mood: "rise", t: 0 }, trod: 0, trodden: 0, rolls: false, look: 0,
    } satisfies Nested;
    foe.health = SIZES[which]!.health;
    if (stands === true) moodOf(foe, "chase");
  },
  takes(w, foe: Doll, { points, weak }) {
    const { own } = foe;
    own.hit = true;
    if (own.stands) wakes(w, foe);
    if (!weak) return points;
    if (own.size === 2) return Math.max(points, foe.health);
    if (own.inside > 0) own.opens = true;
    return points;
  },
  falls(w, foe: Doll) {
    // Whoever still had health went away, and nobody opened it.
    if (foe.health > 0 || foe.own.inside === 0 || w.won !== null) return;
    says(w, foe.own.opens ? "bursts" : "opens", foe, sizeOf(foe).tall * 0.4);
    spills(w, foe, foe.own.opens);
  },
  danger: (foe: Doll) => (foe.mood === "windup" ? sizeOf(foe).windup + HITS[foe.own.size]! - foe.t : foe.mood === "lunge" && !foe.struck && foe.t < HITS[foe.own.size]! + 0.1 ? Math.max(0, HITS[foe.own.size]! - foe.t) : null),
  volumes: volumesOf,
  think(w, foe: Doll, dt) {
    const { own } = foe;
    own.age += dt;
    own.trodden = Math.hypot(foe.pace.ahead, foe.pace.left) * dt;
    own.trod += own.trodden;
    if (own.opens) {
      foe.health = 0;
      return fell(w, foe, true, "shot");
    }
    if (own.hit) {
      own.hit = false;
      [foe.kx, foe.kz] = [foe.kx * sizeOf(foe).kick, foe.kz * sizeOf(foe).kick];
      if (own.out === null && own.dazed === null) goesOn(foe);
    }
    [foe.vx, foe.vz] = [0, 0];
    const tune = sizeOf(foe);
    if (!isNew(foe, dt) && !waits(w, foe, dt)) {
      const { t } = foe;
      if (foe.mood !== "chase") own.rolls = false;
      own.look = 0;
      switch (foe.mood) {
        case "rise":
          if (t >= tune.rise) moodOf(foe, "chase");
          break;
        case "chase":
          comes(w, foe, dt);
          break;
        case "windup":
          if (t < tune.windup * 0.7) turns(foe, headingTo(foe, w.hero), dt);
          if (t < tune.windup) break;
          moodOf(foe, "lunge");
          tell(w, "lunge", foe);
          break;
        case "lunge":
          strikes(w, foe);
          if (t < tune.lunge) break;
          foe.rests = tune.rest;
          moodOf(foe, "rest");
          break;
        case "rest":
          if (t >= tune.rest) moodOf(foe, "chase");
          break;
        case "flinch":
          if (t >= tune.flinch) moodOf(foe, "chase");
          break;
        case "stagger":
          if (t >= tune.stagger) moodOf(foe, "chase");
          break;
        case "held":
      }
    }
    keepsRoom(w, foe);
    own.last = { mood: foe.mood, t: foe.t };
  },
  doing: (foe: Doll) => doing(foe),
};
