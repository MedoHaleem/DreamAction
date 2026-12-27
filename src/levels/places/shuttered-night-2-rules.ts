import { tuneOf } from "../bars";
import { deal } from "../blows";
import { BREATH, breathOf, DARK, draughtAt, fullAt, isInhale } from "../breath";
import type { Queuer } from "../foes/queuer";
import { isAloft } from "../hits";
import { clamp, drawIn, flatGap, type Foe, headingTo, hurt, isClear, layZone, type Orders, passes, pathAt, type Spot, type World, type Zone } from "../world";
import { BIG_LAMP, DOME, DRAIN, JET, LUNG, LUNG_WHEELS, NEEDLES, PLUNGE, POOL_FLOOR, THEATRE, VALVES } from "./shuttered-bath";
import { Y } from "./shuttered-base";
import { PALMS, PANE, RAIL, STILL_KEY } from "./shuttered-keys";
import { aimed, hangs, isDone, isOn, isPressed, type Mark, mark, own, tug, walks } from "./shuttered-marks";
import { glideAt } from "./shuttered-night-1-rules";
import { S } from "./shuttered-way";

/** What only the second night does: in it the breath of the house moves light and water. */

export interface NightTwo {
  /** Shots since the last pane rang, the panes that have rung, and those that come down. */
  heard: number;
  rung: Spot[];
  panes: { at: Spot; left: number }[];
  /** The plate that shows somebody just now, by its place in `PLATES`, and the seconds since it came up. */
  plate: number | null;
  shows: number;
  /** Where the lamp on its rail hangs, in metres of the way. */
  rail: number;
  key: Mark;
  /** The big lamp of the theatre: the middle of its light on the floor. */
  lamp: { x: number; z: number };
  /** How high the water of the cold plunge stands, 0 to 1. */
  water: number;
  jets: (Zone | null)[];
  valves: Mark[];
  /** Seconds that the drain still draws, who has been caught by it, and how far the stair has run dry, 0 to 1. */
  drains: number;
  caught: Set<number>;
  dry: number;
  lung: Mark[];
}

/** What the marks stand. */
const STANDS = { key: 10, valve: 10, damper: 10 } as const;
/** In the wrong ward the lamps go out in the middle of the inhale. */
export const WRONG = { from: 1.3, lasts: 1.4, warns: 0.85 } as const;

export function create(w: World): NightTwo {
  const since = (beat: string): number | null => (isDone(w, beat) ? 99 : null);
  return {
    heard: 0, rung: [], panes: [], plate: null, shows: 0, rail: S.snuff + 3, key: { ...mark(), gone: since("still-key") }, lamp: bigLampAt(0), water: 1, jets: NEEDLES.map(() => null),
    valves: VALVES.map(() => ({ ...mark(), gone: since("great-drain") })), drains: 0, caught: new Set(), dry: isDone(w, "great-drain") ? 1 : 0, lung: LUNG_WHEELS.map(mark),
  };
}

const isBetweenMarks = (w: World, from: number, to: number): boolean => w.s >= from && w.s < to;
/** Whether the lamps go with the breath where he is: out as it is let go, or, in the wrong ward, as it is drawn. */
export const isDim = (w: World): boolean => isBetweenMarks(w, S.dark - 2, S.snuff) || isBetweenMarks(w, S.lamps - 4, S.flood) || isBetweenMarks(w, S.lung, S.boots);
export const isWrong = (w: World): boolean => isBetweenMarks(w, S.wrong + 2, S.chart);

export function step(w: World, two: NightTwo, dt: number): void {
  if (w.s < S.glass - 4 || w.s > S.flue + 8) return;
  const t = breathOf(w);
  palms(w, two, t, dt);
  plates(w, two, t, dt);
  rail(w, two, t, dt);
  key(w, two, dt);
  theatre(w, two);
  plunge(w, two, t);
  needles(w, two, t, dt);
  drain(w, two, dt);
  lung(w, two, dt);
}

// ---------- Behind the conservatory ----------

/** Every few shots one more pane over him rings, and with the next exhale all that rang come down. */
function palms(w: World, two: NightTwo, t: number, dt: number): void {
  two.panes = two.panes.filter((pane) => (pane.left -= dt) > -1.2);
  if (!isOn(w, "glass-rain")) {
    two.rung = [];
    return;
  }
  const { hero } = w;
  for (const event of w.events) if (event.kind === "shot") two.heard++;
  if (two.heard >= PANE.each) {
    two.heard = 0;
    const at = { x: clamp(Math.round(hero.x / 1.6) * 1.6, PALMS.x0 + 1, PALMS.x1 - 1), y: Y.ward, z: clamp(Math.round(hero.z / 1.6) * 1.6, PALMS.z0 + 1, PALMS.z1 - 1) };
    if (two.rung.length < PANE.most && !two.rung.some((one) => flatGap(one, at) < 1)) {
      two.rung.push(at);
      own(w, "pane-rings", { ...at, y: Y.ward + 4 }, 0.6);
    }
  }
  if (passes(t - dt, dt, BREATH.inhale + BREATH.hold - 0.2)) {
    for (const at of two.rung) {
      layZone(w, null, at, { kind: "house-pane", r: PANE.r, warn: PANE.warns, lasts: 0.2, damage: PANE.damage, tall: 2.4 });
      two.panes.push({ at, left: PANE.warns });
    }
    two.rung = [];
  }
  for (const { at, left } of two.panes) {
    if (!passes(left, dt, 0)) continue;
    own(w, "pane-falls", at, 0.8);
    for (const foe of [...w.foes]) if (!isAloft(foe) && flatGap(foe, at) < PANE.r + 0.4) deal(w, foe, "trap", { points: PANE.them });
  }
}

/** Those that a plate announces wait for the dark, and stand where it has shown them when the lamps come back. */
function plates(w: World, two: NightTwo, t: number, dt: number): void {
  if (two.plate !== null && (two.shows += dt) > 2.6) two.plate = null;
  if (!isOn(w, "plates")) return;
  const beat = w.beats["plates"]!;
  const next = beat.queue.find(({ own: has, after }) => typeof has?.plate === "number" && after === Infinity);
  if (next && passes(t - dt, dt, DARK.from + 0.1) && w.foes.length < 4) {
    two.plate = next.own!.plate as number;
    two.shows = 0;
    own(w, "plate-shows", w.hero, 0.8);
  }
  if (two.plate === null || !passes(t - dt, dt, DARK.from + DARK.lasts - 0.1)) return;
  beat.queue = beat.queue.map((one) => (one === next && one.own!.plate === two.plate ? { ...one, own: {}, after: w.time - beat.begun! } : one));
}

/** The lamp glides ahead on the inhale and back on the exhale. In its ring nobody stands but him. */
export const ringOf = (w: World, two: NightTwo): Spot => pathAt(w.level, two.rail);
function rail(w: World, two: NightTwo, t: number, dt: number): void {
  if (!isBetweenMarks(w, S.snuff - 4, S.keys + 4)) return;
  const to = clamp(w.s + 1.6 + RAIL.swings * glideAt(t), S.snuff + 1, S.keys + 2);
  two.rail += clamp(to - two.rail, -4 * dt, 4 * dt);
  const at = ringOf(w, two);
  if (!isOn(w, "light-on-a-rail")) return;
  const isOut = flatGap(w.hero, at) > RAIL.r;
  for (const foe of w.foes) {
    if (isAloft(foe)) continue;
    if (flatGap(foe, at) < RAIL.r + 0.4) tug(foe, headingTo(at, foe), 4.5);
    else if (isOut && foe.mood === "chase" && foe.pace.ahead > 0.5) tug(foe, foe.heading, tuneOf(foe).speed * 0.3);
  }
}

function key(w: World, two: NightTwo, dt: number): void {
  if (!isOn(w, "still-key")) {
    if (two.key.gone !== null) two.key.gone += dt;
    return;
  }
  hangs(w, two.key, STILL_KEY, "still-key", STANDS.key, 0.32, dt);
  if (two.key.gone !== null && two.key.gone > 0.8 && !w.foes.length && !w.beats["still-key"]!.queue.length) w.flags.add("key-40");
}

// ---------- The theatre and the baths ----------

/** One swing goes with the breath, and the other slowly across it, so that the light comes over every seat once. */
export const bigLampAt = (dream: number): { x: number; z: number } => ({ x: THEATRE.x + BIG_LAMP.swings * glideAt(dream % BREATH.every), z: THEATRE.z + Math.sin(dream * 0.23) * BIG_LAMP.swings * 0.75 });
function theatre(w: World, two: NightTwo): void {
  two.lamp = bigLampAt(w.dream);
  if (!isOn(w, "full-house")) return;
  for (const foe of w.foes) {
    if (foe.who !== "queuer") continue;
    const has = foe.own as Queuer;
    // Here it is not his eyes that hold them, but the lamp.
    if (flatGap(foe, two.lamp) < BIG_LAMP.r) [has.roused, has.unseen] = [0, 0];
    else has.roused = Math.max(has.roused, 0.12);
  }
}

/** The water runs out as the house draws in, and stands to his knees once it has let go. */
function plunge(w: World, two: NightTwo, t: number): void {
  two.water = 1 - fullAt(t);
  const { hero } = w;
  if (two.water > 0.45 && hero.on?.tag === "pool" && hero.dodging === null && isBetweenMarks(w, S.plunge - 4, S.needles + 4)) hero.slowed = Math.min(hero.slowed, PLUNGE.slows);
  for (const foe of w.foes) if (two.water > 0.45 && foe.who === "wellwalker" && foe.y < POOL_FLOOR + 0.5 && foe.mood === "chase" && foe.pace.ahead > 0.5) tug(foe, foe.heading, tuneOf(foe).speed * 0.2);
}

/** Each ring of pipes shoots once in every breath, and none of them in the held second. */
function needles(w: World, two: NightTwo, t: number, dt: number): void {
  two.jets = two.jets.map((zone) => (zone && w.zones.includes(zone) ? zone : null));
  if (!isBetweenMarks(w, S.needles - 6, S.drain) || w.won !== null) return;
  NEEDLES.forEach(({ x, from }, i) => {
    if (passes(t - dt, dt, (from - JET.warns + BREATH.every) % BREATH.every)) two.jets[i] = layZone(w, null, { x, y: Y.ward, z: 95 }, { kind: "house-jet", hw: JET.hw, hd: 5, warn: JET.warns, lasts: JET.lasts, damage: JET.damage, push: 4, tall: 2.4 });
    if (passes(t - dt, dt, from)) own(w, "jet", { x, y: Y.ward + 1, z: 95 }, 0.7);
  });
}

/** Three wheels, one after another. While the water of one runs out, everything goes towards the drain. */
function drain(w: World, two: NightTwo, dt: number): void {
  two.dry = clamp(two.dry + (isDone(w, "great-drain") || (two.drains > 0 && two.valves.every(({ gone }) => gone !== null)) ? dt / 6 : 0), 0, 1);
  if (!isOn(w, "great-drain")) {
    for (const one of two.valves) if (one.gone !== null) one.gone += dt;
    two.drains = Math.max(0, two.drains - dt);
    return;
  }
  const before = two.drains;
  two.drains = Math.max(0, two.drains - dt);
  if (before > 0 && two.drains === 0) two.caught.clear();
  two.valves.forEach((one, i) => {
    if (one.gone === null && one.bolt === null && two.drains > 0) return;
    if (!hangs(w, one, VALVES[i]!.at, "drain-wheel", STANDS.valve, 0.36, dt)) return;
    two.drains = DRAIN.lasts;
    own(w, "drain-opens", { x: DRAIN.x, y: Y.ward, z: DRAIN.z });
  });
  if (two.drains > 0) {
    const k = Math.min(1, DRAIN.lasts - two.drains, two.drains * 2);
    const middle = { x: DRAIN.x, z: DRAIN.z };
    const { hero } = w;
    drawIn(w, middle, DRAIN.him * k);
    if (flatGap(hero, middle) < DRAIN.bites && !two.caught.has(-1) && hurt(w, DRAIN.damage, middle)) {
      two.caught.add(-1);
      const way = headingTo(middle, { x: hero.x + 0.01, z: hero.z });
      [hero.kx, hero.kz] = [Math.sin(way) * 9, Math.cos(way) * 9];
    }
    for (const foe of [...w.foes]) {
      if (isAloft(foe) || two.caught.has(foe.id)) continue;
      if (flatGap(foe, middle) > DRAIN.bites) {
        if (!tuneOf(foe).rooted) tug(foe, headingTo(foe, middle), DRAIN.foes * k);
        continue;
      }
      two.caught.add(foe.id);
      own(w, "drain-bites", foe);
      deal(w, foe, "ram", { points: DRAIN.them, way: [0, 1, 0], push: 0, breaks: true });
    }
  }
  if (two.valves.every(({ gone }) => gone !== null) && two.drains === 0 && !w.foes.length && !w.beats["great-drain"]!.queue.length) w.flags.add("drained");
}

// ---------- The Vapour Dome ----------

/** As long as the house draws the little lung does too: only stone between them helps. A damper in the wall takes its breath away. */
export const isBehindStone = (w: World, foe: Foe): boolean => !isClear(w, [foe.x, foe.y + 0.6, foe.z], [w.hero.x, w.hero.y + 0.6, w.hero.z]);
function lung(w: World, two: NightTwo, dt: number): void {
  if (!isOn(w, "little-lung")) return;
  const champion = w.foes.find(({ who }) => who === "wheezer");
  if (champion) champion.guard = 0.65;
  two.lung.forEach((one, i) => {
    if (one.gone !== null && one.gone > LUNG.again) one.gone = null;
    if (!champion && one.bolt === null) return;
    if (!hangs(w, one, LUNG_WHEELS[i]!.at, "damper-wheel", STANDS.damper, 0.34, dt)) return;
    own(w, "flue-bites", LUNG_WHEELS[i]!.at);
    if (champion) deal(w, champion, "ram", { points: LUNG.damper, way: [0, 0, 1], push: 0.6, breaks: true });
  });
  if (!champion || !isInhale(w) || champion.mood === "rise" || champion.mood === "stagger" || flatGap(w.hero, champion) < 2.4 || isBehindStone(w, champion)) return;
  drawIn(w, champion, LUNG.draws * draughtAt(breathOf(w)));
}

// ---------- How the machine goes about it ----------

export function pilot(w: World, two: NightTwo, draft: Orders): Orders | null {
  const { hero } = w;
  const t = breathOf(w);
  if (w.s < S.glass || w.s > S.flue || isPressed(w)) return null;
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  const goes = (one: Mark, at: Spot, from: { x: number; z: number }): Orders => {
    if (one.bolt !== null && flatGap(at, hero) < 11 && isClear(w, breast, [at.x, at.y, at.z])) return aimed(w, draft, at);
    return walks(w, draft, from);
  };
  if (isOn(w, "still-key") && two.key.bolt !== null && w.foes.length < 3) return goes(two.key, STILL_KEY, { x: hero.x > 60 ? 62 : 52, z: hero.x > 60 ? -29.6 : -30.5 });
  if (isOn(w, "great-drain") && w.foes.length < 3) {
    const i = two.valves.findIndex(({ bolt }) => bolt !== null);
    if (i >= 0) {
      const { at, heading } = VALVES[i]!;
      return goes(two.valves[i]!, at, { x: at.x + Math.sin(heading) * 5, z: at.z + Math.cos(heading) * 5 });
    }
  }
  if (isOn(w, "little-lung") && isInhale(w)) {
    const i = two.lung.findIndex(({ bolt }) => bolt !== null);
    if (i >= 0 && Math.floor(w.dream / BREATH.every) % 2 === 1 && isClear(w, breast, [LUNG_WHEELS[i]!.at.x - Math.sign(LUNG_WHEELS[i]!.at.x - DOME.x) * 0.4, LUNG_WHEELS[i]!.at.y, LUNG_WHEELS[i]!.at.z])) return aimed(w, draft, LUNG_WHEELS[i]!.at);
  }
  // It waits before a ring of pipes until that has shot.
  if (isBetweenMarks(w, S.needles - 2, S.drain) && !w.foes.length) {
    const next = NEEDLES.find(({ x }) => x < hero.x - JET.hw - 0.2);
    if (next && hero.x - next.x < 2.6) {
      const till = (next.from - t + BREATH.every) % BREATH.every;
      if (till < 1.1 || till > BREATH.every - JET.lasts) return { ...draft, ahead: 0, right: 0 };
    }
  }
  return null;
}
