import { Euler, Quaternion } from "three";
// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { BLISTER, blister, type BlisterOwn, type Body, bodyOf, type Bends, type Piece, REACHES, spineOf, STANCE, TAIL } from "../../../src/levels/foes/blister";
import { type Foe, STEP, type World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { stage } from "./blister-effects";
import { BONES, blisterParts, CURLS, HIGH, HIP, KNEE, middleOf, NEEDLES, onLeg, PACKS, POINT, SIDES, STUB, TIP } from "./blister-shape";

/**
 * The Blister: a train of five blister packs on ten syringes, with a medicine bottle for a head. Where its spine goes is
 * told by its rules, so that shots meet what is drawn; here are its legs, its lid, its needle and all small movements.
 */

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, x: number): number => Math.sin(Math.PI * clamp((x - from) / (to - from), 0, 1));
const share = (x: number): number => x - Math.floor(x);

const { spit, sting, opens } = BLISTER;
const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 4.4, loops: true },
  crawl: { seconds: 0.9, loops: true },
  run: { seconds: 0.5, loops: true },
  rise: { seconds: 1.25, loops: false },
  windup: { seconds: spit.warns, loops: false },
  spit: { seconds: spit.lasts, loops: false },
  rest: { seconds: spit.rests, loops: false },
  arch: { seconds: sting.warns, loops: false },
  sting: { seconds: sting.lasts, loops: false },
  stuck: { seconds: sting.stuck, loops: false },
  pulls: { seconds: sting.pulls, loops: false },
  flinch: { seconds: 0.3, loops: false },
  stagger: { seconds: blister.tune.stagger, loops: false },
  death: { seconds: 1.5, loops: false },
};

// ---------- What it knows of its place ----------

interface Known extends Bends {
  /** Its feet in its own metres; those in the air have a height. */
  feet: readonly Vec3[];
}
const known = new Map<number, Known>();

function live(moment: Moment): Known {
  const { seed, time } = moment;
  const { w } = stage;
  const foe = w?.foes.find(({ id, who }) => id === seed && who === "blister") as Foe<BlisterOwn> | undefined;
  if (w && foe) {
    const { packs, yaws, gaze, gap, feet } = foe.own;
    const k = between(w, time);
    const [x, z] = [lerp(foe.was.x, foe.x, k), lerp(foe.was.z, foe.z, k)];
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    const now: Known = { packs, yaws: [...yaws], gaze, gap, side: foe.side, feet: feet.map((at): Vec3 => [(at.x - x) * cos - (at.z - z) * sin, at.up, (at.x - x) * sin + (at.z - z) * cos]) };
    known.set(seed, now);
    return now;
  }
  return known.get(seed) ?? alone(moment);
}
/** How far this picture lies between two steps of the rules: they stand still while it goes on, and its feet must not shiver. */
function between(w: World, time: number): number {
  const steps = Math.round((w.dream - stage.dream) / (STEP * stage.pace));
  return clamp(stage.k + (time - stage.time) / (STEP * stage.pace) - steps, 0, 1);
}
/** Without a world, as in the workshop: it winds along a straight line. */
function alone({ act, way, speed, phase = 0 }: Moment): Known {
  const goes = act === "crawl" || act === "run";
  const yaws = [1, 2, 3, 4].map((i) => (goes ? 0.42 * (Math.sin(way * 2.3 - i * 0.65) - Math.sin(way * 2.3)) : 0));
  const stride = 0.42 + 0.1 * speed.ahead;
  let [x, z] = [0, -0.14];
  const feet = PACKS.flatMap((pack) => {
    const yaw = pack ? yaws[pack - 1]! : 0;
    const at = pack ? [x - Math.sin(yaw) * 0.14, z - Math.cos(yaw) * 0.14] as const : [0, 0] as const;
    if (pack) [x, z] = [x - Math.sin(yaw) * 0.28, z - Math.cos(yaw) * 0.28];
    return SIDES.map(([, left], i): Vec3 => {
      const phase_ = share(way / stride + pack * 0.22 + i * 0.5);
      const forth = !goes ? 0 : phase_ < 0.6 ? stride * (0.3 - phase_) : stride * lerp(-0.3, 0.3, smooth(0.6, 1, phase_));
      const wide = act === "run" ? STANCE.run : goes ? STANCE.crawl : STANCE.idle;
      return [at[0] + Math.cos(yaw) * left * wide + Math.sin(yaw) * REACHES[pack]!, goes && phase_ > 0.6 ? 0.1 * Math.sin(((phase_ - 0.6) / 0.4) * Math.PI) : 0, at[1] - Math.sin(yaw) * left * wide + Math.cos(yaw) * REACHES[pack]! + forth];
    });
  });
  return { packs: BLISTER.packs - phase, yaws, gaze: 0, gap: 0, side: 1, feet };
}

// ---------- From its spine to its bones ----------

/** What the picture adds to the spine. */
interface More {
  /** How far its lid is open, in radians. */
  lid: number;
  /** Its head on one side, and its whole body. */
  tilt: number;
  roll: number;
  /** Metres that all of it is off the floor. */
  hops: number;
  /** For each pack: up, and on one side. */
  waves(pack: number): readonly [up: number, tip: number];
  /** For each foot: where it goes instead, and how much of that. */
  feet?(pack: number, way: number, at: Vec3): Vec3;
  /** How far all its feet have let go of the floor, and how far those in the air are drawn in under it, 0 to 1. */
  lets: number;
  curls: number;
  /** How far the legs in the air hang behind the way it swings, in metres along their pack. */
  drags: number;
  /** How far the front pair is lifted like arms when it is in the air, 0 to 1. */
  arms: number;
  /** How the needle bends beside its act. */
  flicks: number;
}
/** A thigh is so much shorter than a shin that a foot cannot come nearer to its hip than this. */
const NEAREST = Math.hypot(POINT[0] - KNEE[0], POINT[1] - KNEE[1]) - Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1]) + 0.005;
const outwards = (from: Vec3, [x, y, z]: Vec3, way: number): Vec3 => {
  const least = Math.sqrt(Math.max(0, NEAREST ** 2 - (from[1] - y) ** 2));
  const [dx, dz] = [x - from[0], z - from[2]];
  const far = Math.hypot(dx, dz);
  return far >= least ? [x, y, z] : far < 0.05 ? [from[0] + way * least, y, from[2]] : [from[0] + (dx / far) * least, y, from[2] + (dz / far) * least];
};
const turned = ({ yaw, pitch }: Piece, roll = 0): Quaternion => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, "YXZ"));

function build(rig: Rig, body: Body, { rod, straight }: { rod: number; straight: number }, { feet, gap }: Known, more: More, time: number): void {
  const { packs, head, tail } = body;
  const set = (bone: string, q: Quaternion): void => void rig.turns[rig.at(bone)]!.copy(q);
  const [first] = packs as [Piece];
  const [up0, tip0] = more.waves(0);
  rig.move("pack0", first.at[0], first.at[1] - HIGH + up0, first.at[2]);
  let before = turned(first, tip0);
  set("pack0", before);
  set("head", before.clone().invert().multiply(turned({ ...head, yaw: head.yaw }, more.tilt)));
  rig.turn("lid", -more.lid);
  for (const i of PACKS.slice(1)) {
    const one = packs[i];
    if (!one) {
      if (i > packs.length) rig.move(`hinge${i}`, 0, 0, BLISTER.link);
      rig.size(`pack${i}`, 0.001);
      continue;
    }
    const now = turned(one);
    set(`hinge${i}`, before.clone().invert().multiply(now));
    before = now;
    const [up, tip] = more.waves(i);
    rig.move(`pack${i}`, 0, up, 0).turn(`pack${i}`, 0, 0, tip);
  }
  if (packs.length < PACKS.length) rig.move("tail", 0, 0, BLISTER.link * (1 - gap));
  set("tail", before.clone().invert().multiply(turned(tail)));
  rig.move("slide", 0, 0, -TAIL.rod * rod).size("rod", 1, 1, 0.3 + (TAIL.rod / STUB) * rod);
  NEEDLES.forEach((name, i) => rig.turn(name, -CURLS[i]! * straight + more.flicks * (0.4 + i * 0.3)));

  if (more.roll || more.hops) {
    const high = 0.15;
    rig.turn("root", 0, 0, more.roll).move("root", high * Math.sin(more.roll), high * (1 - Math.cos(more.roll)) + more.hops, 0);
  }
  packs.forEach(({ pitch }, i) => SIDES.forEach(([side, way], n) => {
    const hip = onLeg(i, way, HIP);
    const from = rig.point(`pack${i}`, hip);
    const stands = feet[i * 2 + n]!;
    const on = outwards(from, more.feet?.(i, way, stands) ?? stands, way);
    // A pack that is reared up takes its legs along: they spread and feel about in the air.
    const free = Math.max(smooth(0.4, 0.95, Math.abs(pitch)), smooth(0.62, 0.78, from[1]), more.lets);
    const feels = 0.035 * Math.sin(time * 9 + i * 1.7 + n * 2.6);
    const arms = i === 0 ? more.arms : 0;
    // Its thighs cannot follow far, and its knees stay outside of its packs whichever way they are flung.
    const drag = clamp(more.drags * (0.4 + i * 0.2), -0.12, 0.12);
    const air = rig.point(`pack${i}`, [way * lerp(0.72 - 0.08 * arms, -0.1, more.curls), HIGH + lerp(-0.3 + 0.62 * arms, -0.5, more.curls) - 0.8 * more.curls * (1 - more.curls) + feels, middleOf(i) + lerp(0.08, 0.02, more.curls) + feels + drag]);
    // However it falls over, neither its needles nor its knees go through the floor.
    const to: Vec3 = [lerp(on[0], air[0], free), Math.max(0, lerp(on[1], air[1], free)), lerp(on[2], air[2], free)];
    const above = rig.point(`pack${i}`, [way * 1.2, HIGH + lerp(0.5, -0.25, Math.max(more.lets, more.curls)), middleOf(i) + drag]);
    const pole: Vec3 = [lerp(from[0] + (on[0] - from[0]) * 0.6, above[0], free), Math.max(lerp(from[1] + 1, above[1], free), 0.5 * more.lets), lerp(from[2] + (on[2] - from[2]) * 0.6, above[2], free)];
    rig.reach(`thigh${i}${side}`, `shin${i}${side}`, onLeg(i, way, POINT), to, pole);
  }));
}

// ---------- What it does ----------

const STILL = [0, 0] as const;
function moreOf(act: string, t: number, { time, seed, way }: Moment): More {
  const plain: More = { lid: 0, tilt: 0, roll: 0, hops: 0, waves: () => STILL, lets: 0, curls: 0, drags: 0, arms: 0, flicks: 0.06 * Math.sin(time * 2.1 + seed) };
  // Every jolt runs from its head to its tail.
  const jolts = (at: number, much: number) => (pack: number): readonly [number, number] => {
    const x = t - at - pack * 0.035;
    return x < 0 ? STILL : [much * Math.exp(-x * 9) * Math.sin(x * 38), much * 2 * Math.exp(-x * 8) * Math.sin(x * 31 + pack)];
  };
  switch (act) {
    case "idle": {
      // It breathes from pack to pack, and drums on the floor with its front needles: it waits for a number too.
      const beat = share(time / ACTS.idle!.seconds + seed * 0.37) * ACTS.idle!.seconds;
      const drums = (n: number): number => [0, 0.17, 0.34, 0.68].reduce((sum, at) => sum + hump(0, 0.15, beat - 1.9 - at - n * 0.09), 0);
      const listens = smooth(1.5, 1.8, beat) * (1 - smooth(3, 3.4, beat));
      return {
        ...plain, tilt: 0.3 * listens + 0.03 * Math.sin(time * 1.3), flicks: 0.09 * Math.sin(time * 1.7 + seed) + 0.25 * hump(3.3, 3.8, beat),
        waves: (pack) => [0.011 * Math.sin(time * 2.6 - pack * 0.8), 0.03 * Math.sin(time * 1.3 - pack * 0.7)],
        feet: (pack, side, [x, y, z]) => (pack > 0 ? [x, y, z] : [x - side * 0.05 * listens, y + 0.085 * drums(side > 0 ? 0 : 1), z + 0.09 * listens]),
      };
    }
    case "crawl": return { ...plain, tilt: 0.09 * Math.sin(way * 2.3), waves: (pack) => [0.012 * Math.sin(way * 14 - pack * 1.4), 0.1 * Math.cos(way * 2.3 - pack * 0.65)], flicks: 0.08 * Math.sin(way * 5) };
    case "run": return { ...plain, tilt: 0.12 * Math.sin(way * 5), waves: (pack) => [0.02 * Math.sin(way * 11 - pack * 1.6), 0.16 * Math.sin(way * 5.5 - pack)], flicks: 0.12 * Math.sin(way * 9), lid: 0.35 + 0.3 * Math.sin(time * 40) };
    case "rise": {
      const shakes = hump(0.92, 1.24, t) * Math.sin((t - 0.92) * 62);
      const goes = 1 - smooth(0.7, 0.85, t);
      return {
        ...plain, tilt: 0.3 * shakes + 0.12 * goes * Math.sin(t * 13), waves: (pack) => [0.012 * goes * Math.sin(t * 22 - pack), 0.2 * hump(0.92 + pack * 0.03, 1.25, t) * Math.sin((t - 0.92 - pack * 0.03) * 62) + 0.06 * goes * Math.sin(t * 15 - pack)],
        // It pulls itself out flat on its belly, two and two legs at a time.
        feet: (pack, side, [x, , z]) => {
          const p = share(t / 0.4 + pack * 0.22 + (side > 0 ? 0 : 0.5));
          const along = p < 0.6 ? 0.3 - p : lerp(-0.3, 0.3, smooth(0.6, 1, p));
          return [x * (1 + 0.12 * goes), p > 0.6 ? 0.07 * goes * Math.sin(((p - 0.6) / 0.4) * Math.PI) : 0, z + 0.42 * along * goes - goes * lerp(1, 0.02, smooth(0, 0.8, t))];
        },
      };
    }
    case "windup": {
      const swells = smooth(0.62, 0.9, t);
      return {
        ...plain, lid: through([[0.36, 0], [0.5, 2.3], [0.57, 1.8], [0.82, 1.95], [0.95, 2.3]], t), arms: through([[0.36, 0], [0.5, 1.1], [0.6, 0.8], [0.82, 0.9], [0.95, 1.15]], t),
        tilt: 0.16 * Math.sin((t - 0.5) * 11) * smooth(0.48, 0.6, t) * (1 - smooth(0.8, 0.95, t)) + 0.05 * Math.sin(t * 70) * swells,
        // Three pills come up through it, one after the other.
        waves: (pack) => [0.03 * [0.5, 0.62, 0.74].reduce((sum, at) => sum + hump(at + (3 - pack) * 0.05, at + 0.13 + (3 - pack) * 0.05, t), 0), 0.02 * Math.sin(t * 60 + pack) * swells], flicks: -0.2 * swells,
      };
    }
    case "spit": {
      const since = Math.min(...spit.pops.map((at) => (t >= at ? t - at : 9)));
      return { ...plain, arms: 1.15 * (1 - Math.exp(-since * 9)) * (since < 9 ? 1 : 0) * (1 - smooth(0.5, 0.64, t)) + (since < 9 ? 0 : 1.15 * (1 - smooth(0.03, 0.09, t))), lid: 2.3 - 0.9 * Math.exp(-since * 14) * (since < 9 ? 1 : 0) - 1.4 * smooth(0.56, 0.66, t), waves: (pack) => [0.022 * Math.exp(-since * 11) * Math.sin(since * 40 - pack), 0], flicks: 0.3 * Math.exp(-since * 10) * (since < 9 ? 1 : 0) };
    }
    case "rest": {
      // Out of breath: its lid claps, and its sides go in and out.
      const pants = smooth(0.22, 0.36, t) * (1 - smooth(0.7, 0.86, t));
      return { ...plain, lid: 0.8 * (1 - smooth(0, 0.12, t)) + 0.55 * pants * Math.max(0, Math.sin((t - 0.3) * 21)), tilt: -0.14 * pants, waves: (pack) => [0.022 * pants * Math.sin((t - 0.3) * 21 - pack * 0.5), 0] };
    }
    case "arch": {
      const hangs = smooth(0.42, 0.5, t);
      return { ...plain, tilt: 0.1 * hangs * Math.sin(t * 9), drags: 0.2 * hump(0.2, 0.46, t) - 0.12 * hump(0.4, 0.62, t), waves: (pack) => (pack ? [0, 0.025 * hangs * Math.sin(t * 64 + pack)] : STILL), flicks: 0.06 * hangs * Math.sin(t * 64) };
    }
    case "sting": return { ...plain, drags: 0.3 * hump(0.02, 0.17, t) - 0.2 * hump(0.14, 0.36, t), waves: jolts(sting.hits, 0.02), flicks: t > sting.hits ? 0.1 * Math.exp(-(t - sting.hits) * 12) * Math.sin((t - sting.hits) * 50) : 0 };
    case "stuck": {
      const free = smooth(0.98, 1.06, t);
      const pulls = hump(0.05, 0.3, t) + hump(0.4, 0.64, t) + hump(0.72, 1, t);
      return { ...plain, tilt: 0.16 * pulls * Math.sin(t * 30), drags: 0.1 * pulls * Math.sin(t * 30) - 0.25 * hump(1, 1.25, t), waves: (pack) => [0, 0.05 * pulls * Math.sin(t * 34 + pack * 2) + 0.12 * hump(1.24, 1.5, t) * Math.sin(t * 55 - pack)], flicks: (1 - free) * 0.04 * Math.sin(t * 30) + 0.35 * hump(1.02, 1.2, t), lid: 0.25 * pulls };
    }
    case "pulls": return { ...plain, waves: jolts(0.5, 0.02), flicks: 0.3 * hump(0.02, 0.4, t) };
    case "flinch": return { ...plain, tilt: 0.35 * hump(0, 0.22, t), waves: jolts(0, 0.045) };
    case "stagger": {
      const dizzy = smooth(0.1, 0.22, t) * (1 - smooth(0.54, 0.7, t));
      return {
        // The bottle rolls on its cheek with its lid hanging open, and the packs lie tipped to both sides like a train off its rails.
        ...plain, tilt: -0.6 * hump(0, 0.2, t) + dizzy * (0.95 + 0.25 * Math.sin((t - 0.2) * 24) * Math.exp(-(t - 0.2) * 7)), lid: through([[0.02, 0], [0.12, 2.1], [0.21, 0.7], [0.28, 1.5], [0.36, 1.1], [0.52, 1.1], [0.62, 0]], t),
        waves: (pack) => {
          const falls = smooth(0.14 + pack * 0.02, 0.24 + pack * 0.02, t) * (1 - smooth(0.42 + (4 - pack) * 0.03, 0.56 + (4 - pack) * 0.03, t));
          return [0.03 * falls * (pack % 2), 0.34 * falls * (pack % 2 ? 1 : -1) + jolts(0.21, 0.02)(pack)[1]];
        },
        // Its legs are knocked away from under it, and it takes them back one by one.
        feet: (pack, side, [x, y, z]) => {
          const back = 0.46 + (4 - pack) * 0.03 + (side > 0 ? 0 : 0.03);
          const out = smooth(0.1, 0.2, t) * (1 - smooth(back, back + 0.09, t));
          return [x * (1 + 0.4 * out), y + 0.07 * hump(back, back + 0.09, t), z + side * 0.07 * out * Math.sin(pack * 2)];
        },
      };
    }
    case "death": {
      const over = through([[0.36, 0], [0.62, Math.PI * 1.06], [0.72, Math.PI * 0.97], [0.8, Math.PI]], t);
      return { ...plain, tilt: 0.5 * hump(0, 0.3, t), roll: over, hops: 0.42 * hump(0.24, 0.66, t) + 0.05 * hump(0.66, 0.8, t), lid: 1.9 * smooth(0.05, 0.2, t), lets: smooth(0.26, 0.42, t), curls: 0.35 * hump(0.6, 0.76, t) + smooth(0.74, 1.02, t), waves: (pack) => [0, 0.12 * (1 - smooth(0.6, 1, t)) * Math.sin(t * 40 + pack * 1.6)], flicks: -0.12 * smooth(0.6, 1, t) };
    }
    default: return plain;
  }
}

export const creature: Creature = {
  name: "blister",
  height: 0.7,
  shadow: 0.55,
  bones: BONES,
  parts: blisterParts,
  acts: ACTS,
  pose(rig, act, t, moment) {
    const now = live(moment);
    const spine = spineOf(act, ACTS[act]?.loops ? null : t);
    build(rig, bodyOf(spine, now), spine, now, moreOf(act, t, moment), moment.time);
    stage.points.set(moment.seed, rig.point("needleD", TIP));
  },
  glow(act, t, { time, seed }): Glow {
    const ember = 0.95 + 0.1 * Math.sin(time * 5.3 + seed * 2);
    // Dull while the glass holds; it shines as soon as it lies open.
    const amber = 0.7 + 0.06 * Math.sin(time * 3.1 + seed);
    const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
    switch (act) {
      case "windup": return lit(lerp(amber, 1.9, smooth(opens.spit - 0.06, opens.spit + 0.06, t)), lerp(ember, 1.75 + 0.2 * Math.sin(time * 60), smooth(0.3, 0.6, t)));
      case "spit": return lit(1.9, 1.9);
      case "arch": return lit(lerp(amber, 1.7, smooth(opens.sting - 0.06, opens.sting + 0.06, t)), lerp(ember, 1.6 + 0.2 * Math.sin(time * 60), smooth(0.05, 0.35, t)));
      case "sting": return lit(1.7, 1.9);
      case "stuck": return lit(lerp(1.7, 2 + 0.15 * Math.sin(time * 11), smooth(0, 0.3, t)) * (1 - 0.35 * smooth(1.35, 1.5, t)), lerp(2.2, 0.6, smooth(0, 0.3, t)));
      case "rest": return lit(lerp(1.9, 1.95 + 0.15 * Math.sin(time * 21), smooth(0, 0.3, t)) * (1 - 0.35 * smooth(0.8, 0.9, t)), lerp(2, 0.6, smooth(0, 0.3, t)));
      case "flinch": return lit(amber, ember);
      case "stagger": return lit(2.1, 0.5 * ember);
      // Nothing can be hit before it is up.
      case "rise": return lit(amber * smooth(1, 1.2, t), 1.8 * smooth(0.25, 0.5, t), 1 - smooth(0, 0.4, t));
      case "death": return lit(2.4 * (1 - smooth(0.3, 1, t)), 1.6 * (1 - smooth(0.05, 0.4, t)), smooth(0.92, 1.5, t));
      default: return lit(amber, ember);
    }
  },
};

/** Its legs and its tail are not its body. */
export const loose = /thigh|shin|tail|rod|needle/;
export { effects } from "./blister-effects";
