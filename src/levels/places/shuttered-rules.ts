import { deal } from "../blows";
import { BROKEN, isBetween, kindOf, tuneOf } from "../bars";
import { type BossOwn, press } from "../boss";
import { BREATH, breathOf, DARK, draughtAt, isInhale, lampsAt, SOOT } from "../breath";
import { BREAKS } from "../foes/sleeper";
import { isAloft } from "../hits";
import { bring } from "../play";
import { type Bolt, clamp, drawIn, flatGap, type Foe, headingTo, inZone, isClear, layZone, type Orders, passes, pathAt, smooth, type Spot, STEP, turnTo, type World, type Zone } from "../world";
import { ASH, DAMPERS, FLUES, HOODS, LIFT, SCREENS, SEAL, SHAFT, WEIGHTS, Y } from "./shuttered-plan";

/** What only the Shuttered House does. It breathes (`breath.ts`), and all that moves, hurts or helps in it goes by that breath. */

/** Something amber to shoot at: its bolt while it is there, and the seconds since it broke. */
export interface Mark {
  bolt: number | null;
  gone: number | null;
}
export interface FlueState extends Mark {
  /** How far its damper is open, 0 to 1, and the seconds of the dream at which it falls shut. */
  open: number;
  until: number;
  /** Whom it has already had in this inhale. */
  had: Set<number>;
}
export interface House {
  /** Lamplight, 0 to 1, where the house itself puts it out. */
  lamps: number;
  dark: boolean;
  weights: Mark[];
  flues: FlueState[];
  /** How many times a flue has taken hold of somebody, and how many more nurses were sent for. */
  fed: number;
  sent: number;
  /** Layers of the nailed cloth, and the bar behind them, in the order in which they go. */
  seal: Mark[];
  dampers: FlueState[];
  /** Seconds the lift has been going, or null. */
  lift: number | null;
  /** Seconds since the bed went through the grate, or null. */
  grate: number | null;
  /** The soot of this breath, by its place in `ASH`. */
  ash: (Zone | null)[];
}

export const FLUE = { breaths: 2, reach: 11, foes: 4.8, hero: 1.8, bites: 1.5, damage: 44, boss: 110, far: 15 } as const;
const ASHES = { him: 11, them: 32, push: 5 } as const;
/** What the marks stand: shots of the revolver are 10 to 12 points. */
const STANDS = { weight: 20, damper: 10, cloth: 12, bar: 20 } as const;
export const FEEDS = 2;
/** The lamps die in the ward and on the lift; elsewhere they only lean. */
const DARKENS: readonly number[] = [2, 4];
/** How much faster the nurse is while she cannot be seen. */
const UNSEEN = 0.25;
const SEALS = 4;

const own = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });
const isDone = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
const isOn = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
const mark = (): Mark => ({ bolt: null, gone: null });
const flue = (): FlueState => ({ ...mark(), open: 0, until: -1, had: new Set() });

export function create(w: World): House {
  const house: House = {
    lamps: 1, dark: false, weights: WEIGHTS.map(mark), flues: FLUES.map(flue), fed: 0, sent: 0, seal: Array.from({ length: SEALS }, mark), dampers: DAMPERS.map(flue),
    lift: isDone(w, "shaft-descent") ? LIFT.seconds : null, grate: isDone(w, "kept-bed") ? 99 : null, ash: ASH.map(() => null),
  };
  if (isDone(w, "shaft-descent")) w.movers.lift!.now.y = Y.court;
  if (isDone(w, "sliding-screens")) for (const one of house.weights) one.gone = 99;
  if (isDone(w, "threshold")) for (const one of house.seal) one.gone = 99;
  w.own = house;
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return house;
}

/** Puts up a mark, and notes when it has been shot. The answer says whether that was now. */
function hangs(w: World<House>, one: Mark, at: Spot, kind: string, health: number, r: number, dt: number): boolean {
  if (one.gone !== null) {
    one.gone += dt;
    return false;
  }
  if (one.bolt === null) {
    const bolt: Bolt = { id: w.ids++, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 };
    w.bolts.push(bolt);
    one.bolt = bolt.id;
    return false;
  }
  if (w.bolts.some(({ id }) => id === one.bolt)) return false;
  Object.assign(one, { bolt: null, gone: 0 });
  own(w, `${kind}-breaks`, at);
  return true;
}
const takesDown = (w: World, list: readonly Mark[]): void => void (w.bolts = w.bolts.filter(({ id }) => !list.some(({ bolt }) => bolt === id)));

export function step(w: World<House>, dt: number): void {
  const house = w.own;
  const t = breathOf(w);
  if (passes(t - dt, dt, dt)) own(w, "inhale", { x: 0, y: w.hero.y, z: SHAFT.z }, 0.8);
  if (passes(t - dt, dt, BREATH.inhale + BREATH.hold)) own(w, "exhale", { x: 0, y: w.hero.y, z: SHAFT.z }, 0.8);

  const dims = DARKENS.includes(w.part) && w.won === null;
  house.lamps = dims ? lampsAt(t) : 1;
  house.dark = dims && t >= DARK.from && t < DARK.from + DARK.lasts;
  if (dims && passes(t - dt, dt, DARK.from - DARK.warns)) own(w, "gutters", w.hero, 0.8);
  if (dims && passes(t - dt, dt, DARK.from)) own(w, "lamps-out", w.hero, 0.8);

  for (const foe of w.foes) if (house.dark && foe.who === "warder" && foe.mood === "chase" && foe.pace.ahead > 0.5) tug(foe, foe.heading, tuneOf(foe).speed * UNSEEN);
  screens(w, t);
  soot(w, house, t, dt);
  weights(w, house, dt);
  flues(w, house, dt);
  lifts(w, house, dt);
  seal(w, house, dt);
  courtyard(w, house, dt);
}
/** Pushes it that way at so many metres a second, for as long as it is called in every step. */
function tug(foe: Foe, way: number, speed: number): void {
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  if (foe.kx * sin + foe.kz * cos < speed) [foe.kx, foe.kz] = [sin * speed, cos * speed];
}

/** The screens glide with the draught: over on the inhale, and back on the exhale. */
export const glideAt = (t: number): number => (t < BREATH.inhale ? smooth(0.2, BREATH.inhale - 0.2, t) : 1 - smooth(BREATH.inhale + BREATH.hold + 0.1, BREATH.every - 0.1, t)) * 2 - 1;
function screens(w: World<House>, t: number): void {
  SCREENS.at.forEach((x, i) => Object.assign(w.movers[`screen-${i}`]!.now, { x: x + SCREENS.glide * glideAt(t) * (i % 2 ? -1 : 1) }));
}

/** Beside a lamp under glass no soot comes down: a strip ends where one stands. */
const isHooded = (at: Spot): boolean => HOODS.some((hood) => Math.abs(hood.y - at.y) < 1 && flatGap(hood, at) < 1.7);
function soot(w: World<House>, house: House, t: number, dt: number): void {
  ASH.forEach((one, i) => {
    if (one.part !== w.part || w.won !== null) return void (house.ash[i] = null);
    const from = SOOT.from - SOOT.warns;
    if (passes(t - dt, dt, from)) house.ash[i] = layZone(w, null, one, { kind: "house-soot", hw: one.hw, hd: one.hd, warn: SOOT.warns, lasts: SOOT.lasts, damage: ASHES.him, tall: 2.4 });
    const zone = house.ash[i];
    if (!zone) return;
    if (zone.hit === null) zone.damage = isHooded(w.hero) ? 0 : ASHES.him;
    // It blows towards the shaft, and takes him along as far as the railing.
    if (zone.hit !== null && zone.hit < 0.1) w.hero.kz = one.to * ASHES.push;
    if (!passes(t - dt, dt, SOOT.from + 0.15)) return;
    own(w, "soot", one, 0.7);
    for (const foe of [...w.foes]) if (!isAloft(foe) && inZone(zone, foe, 0.2)) deal(w, foe, "trap", { points: ASHES.them, way: [0, 0, one.to], push: 1.4 });
  });
}

function weights(w: World<House>, house: House, dt: number): void {
  if (isDone(w, "sliding-screens")) return void house.weights.forEach((one) => one.gone !== null && (one.gone += dt));
  if (!isOn(w, "sliding-screens")) return;
  house.weights.forEach((one, i) => hangs(w, one, WEIGHTS[i]!, "transom-weight", STANDS.weight, 0.3, dt));
  if (house.weights.every(({ gone }) => gone !== null && gone > 0.4) && !w.beats["sliding-screens"]!.queue.length && !w.foes.length) w.flags.add("transoms-latched");
}

/** One flue: shot open, it takes whoever stands near its mouth with the next two inhales. The answer lists whom it bites now. */
function draws(w: World<House>, state: FlueState, dt: number): boolean {
  const open = state.gone !== null && w.dream < state.until;
  state.open = clamp(state.open + (open ? 3 : -1.5) * dt, 0, 1);
  if (!isInhale(w)) state.had.clear();
  return open && isInhale(w) && draughtAt(breathOf(w)) > 0.2;
}
const opens = (w: World<House>, state: FlueState): void => void (state.until = (Math.floor(w.dream / BREATH.every) + FLUE.breaths + (isInhale(w) ? 0 : 1)) * BREATH.every - 0.05);
function flues(w: World<House>, house: House, dt: number): void {
  if (!isOn(w, "inhale-trap")) {
    if (isDone(w, "inhale-trap")) {
      takesDown(w, house.flues);
      for (const one of house.flues) draws(w, one, dt);
    }
    return;
  }
  house.flues.forEach((state, i) => {
    const { mouth, wheel } = FLUES[i]!;
    if (hangs(w, state, wheel, "damper-wheel", STANDS.damper, 0.34, dt)) opens(w, state);
    if (draws(w, state, dt)) {
      if (flatGap(w.hero, mouth) < 6) drawIn(w, mouth, FLUE.hero);
      for (const foe of [...w.foes]) {
        const far = flatGap(foe, mouth);
        if (isAloft(foe) || far > FLUE.reach || state.had.has(foe.id) || Math.abs(foe.y - mouth.y) > 2.5) continue;
        if (far > FLUE.bites) tug(foe, headingTo(foe, mouth), FLUE.foes);
        else {
          state.had.add(foe.id);
          house.fed++;
          own(w, "flue-bites", mouth);
          deal(w, foe, "ram", { points: FLUE.damage, way: [-1, 0, 0], push: 1.5, breaks: true });
        }
      }
    } else if (state.gone !== null && w.dream > state.until + 0.5) state.gone = null; // Its wheel turns back, and can be shot again.
  });
  // The house does not let him go before it has fed; it sends for more of its nurses, and in the end it has had enough.
  const { begun, queue } = w.beats["inhale-trap"]!;
  if (house.fed < FEEDS && !queue.length && !w.foes.length && w.time - begun! > 8) {
    if (house.sent >= 2) house.fed = FEEDS;
    else {
      house.sent++;
      bring(w, { who: "warder", x: 14, y: Y.flue, z: w.hero.z > 24 ? 17 : 32 }, "inhale-trap");
    }
  }
  if (house.fed >= FEEDS && !w.foes.length && !queue.length) w.flags.add("flues-fed-2");
}

function lifts(w: World<House>, house: House, dt: number): void {
  const lift = w.movers.lift!.now;
  if (house.lift === null) {
    if (!isOn(w, "shaft-descent") || w.hero.on?.mover !== "lift" || w.hero.z < 13.6) return;
    house.lift = 0;
    w.off.delete("lift-gate");
    own(w, "lift-goes", lift);
  }
  const before = house.lift;
  house.lift += dt;
  if (Math.floor(before / 1.5) !== Math.floor(house.lift / 1.5) && house.lift < LIFT.seconds) own(w, "chains", { ...lift, y: lift.y + 3 }, 0.6);
  // It hangs still while the house holds its breath, and sinks on every exhale and inhale.
  lift.y = Y.flue + (Y.court - Y.flue) * smooth(0, LIFT.seconds, house.lift);
  if (passes(before, dt, LIFT.seconds)) {
    own(w, "lift-lands", lift);
    w.flags.add("lift-down");
  }
}

function seal(w: World<House>, house: House, dt: number): void {
  if (isDone(w, "threshold")) return void house.seal.forEach((one) => one.gone !== null && (one.gone += dt));
  if (!isOn(w, "threshold")) return;
  // One layer after the other, and the bar last.
  const next = house.seal.findIndex(({ gone }) => gone === null);
  house.seal.forEach((one, i) => {
    if (i > next && next >= 0) return;
    if (hangs(w, one, { ...SEAL, y: SEAL.y + (i % 2) * 0.25, x: i < 3 ? (i - 1) * 1.5 : 0 }, i < 3 ? "nailed-cloth" : "seal-bar", i < 3 ? STANDS.cloth : STANDS.bar, i < 3 ? 0.55 : 0.34, dt)) {
      if (i < 3) for (const foe of w.foes) if (foe.z > 20) deal(w, foe, "rupture", { points: 6, way: [0, 0, -1], push: 3 });
    }
  });
  if (house.seal.every(({ gone }) => gone !== null && gone > 0.35) && !w.foes.length && !w.beats.threshold!.queue.length) w.flags.add("seal-cut");
}

/** The four dampers of the courtyard: each can take hold of the bed once. */
function courtyard(w: World<House>, house: House, dt: number): void {
  const fights = isOn(w, "kept-bed") && w.meet === null;
  const bed = w.foes.find(({ who }) => who === "sleeper") as Foe<BossOwn> | undefined;
  house.dampers.forEach((state, i) => {
    const { mouth, wheel } = DAMPERS[i]!;
    if (!fights || !bed || isBetween(bed)) return void draws(w, state, dt);
    if (hangs(w, state, wheel, "damper-wheel", STANDS.damper, 0.34, dt)) state.until = (Math.floor(w.dream / BREATH.every) + (isInhale(w) ? 1 : 2)) * BREATH.every - 0.05;
    if (!draws(w, state, dt) || state.had.size || bed.mood === "rise" || bed.mood === "stagger" || flatGap(bed, mouth) > FLUE.far) return;
    state.had.add(bed.id);
    state.until = w.dream + 0.8;
    own(w, "flue-bites", mouth);
    press(w, bed, FLUE.boss);
  });
  if (w.flags.has(BROKEN) && house.grate === null && bed && isBetween(bed) && bed.t >= BREAKS.crashes) {
    house.grate = 0;
    w.off.add("grate");
    w.off.delete("kerb");
  }
  if (house.grate !== null) house.grate += dt;
}

// ---------- How the machine goes about it ----------

/** It looks at a place, as fast as it can turn, and shoots once it does; it goes on walking the way it meant to. */
function aimed({ hero }: World, draft: Orders, at: Spot): Orders {
  const [yaw, pitch] = [headingTo(hero, at), Math.atan2(hero.y + 1.65 - at.y, Math.hypot(at.x - hero.x, at.z - hero.z))];
  const [now, up] = [hero.yaw + clamp(turnTo(hero.yaw, yaw), -5.5 * STEP, 5.5 * STEP), hero.pitch + clamp(pitch - hero.pitch, -3.5 * STEP, 3.5 * STEP)];
  const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
  return {
    ...draft, yaw: now, pitch: up, eye: [hero.x - Math.sin(now) * Math.cos(up) * 2.6, hero.y + 1.65 + Math.sin(up) * 2.6, hero.z - Math.cos(now) * Math.cos(up) * 2.6],
    ...((draft.ahead || draft.right) && { ahead: Math.cos(way - now), right: -Math.sin(way - now) }), fire: Math.hypot(turnTo(now, yaw), up - pitch) < 0.03,
  };
}
function walks(w: World, draft: Orders, to: { x: number; z: number }): Orders {
  if (draft.dodge || w.zones.some((zone) => zone.damage > 0 && inZone(zone, w.hero, 0.6))) return draft;
  const d = headingTo(w.hero, to) - draft.yaw;
  return flatGap(w.hero, to) < 0.5 ? { ...draft, ahead: 0, right: 0 } : { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
export function pilot(w: World<House>, draft: Orders): Orders {
  const { hero, own: house } = w;
  if (w.meet || w.pendingChoices) return draft;
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  const close = w.foes.some((foe) => !isAloft(foe) && flatGap(foe, hero) < 4 && kindOf(foe).tune.health > 0);
  /** It shoots at a mark that it can see, or goes where it will see it. */
  const goes = (at: Spot, from: { x: number; z: number }): Orders => (close ? draft : flatGap(at, hero) < 11 && isClear(w, breast, [at.x, at.y, at.z]) ? aimed(w, draft, at) : walks(w, draft, from));
  if (isOn(w, "sliding-screens")) {
    const i = house.weights.findIndex(({ bolt }) => bolt !== null);
    if (i >= 0 && w.foes.length < 2) return goes(WEIGHTS[i]!, { x: WEIGHTS[i]!.x, z: 38.6 });
  }
  if (isOn(w, "inhale-trap")) {
    const { x } = hero;
    const i = [...house.flues.keys()].filter((k) => house.flues[k]!.bolt !== null).sort((a, b) => flatGap(FLUES[a]!.wheel, hero) - flatGap(FLUES[b]!.wheel, hero))[0];
    if (i !== undefined && w.foes.length && !house.flues.some(({ open }) => open > 0)) return goes(FLUES[i]!.wheel, { x: Math.min(x, 14), z: FLUES[i]!.wheel.z });
    if (!w.foes.length) return walks(w, draft, { x: 13.2, z: 24 });
  }
  if (isOn(w, "threshold")) {
    const one = w.bolts.find(({ kind }) => kind === "nailed-cloth" || kind === "seal-bar");
    // What has flown over the cloth and waits behind it keeps nobody from cutting it down.
    if (one && !w.foes.some((foe) => !isAloft(foe) && isClear(w, breast, [foe.x, foe.y + 1, foe.z]))) return goes(one, { x: 0, z: 18 });
  }
  if (isOn(w, "kept-bed") && isInhale(w) && breathOf(w) < 2.5 && !close) {
    const i = [...house.dampers.keys()].find((k) => house.dampers[k]!.bolt !== null && flatGap(DAMPERS[k]!.wheel, hero) < 12 && isClear(w, breast, [DAMPERS[k]!.wheel.x - DAMPERS[k]!.side * 0.4, DAMPERS[k]!.wheel.y, DAMPERS[k]!.wheel.z]));
    // Not every time: nobody minds the walls all the while.
    if (i !== undefined && Math.floor(w.dream / BREATH.every) % 2 === 1) return aimed(w, draft, DAMPERS[i]!.wheel);
  }
  // Over the ledge it runs, but not through what is about to come out of the flues.
  if (isOn(w, "ash-ledge") && !w.foes.some((foe) => !isAloft(foe) && flatGap(foe, hero) < 9)) {
    const t = breathOf(w);
    const next = ASH.find((one) => one.part === 3 && one.x - one.hw - 0.4 > hero.x && one.x - one.hw - hero.x < 4.5);
    if (t > SOOT.from - SOOT.warns - 0.9 && t < SOOT.from + SOOT.lasts && next && hero.on) return walks(w, draft, { x: hero.x, z: hero.z });
    return walks(w, draft, pathAt(w.level, w.s + 2.4));
  }
  // The spillway begins on the near side of the pit: from behind it he goes round.
  if (isOn(w, "grate-collapse") && hero.on?.tag !== "chute" && hero.y > Y.court - 0.2 && (hero.z > 24 || Math.abs(hero.x) > 1.2)) {
    const side = hero.x < 0 ? -1 : 1;
    return walks(w, draft, hero.z < 23.6 ? { x: 0, z: 23 } : Math.abs(hero.x) < 3 ? { x: side * 4.2, z: hero.z } : { x: side * 4.2, z: 22.6 });
  }
  if (isOn(w, "grate-collapse") || (isOn(w, "shaft-descent") && house.lift === null)) return w.foes.some((foe) => !isAloft(foe)) ? draft : walks(w, draft, pathAt(w.level, w.s + 2));
  return draft;
}
