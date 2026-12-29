import { breakBar, isBetween } from "../bars";
import { bossDanger, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes, daze, hasPiece, type Piece, piecesLeft } from "../boss";
import { footing } from "../ground";
import { rowOf } from "../hits";
import { face, gapTo } from "../minds";
import {
  ahead, blow, chance, flatGap, type Foe, type FoeKind, headingTo, hurt, layZone, leadOn, lob, passes, PLAIN, roomTo, smooth, type Spot, strikeUp, throwBolt, turnTo, type Volume, type World,
} from "../world";
import { shapes } from "./stoker-shapes";
import { GOVERNORS, stokerBreaks, UNCOUPLED_ATTACKS, UNCOUPLED_TIMES, UNCOUPLED_TUNE, type UncoupledOwn, uncoupledPlan, uncoupledVolumes } from "./stoker-second";
import { VALVE_ROWS } from "./stoker-valves";

/**
 * The Stoker: slow, heavy, always coming. The fire in its belly is its weak spot, and it has to open the door for
 * everything it does. What its body and its rules have to agree about is told once, here: the seconds of each attack,
 * how far its trunk is turned, where the shovel is in its sweep and how far the door stands open.
 */

export const TIMES = {
  rise: 3.2,
  /** At each mark on its bar: when what holds it gives way. */
  boils: { seconds: 1.9, bursts: 0.76 },
  stagger: 3.2,
  shovel: { seconds: 3.1, sweep: 1.05, ends: 1.29 },
  coals: { seconds: 3.1, throws: 1.3 },
  slam: { seconds: 2.9, lands: 1.1 },
  rush: { seconds: 5.05, locks: 0.3, goes: 1, sticks: 2.12, free: 4.4 },
  steam: { seconds: 4, stands: 0.95, blasts: 1.7, ends: 2.9 },
  blaze: { seconds: 5.2, burns: 1.25, ends: 3.85 },
  backdraft: { seconds: 3.7, locks: 0.35, blasts: 1.2, ends: 1.65 },
  /** With a valve gone the pressure holds its doors open for so long. */
  vents: 4,
} as const;
/** Metres and radians that are seen as well as felt. */
export const REACH = {
  shovel: 4,
  /** The sweep, from its right to its left: 200 degrees. */
  sweep: [-1.75, 1.75],
  /** Where the fist comes down. */
  fist: { forth: 1.75, left: 1.05, r: 1.35 },
  ring: { r: 1, wide: 0.5, speed: 7.6, lasts: 1.35 },
  /** Half as wide as the lane it ploughs, and how far. */
  rush: { half: 1.15, far: 9, front: 1.95 },
  /** Two boxes beside it, whose middles lie `ahead` of its own: between them is a lane before the door. */
  steam: { from: 0.75, long: 4.4, half: 1.7, ahead: 1 },
  /** A quarter of a round. */
  blaze: { half: Math.PI / 4, far: 11, wide: 0.5, mouth: 1.5 },
  /** Straight ahead, as far as the wagon is long; whatever stands in it leaves a shadow of its own width. `up` is where it is asked what stands there. */
  backdraft: { half: 1.8, from: 0.8, far: 17, up: 0.9 },
  ember: 0.95,
} as const;

/** The Side Draft Valves on the flanks of its boiler, in front of its arms: how far round from the front, how high, how far out their glass is, and what a shot can meet. */
export const VALVE = { turn: 1.25, up: 1.5, out: 0.92, r: 0.23 } as const;
export const VALVES = { "valve-left": 1, "valve-right": -1 } as const;
export type Valve = keyof typeof VALVES;
const PIECES: Readonly<Record<Valve, Piece>> = { "valve-left": { health: 260, gives: 0.35 }, "valve-right": { health: 260, gives: 0.35 } };

type Keys = readonly (readonly [second: number, value: number])[];
function led(keys: Keys, t: number): number {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0]![1];
  if (next < 0) return keys.at(-1)![1];
  const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
  return a + (b - a) * smooth(t0, t1, t);
}

/** Shut but for a hand's breadth, in radians; with each mark on its bar the hinge gives way a little more. */
export const AJAR = 0.45;
export const HANGS = [0, 0.13, 0.32] as const;
/** How much faster it walks after each mark. */
const HASTE = [1, 1.14, 1.3] as const;
/** Seconds more between two attacks while he has less health than this, and less while he has more. */
const BREATH = { below: 45, more: 1.6, less: 0.3 } as const;
const DOOR: Readonly<Record<string, Keys>> = {
  rise: [[0, 0], [1.55, 0], [1.68, 0.5], [2.0, 0.15], [2.46, 0.2], [2.64, 2.6], [2.9, 2.35], [3.08, 0.1], [3.2, AJAR]],
  boils: [[0, AJAR], [0.18, 0.04], [0.74, 0.1], [0.9, 2.7], [1.15, 2.45], [1.56, 2.6], [1.76, 0.08], [1.9, AJAR]],
  stagger: [[0, AJAR], [0.22, 2.7], [0.5, 2.4], [0.8, 2.65], [2.7, 2.6], [3.05, 0.1], [3.2, AJAR]],
  death: [[0, 0.6], [0.3, 0.05], [1.0, 0.1], [1.16, 1.6]],
  // As the trunk stops, the door flies on.
  shovel: [[0, AJAR], [0.5, 0.55], [1.05, 0.4], [1.29, 0.7], [1.5, 2.7], [1.75, 2.45], [2.1, 2.65], [2.72, 2.55], [2.9, 0.1], [3.1, AJAR]],
  coals: [[0, AJAR], [0.5, 0.3], [0.8, 0.6], [1.25, 0.5], [1.52, 2.7], [1.8, 2.45], [2.6, 2.6], [2.9, 0.12], [3.1, AJAR]],
  slam: [[0, AJAR], [0.55, 0.6], [1.05, 0.68], [1.2, 0.35], [1.4, 2.7], [1.7, 2.45], [2.3, 2.6], [2.68, 0.1], [2.9, AJAR]],
  rush: [[0, AJAR], [0.4, 0.6], [0.6, 0.4], [1.0, 0.3], [1.12, 0], [2.26, 0], [2.48, 2.75], [2.6, 2.5], [2.9, 2.7], [3.3, 2.55], [3.7, 2.7], [4.4, 2.6], [4.78, 0.1], [5.05, AJAR]],
  steam: [[0, AJAR], [0.3, 0.3], [1.65, 0.25], [1.82, 2.4], [2.05, 2.7], [2.9, 2.6], [3.5, 2.6], [3.8, 0.1], [4, AJAR]],
  blaze: [[0, AJAR], [0.42, 0.3], [0.8, 2.7], [1.0, 2.5], [4.5, 2.6], [4.95, 0.1], [5.2, AJAR]],
  // It draws the air in through a slit; the blast tears the door open.
  backdraft: [[0, AJAR], [0.3, 0.75], [0.7, 0.55], [1.12, 0.3], [1.26, 2.75], [1.6, 2.5], [2.95, 2.6], [3.4, 0.1], [3.7, AJAR]],
};
/** How far the door is open, 0 to 2.75 radians. */
export const doorAt = (act: string, t: number): number => (DOOR[act.replace(/-.*/, "")] ? led(DOOR[act.replace(/-.*/, "")]!, t) : AJAR);

const TWIST: Readonly<Record<string, Keys>> = {
  shovel: [[0, 0], [0.2, 0.16], [0.74, -1], [1.02, -1.1], [1.32, 1.12], [1.5, 1.2], [1.8, 0.45], [2.4, 0.3], [3.1, 0]],
  coals: [[0, 0], [0.14, 0.12], [0.45, -0.26], [1.14, -0.3], [1.42, 0.2], [1.8, 0.1], [3.1, 0]],
  slam: [[0, 0], [0.24, 0.14], [0.75, -0.42], [1.02, -0.46], [1.14, 0.2], [1.4, -0.1], [2.2, -0.12], [2.9, 0]],
  stagger: [[0, 0], [0.18, 0.4], [0.6, 0.12], [2.5, 0.1], [3.2, 0]],
};
/** The rush ends turned to him, on whichever side he is: that he got out of its way is worth seeing the fire. He is beside it then, or a little behind. */
const rushTwist = (side: 1 | -1): Keys => {
  const to = 1.35 * side;
  return [[0, 0], [0.6, -0.2], [2.25, -0.2], [2.6, to], [4.2, to], [4.65, 0]];
};
/** How far its trunk, and the fire in it, is turned to its left. */
export function twistAt(act: string, t: number): number {
  if (act.startsWith("blaze")) {
    const { burns, ends, seconds } = TIMES.blaze;
    const { half } = REACH.blaze;
    const side = act === "blaze-left" ? 1 : -1;
    const from = -half * side;
    if (t < burns) return led([[0, 0], [0.25, 0.1 * side], [0.95, from], [burns, from]], t);
    if (t < ends) return from + ((2 * half * side) * (t - burns)) / (ends - burns);
    return led([[ends, half * side], [ends + 0.2, half * side * 1.1], [seconds, 0]], t);
  }
  if (act.startsWith("rush")) return led(rushTwist(act === "rush-right" ? -1 : 1), t);
  return TWIST[act] ? led(TWIST[act], t) : 0;
}

/** Where the blade is in its sweep, against the way it stands: it gathers speed and brakes late. */
export function sweepAt(t: number): number {
  const { sweep, ends } = TIMES.shovel;
  const k = Math.max(0, Math.min(1, (t - sweep) / (ends - sweep)));
  return REACH.sweep[0] + (REACH.sweep[1] - REACH.sweep[0]) * (k * k * (1.6 - 0.6 * k));
}
/** Metres a second at each moment of the rush; they come to `REACH.rush.far`. */
export function rushAt(t: number): number {
  const { goes, sticks } = TIMES.rush;
  if (t < goes || t >= sticks) return 0;
  const long = sticks - goes;
  return (REACH.rush.far / (long - 0.09)) * smooth(goes - 0.02, goes + 0.18, t);
}

/** Metres it has come in the rush by a moment of it. */
export const rushedBy = (t: number): number => {
  let far = 0;
  for (let at = TIMES.rush.goes; at < Math.min(t, TIMES.rush.sticks); at += 0.01) far += rushAt(at) * Math.min(0.01, t - at);
  return far;
};

/** Metres it goes in two steps. */
export const STRIDE = 1.7;
/** Where one of its valves is at a moment of an act, or so many metres into its walk: metres to its left, up and forward. */
export function valveAt(act: string, t: number, piece: Valve): [left: number, up: number, forth: number] {
  const rows = VALVE_ROWS[act] ?? VALVE_ROWS.idle!;
  const share = act === "walk" ? (((t / STRIDE) % 1) + 1) % 1 : Math.max(0, Math.min(1, t / (shapes[act]?.seconds || 1)));
  const k = share * (rows.length - 1);
  const [a, b] = [rows[Math.floor(k)]!, rows[Math.ceil(k)]!];
  const first = piece === "valve-left" ? 0 : 3;
  const mean = (i: number): number => a[first + i]! + (b[first + i]! - a[first + i]!) * (k % 1);
  return [mean(0), mean(1), mean(2)];
}

export type StokerOwn = UncoupledOwn;

/** Where someone stands, as it sees him: metres ahead of it and to its left. */
function seenFrom(foe: Foe, at: Spot, turned = 0): { forth: number; left: number } {
  const [dx, dz, way] = [at.x - foe.x, at.z - foe.z, foe.heading + turned];
  return { forth: dx * Math.sin(way) + dz * Math.cos(way), left: dx * Math.cos(way) - dz * Math.sin(way) };
}
const isLevel = (w: World, foe: Foe): boolean => Math.abs(w.hero.y - foe.y) < 1.5;

/** The way its fire goes at a moment of `blaze`, and how far it comes: until something stands in the way. */
export function flameOf(w: World, foe: Foe<StokerOwn>): { heading: number; from: Spot; far: number; drop: number } {
  const heading = foe.heading + twistAt(foe.own.side === 1 ? "blaze-left" : "blaze-right", foe.at);
  const from = ahead({ x: foe.x, y: foe.y, z: foe.z, heading }, 0.9, 0, REACH.blaze.mouth);
  // It sinks on its way, to the height of his belt.
  const drop = 0.07;
  const k = Math.hypot(1, drop);
  return { heading, from, drop, far: roomTo(w, from, [Math.sin(heading) / k, -drop / k, Math.cos(heading) / k], REACH.blaze.far) };
}

/** How far the backdraft comes along a line `left` of its middle: heaps of coal stop it. */
export function draftOf(w: World, foe: Foe, left: number): number {
  const { from, far, up } = REACH.backdraft;
  return from + roomTo(w, ahead(foe, from, left, up), [Math.sin(foe.heading), 0, Math.cos(foe.heading)], far - from);
}

const plan: BossPlan<StokerOwn> = {
  keeps: 2.7,
  pause: [1.05, 0.8, 0.55],
  falters: 720,
  hide: 0.2,
  turns: 0.05,
  breaks: stokerBreaks,
  changes(w, foe) {
    strikeUp(w, foe, "boils");
    // Its last third begins with what is new in it: whoever is quick would not get to see it otherwise.
    if (foe.own.phase === 2 && foe.own.only === null) [foe.own.only, foe.own.draws] = ["backdraft", true];
  },
  pieces: PIECES,
  /** The pressure goes out of its side, and holds the doors open while it does. */
  snaps(w, foe) {
    const { own } = foe;
    if (foe.mood !== "stagger") return daze(w, foe, TIMES.vents);
    // It is down already, or dazed: that begins anew, from where it has sunk.
    if (own.dazed === null) foe.t = Math.min(foe.t, 0.5);
    else own.dazed = foe.t + TIMES.vents;
  },
  attacks: {
    /** Not one of its blows: the pressure is too much for it, something breaks, and its door flies open. */
    boils: { seconds: TIMES.boils.seconds, warn: 0, may: () => false, step: (w, foe, at, dt) => void (at < 0.5 && face(foe, headingTo(foe, w.hero), dt, 0.08)) },
    shovel: {
      seconds: TIMES.shovel.seconds, warn: TIMES.shovel.sweep, far: 8.6, weight: 1.8,
      step(w, foe, at, dt) {
        const { sweep, ends } = TIMES.shovel;
        if (at < 0.7) face(foe, headingTo(foe, w.hero), dt, 0.08);
        if (passes(at - dt, dt, sweep + 0.05)) blow(w, foe, ahead(foe, 1.6, 0, 0.9));
        if (at < sweep || at - dt > ends || foe.struck || !isLevel(w, foe)) return;
        const way = turnTo(foe.heading, headingTo(foe, w.hero));
        if (gapTo(w, foe) < REACH.shovel + 0.2 && way > sweepAt(at - dt) - 0.12 && way < sweepAt(at) + 0.12) foe.struck = hurt(w, 18, foe, 7);
      },
    },
    coals: {
      seconds: TIMES.coals.seconds, warn: TIMES.coals.throws, near: 4, weight: 2.5,
      step(w, foe, at, dt) {
        if (at < 1) face(foe, headingTo(foe, w.hero), dt, 0.08);
        if (!passes(at - dt, dt, TIMES.coals.throws)) return;
        const from = ahead(foe, 2, -0.35, 2.9);
        blow(w, foe, from);
        const turn = chance(w) * Math.PI * 2;
        for (let i = 0; i < 5; i++) {
          const seconds = 0.95 + i * 0.09;
          // One for where he will be, four around it: there is always a way between them.
          const middle = leadOn(w, seconds, 0.7);
          const [a, out] = [turn + (i / 4) * Math.PI * 2, i === 0 ? 0 : 2.3 + chance(w) * 0.7];
          const to = { x: middle.x + Math.sin(a) * out, y: middle.y, z: middle.z + Math.cos(a) * out };
          const under = footing(w, to, 0.6);
          throwBolt(w, foe, from, lob(from, { ...to, y: to.y + 0.1 }, seconds, 13), { kind: "stoker-coal", damage: 12, r: 0.24, weight: 13, lasts: seconds + 0.4 });
          if (under) layZone(w, foe, { ...to, y: under.y }, { kind: "stoker-ember", r: REACH.ember, warn: seconds, lasts: 4, damage: 8, every: 0.9, tall: 0.7 });
        }
      },
    },
    slam: {
      seconds: TIMES.slam.seconds, warn: TIMES.slam.lands, far: 10.5, weight: 1.6,
      step(w, foe, at, dt) {
        const { lands } = TIMES.slam;
        const { fist, ring } = REACH;
        if (at < 0.35) face(foe, headingTo(foe, w.hero), dt, 0.12);
        const spot = ahead(foe, fist.forth, fist.left);
        if (passes(at - dt, dt, 0.35)) layZone(w, foe, spot, { kind: "stoker-fist", r: fist.r, warn: lands - 0.35, lasts: 0.08, damage: 20, push: 8, tall: 1.6 });
        if (!passes(at - dt, dt, lands)) return;
        blow(w, foe, spot);
        layZone(w, foe, spot, { kind: "stoker-ring", r: ring.r + ring.wide, inner: ring.r, warn: 0, lasts: ring.lasts, grows: ring.speed, damage: 14, push: 3, tall: 0.6 });
      },
    },
    rush: {
      seconds: TIMES.rush.seconds, warn: TIMES.rush.goes, near: 4.5, weight: 2.7,
      step(w, foe, at, dt) {
        const { locks, goes, sticks } = TIMES.rush;
        const { half, far, front } = REACH.rush;
        if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.16);
        if (passes(at - dt, dt, locks)) {
          layZone(w, foe, ahead(foe, (far + front + 1) / 2), { kind: "stoker-lane", hw: half, hd: (far + front - 1) / 2, turn: foe.heading, warn: sticks - locks, lasts: 0.02, damage: 0 });
        }
        if (at >= goes && at < sticks) {
          const speed = rushAt(at);
          [foe.vx, foe.vz] = [Math.sin(foe.heading) * speed, Math.cos(foe.heading) * speed];
          const { forth, left } = seenFrom(foe, w.hero);
          if (!foe.struck && isLevel(w, foe) && Math.abs(left) < half + 0.2 && forth > 0.3 && forth < front + 0.3) foe.struck = hurt(w, 20, ahead(foe, 0, Math.sign(-left) * 0.8), 10);
          // Whatever it runs into, a wall or an edge, stops the blade there and then.
          const blocked = (at > goes + 0.25 && foe.pace.ahead < speed * 0.4) || (at > goes + 0.1 && !footing(w, ahead(foe, front + 0.3), 0.6));
          if (blocked) foe.at = sticks - dt * 0.5;
        }
        if (!passes(at - dt, dt, sticks)) return;
        foe.own.side = seenFrom(foe, w.hero).left < 0 ? -1 : 1;
        blow(w, foe, ahead(foe, front));
      },
    },
    steam: {
      // It comes out of the valves: a side that has lost its own is safe for good.
      seconds: TIMES.steam.seconds, warn: TIMES.steam.blasts, far: 8.2, weight: 3.0, may: (_, foe) => piecesLeft(foe) > 0,
      step(w, foe, at, dt) {
        const { stands, blasts, ends } = TIMES.steam;
        const { from, long, half, ahead: forth } = REACH.steam;
        if (at < stands) {
          // It stamps right up to him first: only then is before the door the place to be.
          face(foe, headingTo(foe, w.hero), dt, 0.1);
          const speed = 4.4 * smooth(0.12, 0.3, at) * (1 - smooth(stands - 0.16, stands, at)) * Math.min(1, Math.max(0, gapTo(w, foe) - 2.1));
          [foe.vx, foe.vz] = [Math.sin(foe.heading) * speed, Math.cos(foe.heading) * speed];
        }
        if (passes(at - dt, dt, stands)) {
          for (const [valve, side] of Object.entries(VALVES)) if (hasPiece(foe, valve)) layZone(w, foe, ahead(foe, forth, side * (from + long / 2)), { kind: "stoker-steam", hw: long / 2, hd: half, turn: foe.heading, warn: blasts - stands, lasts: ends - blasts, damage: 14, every: 0.8, push: 4, tall: 2.4 });
        }
        if (passes(at - dt, dt, blasts)) blow(w, foe, ahead(foe, 0, 0, 1.7));
      },
    },
    blaze: {
      seconds: TIMES.blaze.seconds, warn: TIMES.blaze.burns, from: 1, near: 2.5, far: 11, weight: 4.0,
      step(w, foe, at, dt) {
        const { burns, ends } = TIMES.blaze;
        if (at <= dt * 1.5) foe.own.side = chance(w) < 0.5 ? 1 : -1;
        if (at < 0.6) face(foe, headingTo(foe, w.hero), dt, 0.1);
        if (passes(at - dt, dt, burns)) blow(w, foe, ahead(foe, 0.9, 0, REACH.blaze.mouth));
        if (at < burns || at > ends || !isLevel(w, foe)) return;
        const { heading, far } = flameOf(w, foe);
        const { forth, left } = seenFrom(foe, w.hero, heading - foe.heading);
        if (forth > 0.5 && forth < far + 0.2 && Math.abs(left) < 0.2 + REACH.blaze.wide * smooth(0, 2.2, forth - 0.9)) hurt(w, 12, ahead({ ...foe, heading }, forth - 1), 2);
      },
    },
    /** Once the walls of the tender are gone: it draws the wind in, and all of its fire comes at once. Only coal stands against it. */
    backdraft: {
      seconds: TIMES.backdraft.seconds, warn: TIMES.backdraft.blasts, from: 2, near: 2.5, weight: 2.4,
      step(w, foe, at, dt) {
        const { locks, blasts, ends } = TIMES.backdraft;
        const { half, from, far } = REACH.backdraft;
        if (foe.own.draws) [foe.own.only, foe.own.draws] = [null, false];
        if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
        if (passes(at - dt, dt, locks)) layZone(w, foe, ahead(foe, (from + far) / 2), { kind: "stoker-draft", hw: half, hd: (far - from) / 2, turn: foe.heading, warn: blasts - locks, lasts: ends - blasts, damage: 19, push: 6, tall: 2.2 });
        const zone = w.zones.find(({ kind, by }) => kind === "stoker-draft" && by === foe.id);
        if (zone) {
          const { forth, left } = seenFrom(foe, w.hero);
          zone.damage = Math.abs(left) < half + 0.2 && forth > draftOf(w, foe, left) ? 0 : 19;
        }
        if (passes(at - dt, dt, blasts)) blow(w, foe, ahead(foe, 1, 0, 1.2));
      },
    },
  },
};

/** Form 2 shared acts carry their own rig names so `stoker.ts` and `shapes.test.ts` distinguish both silhouettes cleanly. */
const SECOND_ACTS: Readonly<Record<string, string>> = {
  idle: "uncoupled-idle",
  walk: "uncoupled-walk",
  stagger: "uncoupled-stagger",
  death: "uncoupled-death",
};

const doing: FoeKind["doing"] = (foe: Foe<StokerOwn>) => {
  const now = bossDoing(foe);
  if (foe.own.form === 1) return { act: SECOND_ACTS[now.act] ?? now.act, t: now.t };
  const sided = now.act === "blaze" || (now.act === "rush" && now.t! >= TIMES.rush.sticks);
  return sided ? { act: `${now.act}-${foe.own.side === 1 ? "left" : "right"}`, t: now.t } : now;
};

/** Balls for whatever a shot can meet. The fire counts only from in front of the door, and is as big as the door is open. */
function volumes(foe: Foe, w: World): Volume[] {
  if ((foe as Foe<StokerOwn>).own.form === 1) return uncoupledVolumes(foe as Foe<StokerOwn>, w);
  const { act, t } = doing(foe, w);
  const [weakUp, , low, high, ...thirds] = rowOf(w, foe);
  const turned = twistAt(act, t ?? 0);
  const at = (forth: number, left: number, up: number): Spot => {
    // What sits on the trunk turns with it.
    return ahead(foe, forth * Math.cos(turned) - left * Math.sin(turned), forth * Math.sin(turned) + left * Math.cos(turned), up);
  };
  const tall = high - low;
  const list: Volume[] = [
    { ...at(thirds[0]!, 0, low + tall * 0.2), r: 0.6 }, { ...at(thirds[1]!, 0, low + tall * 0.4), r: 0.78 }, { ...at((thirds[1]! + thirds[2]!) / 2, 0, low + tall * 0.6), r: 0.76 },
    { ...at(thirds[2]! + 0.1, 0.88, low + tall * 0.74), r: 0.42 }, { ...at(thirds[2]! + 0.1, -0.88, low + tall * 0.74), r: 0.42 }, { ...at(thirds[2]!, 0, low + tall * 0.82), r: 0.46 },
  ];
  const facing = Math.abs(turnTo(foe.heading + turned, headingTo(foe, w.hero)));
  if (facing < 1 || flatGap(foe, w.hero) < 0.1) {
    const door = doorAt(act, t ?? 0) + (act === "walk" || act === "idle" ? HANGS[Math.min(2, (foe as Foe<StokerOwn>).own.phase)]! : 0);
    const open = Math.min(1, Math.max(0, (door - AJAR) / 1.1));
    list.push({ ...at(thirds[1]! + 0.65, 0, weakUp + 0.08), r: 0.1 + 0.32 * open, weak: true });
  }
  for (const [piece, side] of Object.entries(VALVES) as [Valve, 1 | -1][]) {
    // From the other side the boiler stands before it.
    const seen = Math.abs(turnTo(foe.heading + turned + (side * Math.PI) / 2, headingTo(foe, w.hero)));
    if (hasPiece(foe as Foe<StokerOwn>, piece) && seen < 1.85) {
      const [left, up, forth] = valveAt(act, act === "walk" ? foe.way + foe.id * 0.37 * STRIDE : (t ?? 0), piece);
      list.push({ ...ahead(foe, forth, left, up), r: VALVE.r, weak: true, piece });
    }
  }
  return list;
}

const FORM1_TUNE = { ...PLAIN, radius: 1.05, weakRadius: 0.5, faces: 1, health: 940, speed: 2.1, rise: TIMES.rise, stagger: TIMES.stagger, tall: 3.4, near: 8, heavy: true } as const;

export const stoker: FoeKind = {
  tune: FORM1_TUNE,
  shapes,
  boss: {
    title: "The Stoker",
    marks: [0.74, 0.42],
    ends: UNCOUPLED_TIMES.death,
    plan,
    bars: [
      { title: "The Stoker", health: FORM1_TUNE.health, marks: [0.74, 0.42] },
      { title: "The Uncoupled Engine", health: UNCOUPLED_TUNE.health, marks: [0.5], tune: UNCOUPLED_TUNE, plan: uncoupledPlan, secret: true },
    ],
    turned: (_, foe: Foe<StokerOwn>) => {
      Object.assign(foe.own, {
        leapFrom: null,
        leapTo: null,
        // Its first bar may have run out before the backdraft came: that blow stays behind with it.
        ...(foe.own.draws && { only: null }),
        draws: false,
        pieces: Object.fromEntries(Object.entries(GOVERNORS).map(([name, { health }]) => [name, health])),
      });
    },
  },
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own, PIECES), side: 1, draws: false, leapFrom: null, leapTo: null } satisfies StokerOwn),
  think(w, foe, dt) {
    const his = foe as Foe<StokerOwn>;
    // On trial with an attack of Form 2 it breaks Form 1 immediately so the second stage can be rehearsed alone.
    if (his.own.only !== null && his.own.only in UNCOUPLED_ATTACKS && !his.own.form && !isBetween(foe) && foe.mood !== "rise") breakBar(w, foe);
    const { attack } = foe;
    bossMind(w, foe, dt);
    // Whoever is nearly out gets a breath between two of its attacks, and whoever is not gets none to spare.
    if (attack !== null && foe.attack === null) his.own.wait += w.hero.health < BREATH.below ? BREATH.more : -BREATH.less;
    if (foe.attack !== null || foe.mood !== "chase" || his.own.form === 1) return;
    const haste = HASTE[Math.min(2, his.own.phase)]!;
    [foe.vx, foe.vz] = [foe.vx * haste, foe.vz * haste];
  },
  takes(w, foe, points) {
    const his = foe as Foe<StokerOwn>;
    const was = foe.mood;
    const surging = his.own.form === 1 && points.weak && foe.attack === "meltdownVent" && foe.at < UNCOUPLED_TIMES.meltdownVent.bursts;
    const cost = bossTakes(w, foe, points) * (surging ? 1.25 : 1);
    // What it had only begun, or still held open, ends as it falters; waves, slag and coals on their way go on.
    if (foe.mood === "stagger" && was !== "stagger") {
      w.zones = w.zones.filter(({ by, kind }) => by !== foe.id || kind === "stoker-ring" || kind === "stoker-ember" || kind === "uncoupled-ring" || kind === "uncoupled-slag");
    }
    return cost;
  },
  doing,
  volumes,
  danger: (foe) => bossDanger(foe),
};
