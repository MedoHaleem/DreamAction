import { HERO, type Orders } from "../arena/banisher";
import { SPELLS, type ThirdSpell, UPGRADED_SPELLS } from "../arena/cards";
import { WEAPON_NAMES, weaponStats } from "../arena/weapons";
import { kindOf } from "./bars";
import { deal } from "./blows";
import { daze } from "./boss";
import { carry, castRay, footing, into, outOf, poseOf, pushOut } from "./ground";
import { foesInReach } from "./hits";
import { blast, breast, find, tell, tuneOf } from "./new-cards";
import type { CranesUp, Footstep, KiteUp, Lifted, MilkUp, MinutesUp, MusicboxUp, WishUp } from "./third-cards-state";
import { flatGap, floorAt, type Foe, moodOf, passes, sees, smooth, type Spot, STEP, type World } from "./world";

/**
 * The third card on every key: Five More Minutes, Paper Cranes, Make a Wish, The Kite, Warm Milk, Music Box.
 * They are played and moved on as those in `new-cards.ts` are.
 */

const TAU = Math.PI * 2;
const TALL = 1.75;

// ---------- Five More Minutes ----------

/** Seconds between two footsteps, and the least that is worth going back. */
const EVERY = 0.1;
const LEAST = 0.5;

const placed = (w: World, step: Footstep): Spot => (step.mover === undefined ? { x: step.x, y: step.y, z: step.z } : outOf(poseOf(w, step.mover), step));

/** Remembers where he stands. Only a place that he stood on counts: nobody goes back into the air. */
function remember(w: World): void {
  const { hero, footsteps } = w;
  if (!w.hand.includes("minutes")) {
    if (footsteps.length > 0) w.footsteps = [];
    return;
  }
  while (footsteps.length > 0 && w.time - footsteps[0]!.at > UPGRADED_SPELLS.minutes.back + 0.5) footsteps.shift();
  if (!hero.on || hero.leap || w.time - (footsteps.at(-1)?.at ?? -9) < EVERY - 1e-6) return;
  const { mover } = hero.on;
  const at = mover === undefined ? { x: hero.x, y: hero.y, z: hero.z } : into(poseOf(w, mover), hero);
  footsteps.push({ ...at, at: w.time, health: hero.health, ...(mover !== undefined && { mover }) });
}

/** The way back over his own footsteps, as far as nothing has closed behind him since and there is still ground at its end. */
export function wayBackTo(w: World, seconds: number): { path: Spot[]; health: number } | null {
  const { hero } = w;
  const path: Spot[] = [{ x: hero.x, y: hero.y, z: hero.z }];
  let best: { path: Spot[]; health: number } | null = null;
  for (let i = w.footsteps.length; i-- > 0; ) {
    const step = w.footsteps[i]!;
    const age = w.time - step.at;
    if (age > seconds + EVERY / 2) break;
    const [from, at] = [path.at(-1)!, placed(w, step)];
    const way = [at.x - from.x, at.y - from.y, at.z - from.z] as const;
    const far = Math.hypot(...way);
    if (far > 1e-3 && [0.7, 1.2, 1.7].some((up) => castRay(w, [from.x, from.y + up, from.z], [way[0] / far, way[1] / far, way[2] / far], far, { solid: true, floors: false }).what)) break;
    path.push(at);
    const under = footing(w, at, 0.6);
    if (age < LEAST || !under || under.y < at.y - 0.6 || pushOut(w, { ...at }, HERO.radius, TALL)) continue;
    best = { path: [...path], health: step.health };
  }
  return best;
}
function moveMinutes(w: World, minutes: MinutesUp): void {
  const { hero } = w;
  const { goes, burstAt, burst, radius, push } = UPGRADED_SPELLS.minutes;
  minutes.t += STEP;
  if (minutes.upgraded && passes(minutes.t - STEP, STEP, burstAt)) {
    tell(w, "minutes", "burst", minutes, { radius });
    blast(w, minutes, radius, "bell", burst, push);
  }
  if (!minutes.landed) {
    if (hero.leap) {
      // He goes the way he came, and not straight there.
      const at = smooth(0, goes, minutes.t) * (minutes.path.length - 1);
      const [a, b] = [minutes.path[Math.floor(at)]!, minutes.path[Math.ceil(at)]!];
      const k = at % 1;
      [hero.x, hero.y, hero.z] = [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k];
    } else {
      minutes.landed = true;
      [hero.vx, hero.vz, hero.safe] = [0, 0, Math.max(hero.safe, 0.4)];
      hero.health = Math.max(hero.health, minutes.health);
      if (minutes.upgraded) {
        for (const name of WEAPON_NAMES) hero.rounds[name] = weaponStats(name, w.upgrades.has(name)).shots;
        [hero.shots, hero.reloading] = [hero.rounds[hero.weapon], 0];
        w.events.push({ kind: "loaded" });
      }
      // What he has gone back over is gone: a second one does not take him there again.
      w.footsteps = [];
      tell(w, "minutes", "land", hero);
    }
  }
  if (minutes.t >= minutes.lasts) {
    tell(w, "minutes", "ends", hero);
    w.minutes = null;
  }
}

// ---------- Paper Cranes ----------

/** How they circle him: metres from him, how high, and radians a second. */
export const RING = { r: 1.5, high: 1, turns: 1.5, wide: 2.25 } as const;
/** Where one of them belongs while it is with him: low, so that he sees over them. Of a thousand, every second one circles further out and the other way. */
export function perch(w: World, t: number, i: number, of: number, two: boolean): Spot {
  const [r, way] = two && i % 2 ? [RING.wide, -0.8] : [RING.r, 1];
  const a = (i / of) * TAU + t * RING.turns * way;
  return { x: w.hero.x + Math.sin(a) * r, y: w.hero.y + RING.high + Math.sin(t * 2.1 + i * 1.9) * 0.25, z: w.hero.z + Math.cos(a) * r };
}
function moveCranes(w: World, cranes: CranesUp): void {
  const { hero } = w;
  const { near, damage, push, speed, again } = tuneOf("cranes", cranes.upgraded === true);
  cranes.t += STEP;
  Object.assign(cranes, { x: hero.x, y: hero.y, z: hero.z });
  const leaves = cranes.t >= cranes.lasts;
  const hunted = new Set(cranes.flock.flatMap(({ does, to }) => (does === "dives" ? [to] : [])));
  /** Those near him, the nearest first, whom none is after and none has just struck. */
  const prey = leaves ? [] : [...foesInReach(w, hero, near, { height: 4 })].filter(({ foe }) => !hunted.has(foe.id) && cranes.t - (cranes.struck[foe.id] ?? -9) >= again && sees(w, hero, foe)).sort((a, b) => a.far - b.far);
  for (const [i, crane] of cranes.flock.entries()) {
    if (crane.does === "gone") continue;
    crane.was = { x: crane.x, y: crane.y, z: crane.z };
    crane.t += STEP;
    const home = perch(w, cranes.t, i, cranes.flock.length, cranes.upgraded === true);
    const flies = (x: number, y: number, z: number, fast: number): boolean => {
      const far = Math.hypot(x - crane.x, y - crane.y, z - crane.z);
      const k = far > 1e-6 ? Math.min(1, (fast * STEP) / far) : 1;
      [crane.x, crane.y, crane.z] = [crane.x + (x - crane.x) * k, crane.y + (y - crane.y) * k, crane.z + (z - crane.z) * k];
      return k >= 1;
    };
    if (crane.does === "rings") {
      const next = prey.length > 0 && crane.t > 0.25 ? prey.shift()! : null;
      if (next) Object.assign(crane, { does: "dives", t: 0, to: next.foe.id, left: crane.left - 1 });
      else if (leaves) crane.does = "gone";
      else [crane.x, crane.y, crane.z] = [home.x, home.y, home.z];
      continue;
    }
    if (crane.does === "returns") {
      if (flies(home.x, home.y, home.z, speed * 0.75)) Object.assign(crane, { does: "rings", t: 0 });
      continue;
    }
    const foe = find(w, crane.to);
    const [x, y, z] = foe ? breast(foe) : [home.x, home.y, home.z];
    const met = foe && crane.t < 1.5 ? flies(x, y, z, speed) : false;
    if (foe && !met && crane.t < 1.5) continue;
    if (foe && met) {
      cranes.struck[foe.id] = cranes.t;
      tell(w, "cranes", "hit", { x, y, z }, { id: foe.id });
      const far = flatGap(foe, hero) || 1;
      deal(w, foe, "crane", { points: damage, way: [(foe.x - hero.x) / far, 0, (foe.z - hero.z) / far], push });
    } else {
      // It fell before it was struck: the crane has not spent itself.
      crane.left++;
    }
    Object.assign(crane, { t: 0, does: crane.left > 0 && !leaves ? "returns" : "gone" });
  }
  if (cranes.flock.some(({ does }) => does !== "gone")) return;
  tell(w, "cranes", "ends", hero);
  w.cranes = null;
}

// ---------- Make a Wish ----------

function starFalls(w: World, at: Spot & { heading: number }, up: boolean): void {
  const { damage, edge, radius, under, push } = tuneOf("wish", up);
  tell(w, "wish", "land", at, { radius });
  const near = [...foesInReach(w, at, radius, { height: 5, heading: at.heading })].sort((a, b) => a.far - b.far);
  for (const [i, { foe, far, way }] of near.entries()) deal(w, foe, "star", { points: i === 0 && far <= under + kindOf(foe).tune.radius ? damage : edge, way, push });
}
function moveWish(w: World, wish: WishUp): void {
  const { falls, stills } = SPELLS.wish;
  const { small, smallRadius, smallEvery, smallReach, smallPush } = UPGRADED_SPELLS.wish;
  const foe = find(w, wish.to);
  // For a moment it stands still, and a quick one gets away. Three Wishes goes on after whom it is meant for.
  if (!wish.landed && foe && (wish.upgraded || wish.t < falls - stills)) [wish.x, wish.y, wish.z] = [foe.x, floorAt(w, foe, 1), foe.z];
  wish.t += STEP;
  if (!wish.landed && wish.t >= falls) {
    wish.landed = true;
    starFalls(w, wish, wish.upgraded === true);
    if (wish.upgraded) {
      const near = [...foesInReach(w, wish, smallReach, { height: 5 })].sort((a, b) => a.far - b.far);
      wish.small = [0, 1].map((i) => {
        const to = near[i]?.foe ?? near[0]?.foe;
        return { x: (to ?? wish).x, y: to ? floorAt(w, to, 1) : wish.y, z: (to ?? wish).z, at: falls + (i + 1) * smallEvery };
      });
    }
  }
  for (const one of wish.small) {
    if (!passes(wish.t - STEP, STEP, one.at)) continue;
    tell(w, "wish", "burst", one, { radius: smallRadius });
    blast(w, { ...one, heading: wish.heading }, smallRadius, "star", small, smallPush);
  }
  if (wish.t >= wish.lasts) w.wish = null;
}

// ---------- The Kite ----------

/** Whether it hangs in the air and can do nothing. */
export const hangs = (w: World, foe: Foe): boolean => w.kite !== null && w.kite.held.some(({ id }) => id === foe.id);

/** Holds one of them, if there is room above it. A boss, and whoever is grown to its place, only reels. */
function hook(w: World, foe: Foe): Lifted | null {
  const { tune, boss } = kindOf(foe);
  const { high, room } = SPELLS.kite;
  const free = castRay(w, [foe.x, foe.y + tune.tall, foe.z], [0, 1, 0], high + 0.2).far - 0.2;
  if (boss || tune.rooted || free < room) return null;
  deal(w, foe, "kite", { points: 0 });
  return { id: foe.id, base: { x: foe.x, y: foe.y, z: foe.z, vy: 0, on: foe.on }, high: Math.min(high, free) };
}
const strikesDown = (w: World, foe: Foe, points: number): void => {
  if (kindOf(foe).boss) daze(w, foe, SPELLS.kite.dazes);
  deal(w, foe, "kite", { points });
};
function moveKite(w: World, kite: KiteUp): void {
  const { rises, holds, drops, damage } = SPELLS.kite;
  kite.t += STEP;
  const falls = rises + holds;
  const up = smooth(0, rises, kite.t) * (1 - Math.max(0, (kite.t - falls) / drops) ** 2);
  kite.held = kite.held.filter(({ id }) => find(w, id));
  for (const { id, base, high } of kite.held) {
    const foe = find(w, id)!;
    foe.was = { x: foe.x, y: foe.y, z: foe.z };
    carry(w, base);
    Object.assign(foe, { x: base.x, y: base.y + high * Math.max(0, up), z: base.z, on: null, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, lost: 0, pace: { ahead: 0, left: 0 } });
    foe.lit = Math.max(foe.lit ?? 0, w.time + STEP * 2);
    if (foe.mood === "stagger") foe.t = Math.min(foe.t + STEP, kindOf(foe).tune.stagger * 0.45);
  }
  const first = kite.held[0];
  if (first) [kite.x, kite.y, kite.z] = [first.base.x, first.base.y, first.base.z];
  const ends = kite.t >= falls + drops;
  if (!ends && kite.held.length > 0) return;
  const { held } = kite;
  w.kite = null;
  tell(w, "kite", "ends", kite);
  if (!ends) return;
  const { radius } = UPGRADED_SPELLS.kite;
  const hit = new Set(held.map(({ id }) => id));
  for (const { id, base } of held) {
    const foe = find(w, id);
    if (!foe) continue;
    foe.y = base.y;
    foe.on = footing(w, foe, 1)?.floor ?? null;
    tell(w, "kite", "land", base, { id, ...(kite.upgraded && { radius }) });
    strikesDown(w, foe, damage);
    if (!kite.upgraded) continue;
    for (const { foe: other, way } of foesInReach(w, base, radius, { height: 3 })) {
      if (hit.has(other.id)) continue;
      hit.add(other.id);
      deal(w, other, "kite", { points: damage, way, push: UPGRADED_SPELLS.kite.push });
    }
  }
}

// ---------- Warm Milk ----------

function moveMilk(w: World, milk: MilkUp): void {
  const { hero } = w;
  const { heals } = tuneOf("milk", milk.upgraded === true);
  milk.still = Math.max(0, milk.still - STEP);
  if (milk.still === 0 && milk.t >= 0.3 && hero.health > 0 && flatGap(hero, milk) <= milk.radius && Math.abs(hero.y - milk.y) < 2) {
    const whole = hero.health + heals * STEP;
    hero.health = Math.min(HERO.health, whole);
    if (milk.upgraded) hero.shield = Math.min(UPGRADED_SPELLS.milk.shield, (hero.shield ?? 0) + whole - hero.health);
  }
  if (passes(milk.t, STEP, milk.lasts - 0.5)) tell(w, "milk", "ends", milk);
  if ((milk.t += STEP) >= milk.lasts) w.milk = null;
}

// ---------- Music Box ----------

function moveMusicbox(w: World, box: MusicboxUp): void {
  const { lasts, radius } = box;
  if (box.t >= 0.25) {
    for (const { foe } of foesInReach(w, box, radius, { height: 4 })) {
      if (foe.id in box.dancers || box.stopped.includes(foe.id) || box.slowed.includes(foe.id)) continue;
      const { boss, tune } = kindOf(foe);
      if (!boss) deal(w, foe, "chime", { points: 0 });
      // Who does not reel does not dance either.
      if (boss || foe.mood !== "stagger") {
        box.slowed.push(foe.id);
        continue;
      }
      moodOf(foe, "chase");
      box.dancers[foe.id] = foe.health - tune.health * SPELLS.musicbox.stops;
      tell(w, "musicbox", "caught", { x: foe.x, y: foe.y + 1, z: foe.z }, { id: foe.id });
    }
    for (const id of Object.keys(box.dancers).map(Number)) {
      const foe = find(w, id);
      if (foe && foe.health > box.dancers[id]!) continue;
      delete box.dancers[id];
      box.stopped.push(id);
      if (foe) tell(w, "musicbox", "away", { x: foe.x, y: foe.y + 1, z: foe.z }, { id });
    }
  }
  if ((box.t += STEP) < lasts) return;
  w.musicbox = null;
  tell(w, "musicbox", "ends", box, box.upgraded ? { radius } : {});
  if (!box.upgraded) return;
  for (const id of [...Object.keys(box.dancers).map(Number), ...box.slowed]) {
    const foe = find(w, id);
    if (!foe || flatGap(foe, box) > radius + kindOf(foe).tune.radius) continue;
    tell(w, "musicbox", "hit", { x: foe.x, y: foe.y + 1, z: foe.z }, { id });
    deal(w, foe, "chime", { points: UPGRADED_SPELLS.musicbox.last });
  }
}
/** A dancer goes round in a small circle and does nothing else. The answer says whether it dances. */
export function dancesOn(w: World, foe: Foe, dt: number): boolean {
  if (!w.musicbox || !(foe.id in w.musicbox.dancers)) return false;
  const { turns, strides } = SPELLS.musicbox;
  if (foe.mood !== "chase" && foe.t > kindOf(foe).tune.stagger * 0.5) moodOf(foe, "chase");
  foe.heading += turns * foe.side * dt;
  [foe.vx, foe.vz] = [Math.sin(foe.heading) * strides, Math.cos(foe.heading) * strides];
  if (!foe.on) foe.vy = 0;
  foe.lost = 0;
  return true;
}
/** How fast time goes for who hears it and does not dance. */
export const dragOf = (w: World, foe: Foe): number => (w.musicbox?.slowed.includes(foe.id) && flatGap(foe, w.musicbox) <= w.musicbox.radius + kindOf(foe).tune.radius ? SPELLS.musicbox.slows : 1);

// ---------- All six ----------

/** What a card asks about where he looks: where something comes down, and who is nearest to the crosshair. */
export interface Aims {
  lands(): Spot;
  wants(reach: number, wide: number): Foe | null;
}

/** Plays one of them. False when it has nothing to do. */
export function playThird(w: World, spell: ThirdSpell, orders: Orders, { lands, wants }: Aims): boolean {
  const { hero } = w;
  const up = w.upgrades.has(spell);
  const own = { t: 0, x: hero.x, y: hero.y, z: hero.z, heading: orders.yaw, upgraded: up };
  switch (spell) {
    case "minutes": {
      const { back, goes, lasts } = tuneOf("minutes", up);
      const way = wayBackTo(w, back);
      if (!way) return false;
      const { path, health } = way;
      w.minutes = { ...own, lasts, path, health, landed: false };
      if (hero.snared > 0 || hero.draped > 0 || hero.pinned) w.events.push({ kind: "freed" });
      Object.assign(hero, { snared: 0, draped: 0, pinned: null, kx: 0, kz: 0, vx: 0, vz: 0, vy: 0, on: null, diving: null, sprinting: false });
      hero.leap = { over: { from: path[0]!, to: path.at(-1)!, high: 0 }, t: 0, lasts: goes };
      return true;
    }
    case "cranes": {
      const { count, dives, lasts } = tuneOf("cranes", up);
      const flock = Array.from({ length: count }, (_, i) => {
        const at = perch(w, 0, i, count, up);
        return { ...at, was: { ...at }, does: "rings" as const, t: 0, left: dives, to: -1 };
      });
      w.cranes = { ...own, lasts, flock, struck: {} };
      return true;
    }
    case "wish": {
      const { reach, wide, lasts } = tuneOf("wish", up);
      const foe = wants(reach, wide);
      if (!foe) return false;
      w.wish = { ...own, x: foe.x, y: floorAt(w, foe, 1), z: foe.z, lasts, to: foe.id, landed: false, small: [] };
      return true;
    }
    case "kite": {
      const { reach, wide } = SPELLS.kite;
      const foe = wants(reach, wide);
      if (!foe) return false;
      const { rises, holds, drops, damage } = SPELLS.kite;
      const { more, beside } = UPGRADED_SPELLS.kite;
      const first = hook(w, foe);
      const others = up ? [...foesInReach(w, foe, beside, { height: 2 })].filter((one) => one.foe !== foe).sort((a, b) => a.far - b.far).flatMap((one) => hook(w, one.foe) ?? []).slice(0, more) : [];
      if (!first) {
        tell(w, "kite", "land", foe, { id: foe.id });
        strikesDown(w, foe, damage);
      }
      const held = [...(first ? [first] : []), ...others];
      w.kite = { ...own, x: foe.x, y: foe.y, z: foe.z, lasts: rises + holds + drops, held };
      return true;
    }
    case "milk": {
      const { lasts, radius } = tuneOf("milk", up);
      // Before him and to his right, where he does not hide it.
      const [sin, cos] = [Math.sin(orders.yaw), Math.cos(orders.yaw)];
      const at = { x: hero.x + sin * 0.7 - cos * 0.8, y: hero.y, z: hero.z + cos * 0.7 + sin * 0.8 };
      const under = footing(w, at, 0.6);
      const stands = under && under.y > hero.y - 0.6 && !pushOut(w, { ...at }, 0.25, 0.4) ? { ...at, y: under.y } : { x: hero.x, y: hero.y, z: hero.z };
      w.milk = { ...own, ...stands, lasts, radius, still: 0 };
      return true;
    }
    case "musicbox": {
      const { lasts, radius } = tuneOf("musicbox", up);
      w.musicbox = { ...own, ...lands(), lasts, radius, dancers: {}, stopped: [], slowed: [] };
      return true;
    }
  }
}

export function moveThird(w: World): void {
  remember(w);
  if (w.minutes) moveMinutes(w, w.minutes);
  if (w.cranes) moveCranes(w, w.cranes);
  if (w.wish) moveWish(w, w.wish);
  if (w.kite) moveKite(w, w.kite);
  if (w.milk) moveMilk(w, w.milk);
  if (w.musicbox) moveMusicbox(w, w.musicbox);
}
