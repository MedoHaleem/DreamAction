import { footing, pushOut } from "../ground";
import { rowOf } from "../hits";
import { face, gapTo, go, hover, isMoving, mayAttack, nearerThan, wayTo } from "../minds";
import {
  ahead, chance, clamp, flatGap, floorAt, type Foe, type FoeKind, headingTo, hurt, leadOn, moodOf, near, passes, PLAIN, sees, smooth, type Spot, tell, turnTo, type Volume, type World,
} from "../world";
import { shapes } from "./washing-shapes";

/**
 * Washing: a bed sheet that was hung out and has come alive. Clothes lines are its road, and there it is fast; free, it
 * glides in waves; shot down, it lies in a heap and then hauls itself over the floor by its sleeves until it can climb
 * again. It wraps him up, or lashes out with a sleeve.
 */

/** Seconds, metres and radians that its picture knows too. */
export const WASHING = {
  /** From its hem to the rope its pegs hold, and how high its hem glides. */
  hold: 1.88, glides: 0.6,
  /** Along a line, freely, and on the floor. */
  slides: 6.4, floats: 5.2, hauls: 1.15,
  /** From how near it lets go of the line it hung still on. */
  wakes: 4.5, waking: 1, rising: 0.9,
  wrap: { warn: 0.65, from: 4.5, fromLine: 5.5, speed: 10, lasts: 0.62, reach: 1.25, damage: 8, leads: 0.85, sure: 0.3 },
  /** How long it holds him, and how far from him it is while it does. */
  hug: { lasts: 1.2, at: 0.74 },
  /** The sleeve flies round in front of it from one side to the other: from when to when, and how far to each side. */
  lash: { warn: 0.62, from: 3.3, lasts: 0.5, swings: [0.1, 0.22], wide: 1.15, reach: 3, damage: 10 },
  /** Seconds between two of its attacks, and before the first one from its line. Whoever has just dived can dive again before the next blow. */
  waits: 0.65, waitsFirst: 0.15,
  /** How many hits in the peg on its chest it takes to bring it off its line. */
  pegs: 3,
  /** As it falls it drifts away from walls and edges until it has this much floor on all sides, and how fast. */
  room: 0.9, drifts: 2.6,
  tangled: 1.35, unwraps: 0.95, slack: 0.85, climbs: 0.75,
  /** In a heap, and up again from it; then at least so long on the floor. */
  heap: 1.5, gathers: 0.45, foot: 1.3,
} as const;

/** A piece of clothes line, by its two ends; y is the height of the rope. */
export type Line = readonly [Spot, Spot];
type Rest = "tangle" | "unwrap" | "slack" | "climb";
interface Own {
  lines: readonly Line[];
  /** The line it hangs on, how many metres along it, and how fast it goes there. */
  road: { line: number; at: number; v: number } | null;
  /** To which side of him it goes on its line: it passes him again and again. */
  passes: 1 | -1;
  hangs?: true;
  wakes: boolean;
  next: "wrap" | "lash";
  /** For trying it out: the one attack that it keeps to. */
  only: "wrap" | "lash" | null;
  /** How often it has done the same. */
  again: number;
  /** Where it means to catch him. A dodge in the last part of its warning is one that it does not see. */
  mark: Spot | null;
  slipped: boolean;
  /** Seconds until its arms close, wherever they are then: it flies to its mark, and no further. */
  flies: number;
  /** Seconds it has had him in its arms, or null. */
  hugs: number | null;
  rest: Rest;
  /** Seconds it still has to stay on the floor, or null while it is up. */
  foot: number | null;
  /** Seconds it has lain in a heap. */
  lies: number;
  /** Whether the hit it just took knocks it down: off its line, in an attack or while it is tangled. */
  drops: boolean;
  /** How many more hits in the peg on its chest its hold on the line can take. */
  pegs: number;
  /** How far its rest has gone, or null: a shot makes it flinch, but not get over it any sooner. */
  resting: number | null;
  /** Whether it has attacked yet since it came. */
  tried: boolean;
  /** Where it falls to, when there is a wall or an edge beside it. */
  clear: Spot | null;
  /** How fast it goes there. */
  drifts: number;
  /** Seconds since it last attacked, and until a shot makes it flinch again. */
  calm: number;
  steady: number;
  /** Seconds for which it leaves its lines alone, because he stands where they do not lead. */
  loose: number;
  fired: number;
  gap: number;
}
type Washing = Foe<Own>;

// ---------- Its road ----------

const longOf = ([a, b]: Line): number => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const onLine = ([a, b]: Line, at: number): Spot => {
  const k = at / (longOf([a, b]) || 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
};
/** Metres along a line of the place on it that is nearest, as seen from above. */
function nearestOn([a, b]: Line, to: { x: number; z: number }): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return clamp(((to.x - a.x) * dx + (to.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1) * longOf([a, b]);
}

interface Join {
  from: number;
  at: number;
  to: number;
  on: number;
}
const joined = new WeakMap<readonly Line[], Join[]>();
/** Where lines meet: on a post, or where one lies across another. */
function joinsOf(lines: readonly Line[]): Join[] {
  let list = joined.get(lines);
  if (!list) {
    list = [];
    for (const [i, one] of lines.entries()) for (const [j, two] of lines.entries()) {
      if (i === j) continue;
      const [ax, az, bx, bz] = [one[1].x - one[0].x, one[1].z - one[0].z, two[1].x - two[0].x, two[1].z - two[0].z];
      const [ox, oz, cross] = [two[0].x - one[0].x, two[0].z - one[0].z, ax * bz - az * bx];
      const places = [0, longOf(one)];
      if (Math.abs(cross) > 1e-6) places.push(clamp((ox * bz - oz * bx) / cross, 0, 1) * longOf(one));
      const at = places.find((far) => {
        const [here, there] = [onLine(one, far), onLine(two, nearestOn(two, onLine(one, far)))];
        return flatGap(here, there) < 0.2 && Math.abs(here.y - there.y) < 0.4;
      });
      if (at !== undefined) list.push({ from: i, at, to: j, on: nearestOn(two, onLine(one, at)) });
    }
    joined.set(lines, list);
  }
  return list;
}
/** Metres to a place on another line, and the place on its own line it has to go to first. */
function along(lines: readonly Line[], line: number, at: number, to: number, on: number, deep = 3): { far: number; first: number; join: Join | null } {
  if (line === to) return { far: Math.abs(on - at), first: on, join: null };
  let best = { far: Infinity, first: at, join: null as Join | null };
  if (deep === 0) return best;
  for (const join of joinsOf(lines)) {
    if (join.from !== line) continue;
    const far = Math.abs(join.at - at) + along(lines, join.to, join.on, to, on, deep - 1).far;
    if (far < best.far) best = { far, first: join.at, join };
  }
  return best;
}

/** The line that leads nearest to a place, and how far from the place that is. */
function lineTo(lines: readonly Line[], to: Spot): { line: number; at: number; far: number } | null {
  let best: { line: number; at: number; far: number } | null = null;
  for (const [line, one] of lines.entries()) {
    const at = nearestOn(one, to);
    const spot = onLine(one, at);
    const far = Math.hypot(spot.x - to.x, (spot.y - WASHING.hold - to.y) * 1.2, spot.z - to.z);
    if (!best || far < best.far) best = { line, at, far };
  }
  return best;
}

/** Slides along its lines: past him, and back again. */
function slide(w: World, foe: Washing, dt: number, stay = false): void {
  const { lines, road } = foe.own;
  if (!road) return;
  const { hero } = w;
  const own = lines[road.line]!;
  if (!stay) {
    let goal = { line: road.line, at: nearestOn(own, hero), cost: Infinity };
    for (const [line, one] of lines.entries()) {
      const at = nearestOn(one, hero);
      const spot = onLine(one, at);
      const cost = Math.hypot(spot.x - hero.x, (spot.y - WASHING.hold - hero.y) * 1.5, spot.z - hero.z) + along(lines, road.line, road.at, line, at).far * 0.12 + (line === road.line ? 0 : 0.7);
      if (cost < goal.cost) goal = { line, at, cost };
    }
    const long = longOf(lines[goal.line]!);
    // Clear of the posts, and where it hangs beside him and not over his head.
    const beside = (side: 1 | -1): number => clamp(goal.at + side * 2, Math.min(0.75, long / 2), Math.max(long - 0.75, long / 2));
    if (road.line === goal.line && Math.abs(beside(foe.own.passes) - road.at) < 0.35) foe.own.passes = foe.own.passes === 1 ? -1 : 1;
    const { first, join } = along(lines, road.line, road.at, goal.line, beside(foe.own.passes));
    const left = first - road.at;
    // It lets itself run and brakes late, as a curtain does.
    const wish = clamp(left * 4, -WASHING.slides, WASHING.slides);
    road.v = near(road.v, join ? Math.sign(left) * WASHING.slides : wish, 0.09, dt);
    if (join && Math.abs(left) <= Math.abs(road.v) * dt + 0.05) [road.line, road.at, road.v] = [join.to, join.on, Math.abs(road.v) * 0.7 * Math.sign(along(lines, join.to, join.on, goal.line, goal.at).first - join.on || 1)];
  } else road.v = near(road.v, 0, 0.1, dt);
  const line = lines[road.line]!;
  road.at = clamp(road.at + road.v * dt, 0, longOf(line));
  const on = onLine(line, road.at);
  hold(foe, on, dt);
  // A sheet hangs along its line, and turns the side with the eyes to him.
  const way = Math.atan2(line[1].x - line[0].x, line[1].z - line[0].z) + Math.PI / 2;
  const to = headingTo(foe, hero);
  face(foe, Math.cos(turnTo(way, to)) > (Math.cos(turnTo(way, foe.heading)) > 0 ? -0.12 : 0.12) ? way : way + Math.PI, dt, 0.16);
}
/** Goes to its place on the rope, whatever pushed it off. */
function hold(foe: Washing, on: Spot, dt: number): void {
  if (dt <= 0) return;
  const [dx, dz] = [on.x - foe.x, on.z - foe.z];
  const k = Math.min(0.5 / dt, 9 / (Math.hypot(dx, dz) || 1e-6));
  // What a shot pushes swings back.
  [foe.vx, foe.vz] = [dx * k, dz * k];
  foe.vy = clamp((on.y - WASHING.hold - foe.y) * Math.min(12, 0.5 / dt), -5, 5);
}

// ---------- Its mind ----------

const FLOOR = 0.3;
const floorUnder = (w: World, foe: Foe): number => {
  const under = floorAt(w, { x: foe.x, y: foe.y + FLOOR, z: foe.z });
  // Over the gap there is none: then his own counts.
  return under === foe.y + FLOOR ? w.hero.y : under;
};
const isOverGap = (w: World, foe: Foe): boolean => footing(w, foe, 1.2) === null;
/** Up and down as it glides. */
const wave = (foe: Foe, w: World): number => 0.1 * Math.sin(w.dream * 2.6 + foe.id * 1.9);

/** Where he will be when it gets there, as far as it can guess: who runs on in a straight line runs into its arms. */
function meets(w: World, foe: Washing, still: number): Spot {
  let at: Spot = w.hero;
  for (let i = 0; i < 4; i++) at = leadOn(w, still + Math.max(0, flatGap(foe, at) - WASHING.wrap.reach) / WASHING.wrap.speed, WASHING.wrap.leads);
  return at;
}
function choose(w: World, foe: Washing): void {
  const { own } = foe;
  if (own.only) return;
  const next = own.again > 1 || chance(w) < 0.5 ? (own.next === "wrap" ? "lash" : "wrap") : own.next;
  own.again = next === own.next ? own.again + 1 : 1;
  own.next = next;
}
function rests(foe: Washing, rest: Rest): void {
  foe.own.rest = rest;
  foe.rests = { tangle: WASHING.tangled, unwrap: WASHING.unwraps, slack: WASHING.slack, climb: WASHING.climbs }[rest];
  moodOf(foe, "rest");
}
const say = (w: World, foe: Foe, what: string, at: Spot = foe, loud = 1): void => void w.events.push({ kind: "own", what: `washing-${what}`, x: at.x, y: at.y, z: at.z, loud });

/** Whether a shot of this very step went through it while it still hangs there as if it were nothing. */
function isShotAt(w: World, foe: Washing): boolean {
  if (w.fired === foe.own.fired) return false;
  foe.own.fired = w.fired;
  const shot = [...w.events].reverse().find((event) => event.kind === "shot");
  if (shot?.kind !== "shot") return false;
  const [from, to] = [shot.from, shot.to];
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const long = Math.hypot(dx, dz) || 1;
  const k = ((foe.x - from[0]) * dx + (foe.z - from[2]) * dz) / (long * long);
  if (k < 0 || k > 1 + 0.5 / long) return false;
  const up = from[1] + (to[1] - from[1]) * k - foe.y;
  return Math.hypot(from[0] + dx * k - foe.x, from[2] + dz * k - foe.z) < 0.85 && up > -0.1 && up < 2.1;
}

function letsHimGo(w: World, foe: Washing): void {
  if (foe.own.hugs === null) return;
  foe.own.hugs = null;
  w.hero.snared = 0;
}

function rise(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  if (own.hangs) {
    if (flatGap(foe, w.hero) > WASHING.wakes && !isShotAt(w, foe)) return;
    delete own.hangs;
    own.wakes = true;
    moodOf(foe, "rise");
    tell(w, "rise", foe);
    return;
  }
  if (foe.t <= dt * 1.5) {
    // It also comes back like this after it got lost.
    const line = lineTo(own.lines, foe);
    own.road = line && line.far < 4 ? { line: line.line, at: line.at, v: 0 } : null;
    [own.foot, own.hugs, own.pegs] = [null, null, WASHING.pegs];
  }
  if (own.road) {
    slide(w, foe, dt, true);
    // It is not seen before it unrolls: until then it is simply where its rope is.
    if (foe.t < 0.1) [foe.x, foe.y, foe.z] = [onLine(own.lines[own.road.line]!, own.road.at).x, onLine(own.lines[own.road.line]!, own.road.at).y - WASHING.hold, onLine(own.lines[own.road.line]!, own.road.at).z];
  } else {
    face(foe, headingTo(foe, w.hero), dt, 0.06);
    hover(w, foe, WASHING.glides * smooth(0.45, 0.95, foe.t), dt, floorUnder(w, foe));
  }
  if (foe.t >= (own.wakes ? WASHING.waking : WASHING.rising)) moodOf(foe, "chase");
}

function chase(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { gap } = own;
  const to = headingTo(foe, hero);
  if (own.foot !== null) {
    own.foot -= dt;
    haul(w, foe, dt);
    return;
  }
  const line = lineTo(own.lines, hero);
  if (own.road) {
    slide(w, foe, dt);
    // Where no line leads near him it lets go of its own.
    if ((line && line.far > 5.5 && foe.t > 1.5) || own.calm > 2.6) [own.road, own.loose] = [null, 5];
  } else {
    const nearest = line && line.far < 4.5 && own.loose <= 0 ? lineTo(own.lines, foe) : null;
    if (nearest) {
      const on = onLine(own.lines[nearest.line]!, nearest.at);
      const far = flatGap(foe, on);
      face(foe, to, dt, 0.12);
      go(foe, headingTo(foe, on), Math.min(1, far * 3 + 0.3));
      hover(w, foe, 0, dt, far < 1.2 ? on.y - WASHING.hold : floorUnder(w, foe) + WASHING.glides + wave(foe, w));
      if (far < 0.3 && Math.abs(on.y - WASHING.hold - foe.y) < 0.35) {
        own.road = { line: nearest.line, at: nearest.at, v: 0 };
        own.pegs = WASHING.pegs;
        say(w, foe, "hooks", { x: foe.x, y: foe.y + WASHING.hold, z: foe.z });
      }
    } else glide(w, foe, dt);
  }
  // It has waited long enough for the one: then the other.
  if (own.calm > 3 && passes(own.calm % 2.2, dt, 1)) choose(w, foe);
  // From its line it takes whichever reaches him as it comes past.
  if (own.road && !own.only) own.next = gap < WASHING.lash.from ? "lash" : "wrap";
  const from = own.next === "lash" ? WASHING.lash.from : own.road ? WASHING.wrap.fromLine : WASHING.wrap.from;
  if (own.calm < (own.road && !own.tried ? WASHING.waitsFirst : WASHING.waits) || gap > from || Math.abs(hero.y + WASHING.glides - foe.y) > 1.1 || !mayAttack(w, foe) || !sees(w, foe, hero)) return;
  if (Math.abs(turnTo(foe.heading, to)) > 1.2) return;
  moodOf(foe, "windup");
  own.tried = true;
  foe.side = chance(w) < 0.5 ? 1 : -1;
  tell(w, "windup", foe);
}
function glide(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { ring } = washing.tune;
  const way = wayTo(w, foe);
  face(foe, way, dt, 0.12);
  // It swings from side to side as it comes, as something light does in still air.
  const swings = 0.75 * Math.cos(w.dream * 2.1 + foe.id * 2.3);
  const waits = !mayAttack(w, foe) || nearerThan(w, foe) >= 2;
  if (foe.lost > 0) go(foe, way, 1);
  else if (waits) {
    const inward = clamp((own.gap - ring) * 1.2, -1, 1);
    go(foe, headingTo(foe, hero), inward, 0.6 * foe.side * (1 - Math.abs(inward) * 0.6));
  } else go(foe, headingTo(foe, hero), clamp((own.gap - 1.9) * 1.5, -0.5, 1), swings * smooth(1.5, 4, own.gap));
  hover(w, foe, WASHING.glides + wave(foe, w), dt, floorUnder(w, foe));
}
/** Whether it can lie at a place without hanging over an edge or through a wall. */
function hasRoom(w: World, at: Spot): boolean {
  if (pushOut(w, { ...at }, WASHING.room, 1, 0.1)) return false;
  return [0, 1, 2, 3, 4, 5, 6, 7].every((i) => {
    const under = footing(w, { x: at.x + Math.sin((i * Math.PI) / 4) * WASHING.room, y: at.y, z: at.z + Math.cos((i * Math.PI) / 4) * WASHING.room }, FLOOR);
    return under !== null && under.y > at.y - 0.4;
  });
}
/** The nearest such place, or null where it already has room or there is none. */
function roomBeside(w: World, foe: Washing): Spot | null {
  const y = floorUnder(w, foe);
  // Over the gap it is carried back to the nearest roof, even to one that leans.
  if (isOverGap(w, foe)) {
    for (let far = 0.5; far < 5.1; far += 0.3) for (let i = 0; i < 16; i++) {
      const [x, z] = [foe.x + Math.sin((i * Math.PI) / 8) * far, foe.z + Math.cos((i * Math.PI) / 8) * far];
      const under = footing(w, { x, y, z }, 1.2);
      if (under && under.y > y - 2 && hasRoom(w, { x, y: under.y, z })) return { x, y: under.y, z };
    }
    return null;
  }
  if (hasRoom(w, { x: foe.x, y, z: foe.z })) return null;
  for (let far = 0.25; far < 2.1; far += 0.25) for (let i = 0; i < 16; i++) {
    const at = { x: foe.x + Math.sin((i * Math.PI) / 8) * far, y, z: foe.z + Math.cos((i * Math.PI) / 8) * far };
    if (hasRoom(w, at)) return at;
  }
  return null;
}
/** On the floor: towards the nearest line, or after him until it can rise. */
function haul(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  // Over the gap there is nothing to crawl on.
  if (footing(w, foe, FLOOR) === null) {
    rests(foe, "climb");
    say(w, foe, "climbs");
    return;
  }
  const nearest = lineTo(own.lines, foe);
  const on = nearest && onLine(own.lines[nearest.line]!, nearest.at);
  const goal = on && flatGap(foe, on) < 9 ? on : null;
  const far = goal ? flatGap(foe, goal) : own.gap;
  const there = far < (goal ? 0.3 : 1.4);
  let blocked = false;
  if (!there) {
    face(foe, headingTo(foe, goal ?? w.hero), dt, 0.09);
    // It comes in heaves: each sleeve pulls it on, and then the other reaches out. Not over an edge.
    const heave = 0.55 + 0.45 * Math.cos((foe.t * Math.PI * 2) / HEAVE);
    const next = ahead(foe, 0.25);
    blocked = !hasRoom(w, next) && hasRoom(w, foe);
    if (!blocked && footing(w, ahead(foe, 0.7), FLOOR)) go(foe, foe.heading, heave, 0, WASHING.hauls);
    else blocked = true;
  }
  hover(w, foe, 0, dt, floorUnder(w, foe));
  // Where it cannot get to a line it gives up, and rises where it is.
  if (own.foot! > (goal && !there && !blocked ? -5 : 0)) return;
  rests(foe, "climb");
  say(w, foe, "climbs");
}
/** Seconds from one sleeve's pull to the next. */
export const HEAVE = 0.7;

function lunge(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { gap } = own;
  const to = headingTo(foe, hero);
  if (own.hugs !== null) {
    own.hugs += dt;
    face(foe, to, dt, 0.3);
    // It clings to him, wherever he is.
    const at = { x: hero.x - Math.sin(to) * WASHING.hug.at, z: hero.z - Math.cos(to) * WASHING.hug.at };
    [foe.vx, foe.vz] = dt > 0 ? [(at.x - foe.x) * Math.min(12, 0.5 / dt), (at.z - foe.z) * Math.min(12, 0.5 / dt)] : [0, 0];
    hover(w, foe, 0.02, dt);
    if (hero.snared > 0 && own.hugs < WASHING.hug.lasts) return;
    const torn = own.hugs < WASHING.hug.lasts - 0.08;
    letsHimGo(w, foe);
    if (torn) {
      say(w, foe, "torn", { x: foe.x, y: foe.y + 1.2, z: foe.z }, 1.3);
      [foe.kx, foe.kz] = [-Math.sin(to) * 9, -Math.cos(to) * 9];
    }
    rests(foe, "unwrap");
    return;
  }
  if (own.next === "wrap") {
    const { speed, reach, damage } = WASHING.wrap;
    if (!own.slipped) face(foe, to, dt, 0.03);
    // Nothing holds it up once it flies: not a shot either.
    [foe.kx, foe.kz] = [0, 0];
    go(foe, foe.heading, 1, 0, speed * smooth(-0.05, 0.08, foe.t));
    hover(w, foe, 0.12, dt);
    const inArms = gap < reach && Math.abs(hero.y - foe.y) < 1.4 && Math.abs(turnTo(foe.heading, to)) < 1.2;
    if (inArms && hurt(w, damage, { x: foe.x, y: foe.y + 1.2, z: foe.z })) {
      own.hugs = 0;
      foe.struck = true;
      hero.snared = WASHING.hug.lasts;
      say(w, foe, "wraps", { x: hero.x, y: hero.y + 1.1, z: hero.z }, 1.3);
      return;
    }
    // They also close when he slips out of them at the last moment.
    if (foe.t < own.flies && !(inArms && hero.dodging !== null)) return;
    say(w, foe, "tangles");
    rests(foe, "tangle");
    return;
  }
  // The sleeve is not everywhere at once: it hurts as it comes to where he stands.
  const { swings: [from, until], wide, reach, damage, lasts } = WASHING.lash;
  if (own.road) slide(w, foe, dt, true);
  else hover(w, foe, WASHING.glides, dt, floorUnder(w, foe));
  const at = turnTo(foe.heading, to) * foe.side;
  const when = from + ((until - from) * (wide - clamp(at, -wide, wide))) / (2 * wide);
  if (passes(foe.t - dt, dt, from + 0.001)) say(w, foe, "cracks", ahead(foe, 1.6, 0, 1.3), 1.2);
  if (!foe.struck && passes(foe.t - dt, dt, when) && Math.abs(at) < wide + 0.15) {
    foe.struck = true;
    if (gap < reach && Math.abs(hero.y - foe.y) < 1.5 && sees(w, foe, hero) && hurt(w, damage, { x: foe.x, y: foe.y + 1.3, z: foe.z }, 2.5)) say(w, foe, "hits", { x: hero.x, y: hero.y + 1.2, z: hero.z }, 1.2);
  }
  if (foe.t >= lasts) rests(foe, "slack");
}

/** After a flinch: back into the rest it was in, or on. */
function recovers(foe: Washing): void {
  const { resting } = foe.own;
  moodOf(foe, resting === null ? "chase" : "rest");
  if (resting !== null) foe.t = resting;
}
function think(w: World, foe: Washing, dt: number): void {
  const { own } = foe;
  own.gap = gapTo(w, foe);
  own.steady = Math.max(0, own.steady - dt);
  own.loose = Math.max(0, own.loose - dt);
  own.calm = foe.mood === "chase" || foe.mood === "flinch" ? own.calm + dt : 0;
  if (foe.mood === "stagger" && !own.drops && own.lies === 0) moodOf(foe, "flinch");
  // One that is hit again and again does not flinch every time.
  if (foe.mood === "flinch" && foe.t <= dt * 1.5) {
    if (own.steady > 0) recovers(foe);
    else own.steady = 1.1;
  }
  if (foe.mood === "stagger") own.resting = null;
  [foe.vx, foe.vz, foe.vy] = [0, 0, own.hangs ? 0 : foe.vy];
  if (foe.mood !== "stagger") own.lies = 0;
  switch (foe.mood) {
    case "rise": return rise(w, foe, dt);
    case "chase": return chase(w, foe, dt);
    case "windup": {
      const wraps = own.next === "wrap";
      const { warn } = wraps ? WASHING.wrap : WASHING.lash;
      if (own.road) slide(w, foe, dt, true);
      else hover(w, foe, WASHING.glides, dt, floorUnder(w, foe));
      if (foe.t < warn * 0.75) face(foe, headingTo(foe, w.hero), dt, own.road ? 0.4 : 0.2);
      if (wraps) {
        own.slipped = foe.t > WASHING.wrap.sure && (own.slipped || w.hero.dodging !== null);
        if (!own.slipped) own.mark = { ...meets(w, foe, Math.max(0, warn - foe.t)) };
        if (foe.t >= warn * 0.75) face(foe, headingTo(foe, own.mark!), dt, 0.3);
      }
      // First away from him, and then a little after him.
      if (!own.road) go(foe, headingTo(foe, w.hero), foe.t < 0.25 ? -0.35 : own.gap < 2 || (wraps && own.slipped) ? 0 : wraps ? 0.8 : 0.7);
      if (foe.t < warn) return;
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      if (wraps) {
        own.road = null;
        own.flies = clamp((flatGap(foe, own.mark!) + 0.3) / WASHING.wrap.speed, 0.24, WASHING.wrap.lasts);
      }
      return;
    }
    case "lunge": return lunge(w, foe, dt);
    case "rest":
      if (own.rest === "climb") hover(w, foe, (own.lines.length ? ROPE - WASHING.hold : WASHING.glides) * smooth(0.15, WASHING.climbs, foe.t), dt, floorUnder(w, foe));
      else if (own.road) slide(w, foe, dt, true);
      else hover(w, foe, own.rest === "tangle" ? 0.35 : WASHING.glides, dt, floorUnder(w, foe));
      // Out of its own spin it still drifts on.
      if (own.rest === "tangle") go(foe, foe.heading, 1, 0, 5 * (1 - smooth(0, 0.55, foe.t)));
      if (own.rest === "unwrap") go(foe, foe.heading, -1, 0, 1.6 * (1 - smooth(0.2, 0.9, foe.t)));
      if (own.rest === "slack") face(foe, headingTo(foe, w.hero), dt, 0.03);
      own.resting = foe.t < foe.rests ? foe.t : null;
      if (foe.t < foe.rests) return;
      if (own.rest === "climb") own.foot = null;
      else choose(w, foe);
      return moodOf(foe, "chase");
    case "flinch":
      if (own.foot !== null) hover(w, foe, 0, dt, floorUnder(w, foe));
      else if (own.road) slide(w, foe, dt, true);
      else hover(w, foe, WASHING.glides, dt, floorUnder(w, foe));
      if (foe.t >= washing.tune.flinch) recovers(foe);
      return;
    case "stagger": {
      if (foe.t < own.lies || (foe.t <= dt * 1.5 && own.lies === 0)) {
        letsHimGo(w, foe);
        own.road = null;
        // Hit again as it lies there, it lies no longer for that.
        if (own.lies > 0) foe.t = own.lies;
        else if (own.foot !== null) foe.t = 0.45;
        else say(w, foe, "falls");
        own.foot = WASHING.foot;
        own.clear = roomBeside(w, foe);
        own.drifts = own.clear ? Math.max(WASHING.drifts, flatGap(foe, own.clear) / 0.7) : 0;
      }
      own.lies = foe.t;
      const floor = floorUnder(w, foe);
      const over = floorAt(w, { x: foe.x, y: foe.y + FLOOR, z: foe.z }) === foe.y + FLOOR;
      // Nothing holds it up any more. Over the gap it only sinks, and flutters.
      if (over && own.clear) hover(w, foe, 0.55, dt, own.clear.y);
      else if (over) hover(w, foe, -0.9 * Math.sin(Math.min(1, foe.t / 1.9) * Math.PI), dt, w.hero.y);
      else foe.vy = dt > 0 ? Math.max(foe.vy - 15 * dt, (floor - foe.y) * Math.min(20, 1 / dt)) : 0;
      if (own.clear) {
        const far = flatGap(foe, own.clear);
        go(foe, headingTo(foe, own.clear), Math.min(1, far * 8), 0, own.drifts);
        if (far < 0.05 || foe.t > 0.9) own.clear = null;
      }
      if (foe.t >= washing.tune.stagger) moodOf(foe, "chase");
      return;
    }
    case "held":
  }
}

// ---------- Where it can be hit ----------

function volumes(foe: Washing, w: World): Volume[] {
  const [weakUp, weakOut, low, high, ...thirds] = rowOf(w, foe);
  const list: Volume[] = [];
  const heaped = foe.mood === "stagger";
  const at = (forth: number, left: number, up: number, r: number, weak = false): void => void list.push({ ...ahead(foe, forth, left, up), r, weak });
  // The peg can only be hit from the side it is pinned to.
  const front = Math.sin(foe.heading) * (w.hero.x - foe.x) + Math.cos(foe.heading) * (w.hero.z - foe.z) > -0.1;
  if (front || heaped) at(weakOut, 0, weakUp, washing.tune.weakRadius, true);
  const tall = high - low;
  const r = Math.min(0.4, Math.max(0.24, tall * 0.4));
  const count = Math.max(1, Math.round((tall - 2 * r) / 0.38) + 1);
  for (let i = 0; i < count; i++) {
    const k = count === 1 ? 0.5 : i / (count - 1);
    const up = low + r + (tall - 2 * r) * k;
    const forth = thirds[Math.min(2, Math.floor(((up - low) / tall) * 3))]!;
    at(forth, 0, up, r);
    if (heaped) for (const side of [-0.32, 0.32]) at(forth, side, up, r);
  }
  // Spread out, it is as wide as it looks.
  const wide = foe.mood === "windup" && foe.own.next === "wrap" ? smooth(0.12, 0.42, foe.t) : foe.mood === "lunge" && foe.own.next === "wrap" && foe.own.hugs === null ? 1 - smooth(0.42, 0.6, foe.t) : foe.own.hangs || foe.own.road ? 0.3 : 0;
  if (wide > 0.2) for (const side of [-1, 1]) for (const [out, up, size] of [[0.5, 0.45, 0.3], [0.5, 0.72, 0.3], [0.9, 0.5, 0.26], [0.9, 0.72, 0.26]] as const) if (out * wide > 0.12) at(thirds[1]!, side * out * wide, low + tall * up, size);
  return list;
}

export const washing: FoeKind = {
  says: "A sheet riding the clothesline — shoot the peg on its chest to bring it crashing down.",
  tune: {
    ...PLAIN, radius: 0.4, weakRadius: 0.21, faces: 1, health: 220, speed: WASHING.floats, tall: 2.1, flies: true,
    rise: WASHING.rising, near: WASHING.wrap.from, ring: 4.6, windup: WASHING.wrap.warn, lunge: WASHING.wrap.lasts, lungeSpeed: WASHING.wrap.speed, reach: WASHING.wrap.reach, damage: WASHING.lash.damage,
    rest: WASHING.slack, flinch: 0.24, stagger: WASHING.heap + WASHING.gathers, kick: 5, stops: 0,
  },
  shapes,
  think,
  volumes,
  starts(w, foe: Washing, own) {
    const { lines, hangs, only = null } = own as { lines?: readonly Line[]; hangs?: boolean; only?: Own["only"] };
    foe.own = {
      lines: lines ?? [], road: null, passes: foe.side, ...(hangs && { hangs: true }), wakes: false, only, next: only ?? "wrap", again: 0,
      mark: null, slipped: false, flies: 0, hugs: null, rest: "slack", foot: null, lies: 0, drops: false, pegs: WASHING.pegs, tried: false, resting: null, clear: null, drifts: 0, calm: 0, steady: 0, loose: 0, fired: w.fired, gap: 9,
    };
    // Among real sheets it hangs as they do: its pegs on the same rope.
    if (hangs) foe.y = foe.was.y = foe.home.y = foe.y - 0.15 + ROPE - WASHING.hold;
  },
  takes(w, foe: Washing, { points, weak, by }) {
    const { own } = foe;
    if (weak && own.road) own.pegs--;
    own.drops = by === "angel" || (own.road !== null && own.pegs <= 0) || own.hugs !== null || foe.mood === "windup" || foe.mood === "stagger" || (foe.mood === "rest" && own.rest === "climb");
    if (weak && own.hugs !== null) {
      // The peg gives way, and so do its arms.
      letsHimGo(w, foe);
      moodOf(foe, "stagger");
    }
    return weak || by === "angel" ? points : points * 0.5;
  },
  falls: (w, foe: Washing) => letsHimGo(w, foe),
  danger(foe: Washing) {
    const { own, mood, t } = foe;
    const wraps = own.next === "wrap";
    if (own.hugs !== null || (mood !== "windup" && !(mood === "lunge" && wraps))) return null;
    const comes = Math.max(0, own.gap - WASHING.wrap.reach) / WASHING.wrap.speed;
    if (mood === "lunge") return comes;
    return wraps ? WASHING.wrap.warn - t + comes : WASHING.lash.warn - t + (WASHING.lash.swings[0] + WASHING.lash.swings[1]) / 2;
  },
  doing(foe: Washing) {
    const { mood, t, own, side } = foe;
    const moves = isMoving(foe);
    switch (mood) {
      case "rise": return own.hangs ? { act: "hang", t: null } : { act: own.wakes ? "wake" : "rise", t };
      case "chase": return { act: own.foot !== null ? "crawl" : own.road ? "slide" : moves ? "glide" : "idle", t: null };
      case "windup": return { act: own.next === "wrap" ? "windup" : side > 0 ? "coil" : "coil right", t };
      case "lunge": return own.hugs !== null ? { act: "hug", t: own.hugs } : { act: own.next === "wrap" ? "wrap" : side > 0 ? "lash" : "lash right", t };
      case "rest": return { act: own.rest === "slack" && side < 0 ? "slack right" : own.rest, t };
      case "flinch": return { act: own.foot !== null ? "wince" : "flinch", t };
      case "stagger": return { act: "stagger", t };
      case "held": return { act: "idle", t: null };
    }
  },
};
/** Height of a clothes line over its floor. */
const ROPE = 2.3;
