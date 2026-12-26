import type { Doing } from "../../arena/shape";
import { type Attack, bossMind, bossTakes, type BossPlan, daze } from "../boss";
import { FORM } from "../bars";
import { footing, isThere } from "../ground";
import { face, gapTo } from "../minds";
import {
  ahead, type Blow, blow, clamp, type Foe, headingTo, isClear, layZone, near, passes, roomTo, type Spot, strikeUp, turnTo, type Volume, type WallPost, type World,
} from "../world";
import type { Leviathan, Own } from "./leviathan";
import {
  type Basin, bodyOf, type Crawl, crawlAt, CRAWLS, CRAWL_WHEN, type CrawlName, deepAt, LANTERN, LANTERNS, LONG, type Lying, SNAP, STEP_WAY, swung, thinAt, WAY_POINTS, wayBehind,
} from "./leviathan-crawl";
import { BARE, byHead, HEAD, plus, sagOf, type Spine } from "./leviathan-curve";

/**
 * The Leviathan's second form: the water is gone, and it is on the ground with him. It goes round him with its whole body on the
 * flagstones, cannot dive any more, and carries lanterns on its back that always lie bare.
 *
 * What a level may tell it beside what `leviathan.ts` lists: `basin: { x0, x1, z0, z1, y }`, the ground between the walls that
 * hold it. Without one it takes ten metres about the place where it turns. Posts in there with the tag `bollard`, or in a trial
 * any post, catch it when it rushes into them, and break its flood.
 */

/** What the picture needs of it: where it lies, and what its body does. By its id, for as long as it crawls. */
export const crawlers = new Map<number, Leviathan>();

export const RUSH = { far: 10, wide: 1.3, ahead: 5.9, damage: 19 } as const;
export const HOOKED = 2.4;
/** The half of its circle that the tail strikes, told from its chest: metres to that side and along. */
export const WHIP = { from: 0.9, to: 5.9, back: -5.6, front: 6, damage: 15 } as const;
export const FLOOD = { fast: 6.4, every: 14, damage: 16, tall: 0.45, deep: 0.5, lee: 0.85 } as const;
/** What a shot at its lanterns counts while its throat is shut. They burn low then, and flare up as it opens. */
const LAMPS = 0.25;
const [PROWLS, TURNS] = [7.2, 2.1];

/** Metres a second that it goes round him at each of its two halves: angrier, it is a little faster. */
const paceIn = (foe: Leviathan): number => 4.1 + foe.own.phase * 0.35;

/** Where it lies, or between two steps lay: `at` is then the place of its chest. */
export function lyingOf(foe: Leviathan, at: Spot = foe): Lying {
  const { way, come, basin, pours } = foe.own;
  const from = pours ? foe : (foe.own.at ?? foe);
  const gone = Math.hypot(at.x - from.x, pours ? at.y - from.y : 0, at.z - from.z);
  // Of its way only what is behind its chest: while it comes on, the latest places may still lie before it.
  const behind = pours ? way.findIndex((p) => Math.hypot(p.x - foe.x, p.y - foe.y, p.z - foe.z) > gone) : 0;
  return { x: at.x, y: at.y, z: at.z, heading: foe.heading, way: behind > 0 ? way.slice(behind) : way, come: come + (pours ? -gone : gone), basin };
}
export function crawlDoing(foe: Leviathan): Doing & { act: CrawlName } {
  const { own } = foe;
  if (own.pours) return { act: "pours", t: own.pours.t };
  if (own.shows > 0) return { act: "shows", t: FORM.shows - own.shows };
  if (foe.mood === "held") return { act: "stunned", t: 1.6 };
  if (foe.mood === "stagger") return { act: "stunned", t: own.dazed ? Math.min(1, foe.t / own.dazed) * CRAWLS.stunned.seconds : foe.t };
  if (foe.attack !== null) return { act: foe.attack as CrawlName, t: foe.at };
  return Math.hypot(foe.pace.ahead, foe.pace.left) > 0.25 ? { act: "slithers", t: foe.t } : { act: "lies", t: foe.t };
}
/** Its stance without the ground, as the rules see it now. */
export const crawlOf = (foe: Leviathan): Crawl => {
  const { act, t } = crawlDoing(foe);
  return crawlAt(act, t ?? 0, foe.own.aim, foe.own.look, foe.own.come);
};
const spine = (foe: Leviathan): Spine => bodyOf(lyingOf(foe), crawlOf(foe));

/** Balls all along it. What can be hurt comes first: its throat while that is bare, and the lanterns on its back. */
export function crawlVolumes(foe: Leviathan): Volume[] {
  const stance = crawlOf(foe);
  const body = bodyOf(lyingOf(foe), stance);
  const joint = stance.knots[6];
  const list: Volume[] = [];
  const put = (p: readonly [number, number, number], r: number, weak = false): void => void list.push({ ...ahead(foe, p[2], p[0], p[1]), r, ...(weak && { weak }) });
  if (stance.weak >= BARE) put(plus(joint, byHead(stance.head, plus(HEAD.pouch, sagOf(stance)))), 0.44 * stance.pouch, true);
  for (const { down, wide } of LANTERNS) {
    const { p, belly } = body.at(down);
    put(plus(plus(p, belly, -deepAt(down) * LANTERN.off), belly, -LANTERN.up), LANTERN.r * wide, true);
  }
  put(plus(joint, byHead(stance.head, HEAD.skull)), 0.56);
  put(plus(joint, byHead(stance.head, HEAD.snout)), 0.28);
  for (let down = 0.5; down < LONG; down += down < 5 ? 0.62 : 0.85) put(body.at(down).p, Math.max(0.2, (0.47 + Math.min(0.2, down * 0.04)) * thinAt(down)));
  return list;
}

export function crawlTakes(w: World, foe: Leviathan, hit: Blow): number {
  const dull = hit.weak && hit.by === "shot" && crawlOf(foe).weak < BARE;
  return bossTakes(w, foe, dull ? { ...hit, points: hit.points * LAMPS } : hit, beached);
}

// ---------- Where it lies ----------

/** It remembers where its chest has been. */
function remember(foe: Leviathan): void {
  const { own } = foe;
  const last = own.way[0];
  const step = last ? Math.hypot(foe.x - last.x, foe.y - last.y, foe.z - last.z) : Infinity;
  if (step < STEP_WAY) return;
  own.way.unshift({ x: foe.x, y: foe.y, z: foe.z });
  if (own.way.length > WAY_POINTS) own.way.length = WAY_POINTS;
}
/** Begins to lie on the ground, from now on in the picture as well. */
function layDown(foe: Leviathan): void {
  const { own } = foe;
  if (!own.way.length) own.way = wayBehind(foe);
  own.basin ??= { x0: foe.x - 10, x1: foe.x + 10, z0: foe.z - 10, z1: foe.z + 10, y: foe.y };
  crawlers.set(foe.id, foe);
}
export function turned(foe: Leviathan): void {
  layDown(foe);
  Object.assign(foe.own, { pours: null, look: 0, aim: 1, calm: FLOOD.every - 4 });
}

/** Between its two forms it comes in over places that the level names, in so many seconds, all of it after its head. */
export function pour(foe: Leviathan, route: readonly Spot[]): void {
  const { own } = foe;
  const first = route[0]!;
  Object.assign(foe, first, { was: { ...first }, heading: headingTo(first, route[1]!) });
  own.way = Array.from({ length: WAY_POINTS }, (_, i) => ({ x: first.x, y: first.y - (i + 1) * STEP_WAY, z: first.z }));
  own.come = 0;
  own.pours = { route, t: 0 };
  layDown(foe);
}
/** A place so many metres along a route, rounded at its corners. */
function along(route: readonly Spot[], far: number): Spot {
  let left = Math.max(0, far);
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1]!, route[i]!];
    const long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (left <= long || i === route.length - 1) {
      const k = Math.min(1, left / long);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    }
    left -= long;
  }
  return route[0]!;
}
export const lengthOf = (route: readonly Spot[]): number => route.slice(1).reduce((sum, b, i) => sum + Math.hypot(b.x - route[i]!.x, b.y - route[i]!.y, b.z - route[i]!.z), 0);
/** One step of its pouring in; `come` says how many metres its chest has come. */
function pourOn(foe: Leviathan, dt: number): void {
  const { own } = foe;
  if (!own.pours) return;
  const { route } = own.pours;
  const whole = lengthOf(route);
  own.pours.t = Math.min(CRAWLS.pours.seconds, own.pours.t + dt);
  const k = own.pours.t / CRAWLS.pours.seconds;
  // It comes at once, and slows down as its tail follows.
  const far = whole * (1 - (1 - k) ** 1.7);
  const parts = Math.max(1, Math.ceil((far - own.come) / STEP_WAY));
  const from = own.come;
  for (let i = 1; i <= parts; i++) {
    const now = from + ((far - from) * i) / parts;
    const [before, after] = [along(route, now - 0.8), along(route, Math.min(whole, now + 0.8))];
    Object.assign(foe, along(route, now));
    if (Math.hypot(after.x - before.x, after.z - before.z) > 0.05) foe.heading = headingTo(before, after);
    remember(foe);
  }
  own.come = far;
}

// ---------- He and its body ----------

/** Seconds that a leap over its body takes, and how high it goes. */
export const VAULT = { lasts: 0.62, high: 1.9 } as const;
/** He goes over something that lies there, `far` metres along `way`, when there is ground for him behind it. */
export function vault(w: World, way: number, far: number): boolean {
  const { hero } = w;
  const to = { x: hero.x + Math.sin(way) * far, y: hero.y, z: hero.z + Math.cos(way) * far };
  const under = footing(w, to, 0.7);
  if (!under || !hero.on || !isClear(w, [hero.x, hero.y + 2.2, hero.z], [to.x, to.y + 1.2, to.z])) return false;
  hero.leap = { over: { from: { x: hero.x, y: hero.y, z: hero.z }, to: { ...to, y: under.y }, high: VAULT.high }, t: 0, lasts: VAULT.lasts };
  [hero.on, hero.dodging, hero.kx, hero.kz] = [null, null, 0, 0];
  w.events.push({ kind: "leap" });
  return true;
}
const HIS = 0.3;
/** Its body is solid: whoever runs at it goes over it, and whoever stands in its way is moved aside. It hurts nobody by lying there. */
function fends(w: World, foe: Leviathan, dt: number): void {
  const { hero } = w;
  if (hero.leap || w.over || !hero.on) return;
  const body = spine(foe);
  const balls: (Spot & { r: number })[] = [];
  for (let down = 3.6; down < LONG; down += 0.55) {
    const { p } = body.at(down);
    const at = ahead(foe, p[2], p[0], p[1]);
    // Its tail in the air is no wall.
    if (at.y - hero.y < 1.15 && at.y > hero.y - 0.5) balls.push({ ...at, r: Math.max(0.16, 0.66 * thinAt(down)) });
  }
  const gap = ({ x, z, r }: Spot & { r: number }): number => Math.hypot(hero.x - x, hero.z - z) - r - HIS;
  const ball = balls.reduce<(Spot & { r: number }) | null>((a, b) => (!a || gap(b) < gap(a) ? b : a), null);
  if (!ball || gap(ball) > 0.55) return;
  const way = headingTo(hero, ball);
  const towards = hero.vx * Math.sin(way) + hero.vz * Math.cos(way);
  if (towards > 2.4 && hero.snared === 0) {
    const far = Math.hypot(hero.x - ball.x, hero.z - ball.z) + ball.r + HIS + 0.55;
    const to = { x: hero.x + Math.sin(way) * far, z: hero.z + Math.cos(way) * far };
    if (balls.every((one) => Math.hypot(to.x - one.x, to.z - one.z) > one.r + HIS) && Math.hypot(to.x - foe.x, to.z - foe.z) > 1.4 && vault(w, way, far)) return;
  }
  const deep = -gap(ball);
  if (deep <= 0) return;
  const step = Math.min(deep, 7 * dt);
  const to = { x: hero.x - Math.sin(way) * step, z: hero.z - Math.cos(way) * step };
  const reach = step + 0.32;
  if (footing(w, { x: to.x, y: hero.y, z: to.z }, 0.7) && isClear(w, [hero.x, hero.y + 0.6, hero.z], [hero.x - Math.sin(way) * reach, hero.y + 0.6, hero.z - Math.cos(way) * reach])) [hero.x, hero.z] = [to.x, to.z];
}

// ---------- What it does ----------

export const postsIn = (w: World, { x0, x1, z0, z1, y }: Basin): WallPost[] => w.walls.filter((wall): wall is WallPost => wall.shape === "post" && isThere(w, wall) && (wall.tag === undefined || wall.tag === "bollard") && wall.x > x0 && wall.x < x1 && wall.z > z0 && wall.z < z1 && wall.low < y + 1 && wall.high > y + 0.6);

/** Bunches up, and rushes through where he stands. Whoever has a bollard behind him catches it there; else its tail comes round after him. */
const thrash: Attack<Own> = {
  seconds: CRAWLS.thrash.seconds, warn: CRAWL_WHEN.thrash.goes, near: 4, far: 13, weight: 1.5,
  step(w, foe, at, dt) {
    const { locks, goes, stops, turns, whips, whipped } = CRAWL_WHEN.thrash;
    const { own } = foe;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.18);
    if (passes(at - dt, dt, locks)) {
      const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      const free = roomTo(w, { x: foe.x, y: foe.y + 1.8, z: foe.z }, [sin, 0, cos], 30);
      // Its head is far ahead of its chest, and has to stop before the wall.
      let far = clamp(Math.min(RUSH.far, roomIn(own.basin, foe) - RUSH.ahead, free - RUSH.ahead), 0.6, RUSH.far);
      own.hook = null;
      for (const post of own.basin ? postsIn(w, own.basin) : []) {
        const [dx, dz] = [post.x - foe.x, post.z - foe.z];
        const [front, aside] = [dx * sin + dz * cos, Math.abs(dx * cos - dz * sin)];
        const stop = front - RUSH.ahead - post.r + 0.35;
        if (front < 3 || aside > post.r + 0.95 || stop > far) continue;
        far = Math.max(0.3, stop);
        own.hook = { x: post.x, y: foe.y, z: post.z };
      }
      own.rush = far;
      const [from, to] = [1.2, far + RUSH.ahead - 0.2];
      layZone(w, foe, ahead(foe, (from + to) / 2), { kind: "leviathan-thrash", hw: RUSH.wide, hd: (to - from) / 2, turn: foe.heading, warn: goes - locks, lasts: 0.45, damage: RUSH.damage, push: 9 });
    }
    if (passes(at - dt, dt, goes)) blow(w, foe);
    if (at >= goes && at < stops && dt > 0) {
      // Fast at once, then it skids.
      const run = (t: number): number => own.rush * (1 - (1 - clamp((t - goes) / (stops - goes), 0, 1)) ** 1.8);
      const fast = (run(at) - run(at - dt)) / dt;
      [foe.vx, foe.vz] = [Math.sin(foe.heading) * fast, Math.cos(foe.heading) * fast];
      if (own.hook && run(at) > own.rush * 0.93) {
        w.events.push({ kind: "own", what: "leviathan-hooked", ...own.hook, y: foe.y + 1 });
        w.zones = w.zones.filter((zone) => zone.kind !== "leviathan-thrash");
        own.hook = null;
        [foe.vx, foe.vz] = [0, 0];
        daze(w, foe, HOOKED);
        return;
      }
    }
    if (passes(at - dt, dt, stops)) {
      const [dx, dz] = [w.hero.x - foe.x, w.hero.z - foe.z];
      own.aim = dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading) < 0 ? -1 : 1;
    }
    if (passes(at - dt, dt, turns)) {
      layZone(w, foe, ahead(foe, (WHIP.front + WHIP.back) / 2, (own.aim * (WHIP.from + WHIP.to)) / 2), {
        kind: "leviathan-whip", hw: (WHIP.to - WHIP.from) / 2, hd: (WHIP.front - WHIP.back) / 2, turn: foe.heading, warn: whips - turns, lasts: whipped - whips, damage: WHIP.damage, push: 7,
      });
    }
    if (passes(at - dt, dt, whips)) blow(w, foe, ahead(foe, 0, own.aim * 4));
  },
};
/** Metres from it to the wall of its basin, the way it looks. */
function roomIn(basin: Basin | null, { x, z, heading }: Foe): number {
  if (!basin) return 99;
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const [a, b] = [Math.abs(sin) < 1e-3 ? 99 : ((sin > 0 ? basin.x1 : basin.x0) - x) / sin, Math.abs(cos) < 1e-3 ? 99 : ((cos > 0 ? basin.z1 : basin.z0) - z) / cos];
  return Math.max(0, Math.min(a, b));
}
/** What has swung round stays there: from now on that is the way it has come. */
function settles(foe: Leviathan): void {
  const { own } = foe;
  if (!own.swing || foe.attack === "thrash") return;
  own.way = swung(lyingOf(foe), own.swing);
  own.swing = 0;
}

/** Its tail comes down on the ground, and what still stands there runs together from both walls. */
const flood: Attack<Own> = {
  seconds: CRAWLS.flood.seconds, warn: CRAWL_WHEN.flood.slams, near: 5, weight: 4, may: (_, { own }) => own.calm >= FLOOD.every,
  step(w, foe, at, dt) {
    const { slams } = CRAWL_WHEN.flood;
    const { own } = foe;
    if (at < slams) face(foe, headingTo(foe, w.hero), dt, 0.05);
    if (at <= dt) {
      own.calm = 0;
      const { x0, x1, z0, z1, y } = own.basin!;
      const middle = (x0 + x1) / 2;
      const posts = postsIn(w, own.basin!);
      for (const side of [-1, 1]) {
        const wall = side < 0 ? x0 : x1;
        const rows = posts.filter(({ x }) => (x - middle) * side > 1).sort((a, b) => a.z - b.z);
        const lay = (from: number, to: number, far: number): void => {
          if (to - from < 0.3) return;
          layZone(w, foe, { x: wall - side * 0.6, y, z: (from + to) / 2 }, {
            kind: "leviathan-flood", hw: (to - from) / 2, hd: FLOOD.deep, turn: side < 0 ? Math.PI / 2 : -Math.PI / 2, warn: slams, lasts: far / FLOOD.fast, damage: FLOOD.damage, push: 4, tall: FLOOD.tall, vx: -side * FLOOD.fast, vz: 0,
          });
        };
        let from = z0;
        for (const post of rows) {
          lay(from, post.z - FLOOD.lee, Math.abs(wall - middle) - 1.9);
          // A bollard breaks it: behind one he keeps standing.
          lay(Math.max(from, post.z - FLOOD.lee), post.z + FLOOD.lee, Math.abs(wall - post.x) - 1.1);
          from = post.z + FLOOD.lee;
        }
        lay(from, z1, Math.abs(wall - middle) - 1.9);
      }
    }
    if (passes(at - dt, dt, slams)) {
      const { p } = spine(foe).at(LONG - 0.5);
      blow(w, foe, ahead(foe, p[2], p[0], 0));
    }
  },
};

const snaps: Attack<Own> = {
  seconds: CRAWLS.snaps.seconds, warn: CRAWL_WHEN.snaps.hits, far: SNAP.far + 0.9, weight: 1.1,
  step(w, foe, at, dt) {
    const { locks, hits } = CRAWL_WHEN.snaps;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.18);
    if (passes(at - dt, dt, locks)) {
      foe.own.aim = clamp(gapTo(w, foe) + 0.25, SNAP.near, SNAP.far);
      const [from, to] = [1.1, foe.own.aim + 0.45];
      layZone(w, foe, ahead(foe, (from + to) / 2), { kind: "leviathan-bite", hw: 0.85, hd: (to - from) / 2, turn: foe.heading, warn: hits - locks, lasts: 0.1, damage: 18, push: 7 });
    }
    if (passes(at - dt, dt, hits)) blow(w, foe, ahead(foe, foe.own.aim - 0.4));
  },
};

export const beached: BossPlan<Own> = {
  attacks: { thrash, flood, snaps }, keeps: PROWLS, pause: [1.05, 0.8], falters: 280, hide: 0.45, turns: 0,
  // At half of its bar it calls the water, whatever it did before.
  changes(w, foe) {
    w.events.push({ kind: "own", what: "leviathan-torn", x: foe.x, y: foe.y + 2, z: foe.z });
    [foe.own.last, foe.own.calm] = ["flood", 0];
    strikeUp(w, foe, "flood");
  },
};

/** Between its attacks it goes round him, always the way its nose points: a circle that it keeps, and never through a wall. */
function prowl(w: World, foe: Leviathan, dt: number): void {
  const { own } = foe;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, w.hero);
  // Far away it comes on, near by it turns off; in between it goes round.
  let way = to - foe.side * clamp(1.45 + (PROWLS - gap) * 0.22, 0.25, 2.4);
  const { basin } = own;
  if (basin) {
    // Off the walls in time: it turns as wide as it is long in front.
    const room = { x: foe.x + Math.sin(foe.heading) * 3.2, z: foe.z + Math.cos(foe.heading) * 3.2 };
    const [out, edge] = [[Math.max(0, basin.x0 + 2.4 - room.x) - Math.max(0, room.x - basin.x1 + 2.4), Math.max(0, basin.z0 + 2.4 - room.z) - Math.max(0, room.z - basin.z1 + 2.4)], 1.1] as const;
    if (out[0] || out[1]) way = Math.atan2(Math.sin(way) + out[0]! * edge, Math.cos(way) + out[1]! * edge);
    for (const post of postsIn(w, basin)) {
      const near_ = Math.hypot(post.x - room.x, post.z - room.z);
      if (near_ < 1.9) way = headingTo(foe, post) + (turnTo(headingTo(foe, post), foe.heading) < 0 ? -1.1 : 1.1);
    }
  }
  const off = turnTo(foe.heading, way);
  foe.heading += clamp(off, -TURNS * dt, TURNS * dt);
  const fast = paceIn(foe) * (Math.abs(off) > 1.6 ? 0.75 : 1);
  [foe.vx, foe.vz] = [Math.sin(foe.heading) * fast, Math.cos(foe.heading) * fast];
}

/** One step of it on the ground. */
export function crawl(w: World, foe: Leviathan, dt: number): void {
  const { own } = foe;
  crawlers.set(foe.id, foe);
  if (own.pours) {
    pourOn(foe, dt);
    fends(w, foe, dt);
    return;
  }
  // What it has moved since the last step.
  if (own.at) own.come += Math.hypot(foe.x - own.at.x, foe.z - own.at.z);
  own.at = { x: foe.x, y: foe.y, z: foe.z };
  settles(foe);
  remember(foe);
  own.calm += dt;
  const before = foe.heading;
  bossMind(w, foe, dt, beached);
  settles(foe);
  if (foe.attack === "thrash") own.swing = crawlOf(foe).swing;
  const free = foe.mood === "chase" && foe.attack === null && own.shows <= 0;
  if (free) {
    foe.heading = before;
    prowl(w, foe, dt);
    // Now and then it goes round the other way.
    if (own.last !== null && own.wait > 0.6 && own.wait - dt <= 0.6 && Math.floor(w.dream) % 3 === 0) foe.side = foe.side === 1 ? -1 : 1;
  }
  const wants = free ? clamp(turnTo(foe.heading, headingTo(foe, w.hero)), -1.45, 1.45) : 0;
  own.look = near(own.look, wants, free ? 0.14 : 0.07, dt);
  fends(w, foe, dt);
}

/** Seconds until it hurts: its rush, and then its tail. */
export function crawlDanger(foe: Leviathan): number | null {
  const { attack, at } = foe;
  if (attack === "thrash") return at < CRAWL_WHEN.thrash.goes ? CRAWL_WHEN.thrash.goes - at : at > CRAWL_WHEN.thrash.turns && at < CRAWL_WHEN.thrash.whips ? CRAWL_WHEN.thrash.whips - at : null;
  const plan = attack === null ? undefined : beached.attacks[attack];
  return plan && at < plan.warn ? plan.warn - at : null;
}
