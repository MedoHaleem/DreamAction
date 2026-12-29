import { deal } from "../blows";
import { BREATH, breathOf, draughtAt, isInhale } from "../breath";
import { isAloft } from "../hits";
import { bring } from "../play";
import { clamp, drawIn, flatGap, headingTo, hurt, isClear, layZone, type Orders, passes, type Spot, type World } from "../world";
import { tuneOf } from "../bars";
import { BELLS, FALLS, LANES, SLEEPERS, STACKS, SWEEP } from "./shuttered-bells";
import { Y } from "./shuttered-base";
import { BOLTS, CARRIES, DRIFTS, ENGINE, FLIGHTS, SLATS, THROAT } from "./shuttered-lung";
import { aimed, hangs, isDone, isOn, isPressed, type Mark, mark, own, stands, takesDown, tug, walks } from "./shuttered-marks";
import { glideAt } from "./shuttered-night-1-rules";
import { S } from "./shuttered-way";

/** What only the third night does: in it the breath takes hold of him. */

export interface Bell {
  mark: Mark;
  /** Hits within this breath, and seconds since it last sounded. */
  hits: number;
  sounded: number;
  rung: boolean;
}
export interface NightThree {
  bolts: Mark[];
  /** The breath in which the last bolt broke: the next one lies bare only in a later one. */
  broke: number;
  /** Whom the slats have bitten in this breath; -1 is he. */
  bitten: Set<number>;
  bells: Bell[];
  strokes: number;
  /** Where the third bell is, along its swing, -1 to 1. */
  swing: number;
  struck: Set<number>;
  /** Heaps by their knots; and the seconds until each comes down, or null. */
  knots: Mark[];
  falls: (number | null)[];
  /** How many of the forty have woken, and which. */
  woken: Set<number>;
  /** And in which breath the last one did: one in each. */
  wokeIn: number;
  /** The lane that stays free with this breath. */
  free: number;
}

const STANDS = { bolt: 20, bell: 10, knot: 10 } as const;
const RINGS = 3;
const WAKES = 3;

export function create(w: World): NightThree {
  const since = (beat: string): Mark => ({ ...mark(), gone: isDone(w, beat) ? 99 : null });
  if (isDone(w, "bone-stacks")) STACKS.forEach((_, i) => w.off.add(`stack-${i}`));
  return {
    bolts: BOLTS.map(() => since("iron-lung")), broke: -1, bitten: new Set(),
    bells: ["first-night-bell", "nursery-of-doors"].map((beat) => ({ mark: mark(), hits: 0, sounded: 99, rung: isDone(w, beat) })), strokes: 0, swing: -1, struck: new Set(),
    knots: STACKS.map(() => since("bone-stacks")), falls: STACKS.map(() => null), woken: new Set(), wokeIn: -1, free: 1,
  };
}

const isBetweenMarks = (w: World, from: number, to: number): boolean => w.s >= from && w.s < to;
/** Nothing breathes from the last bolt until he has come to the cinders. */
export const isHushed = (w: World): boolean => isBetweenMarks(w, S.hush - 6, S.cinder - 4) && isDone(w, "iron-lung");
/** The foundry the second time: its fires are out. */
export const isCold = (w: World): boolean => isBetweenMarks(w, S.coal - 1, S.linen);

/** The doors of the six flues, thrown open while he is still above them: seconds between two, and how many. */
export const STOKES = { first: 0.8, every: 1.15, count: 6 } as const;
function stokes(w: World, dt: number): void {
  if (!isOn(w, "six-doors-below")) return;
  const since = w.time - w.beats["six-doors-below"]!.begun!;
  for (let i = 0; i < STOKES.count; i++) if (passes(since - dt, dt, STOKES.first + i * STOKES.every)) own(w, "fire-door", { x: 33, y: Y.foundry + 1, z: 58 });
}

export function step(w: World, three: NightThree, dt: number): void {
  stokes(w, dt);
  if (w.s < S.gauntlet || w.s > S.lift) return;
  const t = breathOf(w);
  throat(w, t);
  drifts(w, t);
  flights(w, t);
  engine(w, three, t, dt);
  rings(w, three, t, dt);
  sleepers(w, three, t);
  heaps(w, three, dt);
  sweeps(w, three, t, dt);
  lanes(w, three, t, dt);
}

// ---------- First round ----------

/** On the inhale he is dragged back; on the exhale it takes him along. A rib behind his back holds him by itself. */
function throat(w: World, t: number): void {
  const { hero } = w;
  if (!isBetweenMarks(w, S.throat + 1, S.drift + 2) || hero.z > THROAT.z1 - 1.5 || hero.z < THROAT.z0) return;
  const pull = draughtAt(t);
  if (pull > 0.1) drawIn(w, { x: hero.x, z: hero.z + 6 }, THROAT.back * pull);
  else if (pull < -0.1) drawIn(w, { x: hero.x, z: hero.z - 6 }, -THROAT.on * pull);
}
function drifts(w: World, t: number): void {
  DRIFTS.forEach(({ x, far, way }, i) => Object.assign(w.movers[`drift-${i}`]!.now, { x: x + far * way * glideAt(t) }));
}

/** Whether the air would carry him now, with so many seconds to spare. */
export const isCarried = (t: number, spare = 0): boolean => t >= CARRIES.from && t <= CARRIES.to - spare;
/** Outside its seconds the air stands against him at every edge, so that nobody runs into the dark by mistake. */
function flights(w: World, t: number): void {
  if (isCarried(t)) w.off.delete("air");
  else w.off.add("air");
  const { hero } = w;
  if (isCarried(t) || !hero.on || !isBetweenMarks(w, S.hung - 2, S.breathing + 1)) return;
  for (const { from, to } of FLIGHTS) {
    const way = headingTo(from, to);
    const [dx, dz] = [hero.x - from.x, hero.z - from.z];
    const on = dx * Math.sin(way) + dz * Math.cos(way);
    const aside = Math.abs(dx * Math.cos(way) - dz * Math.sin(way));
    if (on > -1.7 && on < 0.9 && aside < 2.8) drawIn(w, { x: hero.x - Math.sin(way) * 5, z: hero.z - Math.cos(way) * 5 }, 5.4);
  }
}

function engine(w: World, three: NightThree, t: number, dt: number): void {
  if (!isOn(w, "iron-lung")) {
    for (const one of three.bolts) if (one.gone !== null) one.gone += dt;
    return;
  }
  const breath = Math.floor(w.dream / BREATH.every);
  const next = three.bolts.findIndex(({ gone }) => gone === null);
  three.bolts.forEach((one, i) => {
    if (one.gone !== null) return void (one.gone += dt);
    if (i !== next || isInhale(w) || three.broke === breath) return takesDown(w, [one]);
    if (hangs(w, one, BOLTS[i]!, "lung-bolt", STANDS.bolt, 0.42, dt)) three.broke = breath;
  });
  if (next < 0) {
    if (!w.foes.length && !w.beats["iron-lung"]!.queue.length) w.flags.add("lung-stopped");
    return;
  }
  const pull = draughtAt(t);
  if (pull < 0.15) return three.bitten.clear();
  const { hero } = w;
  if (Math.abs(hero.y - SLATS.y) < 1.5) {
    const sheltered = !isClear(w, [SLATS.x - 1, SLATS.y + 0.6, SLATS.z], [hero.x, hero.y + 0.6, hero.z]);
    if (flatGap(hero, SLATS) < ENGINE.bites && !three.bitten.has(-1) && hurt(w, ENGINE.damage, SLATS)) {
      three.bitten.add(-1);
      [hero.kx, hero.kz] = [-11, 0];
      own(w, "slats-bite", SLATS);
    } else if (!sheltered && !three.bitten.has(-1)) drawIn(w, SLATS, ENGINE.him * pull);
  }
  for (const foe of [...w.foes]) {
    if (isAloft(foe) || tuneOf(foe).rooted || foe.who === "doorway" || three.bitten.has(foe.id)) continue;
    if (flatGap(foe, SLATS) > ENGINE.bites) tug(foe, headingTo(foe, SLATS), ENGINE.them * pull);
    else {
      three.bitten.add(foe.id);
      own(w, "slats-bite", foe);
      deal(w, foe, "ram", { points: ENGINE.bite, way: [-1, 0, 0], push: 2.5, breaks: true });
    }
  }
}

// ---------- Second round ----------

/** Two bells that want to be hit three times within one breath. */
function rings(w: World, three: NightThree, t: number, dt: number): void {
  (["first-night-bell", "nursery-of-doors"] as const).forEach((beat, i) => {
    const bell = three.bells[i]!;
    bell.sounded += dt;
    if (!isOn(w, beat)) return;
    if (bell.rung) {
      if (!w.foes.length && !w.beats[beat]!.queue.length) w.flags.add(`bell-${i + 1}`);
      return;
    }
    if (passes(t - dt, dt, dt)) bell.hits = 0;
    if (bell.mark.gone !== null && bell.mark.gone > 0.25) bell.mark = mark();
    if (!hangs(w, bell.mark, BELLS[i]!, "night-bell", STANDS.bell, BELLS[i]!.r, dt)) return;
    bell.hits++;
    bell.sounded = 0;
    if (bell.hits < RINGS) return;
    bell.rung = true;
    own(w, "bell-rings", BELLS[i]!);
  });
}

/** In the held second everything hears. Whoever moves then wakes the nearest one before him. */
function sleepers(w: World, three: NightThree, t: number): void {
  const { hero } = w;
  if (!isOn(w, "forty-sleepers") || three.woken.size >= WAKES || t < BREATH.inhale + 0.3 || t > BREATH.inhale + BREATH.hold) return;
  if (Math.hypot(hero.vx, hero.vz) < 1.6 && !w.events.some(({ kind }) => kind === "shot")) return;
  const breath = Math.floor(w.dream / BREATH.every);
  if (three.wokeIn === breath || w.foes.length > 1 || w.time - w.beats["forty-sleepers"]!.begun! < 2) return;
  const near = SLEEPERS.map(({ x, z }, i) => ({ i, x, z, far: Math.hypot(x - hero.x, z - hero.z) })).filter(({ i, z, far }) => !three.woken.has(i) && far > 4 && z > hero.z - 1).sort((a, b) => a.far - b.far)[0];
  if (!near) return;
  three.woken.add(near.i);
  three.wokeIn = breath;
  own(w, "sleeper-wakes", { x: near.x, y: Y.well + 0.6, z: near.z });
  bring(w, { who: "tucked", x: near.x + (near.x < hero.x ? 1.9 : -1.9), y: Y.well, z: near.z }, "forty-sleepers");
}

/** Heaps of beds on a wire: a shot at the knot, and what stood there lies where they stand. */
function heaps(w: World, three: NightThree, dt: number): void {
  three.falls = three.falls.map((left) => (left === null ? null : left - dt));
  if (!isOn(w, "bone-stacks")) {
    for (const one of three.knots) if (one.gone !== null) one.gone += dt;
    takesDown(w, three.knots);
    return;
  }
  STACKS.forEach(({ x, z, knot }, i) => {
    const at = { x, y: Y.well, z };
    if (hangs(w, three.knots[i]!, knot, "heap-knot", STANDS.knot, 0.36, dt)) {
      three.falls[i] = FALLS.warns;
      layZone(w, null, at, { kind: "house-heap", r: FALLS.r, warn: FALLS.warns, lasts: 0.25, damage: FALLS.him, tall: 2.4 });
    }
    const left = three.falls[i];
    if (left === null || left === undefined || left > 0 || left + dt <= 0) return;
    w.off.add(`stack-${i}`);
    own(w, "heap-falls", at);
    for (const foe of [...w.foes]) if (!isAloft(foe) && flatGap(foe, at) < FALLS.r + 0.4) deal(w, foe, "trap", { points: FALLS.them, breaks: true });
  });
}

/** Where the third bell is, and how high it hangs there. */
export const sweepAt = (swing: number): Spot => ({ x: BELLS[2]!.x + SWEEP.swings * swing, y: BELLS[2]!.y + swing * swing * 1.1, z: BELLS[2]!.z });
function sweeps(w: World, three: NightThree, t: number, dt: number): void {
  if (!isBetweenMarks(w, S.heap, S.bearers)) return;
  const before = three.swing;
  three.swing = isDone(w, "third-night-bell") ? three.swing * (1 - dt) : glideAt(t);
  if (!isOn(w, "third-night-bell")) return;
  if (passes(t - dt, dt, dt)) {
    three.strokes++;
    own(w, "bell-strikes", BELLS[2]!);
  }
  const fast = Math.abs(three.swing - before) / dt;
  if (fast < 0.12) three.struck.clear();
  else {
    const at = sweepAt(three.swing);
    const way = Math.sign(three.swing - before);
    const { hero } = w;
    if (flatGap(hero, at) < SWEEP.r + 0.32 && !three.struck.has(-1) && hurt(w, SWEEP.him, at)) {
      three.struck.add(-1);
      [hero.kx, hero.kz] = [way * SWEEP.push, hero.z < at.z ? -4 : 4];
      own(w, "bell-hits", hero);
    }
    for (const foe of [...w.foes]) {
      if (isAloft(foe) || three.struck.has(foe.id) || flatGap(foe, at) > SWEEP.r + 0.45) continue;
      three.struck.add(foe.id);
      own(w, "bell-hits", foe);
      deal(w, foe, "ram", { points: SWEEP.them, way: [way, 0, 0], push: 3, breaks: true });
    }
  }
  if (three.strokes >= RINGS && !w.foes.length && !w.beats["third-night-bell"]!.queue.length) w.flags.add("bell-3");
}

function lanes(w: World, three: NightThree, t: number, dt: number): void {
  if (!isOn(w, "carried-out") || w.hero.z < LANES.z0) return;
  if (!passes(t - dt, dt, BREATH.inhale + BREATH.hold - LANES.warns)) return;
  three.free = (three.free + 1 + (Math.floor(w.dream / BREATH.every) % 2)) % 3;
  LANES.x.forEach((x, i) => {
    if (i === three.free) return;
    layZone(w, null, { x, y: Y.well, z: (LANES.z0 + LANES.z1) / 2 }, { kind: "house-bearers", hw: LANES.hw, hd: (LANES.z1 - LANES.z0) / 2, warn: LANES.warns, lasts: LANES.lasts, damage: LANES.damage, tall: 1.6 });
  });
  own(w, "bearers-come", { x: -21, y: Y.well + 1, z: LANES.z1 });
}

// ---------- How the machine goes about it ----------

export function pilot(w: World, three: NightThree, draft: Orders): Orders | null {
  const { hero } = w;
  if (w.s < S.throat || w.s > S.choir) return null;
  const t = breathOf(w);
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  const sees = (at: Spot): boolean => isClear(w, breast, [at.x, at.y, at.z]);
  // At an edge it waits for the air.
  if (isBetweenMarks(w, S.hung, S.breathing) && !draft.dodge) {
    const next = FLIGHTS.find(({ from, to }) => {
      const way = headingTo(from, to);
      const on = (hero.x - from.x) * Math.sin(way) + (hero.z - from.z) * Math.cos(way);
      return on > -2.4 && on < 1 && Math.abs((hero.x - from.x) * Math.cos(way) - (hero.z - from.z) * Math.sin(way)) < 2.8;
    });
    if (next && !isCarried(t, 0.5)) return stands(draft);
    if (next) return walks(w, draft, next.to);
  }
  if (isOn(w, "iron-lung") && Math.abs(hero.y - ENGINE_FLOOR) < 1.5) {
    const i = three.bolts.findIndex(({ bolt }) => bolt !== null);
    if (i >= 0 && !isPressed(w)) return sees(BOLTS[i]!) && flatGap(BOLTS[i]!, hero) < 17 ? aimed(w, draft, BOLTS[i]!) : walks(w, draft, { x: 79, z: 24 });
    if (!w.foes.length) return walks(w, draft, { x: 78.6, z: 21 });
    if (isInhale(w) && flatGap(hero, SLATS) < 7) return walks(w, draft, { x: 74, z: clamp(hero.z, 16, 32) });
  }
  for (const [i, beat, from] of [[0, "first-night-bell", { x: -57, z: -22 }], [1, "nursery-of-doors", { x: -69.6, z: 31 }]] as const) {
    const bell = three.bells[i]!;
    if (!isOn(w, beat) || bell.rung || isPressed(w) || w.foes.length > 2) continue;
    if (sees(BELLS[i]!) && flatGap(BELLS[i]!, hero) < 14) return aimed(w, draft, BELLS[i]!);
    if (!w.foes.some((foe) => !isAloft(foe))) return walks(w, draft, from);
  }
  // From the corners of the last bell's hall the nearest metre of the way lies behind the wall: out by the door.
  if (isOn(w, "bars-above") && !w.foes.length && hero.z > 63 && Math.abs(hero.y - BELLS[2]!.y) < 9) return walks(w, draft, Math.abs(hero.x + 4) > 1 ? { x: -4, z: 66 } : { x: -4, z: 61 });
  // From the bay beside the cold flues the way lies behind a wall as well: back into the hall first.
  if (isDone(w, "cold-flues") && !w.foes.length && Math.abs(hero.y - Y.foundry) < 1.5 && hero.x > 29 && hero.x < 44 && hero.z > 0 && hero.z < 21) return walks(w, draft, hero.x > 33 && hero.z < 18 ? { x: Math.max(hero.x, 34), z: 20 } : { x: 27, z: 20 });
  if (isOn(w, "forty-sleepers") && !w.foes.length && t > BREATH.inhale - 0.15 && t < BREATH.inhale + BREATH.hold + 0.05) return stands(draft);
  if (isOn(w, "bone-stacks")) {
    const i = STACKS.findIndex((at, k) => three.knots[k]!.bolt !== null && w.foes.some((foe) => !isAloft(foe) && flatGap(foe, at) < FALLS.r) && flatGap(hero, at) > FALLS.r + 1 && sees(at.knot));
    if (i >= 0 && !isPressed(w)) return aimed(w, draft, STACKS[i]!.knot);
  }
  // Nobody stands for long where the great bell comes by.
  if (isOn(w, "third-night-bell") && Math.abs(hero.z - BELLS[2]!.z) < SWEEP.r + 0.5 && Math.abs(hero.x - BELLS[2]!.x) < SWEEP.swings + 1.6 && !draft.dodge) return walks(w, draft, { x: hero.x, z: BELLS[2]!.z + (hero.z > BELLS[2]!.z ? 4 : -4) });
  if (isOn(w, "third-night-bell") && !w.foes.length) return stands(draft);
  return null;
}
const ENGINE_FLOOR = SLATS.y;
