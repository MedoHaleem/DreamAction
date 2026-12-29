import { castRay, footing } from "../ground";
import { gapTo, go, isMoving, mayAttack, wayTo } from "../minds";
import { ahead, chance, clamp, type Foe, type FoeKind, headingTo, hurt, moodOf, passes, PLAIN, sees, smooth, type Spot, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./crab-shapes";

/**
 * The Crab: it wears a car. It walks sideways and turns slowly; from near by it snaps with its big claw, and from further off
 * it draws in its legs and rams. Whatever it runs into throws it on its back, and there it lies with its belly up.
 *
 * An arrival's `own` may say `parked: true` (its car stands there and wakes) or `parked: false` (it falls out of the sky).
 * Left out, it is parked where a named wall of the level has just gone, and falls everywhere else.
 * A wall with a name that the level takes away as it runs into it throws it over like any other; for whatever else breaks
 * under it, a level may set `foe.own.met = true`.
 */
export const CRAB = {
  /** Radians a second: walking, when he has got round to its flank, and while it takes aim. Whoever runs round it at three metres is quicker. */
  turns: 1.3, hurries: 1.55, aims: 1.9,
  /** `right` and `left`: how far round it the claw comes. It strikes from its right and stops soon after the middle. */
  snap: { from: 2.75, warns: 0.75, tracks: 0.5, at: 0.1, lasts: 0.4, steps: 2.4, reach: 2.6, right: -0.66, left: 0.42, damage: 12, push: 5, rests: 1.25 },
  ram: { from: 4, to: 10, sights: 0.3, warns: 0.9, locks: 0.62, fast: 8.6, far: 10, damage: 14, push: 8, half: 1.02, nose: 1.55, waits: 1.1,
    /** It does not set off when something stands nearer than that in its way. */
    least: 4.6,
    /** After so many seconds it does so all the same. */
    patience: 3 },
  skid: { brakes: 0.36, lasts: 1.5 },
  /** On its back: in the air until it lands, then it lies, then it rolls over onto its feet. */
  flip: { lands: 0.6, lies: 3, rolls: 1 },
  /** Points that one opening can cost it while it is on its feet, be it in one shot or in many. After that the soft place has shut itself and gone dark until it opens its claws anew. On its back nothing helps it. */
  most: 50,
  /** Then it does not lie about either: from this second of its rest on it snatches its claws back, so many times as quickly. */
  alarm: { times: 3, rest: 0.3, skid: 0.5 },
  /** `wakes`: the part of its arrival that a parked car leaves out. */
  rise: { seconds: 2.3, wakes: 0.68 },
} as const;
export const DOWN = CRAB.flip.lands + CRAB.flip.lies + CRAB.flip.rolls;

// ---------- How it holds itself: its picture and its rules read the same numbers ----------

/** Metres and radians: up, forth, nose down, turned to its left, left side up, and how far the car has sunk down over its body. */
export interface Stance { up: number; forth: number; pitch: number; yaw: number; roll: number; sink: number }
/** Second, up, forth, nose down, sunk. */
type Key = readonly number[];
const LEVEL: Stance = { up: 0, forth: 0, pitch: 0, yaw: 0, roll: 0, sink: 0 };
const KEYS: Readonly<Record<string, readonly Key[]>> = {
  windup: [[0, 0, 0, 0], [0.2, -0.07, -0.03, 0.03], [0.48, 0.05, -0.17, -0.1], [0.75, 0.02, -0.21, -0.08]],
  snap: [[0, 0.02, -0.21, -0.08], [0.1, -0.13, 0.34, 0.09], [0.17, -0.19, 0.39, 0.14], [0.27, -0.14, 0.33, 0.08], [0.4, -0.15, 0.32, 0.09]],
  rest: [[0, -0.15, 0.32, 0.09], [0.45, -0.17, 0.29, 0.1], [0.8, -0.08, 0.12, 0.03], [1.02, 0.03, -0.03, -0.02], [1.25, 0, 0, 0]],
  draw: [[0, 0, 0, 0, 0], [0.16, 0.07, 0.02, -0.03, 0], [0.4, -0.35, 0.02, 0.02, 0.15], [0.48, -0.31, 0, 0, 0.11], [0.7, -0.33, -0.18, -0.06, 0.13], [0.9, -0.34, -0.22, -0.07, 0.13]],
  charge: [[0, -0.33, 0, 0.035, 0.13]],
  skid: [[0, -0.33, 0, 0.035, 0.13], [0.11, -0.29, 0.15, 0.25, 0.08], [0.3, -0.2, 0.1, 0.19, 0], [0.5, -0.05, -0.13, -0.15, -0.04], [0.68, -0.18, -0.01, 0.06, 0.06], [0.84, -0.11, 0, -0.02, 0], [1.2, -0.08, 0, 0.01, 0], [1.5, 0, 0, 0, 0]],
  flinch: [[0, 0, 0, 0], [0.07, -0.08, -0.06, 0.05, 0.05], [0.3, 0, 0, 0]],
  stagger: [[0, 0, 0, 0], [0.12, 0.02, -0.16, -0.16], [0.34, -0.2, -0.12, 0.06, 0.08], [0.6, -0.1, 0.03, 0.04], [0.9, 0, 0, 0]],
};
/** How far it swings round for a blow and after it. */
const SWINGS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  windup: [[0, 0], [0.17, 0.1], [0.32, -0.12], [0.47, -0.34], [0.75, -0.3]],
  snap: [[0, -0.3], [0.1, 0.2], [0.18, 0.34], [0.4, 0.27]],
  rest: [[0, 0.27], [0.34, 0.22], [0.62, 0.14], [1, -0.05], [1.25, 0]],
  skid: [[0.04, 0], [0.25, 0.19], [0.47, -0.07], [0.68, 0.03], [0.9, 0]],
  stagger: [[0, 0], [0.12, 0.16], [0.34, 0.1], [0.6, -0.04], [0.9, 0]],
};
/** The corners of the car as it is modelled, from the point it turns about, for what touches the ground when it lies. */
export const PIVOT = 1.1;
const HULL = [[0.44, 1.714, 0.27], [0.44, 1.714, -0.66], [0.51, 1.67, 0.3], [0.51, 1.67, -0.7], [0.17, 1.75, 0.05], [0.17, 1.75, -0.4], [0.62, 1.28, 0.95], [0.62, 1.3, -0.98], [0.7, 1, 0.9], [0.7, 1, -0.95], [0.66, 0.8, 1.04], [0.66, 0.8, -1.08], [0.68, 0.86, 0.9], [0.68, 0.86, -0.92]] as const;
/** How high its middle has to be for no corner of the car to go through the ground. */
export function grounded(pitch: number, roll: number, sink = 0): number {
  const [sp, cp, sr, cr] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  let low = Infinity;
  for (const [x, y, z] of HULL) for (const side of [1, -1]) low = Math.min(low, sr * x * side + cr * ((y - PIVOT - sink) * cp - z * sp));
  return -low - PIVOT;
}
const led = (keys: readonly (readonly number[])[], t: number, column = 1): number => {
  const next = keys.findIndex(([at]) => at! > t);
  const last = (key: readonly number[]): number => key[column] ?? 0;
  if (next === 0) return last(keys[0]!);
  if (next < 0) return last(keys[keys.length - 1]!);
  const [a, b] = [keys[next - 1]!, keys[next]!];
  return last(a) + (last(b) - last(a)) * smooth(a[0]!, b[0]!, t);
};
/** Into the wall with its nose; then its front goes up and over backwards, and it comes down on its roof. */
const OVER = [[0, 0.035], [0.08, 0.44], [0.17, 0.3], [0.34, -1.15], [0.5, -2.55], [CRAB.flip.lands, -Math.PI]] as const;
/** It rocks on its roof, tries it twice, and then heaves itself onto its side, hangs there, and falls over onto its feet. */
const { lands, lies } = CRAB.flip;
const ROLLS = lands + lies;
const ROCKS = [[lands, 0], [lands + 0.16, 0.15], [lands + 0.44, -0.12], [lands + 0.74, 0.08], [lands + 1.05, 0], [2.2, 0], [2.42, 0.16], [2.66, -0.2], [2.9, 0.1], [3.08, 0], [3.3, 0.24], [ROLLS, -0.38], [ROLLS + 0.4, 1.42], [ROLLS + 0.52, 1.66], [ROLLS + 0.74, 3.02], [ROLLS + 0.85, 3.23], [DOWN, Math.PI]] as const;
function onItsBack(t: number): Stance {
  if (t < lands) {
    const pitch = led(OVER, t);
    const hop = 0.42 * Math.sin(Math.PI * clamp((t - 0.14) / (lands - 0.14), 0, 1));
    return { up: Math.max(led([[0, -0.33], [0.07, -0.11], [0.2, -0.04], [0.34, 0.1], [0.5, -0.5]], t), grounded(pitch, 0)) + hop, forth: led([[0, 0], [0.08, 0.14], [0.3, 0], [lands, 0]], t), pitch, yaw: 0, roll: 0, sink: led([[0, 0.13], [0.08, 0.2], [0.4, 0]], t) };
  }
  // On its back it looks the other way: `heading` turned round with it, so that rolling over sets it on its feet.
  const roll = Math.PI + led(ROCKS, t);
  const bounce = 0.13 * Math.abs(Math.sin(Math.PI * clamp((t - lands) / 0.24, 0, 1))) + 0.04 * Math.sin(Math.PI * clamp((t - lands - 0.24) / 0.15, 0, 1));
  const lying = grounded(0, roll);
  const up = lying + (Math.max(0, lying) - lying) * smooth(ROLLS + 0.5, ROLLS + 0.72, t) - 0.16 * Math.sin(Math.PI * smooth(ROLLS + 0.66, DOWN, t));
  return { up: up + bounce, forth: 0, pitch: 0, yaw: 0, roll, sink: 0 };
}
export function stanceOf(act: string, t: number): Stance {
  if (act === "flip") return onItsBack(t);
  const keys = KEYS[act];
  return keys ? { up: led(keys, t), forth: led(keys, t, 2), pitch: led(keys, t, 3), yaw: SWINGS[act] ? led(SWINGS[act], t) : 0, roll: 0, sink: led(keys, t, 4) } : LEVEL;
}
/** A place of its body as modelled, told in its own metres in this stance. `shell` 1 belongs to the car, 0 to the crab. */
export function placeOf([x, y, z]: readonly [number, number, number], { up, forth, pitch, yaw, roll, sink }: Stance, shell = 0): [number, number, number] {
  const [sp, cp, sr, cr] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  const high = y - PIVOT - sink * shell;
  const [ny, deep] = [high * cp - z * sp, high * sp + z * cp];
  const [nx, nz] = [x * Math.cos(yaw) + deep * Math.sin(yaw), deep * Math.cos(yaw) - x * Math.sin(yaw)];
  return [nx * cr - ny * sr, nx * sr + ny * cr + PIVOT + up, nz + forth];
}

// ---------- Where it can be hit ----------

type Ball = readonly [at: readonly [number, number, number], r: number];
const both = (list: readonly Ball[]): Ball[] => list.flatMap(([[x, y, z], r]): Ball[] => [[[x, y, z], r], [[-x, y, z], r]]);
export const CAR_BALLS = both([
  [[0.3, 1.12, 0.76], 0.27], [[0.36, 1.08, 0.42], 0.32], [[0.3, 1.14, 0.02], 0.38], [[0.3, 1.14, -0.42], 0.38], [[0.34, 1.12, -0.78], 0.32], [[0.26, 1.46, 0.14], 0.26], [[0.26, 1.48, -0.2], 0.27], [[0.26, 1.46, -0.52], 0.26],
]);
export const FACE: Ball = [[0, 0.64, 0.8], 0.27];
export const BELLY: readonly Ball[] = [[[0, 0.68, 0.36], 0.3], [[0, 0.7, 0.02], 0.3]];
const LEG_BALLS = both([[[0.71, 0.68, 0.36], 0.12], [[0.76, 0.67, 0.01], 0.12], [[0.68, 0.68, -0.34], 0.12], [[0.86, 0.42, 0.48], 0.1], [[0.95, 0.42, 0], 0.1], [[0.78, 0.42, -0.46], 0.1]]);
/** What a hit on its claws counts; and what both of them cover together when they are up, the largest of all its balls, so that whoever aims at it aims there. */
const SHELL = 0.4;
const GAP = 0.45;
/** How large the soft place is once it has shut itself: as `GUARD`, for whoever aims at it. */
const CLOSED = 0.385;
export const GUARD: Ball = [[0, 0.6, 1.02], 0.39];
/** The middle of its big claw, for whoever aims at it: at its side, drawn back to strike, and at the end of the blow. */
type At = readonly [number, number, number];
const UP: At = [-0.15, 0.65, 1.2];
const CLAW: Readonly<Record<string, readonly (readonly [second: number, at: At])[]>> = {
  windup: [[0, UP], [0.17, [-0.04, 0.36, 1.25]], [0.27, [-0.86, 0.62, 1.22]], [0.37, [-1.33, 1.19, 0.62]], [0.47, [-1.43, 1.38, 0.2]], [0.75, [-1.41, 1.32, 0.21]]],
  snap: [[0, [-1.41, 1.32, 0.21]], [0.05, [-0.99, 0.8, 1.37]], [0.075, [-0.52, 0.59, 1.77]], [0.1, [0.02, 0.38, 1.93]], [0.18, [0.5, 0.21, 1.75]], [0.4, [0.31, 0.37, 1.78]]],
  rest: [[0, [0.31, 0.37, 1.78]], [0.35, [0.21, 0.28, 1.74]], [0.65, [-0.02, 0.38, 1.66]], [0.94, [-0.4, 0.51, 1.29]], [1.04, [-0.4, 0.57, 1.22]], [1.25, UP]],
  draw: [[0, UP], [0.15, [-1.28, 0.8, 1.05]], [0.28, [-1.32, 0.55, 0.76]], [0.4, [-0.95, 0.4, 0.2]], [0.9, [-0.95, 0.44, 0]]],
  charge: [[0, [-0.95, 0.41, 0.18]]],
  skid: [[0, [-0.95, 0.41, 0.18]], [0.1, [-1.29, 0.3, 0.97]], [0.27, [-0.5, 0.29, 1.47]], [0.4, [-0.62, 0.34, 1.31]], [0.5, [-0.64, 0.6, 1.2]], [0.61, [-0.56, 0.34, 1.24]], [0.85, [-0.31, 0.35, 1.08]], [1.05, [-0.28, 0.35, 1.11]], [1.5, UP]],
  stagger: [[0, UP], [0.04, [-0.92, 0.72, 1.18]], [0.12, [-1.08, 0.96, 1.11]], [0.35, [-0.81, 0.31, 1.17]], [0.6, [-0.31, 0.35, 1.08]], [0.7, [-0.27, 0.35, 1.1]], [0.9, UP]],
};
export function clawAt(act: string, t: number): At {
  const keys = CLAW[act];
  if (!keys) return UP;
  return [0, 1, 2].map((i) => led(keys.map(([at, p]) => [at, p[i]!]), t)) as unknown as At;
}

// ---------- Its feet ----------

export type Leg = "FL" | "FR" | "ML" | "MR" | "BL" | "BR";
const LEGS = ["FL", "FR", "ML", "MR", "BL", "BR"] as const satisfies readonly Leg[];
/** Three stand while the other three step. */
const THREES = [["FL", "MR", "BL"], ["FR", "ML", "BR"]] as const;
/** Where they stand when it stands still, to its left and ahead of it. */
export const HOME: Readonly<Record<Leg, readonly [left: number, ahead: number]>> = { FL: [0.905, 0.64], FR: [-0.905, 0.64], ML: [1.09, 0], MR: [-1.09, 0], BL: [0.765, -0.62], BR: [-0.765, -0.62] };
export interface Foot {
  x: number;
  z: number;
  up: number;
  /** A step: from where, and how far it is in it; null while it stands. */
  from: { x: number; z: number } | null;
  k: number;
}
const homeOf = (foe: Foe, leg: Leg): Spot => ahead(foe, HOME[leg][1], HOME[leg][0]);
const STEPS = { lasts: 0.135, off: 0.13, high: 0.17 } as const;

export interface CrabOwn {
  /** Which attack its warning is for. */
  ram: boolean;
  /** Metres it has come in this charge, and how many walls had gone as it set off. */
  ran: number;
  gone: number;
  /** Seconds since it was thrown over; null while it is on its feet. */
  down: number | null;
  /** Seconds until it may ram again. */
  waits: number;
  parked: boolean;
  /** A level says that it has run into something. */
  met: boolean;
  /** Points it has lost since it opened its claws last. */
  lost: number;
  /** Seconds since its soft place was hit last. */
  winced: number;
  gap: number;
  /** Seconds for which it has not come along although it wanted to, and until it may change its side again. */
  stuck: number;
  keeps: number;
  /** Seconds since it saw him last, and for which something has stood between them since its last attack. */
  blind: number;
  barred: number;
  /** How it goes over the ground: so much weight neither starts nor turns round at once. */
  drift: readonly [x: number, z: number];
  /** On its way to him, not yet round him. */
  comes: boolean;
  feet: Record<Leg, Foot>;
  three: 0 | 1;
}
type Crab = Foe<CrabOwn>;
const standing = (foe: Foe): Record<Leg, Foot> => Object.fromEntries(LEGS.map((leg) => {
  const { x, z } = homeOf(foe, leg);
  return [leg, { x, z, up: 0, from: null, k: 0 }];
})) as Record<Leg, Foot>;

/** Every foot stands where it is until the body has gone too far from it. */
function walkOn(w: World, foe: Crab, turned: number, dt: number): void {
  const { feet } = foe.own;
  if (dt <= 0) return;
  const [vx, vz, spin] = [foe.vx + foe.kx, foe.vz + foe.kz, turned / dt];
  const lead = 0.13;
  const later = { x: foe.x + vx * lead, y: foe.y, z: foe.z + vz * lead, heading: foe.heading + clamp(spin, -2.5, 2.5) * lead };
  let landed: Spot | null = null;
  for (const leg of LEGS) {
    const foot = feet[leg];
    if (!foot.from) continue;
    const to = ahead(later, HOME[leg][1], HOME[leg][0]);
    foot.k = Math.min(1, foot.k + dt / STEPS.lasts);
    const k = smooth(0, 1, foot.k);
    [foot.x, foot.z, foot.up] = [foot.from.x + (to.x - foot.from.x) * k, foot.from.z + (to.z - foot.from.z) * k, Math.sin(Math.PI * foot.k) * STEPS.high];
    if (foot.k < 1) continue;
    [foot.from, foot.up] = [null, 0];
    landed = { x: foot.x, y: foe.y, z: foot.z };
  }
  const fast = Math.hypot(vx, vz);
  if (landed) w.events.push({ kind: "own", what: "crab-foot", ...landed, loud: Math.min(1, 0.4 + fast * 0.25) });
  if (LEGS.some((leg) => feet[leg].from)) return;
  const off = (leg: Leg): number => {
    const to = homeOf(foe, leg);
    return Math.hypot(feet[leg].x - to.x, feet[leg].z - to.z);
  };
  const next = (1 - foe.own.three) as 0 | 1;
  const far = [Math.max(...THREES[0].map(off)), Math.max(...THREES[1].map(off))] as const;
  const least = fast > 0.3 ? STEPS.off : 0.07;
  const goes = far[next] > least ? next : far[foe.own.three] > least * 1.5 ? foe.own.three : null;
  if (goes === null) return;
  foe.own.three = goes;
  for (const leg of THREES[goes]) Object.assign(feet[leg], { from: { x: feet[leg].x, z: feet[leg].z }, k: 0 });
}

// ---------- Its mind ----------

const { snap, ram, skid, alarm } = CRAB;
/** Turns slowly, at so many radians a second, and not at one jerk. */
function veer(foe: Foe, to: number, most: number, dt: number): void {
  const off = turnTo(foe.heading, to);
  foe.heading += clamp(off * 5, -most, most) * dt;
}
const say = (w: World, what: string, at: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y, z: at.z, loud });
/** Whether it stood there as a car: a wall of the level with a name has just gone from its place. */
const wasThere = (w: World, { x, z }: Spot): boolean => w.level.walls.some((wall) => wall.id !== undefined && w.off.has(wall.id) && Math.hypot(wall.x - x, wall.z - z) < 1.2);
const ground = (w: World, foe: Foe, way: number, far: number): boolean => {
  const under = footing(w, { x: foe.x + Math.sin(way) * far, y: foe.y, z: foe.z + Math.cos(way) * far }, 0.6);
  return under !== null && under.y > foe.y - 0.6 && castRay(w, [foe.x, foe.y + 0.5, foe.z], [Math.sin(way), 0, Math.cos(way)], far, { solid: true, floors: false }).what === null;
};

/** Whether something that it cannot walk through stands between them, so near to it that a charge would end before it had begun. */
function isBarred(w: World, foe: Crab, way: number, gap: number, within: number): boolean {
  const far = Math.min(gap - 0.8, within);
  return [-0.7, 0, 0.7].some((left) => {
    const { x, y, z } = ahead(foe, 0, left);
    return castRay(w, [x, y + 0.5, z], [Math.sin(way), 0, Math.cos(way)], far, { solid: true, floors: false }).what !== null;
  });
}

function chase(w: World, foe: Crab, dt: number): void {
  const { hero } = w;
  const { own } = foe;
  const { tune } = crab;
  const gap = gapTo(w, foe);
  const [way, to] = [wayTo(w, foe), headingTo(foe, hero)];
  const seen = sees(w, foe, hero);
  const [free, level] = [mayAttack(w, foe), Math.abs(hero.y - foe.y) < 1.6];
  const off = Math.abs(turnTo(foe.heading, to));
  const barred = seen && level && isBarred(w, foe, to, gap, ram.least);
  if ((barred || !seen) && level && gap < ram.to) own.barred += dt;
  // Whoever stays behind something makes it lose its patience: it charges what stands between them, and lies on its back for it.
  const furious = own.barred > ram.patience && !isBarred(w, foe, to, gap, ram.nose + 0.7);
  if (free && (seen || furious) && level && foe.t > 0.35) {
    const near = seen && gap < snap.from && off < 0.4;
    if (near || (gap >= ram.from && gap <= ram.to && off < ram.sights && own.waits <= 0 && (!barred || furious))) {
      [own.ram, own.lost, own.barred] = [!near, 0, 0];
      moodOf(foe, "windup");
      tell(w, "windup", foe);
      return;
    }
  }
  // It gives up a way on which it does not get on.
  own.stuck = Math.hypot(foe.pace.ahead, foe.pace.left) < tune.speed * 0.25 && foe.t > 0.4 ? own.stuck + dt : 0;
  own.keeps -= dt;
  const open = (side: number): boolean => ground(w, foe, to + (Math.PI / 2) * side, 1.8);
  if (own.keeps <= 0 && (own.stuck > 0.3 || (!own.comes && !open(foe.side) && open(-foe.side)))) [foe.side, own.stuck, own.keeps] = [-foe.side as 1 | -1, 0, 0.9];
  own.blind = seen ? 0 : own.blind + dt;
  // It sees him over a bonnet, but there is no way through: it goes round, looking at him all the while.
  if (barred && gap > snap.from && open(foe.side)) {
    veer(foe, to, CRAB.turns, dt);
    go(foe, to, ground(w, foe, to, 1.5) ? 0.45 : 0, 0.85 * foe.side);
    return;
  }
  const knows = own.blind < 0.6;
  own.comes = !knows || !level || gap > (own.comes ? ram.to - 1.5 : ram.to);
  if (own.comes) {
    // The way along the level ends beside him if he stands behind something there: after two seconds it goes round to look, for six.
    if (level && gap < ram.to && own.blind % 8 > 2 && open(foe.side)) {
      veer(foe, to, CRAB.turns, dt);
      go(foe, to, 0.35, 0.85 * foe.side);
      return;
    }
    // On its way it goes with its flank first, as crabs do, and keeps one eye on him; once it is near enough to ram, it takes aim.
    veer(foe, knows && level && gap < ram.to ? to : way - foe.side * 1.05, CRAB.turns, dt);
    go(foe, way, 1);
    return;
  }
  // Whoever has got round it makes it stop and turn, or it would run after its own tail.
  const flanked = Math.abs(off) > 0.7;
  veer(foe, to, flanked ? CRAB.hurries : CRAB.turns, dt);
  // Too near to ram and too far to snap: it closes in. Otherwise it sidles round him and waits for its line.
  const close = free && (gap < ram.from || own.waits > 0.5);
  let inward = close ? clamp((gap - snap.from + 0.35) * 1.4, -0.4, 0.62) : clamp((gap - 6.2) * 0.4, -0.45, 0.45);
  if (!ground(w, foe, to + (inward < 0 ? Math.PI : 0), 1.6)) inward = 0;
  // With nothing to stand on at either side it can only come nearer.
  const around = open(foe.side) ? Math.sqrt(1 - inward * inward) * foe.side * (flanked ? 0.12 : close && gap < snap.from ? 0.35 : 0.95) : 0;
  // `around` runs to the left of the way to him, which is where its own left is once it looks at him.
  go(foe, to, around === 0 ? Math.max(inward, 0.4) : inward, around);
}

/** Whether a wall right before its bumper has just been broken: levels take it away before it is reached. */
function breaks(w: World, foe: Crab): boolean {
  if (w.off.size <= foe.own.gone) return false;
  const { x, z } = ahead(foe, 1.6);
  return w.level.walls.some((wall) => {
    if (wall.id === undefined || !w.off.has(wall.id)) return false;
    const [hw, hd] = wall.shape === "box" ? [wall.hw, wall.hd] : [wall.r, wall.r];
    return Math.hypot(Math.max(0, Math.abs(x - wall.x) - hw), Math.max(0, Math.abs(z - wall.z) - hd)) < 0.9;
  });
}

function charge(w: World, foe: Crab, dt: number): void {
  const { hero } = w;
  const { own } = foe;
  own.ran += Math.max(0, foe.pace.ahead) * dt;
  if (own.met || breaks(w, foe) || (foe.t > 0.2 && foe.pace.ahead < ram.fast * 0.42)) {
    own.down = 0;
    moodOf(foe, "stagger");
    say(w, "crab-hits", ahead(foe, 1.1, 0, 0.6), 1.4);
    return;
  }
  go(foe, foe.heading, smooth(-0.04, 0.16, foe.t), 0, ram.fast);
  const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
  const [forth, left] = [dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading), dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading)];
  if (!foe.struck && forth > -0.9 && forth < ram.nose && Math.abs(left) < ram.half && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, ram.damage, foe, ram.push);
  if (own.ran < ram.far - 1.4 && !foe.struck) return;
  moodOf(foe, "rest");
  foe.rests = skid.lasts;
  say(w, "crab-skids", foe);
}

/** Thrown back from what it hit, on its back, and round again. */
function lie(w: World, foe: Crab, dt: number): void {
  const { own } = foe;
  const was = own.down!;
  const t = (own.down = was + dt);
  if (foe.mood !== "stagger") moodOf(foe, "stagger"); // an angel beside it does not set it on its feet
  if (t < lands) go(foe, foe.heading, -smooth(0.1, 0.2, t) * smooth(lands + 0.05, 0.4, t), 0, 3);
  if (passes(was, dt, lands)) {
    foe.heading += Math.PI;
    say(w, "crab-lands", foe, 1.5);
  }
  if (passes(was, dt, ROLLS + 0.72)) say(w, "crab-up", foe);
  if (t < DOWN) return;
  [own.down, own.waits, own.feet] = [null, 0.6, standing(foe)];
  moodOf(foe, "chase");
}

const seconds = ({ own }: Crab): number => CRAB.rise.seconds - (own.parked ? CRAB.rise.wakes : 0);
/** Acts in which its feet are its own business and not the walk's. */
const holdsFeet = ({ mood, t, own }: Crab): boolean => own.down !== null || mood === "rise" || (mood === "lunge" && own.ram) || (mood === "rest" && own.ram && t < 0.42);

/** While it walks and waits it holds its claws before the soft place. An attack opens them, and what comes after it brings them back: these are the seconds at which they are away and there again. */
const { windup: OPENS, draw: SPREADS, rest: SHUTS, skid: CLOSES, stagger: GATHERS } = { windup: 0.24, draw: 0.1, rest: 1.05, skid: 1.3, stagger: 0.8 };
export function guards({ mood, own, t }: Crab): boolean {
  if (own.down !== null) return false;
  switch (mood) {
    case "chase": return true;
    case "windup": return t < (own.ram ? SPREADS : OPENS);
    case "rest": return t > (own.ram ? CLOSES : SHUTS);
    case "stagger": return t > GATHERS;
    default: return false;
  }
}

/** Whether its soft place has had enough for this time. */
export const spent = ({ own }: Crab): boolean => own.down === null && own.lost >= CRAB.most;

export const crab: FoeKind = {
  says: "Wait for its claws to open, or lure its car-shell charge into a wall to flip its belly up.",
  tune: { ...PLAIN, radius: 1.05, weakRadius: 0.3, faces: 1, health: 160, speed: 2.3, rise: CRAB.rise.seconds, near: ram.to, ring: 6, windup: ram.warns, lungeSpeed: ram.fast, damage: ram.damage, stagger: 0.9, flinch: 0.3, kick: 0.5, tall: 1.75, heavy: true },
  shapes,
  starts(w, foe: Crab, own) {
    const parked = typeof own.parked === "boolean" ? own.parked : wasThere(w, foe);
    foe.own = { ram: false, ran: 0, gone: 0, down: null, waits: 0.15, parked, met: false, lost: 0, winced: 9, gap: 9, stuck: 0, keeps: 0, blind: 0, barred: 0, drift: [0, 0], comes: true, feet: standing(foe), three: 0 } satisfies CrabOwn;
  },
  takes(_, foe: Crab, { points, weak, by }) {
    if ((weak || (guards(foe) && points > 0)) && by === "shot") foe.own.winced = 0;
    if (foe.own.down !== null || by !== "shot") return points;
    if (!weak) return Math.min(points, CRAB.most);
    const cost = Math.min(points, Math.max(0, CRAB.most - foe.own.lost));
    foe.own.lost += cost;
    return cost;
  },
  danger: ({ mood, t, own, struck }: Crab) => {
    if (own.down !== null) return null;
    const runs = Math.max(0, own.gap - ram.nose) / ram.fast;
    if (mood === "windup") return own.ram ? ram.warns - t + runs : snap.warns + snap.at - t;
    return mood === "lunge" && own.ram && !struck ? runs : null;
  },
  think(w, foe: Crab, dt) {
    const { own } = foe;
    const { hero } = w;
    const looked = foe.heading;
    if (foe.mood !== "chase") own.drift = [0, 0];
    [foe.vx, foe.vz] = [0, 0];
    [own.waits, own.winced, own.gap] = [Math.max(0, own.waits - dt), own.winced + dt, gapTo(w, foe)];
    if (own.down !== null) lie(w, foe, dt);
    else switch (foe.mood) {
      case "rise":
        if (foe.t < seconds(foe)) break;
        own.parked = false; // when it comes again, it is from above
        moodOf(foe, "chase");
        break;
      case "chase":
        chase(w, foe, dt);
        if (foe.mood !== "chase") break;
        own.drift = [own.drift[0] + clamp(foe.vx - own.drift[0], -11 * dt, 11 * dt), own.drift[1] + clamp(foe.vz - own.drift[1], -11 * dt, 11 * dt)];
        [foe.vx, foe.vz] = own.drift;
        break;
      case "windup": {
        if (foe.t < (own.ram ? ram.locks : snap.tracks)) veer(foe, headingTo(foe, hero), CRAB.aims, dt);
        if (foe.t < (own.ram ? ram.warns : snap.warns)) break;
        [own.ran, own.met, own.gone] = [0, false, w.off.size];
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      }
      case "lunge":
        if (own.ram) {
          charge(w, foe, dt);
          break;
        }
        if (foe.t < snap.at + 0.02) go(foe, foe.heading, 1, 0, snap.steps);
        if (passes(foe.t - dt, dt, snap.at)) {
          say(w, "crab-snaps", ahead(foe, 2.1, -0.05, 0.4), 1.2);
          const off = turnTo(foe.heading, headingTo(foe, hero));
          if (own.gap < snap.reach && off > snap.right && off < snap.left && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, snap.damage, foe, snap.push);
        }
        if (foe.t < snap.lasts) break;
        foe.rests = snap.rests;
        moodOf(foe, "rest");
        break;
      case "rest":
        if (own.ram && foe.t < skid.brakes) {
          go(foe, foe.heading, (1 - foe.t / skid.brakes) ** 1.5, 0, ram.fast);
          if (own.met || breaks(w, foe) || (foe.t > 0.03 && foe.t < 0.2 && foe.pace.ahead < ram.fast * 0.2)) {
            own.down = 0;
            say(w, "crab-hits", ahead(foe, 1.1, 0, 0.6), 1.2);
            break;
          }
        }
        // Once it stands after a charge, it already looks round for him.
        if (own.ram && foe.t > alarm.skid) veer(foe, headingTo(foe, hero), CRAB.turns, dt);
        if (spent(foe) && foe.t > (own.ram ? alarm.skid : alarm.rest)) foe.t += dt * (alarm.times - 1);
        if (foe.t < foe.rests) break;
        own.waits = own.ram ? ram.waits * (0.7 + 0.6 * chance(w)) : 0.3;
        if (chance(w) < 0.5) foe.side = -foe.side as 1 | -1;
        moodOf(foe, "chase");
        break;
      case "flinch":
      case "stagger":
        if (foe.t >= crab.tune.stagger) moodOf(foe, "chase");
        break;
      case "held":
    }
    if (holdsFeet(foe)) own.feet = standing(foe);
    else walkOn(w, foe, turnTo(looked, foe.heading), dt);
  },
  doing(foe: Crab) {
    const { mood, t, own, pace } = foe;
    if (own.down !== null) return { act: "flip", t: own.down };
    switch (mood) {
      case "rise": return own.parked ? { act: "wake", t } : { act: "rise", t };
      case "windup": return { act: own.ram ? "draw" : "windup", t };
      case "lunge": return own.ram ? { act: "charge", t: null } : { act: "snap", t };
      case "rest": return { act: own.ram ? "skid" : "rest", t };
      case "stagger": return { act: "stagger", t };
      case "held": return { act: "idle", t: null };
      default:
        if (own.winced < 0.3) return { act: "flinch", t: own.winced };
        return { act: isMoving({ pace }) ? "sidle" : "idle", t: null };
    }
  },
  volumes(foe: Crab, w) {
    const { act, t } = crab.doing(foe, w);
    const stance = stanceOf(act, t ?? 0);
    const ball = ([at, r]: Ball, more: Partial<Volume>, shell = 0): Volume => {
      const [left, up, forth] = placeOf(at, stance, shell);
      return { ...ahead(foe, forth, left, up), r, ...more };
    };
    const down = foe.own.down !== null;
    // The small claw is not enough for the whole of its left: whoever gets round it there sees the amber again.
    const guarded = guards(foe) && turnTo(foe.heading, headingTo(foe, w.hero)) < GAP;
    const shut = guarded || spent(foe);
    const soft = (down ? [...BELLY, FACE] : [FACE]).map(([at, r]) => ball([at, shut && !guarded ? CLOSED : r], shut ? { worth: SHELL } : { weak: true }));
    const [x, y, z] = clawAt(act, t ?? 0);
    const tucked = foe.mood === "windup" || foe.mood === "lunge";
    const small: readonly Ball[] = guarded ? [[[0.33, 0.6, 1.14], 0.2], GUARD] : tucked ? [] : [[[0.41, 0.36, 0.98], 0.15]];
    const claws: Volume[] = down ? [] : [{ ...ahead(foe, z, x, y), r: 0.26, worth: SHELL }, ...small.map(([[left, up, forth], r]) => ({ ...ahead(foe, forth + stance.forth, left, up), r, worth: SHELL }))];
    return [...soft, ...CAR_BALLS.map((one) => ball(one, { worth: 0 }, 1)), ...LEG_BALLS.map((one) => ball(one, { worth: 0.5 })), ...claws];
  },
};
