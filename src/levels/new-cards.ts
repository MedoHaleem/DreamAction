import { HERO, lookOf, type Orders, type V3 } from "../arena/banisher";
import { type NewSpell, type SecondSpell, SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import { isBetween, kindOf } from "./bars";
import { type BlowName, deal } from "./blows";
import { carry, castRay, footing, isClear, pushOut, walk } from "./ground";
import { foesInReach } from "./hits";
import type { Double, Flung, MoonUp, NewCards, Runner, WalkerUp } from "./new-cards-state";
import { type Banisher, type Bolt, chance, clamp, flatGap, floorAt, type Foe, heal, inZone, isMark, passes, sees, type Spot, STEP, turnTo, type World, type Zone } from "./world";

/**
 * The second six cards, which can take the place of the first six: Sleepwalker, Moonstep, Golden Thread, Dreamcatcher, Leave the Light On, Counting Sheep.
 * `cast` in `cards.ts` asks `playNew` whether one has something to do; `moveNew` moves on whatever is at work, on his own time like the others.
 */

type Aim = Pick<Orders, "yaw" | "pitch" | "eye">;
const TALL = 1.75;
/** What a card can do, asleep or awakened. */
export const tuneOf = <Name extends NewSpell>(name: Name, up: boolean): (typeof SPELLS)[Name] | (typeof UPGRADED_SPELLS)[Name] => (up ? UPGRADED_SPELLS[name] : SPELLS[name]);
/** Lets picture and sound know what a card does. */
export const tell = (w: World, spell: NewSpell, what: CardHappening["what"], { x, y, z }: Spot, more: { radius?: number; id?: number } = {}): void =>
  void w.events.push({ kind: "card", spell, what, x, y, z, ...more });
export const find = (w: World, id: number): Foe | undefined => w.foes.find((foe) => foe.id === id);
export const breast = (foe: Foe): V3 => [foe.x, foe.y + kindOf(foe).tune.tall * 0.55, foe.z];

/** Something a new card does, for picture and sound. */
export interface CardHappening {
  kind: "card";
  spell: NewSpell;
  what: "burst" | "hurt" | "away" | "land" | "caught" | "hit" | "torn" | "shoved" | "pass" | "ram" | "asleep" | "jolt" | "ends";
  x: number;
  y: number;
  z: number;
  radius?: number;
  id?: number;
}

/** A blow to all who stand round a place. */
export function blast(w: World, at: Spot & { heading: number }, radius: number, name: BlowName, points: number, push: number): void {
  for (const { foe, way } of foesInReach(w, at, radius, { height: 4, heading: at.heading })) deal(w, foe, name, { points, way, push });
}

// ---------- Sleepwalker ----------

function createDouble(w: World, heading: number, health: number): Double {
  const { hero } = w;
  const at = { x: hero.x, y: hero.y, z: hero.z };
  const body: Banisher = {
    ...hero, ...at, was: { ...at }, steady: { ...hero.steady }, rounds: { ...hero.rounds }, yaw: heading, pitch: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, health, safe: 0, double: true,
    dodging: null, diving: null, leap: null, casting: null, reloading: 0, aiming: false, sprinting: false, bound: 0, snared: 0, tangled: 0, draped: 0, shaken: 0, blurred: 0, pinned: null,
  };
  // It steps out of him, as far as there is ground.
  walk(w, body, (Math.sin(heading) * 0.8) / STEP, (Math.cos(heading) * 0.8) / STEP, HERO.radius, TALL, STEP);
  return { body, ended: null, burnt: [] };
}

/** Whoever is in the middle of an attack goes through with it, also against a double that is no longer there. */
const isBusy = (foe: Foe): boolean => foe.attack !== null || foe.mood === "windup" || foe.mood === "lunge";

/** Whom a nightmare takes for the banisher just now: a golden double, or null when it knows him. */
export function fooledBy(w: World, foe: Foe): Banisher | null {
  const { walker } = w;
  if (isBusy(foe) && (!foe.fooled || (foe.fooled.ended ?? 0) < 3)) return foe.fooled?.body ?? null;
  if (foe.fooled) foe.fooled = null;
  if (!walker || w.meet || isBetween(foe) || walker.awake.includes(foe.id)) return null;
  if (kindOf(foe).boss && walker.t >= SPELLS.walker.boss) return null;
  let least: number = SPELLS.walker.draws;
  for (const double of walker.doubles) {
    const far = flatGap(foe, double.body);
    if (double.ended !== null || far > least || Math.abs(double.body.y - foe.y) > 5) continue;
    [least, foe.fooled] = [far, double];
  }
  return foe.fooled?.body ?? null;
}

/** Whether something thrown has met a double. It takes the harm, and the bolt ends there. */
export function meetsDouble(w: World, bolt: Bolt): boolean {
  if (!w.walker || isMark(bolt)) return false;
  for (const { body, ended } of w.walker.doubles) {
    if (ended !== null || Math.hypot(bolt.x - body.x, bolt.y - clamp(bolt.y, body.y + 0.3, body.y + 1.65), bolt.z - body.z) >= bolt.r + 0.3) continue;
    body.health -= bolt.damage;
    tell(w, "walker", "hurt", { x: bolt.x, y: bolt.y, z: bolt.z });
    return true;
  }
  return false;
}

function moveWalker(w: World, walker: WalkerUp): void {
  const { hero } = w;
  const tune = tuneOf("walker", walker.upgraded === true);
  // Whoever stands beside him as he shoots knows which of them is real.
  if (w.fired > walker.fired && !walker.upgraded) {
    for (const { foe } of foesInReach(w, hero, SPELLS.walker.wakes, { height: 3 })) {
      if (!walker.awake.includes(foe.id)) walker.awake.push(foe.id);
      foe.fooled = null;
    }
  }
  walker.fired = w.fired;
  walker.t += STEP;
  for (const double of walker.doubles) {
    const { body } = double;
    if (double.ended !== null) {
      double.ended += STEP;
      continue;
    }
    body.was = { x: body.x, y: body.y, z: body.z };
    body.safe = Math.max(0, body.safe - STEP);
    carry(w, body);
    const speed = walker.t < 0.3 ? 0 : tune.speed;
    const from = { x: body.x, z: body.z };
    walk(w, body, Math.sin(body.yaw) * speed, Math.cos(body.yaw) * speed, HERO.radius, TALL, STEP);
    [body.vx, body.vz] = [(body.x - from.x) / STEP, (body.z - from.z) / STEP];
    for (const zone of w.zones) {
      if (zone.t < zone.warn || zone.damage <= 0 || double.burnt.includes(zone.id) || !inZone(zone, body, 0.15)) continue;
      double.burnt.push(zone.id);
      body.health -= zone.damage;
    }
    if (body.health > 0 && walker.t < walker.lasts) continue;
    double.ended = 0;
    tell(w, "walker", "burst", body, { radius: tune.radius });
    blast(w, { x: body.x, y: body.y, z: body.z, heading: body.yaw }, tune.radius, "double", tune.damage, tune.push);
  }
  if (walker.doubles.every(({ ended }) => ended !== null && ended >= 0.8)) w.walker = null;
}

// ---------- Moonstep ----------

/** How far he can step from a place: over ground that he could also walk, past nothing that stands in the way, and into no wall. */
function stepsTo(w: World, from: Spot, heading: number, dist: number): Spot | null {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const n = Math.max(1, Math.ceil(dist / 0.25));
  let at = { x: from.x, y: from.y, z: from.z };
  let best: Spot | null = null;
  for (let i = 1; i <= n; i++) {
    const go = (dist * i) / n;
    const next = { x: from.x + sin * go, y: at.y, z: from.z + cos * go };
    const under = footing(w, next, 0.6);
    if (!under || under.y < at.y - 0.6) break;
    next.y = under.y;
    // Also what one can see through holds him: a gate of bars is still a gate.
    const far = Math.hypot(next.x - at.x, next.z - at.z) || 1;
    if ([0.7, 1.2, 1.7].some((up) => castRay(w, [at.x, at.y + up, at.z], [(next.x - at.x) / far, 0, (next.z - at.z) / far], far, { solid: true, floors: false }).what)) break;
    at = next;
    if (!pushOut(w, { ...at }, HERO.radius, TALL)) best = at;
  }
  return best;
}
export const MOON_LEAST = 1.6;

/** Where a Moonstep would take him, or null when there is no place for it. */
export function moonSpot(w: World, { yaw, pitch, eye }: Aim, reach: number): Spot | null {
  const { hero } = w;
  const way = lookOf(yaw, pitch);
  const seen = castRay(w, eye, way, 60).far;
  const ahead = (eye[0] + way[0] * seen - hero.x) * Math.sin(yaw) + (eye[2] + way[2] * seen - hero.z) * Math.cos(yaw);
  const spot = stepsTo(w, hero, yaw, clamp(ahead, 3, reach));
  return spot && flatGap(spot, hero) >= MOON_LEAST ? spot : null;
}
/** The way back through the Full Moon, or null once something has come between. */
function wayBack(w: World, moon: MoonUp): Spot | null {
  const far = flatGap(w.hero, moon);
  if (far < 0.5 || far > UPGRADED_SPELLS.moon.reach * 1.5) return null;
  const spot = stepsTo(w, w.hero, Math.atan2(moon.x - w.hero.x, moon.z - w.hero.z), far);
  return spot && flatGap(spot, moon) < 0.7 && Math.abs(spot.y - moon.y) < 1 ? spot : null;
}
function goThrough(w: World, to: Spot, up: boolean): void {
  const { hero } = w;
  const { damage, push, wide } = tuneOf("moon", up);
  const from = { x: hero.x, y: hero.y, z: hero.z };
  const long = flatGap(from, to) || 1;
  const [dx, dz] = [(to.x - from.x) / long, (to.z - from.z) / long];
  for (const { foe } of foesInReach(w, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 }, long / 2 + wide, { height: 3 })) {
    const [x, z] = [foe.x - from.x, foe.z - from.z];
    const aside = x * dz - z * dx;
    if (Math.abs(aside) > wide + kindOf(foe).tune.radius) continue;
    const side = Math.sign(aside) || 1;
    deal(w, foe, "moon", { points: damage, way: [dz * side, 0, -dx * side], push });
  }
  if (hero.snared > 0 || hero.draped > 0 || hero.pinned) w.events.push({ kind: "freed" });
  Object.assign(hero, { snared: 0, draped: 0, pinned: null, kx: 0, kz: 0, vx: 0, vz: 0, vy: 0, on: null, diving: null, sprinting: false });
  hero.leap = { over: { from, to, high: 0 }, t: 0, lasts: SPELLS.moon.goes };
}
function moveMoon(w: World, moon: MoonUp): void {
  const { hero } = w;
  if (!moon.landed && hero.leap === null) {
    moon.landed = true;
    [hero.vx, hero.vz, hero.safe] = [0, 0, Math.max(hero.safe, 0.25)];
    const { radius, burst, push } = UPGRADED_SPELLS.moon;
    tell(w, "moon", "land", hero, moon.upgraded ? { radius } : {});
    if (moon.upgraded) blast(w, { x: hero.x, y: hero.y, z: hero.z, heading: hero.yaw }, radius, "moon", burst, push);
  }
  if ((moon.t += STEP) >= moon.lasts) w.moon = null;
}

// ---------- Golden Thread ----------

function threaded(w: World, yaw: number, reach: number, most: number): Foe[] {
  const { hero } = w;
  const off = (foe: Foe): number => Math.abs(turnTo(yaw, Math.atan2(foe.x - hero.x, foe.z - hero.z))) * 4 + flatGap(foe, hero);
  return [...foesInReach(w, hero, reach, { height: 5, includeRadius: false })].map(({ foe }) => foe).filter((foe) => !isBetween(foe) && sees(w, hero, foe))
    .sort((a, b) => off(a) - off(b)).slice(0, most);
}
function moveThread(w: World, thread: NonNullable<NewCards["thread"]>): void {
  const { share, boss } = tuneOf("thread", thread.upgraded === true);
  const { jolt } = UPGRADED_SPELLS.thread;
  const [owed, fallen] = [thread.owed, thread.fallen];
  [thread.owed, thread.fallen] = [[], []];
  const others = (but: number): Foe[] => thread.ids.filter((id) => id !== but).flatMap((id) => find(w, id) ?? []);
  for (const { from, points } of owed) for (const foe of others(from)) deal(w, foe, "sewn", { points: points * (kindOf(foe).boss ? boss : share) });
  if (thread.upgraded) {
    for (const id of fallen) {
      for (const foe of others(id)) {
        tell(w, "thread", "jolt", { x: foe.x, y: foe.y + 1, z: foe.z }, { id: foe.id });
        deal(w, foe, "jolt", { points: jolt * (kindOf(foe).boss ? boss : 1) });
      }
    }
  }
  thread.ids = thread.ids.filter((id) => find(w, id));
  // Whoever fell in this very step still has something to give to the others.
  if ((thread.t += STEP) < thread.lasts && (thread.ids.length > 1 || thread.fallen.length > 0)) return;
  tell(w, "thread", "ends", w.hero);
  w.thread = null;
}

// ---------- Dreamcatcher ----------

/** How far before him the web hangs, and how high it reaches. */
export const WEB = { ahead: 1.3, high: 2.6 } as const;

function flingBack(w: World, from: Spot, by: number, away: V3, speed: number, damage: number): void {
  const foe = find(w, by);
  const to = foe ? breast(foe) : [from.x + away[0] * 10, from.y + away[1] * 10, from.z + away[2] * 10] as const;
  const way = [to[0] - from.x, to[1] - from.y, to[2] - from.z] as const;
  const k = Math.max(16, speed * 1.2) / (Math.hypot(...way) || 1);
  const flung: Flung = { id: w.ids++, x: from.x, y: from.y, z: from.z, was: { x: from.x, y: from.y, z: from.z }, vx: way[0] * k, vy: way[1] * k, vz: way[2] * k, t: 0, damage, to: foe?.id ?? -1 };
  w.flung.push(flung);
  tell(w, "catcher", "caught", from);
}
function moveCatcher(w: World, catcher: NonNullable<NewCards["catcher"]>): void {
  const { hero } = w;
  const tune = tuneOf("catcher", catcher.upgraded === true);
  Object.assign(catcher, { x: hero.x, y: hero.y, z: hero.z, heading: hero.yaw });
  const [sin, cos] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const seen = ({ x, z }: { x: number; z: number }): { ahead: number; aside: number } => ({ ahead: (x - hero.x) * sin + (z - hero.z) * cos, aside: (x - hero.x) * cos - (z - hero.z) * sin });
  const catches = (bolt: Bolt): boolean => {
    if (catcher.left <= 0 || isMark(bolt) || bolt.y < hero.y - 0.4 || bolt.y > hero.y + WEB.high + bolt.r) return false;
    const { ahead, aside } = seen(bolt);
    // Whatever flies faster than the web is deep would slip past between two steps: it is caught as it is about to.
    const comes = -(bolt.vx * sin + bolt.vz * cos);
    return comes > 0 && ahead > 0 && ahead < WEB.ahead + bolt.r + comes * STEP && Math.abs(aside) < catcher.wide / 2 + bolt.r;
  };
  w.bolts = w.bolts.filter((bolt) => {
    if (!catches(bolt)) return true;
    catcher.left--;
    const speed = Math.hypot(bolt.vx, bolt.vy, bolt.vz) || 1;
    flingBack(w, bolt, bolt.by, [-bolt.vx / speed, -bolt.vy / speed, -bolt.vz / speed], speed, tune.damage);
    return false;
  });
  const isRing = (zone: Zone): boolean => {
    if (catcher.left <= 0 || !zone.grows || zone.inner === undefined || zone.r === undefined || zone.damage <= 0 || zone.t < zone.warn || Math.abs(zone.y - hero.y) > 2) return false;
    const far = flatGap(zone, hero);
    return zone.r > far - WEB.ahead - zone.grows * STEP && zone.inner < far && Math.abs(turnTo(hero.yaw, Math.atan2(zone.x - hero.x, zone.z - hero.z))) < 1;
  };
  w.zones = w.zones.filter((zone) => {
    if (!isRing(zone)) return true;
    catcher.left--;
    flingBack(w, { x: hero.x + sin * WEB.ahead, y: hero.y + 1, z: hero.z + cos * WEB.ahead }, zone.by, [sin, 0, cos], 0, tune.damage);
    return false;
  });
  if (catcher.upgraded) {
    const { shoves, shovePush, shoveEvery } = UPGRADED_SPELLS.catcher;
    for (const { foe } of foesInReach(w, hero, WEB.ahead + 0.5, { height: 2.5 })) {
      const { ahead, aside } = seen(foe);
      if (ahead < 0.2 || Math.abs(aside) > catcher.wide / 2 || catcher.t - (catcher.shoved[foe.id] ?? -9) < shoveEvery) continue;
      catcher.shoved[foe.id] = catcher.t;
      tell(w, "catcher", "shoved", { x: foe.x, y: foe.y + 1, z: foe.z }, { id: foe.id });
      deal(w, foe, "web", { points: shoves, way: [sin, 0, cos], push: shovePush });
    }
  }
  const torn = catcher.left <= 0;
  if ((catcher.t += STEP) < catcher.lasts && !torn) return;
  tell(w, "catcher", torn ? "torn" : "ends", { x: hero.x + sin * WEB.ahead, y: hero.y + 1.3, z: hero.z + cos * WEB.ahead });
  w.catcher = null;
}
function moveFlung(w: World, one: Flung): boolean {
  one.was = { x: one.x, y: one.y, z: one.z };
  one.t += STEP;
  const speed = Math.hypot(one.vx, one.vy, one.vz) || 1;
  const prey = find(w, one.to);
  if (prey) {
    const [x, y, z] = breast(prey);
    const way = [x - one.x, y - one.y, z - one.z] as const;
    const k = speed / (Math.hypot(...way) || 1);
    [one.vx, one.vy, one.vz] = [way[0] * k, way[1] * k, way[2] * k];
  }
  const way: V3 = [one.vx / speed, one.vy / speed, one.vz / speed];
  const go = speed * STEP;
  const { far, what } = castRay(w, [one.x, one.y, one.z], way, go);
  for (const { foe } of foesInReach(w, one, go + 0.4)) {
    const { tune, volumes } = kindOf(foe);
    const [bx, by, bz] = breast(foe);
    // What is no upright figure is met where its balls are; whom it is after, also at the breast.
    const balls = volumes?.(foe, w) ?? [{ x: foe.x, y: clamp(one.y, foe.y + 0.2, foe.y + tune.tall), z: foe.z, r: tune.radius }];
    const met = (foe === prey && Math.hypot(bx - one.x, by - one.y, bz - one.z) < tune.radius + 0.4 + go) || balls.some((ball) => Math.hypot(ball.x - one.x, ball.y - one.y, ball.z - one.z) < ball.r + 0.3 + go);
    if (!met) continue;
    tell(w, "catcher", "hit", one, { id: foe.id });
    deal(w, foe, "flung", { points: one.damage, way, push: 4 });
    return false;
  }
  if (what && far < go) {
    tell(w, "catcher", "hit", one);
    return false;
  }
  [one.x, one.y, one.z] = [one.x + one.vx * STEP, one.y + one.vy * STEP, one.z + one.vz * STEP];
  return one.t < 3;
}

// ---------- Leave the Light On ----------

/** How high the light burns, and how high above its foot the beam looks for nightmares. */
export const LAMP = { high: 2.75, looks: 1.5 } as const;

function moveLamp(w: World, lamp: NonNullable<NewCards["lamp"]>): void {
  const tune = tuneOf("lamp", lamp.upgraded === true);
  const lit = lamp.t >= SPELLS.lamp.grows && lamp.t < lamp.lasts - 0.4;
  const step = ((Math.PI * 2) / tune.round) * STEP;
  if (lit) {
    for (const { foe, far, way } of foesInReach(w, lamp, lamp.reach, { height: 4 })) {
      const at = Math.atan2(way[0], way[2]);
      const met = far < 0.6 || Array.from({ length: lamp.beams }, (_, i) => lamp.turn + (i * Math.PI * 2) / lamp.beams).some((beam) => {
        const off = turnTo(beam, at);
        return off > 0 && off <= step;
      });
      if (!met || lamp.t - (lamp.touched[foe.id] ?? -9) < (tune.round / lamp.beams) * 0.6 || !isClear(w, [lamp.x, lamp.y + LAMP.looks, lamp.z], breast(foe))) continue;
      lamp.touched[foe.id] = lamp.t;
      foe.lit = w.time + SPELLS.lamp.opens;
      const [x, y, z] = breast(foe);
      tell(w, "lamp", "pass", { x, y, z }, { id: foe.id });
      deal(w, foe, "light", { points: tune.damage, way });
    }
    if (lamp.upgraded && flatGap(w.hero, lamp) <= UPGRADED_SPELLS.lamp.warms && Math.abs(w.hero.y - lamp.y) < 2.5) heal(w, UPGRADED_SPELLS.lamp.heals * STEP);
    lamp.turn += step;
  }
  if (passes(lamp.t, STEP, lamp.lasts - 0.4)) tell(w, "lamp", "ends", lamp);
  if ((lamp.t += STEP) >= lamp.lasts) w.lamp = null;
}

// ---------- Counting Sheep ----------

function herdOf(up: boolean, wide: number): Runner[] {
  const { count, spread, every } = tuneOf("sheep", up);
  const herd: Runner[] = Array.from({ length: count }, (_, i) => ({ after: (up ? 0.3 : 0) + i * every, far: 0, aside: [0, 1, -1][i % 3]! * spread * (wide / 2), ram: false, hit: [] }));
  return up ? [{ after: 0, far: 0, aside: 0, ram: true, hit: [] }, ...herd] : herd;
}
function moveSheep(w: World, sheep: NonNullable<NewCards["sheep"]>): void {
  const tune = tuneOf("sheep", sheep.upgraded === true);
  const { ram: ramDamage, ramPush, ramWide } = UPGRADED_SPELLS.sheep;
  const [sin, cos] = [Math.sin(sheep.heading), Math.cos(sheep.heading)];
  sheep.t += STEP;
  for (const one of sheep.herd) {
    if (sheep.t < one.after || one.far >= sheep.long) continue;
    const was = one.far;
    one.far = Math.min(sheep.long, was + tune.speed * STEP);
    const at = { x: sheep.x + sin * one.far + cos * one.aside, y: sheep.y, z: sheep.z + cos * one.far - sin * one.aside };
    for (const { foe } of foesInReach(w, at, one.ram ? ramWide : 0.75, { height: 4 })) {
      if (one.hit.includes(foe.id) || (foe.x - sheep.x) * sin + (foe.z - sheep.z) * cos < 0) continue;
      one.hit.push(foe.id);
      if (!isClear(w, [sheep.x, sheep.y + 1.2, sheep.z], breast(foe))) continue;
      const [x, y, z] = breast(foe);
      tell(w, "sheep", one.ram ? "ram" : "hit", { x, y, z }, { id: foe.id });
      const { ended } = deal(w, foe, "wool", { points: one.ram ? ramDamage : tune.damage, way: [sin, 0, cos], push: one.ram ? ramPush : tune.push });
      if (ended || one.ram || kindOf(foe).boss) continue;
      const count = (sheep.counts[foe.id] = (sheep.counts[foe.id] ?? 0) + 1);
      // Who does not reel does not nod off either.
      if (count < tune.sleepsAt || foe.asleep || foe.mood !== "stagger") continue;
      foe.asleep = tune.sleeps;
      tell(w, "sheep", "asleep", { x: foe.x, y: foe.y + kindOf(foe).tune.tall, z: foe.z }, { id: foe.id });
    }
  }
  if (sheep.t >= sheep.lasts) w.sheep = null;
}
/** A sleeper does nothing but breathe. The answer says whether it still sleeps. */
export function sleepsOn(foe: Foe, dt: number): boolean {
  if (!foe.asleep) return false;
  foe.asleep = Math.max(0, foe.asleep - dt);
  [foe.vx, foe.vz, foe.vy] = [0, 0, foe.on ? foe.vy : 0];
  // Its picture stays in the middle of the stagger, where it hangs lowest.
  foe.t = Math.min(foe.t, kindOf(foe).tune.stagger * 0.45);
  return foe.asleep > 0;
}

// ---------- All six ----------

/** Plays one of them. False when it has nothing to do; "free" when it costs nothing this time. */
export function playNew(w: World, spell: SecondSpell, orders: Orders, lands: () => Spot): boolean | "free" {
  const { hero } = w;
  const up = w.upgrades.has(spell);
  const own = { t: 0, x: hero.x, y: hero.y, z: hero.z, heading: orders.yaw, upgraded: up };
  switch (spell) {
    case "walker": {
      const { lasts, health } = tuneOf("walker", up);
      const ways = up ? [UPGRADED_SPELLS.walker.apart, -UPGRADED_SPELLS.walker.apart] : [0];
      w.walker = { ...own, lasts, doubles: ways.map((aside) => createDouble(w, orders.yaw + aside, health)), awake: [], fired: w.fired };
      return true;
    }
    case "moon": {
      if (!hero.on) return false;
      const back = w.moon?.open ? wayBack(w, w.moon) : null;
      if (w.moon && !back) return false;
      const to = back ?? moonSpot(w, orders, tuneOf("moon", up).reach);
      if (!to) return false;
      goThrough(w, to, up);
      w.moon = { ...own, to, landed: false, open: up && !back, lasts: up && !back ? UPGRADED_SPELLS.moon.lasts : SPELLS.moon.lasts };
      return back ? "free" : true;
    }
    case "thread": {
      const { reach, most, lasts } = tuneOf("thread", up);
      const foes = threaded(w, orders.yaw, reach, most);
      if (foes.length < 2) return false;
      w.thread = { ...own, lasts, ids: foes.map(({ id }) => id), owed: [], fallen: [] };
      return true;
    }
    case "catcher": {
      const { lasts, wide, most } = tuneOf("catcher", up);
      w.catcher = { ...own, lasts, wide, left: most, shoved: {} };
      return true;
    }
    case "lamp": {
      const { lasts, reach, beams } = tuneOf("lamp", up);
      const at = lands();
      w.lamp = { ...own, ...at, lasts, reach, beams, turn: orders.yaw + chance(w) * 0.5, touched: {} };
      return true;
    }
    case "sheep": {
      const { long, wide, speed } = tuneOf("sheep", up);
      const way: V3 = [Math.sin(orders.yaw), 0, Math.cos(orders.yaw)];
      const room = castRay(w, [hero.x, hero.y + 1.1, hero.z], way, long, { floors: false }).far;
      const herd = herdOf(up, wide);
      w.sheep = { ...own, long: Math.max(1, room), wide, herd, counts: {}, lasts: herd.at(-1)!.after + long / speed + 0.5 };
      return true;
    }
  }
}

export function moveNew(w: World): void {
  if (w.walker) moveWalker(w, w.walker);
  if (w.moon) moveMoon(w, w.moon);
  if (w.thread) moveThread(w, w.thread);
  if (w.catcher) moveCatcher(w, w.catcher);
  if (w.flung.length > 0) w.flung = w.flung.filter((one) => moveFlung(w, one));
  if (w.lamp) moveLamp(w, w.lamp);
  if (w.sheep) moveSheep(w, w.sheep);
}
/** Where the ground is under a sheep of the herd. */
export const runnerAt = (w: World, sheep: NonNullable<NewCards["sheep"]>, { far, aside }: Runner): Spot => {
  const [sin, cos] = [Math.sin(sheep.heading), Math.cos(sheep.heading)];
  const at = { x: sheep.x + sin * far + cos * aside, y: sheep.y, z: sheep.z + cos * far - sin * aside };
  return { ...at, y: floorAt(w, at, 1.5) };
};
