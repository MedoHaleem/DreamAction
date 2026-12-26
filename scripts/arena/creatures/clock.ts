import { Euler, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AXLE, BONES, COGS, FLYING, GEARS, HANDS, HANGING, JOINT, LOW, MIDDLE, partsOf, pieceAngle, pieceOf, PIVOT, RIM, ROD, TIP } from "./clock-shape";
import { type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "./rig";

/**
 * The Clock. An act says in plain numbers where its body, rings, hands, heart and scythe are; `settle` puts the bones
 * there, holds everything above the floor and lets the cloth follow late. Because the numbers are what is led over
 * from act to act, the scythe never comes off its rod on the way.
 */

const TURN = Math.PI * 2;

/** How often each hand goes round while the clock lies flat, and how far it reaches from the middle. */
export const SWEEP = { long: { turns: 2, reach: 6 }, short: { turns: 1, reach: 6 } } as const;
/** Which way a hand points while the clock lies flat, `t` seconds into it: a heading, 0 along +z and a quarter turn along +x. */
export const sweepHeading = (which: keyof typeof SWEEP, t: number): number => {
  const a = FLAT_FROM[which] - (TURN * SWEEP[which].turns * t) / ACTS.flat.seconds;
  return Math.atan2(-Math.sin(a), -Math.cos(a));
};
const FLAT_FROM = { long: 0, short: Math.PI } as const;

const ACTS = {
  idle: { seconds: 4, loops: true },
  rise: { seconds: 3, loops: false },
  windup: { seconds: 1.1, loops: false },
  swing: { seconds: 0.5, loops: false },
  stuck: { seconds: 4, loops: false },
  flat: { seconds: 6, loops: true },
  spit: { seconds: 0.7, loops: false },
  turnback: { seconds: 2, loops: true },
  stunned: { seconds: 4, loops: false },
  death: { seconds: 3, loops: false },
} as const;

/** Seconds in which an act leads over from the one before: it is five metres wide, and 0.12 s would look like a jump. */
const LEAD: Readonly<Record<string, number>> = { idle: 0.6, windup: 0.3, swing: 0.12, flat: 0.7, spit: 0.2, turnback: 0.4, stunned: 0.4, stuck: 0.2, death: 0.25 };

type Three = [number, number, number];
interface Stance {
  at: Three;
  /** Leaning back below 0, turned to its left, left side up. */
  lean: Three;
  /** The rings' turns, clockwise, from the outer to the inner; how far each has come forward, and how it hangs askew. */
  spin: Three;
  out: Three;
  askew: Three;
  heart: number;
  heartSize: number;
  /** Each hand's angle, clockwise from the top. */
  long: number;
  short: number;
  /** How far the hands have come forward, how much their points drop back, and how much longer they are. */
  handsOut: number;
  droop: number;
  longer: Three;
  /** Where the blade is joined to its rod, and how it lies: tipped sideways, heading, dip (-90 degrees is level), rolled about the rod. */
  joint: Three;
  blade: [tip: number, heading: number, dip: number, roll: number];
  bladeSize: number;
  /** How much of the point is in the ground. */
  sunk: number;
  /** A wind of its own on the cloth, and 1 for ribbons that hang down limp. */
  gust: Three;
  limp: number;
  /** Seconds since the small gears flew, below 0 while they sit on the dial; seconds since the rings burst. */
  thrown: number;
  burst: number;
  /** 1 for the crown of blue around the rim while time runs backwards. */
  blue: number;
  /** 1 where the floor does not hold it, because it comes up from below. */
  deep: number;
}

/** One tick a second, with a kick past the mark. */
const tick = (x: number): number => Math.floor(x) + through([[0, 0], [0.09, 1.4], [0.2, 0.85], [0.32, 1]], x - Math.floor(x));

const quaternion = (x: number, y: number, z: number): Quaternion => new Quaternion().setFromEuler(new Euler(x, y, z, "ZYX"));
const turned = (p: Vec3, q: Quaternion): Vector3 => new Vector3(...p).applyQuaternion(q);
const bodyPoint = (s: Stance, p: Vec3): Vector3 => turned([p[0], p[1] - MIDDLE, p[2]], quaternion(...s.lean)).add(new Vector3(...s.at));
const bladeTurn = ([tip, heading, dip, roll]: Stance["blade"]): Quaternion => {
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tip);
  return q.multiply(new Quaternion().setFromEuler(new Euler(dip, heading, 0, "YXZ"))).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), roll));
};
/** Lets the scythe hang from its hook, swung to the side and forward, but never through the dial in front of it. */
function hang(s: Stance, side: number, forward = 0, rod = ROD): void {
  const hook = bodyPoint(s, PIVOT);
  const ahead = Math.min(forward, -s.lean[0]);
  const q = bladeTurn([side, 0, -ahead, 0]);
  s.joint = hook.add(turned([0, -rod, 0], q)).toArray() as Three;
  s.blade = [side, 0, -ahead, 0];
}
/** Holds the joint out from the hook: a heading, metres along the ground, and a height above the floor. */
function hold(s: Stance, heading: number, far: number, high: number): void {
  const hook = bodyPoint(s, PIVOT);
  s.joint = [hook.x + Math.sin(heading) * far, high, hook.z + Math.cos(heading) * far];
}

function stance(act: string, t: number, time: number, seed: number): Stance {
  // The hours go on whatever it does, so no act has to bring its rings back.
  const beat = tick(time + seed * 0.37);
  const s: Stance = {
    at: [0, MIDDLE, 0], lean: [0, 0, 0], spin: [time * 0.16 + seed, -time * 0.3 - seed, time * 0.5], out: [0, 0, 0], askew: [0, 0, 0], heart: 0, heartSize: 1,
    long: 0.78 + (beat * TURN) / 40, short: -0.68 + (beat * TURN) / 120, handsOut: 0, droop: 0, longer: [1, 1, 1], joint: [...JOINT] as Three, blade: [0, 0, 0, 0], bladeSize: 1,
    sunk: 0, gust: [0, 0, 0], limp: 0, thrown: -1, burst: -1, blue: 0, deep: 0,
  };
  const { seconds } = ACTS[act as keyof typeof ACTS] ?? ACTS.idle;
  const round = (t / seconds) * TURN + (ACTS[act as keyof typeof ACTS]?.loops ? seed * 1.3 : 0);
  const pulse = 1 + 0.05 * Math.max(0, Math.sin(time * 5)) ** 3;
  s.heartSize = pulse;
  const breathe = (much: number): void => {
    s.at[1] += Math.sin(round) * 0.13 * much;
    s.at[0] += Math.sin(round + 0.8) * 0.05 * much;
    s.lean = [Math.sin(round - 0.6) * 0.045 * much, Math.sin(round + 1.1) * 0.07 * much, Math.sin(round + 2) * 0.035 * much];
  };
  const idleSwing = (much = 1): number => 0.16 * much * Math.sin(round * 2 + 0.4) + 0.08;

  if (act === "idle") {
    breathe(1);
    hang(s, idleSwing());
  } else if (act === "rise") {
    s.deep = 1;
    s.at[1] = through([[0, -3.6], [0.25, -3.6], [1.75, 4.5], [2.35, 3.72], [3, MIDDLE]], t);
    s.at[2] = through([[0, -0.6], [1.7, 0.25], [3, 0]], t);
    s.lean = [through([[0, 0.5], [1.2, 0.32], [1.95, -0.26], [2.5, 0.06], [3, 0]], t), 0, through([[0, -0.5], [1.7, 0.16], [2.4, -0.05], [3, 0]], t)];
    // Everything runs in wildly and falls into step at the top.
    const wild = (1 - smooth(0, 2.4, t)) ** 1.5;
    s.spin = [s.spin[0] - wild * 5, s.spin[1] + wild * 9, s.spin[2] - wild * 13];
    s.long -= wild * TURN * 3;
    s.short -= wild * TURN;
    hang(s, 0.08 + 0.4 * Math.sin(t * 4.2) * (1 - smooth(1.2, 3, t)), through([[0, 0], [1.4, -0.3], [2.1, 0.45], [2.6, -0.1], [3, 0]], t));
  } else if (act === "windup" || act === "swing") {
    const w = act === "windup" ? t : 1.1;
    const g = act === "swing" ? t : 0;
    const draw = through([[0, 0], [0.2, -0.16], [0.6, 1.04], [0.74, 1], [0.95, 1], [1.1, 1.07]], w);
    const cut = smooth(0.02, 0.34, g) * 0.94 + smooth(0.3, 0.5, g) * 0.06;
    const shiver = act === "windup" ? smooth(0.8, 0.95, t) * Math.sin(t * 70) * 0.012 : 0;
    s.at = [lerp(0.3 * draw, -0.35, cut), lerp(MIDDLE + 0.12 * draw, 3.05, smooth(0, 0.16, g)), lerp(-0.55 * draw, 0.45, cut)];
    s.lean = [lerp(-0.24 * draw, -0.94, smooth(0, 0.16, g)) + shiver, lerp(0.62 * draw, -0.62, cut), lerp(0.5 * draw, -0.2, cut) + shiver];
    s.spin = s.spin.map((v, i) => v + (draw * -0.5 + cut * 1.2) * (i + 1) * 0.6) as Three;
    // Out to its left and high, then round the front, level and low, as if the floor were a field.
    const heading = lerp(1.95 + 0.4 * (draw - 1) * smooth(0.4, 0.6, w), -1.95, cut);
    const down = smooth(0, 0.13, g);
    hang(s, idleSwing(0.3));
    const [rest, restJoint] = [s.blade, s.joint];
    hold(s, heading, lerp(3.35, 3.5, down), lerp(4.35 + 0.1 * draw, 0.42, down) + 0.25 * smooth(0.36, 0.5, g));
    const up = smooth(0.08, 0.55, w);
    s.joint[2] -= 0.5 * (1 - down);
    s.joint = s.joint.map((v, i) => lerp(restJoint[i]!, v, up)) as Three;
    s.joint[0] -= 0.35 * Math.sin(smooth(0, 0.3, w) * Math.PI);
    s.blade = [lerp(rest[0], 0, up), lerp(0, heading, up), lerp(rest[2], lerp(-1.75, -Math.PI / 2, down), up), lerp(0, 1.35 * (1 - down), up)];
  } else if (act === "stuck") {
    // Two pulls that fail, one that does not: it throws its weight to its left, away from the blade.
    const tug = through([[0, 0], [1.2, 0], [1.42, 1], [1.7, -0.25], [2, 0], [2.3, 0], [2.52, 1], [2.8, -0.25], [3.05, 0], [3.3, -0.5], [3.45, 0.7]], t);
    const free = smooth(3.45, 3.62, t);
    const home = smooth(3.5, 4, t);
    const hit = through([[0, 0], [0.12, 1], [0.3, -0.35], [0.5, 0.15], [0.7, 0]], t);
    const slack = smooth(0.05, 0.35, t) * (1 - home);
    s.at = [-0.25 * slack + 0.42 * tug, MIDDLE - (0.85 + 0.2 * hit) * slack + 0.3 * tug + 0.5 * Math.sin(home * Math.PI), 0.55 * slack - 0.12 * tug];
    s.lean = [(-0.06 + 0.1 * hit) * slack - 0.1 * tug - 0.2 * Math.sin(home * Math.PI), 0.16 * slack + 0.16 * tug, (-0.24 - 0.08 * hit) * slack - 0.17 * tug];
    s.askew = [0.05 * slack, 0.2 * slack, -0.32 * slack];
    s.out = [0, 0.1 * slack, 0.24 * slack];
    s.heart = 0.95 * slack;
    s.heartSize = pulse * (1 + 0.12 * slack);
    s.handsOut = -0.36 * slack;
    s.long = lerp(s.long, 1.95 + 0.06 * hit, slack);
    s.short = lerp(s.short, -1.75 - 0.05 * hit, slack);
    s.limp = 0.8 * slack;
    hang(s, idleSwing(0.3));
    const [rest, restJoint] = [s.blade, s.joint];
    const out = smooth(3.62, 4, t);
    const drop = smooth(0, 0.12, t);
    const lift = smooth(3.45, 3.7, t);
    // Beside the dial and behind its face, so that the rod does not run through the rings.
    const joint: Three = [-3.5, lerp(2.6, 1.72, drop) + 0.95 * lift, lerp(-0.25, 0, drop)];
    s.joint = joint.map((v, i) => lerp(v, restJoint[i]!, out)) as Three;
    const blade = [0, -0.75, -1.35 - 0.12 * lift, -1.5] as const;
    s.blade = blade.map((v, i) => lerp(v, rest[i]!, out)) as Stance["blade"];
    s.sunk = smooth(0.05, 0.12, t) * (1 - free);
  } else if (act === "flat") {
    s.at = [0, 1.1 + 0.02 * Math.sin(round), 0];
    s.lean = [-Math.PI / 2 + 0.018 * Math.sin(round + 1), 0, 0.018 * Math.sin(round)];
    // The rings sink together, so that the hands clear the rim although they come down to a knee's height outside it.
    s.out = [-0.24, -0.44, -0.58];
    s.heart = -0.42;
    s.handsOut = -0.46;
    s.droop = 0.082;
    s.longer = [SWEEP.long.reach / HANDS.long, SWEEP.short.reach / HANDS.short, 1.5];
    s.long = -FLAT_FROM.long + (TURN * SWEEP.long.turns * t) / seconds;
    s.short = -FLAT_FROM.short + (TURN * SWEEP.short.turns * t) / seconds;
    s.spin = [s.spin[0] + time * 0.4, s.spin[1] - time * 0.5, s.spin[2] + time * 0.8];
    s.joint = [0.5, 0.3, 0.55];
    s.blade = [0, 0.7, -Math.PI / 2, 0];
    s.bladeSize = 0.55;
    s.gust = [0, 0, 0];
  } else if (act === "spit") {
    const back = through([[0, 0], [0.2, 1], [0.32, -1.1], [0.46, -0.7], [0.7, 0]], t);
    s.at = [0, MIDDLE + 0.2 * back, -0.7 * back];
    s.lean = [-0.36 * back, 0.1 * back, 0.06 * back];
    s.spin = [s.spin[0] + through([[0, 0], [0.2, -0.5], [0.4, 0.8], [0.7, 0]], t), s.spin[1] + through([[0, 0], [0.2, 0.7], [0.42, -1], [0.7, 0]], t), s.spin[2] + smooth(0.15, 0.6, t) * TURN];
    s.heart = 0.2 * Math.max(0, -back);
    s.thrown = t - 0.24;
    hang(s, idleSwing(0.3), 0.42 * back);
  } else if (act === "turnback") {
    s.at[1] = 4.15 + 0.07 * Math.sin(round * 2);
    s.at[0] = 0.03 * Math.sin(round * 5);
    s.lean = [-0.1 + 0.03 * Math.sin(round * 3), 0.05 * Math.sin(round), 0.05 * Math.sin(round * 2 + 1)];
    s.spin = [s.spin[0] - TURN * (t / seconds), s.spin[1] - 2 * TURN * (t / seconds), s.spin[2] - 3 * TURN * (t / seconds)];
    s.long -= 3 * TURN * (t / seconds);
    s.short -= TURN * (t / seconds);
    s.out = [0, 0.1, 0.22];
    s.heart = 0.12;
    s.blue = 1;
    s.gust = [0.3 * Math.sin(round * 2), 0.62, -0.55];
    hang(s, 0.55 * Math.sin(round * 2), 0.2);
  } else if (act === "stunned") {
    const fall = through([[0, 0], [0.32, 1]], t) * (1 - smooth(3.45, 3.95, t));
    const open = through([[0.12, 0], [0.5, 1.12], [0.72, 1]], t) * (1 - smooth(3.4, 3.85, t));
    const settleDown = through([[0.3, 0], [0.45, 1], [0.6, 0], [0.7, 0.35], [0.82, 0]], t);
    const sway = Math.sin(t * 2.4) * smooth(0.8, 1.4, t) * (1 - smooth(3, 3.4, t));
    // Twice it tries to get up, and drops back.
    const heave = through([[1.5, 0], [1.72, 1], [1.92, -0.35], [2.15, 0], [2.6, 0], [2.85, 1.3], [3.05, -0.35], [3.3, 0]], t);
    s.at = [0.15 * fall, lerp(MIDDLE, 1.6 + 0.3 * settleDown, fall) + 0.26 * Math.max(0, heave), -0.5 * fall];
    s.lean = [-0.42 * fall + 0.045 * sway + 0.1 * heave, 0.22 * fall + 0.04 * sway, -0.3 * fall + 0.05 * settleDown + 0.04 * sway + 0.07 * heave];
    s.out = [-0.05 * open, 0.55 * open, 1.05 * open];
    s.askew = [0, 0.1 * open + 0.08 * sway - 0.1 * heave, -0.12 * open - 0.1 * sway + 0.14 * heave];
    s.heart = 1.55 * open;
    s.heartSize = pulse * (1 + 0.3 * open);
    s.handsOut = -0.42 * open;
    s.long = lerp(s.long, 1.75 + 0.05 * sway, open);
    s.short = lerp(s.short, -1.5, open);
    s.limp = open;
    hang(s, idleSwing(0.3));
    const [rest, restJoint] = [s.blade, s.joint];
    s.joint = ([2.3, 0.1, -1.7] as const).map((v, i) => lerp(restJoint[i]!, v, fall)) as Three;
    s.blade = ([0, 2.2, -Math.PI / 2, 0] as const).map((v, i) => lerp(rest[i]!, v, fall)) as Stance["blade"];
    s.at[1] += 0.25 * Math.sin(smooth(3.4, 4, t) * Math.PI);
  } else if (act === "death") {
    const drawIn = through([[0, 0], [0.5, 1], [0.62, 0]], t);
    s.burst = t - 0.55;
    const after = smooth(0.55, 0.75, t);
    s.at = [0, MIDDLE + 0.2 * drawIn + 0.15 * after, 0];
    s.lean = [-0.12 * drawIn, 0, Math.sin(t * 60) * 0.02 * drawIn];
    s.spin = s.spin.map((v, i) => v + smooth(0, 0.6, t) * 0.8 * (i + 1)) as Three;
    s.out = [0.1 * drawIn, 0.05 * drawIn, 0.05 * drawIn];
    s.heart = 0.3 * after;
    s.heartSize = lerp(lerp(1, 0.8, drawIn), 1.45 + 0.08 * Math.sin(t * 18), after);
    s.gust = [0, 0.6 * after, -1.2 * after];
    hang(s, idleSwing(0.3) + 0.25 * after, -0.3 * after);
  }
  return s;
}

/**
 * From one stance to another. What goes round takes the way that was shorter at the start, `a0` to `b0`, and keeps to
 * it: chosen anew each moment, a whirling hand would jump across the dial halfway.
 */
function mix(a: Stance, b: Stance, k: number, a0: Stance, b0: Stance): Stance {
  const out = { ...b };
  const about = (from: number, to: number, from0: number, to0: number): number => {
    const first = to0 - from0;
    const short = ((first % TURN) + TURN * 1.5) % TURN - Math.PI;
    return to - (to - from - first + short) * (1 - k);
  };
  for (const key of ["at", "lean", "out", "askew", "longer", "joint", "gust"] as const) out[key] = b[key].map((v, i) => lerp(a[key][i]!, v, k)) as Three;
  for (const key of ["heart", "heartSize", "handsOut", "droop", "bladeSize", "sunk", "limp", "blue"] as const) out[key] = lerp(a[key], b[key], k);
  out.blade = b.blade.map((v, i) => lerp(a.blade[i]!, v, k)) as Stance["blade"];
  out.spin = b.spin.map((v, i) => about(a.spin[i]!, v, a0.spin[i]!, b0.spin[i]!)) as Three;
  out.long = about(a.long, b.long, a0.long, b0.long);
  out.short = about(a.short, b.short, a0.short, b0.short);
  return out;
}

/** The stance at a moment, `ago` seconds back. */
function stanceAt(act: string, t: number, moment: Moment, ago = 0): Stance {
  const lead = LEAD[act] ?? 0;
  const { before } = moment;
  const { loops, seconds } = ACTS[act as keyof typeof ACTS];
  const now = t - ago;
  const own = stance(act, loops ? now : Math.min(seconds, Math.max(0, now)), moment.time - ago, moment.seed);
  if (before && now < lead && before.act in ACTS) {
    const last = ACTS[before.act as keyof typeof ACTS];
    const then = (s: number): Stance => stance(before.act, last.loops ? before.t + s : Math.min(last.seconds, Math.max(0, before.t + s)), moment.time - ago - now + s, moment.seed);
    const led = firm(mix(then(now), own, smooth(0, lead, now), then(0), stance(act, 0, moment.time - ago - now, moment.seed)));
    // The scythe is lifted before it comes down to stay.
    if (act === "stuck") led.joint[1] += 0.3 * Math.sin((Math.max(0, now) / lead) * Math.PI);
    return led;
  }
  return firm(own);
}

/** Holds the outer ring, the hands and the blade above the floor. */
function firm(s: Stance): Stance {
  if (s.deep) return s;
  const q = quaternion(...s.lean);
  const face = turned([0, 0, 1], q);
  let low = (RIM + 0.5 * s.blue) * Math.sqrt(Math.max(0, 1 - face.y * face.y)) + 0.24 * Math.abs(face.y) - face.y * s.out[0];
  if (s.longer[0] === 1) for (const [a, long] of [[s.long, HANDS.long], [s.short, HANDS.short]] as const) low = Math.max(low, -turned([Math.sin(a) * long, Math.cos(a) * long, 0.8 + s.handsOut], q).y);
  s.at = [s.at[0], Math.max(s.at[1], low + 0.01), s.at[2]];
  const blade = bladeTurn(s.blade);
  let edge = Infinity;
  LOW.forEach((p, i) => {
    // The point shortens as it goes into the ground.
    const own: Vec3 = i === LOW.length - 1 ? [lerp(p[0], TIP[0] - JOINT[0], s.sunk * 0.98), lerp(p[1], TIP[1] - JOINT[1], s.sunk * 0.3), p[2]] : p;
    edge = Math.min(edge, turned(own, blade).y * s.bladeSize);
  });
  s.joint = [s.joint[0], Math.max(s.joint[1], -edge + (s.sunk > 0 ? lerp(0.01, -0.015, s.sunk) : 0.01)), s.joint[2]];
  return s;
}

const DOWN = new Vector3(0, -1, 0);
const UP = new Vector3(0, 1, 0);

/** Puts the bones where a stance says. */
function settle(rig: Rig, s: Stance, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const body = quaternion(...s.lean);
  rig.turn("body", ...s.lean).move("body", s.at[0], s.at[1] - MIDDLE, s.at[2]);
  GEARS.forEach((gear, i) => {
    const k = s.askew[i]!;
    rig.turn(gear.name, k * 0.8, k, 0).move(gear.name, 0, -Math.abs(k) * 0.3, s.out[i]!);
    rig.turns[rig.at(gear.name)]!.multiply(quaternion(0, 0, -s.spin[i]!));
    if (s.burst > 0) burst(rig, i, s);
  });
  rig.move("heart", 0, 0, s.heart).size("heart", s.heartSize);
  rig.size("light", lerp(1, 2.1, smooth(0, 0.12, s.burst)));
  // The axle it slides out on is as long as it takes, and goes when the rings do.
  rig.size("axle", 1, 1, s.burst > 0 ? 0.001 : 1 + Math.max(0, s.heart) / AXLE);
  // The crown sits folded up in the hub until time turns; then it runs backwards, licking.
  rig.move("crown", 0, 0, 0.33 * s.blue).turn("crown", 0, 0, time * 4).size("crown", lerp(1, 10 + 0.25 * Math.sin(time * 17) + 0.2 * Math.sin(time * 11), s.blue), undefined, 1);
  rig.turn("long hand", -s.droop, 0, -s.long).move("long hand", 0, 0, s.handsOut).size("long hand", lerp(1, s.longer[2], 0.6), s.longer[0], 1);
  rig.turn("short hand", -s.droop, 0, -s.short).move("short hand", 0, 0, s.handsOut).size("short hand", s.longer[2], s.longer[1], 1);
  rig.move("cap", 0, 0, s.handsOut).size("cap", 1.02 - smooth(0, 0.1, s.burst));
  if (s.burst > 0) {
    // The hands are flung off to the sides, turning over.
    const far = 1 - Math.exp(-s.burst * 2.4);
    rig.move("long hand", 1.5 * far, 1.1 * far, 2.2 * far).turn("long hand", 5 * far, 0, -s.long - 7 * far);
    rig.move("short hand", -1.5 * far, 1.2 * far, 1.6 * far).turn("short hand", -4 * far, 0, -s.short + 8 * far);
  }
  COGS.forEach((at, i) => {
    rig.turn(`cog ${i}`, 0, 0, s.spin[0] * (i % 2 ? -5 : 5));
    const flown = s.thrown - i * 0.05;
    // They ride on the outer ring, wherever that has gone.
    rig.move(`cog ${i}`, 0, 0, s.out[0]);
    if (s.thrown > -1 && flown < 0) rig.move(`cog ${i}`, 0, 0, 0.35 * smooth(-0.2, 0, flown)).size(`cog ${i}`, 1 + 0.8 * smooth(-0.2, 0, flown));
    // They leave as fast as its shots fly, are gone after three metres and grow back on the dial.
    if (flown >= 0) rig.move(`cog ${i}`, -(at[0] * 0.6) * smooth(0, 0.25, flown), (MIDDLE - at[1]) * 0.6 * smooth(0, 0.25, flown), 0.35 + flown * 11).size(`cog ${i}`, 1.8 * (1 - smooth(0.2, 0.28, flown)) + 0.001);
    if (flown > 0.28) rig.move(`cog ${i}`, 0, 0, 0).size(`cog ${i}`, 0.001 + smooth(0.28, 0.36, flown));
    if (s.burst > 0) rig.move(`cog ${i}`, (at[0] / 1.76) * 2.4 * (1 - Math.exp(-s.burst * 3)), Math.max(-0.5, ((at[1] - MIDDLE) / 1.76) * 2.2) * (1 - Math.exp(-s.burst * 3)), 2.5 * (1 - Math.exp(-s.burst * 2)));
  });

  // The blade first, then the rod from its hook to the blade, as long as it takes.
  const blade = bladeTurn(s.blade);
  rig.move("blade", s.joint[0] - JOINT[0], s.joint[1] - JOINT[1], s.joint[2] - JOINT[2]).size("blade", s.bladeSize);
  rig.turns[rig.at("blade")]!.copy(blade);
  rig.size("tip", 1 - 0.98 * s.sunk, 1 - 0.3 * s.sunk, 1);
  const hook = bodyPoint(s, PIVOT);
  const reach = new Vector3(...s.joint).sub(hook);
  rig.turns[rig.at("rod")]!.copy(body.clone().invert().multiply(new Quaternion().setFromUnitVectors(DOWN, reach.clone().normalize())));
  rig.size("rod", 1, reach.length() / ROD, 1);

  // The cloth answers to where its hem was a moment ago.
  const [soon, late] = [stanceAt(act, t, moment, 0.1), stanceAt(act, t, moment, 0.26)];
  // It trails behind an upright dial, and out from under one that lies down.
  const level = Math.abs(turned([0, 0, 1], body).y) ** 3;
  const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), s.lean[1]);
  const put = (bone: string, world: Quaternion, parent: Quaternion): void => void rig.turns[rig.at(bone)]!.copy(parent.clone().invert().multiply(world));
  const drag = (now: Vector3, at: Vec3, old: Stance, much: number): Vector3 => bodyPoint(old, at).sub(now).multiplyScalar(much).clampLength(0, 1.2).add(new Vector3(...s.gust));
  HANGING.forEach(({ name, line, wide, knee }, i) => {
    const [top, bend] = [line[0]!, line[knee]!];
    const now = bodyPoint(s, top);
    const wave = (lag: number, much: number): Vector3 => new Vector3(Math.sin(time * 1.9 + i * 1.7 + seed - lag) * much, 0, Math.sin(time * 1.5 + i * 2.3 + seed - lag) * much);
    const spread = quaternion(0, 0, s.limp * (i < 3 ? 0.12 : -0.12));
    // Where it lies when it touches the floor: behind an upright dial, trailing around the rim of a level one. It
    // turns from the one to the other by its own side, so that it never passes through the middle.
    const out = now.clone().sub(new Vector3(...s.at));
    const back = s.lean[1] + Math.PI;
    const side = i < 3 ? -1 : 1;
    const about = side * ((((side * (Math.atan2(out.x, out.z) - side * 0.9 - back) + 1) % TURN) + TURN) % TURN - 1);
    const heading = back + about * level;
    const away = new Vector3(Math.sin(heading), 0, Math.cos(heading));
    const lie = (d: Vector3, twist = 0): Quaternion => new Quaternion().setFromUnitVectors(DOWN, d).multiply(new Quaternion().setFromAxisAngle(UP, s.lean[1] + twist)).multiply(spread);
    // It blows out behind, hardly ever forward: the dial is in its way.
    const falls = (d: Vector3): Vector3 => d.addScaledVector(away, -0.85 * Math.min(0, d.dot(away))).setY(Math.min(d.y, -0.35)).normalize();
    const upper = falls(DOWN.clone().add(drag(now, top, soon, 0.9)).add(wave(0, 0.05)));
    const lower = falls(DOWN.clone().add(drag(now, top, late, 0.95)).add(wave(0.9, 0.11)));
    // Near the floor the cloth is lifted towards that side, just far enough that nothing of it goes through. Worked
    // out from its height alone, and begun a little early, so that it never snaps from hanging to lying.
    const clear = (d: Vector3, high: number, joint: Vec3, first: number, last: number): Quaternion => {
      if (s.deep) return lie(d);
      const own = Math.acos(Math.max(-1, Math.min(1, -d.y)));
      let least = 0;
      for (let n = first; n <= last; n++) {
        const p = line[n]!;
        const [down, off] = [joint[1] - p[1], Math.hypot(Math.abs(p[0] - joint[0]) + wide[n]! / 2, p[2] - joint[2])];
        const [long, lean] = [Math.hypot(down, off), Math.atan2(off, down)];
        const room = (high - 0.1) / long;
        least = Math.max(least, room >= 1 ? lean * smooth(1.35, 1, room) : lean + Math.acos(Math.max(-1, room)));
      }
      const angle = Math.min(2.4, Math.max(own, least));
      const flat = new Vector3(d.x, 0, d.z).addScaledVector(away, (angle - own) * 2.5);
      if (flat.lengthSq() < 1e-8) flat.copy(away);
      // Lying down it turns its breadth level, whichever way it lies.
      const turn = Math.atan2(flat.x, flat.z) - back;
      const twist = (turn - TURN * Math.round(turn / TURN)) * smooth(0.05, 0.7, angle - own);
      return lie(flat.setLength(Math.sin(angle)).setY(-Math.cos(angle)), twist);
    };
    const one = clear(upper, now.y, top, 1, knee);
    const two = clear(lower, turned([bend[0] - top[0], bend[1] - top[1], bend[2] - top[2]], one).y + now.y, bend, knee + 1, line.length - 1);
    put(name, one, body);
    put(`${name} hem`, two, one);
  });
  // Ribbons stand off the dial's plane when it lies down, though not quite as fast as it does.
  const streaming = yaw.clone().slerp(body, 0.8);
  FLYING.forEach(({ name, line }, i) => {
    const way = Math.sign(line[0]![0]);
    const top = line[0]!;
    const now = bodyPoint(s, top);
    // The sash comes loose and swings down from the rim; the ribbon sinks with it.
    const loose = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), way * s.limp * (1.15 + 0.12 * i));
    rig.turns[rig.at(`${name} sash`)]!.copy(loose);
    const tilt = (old: Stance, much: number, lag: number, wave: number): Quaternion => {
      const d = drag(now, top, old, much);
      const limp = Math.min(s.limp, (now.y - 0.3) / 1.4);
      const up = d.y * 0.6 + Math.sin(time * 3.1 + i * 1.4 + seed - lag) * wave * (1 - s.limp * 0.7) - Math.max(0, limp) * 1.25;
      const ahead = -d.z * 0.7 * way + Math.sin(time * 2.3 + i * 2 - lag) * wave;
      return streaming.clone().multiply(quaternion(0, Math.max(-1.2, Math.min(1.2, ahead)), way * Math.max(-1.5, Math.min(1.2, up))));
    };
    const one = tilt(soon, 0.8, 0, 0.09);
    const two = tilt(late, 0.95, 1.1, 0.24);
    put(name, one, body);
    put(`${name} hem`, two, one);
  });
}

/** The rings fly apart: every piece outwards and forwards, turning over, but none into the floor. */
function burst(rig: Rig, ring: number, s: Stance): void {
  const gear = GEARS[ring]!;
  const far = 1 - Math.exp(-s.burst * 3.2);
  for (let i = 0; i < gear.pieces; i++) {
    const a = pieceAngle(gear, i);
    const now = a + s.spin[ring]!;
    const r = (gear.root + gear.inner) / 2;
    const falls = Math.min(0, Math.cos(now));
    const most = falls < 0 ? (s.at[1] - 1.05) / -falls - r : Infinity;
    const out = Math.min(most, (2.1 - ring * 0.45 + ((i * 7) % 3) * 0.25) * far);
    const bone = pieceOf(gear.name, i);
    rig.move(bone, Math.sin(a) * out, Math.cos(a) * out, (0.4 + ring * 0.6 + (i % 2) * 0.7) * far);
    rig.turn(bone, (i % 2 ? 1 : -1) * 1.5 * far, (i % 3 ? 1.1 : -0.8) * far, (i % 2 ? 0.7 : -0.9) * far);
  }
}

function shine(act: string, t: number, time: number): Glow {
  const beat = 0.12 * Math.sin(time * 5);
  const glow = { weak: 0.9 + beat, threat: 0.3, gone: 0 };
  if (act === "windup") glow.threat = lerp(0.3, 2, smooth(0.08, 0.6, t));
  if (act === "swing") glow.threat = lerp(2, 0.5, smooth(0.34, 0.5, t));
  if (act === "flat") glow.threat = 1.7 + beat;
  if (act === "spit") glow.threat = through([[0, 0.3], [0.2, 1.4], [0.7, 0.3]], t);
  if (act === "turnback") Object.assign(glow, { weak: 1.4 + 0.4 * Math.sin((t / ACTS.turnback.seconds) * TURN * 2), threat: 1 });
  if (act === "stuck") Object.assign(glow, { weak: lerp(0.9, 1.5, smooth(0.05, 0.4, t) * (1 - smooth(3.5, 4, t))) + beat, threat: lerp(0.5, 0.15, smooth(0, 0.3, t)) });
  if (act === "stunned") Object.assign(glow, { weak: lerp(0.9, 1.6, smooth(0.1, 0.5, t) * (1 - smooth(3.4, 3.9, t))) + beat, threat: 0.1 });
  if (act === "death") Object.assign(glow, { weak: through([[0, 1.2], [0.5, 1.6], [0.7, 3.4], [3, 2.6]], t), threat: 1 - smooth(0.4, 1, t), gone: Math.min(1, Math.max(0, (t - 1.2) / 1.75)) });
  return glow;
}

export const clock: Creature = {
  name: "clock",
  height: 6.9,
  shadow: 2.4,
  bones: BONES,
  parts: partsOf,
  acts: ACTS,
  pose(rig, act, t, moment) {
    // Asked for the act before, it gives the way from that act to this one: it leads over by itself, and blending
    // bones would tear the scythe off its rod and pull cloth through the floor.
    const [own, at] = moment.before ? [moment.act, moment.t] : [act, t];
    settle(rig, stanceAt(own, at, moment), own, at, moment);
  },
  burns: [0.4, 6.6],
  glow(act, t, moment) {
    const { before } = moment;
    const now = shine(act, t, moment.time);
    if (!before || t >= 0.25) return now;
    // A light that jumped would look like a hit.
    const old = shine(before.act, before.t, moment.time);
    const k = smooth(0, 0.25, t);
    return { weak: lerp(old.weak, now.weak, k), threat: lerp(old.threat, now.threat, k), gone: now.gone };
  },
};
