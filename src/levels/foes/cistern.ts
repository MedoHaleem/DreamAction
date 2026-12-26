import { type Attack, bossDanger, bossDoing, bossMind, type BossOwn, bossOwn, type BossPlan, bossTakes, hasPiece, type Piece, piecesLeft } from "../boss";
import { footing } from "../ground";
import { rowOf } from "../hits";
import {
  ahead, blow, chance, clamp, type Foe, type FoeKind, headingTo, hurt, inZone, isSafe, layZone, leadOn, lob, near, passes, PLAIN, roomTo, smooth, type Spot, throwBolt, turnTo, type Volume, type World,
} from "../world";
import { SPOTS } from "./cistern-clasps";
import { shapes } from "./cistern-shapes";

/**
 * The Cistern: a water tower that walks. Its feet are part of the rules. Each stands somewhere on the roof until it takes a
 * step, and the picture puts the legs where they are, so that nothing slides and a stomp hurts exactly where the foot comes down.
 * Its roof may lean while it fights: whatever it puts on the floor lies on that slope, and its water runs down it.
 */

/** Where its feet stand when it stands straight, in its own metres, [to its left, ahead]: front left, front right, back left, back right. */
export const STANCE: readonly (readonly [left: number, forth: number])[] = [[2.05, 2.15], [-2.05, 2.15], [2.05, -2.15], [-2.05, -2.15]];
/** The way to a foot, from straight ahead towards its left. */
const bearingOf = (leg: number): number => Math.atan2(STANCE[leg]![0], STANCE[leg]![1]);

/** Seconds and metres that its rules and its movements share. */
export const CISTERN = {
  /** Four times: a foot goes up, a place is marked, the foot comes down, and it stays there a moment. */
  stomp: { first: 0.15, every: 1, marks: 0.2, falls: 0.78, hits: 0.9, count: 4, r: 1.3, seconds: 5.5, reach: 2.95, high: 2.1 },
  /** Both pipes from far outside to inside, across one another. */
  jets: { aims: 0.35, from: 1.1, to: 3.5, out: 0.95, over: -0.36, range: 12, seconds: 5.2 },
  flood: { marks: 0.3, pours: 1.2, ends: 2.5, speed: 6.6, lane: 5, start: 2.3, runs: 14.5, seconds: 4.8 },
  squat: { marks: 0.45, lifts: 0.62, drops: 0.95, leap: 4, from: 1.2, to: 2.15, r: 5.2, up: 3.35, seconds: 4.5 },
  /** High and steep: what comes down is over its ring from the height of his head on. */
  lob: { at: [0.95, 1.3, 1.65, 2], flies: 1.6, weight: 20, r: 1.25, seconds: 3.5 },
  gulp: { opens: 0.95, sucks: 1.1, bites: 4.1, mouth: 2.2, r: 1.35, full: 4.6, shuts: 7.1, seconds: 7.8 },
  /** At each mark on its bar: it holds its breath, something gives, and it settles as it stands from then on. */
  breaks: { gives: 0.62, seconds: 1.6 },
} as const;

/** The clasps of the two hoops round its barrel. Each that snaps lets the crack in its belly gape wider by so much of what it was. */
export const CLASPS = { upper: { health: 250 }, lower: { health: 250 } } as const satisfies Readonly<Record<string, Piece>>;
export const WIDENS = 0.4;
const CRACK = 0.6;
const CLASP = 0.36;

/** How much steeper than level the floor under it is, for each metre to +x and to +z. */
export function slopeOf({ on }: Pick<Foe, "on">): { x: number; z: number } {
  if (!on || on.shape !== "box" || !on.rise || on.mover !== undefined) return { x: 0, z: 0 };
  const [steep, turn] = [on.rise / (2 * on.hd), on.turn ?? 0];
  return { x: steep * Math.sin(turn), z: steep * Math.cos(turn) };
}
/** How high its floor lies at a place, also beyond the edge of it. */
export function groundAt(foe: Pick<Foe, "on" | "x" | "y" | "z">, { x, z }: { x: number; z: number }): number {
  const slope = slopeOf(foe);
  return foe.y + (x - foe.x) * slope.x + (z - foe.z) * slope.z;
}
/** What a slope does: metres a second at which a puddle runs down it, and the share by which its suction loses uphill and gains downhill, for each metre of fall to a metre. */
const DRAINS = { puddle: 5.2, gulp: 3.4 } as const;

/** How far a sweeping jet stands off straight ahead, for the pipe on its left; the other one is its mirror. */
export const jetAngle = (t: number): number => {
  const { from, to, out, over } = CISTERN.jets;
  return out + (over - out) * smooth(from, to, t);
};
/** Metres of water that have left the pipe by then. */
export const jetLong = (t: number): number => {
  const { from, to, range } = CISTERN.jets;
  return t < from ? 0 : t > to + 0.15 ? 0 : range * Math.min(1, (t - from) / 0.22);
};
/** Where a jet leaves its pipe: to its left, up, ahead. */
export const jetFrom = (angle: number, side: 1 | -1): readonly [number, number, number] => [side * (2.05 + Math.sin(angle) * 1.02), 2.3, Math.cos(angle) - 0.12];
/** How far it has turned about itself, once round. */
export const whirlAt = (t: number): number => {
  const { from, to } = CISTERN.squat;
  const k = clamp((t - from) / (to - from), 0, 1);
  // Quickly into it, and slowly out.
  return Math.PI * 2 * (1 - (1 - k) ** 2 * (1 + 2 * k * 0.4)) * smooth(0, 0.12, k + 0.02);
};

/** The water of a spinning pipe hangs behind it, more the further out it is: by so many seconds. */
export const whipLag = (far: number): number => 0.11 * clamp((far - 3) / (CISTERN.squat.r - 3), 0, 1);

export interface Foot extends Spot {
  was: Spot;
  /** The heading its plate has. */
  turn: number;
  /** Its step: from where to where, and how far it is in it; null while it stands. */
  step: { from: Spot; to: Spot; t: number; lasts: number; high: number } | null;
  /** An attack moves this one. */
  taken: boolean;
}
export interface CisternOwn extends BossOwn {
  feet: Foot[];
  /** The water in it leans: forward and to its left, and how fast that changes. */
  water: { fore: number; left: number; vFore: number; vLeft: number };
  /** The foot that stomps, and where it will come down. */
  stomp: { leg: number; to: Spot | null; from: Spot } | null;
  /** Waves that have already thrown him. */
  thrown: Set<number>;
  /** Seconds until water that is already on its way reaches him, if he stays where he is. */
  due: number | null;
  /** The speed of its leap. */
  leap: [number, number];
  heading: number;
  /** Radians a second, now. */
  turning: number;
  before: { vx: number; vz: number };
  bitten: boolean;
  /** The jets of this attack that have already met him. */
  wet: Set<number>;
  /** Seconds since it began to break at a mark, and how worn it is: 0 whole, 1 after the first mark, 2 after the second, and between them for a moment. */
  breaks: number | null;
  worn: number;
  /** How often he has seen each of its attacks. */
  seen: Record<string, number>;
  /** How far the crack has widened for the clasps that are gone: 0 to 2. */
  wide: number;
}
type Cistern = Foe<CisternOwn>;

/** A place in its own metres, on the floor or so far above it. */
const at = (foe: Foe, [left, forth]: readonly [number, number], up = 0): Spot => {
  const spot = ahead(foe, forth, left);
  return { ...spot, y: groundAt(foe, spot) + up };
};
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const own = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });

// ---------- Its feet ----------

/** Radians in a second: as fast as such legs can walk round. */
const [TURNS, TURNS_STOMPING] = [1.4, 1.5];
/** The more it has lost, the more it hurries: how much faster it walks, turns and steps in each part of the fight. */
const HASTE = [1, 1.25, 1.5] as const;
const hasteOf = (foe: Cistern): number => HASTE[Math.min(2, foe.own.phase)]!;
/** The leg that suffers: it drags further with every mark. */
const LAME = 2;
const STEP_RULES = { lasts: 0.46, high: 0.42, carry: 0.36, far: 0.5, still: 0.3 } as const;

/** Lets its feet follow its body: two that stand across from one another go together, and never all four. */
function tread(w: World, foe: Cistern, dt: number): void {
  const { feet } = foe.own;
  const turning = dt > 0 ? turnTo(foe.own.heading, foe.heading) / dt : 0;
  foe.own.heading = foe.heading;
  const fast = Math.max(Math.hypot(foe.vx, foe.vz), Math.abs(turning) * 1.2);
  /** Where a foot belongs if the body goes on like this for so many seconds. */
  const home = (i: number, later: number): Spot => {
    const heading = foe.heading + clamp(turning * later, -0.9, 0.9);
    return ahead({ x: foe.x + foe.vx * later, y: foe.y, z: foe.z + foe.vz * later, heading }, STANCE[i]![1], STANCE[i]![0]);
  };
  feet.forEach((foot, i) => {
    foot.was = { x: foot.x, y: foot.y, z: foot.z };
    if (foot.taken) return;
    const { step } = foot;
    if (!step) {
      foot.y = groundAt(foe, foot);
      return;
    }
    step.t += dt;
    const k = Math.min(1, step.t / step.lasts);
    if (k < 0.6) step.to = home(i, step.lasts - step.t + (fast > 0.2 ? STEP_RULES.carry : 0));
    const over = smooth(0, 1, k);
    [foot.x, foot.z] = [step.from.x + (step.to.x - step.from.x) * over, step.from.z + (step.to.z - step.from.z) * over];
    foot.y = groundAt(foe, foot) + step.high * Math.sin(Math.PI * k ** 0.8);
    foot.turn += turnTo(foot.turn, foe.heading + turning * (step.lasts - step.t)) * smooth(0, 1, k);
    if (k < 1) return;
    [foot.step, foot.y] = [null, groundAt(foe, foot)];
    own(w, "cistern-step", foot, step.high);
  });
  // Who goes next is asked once all of them have moved, and the foot that is furthest from where it belongs is asked first.
  const wrongs = feet.map((foot, i) => (foot.taken || foot.step ? 0 : flat(foot, home(i, 0))));
  const begin = (i: number, lasts: number, high: number): void => {
    const { x, z } = feet[i]!;
    feet[i]!.step = { from: { x, y: foe.y, z }, to: home(i, lasts), t: 0, lasts, high };
  };
  const worst = wrongs.indexOf(Math.max(...wrongs));
  const far = wrongs[worst]!;
  if (feet.some(({ taken }) => taken)) {
    // While one of them stomps, the others follow one by one, and only when they have to.
    if (far > 0.45 && feet.every(({ step }) => !step)) begin(worst, 0.24, 0.3);
    return;
  }
  const quick = Math.abs(turning) > 0.5;
  const goes = (i: number): void => begin(i, (wrongs[i]! > 0.9 || quick ? 0.3 : STEP_RULES.lasts) / hasteOf(foe) ** 0.6, Math.min(STEP_RULES.high, 0.12 + wrongs[i]! * 0.5) * (i === LAME ? 1 - 0.4 * foe.own.phase : 1));
  if (feet.every(({ step }) => !step)) {
    if (far >= (fast > 0.2 ? STEP_RULES.far : STEP_RULES.still)) goes(worst);
    return;
  }
  // The one across from it follows a moment later.
  feet.forEach(({ step }, i) => {
    if (step && step.t > 0.04 && step.t < 0.14 && !feet[3 - i]!.step && wrongs[3 - i]! > 0.2) goes(3 - i);
  });
}
/** Puts all four where they belong, at a moment in which the picture does not show them on the ground. */
function gather(foe: Cistern): void {
  foe.own.feet.forEach((foot, i) => Object.assign(foot, at(foe, STANCE[i]!), { turn: foe.heading, step: null, taken: false }));
}

/** The water in the tank, a pendulum that its body drags along. */
function slosh(foe: Cistern, dt: number): void {
  const { water, before } = foe.own;
  if (dt <= 0) return;
  const [ax, az] = [clamp((foe.vx - before.vx) / dt, -14, 14), clamp((foe.vz - before.vz) / dt, -14, 14)];
  Object.assign(before, { vx: foe.vx, vz: foe.vz });
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const [fore, left] = [ax * sin + az * cos, ax * cos - az * sin];
  water.vFore += (-fore * 0.35 - water.fore * 22 - water.vFore * 1.7) * dt;
  water.vLeft += (-left * 0.35 - water.left * 22 - water.vLeft * 1.7) * dt;
  water.fore = clamp(water.fore + water.vFore * dt, -0.2, 0.2);
  water.left = clamp(water.left + water.vLeft * dt, -0.2, 0.2);
}

// ---------- Its attacks ----------

/** Seconds from now until something first happens that is worked out ahead of its time, or null if it does not within `most`. */
function soonest(most: number, happens: (later: number) => boolean): number | null {
  for (let later = 0; later <= most; later += 0.05) if (happens(later)) return later;
  return null;
}
const sooner = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));

const turn = (foe: Cistern, to: number, dt: number, share: number): void => void (foe.heading += turnTo(foe.heading, to) * (1 - (1 - share) ** (dt * 60)));

const stomp: Attack<CisternOwn> = {
  seconds: CISTERN.stomp.seconds, warn: CISTERN.stomp.first + CISTERN.stomp.hits, far: 9.5, weight: 1.3,
  step(w, foe, t, dt) {
    const { first, every, marks, falls, hits, count, r, reach, high } = CISTERN.stomp;
    const n = Math.floor((t - first) / every);
    // Out of breath after the last one, it turns its open side to him.
    if (n >= count) turn(foe, headingTo(foe, w.hero), dt, 0.07);
    if (t < first || n >= count) return;
    const s = t - first - n * every;
    const { own: mine } = foe;
    if (!mine.stomp && s < marks) {
      // Whichever foot is nearest to him, rather a front one, and the same one twice only if no other could reach him.
      const to = turnTo(foe.heading, headingTo(foe, w.hero));
      const last = mine.feet.findIndex((foot) => foot.taken);
      const cost = (i: number): number => Math.abs(turnTo(bearingOf(i), to)) + (i === last ? 1 : 0) + (n > 0 && i > 1 ? 0.6 : 0);
      const leg = [0, 1, 2, 3].sort((a, b) => cost(a) - cost(b))[0]!;
      for (const foot of mine.feet) foot.taken = false;
      const foot = mine.feet[leg]!;
      Object.assign(foot, { taken: true, step: null });
      mine.stomp = { leg, to: null, from: { x: foot.x, y: foe.y, z: foot.z } };
    }
    if (!mine.stomp) return;
    const { leg, from } = mine.stomp;
    const foot = mine.feet[leg]!;
    const bearing = bearingOf(leg);
    // With a hind foot it comes round to him while it stomps, or he would only see its back.
    const askew = bearing * (leg > 1 ? 0.2 : 0.55);
    if (!mine.stomp.to) {
      turn(foe, headingTo(foe, w.hero) - askew, dt, 0.09);
      if (s >= marks) {
        const aim = leadOn(w, hits - marks, 0.75);
        // A leg reaches to its own side, and not through under the belly.
        const straight = foe.heading + bearing;
        const way = straight + clamp(turnTo(straight, headingTo(foe, aim)), -0.95, 0.95);
        const far = clamp(flat(foe, aim), 1.9, reach + 1.2);
        const to = { x: foe.x + Math.sin(way) * far, y: 0, z: foe.z + Math.cos(way) * far };
        to.y = groundAt(foe, to);
        mine.stomp.to = to;
        layZone(w, foe, to, { kind: "cistern-stomp", r, warn: hits - marks, lasts: 0.1, damage: 16, push: 6 });
      }
    }
    const { to } = mine.stomp;
    const over = smooth(0.08, 0.62, s);
    const goal = to ?? at(foe, STANCE[leg]!);
    foot.x = from.x + (goal.x - from.x) * over;
    foot.z = from.z + (goal.z - from.z) * over;
    // Up quickly, a little further while it aims, and down as if dropped.
    const floor = groundAt(foe, foot);
    foot.y = floor + (s < falls ? high * (0.93 * smooth(0, 0.5, s) + 0.07 * smooth(0.5, falls, s)) : high * (1 - Math.min(1, (s - falls) / (hits - falls)) ** 2));
    if (to && s < hits) {
      // Its body follows the foot, so that the leg can reach.
      const way = headingTo(foe, to);
      const wrong = flat(foe, to) - reach;
      const speed = clamp(wrong / Math.max(0.1, hits - s), -1.6, 3.2) * smooth(marks, marks + 0.15, s);
      [foe.vx, foe.vz] = [Math.sin(way) * speed, Math.cos(way) * speed];
      turn(foe, way - askew, dt, 0.05);
    }
    if (passes(s - dt, dt, hits)) {
      foot.y = floor;
      blow(w, foe, foot);
    }
    if (s >= hits) foot.y = floor;
    if (s >= every - 0.04 && s >= hits) {
      mine.stomp = null;
      if (n === count - 1) foot.taken = false;
    }
  },
};

const jets: Attack<CisternOwn> = {
  seconds: CISTERN.jets.seconds, warn: CISTERN.jets.from, near: 6.5, far: 12.5,
  step(w, foe, t, dt) {
    const { aims, from } = CISTERN.jets;
    if (t < aims + 0.25) turn(foe, headingTo(foe, w.hero), dt, 0.08);
    if (passes(t - dt, dt, from)) {
      foe.own.wet.clear();
      blow(w, foe, at(foe, [0, 2]));
    }
    const long = jetLong(t);
    if (long <= 0) return;
    for (const side of [1, -1] as const) {
      const { a, b } = jetOf(w, foe, t, side);
      const seen = side * turnTo(foe.heading, headingTo(a, w.hero));
      if (jetAngle(t) > seen) foe.own.due = sooner(foe.own.due, soonest(1, (later) => t + later < CISTERN.jets.to && jetAngle(t + later) - 0.55 / Math.max(1, flat(a, w.hero)) <= seen));
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const size = dx * dx + dz * dz || 1;
      const k = clamp(((w.hero.x - a.x) * dx + (w.hero.z - a.z) * dz) / size, 0, 1);
      // Close to the pipe the water still goes over his head.
      const up = a.y + (b.y - a.y) * k;
      if (up > w.hero.y + 1.95 || Math.hypot(w.hero.x - a.x - dx * k, w.hero.z - a.z - dz * k) > 0.55) continue;
      // Each of the two takes him along once, and does not beat on him the whole way.
      if (foe.own.wet.has(side) || !hurt(w, 14, { x: a.x + dx * k, y: up, z: a.z + dz * k })) continue;
      foe.own.wet.add(side);
      // It takes him along the way it sweeps.
      const way = foe.heading + side * (jetAngle(t) - Math.PI / 2);
      [w.hero.kx, w.hero.kz] = [Math.sin(way) * 6, Math.cos(way) * 6];
    }
  },
};
/** The way of a jet that points so far off straight ahead: where it leaves the pipe, its direction, and the metres until it meets the roof or a wall. */
export function jetLine(w: World, foe: Foe, angle: number, side: 1 | -1): { a: Spot; way: readonly [number, number, number]; free: number } {
  const [left, up, forth] = jetFrom(angle, side);
  const a = ahead(foe, forth, left, up);
  const heading = foe.heading + side * angle;
  const { range } = CISTERN.jets;
  const falls = a.y - groundAt(foe, { x: a.x + Math.sin(heading) * range, z: a.z + Math.cos(heading) * range });
  const long = Math.hypot(falls, range);
  const way = [(Math.sin(heading) * range) / long, -falls / long, (Math.cos(heading) * range) / long] as const;
  return { a, way, free: Math.min(long, roomTo(w, a, [...way], long)) };
}
/** One jet in the world, as far as it has come by then. */
export function jetOf(w: World, foe: Foe, t: number, side: 1 | -1): { a: Spot; b: Spot } {
  const { a, way: [x, y, z], free } = jetLine(w, foe, jetAngle(t), side);
  const far = Math.min(free, jetLong(t));
  return { a, b: { x: a.x + x * far, y: a.y + y * far, z: a.z + z * far } };
}

const flood: Attack<CisternOwn> = {
  seconds: CISTERN.flood.seconds, warn: CISTERN.flood.pours, near: 6.5, far: 14,
  step(w, foe, t, dt) {
    const { marks, pours, speed, lane, start, runs } = CISTERN.flood;
    if (t < marks) turn(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(t - dt, dt, marks)) {
      layZone(w, foe, at(foe, [0, start]), {
        kind: "cistern-wave", hw: lane, hd: 0.7, turn: foe.heading, warn: pours - marks, lasts: runs / speed, damage: 14, tall: 1.1,
        vx: Math.sin(foe.heading) * speed, vz: Math.cos(foe.heading) * speed,
      });
    }
    if (passes(t - dt, dt, pours)) blow(w, foe, at(foe, [0, start]));
  },
};
/** Whatever it has on the floor lies on the slope, and its puddles run down it until they pour over the edge. */
function drains(w: World, foe: Cistern): void {
  const slope = slopeOf(foe);
  if (slope.x === 0 && slope.z === 0) return;
  for (const zone of w.zones) {
    if (zone.by !== foe.id) continue;
    zone.y = groundAt(foe, zone);
    if (zone.kind !== "cistern-puddle") continue;
    [zone.vx, zone.vz] = [-slope.x * DRAINS.puddle, -slope.z * DRAINS.puddle];
    if (!footing(w, zone)) zone.t = Math.max(zone.t, zone.warn + zone.lasts - DRY);
  }
}
/** Seconds in which a puddle dries up; the picture shrinks it for as long. */
const DRY = 0.35;
/** A wave comes out of the hatch narrow and spreads as it runs; it throws him the way it goes. */
function waves(w: World, foe: Cistern): void {
  for (const zone of w.zones) {
    if (zone.by !== foe.id || zone.kind !== "cistern-wave") continue;
    const on = zone.t - zone.warn;
    zone.hw = on < 0 ? CISTERN.flood.lane : waveWide(on);
    const [dx, dz] = [w.hero.x - zone.x, w.hero.z - zone.z];
    const [forth, aside] = [dx * Math.sin(zone.turn!) + dz * Math.cos(zone.turn!), dx * Math.cos(zone.turn!) - dz * Math.sin(zone.turn!)];
    if (on >= 0 && forth > 0 && Math.abs(aside) < CISTERN.flood.lane + 0.4) foe.own.due = sooner(foe.own.due, Math.max(0, forth - zone.hd! - 0.3) / CISTERN.flood.speed);
    if (zone.hit === null || foe.own.thrown.has(zone.id)) continue;
    foe.own.thrown.add(zone.id);
    [w.hero.kx, w.hero.kz] = [Math.sin(zone.turn!) * 11, Math.cos(zone.turn!) * 11];
  }
}
export const waveWide = (on: number): number => 1.3 + (CISTERN.flood.lane - 1.3) * smooth(-0.1, 0.55, on);

const squat: Attack<CisternOwn> = {
  seconds: CISTERN.squat.seconds, warn: CISTERN.squat.from, far: 11,
  step(w, foe, t, dt) {
    const { marks, lifts, drops, leap, from, to, r, up } = CISTERN.squat;
    const mine = foe.own;
    if (t < marks) turn(foe, headingTo(foe, w.hero), dt, 0.06);
    if (passes(t - dt, dt, marks)) {
      // It leaps on its belly, close to where he stands. What hurts then are the pipes and their water, as they come round: see below.
      const far = clamp(flat(foe, w.hero) - 2.4, 0, leap);
      const way = headingTo(foe, w.hero);
      mine.leap = [(Math.sin(way) * far) / (drops - marks), (Math.cos(way) * far) / (drops - marks)];
      const zone = layZone(w, foe, foe, { kind: "cistern-whirl", r, warn: from - marks, lasts: to - from, damage: 18 });
      zone.hit = 0;
    }
    if (t >= marks && t < drops) {
      [foe.vx, foe.vz] = mine.leap;
      // The ring lies where it will land, also if a wall holds it up.
      const zone = w.zones.find(({ by, kind }) => by === foe.id && kind === "cistern-whirl");
      if (zone) [zone.x, zone.z] = [foe.x + foe.vx * (drops - t), foe.z + foe.vz * (drops - t)];
    }
    if (passes(t - dt, dt, drops)) {
      own(w, "cistern-drop", foe);
    }
    if (passes(t - dt, dt, from)) {
      blow(w, foe);
    }
    // While it lies on its belly its feet are in the air; they stand again as it gets up.
    if (t >= marks && t < drops) {
      for (const [i, foot] of mine.feet.entries()) {
        // They push off, and are drawn in after it.
        const goal = at(foe, STANCE[i]!, 0.55 * smooth(marks, lifts, t));
        const share = 1 - 0.8 ** (dt * 60);
        Object.assign(foot, { taken: true, step: null, x: foot.x + (goal.x - foot.x) * share, y: foot.y + (goal.y - foot.y) * share, z: foot.z + (goal.z - foot.z) * share, turn: foot.turn + turnTo(foot.turn, foe.heading) * share });
      }
    }
    if (t >= drops && t < up) gather(foe);
    // It comes out of its spin with its crack towards him, and lies there dizzy: that is his opening.
    if (t > from) turn(foe, headingTo(foe, w.hero), dt, t < to ? 0.12 : 0.05);
    const lag = whipLag(flat(foe, w.hero));
    if (t < from || t > to + lag || foe.struck || flat(foe, w.hero) > r || w.hero.y > groundAt(foe, w.hero) + 2.4) return;
    const [before, now] = [whirlAt(t - dt - lag), whirlAt(t - lag)];
    const bearing = headingTo(foe, w.hero) - foe.heading;
    for (const side of [1, -1]) {
      const behind = ((((bearing - (before + (side * Math.PI) / 2)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
      if (behind <= now - before + 0.12 && hurt(w, 18, foe, 9)) foe.struck = true;
      foe.own.due = sooner(foe.own.due, soonest(0.4, (later) => behind <= whirlAt(t - lag + later) - before));
    }
  },
};

const lobs: Attack<CisternOwn> = {
  seconds: CISTERN.lob.seconds, warn: CISTERN.lob.at[0], near: 6.5, far: 15,
  step(w, foe, t, dt) {
    const { at: moments, flies, weight, r } = CISTERN.lob;
    if (t < moments[3]) turn(foe, headingTo(foe, w.hero), dt, 0.06);
    moments.forEach((when, i) => {
      if (!passes(t - dt, dt, when)) return;
      const from = ahead(foe, 0.45, 0, 3.55);
      // The first where he will be, the next two to either side of him, the last where he is.
      const aim = leadOn(w, flies, i === 0 ? 0.7 : i === 3 ? 0 : 0.35);
      const way = headingTo(foe, w.hero) + Math.PI / 2;
      const aside = i === 1 ? 2.3 : i === 2 ? -2.3 : 0;
      const to = { x: aim.x + Math.sin(way) * aside + (chance(w) - 0.5) * 0.6, y: aim.y, z: aim.z + Math.cos(way) * aside + (chance(w) - 0.5) * 0.6 };
      to.y += groundAt(foe, to) - groundAt(foe, w.hero);
      throwBolt(w, foe, from, lob(from, to, flies, weight), { kind: "cistern-drop", r: 0.42, weight, lasts: flies + 0.4, damage: 12, leaves: { kind: "cistern-puddle", by: foe.id, r: 1.5, warn: 0, lasts: 5, damage: 0, every: null, slows: 0.5, tall: 0.5 } });
      layZone(w, foe, to, { kind: "cistern-splash", r, warn: flies, lasts: 0.1, damage: 12, push: 3 });
      blow(w, foe, from);
    });
  },
};

/** Seconds that it takes to snap at him. */
export const GULP_SNAPS = 0.14;
const gulp: Attack<CisternOwn> = {
  seconds: CISTERN.gulp.seconds, warn: CISTERN.gulp.opens, from: 1, near: 6, far: 14, weight: 1.6,
  step(w, foe, t, dt) {
    const { sucks, bites, mouth, r } = CISTERN.gulp;
    const { hero } = w;
    if (t < dt * 1.5) foe.own.bitten = false;
    if (t < bites - 0.2) turn(foe, headingTo(foe, hero), dt, t < sucks ? 0.1 : 0.035);
    if (passes(t - dt, dt, sucks)) blow(w, foe, at(foe, [0, mouth]));
    const jaws = at(foe, [0, mouth]);
    if (t >= sucks && t < bites) {
      const gap = flat(foe, hero);
      const way = headingTo(hero, jaws);
      // Stronger the nearer he is; whoever runs from it gets away, and whoever stands still does not.
      // On a slope it has to drag him up against it from below, and has him sooner from above.
      const slope = slopeOf(foe);
      const uphill = Math.sin(way) * slope.x + Math.cos(way) * slope.z;
      const pull = (4.3 - clamp((gap - 3) / 12, 0, 1) * 2.2) * (1 - uphill * DRAINS.gulp) * smooth(sucks, sucks + 0.4, t) * (1 - smooth(bites - 0.15, bites, t));
      if (!isSafe(hero) && hero.on && !w.over) {
        const share = clamp(flat(hero, jaws) / 0.6, 0, 1);
        [hero.kx, hero.kz] = [near(hero.kx, Math.sin(way) * pull * share, 0.05, dt), near(hero.kz, Math.cos(way) * pull * share, 0.05, dt)];
      }
      if (t > sucks + 0.5 && flat(hero, jaws) < r * 0.75 && !isSafe(hero)) foe.at = Math.max(foe.at, bites - GULP_SNAPS); // it need not wait any longer
    }
    if (foe.own.bitten || foe.at < bites) return;
    foe.own.bitten = true;
    own(w, "cistern-bite", ahead(foe, mouth, 0, 1.6));
    if (inZone({ id: 0, kind: "", by: 0, ...jaws, r, warn: 0, lasts: 0, damage: 0, every: null, t: 0, hit: null, tall: 2 }, hero)) hurt(w, 22, foe, 13);
  },
};

const ALL: Readonly<Record<string, Attack<CisternOwn>>> = { stomp, jets, flood, squat, lob: lobs, gulp };
/** Stomps and spins reach all round it. At the others it aims, and it turns to him first. */
const ROUND: readonly string[] = ["stomp", "squat"];
/** It does not stomp with its back to him either, unless he stands right beside it. */
const isBehind = (w: World, foe: Foe): boolean => Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) > 1.2 && flat(foe, w.hero) > 3.5;
const faces = (w: World, foe: Foe): boolean => Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < 0.6;
function fits(w: World, foe: Cistern, name: string): boolean {
  const { near: least = 0, far = 99, from = 0 } = ALL[name]!;
  const gap = flat(foe, w.hero);
  return name !== foe.own.last && foe.own.phase >= from && gap >= least && gap <= far && (ROUND.includes(name) ? name !== "stomp" || !isBehind(w, foe) : faces(w, foe));
}
/** Of all that would do now, it takes one that he has seen least. */
function isDue(w: World, foe: Cistern, name: string): boolean {
  const often = (one: string): number => foe.own.seen[one] ?? 0;
  return fits(w, foe, name) && Object.keys(ALL).every((other) => !fits(w, foe, other) || often(other) >= often(name));
}

const PLAN: BossPlan<CisternOwn> = {
  attacks: Object.fromEntries(Object.entries(ALL).map(([name, attack]) => [name, { ...attack, may: (w: World, foe: Cistern) => isDue(w, foe, name) }])),
  keeps: 9, pause: [1.3, 1, 0.75], falters: 800, hide: 0.5, turns: 0.035, pieces: CLASPS,
  changes(w, foe) {
    foe.own.breaks = 0;
    foe.own.wait = Math.max(foe.own.wait, CISTERN.breaks.seconds + 0.25);
    own(w, "cistern-strain", foe);
  },
};
/** Holds still while it breaks, and is worn from the moment on in which something gives. */
function breaking(w: World, foe: Cistern, dt: number): void {
  const { own: mine } = foe;
  if (mine.breaks !== null) {
    const { gives, seconds } = CISTERN.breaks;
    [foe.vx, foe.vz] = [0, 0];
    if (passes(mine.breaks, dt, gives)) own(w, "cistern-burst", ahead(foe, 0.9, mine.phase > 1 ? 0.75 : -0.75, 4), mine.phase);
    mine.breaks += dt;
    if (mine.breaks < gives) return;
    if (mine.breaks >= seconds || foe.attack !== null || foe.mood === "stagger") mine.breaks = null;
  }
  mine.worn = Math.min(mine.phase, mine.worn + dt * 6);
}

/** Where shots meet it: its barrel, and in front its crack; the clasps sit to either side, and are hidden once their side is turned away. */
function volumes(foe: Cistern, w: World): Volume[] {
  const [, , low, high, first, second, third] = rowOf(w, foe);
  const list: Volume[] = ([[low + 1.1, first], [(low + high) / 2, second], [high - 1.25, third]] as const).map(([up, forth]) => ({ ...ahead(foe, forth, 0, up), r: 1.5 }));
  const { act, t } = cistern.doing(foe, w);
  const { seconds, rows } = SPOTS[act] ?? SPOTS.idle!;
  const on = seconds > 0 ? clamp((t ?? 0) / seconds, 0, 1) * (rows.length - 1) : 0;
  const [from, to, k] = [rows[Math.floor(on)]!, rows[Math.ceil(on)]!, on % 1];
  const spot = (n: number): Spot => {
    const [left, up, forth] = [0, 1, 2].map((i) => from[n * 3 + i]! + (to[n * 3 + i]! - from[n * 3 + i]!) * k) as [number, number, number];
    return ahead(foe, forth, left, up);
  };
  const faced = headingTo(foe, w.hero);
  if (Math.cos(turnTo(foe.heading, faced)) > -0.1) list.push({ ...spot(0), r: CRACK * (1 + WIDENS * foe.own.wide), weak: true });
  for (const [i, piece] of Object.keys(CLASPS).entries()) {
    const at = spot(i + 1);
    if (hasPiece(foe, piece) && Math.cos(turnTo(headingTo(foe, at), faced)) > 0.1) list.push({ ...at, r: CLASP, weak: true, piece });
  }
  return list;
}

/** Full and burst open after it has swallowed. */
const isOpen = (foe: Foe): boolean => foe.attack === "gulp" && foe.at > CISTERN.gulp.full && foe.at < CISTERN.gulp.shuts;
/** Burst open it feels a hit more, and while it strains against its hoops hardly at all: nobody shoots it past what it does then. */
const worth = (foe: Cistern, weak: boolean): number => (isOpen(foe) && weak ? 1.3 : foe.own.breaks !== null ? 0.2 : 1);

export const cistern: FoeKind = {
  tune: { ...PLAIN, near: 8, radius: 1.5, weakRadius: 0.55, faces: 1, health: 2750, speed: 1.9, rise: 4.2, stagger: 2.6, tall: 5.2, heavy: true, kick: 0 },
  shapes, volumes: (foe, w) => volumes(foe as Cistern, w),
  boss: { title: "The Cistern", marks: [0.66, 0.33], ends: 4.2 },
  starts(_, foe, more) {
    const mine: CisternOwn = {
      ...bossOwn(more, CLASPS), feet: STANCE.map((where): Foot => ({ ...at(foe, where), was: at(foe, where), turn: foe.heading, step: null, taken: false })), water: { fore: 0, left: 0, vFore: 0, vLeft: 0 },
      stomp: null, thrown: new Set(), due: null, leap: [0, 0], heading: foe.heading, turning: 0, before: { vx: 0, vz: 0 }, bitten: false, wet: new Set(), breaks: null, worn: 0, seen: {}, wide: 0,
    };
    foe.own = mine;
  },
  think(w, foe, dt) {
    const { attack } = foe;
    const { heading } = foe;
    (foe as Cistern).own.due = null;
    // Such a weight gets into its turn slowly. It may stop at once, or an attack would miss the place it has marked.
    const haste = hasteOf(foe);
    const spins = foe.attack === "squat" && foe.at > CISTERN.squat.from && foe.at < CISTERN.squat.to + 0.2;
    const usual = Math.min(spins ? 3.2 : foe.attack === "stomp" ? TURNS_STOMPING : TURNS * haste, Math.abs((foe as Cistern).own.turning) + 5 * dt);
    // In a trial of one attack, too, it aims before it begins.
    if (foe.own.only && (foe.own.only === "stomp" ? isBehind(w, foe) : !ROUND.includes(foe.own.only) && !faces(w, foe))) foe.own.wait = Math.max(foe.own.wait, 0.1);
    bossMind(w, foe, dt, PLAN);
    breaking(w, foe, dt);
    // Feet that still stand far behind hold it back, until they have caught up.
    const held = foe.attack === "squat" && foe.at >= CISTERN.squat.marks ? 0 : 0.92 * smooth(0.9, 1.6, Math.max(...(foe as Cistern).own.feet.map((foot, i) => (foot.taken || foot.step ? 0 : flat(foot, at(foe, STANCE[i]!))))));
    [foe.vx, foe.vz] = [foe.vx * (1 - held), foe.vz * (1 - held)];
    const most = usual * (1 - held);
    foe.heading = heading + clamp(turnTo(heading, foe.heading), -most * dt, most * dt);
    if (dt > 0) (foe as Cistern).own.turning = turnTo(heading, foe.heading) / dt;
    const walks = 1 - 0.6 * Math.min(1, Math.abs((foe as Cistern).own.turning) / TURNS);
    if (foe.attack === null) [foe.vx, foe.vz] = [foe.vx * walks * haste, foe.vz * walks * haste];
    if (foe.attack !== null && foe.attack !== attack) (foe as Cistern).own.seen[foe.attack] = ((foe as Cistern).own.seen[foe.attack] ?? 0) + 1;
    if (foe.attack !== attack || foe.mood === "stagger") {
      // Whatever it was about, the foot comes down.
      foe.own.stomp = null;
      for (const foot of (foe as Cistern).own.feet) {
        const up = foot.y - groundAt(foe, foot);
        if (foot.taken && up > 0.05) foot.step = { from: { x: foot.x, y: foe.y, z: foot.z }, to: { x: foot.x, y: foe.y, z: foot.z }, t: 0.25, lasts: 0.5, high: up };
        foot.taken = false;
      }
      if (foe.attack === null) w.zones = w.zones.filter((zone) => zone.by !== foe.id || zone.t >= zone.warn || zone.kind === "cistern-splash");
    }
    tread(w, foe, dt);
    slosh(foe, dt);
    waves(w, foe);
    drains(w, foe);
    // It tears open as the clasp flies off, not from one picture to the next.
    foe.own.wide = near(foe.own.wide, Object.keys(CLASPS).length - piecesLeft(foe), 0.06, dt);
  },
  takes: (w, foe, hit) => bossTakes(w, foe, { ...hit, points: hit.points * worth(foe as Cistern, hit.weak) }, PLAN),
  doing: (foe) => ((foe as Cistern).own.breaks !== null && foe.attack === null && foe.mood === "chase" ? { act: "breaks", t: (foe as Cistern).own.breaks } : bossDoing(foe)),
  danger: (foe) => sooner(bossDanger(foe, PLAN), (foe as Cistern).own.due),
};
