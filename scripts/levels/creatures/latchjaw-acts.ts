import { Euler, Vector3 } from "three";
import { LATCHJAW, latchjaw } from "../../../src/levels/foes/latchjaw";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig } from "../../arena/creatures/rig";
import { ARMS, type Reach, reachFor } from "./latchjaw-arms";
import { blendReach, caught, clasped, clutching, grope, hidden, moved, splayed } from "./latchjaw-holds";
import { KEY_WAY } from "./latchjaw-iron";
import { ASIDE, BACK, EDGE, FEET, FRONT, HINGE, OUT } from "./latchjaw-shape";
import { drift, ease, flow, swing } from "./motion";
import type { Timing } from "./terror-kit";

/** How Latch-Jaw moves: from corner to corner as one walks a wardrobe, with a door that swings and arms that follow late. */

export const timing: Timing = { tune: latchjaw.tune, gait: "walk", strike: "grab", gather: 0.42, hits: 0.12, broken: LATCHJAW.jams, round: 0.54 };
export const KNOCKS = [0.11, 0.23, 0.33] as const;
const { tune, broken } = timing;
/** How far the door is flung open, in radians, and how far it stands open when nothing happens. */
const [WIDE, AJAR] = [2.86, 0.55];
/** So far the lock goes with it: its iron arm holds it there when the door is flung wide. */
const HANGS = 0.57;

/** How the frame stands: turned by x, y and z, moved over the floor, and lifted off it. */
interface Stance { lean: number; yaw: number; roll: number; shift: Vec3; up: number }

// ---------- Its walk ----------

/** Metres from one post to the next, for how much of that time the post stands, and how far it leans over it. */
export const STEP = (tune.speed * timing.round) / 2;
const [STANDS, SWAY] = [0.62, 0.068];
const spun = (p: Vec3, { lean, yaw, roll }: Pick<Stance, "lean" | "yaw" | "roll">): Vector3 => new Vector3(...p).applyEuler(new Euler(lean, yaw, roll, "ZYX"));
/** How high it has to be, turned like that, so that its lowest corner is on the floor. */
const lowest = (turned: Pick<Stance, "lean" | "yaw" | "roll">): number => -Math.min(...FEET.map((p) => spun(p, turned).y));
/**
 * One corner stands on the floor, and the frame swings about it; then it is in the air for a moment, and comes down on the other. The
 * standing corner goes back exactly as fast as the body goes on, whatever way that is.
 */
function walks(trod: number, { ahead, left }: Moment["speed"]): Stance {
  const fast = Math.hypot(ahead, left);
  // As it stops, it stops within its last step.
  const [fore, aside] = fast < 0.01 ? [STEP, 0] : [(STEP * ahead) / fast, (STEP * left) / fast];
  const far = trod / STEP;
  const half = Math.floor(far);
  const k = far - half;
  const on = half % 2 === 0 ? 1 : -1;
  const turns = (x: number): Pick<Stance, "lean" | "roll"> => ({ lean: 0.045 + 0.012 * Math.cos(2 * Math.PI * (half + x - STANDS / 2)), roll: -SWAY * Math.sin(Math.PI * (half + x + 0.5 - STANDS / 2)) });
  /** While the post on `side` stands, `x` of the way to the next step: how it is turned, and where that puts it. */
  const standing = (side: number, x: number, there = x): number[] => {
    const own = { ...turns(there), yaw: side * Math.asin(((x - STANDS / 2) * fore) / OUT) };
    const foot: Vec3 = [side * OUT, 0, FRONT - 0.018];
    const now = spun(foot, own);
    return [own.yaw, foot[0] + aside * (STANDS / 2 - x) - now.x, lowest(own), foot[2] + fore * (STANDS / 2 - x) - now.z];
  };
  if (k <= STANDS) {
    const [yaw, x, y, z] = standing(on, k) as [number, number, number, number];
    return { ...turns(k), yaw, shift: [x, y, z], up: 0 };
  }
  // In the air it goes on as fast as it left the floor, and comes down as fast as the floor will take it away again.
  const [air, d] = [1 - STANDS, 0.01];
  const n = (k - STANDS) / air;
  const [from, was, to, next] = [standing(on, STANDS), standing(on, STANDS - d), standing(-on, 0, 1), standing(-on, d, 1 + d)];
  const [yaw, x, y, z] = from.map((v, i) => {
    const [out, back] = [((v - was[i]!) / d) * air, ((next[i]! - to[i]!) / d) * air];
    return v * (2 * n ** 3 - 3 * n * n + 1) + out * (n ** 3 - 2 * n * n + n) + to[i]! * (3 * n * n - 2 * n ** 3) + back * (n ** 3 - n * n);
  }) as [number, number, number, number];
  return { ...turns(k), yaw, shift: [x, y + 0.04 * Math.sin(Math.PI * n) ** 2, z], up: 0 };
}

// ---------- What it does ----------

const knocking = (t: number): number => KNOCKS.reduce((sum, at) => sum + flow([[at - 0.05, 0], [at, 1], [at + 0.11, 0]], t), 0);
/** The frame without its walk, as a function of the second, so that what hangs on it can come late. */
function stands(act: string, t: number, time: number, seed: number): Stance {
  const own: Stance = { lean: 0.012 * drift(time, seed, 0.21), yaw: 0, roll: 0.011 * drift(time, seed + 2, 0.16), shift: [0, 0, 0], up: 0 };
  const lean = (keys: readonly (readonly [number, number])[], hz: number, damp: number): number => swing((s) => flow(keys, s), t, { hz, damp });
  if (act === "windup") {
    // Every knock tips it forward; then it rears up, and further yet just before it leaps.
    own.lean = 0.05 * knocking(t) + lean([[0, 0], [0.3, -0.05], [0.44, -0.04], [0.56, -0.17], [0.72, -0.15], [tune.windup, -0.2]], 4.5, 0.5);
    own.shift = [0, 0, flow([[0, 0], [0.36, 0], [0.58, -0.1], [tune.windup, -0.13]], t)];
    own.roll = 0.018 * Math.sin(t * 21) * knocking(t);
  } else if (act === "grab") {
    own.lean = flow([[0, -0.2], [0.13, 0.17], [0.24, 0.24], [tune.lunge, 0.17]], t);
    own.shift = [0, 0, flow([[0, -0.13], [0.14, 0.17], [0.3, 0.2], [tune.lunge, 0.16]], t)];
    own.up = flow([[0, 0], [0.13, 0.11], [0.3, 0.012], [0.36, 0]], t);
  } else if (act === "rest") {
    // It rocks back from its leap onto its heels, and the door that falls shut rocks it once more.
    own.lean = flow([[0, 0.17], [0.2, 0.02], [0.42, -0.075], [0.54, 0.055], [0.72, -0.03], [0.9, 0.012], [1.1, 0]], t) + own.lean * ease(0.9, tune.rest, t);
    own.shift = [0, 0, flow([[0, 0.16], [0.5, 0.05], [0.9, 0]], t)];
    own.roll = 0.03 * Math.sin(t * 9) * flow([[0, 0], [0.47, 0], [0.52, 1], [1, 0]], t) + own.roll * ease(0.9, tune.rest, t);
  } else if (act === "flinch") {
    own.lean = flow([[0, 0], [0.07, -0.05], [tune.flinch, 0]], t);
    own.roll = flow([[0, 0], [0.08, 0.02], [tune.flinch, 0]], t);
  } else if (act === "stagger") {
    own.lean = flow([[0, 0], [0.16, -0.21], [0.42, 0.06], [0.6, -0.045], [tune.stagger, 0]], t);
    own.roll = flow([[0, 0], [0.2, 0.05], [0.42, -0.05], [0.64, 0.025], [tune.stagger, 0]], t);
    own.shift = [0, 0, flow([[0, 0], [0.2, -0.12], [tune.stagger, 0]], t)];
  } else if (act === "broken") {
    // It rocks from post to post and pulls at its own arms; twice they heave the door up, and it falls on them again.
    const wild = ease(0.12, 0.4, t) * (1 - ease(broken - 0.5, broken - 0.15, t));
    own.lean = flow([[0, -0.12], [0.2, 0.1], [0.38, 0], [0.85, -0.09], [1.02, 0.06], [1.2, 0], [1.55, -0.08], [1.72, 0.05], [1.95, 0], [broken - 0.22, -0.06], [broken - 0.08, 0.03], [broken, 0]], t) + 0.02 * wild * drift(t, seed, 1.4);
    own.roll = 0.062 * wild * Math.sin(t * 5.6 + 0.4);
    own.shift = [-0.03 * ease(0, 0.2, t) * (1 - ease(broken - 0.4, broken, t)), 0, 0];
  } else if (act === "death") {
    // It sways, and goes over backwards like a tree: slowly, then all at once, and back into the floor it came from.
    // The boards give a little as they strike: the fall is averaged over a twentieth of a second.
    const falls = [-2, -1, 0, 1, 2].reduce((sum, n) => sum + Math.min(1, Math.max(0, (t + n * 0.014 - 0.08) / 0.54)) ** 2.3 / 5, 0);
    own.lean = 0.05 * Math.sin(Math.PI * ease(0, 0.2, t)) - (Math.PI / 2) * falls + flow([[0.62, 0], [0.71, 0.08], [0.81, 0], [0.87, 0.02], [0.93, 0]], t);
    own.roll = 0.03 * Math.sin(Math.PI * falls);
  } else if (act === "rise") {
    // A hatch in the floor, from which hands come; then it rears up, a little too far.
    own.lean = -(Math.PI / 2) * flow([[0, 1], [0.36, 1], [0.46, 0.93], [0.96, -0.055], [1.1, 0.025], [1.2, -0.008], [tune.rise, 0]], t);
    own.up = flow([[0, -0.4], [0.3, 0], [2, 0]], t);
    own.roll = 0.03 * Math.sin(Math.PI * ease(0.4, 1.05, t));
  }
  return own;
}
/** What a hit has interrupted: its hands drawn in behind the door, or the door wide open. */
function caughtIn(act: string, before: Moment["before"]): { inside: boolean; wide: boolean } {
  if (!before || !(act === "flinch" || act === "stagger" || act === "death")) return { inside: false, wide: false };
  return { inside: before.act === "windup" && before.t < 0.5, wide: (before.act === "windup" && before.t >= 0.5) || before.act === "grab" || (before.act === "rest" && before.t < 0.3) };
}
/** How far the door stands open. */
function opening(act: string, t: number, time: number, seed: number): number {
  const rests = AJAR + 0.035 * Math.sin(time * 2.2 + seed * 1.7) + 0.04 * drift(time, seed + 4, 0.17);
  if (act === "windup") return rests * (1 - ease(-0.02, KNOCKS[0], t)) + flow([[KNOCKS[0], 0], [0.17, 0.13], [KNOCKS[1], 0], [0.28, 0.09], [KNOCKS[2], 0], [0.36, 0], [0.57, WIDE], [0.65, WIDE + 0.1], [0.78, WIDE - 0.03], [tune.windup, WIDE]], t);
  if (act === "grab") return flow([[0, WIDE], [0.14, WIDE + 0.14], [tune.lunge, WIDE + 0.05]], t);
  if (act === "rest") return flow([[0, WIDE + 0.05], [0.12, WIDE], [0.47, 0], [0.56, 0.17], [0.65, 0], [0.72, 0.05], [0.79, 0]], t) + rests * ease(0.62, 1, t);
  if (act === "broken") return flow([[0, WIDE], [0.05, WIDE - 0.1], [0.26, 0.36], [0.35, 0.6], [0.44, 0.4], [0.68, 0.42], [0.88, 0.8], [1, 0.38], [1.08, 0.5], [1.16, 0.4], [1.4, 0.42], [1.58, 0.74], [1.7, 0.38], [1.78, 0.47], [1.86, 0.4], [broken - 0.34, 0.42], [broken - 0.24, 0.62], [broken - 0.08, 0.5], [broken, AJAR]], t) + (rests - AJAR) * ease(broken - 0.2, broken, t);
  if (act === "stagger") return rests + flow([[0, 0], [0.13, 0.02], [0.32, 0.52], [0.46, 0], [0.55, 0.16], [0.66, 0]], t);
  if (act === "flinch") return rests + flow([[0, 0], [0.05, -0.05], [0.11, 0.08], [tune.flinch, 0]], t);
  if (act === "death") return rests + flow([[0, 0], [0.45, 0.1], [0.64, 0.75], [0.8, 0], [0.86, 0.08], [0.93, 0]], t) - AJAR * ease(0.75, 0.9, t);
  if (act === "rise") return rests + flow([[0, -AJAR], [0.1, -AJAR], [0.3, 0.3], [0.6, 0.12], [0.92, 0.3], [1.04, 0], [1.12, 0.06], [tune.rise, 0]], t);
  return rests;
}
/** From flung wide to closed about him, `t` from the blow: they set off a moment before the leap does, along an arc. */
function closing(i: number, time: number, t: number): Reach {
  const k = ease(-0.09, 0.125, t);
  const wide = Math.sin(Math.PI * k);
  return moved(blendReach(splayed(i, time, ease(-0.2, -0.05, t)), clasped(i, ease(0.13, 0.36, t)), k), (i === 0 || i === 2 ? 0.07 : -0.07) * wide, 0, 0.06 * wide);
}
/** What an arm does now. */
function holds(i: number, act: string, t: number, { time, seed, before }: Moment, open: number): Reach {
  const calm = grope(i, time, seed, Math.min(0.8, open));
  // A hit in the middle of its warning or its blow finds the hands inside, flung wide or closed on him: from there they go back.
  const { inside, wide } = caughtIn(act, before);
  const usual = inside ? blendReach(hidden(i), calm, ease(0.3, 0.86, t)) : wide ? blendReach(before?.act === "windup" ? splayed(i, time, 0) : clasped(i, 1), calm, ease(0.02, 0.44, t)) : calm;
  if (act === "windup") {
    // At each knock another hand is gone; the last to go is the one at the edge.
    const goes = [0.02, 0.1, 0.06, 0.22][i]!;
    const away = blendReach(usual, hidden(i), ease(goes, goes + 0.19, t));
    const flung = 0.46 + 0.025 * [0, 2, 1, 1.5][i]!;
    return blendReach(away, closing(i, time, t - tune.windup), swing((s) => ease(flung, flung + 0.17, s), t, { hz: 6, damp: 0.6 }));
  }
  if (act === "grab") {
    return closing(i, time, t);
  }
  if (act === "rest") {
    const out = [0.78, 0.92, 0.86, 0.72][i]!;
    return blendReach(blendReach(clasped(i, 1), hidden(i), ease(0.015 * i, 0.37 + 0.015 * i, t)), usual, ease(out, out + 0.42, t));
  }
  if (act === "broken") {
    const wild = ease(0.2, 0.5, t);
    // The door sweeps them along as it falls shut, and there they stick.
    const swept = blendReach(splayed(i, time, 0), caught(i, t + seed, wild), ease(0.01, 0.27 + 0.03 * (i % 2), t));
    const freed = blendReach(swept, hidden(i), ease(broken - 0.5, broken - 0.26, t));
    return blendReach(freed, usual, ease(broken - 0.2, broken, t));
  }
  if (act === "stagger" && !inside) return blendReach(usual, moved(clutching(i, 0), 0, 0.05 * drift(t, i, 2), 0), 0.75 * flow([[0, 0], [0.22, 1], [0.4, 0.8], [tune.stagger - 0.08, 0]], t - 0.02 * i));
  if (act === "flinch") return blendReach(usual, hidden(3), i === 3 || inside ? 0 : 0.13 * flow([[0, 0], [0.07, 1], [tune.flinch, 0]], t));
  if (act === "death") return blendReach(usual, clutching(i, swing((s) => ease(0.6, 0.78, s - 0.02 * i), t, { hz: 4, damp: 0.5 })), ease(0.1 + 0.03 * i, 0.4 + 0.03 * i, t));
  if (act === "rise") {
    const first = blendReach(hidden(i), clutching(i, 0.25 + 0.25 * drift(t, i, 1.2)), ease(0.08 + 0.05 * i, 0.38 + 0.05 * i, t));
    return blendReach(first, usual, ease(0.55 + 0.05 * i, 1.05 + 0.05 * i, t));
  }
  return usual;
}

/** Puts it on the floor: the side it leans to carries it, and nothing of it goes through. */
function setDown(rig: Rig, stance: Stance): void {
  const { lean, yaw, roll, shift: [x, , z], up } = stance;
  rig.turn("frame", lean, yaw, roll);
  const under = Math.abs(lean) > 0.8 ? Infinity : Math.min(rig.point("leaf", [EDGE, 0.02, 0.1])[1], rig.point("leaf", [EDGE, 0.02, 0.15])[1]);
  const foot: Vec3 = [-OUT * Math.tanh(roll / 0.03), 0, lerp(BACK, FRONT, 0.5 + 0.5 * Math.tanh(lean / 0.03))];
  const now = spun(foot, stance);
  rig.move("frame", foot[0] - now.x + x, up + Math.max(lowest(stance), -under), foot[2] - now.z + z);
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, speed, way, trod = way, surge, turning = 0 } = moment;
  const walking = act === "walk";
  const fast = Math.hypot(speed.ahead, speed.left) || tune.speed;
  const stance = walking ? walks(trod, speed) : stands(act, t, time, seed);
  if (walking) {
    // It throws its weight into a start and into a turn, and hangs back as it stops.
    const was = lowest(stance);
    stance.lean += Math.max(-0.07, Math.min(0.07, 0.008 * (surge?.ahead ?? 0)));
    stance.roll -= Math.max(-0.04, Math.min(0.04, 0.012 * turning));
    stance.shift = [stance.shift[0], stance.shift[1] + lowest(stance) - was, stance.shift[2]];
  }
  // What the frame did a moment ago, for all that hangs on it.
  const ago = (s: number): Stance => (walking ? walks(trod - (t - s) * fast, speed) : stands(act, s, time - (t - s), seed));
  const lag = walking ? { hz: 1.9, damp: 0.32 } : { hz: 3, damp: 0.4 };
  // Falling, they stream out above it, and are thrown down after it.
  const falling = act === "death" ? 0.5 : 1;
  const behind = walking || act === "death" || act === "stagger" || act === "broken" || act === "flinch";
  const [yawed, rolled, leant] = behind ? (["yaw", "roll", "lean"] as const).map((k) => swing((s) => ago(s)[k], t, lag) - ago(t)[k]) : [0, 0, 0];
  // Torn open when the hit came, it falls shut behind the arms, not through them.
  const { wide } = caughtIn(act, moment.before);
  const own = opening(act, t, time, seed) + (walking ? 0.04 + 0.6 * stance.yaw - 0.15 * yawed! : 0);
  const open = Math.max(0, wide ? lerp(WIDE, own, ease(0.04, 0.5, t)) : own);
  rig.turn("leaf", 0, -open, 0);
  if (walking) rig.turn("frame", stance.lean, stance.yaw, stance.roll).move("frame", ...stance.shift);
  else setDown(rig, stance);
  // The lock swings with the door as far as that stands open at rest, and no further: there it is before his middle.
  // It sets off before the door that is about to strike it, and follows the one that bursts open.
  const hangs = (walking ? HANGS + 0.3 : HANGS) * (act === "rest" ? 1 - ease(0.06, 0.45, t) + ease(0.48, 0.62, t) : act === "windup" && t > KNOCKS[2] ? ease(KNOCKS[2], 0.54, t) : 1);
  const rides = open < hangs ? open : hangs + 0.05 * Math.tanh((open - hangs) / 0.05);
  const [c, s] = [Math.cos(rides), Math.sin(rides)];
  const { at } = rig.bones[rig.at("lock")]!;
  const [a, b] = [at[0] - HINGE[0], at[2] - HINGE[2]];
  rig.turn("lock", 0, -rides, 0).move("lock", a * c - b * s - a, 0, a * s + b * c - b);
  rig.moves[rig.at("frame")]!.x += ASIDE;
  // The key turns by itself, a tooth at a time; it winds up for the blow, and rattles while it is jammed.
  const tooth = time * 0.55 + seed;
  const jams = act === "broken" ? ease(0, 0.15, t) * (1 - ease(broken - 0.4, broken - 0.1, t)) : 0;
  const winds = act === "windup" ? 6.283 * ease(0.3, 0.72, t) + 0.35 * knocking(t) : act === "grab" ? 0 : 0.5 * (ease(0.72, 1, tooth % 1) + Math.floor(tooth)) * 0.4;
  rig.turns[rig.at("key")]!.setFromAxisAngle(new Vector3(...KEY_WAY), 0.12 * drift(time, seed, 0.5) + (act === "windup" || act === "grab" ? winds : Math.sin(winds) * 0.5) + jams * (0.6 + 0.2 * drift(t, 1, 3)));
  rig.move("key", KEY_WAY[0] * 0.03 * jams, 0, KEY_WAY[2] * 0.03 * jams);
  // As the door falls shut after a blow, the key is drawn into the lock before it, and grows out again through the keyhole.
  if (act === "rest") rig.size("key", 1 - 0.94 * flow([[0, 0], [0.22, 0], [0.34, 1], [0.6, 1], [0.92, 0]], t));
  if (act === "rise") rig.size("key", 0.06 + 0.94 * ease(0.08, 0.34, t));
  ARMS.forEach((_, i) => {
    const reach = holds(i, act, t, moment, open);
    const [x, y] = reach.wrist;
    // Hands stay behind when the frame goes, and swing past when it stops.
    const free = i === 3 ? 0 : 0.8;
    reachFor(rig, i, moved(reach, -rolled! * y * free, rolled! * x * free, (-yawed! * x + leant! * y * falling) * free));
  });
}
