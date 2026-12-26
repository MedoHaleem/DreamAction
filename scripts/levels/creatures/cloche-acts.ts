import { Euler, Matrix4, Vector3 } from "three";
import { CLOCHE, cloche } from "../../../src/levels/foes/cloche";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { TONGUES } from "./cloche-dish";
import { AJAR, HINGE } from "./cloche-dome";
import { bend, crawl, type Limb, LIMBS } from "./cloche-legs";
import { drift, ease, flow, swing } from "./motion";
import { type Timing, TURN } from "./terror-kit";

/** How the Silver-Cloche moves: low and quick on twelve points, with a lid that has a will of its own. Its feet stand where they stand, and the dish goes up and down between them. */

const { tune } = cloche;
const LAST = CLOCHE.broken;
export const timing: Timing = { tune, gait: "scuttle", strike: "snap", gather: 0.42, hits: 0.12, broken: LAST, round: 0.34 };
/** Shut, it still grins by so much. */
export const SHUT = 0.055;
/** How far its mouth gapes as it lies on its lid. */
const GAPES = 1.22;
const clamp = (x: number, most: number): number => Math.max(-most, Math.min(most, x));
/** Dies away: 1 at `from`, small after `lasts` seconds. */
const fades = (from: number, lasts: number, t: number): number => (t < from ? 0 : Math.exp((-3 * (t - from)) / lasts));

/** Its spells of standing still are of uneven length: in some it peeps from under the lid, in some it drums with its cutlery. */
const spell = (time: number, seed: number): { k: number; peeps: number; drums: number } => {
  const x = time / 3.4 + seed * 0.37;
  const n = Math.floor(x), chance = Math.abs(Math.sin(n * 12.9 + seed * 4.1) * 43758.5) % 1;
  return { k: (x - n) * 3.4, peeps: chance < 0.62 ? 0.75 + chance * 0.6 : 0, drums: chance > 0.45 ? 1 : 0 };
};

/** How far its lid is lifted, in radians: 0 is pressed shut. */
export function lidOf(act: string, t: number, time: number, seed: number): number {
  if (act === "windup") return flow([[0, SHUT], [0.12, 0], [0.265, 0], [0.42, 0.93], [0.52, 0.77], [0.6, 0.81], [tune.windup, 0.8]], t);
  // It is thrown up once more, then the bite falls on the very moment that hurts, and rings on.
  if (act === "snap") return flow([[0, 0.8], [0.035, 0.88], [0.13, 0.01], [0.19, 0.17], [0.25, 0.03], [tune.lunge, 0.1]], t);
  if (act === "spit") return flow([[0, 0.8], [0.03, 0.76], [CLOCHE.spits + 0.01, 1.08], [0.2, 0.86], [0.28, 0.91], [tune.lunge, 0.82]], t);
  if (act === "rest") return flow([[0, 0.42], [0.16, 0.5], [0.32, 0], [0.385, 0.1], [0.445, 0.02], [0.49, 0.045], [0.55, SHUT]], t) + 0.045 * Math.sin(t * 13) ** 2 * smooth(0.55, 0.65, t) * smooth(1, 0.8, t);
  // Overheated: thrown half open and clapping while it spins, agape on its back, and shut with a clang as it kicks itself over.
  if (act === "broken") return flow([[0, 0.72], [0.2, 0.62], [1.02, 0.66], [1.4, GAPES], [1.8, GAPES + 0.04], [2.06, 0.02], [2.12, 0.12], [LAST, SHUT]], t) + 0.17 * Math.sin(t * 14) * smooth(0.05, 0.25, t) * smooth(1.2, 1, t) + 0.05 * Math.sin((t - 1.4) * 19) * fades(1.4, 0.4, t);
  if (act === "stagger") return SHUT + 0.34 * Math.sin(t * 13) ** 2 * smooth(tune.stagger, 0.1, t);
  if (act === "flinch") return SHUT + 0.1 * Math.sin((Math.PI * t) / tune.flinch);
  if (act === "rise") return flow([[0, 0], [0.5, 0], [0.62, 0.34], [0.74, 0.01], [0.8, 0.09], [tune.rise, SHUT]], t);
  if (act === "death") return SHUT * smooth(0.08, 0, t);
  if (act === "scuttle") return SHUT + 0.012 + 0.012 * Math.sin(time * 31) + 0.012 * drift(time, seed, 3);
  const { k, peeps } = spell(time, seed);
  return SHUT + 0.012 * drift(time, seed, 0.4) + 0.27 * peeps * flow([[0.3, 0], [0.75, 0.62], [1.35, 0.7], [1.6, 1], [1.95, 0.9], [2.06, 0], [2.13, 0.13], [2.2, 0], [2.25, 0.03], [2.32, 0]], k);
}

/** Where the dish is, and how it leans. */
interface Stand { x: number; y: number; z: number; nod: number; spin: number; roll: number }
const still = (): Stand => ({ x: 0, y: 0, z: 0, nod: 0, spin: 0, roll: 0 });

/** Turns of a top that is struck, runs, and runs down: whole turns, or it would jump as it gets up. */
const runs = (k: number): number => { let sum = 0, all = 0; for (let i = 0; i < 48; i++) { const v = (i + 0.5) / 48, w = smooth(0, 0.14, v) * (1 - v) ** 0.55 * (v > 0.9 ? smooth(1, 0.9, v) : 1); all += w; sum += w * Math.min(1, Math.max(0, k * 48 - i)); } return sum / all; };
/** What may touch the floor when it is turned over, seen from the middle of the dish: the brim all round, the round of the lid and the bow of its handle; and where the fire is. */
const DISH = Array.from({ length: 12 }, (_, i) => new Vector3(Math.sin((i / 12) * TURN) * 0.35, 0.012, Math.cos((i / 12) * TURN) * 0.35));
const [FLAME, PIVOT] = [new Vector3(0, 0.08, 0.03), new Vector3(...HINGE).sub(new Vector3(0, 0.4, 0))];
/** How high the dish has to be for it to lie on the floor, and where the fire stands then. */
function lying({ nod, spin, roll }: Stand, lid: number): { y: number; fire: Vector3 } {
  const turn = new Matrix4().makeRotationFromEuler(new Euler(nod, spin, roll, "ZYX"));
  const ofLid = (up: number, r: number): number => new Vector3(0, up, 0.335).applyAxisAngle(new Vector3(1, 0, 0), -lid).add(PIVOT).applyMatrix4(turn).y - r;
  const low = Math.min(ofLid(0, 0.325), ofLid(0.432, 0.014), ...DISH.map((p) => p.clone().applyMatrix4(turn).y));
  return { y: -0.4 - low, fire: FLAME.clone().applyMatrix4(turn) };
}

function standOf(act: string, t: number, { time, seed, turning = 0, surge = { ahead: 0, left: 0 }, speed }: Moment): Stand {
  const s = still();
  const breath = Math.sin(time * 2.2 + seed * 1.7);
  if (act === "idle") {
    const { k, peeps } = spell(time, seed);
    const looks = peeps * ease(0.5, 0.9, k) * (1 - ease(1.85, 2.2, k));
    Object.assign(s, { x: 0.024 * drift(time, seed, 0.31), y: 0.007 * breath + 0.012 * drift(time, seed + 4, 0.5) - 0.02 * looks, z: 0.02 * drift(time, seed + 2, 0.27) + 0.025 * looks });
    [s.nod, s.spin, s.roll] = [0.04 * drift(time, seed + 6, 0.33) + 0.05 * looks, 0.07 * drift(time, seed + 1, 0.21) + 0.16 * looks * Math.sin((k - 0.5) * 3.4), 0.04 * drift(time, seed + 8, 0.29)];
  } else if (act === "scuttle") {
    // Leaning into a start and into a curve, and carried on by a stop.
    Object.assign(s, { x: 0.007 * Math.sin(time * 18.5), y: -0.045 + 0.007 * Math.sin(time * 37), nod: 0.055 + clamp(surge.ahead * 0.011, 0.13) + 0.012 * drift(time, seed, 1.3), roll: 0.022 * Math.sin(time * 18.5 + 0.6) - clamp(turning * 0.035, 0.13) - clamp(surge.left * 0.008 + speed.left * 0.012, 0.11) });
  } else if (act === "windup") {
    // It sucks itself fast to the floor; then it stands up on its hindmost points with everything open.
    s.y = flow([[0, 0], [0.2, -0.185], [0.27, -0.175], [0.41, 0.1], [0.5, 0.075], [tune.windup, 0.085]], t);
    s.z = flow([[0, 0], [0.22, 0.03], [0.43, -0.1], [tune.windup, -0.085]], t);
    s.nod = flow([[0, 0], [0.22, 0.05], [0.44, -0.17], [0.54, -0.1], [tune.windup, -0.12]], t);
    s.roll = 0.008 * Math.sin(t * 41) * smooth(0.45, 0.55, t);
  } else if (act === "snap") {
    s.y = flow([[0, 0.085], [0.05, 0.11], [0.14, -0.15], [0.21, -0.11], [tune.lunge, -0.1]], t);
    s.z = flow([[0, -0.085], [0.04, -0.1], [0.14, 0.2], [0.24, 0.17], [tune.lunge, 0.1]], t);
    s.nod = flow([[0, -0.12], [0.05, -0.18], [0.15, 0.23], [0.24, 0.1], [tune.lunge, 0.07]], t);
  } else if (act === "spit") {
    s.y = flow([[0, 0.085], [0.04, 0.05], [0.1, 0.02], [0.2, 0.05], [tune.lunge, 0.02]], t);
    s.z = flow([[0, -0.085], [0.035, -0.05], [0.12, -0.19], [0.24, -0.11], [tune.lunge, -0.07]], t);
    s.nod = flow([[0, -0.12], [0.03, -0.09], [0.12, -0.38], [0.23, -0.17], [0.3, -0.19], [tune.lunge, -0.14]], t);
  } else if (act === "rest") {
    const pants = smooth(0.4, 0.55, t) * smooth(tune.rest, 0.85, t);
    s.y = flow([[0, -0.06], [0.3, -0.115], [0.36, -0.14], [0.46, -0.115], [0.8, -0.09], [tune.rest, 0]], t) + 0.014 * pants * Math.sin(t * 13);
    s.z = flow([[0, 0.04], [0.4, 0.015], [tune.rest, 0]], t);
    s.nod = flow([[0, 0], [0.3, -0.04], [0.37, 0.05], [0.5, 0.025], [tune.rest, 0]], t) + 0.02 * pants * Math.sin(t * 13 - 0.8);
    s.roll = 0.03 * fades(0.32, 0.4, t) * Math.sin((t - 0.32) * 24);
  } else if (act === "flinch") {
    const k = Math.sin((Math.PI * t) / tune.flinch) ** 2;
    Object.assign(s, { y: -0.045 * k, z: -0.03 * k, nod: -0.09 * k, roll: 0.05 * k * Math.sin(seed * 5 + 1) });
  } else if (act === "stagger") {
    const back = flow([[0, 0], [0.13, 1], [0.24, 0.82], [0.4, 0.35], [tune.stagger, 0]], t);
    Object.assign(s, { y: -0.06 * back, z: -0.14 * back, nod: -0.3 * back + 0.05 * fades(0.2, 0.5, t) * Math.sin((t - 0.2) * 17), roll: 0.17 * smooth(0, 0.12, t) * smooth(tune.stagger, 0.15, t) * Math.sin(t * 15), spin: 0.13 * back * Math.sin(seed * 3 + 2) });
  } else if (act === "broken") {
    // A top on the foot of its dish. Then it goes over backwards onto its lid and turns there like a beetle, the dish on edge behind
    // the open mouth, so that the fire looks out; and with a jerk of all its legs it throws itself back.
    const wob = smooth(0.05, 0.3, t) * smooth(1.15, 0.95, t) * lerp(0.05, 0.15, smooth(0.3, 1.05, t));
    const over = smooth(1.06, 1.26, t) * smooth(2.12, 1.98, t), rocks = smooth(1.3, 1.46, t) * smooth(1.9, 1.76, t);
    s.spin = TURN * 4 * runs(t / 2.02);
    s.nod = flow([[1.04, 0], [1.4, -1.46], [1.5, -1.3], [1.62, -1.41], [1.8, -1.47], [2.1, 0.05], [LAST, 0]], t) + wob * Math.sin(t * 13);
    s.roll = wob * Math.cos(t * 13) + rocks * (0.16 + 0.17 * Math.sin((t - 1.4) * 12));
    const { y, fire } = lying(s, lidOf(act, t, 0, 0));
    s.y = lerp(flow([[0, 0], [0.17, -0.285], [1.02, -0.255], [1.12, -0.2], [2.02, 0.1], [2.12, -0.04], [LAST, 0]], t), y + flow([[1.06, 0], [1.2, 0.12], [1.38, 0], [1.45, 0.03], [1.52, 0], [1.8, 0], [1.95, 0.14], [2.08, 0]], t), over);
    // The rules have the fire over the middle of where it stands, whichever way it is turned.
    [s.x, s.z] = [-fire.x * over, -fire.z * over];
  } else if (act === "death") {
    // The dish drops and rings round and round its own rim, faster and flatter, as a dropped plate does.
    const wob = 0.2 * smooth(0.08, 0.26, t) * smooth(1, 0.3, t), turns = 9 * t + 17 * t * t;
    Object.assign(s, { y: flow([[0, 0], [0.09, 0.05], [0.3, -0.3], [0.38, -0.275], [0.46, -0.295], [2, -0.295]], t) + wob * 0.12, nod: wob * Math.sin(turns), roll: wob * Math.cos(turns) });
  } else if (act === "rise") {
    s.y = flow([[0, -1.1], [0.47, 0.055], [0.62, -0.04], [0.76, 0.008], [tune.rise, 0]], t);
    s.spin = -3.4 * (1 - ease(0, 0.44, t));
    s.roll = 0.05 * fades(0.4, 0.4, t) * Math.sin((t - 0.4) * 17);
  }
  return s;
}

/** Where one of its feet should be. Whatever does not stand on the floor goes with the dish. */
const freeOf = (act: string, t: number, i: number): number => (act === "broken" ? ease(0.02, 0.24, t) * (1 - ease(LAST - 0.2, LAST - 0.02, t)) : act === "rise" ? 1 - ease(0.36 + i * 0.011, 0.62 + i * 0.011, t) : 0);
function footOf(rig: Rig, act: string, t: number, time: number, seed: number, { a, i, foot: [x, y, z], knife }: Limb): Vec3 {
  const front = smooth(0.55, 0.95, Math.cos(a)), hind = smooth(-0.3, -0.9, Math.cos(a));
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  if (act === "windup" || act === "snap" || act === "spit") {
    // The foremost two are held up like the forks of a diner who is about to begin; the bite brings them down.
    const up = act === "windup" ? flow([[0.27, 0], [0.45, 1.08], [0.55, 0.96], [tune.windup, 1]], t - (i ? 0 : 0.02)) : act === "spit" ? 1 - ease(0.1, 0.32, t) : flow([[0, 1], [0.04, 1.08], [0.12, 0]], t);
    // In the leap none of them stands: those in front reach, those behind trail.
    const leap = act === "snap" ? Math.sin(Math.PI * smooth(0, 0.33, t)) : 0;
    return [x * (1 + 0.1 * leap) - sin * 0.05 * up * front, y + front * 0.27 * up + leap * (0.05 + 0.05 * hind) * (1 - front * 0.8), z + front * 0.13 * up + leap * (0.13 * front - 0.2 * hind - 0.05)];
  }
  if (act === "broken" || act === "rise" || act === "death") {
    const free = freeOf(act, t, i);
    if (act === "death") {
      // One after another they give way and slap down flat.
      const falls = ease(0.1 + ((i * 5) % 12) * 0.014, 0.38 + ((i * 5) % 12) * 0.016, t);
      return [x * (1 + 0.38 * falls), y + 0.004 * falls, z * (1 + 0.38 * falls)];
    }
    // Flung outwards while it spins; on its back they snatch at the air; coming up they are folded under the dish.
    const flung = act === "broken" ? smooth(0.02, 0.3, t) * smooth(1.35, 0.95, t) : 0;
    const snatch = act === "broken" ? smooth(1.2, 1.42, t) * smooth(2.06, 1.9, t) : 0;
    const [r, high, behind] = act === "rise" ? [0.36, 0.06, 0] : [0.5 + 0.06 * flung + snatch * (0.04 - 0.09 * Math.sin(t * 15 + i * 2.1)), 0.17 + 0.2 * flung + 0.03 * flung * Math.sin(t * 19 + i * 1.3) + snatch * (0.04 + 0.1 * Math.sin(t * 13 + i * 2.6)), -0.45 * flung];
    const [px, py, pz] = rig.point("body", [Math.sin(a + behind) * r, high, Math.cos(a + behind) * r]);
    return [lerp(x, px, free), Math.max(act === "broken" ? 0.012 : -9, lerp(y, py, free)) + (act === "rise" ? 0.05 * Math.sin(Math.PI * free) : 0), lerp(z, pz, free)];
  }
  if (act === "stagger") {
    const off = flow([[0, 0], [0.13, 1], [0.3, 0.4], [0.42, 0]], t - 0.02 * (i % 3));
    return [x * (1 - 0.06 * off), y + front * 0.17 * off + (i % 3 === 1 ? 0.05 * off : 0), z - front * 0.02 * off];
  }
  if (act === "idle") {
    const { k, drums } = spell(time, seed);
    // Like fingers on a table, from one side to the other, twice; never the knives.
    const at = 2.42 + (a > 0 ? 3 - rank(a) : 3 + rank(a)) * 0.055;
    const taps = knife || cos < 0 ? 0 : drums * (hump(k, at, 0.17) + 0.7 * hump(k, at + 0.36, 0.15));
    return [x, y + 0.075 * taps, z + 0.02 * taps];
  }
  return [x, y, z];
}
const rank = (a: number): number => Math.abs(a) / 0.5;
const hump = (k: number, from: number, long: number): number => (k > from && k < from + long ? Math.sin((Math.PI * (k - from)) / long) ** 2 : 0);

/** Whether the fire burns, 0 to 1: from the moment in the warning in which it can be hit, to the clang of the lid. */
const lit = (act: string, t: number): number => (act === "windup" ? smooth(0.29, 0.38, t) : act === "rest" ? smooth(0.35, 0.27, t) : act === "broken" ? smooth(LAST, 2.05, t) : act === "snap" || act === "spit" || act === "death" ? 1 : 0);

/** Seconds in which an act leads over from another: long where it was running, short where it bites. */
export const blend = (act: string, before: string): number => {
  if (act === "snap" || act === "spit") return 0.07;
  if (act === "stagger" || act === "broken") return before === "windup" || before === "spit" ? 0.17 : 0.13;
  return act === "windup" ? 0.2 : act === "rest" ? 0.22 : act === "scuttle" ? 0.3 : act === "idle" ? 0.36 : 0.12;
};

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, speed } = moment;
  const { x, y, z, nod, spin, roll } = standOf(act, t, moment);
  rig.move("body", x, y, z);
  rig.turn("body", nod, spin, roll);
  const lid = lidOf(act, t, time, seed);
  if (act === "death") {
    // The lid is blown off its hinge, goes over once and rocks to rest behind the dish, open side up.
    const k = ease(0.06, 0.52, t);
    const rocks = 0.24 * fades(0.5, 0.45, t) * Math.sin((t - 0.5) * 15);
    rig.move("dome", 0.05 * k, 0.385 * k + 0.95 * k * (1 - k), -0.06 * k);
    rig.turn("dome", AJAR - lid - (Math.PI + 0.16) * k + rocks, 0, 0.16 * k + rocks * 0.6);
  } else rig.turn("dome", AJAR - lid - (act === "windup" ? 0.008 * Math.sin(time * 43) * smooth(0.45, 0.55, t) : 0));
  // The bow of its handle hangs in its foot and comes after the lid.
  const lag = swing((s) => lidOf(act, s, time - t + s, seed), t, { hz: 3.2, damp: 0.3 }) - lid;
  rig.turn("grip", clamp(-lag * 0.5, 0.4) + 0.02 * drift(time, seed, 1.1), 0, act === "scuttle" ? 0.07 * Math.sin(time * 18.5 - 0.9) : 0);

  // Under the shut lid the fire is out: amber shows only while the rules leave it open. As the lid flies up it catches air. A spit takes it out of the dish for a moment.
  const gone = act === "death" ? ease(0.2, 0.5, t) : 0;
  const air = lit(act, t) * (act === "death" ? 1 : smooth(0.04, 0.45, lid));
  const flares = act === "windup" ? 0.24 * flow([[0.3, 0], [0.42, 1], [0.55, 0.6], [tune.windup, 0.85]], t) : act === "spit" ? flow([[0, 0.2], [CLOCHE.spits, 0.65], [0.16, -0.35], [tune.lunge, 0.05]], t) : act === "death" ? 0.7 * Math.sin(Math.PI * smooth(0.05, 0.4, t)) : act === "broken" ? 0.45 + 0.2 * Math.sin(t * 23) : 0;
  const glows = Math.max(0.002, air * (1 - 0.97 * gone));
  rig.size("heart", glows * (1 + 0.03 * drift(time, seed, 5)), Math.max(0.002, glows * (1 + 0.3 * flares)), glows);
  const blown = act === "scuttle" ? clamp(speed.ahead * 0.06, 0.3) : act === "snap" ? 0.5 * Math.sin(Math.PI * smooth(0, 0.3, t)) : 0;
  for (const [n, { bone, a }] of TONGUES.entries()) {
    const own = seed + n * 2.3;
    const thin = Math.max(0.002, air * (1 - 0.95 * gone) * (1 + 0.05 * drift(time, own + 1, 4)));
    rig.size(bone, thin, Math.max(0.002, air * (1 + flares + 0.1 * drift(time, own, 3.2)) * (1 - 0.95 * gone)), thin);
    rig.turn(bone, -blown + 0.12 * drift(time, own + 5, 2.1), 0, 0.13 * drift(time, own + 3, 1.7) + 0.1 * Math.sin(a));
  }

  if (act === "scuttle") crawl(rig, moment, 1, 0.085, ({ foot }) => foot);
  else for (const limb of LIMBS) {
    // Knees point up from the floor; those of a leg in the air point where the dish says up is.
    const up = new Vector3(Math.sin(limb.a) * 0.55, 1, Math.cos(limb.a) * 0.55);
    const free = freeOf(act, t, limb.i);
    if (free > 0) up.lerp(up.clone().transformDirection(rig.world("body")).multiplyScalar(up.length()), free);
    bend(rig, limb, footOf(rig, act, t, time, seed, limb), up);
  }
}
