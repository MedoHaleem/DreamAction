import type { Orders } from "../../arena/banisher";
import { kindOf } from "../bars";
import { deal, fell } from "../blows";
import { hurries, type Sandglass } from "../foes/sandglass";
import { into } from "../ground";
import { type Bolt, clamp, FETCHES, type Foe, headingTo, hurt, inZone, isLeftBy, layZone, moodOf, type Pose, smooth, type Spot, turnTo, type World } from "../world";
import { HURRY, isDone, isOn, say, ticked } from "./stairwell-beat";
import { target } from "./stairwell-behind-rules";
import { at, DEG } from "./stairwell-plan";
import { BUTTRESS, BUTTRESSES, CLAW, CLAWS, CRADLE, cradleAt, ESCAPEMENT, GUST, LIFT, OUT, PIN, PINS, QUICK, SISTER, SPOKES, TOP_SILL } from "./stairwell-under-plan";
import { S } from "./stairwell-way";

/** What moves outside the tower and under its dial: the wind, the long hand, bars of shadow, the little sister, the anchor and its wheel, and the last lift. */

export interface Pin {
  bolt: Bolt | null;
  health: number;
  broken: boolean;
}
export interface Under {
  /** Seconds of the gust: below 0 it can be heard coming, from 0 on it blows; null while the air is still. */
  gust: number | null;
  /** When it last threw whom against the stone. */
  thrown: Map<number, number>;
  /** Beats for which the long hand has carried him, or null while it waits for him. */
  cradle: number | null;
  /** Degrees of the first of the shadows on the gallery. */
  spokes: number;
  /** The little sister: its own beats, metres from the middle towards the gap, and whether somebody hurries it. */
  sway: number;
  out: number;
  hurried: boolean;
  /** Degrees of the wheel, and seconds since either claw came down. */
  wheel: number;
  fell: [number, number];
  pins: Pin[];
  /** 0 to 1: how far the lift has come. */
  lift: number;
}
/** How much further the wheel goes on a beat with every pin that is gone. */
const FASTER = [1, 1.5, 2, 0] as const;
const BLADE = { damage: 18, push: 5 } as const;

export function createUnder(w: World): Under {
  const past = (beat: string): boolean => isDone(w, beat);
  return {
    gust: null, thrown: new Map(), cradle: past("hand") ? CRADLE.beats : null, spokes: 0, sway: 0, out: 0, hurried: false, wheel: 0, fell: [99, 99],
    pins: PINS.map(() => ({ bolt: null, health: PIN.health, broken: past("unhook") })), lift: past("lift") ? 1 : 0,
  };
}
const isBetween = (w: World, from: number, to: number): boolean => w.s > from && w.s < to;
export const isUp = (under: Under): number => under.pins.filter(({ broken }) => broken).length;
/** Metres of the little sister from the middle, after so many of its own beats: at 0 it is furthest from the gap. */
export const swayAt = (beats: number): number => -Math.cos((beats * Math.PI * 2) / SISTER.period) * SISTER.far;
export const sisterAt = (out: number): Spot => at(out, SISTER.deg, SISTER.pivot - Math.sqrt(SISTER.long ** 2 - out ** 2));
/** Whether a place on the gallery lies in one of the shadows. */
export function isShaded(under: Under, body: Spot): boolean {
  const each = 360 / SPOKES.count;
  const beside = ((((Math.atan2(body.x, body.z) / DEG - under.spokes) % each) + each) % each);
  return Math.min(beside, each - beside) < SPOKES.wide / 2;
}
/** Whether somebody on the ledge stands behind a buttress, out of the wind. */
export function isInLee({ x, z }: { x: number; z: number }): boolean {
  const [r, deg] = [Math.hypot(x, z), Math.atan2(x, z) / DEG];
  return r < OUT.r0 + BUTTRESS.out + 0.25 && BUTTRESSES.some((one) => deg < one - 0.6 && deg > one - BUTTRESS.lee);
}

export function placeUnder(w: World, under: Under): void {
  const set = (name: string, pose: Partial<Pose>): void => void Object.assign(w.movers[name]!.now, pose);
  set("cradle", cradleAt(Math.min(CRADLE.beats, ticked(under.cradle ?? 0)) * CRADLE.step));
  set("sister", { ...sisterAt(under.out), turn: SISTER.deg * DEG });
  set("escapement", { turn: under.wheel * DEG });
  if (under.lift >= 1) w.off.delete(TOP_SILL);
  else w.off.add(TOP_SILL);
  set("lift", { y: LIFT.y + (LIFT.top - LIFT.y) * smooth(0, 1, under.lift) });
}

export function stepUnder(w: World, under: Under, t: number, was: number, dt: number): void {
  const beat = Math.floor(t) > Math.floor(was) ? Math.floor(t) : null;
  wind(w, under, t, beat, dt);
  hand(w, under, t, was, beat);
  under.spokes = (-SPOKES.step * ticked(t)) % 360;
  // Whatever she has sewn to a shadow comes loose as the light reaches it.
  if (w.hero.pinned && isBetween(w, S.lantern, S.quick + 4) && !isShaded(under, w.hero)) {
    w.hero.pinned = null;
    w.events.push({ kind: "freed" });
  }
  sister(w, under, t - was);
  anchor(w, under, t, was, beat, dt);
  lift(w, under, dt);
}

/** On every fourth beat, and one beat before that it can be heard. */
function wind(w: World, under: Under, t: number, beat: number | null, dt: number): void {
  const { hero } = w;
  if (under.gust !== null && (under.gust += dt) > GUST.lasts) under.gust = null;
  if (!isBetween(w, S.ledge + 2, S.hand)) {
    under.gust = null;
    w.off.add("leap-wind");
    return;
  }
  if (beat !== null && beat % GUST.every === GUST.every - 1) {
    under.gust = -GUST.warns / HURRY;
    say(w, "gust-comes", at(19, Math.atan2(hero.x, hero.z) / DEG + 25, hero.y + 1), 1);
  }
  const g = under.gust;
  if (g !== null && g >= 0 && g - dt < 0) say(w, "gust", hero, 1.4);
  // Only with the wind in his back does he come over the gap.
  if (g !== null && g >= 0.05) w.off.delete("leap-wind");
  else w.off.add("leap-wind");
  if (g === null || g < 0) return;
  const strong = smooth(0, 0.25, g) * (1 - smooth(GUST.lasts - 0.35, GUST.lasts, g));
  const push = (body: Spot): [number, number] => {
    const a = Math.atan2(body.x, body.z);
    return [-Math.cos(a) * GUST.along + Math.sin(a) * GUST.out, Math.sin(a) * GUST.along + Math.cos(a) * GUST.out];
  };
  if (hero.on && !hero.leap && hero.dodging === null && !isInLee(hero)) [hero.kx, hero.kz] = push(hero).map((v) => v * strong) as [number, number];
  // What flies is thrown against the stone, and hangs there for a moment.
  for (const foe of w.foes) {
    if (!kindOf(foe).tune.flies || foe.mood === "rise" || foe.mood === "held" || foe.beat !== "gusts") continue;
    if (foe.mood !== "stagger") {
      // Not by every gust, or it would never come to anything.
      if (t - (under.thrown.get(foe.id) ?? -9) < GUST.every * 1.5) continue;
      under.thrown.set(foe.id, t);
      moodOf(foe, "stagger");
      say(w, "gust-throws", foe, 0.8);
    } else if (t - (under.thrown.get(foe.id) ?? -9) > GUST.every / 2) continue;
    const [x, z] = push(foe);
    const [r, a] = [Math.hypot(foe.x, foe.z), Math.atan2(foe.x, foe.z)];
    const inwards = r > OUT.r0 + 0.6 ? 7 : 0;
    [foe.kx, foe.kz] = [x * 0.5 - Math.sin(a) * inwards, z * 0.5 - Math.cos(a) * inwards];
  }
}

/** It waits until he stands in the cradle, and then goes from twelve down to six. */
function hand(w: World, under: Under, t: number, was: number, beat: number | null): void {
  if (under.cradle === null) {
    if (w.hero.on?.mover !== "cradle" || !isDone(w, "gusts") || beat === null) return;
    under.cradle = 0;
    say(w, "hand-lets-go", w.hero, 1.3);
  } else if (under.cradle < CRADLE.beats) {
    under.cradle = Math.min(CRADLE.beats, under.cradle + (t - was));
    if (beat !== null) say(w, "hand-jerks", { ...cradleAt(under.cradle * CRADLE.step) }, 0.9);
  }
  // Its passengers stay with it until it is down.
  if (under.cradle >= CRADLE.beats && w.s > S.lantern - 6) w.flags.add("let-down");
  if (isDone(w, "hand")) sendAway(w, "hand");
}

/** Whoever is left over when a beat ends on its own has nothing more to do here. */
function sendAway(w: World, beat: string): void {
  for (const foe of w.foes.filter((one) => one.beat === beat)) fell(w, foe, false, "away");
}

/** She swings twice as quick as her sister, and quicker still for as long as somebody lends her time. */
function sister(w: World, under: Under, on: number): void {
  const { hero } = w;
  const glass = w.foes.find((foe) => foe.beat === "sister" && foe.who === "sandglass") as Foe<Sandglass> | undefined;
  under.hurried = isOn(w, "sister") && glass !== undefined && hurries(glass);
  const before = under.out;
  under.sway += on * (under.hurried ? SISTER.hurried : 1);
  under.out = swayAt(under.sway);
  if (!isBetween(w, S.shadows, S.escapement)) return;
  if (before * under.out < 0) say(w, "sister-whoosh", sisterAt(0), under.hurried ? 0.9 : 0.6);
  if (under.out <= 0 || w.won !== null || hero.safe > 0) return;
  const blade: Pose = { ...sisterAt(under.out), turn: SISTER.deg * DEG };
  const { out, up, thick } = SISTER.half;
  const local = into(blade, hero);
  if (Math.abs(local.x) > thick + 0.3 || Math.abs(local.z) > out + 0.3 || local.y > up || local.y + 1.7 < -up) return;
  say(w, "blade", blade);
  if (hero.leap) {
    const a = headingTo(hero, { x: 0, z: 0 });
    Object.assign(hero, { leap: null, on: null, vy: 1.5, vx: 0, vz: 0, kx: Math.sin(a) * 5, kz: Math.cos(a) * 5, safe: 0.4 });
  } else hurt(w, BLADE.damage, blade, BLADE.push);
}

/** Its left claw falls on the tick, its right one on the tock, always in the same two places. */
function anchor(w: World, under: Under, t: number, was: number, beat: number | null, dt: number): void {
  under.fell[0] += dt;
  under.fell[1] += dt;
  const broken = isUp(under);
  if (isDone(w, "unhook")) sendAway(w, "unhook");
  under.wheel += ESCAPEMENT.step * FASTER[broken]! * (ticked(t) - ticked(was));
  const works = isBetween(w, S.foot - 10, S.lift + 8) && broken < PINS.length;
  if (!works) {
    if (w.zones.some(({ kind }) => kind === "claw")) w.zones = w.zones.filter(({ kind }) => kind !== "claw");
    clearPins(w, under);
    if (isOn(w, "unhook") && broken === PINS.length) w.flags.add("clock-stopped");
    return;
  }
  // The warning begins early enough to end with the beat.
  for (const [i, claw] of CLAWS.entries()) {
    const left = Math.ceil(t) - t + (Math.ceil(t) % 2 === i ? 0 : 1);
    if (left / HURRY < CLAW.warn && !w.zones.some(({ kind, x }) => kind === "claw" && x === claw.x)) layZone(w, null, claw, { kind: "claw", r: claw.r, warn: left / HURRY, lasts: 0.12, damage: CLAW.damage, push: CLAW.push, tall: 2 });
    if (beat === null || beat % 2 !== i) continue;
    under.fell[i as 0 | 1] = 0;
    say(w, i ? "claw-tock" : "claw-tick", claw, 1.2);
    for (const foe of [...w.foes]) {
      if (foe.mood === "rise" || !inZone({ id: 0, by: -1, kind: "claw", ...claw, warn: 0, lasts: 1, damage: 0, every: null, t: 0, hit: null }, foe, 0.2)) continue;
      const way = headingTo(claw, foe);
      deal(w, foe, "ram", { points: CLAW.foes, way: [Math.sin(way), 0, Math.cos(way)], push: 1.4 });
      say(w, "claw-hits", foe);
    }
  }
  pins(w, under);
}
/** A claw is up from shortly after it has struck until it begins to fall. */
export const isRaised = (under: Under, claw: number): boolean => under.fell[claw as 0 | 1] > 0.3 && under.fell[claw as 0 | 1] < 2 / HURRY - 0.12;
function clearPins(w: World, under: Under): void {
  for (const pin of under.pins) {
    if (!pin.bolt) continue;
    w.bolts = w.bolts.filter((bolt) => bolt !== pin.bolt);
    pin.bolt = null;
  }
}
/** Three pins hold the last weight. What he has shot off one stays off, also when the claw covers it again. */
function pins(w: World, under: Under): void {
  if (!isOn(w, "unhook")) return clearPins(w, under);
  for (const [i, pin] of under.pins.entries()) {
    const place = PINS[i]!;
    if (pin.broken) continue;
    if (pin.bolt && !w.bolts.includes(pin.bolt)) {
      Object.assign(pin, { broken: true, bolt: null });
      say(w, "pin-breaks", place, 1.5);
      if (isUp(under) === PINS.length) say(w, "wheel-stops", at(9, place.deg, ESCAPEMENT.y), 1.6);
      continue;
    }
    // The last one lies bare only once both others are gone.
    const bare = isRaised(under, place.claw) && (i < 2 || isUp(under) === 2);
    if (bare && !pin.bolt) pin.bolt = target(w, "pin", { x: place.x, y: place.y, z: place.z }, PIN.r, pin.health);
    else if (!bare && pin.bolt) {
      pin.health = pin.bolt.health!;
      w.bolts = w.bolts.filter((bolt) => bolt !== pin.bolt);
      pin.bolt = null;
    }
  }
}

function lift(w: World, under: Under, dt: number): void {
  if (under.lift >= 1 || !isDone(w, "unhook")) return;
  if (under.lift === 0) {
    if (w.hero.on?.mover !== "lift" || Math.hypot(w.hero.x - LIFT.x, w.hero.z - LIFT.z) > 1.1) return;
    say(w, "lift-starts", LIFT, 1.2);
  }
  // Whoever has stepped off again as it set off is fetched.
  if (isLeftBy(w, ["lift"], LIFT, { ...LIFT, y: LIFT.top })) return void (under.lift = Math.max(0, under.lift - (dt / LIFT.seconds) * FETCHES));
  under.lift = Math.min(1, under.lift + dt / LIFT.seconds);
  if (under.lift < 1) return;
  say(w, "lift-stops", { ...LIFT, y: LIFT.top }, 1.1);
  w.flags.add("lift-up");
}

// ---------- The machine that plays ----------

type Goes = (heading: number | null) => Orders;
export function pilotUnder(w: World, under: Under, draft: Orders, goes: Goes): Orders | null {
  const { hero } = w;
  const [r, deg] = [Math.hypot(hero.x, hero.z), Math.atan2(hero.x, hero.z) / DEG];
  const flat = (to: { x: number; z: number }): number => Math.hypot(to.x - hero.x, to.z - hero.z);
  const guns = (orders: Orders): Orders => ({ ...orders, fire: draft.fire, reload: draft.reload, cast: draft.cast, dodge: draft.dodge });
  if (isBetween(w, S.ledge + 2, S.hand - 1)) {
    // At the brink it waits for the wind, a run-up away.
    if (w.s < S.brink + 1 && w.s > S.brink - 6 && deg > OUT.gap[0] - 1) {
      const stand = at(OUT.path, OUT.gap[0] + 4.2, 0);
      if (under.gust !== null && under.gust > 0.02 && under.gust < 0.75) return goes((OUT.gap[0] - 90) * DEG);
      return guns(goes(flat(stand) < 0.5 ? null : headingTo(hero, stand)));
    }
    // Heard coming, it is answered: behind the next buttress, or close to the wall and against it.
    if (under.gust !== null && !isInLee(hero)) {
      const lee = BUTTRESSES.map((one) => at(OUT.r0 + 0.75, one - 3, 0)).filter((spot) => flat(spot) < 3.4).sort((a, b) => flat(a) - flat(b))[0];
      if (lee) return guns(goes(headingTo(hero, lee)));
      if (r > 18.6) return guns(goes((deg + 180) * DEG));
    } else if (under.gust !== null && isInLee(hero)) return guns(goes(null));
  }
  if (hero.on?.mover === "cradle" && (under.cradle ?? 0) < CRADLE.beats) {
    const { now } = w.movers.cradle!;
    if (draft.dodge) return null;
    return guns(goes(flat(now) < 0.5 ? null : headingTo(hero, now)));
  }
  // Out of a shadow when somebody with a needle is about.
  if (isOn(w, "shadows") && w.foes.some(({ who, mood }) => who === "stitcher" && mood === "windup") && isShaded(under, hero) && !draft.dodge) return guns(goes((deg - 90) * DEG));
  // It shoots whoever hurries the blade first, then waits until that has just gone by, and leaps.
  if (isBetween(w, S.sister - 4, S.sister + 1) && deg > QUICK.gap[0] + 360 - 1 && hero.y > QUICK.brink - 0.4) {
    const stand = at(12, QUICK.gap[0] + 6.5, 0);
    const free = [0, 0.15, 0.3, 0.45, 0.6, 0.75].every((s) => swayAt(under.sway + s * HURRY) < 9.6);
    if (!under.hurried && w.foes.length === 0 && free) return goes((QUICK.gap[0] - 90) * DEG);
    return guns(goes(flat(stand) < 0.4 ? null : headingTo(hero, stand)));
  }
  if (Math.abs(hero.y - ESCAPEMENT.y) < 0.6 && isBetween(w, S.foot - 4, S.lift + 1)) {
    // Never under a claw as it comes down.
    const claw = w.zones.find((zone) => zone.kind === "claw" && zone.t < zone.warn && inZone(zone, hero, 0.9));
    if (claw && !draft.dodge) return guns(goes(Math.abs(turnTo(headingTo(claw, hero), Math.atan2(hero.x, hero.z))) < 1.2 && r < 14.5 ? (deg + 0) * DEG : headingTo(claw, hero)));
    // The pins: it stands where it sees the next one, on the rim, and lets the wheel run.
    if (isOn(w, "unhook")) {
      const next = under.pins.findIndex(({ broken }) => !broken);
      if (next >= 0 && w.foes.length === 0) {
        const stand = at(14, PINS[next]!.deg - 24, 0);
        return guns(goes(flat(stand) < 0.8 ? null : Math.abs(turnTo(deg * DEG, Math.atan2(stand.x, stand.z))) > 0.3 ? around(hero, stand) : headingTo(hero, stand)));
      }
    }
  }
  if (isBetween(w, S.lift - 3, S.lift + 40) && isDone(w, "unhook") && under.lift < 1) return goes(flat(LIFT) < 0.6 ? null : headingTo(hero, LIFT));
  return null;
}
/** Around the pit to a place on the other side of it, and never by way of the stair, whose foot takes up the rim. */
function around(from: Spot, to: Spot): number {
  const a = Math.atan2(from.x, from.z);
  const past = (spot: Spot): number => (Math.atan2(spot.x, spot.z) / DEG + 360 + 162) % 360;
  const side = Math.sign(past(to) - past(from)) || 1;
  const r = Math.hypot(from.x, from.z);
  return a + side * (Math.PI / 2 + clamp((r - 13.6) * 0.3, -0.7, 0.7));
}
