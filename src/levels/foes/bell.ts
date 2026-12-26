import type { FoeKind } from "../world";
import { barOf } from "../bars";
import { type Attack, type BossOwn, bossDanger, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes, DAZED, hasPiece, type Piece } from "../boss";
import { rowOf } from "../hits";
import { face, gapTo, go, wayTo } from "../minds";
import type { Doing } from "../../arena/shape";
import { ahead, blow, chance, clamp, type Foe, headingTo, hurt, layZone, moodOf, PLAIN, passes, shove, type Spot, smooth, strikeUp, turnTo, type Volume, type World, type Zone } from "../world";
import { shapes } from "./bell-shapes";
import { spots } from "./bell-spots";

/**
 * The Toll: a church bell on stone legs. Everything it does falls on the beat of the clock tower, a second long, so an
 * attack also begins on one. Its body is moved by the same clocks: whatever strikes is worked out here, from the seconds
 * of the attack, and `scripts/levels/creatures/bell-acts.ts` puts fist, ball and arms there.
 */

// ---------- Where and when it strikes ----------

/** Its second ring comes late enough that whoever threw himself through the first is on his feet again. */
export const TOLL = { seconds: 6.4, rings: [1, 4], from: 1.3, wide: 0.6, fast: 8, most: 13 } as const;
/** Each blow of a fist: when, how far ahead and to its left, and how wide it hurts. */
export const POUND = {
  seconds: 4.6,
  blows: [{ at: 1, ahead: 2.25, left: 0.5, r: 1.05, damage: 14 }, { at: 2, ahead: 2.25, left: -0.5, r: 1.05, damage: 14 }, { at: 3, ahead: 2.35, left: 0, r: 1.65, damage: 20 }],
} as const;
export const DROP = { seconds: 5.4, leaps: 0.86, locks: 1.35, lands: 2, r: 1.45 } as const;
export const THROW = { seconds: 4.2, locks: 0.45, out: 1, there: 1.45, back: 2, home: 2.6, near: 1, far: 10.4, r: 0.36 } as const;
export const SWEEP = { seconds: 3.7, winds: 0.8, from: 1, to: 1.95, reach: 4.5 } as const;
export const TWELVE = { seconds: 9.6, first: 1.5, every: 0.5, strokes: 12, turns: 0.36, hands: 10, near: 1.7, far: 12.4, half: 0.26, step: 0.25 } as const;

/** At its last mark it rings only so many, and after the fourth the gap comes back the way it went. */
const LAST = { strokes: 8, turns: 4 } as const;
export const strokesIn = (phase: number): number => (phase > 1 ? LAST.strokes : TWELVE.strokes);
/** How long it rings in all. */
export const ringsFor = (phase: number): number => TWELVE.seconds - (TWELVE.strokes - strokesIn(phase)) * TWELVE.every;
/** A mark on its bar: how long it stands and breaks, and when the piece comes off. */
export const BREAKS = { seconds: 1.8, at: 0.55 } as const;

/** The two hangers in which its yoke lies on the crown. */
export const BELL_PIECES = { left: { health: 300 }, right: { health: 300 } } as const satisfies Record<string, Piece>;
/**
 * As one of them breaks, the yoke's weight tears the bell round, once and as far as it takes for the crack to face him:
 * for `takes` seconds. It is dazed for as much longer.
 */
export const WHIRL = { takes: 0.5, round: Math.PI * 2 } as const;

/** The share of every hit that it feels from a mark on its bar until it has broken there. */
const HOLDS = 0.4;

/** How far the ball is out ahead of it, and how high its middle; null while it hangs in the bell. */
export function ballAt(at: number): { ahead: number; up: number } | null {
  const { out, there, back, home, near, far } = THROW;
  if (at < out || at >= home) return null;
  if (at < there) {
    const k = (at - out) / (there - out);
    // Out of the mouth in a low bow, and then skidding along the floor.
    return { ahead: near + (far - near) * (1 - (1 - k) ** 1.7), up: 0.3 + 0.55 * (1 - k) ** 2 + 0.25 * Math.sin(Math.PI * Math.min(1, k * 1.6)) };
  }
  if (at < back) return { ahead: far, up: 0.25 };
  const k = (at - back) / (home - back);
  return { ahead: far + (near - far) * k ** 1.6, up: 0.25 + 0.5 * k ** 5 };
}
/** How far it has turned to its left during the sweep: wound up to its right, and then once around. */
export function sweepAt(at: number): { twist: number; spin: number } {
  const { winds, from, to } = SWEEP;
  const k = clamp((at - from) / (to - from), 0, 1);
  return { twist: -0.8 * smooth(0.12, winds, at) * (1 - smooth(from - 0.03, from + 0.25, at)), spin: at < from ? 0 : Math.PI * 2 * k * k * (3 - 2 * k) };
}
/** Strokes that the hands of light have gone on by; at the last mark they go on and come back. */
export const hoursAt = (at: number, phase = 0): number => {
  const past = (at - TWELVE.first) / TWELVE.every;
  if (past < 0) return 0;
  const n = Math.min(strokesIn(phase) - 1, Math.floor(past));
  const gone = n + smooth(0, TWELVE.turns, (past - n) * TWELVE.every);
  return phase > 1 && gone > LAST.turns ? 2 * LAST.turns - gone : gone;
};
/** Which way the gap goes next, as a share of the way it set out on; it says so well before the stroke. */
export const leansAt = (at: number, phase: number): number => (phase > 1 ? 1 - 2 * smooth(LAST.turns - 1.4, LAST.turns - 0.7, (at - TWELVE.first) / TWELVE.every) : 1);
const HOUR = Math.PI / 6;

// ---------- Its mind ----------

export interface BellOwn extends BossOwn {
  /** An attack that has to come next: it rings twelve whenever it has changed. */
  must: string | null;
  /** Attacks that have to come in between before it may ring twelve a second time. */
  owes: number;
  /** Seconds until something reaches him, for whoever looks out for it. */
  due: number | null;
  /** Where the drop comes down. */
  spot: Spot | null;
  /** The zones it lays and moves itself, which go when the attack is broken off. */
  laid: number[];
  /** Which way the hands turn, and where the gap was at first. */
  turns: 1 | -1;
  gap: number;
  /** How often each attack has been. */
  seen: Record<string, number>;
  /** Seconds that it has been running: after him, or to where it rings twelve. */
  runs: number;
  /** Seconds since its last attack was over. */
  since: number;
  /** The middle of its dial; without it, where it arrived. */
  home: Spot;
  /** Seconds that it has been breaking at a mark, or null. */
  breaks: number | null;
  /** How the arms stood to him one step ago. */
  arm: number;
  /** A hanger has broken and tears it round: which way, and for how long already. */
  whirl: { t: number; way: 1 | -1 } | null;
  /** It has faltered or been dazed, and does not falter again before it has attacked. */
  steady: boolean;
}
type Bell = Foe<BellOwn>;

const find = (w: World, id: number | undefined): Zone | undefined => w.zones.find((zone) => zone.id === id);
const lay = (w: World, foe: Bell, at: Spot, more: Parameters<typeof layZone>[3]): Zone => {
  const zone = layZone(w, foe, at, more);
  foe.own.laid.push(zone.id);
  return zone;
};
function clear(w: World, foe: Bell): void {
  if (!foe.own.laid.length) return;
  w.zones = w.zones.filter(({ id }) => !foe.own.laid.includes(id));
  foe.own.laid = [];
}
/** Goes on towards him or back, as far as `gap` lies from what it wants, and turns after him. */
function follow(w: World, foe: Bell, dt: number, want: number, speed: number, turns = 0.07): void {
  const to = headingTo(foe, w.hero);
  face(foe, to, dt, turns);
  const go = clamp((gapTo(w, foe) - want) * 2.5, -0.6, 1) * speed * (Math.abs(turnTo(foe.heading, to)) < 0.9 ? 1 : 0);
  [foe.vx, foe.vz] = [Math.sin(foe.heading) * go, Math.cos(foe.heading) * go];
}
/** It runs at him for a moment when it is time for an attack that needs him close and he is not far off, and to the middle before it rings twelve. */
const RUN = { speed: 3.6, charge: 5, most: 0.9, eager: 2.5, home: 1.5, far: 9.5 } as const;
/** Never longer than this from one attack to the next, except on its way to the middle. */
const LULL = 2;
const CLOSE: readonly string[] = ["pound", "sweep"];
const FAR: readonly string[] = ["toll", "drop", "clapper"];
const wantsClose = ({ own }: Bell): boolean => {
  const often = (names: readonly string[]): number => names.reduce((sum, name) => sum + (own.seen[name] ?? 0), 0);
  return own.only === null && own.must === null && often(CLOSE) * 1.5 < often(FAR);
};
/** One that he has not seen yet is worth a longer run, and it sets out without a pause. */
const isEager = ({ own }: Bell): boolean => own.only === null && own.must === null && own.last !== null && CLOSE.some((name) => !own.seen[name]);
const mostOf = (foe: Bell): number => (isEager(foe) ? RUN.eager : RUN.most);
/** Where it has to go before its next attack, or null when it may begin. */
function errand(w: World, foe: Bell): number | null {
  const { own } = foe;
  if (own.must === "twelve" || own.only === "twelve") return own.runs >= RUN.home ? null : Math.hypot(own.home.x - foe.x, own.home.z - foe.z) > 1.5 ? headingTo(foe, own.home) : null;
  if (own.runs >= mostOf(foe) || (!wantsClose(foe) && !isEager(foe))) return null;
  const gap = gapTo(w, foe);
  // Too far off, or he has slipped away: then it does from here what reaches him.
  if (gap > RUN.far + (isEager(foe) ? 1.5 : 0)) own.runs = mostOf(foe);
  return gap > 4.6 && own.runs < mostOf(foe) ? wayTo(w, foe) : null;
}

/** It does what it must; otherwise, of all that would reach him now, what he has seen least. */
const free = (name: string) => (w: World, foe: Bell): boolean => {
  const { own } = foe;
  if (own.must !== null) return own.must === name;
  const often = (one: string): number => own.seen[one] ?? 0;
  if (isEager(foe) && CLOSE.some((one) => !often(one) && gapTo(w, foe) <= plan.attacks[one]!.far!)) return CLOSE.includes(name) && !often(name);
  if (own.runs > 0 && own.runs < mostOf(foe)) return CLOSE.includes(name) && CLOSE.every((other) => other === own.last || often(other) >= often(name));
  if (own.only !== null) return true;
  const gap = gapTo(w, foe);
  return Object.entries(plan.attacks).every(([other, { near = 0, far = 99, from }]) => from || other === own.last || gap < near || gap > far || often(other) >= often(name));
};

const toll: Attack<BellOwn> = {
  seconds: TOLL.seconds, warn: 1, near: 0, far: 13, weight: 1.1, may: free("toll"),
  step(w, foe, at, dt) {
    if (at < 0.6) face(foe, headingTo(foe, w.hero), dt, 0.06);
    for (const ring of TOLL.rings) {
      if (!passes(at - dt, dt, ring)) continue;
      blow(w, foe);
      // These go on even if it falters: sound cannot be called back.
      layZone(w, foe, foe, { kind: "bell-ring", warn: 0, lasts: (TOLL.most - TOLL.from) / TOLL.fast, damage: 14, r: TOLL.from, inner: TOLL.from - TOLL.wide, grows: TOLL.fast, push: 4 });
    }
  },
};

const pound: Attack<BellOwn> = {
  seconds: POUND.seconds, warn: 1, near: 0, far: 6.4, weight: 1.3, may: free("pound"),
  step(w, foe, at, dt) {
    const next = POUND.blows.find((one) => at < one.at);
    if (!next) return;
    // It comes after him while a fist goes up, and stands still from the moment its place is marked.
    const locks = next.at - 0.68;
    if (at < locks) follow(w, foe, dt, next.ahead, 4);
    if (passes(at - dt, dt, locks)) lay(w, foe, ahead(foe, next.ahead, next.left), { kind: "bell-fist", warn: next.at - at, lasts: 0.06, damage: next.damage, r: next.r, push: 5 });
    if (passes(at, dt, next.at)) blow(w, foe, ahead(foe, next.ahead, next.left));
  },
};

const drop: Attack<BellOwn> = {
  seconds: DROP.seconds, warn: DROP.lands, near: 3, far: 13, weight: 1.2, may: free("drop"),
  step(w, foe, at, dt) {
    const { own } = foe;
    if (at < DROP.leaps) face(foe, headingTo(foe, w.hero), dt, 0.08);
    // Stuck, it grinds round on its lip after him.
    if (at > DROP.lands + 0.4 && at < 3.8) face(foe, headingTo(foe, w.hero), dt, 0.04);
    if (passes(at - dt, dt, DROP.leaps)) {
      own.spot = { x: foe.x, y: foe.y, z: foe.z };
      lay(w, foe, foe, { kind: "bell-shadow", warn: DROP.lands - at, lasts: 0.06, damage: 22, r: DROP.r, push: 8 });
    }
    if (!own.spot || at < DROP.leaps || at >= DROP.lands + dt) return;
    const { spot } = own;
    const shadow = find(w, own.laid.at(-1));
    if (at < DROP.locks && w.hero.on) {
      // The shadow is quicker than he runs, but only until it stands still.
      const [dx, dz] = [w.hero.x - spot.x, w.hero.z - spot.z];
      const far = Math.hypot(dx, dz);
      const k = far > 1e-3 ? Math.min(1, (26 * dt) / far) : 0;
      [spot.x, spot.z] = [spot.x + dx * k, spot.z + dz * k];
      face(foe, headingTo(foe, w.hero), dt, 0.1);
    }
    if (shadow) [shadow.x, shadow.z] = [spot.x, spot.z];
    const left = Math.max(dt, DROP.lands - at);
    const speed = Math.min(1, dt / left) / Math.max(dt, 1e-4);
    [foe.vx, foe.vz] = [(spot.x - foe.x) * speed, (spot.z - foe.z) * speed];
    if (passes(at - dt, dt, DROP.lands)) blow(w, foe);
  },
};

const clapper: Attack<BellOwn> = {
  seconds: THROW.seconds, warn: THROW.out, near: 3.2, far: 11.5, weight: 1.2, may: free("clapper"),
  step(w, foe, at, dt) {
    if (at < THROW.locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, THROW.locks)) lay(w, foe, ahead(foe, (THROW.near + THROW.far) / 2 + 0.2), { kind: "bell-line", warn: THROW.out - at, lasts: THROW.home - THROW.out, damage: 0, hw: THROW.r + 0.32, hd: (THROW.far - THROW.near) / 2 + 0.2, turn: foe.heading });
    if (passes(at - dt, dt, THROW.out) || passes(at - dt, dt, THROW.back)) {
      blow(w, foe, ahead(foe, ballAt(at)!.ahead));
      foe.struck = false;
    }
    const [now, was] = [ballAt(at), ballAt(at - dt)];
    if (!now || foe.struck) return;
    const [dx, dz] = [w.hero.x - foe.x, w.hero.z - foe.z];
    const [on, aside] = [dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading), dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading)];
    const last = was?.ahead ?? now.ahead;
    const reach = THROW.r + 0.3;
    if (Math.abs(aside) > reach || on < Math.min(now.ahead, last) - reach || on > Math.max(now.ahead, last) + reach || Math.abs(w.hero.y - foe.y) > 1) return;
    // Lying still at the end of its rope it hurts nobody.
    if (at > THROW.there && at < THROW.back) return;
    const back = at >= THROW.back;
    foe.struck = hurt(w, back ? 12 : 16, ahead(foe, now.ahead + (back ? 0.6 : -0.6)), 5);
  },
};

const sweep: Attack<BellOwn> = {
  seconds: SWEEP.seconds, warn: SWEEP.from, near: 0, far: 6.4, weight: 1.3, may: free("sweep"),
  step(w, foe, at, dt) {
    if (at < 0.5) follow(w, foe, dt, 2.4, 4.4);
    if (passes(at - dt, dt, 0.15)) lay(w, foe, foe, { kind: "bell-sweep", warn: SWEEP.from - at, lasts: SWEEP.to - SWEEP.from, damage: 0, r: SWEEP.reach });
    const zone = find(w, own(foe).laid.at(-1));
    if (zone?.kind === "bell-sweep") [zone.x, zone.z] = [foe.x, foe.z];
    const { twist, spin } = sweepAt(at);
    // One arm to its left and one to its right: how far he is from the next that comes round, 0 to half a turn.
    const to = headingTo(foe, w.hero) - foe.heading - twist - spin - Math.PI / 2;
    const gap = to - Math.floor(to / Math.PI) * Math.PI;
    const passed = gap > own(foe).arm + Math.PI / 2 || gap < 0.14;
    foe.own.arm = gap;
    if (passes(at - dt, dt, SWEEP.from)) blow(w, foe);
    if (at < SWEEP.from || at > SWEEP.to - 0.1 || foe.struck || !passed) return;
    if (gapTo(w, foe) < SWEEP.reach && Math.abs(w.hero.y - foe.y) < 1.5) foe.struck = hurt(w, 18, foe, 8);
  },
};
const own = (foe: Bell): BellOwn => foe.own;

const twelve: Attack<BellOwn> = {
  seconds: TWELVE.seconds, warn: TWELVE.first, near: 0, far: 99, from: 1, weight: 1, may: (_, { own }) => own.must === "twelve" || own.only !== null,
  step(w, foe, at, dt) {
    const { own } = foe;
    const { near, far, half, first, every, hands } = TWELVE;
    const strokes = strokesIn(own.phase);
    if (at >= ringsFor(own.phase)) {
      strikeUp(w, foe, null);
      moodOf(foe, "chase");
      own.wait = plan.pause[own.phase]!;
      return;
    }
    if (at < 0.35) face(foe, headingTo(foe, w.hero), dt, 0.12);
    if (passes(at - dt, dt, 0.35)) {
      own.must = null;
      // He begins in the middle of the gap, and it goes the way that he is already running.
      own.gap = headingTo(foe, w.hero);
      const along = Math.cos(own.gap) * (w.hero.x - w.hero.was.x) - Math.sin(own.gap) * (w.hero.z - w.hero.was.z);
      own.turns = (Math.abs(along) > dt ? along : chance(w) - 0.5) > 0 ? 1 : -1;
      for (let i = 0; i < hands; i++) lay(w, foe, foe, { kind: "bell-hand", warn: first - at, lasts: every * strokes + 0.1, damage: 8, every: 1.2, hw: half, hd: (far - near) / 2, tall: 0.9 });
    }
    if (!own.laid.length) return;
    const gap = own.gap + own.turns * hoursAt(at, own.phase) * TWELVE.step * HOUR; // not a whole hour, or nobody could run along with it
    if (at < first + every * strokes) foe.heading += turnTo(foe.heading, gap) * (1 - 0.86 ** (dt * 60));
    // Ten hands and one mistake: whichever touches him, the others let him be for as long.
    const touched = Math.min(...own.laid.map((id) => find(w, id)?.hit ?? Infinity));
    if (touched === 0) {
      // The hand takes him along towards the gap, so that whoever is caught between two of them comes out again.
      const his = headingTo(foe, w.hero);
      const side = Math.sign(turnTo(his, gap));
      shove(w, { x: w.hero.x - Math.cos(his) * side, z: w.hero.z + Math.sin(his) * side }, 11);
    }
    own.laid.forEach((id, i) => {
      const zone = find(w, id);
      if (zone && touched < Infinity) zone.hit = touched;
      // The first touch is the one that hurts: six seconds in the wrong place must not cost him the fight.
      if (zone && touched === 0) zone.damage = Math.max(1, Math.floor(zone.damage / 2));
      if (!zone) return;
      const way = gap + (i + 1.5) * HOUR; // a gap three hours wide, and he in the middle of it
      const middle = (near + far) / 2;
      [zone.x, zone.z, zone.turn] = [foe.x + Math.sin(way) * middle, foe.z + Math.cos(way) * middle, way];
    });
    for (let i = 0; i < strokes; i++) if (passes(at - dt, dt, first + i * every)) blow(w, foe);
  },
};

/** How much faster it goes at each mark. */
const HASTE = [1, 1.2, 1.4] as const;
const plan: BossPlan<BellOwn> = {
  attacks: { toll, pound, drop, clapper, sweep, twelve },
  keeps: 3.4,
  pause: [0.6, 0.35, 0.45],
  falters: 650,
  pieces: BELL_PIECES,
  hide: 0.45,
  turns: 0.05,
  changes(_, foe) {
    // Never twelve and at once twelve again: when he has been that quick, two others come in between. So they do after
    // the last mark: there the dial's own hand begins to tick, and that has to be seen first.
    if (foe.own.phase > 1 || (foe.own.last === "twelve" && foe.own.must === null)) foe.own.owes = 2;
    else foe.own.must = "twelve";
    foe.own.breaks = 0;
    foe.own.runs = 0;
    foe.own.wait = Math.min(foe.own.wait, 0.3);
  },
  snaps(_, foe, piece) {
    // Lying down it stays as it lies.
    if (foe.mood !== "stagger") foe.own.whirl = { t: 0, way: piece === "left" ? 1 : -1 };
  },
};
/** Round once and on to him, slower and slower. */
function whirls(w: World, foe: Bell, dt: number): void {
  const { whirl } = foe.own;
  if (!whirl) return;
  if (foe.mood !== "stagger") {
    foe.own.whirl = null;
    return;
  }
  const { takes, round } = WHIRL;
  const left = (t: number): number => (1 - Math.min(1, t / takes)) ** 2;
  const [was, is] = [left(whirl.t), left((whirl.t += dt))];
  // What is missing to him is spread over the whole of it.
  const missing = turnTo(foe.heading + whirl.way * round * was, headingTo(foe, w.hero));
  foe.heading += whirl.way * round * (was - is) + missing * (1 - is / Math.max(was, 1e-6));
  if (whirl.t >= takes) foe.own.whirl = null;
}

/** It stands and something of it breaks off. For the level: the hands of the dial move on once. */
function breaking(w: World, foe: Bell, dt: number): void {
  const { own } = foe;
  const at = (own.breaks! += dt);
  [foe.vx, foe.vz] = [0, 0];
  face(foe, headingTo(foe, w.hero), dt, 0.05);
  if (passes(at - dt, dt, BREAKS.at)) {
    w.flags.add(`bell ${own.phase}`);
    w.events.push({ kind: "own", what: "bell-mark", x: foe.x, y: foe.y, z: foe.z });
  }
  if (at >= BREAKS.seconds) own.breaks = null;
}

/** Seconds until the next thing it has let go of, or is about to, reaches him. */
function due(w: World, foe: Bell): number | null {
  const first = bossDanger(foe, plan);
  const gap = gapTo(w, foe);
  const rings = w.zones.filter(({ kind, by }) => kind === "bell-ring" && by === foe.id).map(({ r = 0 }) => (gap - r - 0.2) / TOLL.fast).filter((s) => s > -0.05);
  if (rings.length) return Math.min(...rings);
  const { attack, at } = foe;
  if (attack === "pound") return POUND.blows.find((one) => at < one.at) ? POUND.blows.find((one) => at < one.at)!.at - at : null;
  if (attack === "clapper") {
    if (at < THROW.out) return THROW.out - at + clamp((gap - 1) / 32, 0, 0.3);
    if (at > THROW.there && at < THROW.back) return THROW.back - at + clamp((THROW.far - gap) / 20, 0, 0.45);
  }
  return attack === "toll" || attack === "twelve" ? null : first;
}

/** Seconds until each blow it has still to come in the attack it is at, and until the rings that are out reach him: for whoever else means to strike him. */
export function blowsLeft(w: World, foe: Foe): number[] {
  const { attack, at } = foe;
  const gap = gapTo(w, foe);
  const reaches = (far: number): number => Math.max(0, far - TOLL.from) / TOLL.fast;
  const comes = attack === "toll" ? TOLL.rings.map((s) => s + reaches(gap)) : attack === "pound" ? POUND.blows.map((one) => one.at) : attack === "drop" ? [DROP.lands]
    : attack === "clapper" ? [THROW.out, THROW.there, THROW.back, THROW.home] : attack === "sweep" ? [SWEEP.from, SWEEP.to] : [];
  return [...comes.map((s) => s - at), ...w.zones.filter(({ kind, by }) => kind === "bell-ring" && by === foe.id).map(({ r = 0 }) => (gap - r) / TOLL.fast)].filter((s) => s > -0.6);
}

/** The middle of its crack and of its two hangers in an act, in its own metres. */
export function spotsOf({ act, t }: Doing): readonly (readonly [left: number, up: number, ahead: number])[] {
  const { seconds, rows } = spots[act] ?? spots.idle!;
  const at = seconds > 0 ? clamp((t ?? 0) / seconds, 0, 1) * (rows.length - 1) : 0;
  const [from, to] = [rows[Math.floor(at)]!, rows[Math.ceil(at)]!];
  return [0, 1, 2].map((k) => [0, 1, 2].map((i) => from[k * 3 + i]! + (to[k * 3 + i]! - from[k * 3 + i]!) * (at % 1)) as unknown as [number, number, number]);
}
/** Bronze from the lip to the crown, its feet and the yoke; the crack only for whoever stands before it. */
function volumes(foe: Foe, w: World): Volume[] {
  const { tune } = bell;
  const doing = bell.doing(foe, w);
  const [, , low, high, lower, middle, upper] = rowOf(w, foe);
  const tall = high - low;
  const drum = (out: number, share: number, r: number): Volume => ({ ...ahead(foe, out, 0, low + tall * share), r });
  const list = [drum(lower, 0.1, 0.75), drum(lower, 0.33, 1.2), drum(middle, 0.55, 1.02), drum(upper, 0.74, 0.72), drum(upper, 0.92, 0.34)];
  const [crack, ...hangers] = spotsOf(doing).map(([left, up, forth]) => ahead(foe, forth, left, up));
  const { twist, spin } = foe.attack === "sweep" ? sweepAt(foe.at) : { twist: 0, spin: 0 };
  if (Math.abs(turnTo(foe.heading + twist + spin, headingTo(foe, w.hero))) < 1.65) list.push({ ...crack!, r: tune.weakRadius, weak: true });
  (["left", "right"] as const).forEach((piece, i) => {
    if (hasPiece(foe as Bell, piece)) list.push({ ...hangers[i]!, r: 0.32, piece });
  });
  return list;
}

export const bell: FoeKind = {
  tune: { ...PLAIN, radius: 1.3, weakRadius: 0.5, faces: 1, health: 2900, speed: 1.6, rise: 3.4, near: 11.5, stagger: 2.6, reach: 2.3, damage: 14, tall: 4.2, heavy: true },
  shapes,
  boss: { title: "The Toll", marks: [0.66, 0.33], ends: 4.9 },
  // From its level: `home`, the middle of the dial.
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own, BELL_PIECES), runs: 0, since: 0, home: (own?.home as Spot | undefined) ?? { x: foe.x, y: foe.y, z: foe.z }, must: null, owes: 0, due: null, spot: null, laid: [], turns: 1, gap: 0, seen: {}, breaks: null, arm: 0, whirl: null, steady: false } satisfies BellOwn),
  think(w, foe, dt) {
    const { own } = foe as Bell;
    whirls(w, foe as Bell, dt);
    if (own.breaks !== null && foe.mood === "chase") {
      clear(w, foe);
      breaking(w, foe, dt);
      [own.due, own.since] = [null, 0];
      return;
    }
    let now = false;
    if (foe.attack === null) {
      clear(w, foe);
      own.spot = null;
      own.since = foe.mood === "chase" ? own.since + dt : 0;
      // Whatever it begins, it begins on a beat.
      const beat = Math.floor(w.dream) !== Math.floor(w.dream - dt);
      if (own.wait <= dt && !beat) own.wait = dt * 1.5;
      // The last beat that is not too late: whatever reaches him from here.
      now = beat && own.must === null && own.since > dt && own.since + 1 > LULL;
      if (now) [own.runs, own.wait] = [gapTo(w, foe) <= 6.4 ? own.runs : RUN.eager, 0];
    } else {
      own.since = 0;
      if (foe.at > 1) own.steady = false;
    }
    // Even if that was the last one, as when it faltered before it rang.
    if (foe.attack === null && own.must !== null && own.last === own.must) own.last = null;
    const [before, heading] = [foe.attack, foe.heading];
    const way = !now && foe.attack === null && foe.mood === "chase" && (own.wait <= dt * 2 || (own.must === null && isEager(foe as Bell))) ? errand(w, foe as Bell) : null;
    if (way !== null) own.wait = dt * 2.5;
    bossMind(w, foe, dt, plan);
    if (way !== null && foe.attack === null) {
      own.runs += dt;
      foe.heading = heading;
      face(foe, way, dt, 0.09);
      if (Math.abs(turnTo(foe.heading, way)) < 1) go(foe, way, 1, 0, isEager(foe as Bell) ? RUN.charge / HASTE[own.phase]! : RUN.speed);
    }
    if (foe.attack === null) [foe.vx, foe.vz] = [foe.vx * HASTE[own.phase]!, foe.vz * HASTE[own.phase]!];
    if (foe.attack !== null || foe.mood !== "chase") own.runs = 0;
    if (foe.attack !== null && before === null && own.owes > 0 && --own.owes === 0) own.must = "twelve";
    if (foe.attack !== null && before === null) own.seen[foe.attack] = (own.seen[foe.attack] ?? 0) + 1;
    own.due = due(w, foe);
  },
  takes(w, foe, it) {
    const { own } = foe as Bell;
    // At a mark it holds itself together until it has broken: nobody shoots it through two of them at once.
    const holds = own.breaks !== null || barOf(foe).marks.filter((mark) => foe.health <= mark * barOf(foe).health).length > own.phase ? HOLDS : 1;
    // What breaks there does not falter as well, and loses no hanger until it stands again.
    if (own.breaks !== null) {
      let cost = it.points * (it.weak ? holds : plan.hide * holds);
      for (const [name, points] of Object.entries(it.pieces ?? {})) {
        const taken = clamp(points, 0, Math.max(0, (own.pieces[name] ?? 0) - 1));
        own.pieces[name] = (own.pieces[name] ?? 0) - taken;
        cost += taken * 0.5 * holds;
      }
      return cost;
    }
    // While it struggles to get its lip out of the floor, its crack is stretched wide open.
    const cost = bossTakes(w, foe as Bell, it.weak && foe.attack === "drop" && foe.at > DROP.lands + 0.6 && foe.at < 4.7 ? { ...it, points: it.points * 1.5 } : it, plan);
    if (foe.mood === "stagger") own.steady = true;
    else if (own.steady) own.sore = 0;
    if (own.whirl?.t === 0 && own.dazed !== null) own.dazed = DAZED.breaks + WHIRL.takes;
    return cost * holds;
  },
  // It has a body for every part of the fight: `walk`, `walk2` after the first mark, `walk3` after the second.
  doing(foe) {
    const { phase, breaks } = foe.own as BellOwn;
    if (breaks !== null && foe.mood === "chase") return { act: phase > 1 ? "breaks2" : "breaks", t: breaks };
    const now = bossDoing(foe);
    return phase > 0 && now.act !== "rise" ? { act: `${now.act}${phase + 1}`, t: now.t } : now;
  },
  danger: ({ own }) => (own as BellOwn).due,
  // Up in the air nobody reaches it, and it pushes nobody aside.
  aloft: ({ attack, at }) => attack === "drop" && at > DROP.leaps + 0.12 && at < DROP.lands - 0.02,
  volumes,
  falls: clear,
};
