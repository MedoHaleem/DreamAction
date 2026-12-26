import { STITCHER, stitcher } from "../../../src/levels/foes/stitcher";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig } from "../../arena/creatures/rig";
import { drift, ease, flow, swing } from "./motion";
import { type Drag, hangs, heading, open, pace, plant, roomOf, STANDS, STRIDE, thrown, whirl } from "./stitcher-limbs";
import { FOOT, SHUT, SPREAD } from "./stitcher-shears";
import { SIDES, type Timing, TURN } from "./terror-kit";

/** How the Shadow-Stitcher moves, set by eye: hips first, the dummy a moment later, thread and tape last. */

export const timing: Timing = { tune: stitcher.tune, gait: "stalk", strike: "snip", gather: 0.45, hits: 0.12, broken: STITCHER.broken, round: STRIDE / stitcher.tune.speed };
type Keys = readonly (readonly [number, number])[];

/** One moment of it. Hips and dummy: metres and turns away from how they are modelled. By side: where a point stands, outwards, up and ahead, and how far its blade is open. */
interface Stance {
  hips: [number, number, number];
  tips: [number, number, number];
  bust: [number, number, number];
  feet: Record<number, [number, number, number]>;
  jaws: Record<number, number>;
  drag: Drag;
  /** How far the shears are thrown forward, and how far they whirl level with the floor. */
  kick: number;
  down: number;
  turned: number;
  /** How far the crossed threads are drawn, 1 whole; and how long their loose ends are. */
  cross: number;
  ends: number;
  /** The pins: up, wide, and out of the cushion. */
  pins: [number, number, number];
}
const LOW = -0.045;
/** Where its left point stands as modelled; the right one is as far to the other side, and behind. */
const [OUT, , AHEAD] = FOOT(1);
const stands = (): Stance => ({ hips: [0, LOW, 0], tips: [0, 0, 0], bust: [0, 0, 0], feet: { [-1]: [0, 0, 0], 1: [0, 0, 0] }, jaws: { [-1]: 0, 1: 0 }, drag: () => [0, 0], kick: 0, down: 0, turned: 0, cross: 1, ends: 0, pins: [1, 1, 0] });
/** Thread and tape follow a movement of the body and swing on after it. */
const trails = (keys: Keys, t: number, sideways: Keys = [[0, 0]], hz = 1.5): Drag => (link) => [swing((x) => flow(keys, x), t - link * 0.045, { hz, damp: 0.22 }), swing((x) => flow(sideways, x), t - link * 0.045, { hz, damp: 0.22 })];

type Act = (t: number, p: Stance, moment: Moment) => void;
const ACTS: Record<string, Act> = {
  /** It breathes, shifts its weight from one point to the other, listens, and cuts a thread that is not there: now left, now right. */
  idle(t, p, { time, seed }) {
    const round = Math.floor(t / 2.6);
    const own = t - round * 2.6;
    const s = Math.sin((round + 1) * 2.4 + seed * 5.3) > 0 ? 1 : -1;
    const much = 0.75 + 0.25 * Math.sin(round * 1.7 + seed);
    const weight = drift(time, seed, 0.16);
    const breath = Math.sin(time * 2.1 + seed * 1.7);
    const looks = (late: number): number => s * much * flow([[0.35, 0], [0.86, 1.06], [1.02, 1], [1.62, 0.96], [2.35, 0]], own - late);
    p.hips = [0.03 * weight, LOW + 0.006 * breath - 0.012 * weight * weight, 0.012 * drift(time, seed + 2, 0.21)];
    p.tips = [0.02 * drift(time, seed + 1, 0.23), 0.16 * looks(0.1), 0.05 * weight];
    p.bust = [0.02 * breath + 0.03 * drift(time, seed + 4, 0.19), 0.3 * looks(0), -0.06 * weight + 0.09 * looks(0.05)];
    p.jaws[s] = flow([[0.8, 0], [1.38, 0.42], [1.5, SHUT], [1.72, SHUT + 0.03], [2.45, 0]], own);
    p.jaws[-s] = 0.03 * drift(time, seed + 6, 0.3);
    p.drag = (link) => [0.05 * drift(time - link * 0.16, seed + 3, 0.4), 0.07 * drift(time - link * 0.16, seed + 5, 0.36) - 0.1 * looks(0.2 + 0.09 * link)];
    p.pins[0] = 1 + 0.03 * breath;
  },
  /** A run on two points. The shears snip in the air at every step. */
  stalk(_, p, moment) {
    const { way, trod = way, turning = 0, surge, time, seed } = moment;
    const phase = trod / STRIDE;
    const [left, ahead] = heading(moment);
    /** Once for every round and twice, highest as its left point is half through its stand. */
    const once = (late = 0): number => Math.cos((phase - STANDS / 2 - late) * TURN);
    const twice = (late = 0): number => Math.cos((phase - STANDS / 2 - late) * 2 * TURN);
    const [push, side] = [Math.max(-1, Math.min(1, (surge?.ahead ?? 0) / 14)), Math.max(-1, Math.min(1, (surge?.left ?? 0) / 14))];
    const bank = Math.max(-1, Math.min(1, turning / 5));
    const uneven = 0.12 * drift(time, seed, 0.5);
    p.hips = [0.025 * once(), -0.135 - 0.032 * twice() * (1 + uneven), 0.02 + 0.05 * push];
    const lean = 0.2 + 0.05 * uneven;
    p.tips = [lean * ahead + 0.2 * push + 0.03 * twice(0.06), -0.15 * Math.cos(phase * TURN) + 0.06 * bank, 0.05 * once() - lean * left - 0.1 * side - 0.13 * bank];
    p.bust = [0.05 + 0.055 * twice(0.12) + 0.08 * push, 0.25 * Math.cos((phase - 0.05) * TURN) + 0.12 * bank, -0.08 * once(0.07) - 0.06 * bank + 0.03 * uneven];
    for (const s of SIDES) {
      const { along, up, air } = pace(phase + (s > 0 ? 0 : 0.5));
      p.feet[s] = [-0.13 + s * along * left, (s > 0 ? 0.25 : 0.22) * up, along * ahead - s * AHEAD];
      p.jaws[s] = flow([[0, -0.36], [0.5, 0.44], [1, -0.36]], air);
    }
    p.drag = (link) => [0.5 * ahead + 0.12 * push + 0.1 * twice(0.2 + 0.07 * link), -0.35 * left + 0.16 * once(0.15 + 0.07 * link)];
  },
  /** It comes up like a needle through cloth: turning, shears shut, bent over. In the air they spring open, it lands on its points, and the dummy straightens last. */
  rise(t, p) {
    const deep = flow([[0, -2.45], [0.08, -2.34], [0.5, -0.28], [0.64, 0.17], [0.82, -0.19], [0.97, -0.02], [1.1, LOW]], t);
    const turned = -4.4 * (1 - ease(0, 0.7, t));
    p.hips = [0, deep, 0];
    p.tips = [flow([[0, 0.1], [0.5, 0.05], [0.64, -0.12], [0.83, 0.2], [1, -0.02], [1.1, 0]], t), turned, 0.1 * Math.sin(t * 9) * (1 - ease(0.5, 0.95, t))];
    p.bust = [flow([[0, 0.75], [0.42, 0.62], [0.66, 0.85], [0.88, 0.42], [1.02, -0.05], [1.1, 0]], t), 0, 0.22 * (1 - ease(0.55, 1, t))];
    const out = ease(0.52, 0.74, t);
    for (const s of SIDES) {
      const up = flow([[0, -2.45], [0.08, -2.34], [0.5, -0.24], [0.63, 0.24], [0.755, 0]], t);
      const [x, z] = [lerp(0.15, OUT, out) * s, lerp(0.02, AHEAD, out) * s];
      const [cos, sin] = [Math.cos(turned), Math.sin(turned)];
      p.feet[s] = [s * (x * cos + z * sin) - OUT, up, z * cos - x * sin - s * AHEAD];
      p.jaws[s] = flow([[0, SHUT], [0.53, SHUT], [0.68, 0.66], [0.8, SHUT * 0.8], [1.02, 0.04], [1.1, 0]], t - (s > 0 ? 0 : 0.03));
    }
    p.drag = trails([[0, 0.25], [0.5, 0.3], [0.66, -0.35], [0.85, 0]], t, [[0, 0.5], [0.5, 0.4], [0.7, 0]]);
  },
  /** It sinks and drags its points across one another over the floor; then it shoots up onto tiptoe, all four blades wide. */
  windup(t, p, { time }) {
    p.hips = [0, flow([[0, LOW], [0.06, LOW + 0.015], [0.32, -0.37], [0.42, -0.355], [0.57, 0.062], [0.64, 0.028], [0.72, 0.036]], t), flow([[0, 0], [0.33, -0.09], [0.43, -0.09], [0.58, 0.02], [0.72, -0.02]], t)];
    const trembles = 0.012 * ease(0.56, 0.66, t) * Math.sin(time * 47);
    p.tips = [flow([[0, 0], [0.33, 0.27], [0.43, 0.29], [0.57, -0.2], [0.65, -0.12], [0.72, -0.14]], t), 0, 0];
    p.bust = [flow([[0, 0], [0.1, -0.06], [0.37, 0.4], [0.46, 0.42], [0.62, -0.02], [0.72, 0.16]], t) + trembles, 0, 0];
    for (const s of SIDES) {
      p.feet[s] = [flow([[0, 0], [0.03, 0], [0.32, -0.52], [0.44, -0.54], [0.57, -0.1], [0.64, -0.13], [0.72, -0.12]], t), flow([[0.05, 0], [0.31, 0.04], [0.48, 0.075], [0.63, 0]], t), s * flow([[0, 0], [0.3, 0.02], [0.45, 0.02], [0.58, -0.1]], t)];
      p.jaws[s] = flow([[0, 0], [0.24, SHUT], [0.41, SHUT], [0.62, SPREAD * 1.02], [0.72, SPREAD]], t - (s > 0 ? 0 : 0.012)) + trembles;
    }
    p.drag = trails([[0, 0], [0.2, -0.2], [0.42, 0.05], [0.52, 0.4], [0.62, 0]], t, [[0, 0]], 1.9);
    p.pins = [flow([[0, 1], [0.36, 0.86], [0.44, 0.88], [0.58, 1.5], [0.72, 1.42]], t), flow([[0, 1], [0.4, 1.05], [0.58, 1.24], [0.72, 1.2]], t), 0];
  },
  /** Both shears fly forward off the floor and cut twice. Then it comes down on them, one point ahead of the other. */
  snip(t, p) {
    p.kick = ease(0, 0.125, t) * (1 - ease(0.24, 0.41, t));
    p.hips = [0, flow([[0, 0.036], [0.11, 0.25], [0.2, 0.27], [0.32, 0.03], [0.42, -0.2]], t), flow([[0, -0.02], [0.12, 0.05], [0.28, 0.06], [0.42, 0.1]], t)];
    p.tips = [flow([[0, -0.14], [0.11, -0.45], [0.24, -0.4], [0.42, 0.33]], t), 0, 0];
    p.bust = [flow([[0, 0.16], [0.05, 0.12], [0.135, 0.52], [0.2, 0.36], [0.28, 0.56], [0.42, 0.34]], t), 0, 0];
    for (const s of SIDES) {
      p.feet[s] = [lerp(-0.12, 0.02, ease(0.1, 0.36, t)), 0.2 * (1 - ease(0.27, 0.42, t)) * ease(0, 0.12, t), lerp(-s * 0.1, 0.22 + s * 0.09, ease(0.1, 0.36, t))];
      p.jaws[s] = flow([[0, SPREAD], [0.12, SHUT], [0.135, SHUT], [0.2, 0.55], [0.27, SHUT], [0.42, SHUT]], t);
    }
    p.drag = trails([[0, 0], [0.08, 1], [0.27, 0.8], [0.42, -0.45]], t, [[0, 0]], 2.4);
    p.pins = [flow([[0, 1.42], [0.14, 1.2], [0.42, 1]], t), flow([[0, 1.2], [0.2, 1]], t), 0];
  },
  /** Its weight runs on over the points, it hangs there bent, then takes them back under itself one after the other. */
  rest(t, p) {
    p.hips = [0, flow([[0, -0.2], [0.13, -0.31], [0.4, -0.215], [0.7, -0.1], [0.92, -0.02], [1.05, -0.055], [1.15, LOW]], t), flow([[0, 0.1], [0.16, 0.17], [0.45, 0.1], [0.9, 0]], t)];
    p.tips = [flow([[0, 0.33], [0.16, 0.45], [0.42, 0.3], [0.78, 0.05], [0.98, -0.04], [1.15, 0]], t), 0, 0.05 * Math.sin(Math.PI * ease(0.3, 0.95, t) * 2)];
    p.bust = [flow([[0, 0.34], [0.22, 0.52], [0.5, 0.36], [0.86, 0.02], [1.03, -0.06], [1.15, 0]], t), 0, -0.05 * Math.sin(Math.PI * ease(0.36, 1.02, t) * 2)];
    for (const s of SIDES) {
      const k = s > 0 ? ease(0.34, 0.66, t) : ease(0.6, 0.9, t);
      p.feet[s] = [0.02 * (1 - k), 0.09 * Math.sin(Math.PI * k) ** 2, lerp(0.22 + s * 0.09, 0, k)];
      p.jaws[s] = flow([[0, SHUT], [0.45, SHUT], [0.8, 0.14], [1.05, -0.02], [1.15, 0]], t - (s > 0 ? 0 : 0.07));
    }
    p.drag = trails([[-0.4, 0.8], [-0.1, 0.6], [0.02, -0.5], [0.2, 0]], t, [[0, 0]], 1.4);
  },
  flinch(t, p, { seed }) {
    const hit = flow([[0, 0], [0.06, 1], [0.17, 0]], t);
    p.hips = [0, LOW - 0.02 * hit, -0.035 * hit];
    p.tips = [-0.05 * hit, 0, 0];
    p.bust = [-0.12 * hit, 0.12 * hit * Math.sign(Math.sin(seed * 9.1)), 0];
    for (const s of SIDES) p.jaws[s] = 0.14 * hit;
    p.drag = trails([[0, 0], [0.05, -0.3], [0.14, 0]], t);
  },
  /** Struck back over its points; it catches itself with a step behind it, blades chattering. */
  stagger(t, p) {
    const back = flow([[0, 0], [0.11, 0.85], [0.2, 1], [0.42, 0.5], [0.7, 0]], t);
    p.hips = [0, LOW - flow([[0, 0], [0.24, 0.1], [0.45, 0.05], [0.7, 0]], t), -0.17 * back];
    p.tips = [flow([[0, 0], [0.13, -0.32], [0.32, -0.15], [0.52, 0.08], [0.7, 0]], t), 0.14 * back, 0];
    p.bust = [flow([[0, 0], [0.17, -0.38], [0.4, 0.14], [0.56, 0.05], [0.7, 0]], t), -0.1 * back, 0.07 * back];
    const step = flow([[0, 0], [0.04, 0], [0.24, 1], [0.44, 1], [0.66, 0]], t);
    p.feet[-1] = [0.05 * step, 0.07 * (Math.sin(Math.PI * ease(0.04, 0.24, t)) ** 2 + Math.sin(Math.PI * ease(0.44, 0.66, t)) ** 2), -0.27 * step];
    for (const s of SIDES) p.jaws[s] = 0.42 * Math.sin(t * 15 + (s > 0 ? 0 : 0.8)) ** 2 * ease(0, 0.1, t) * (1 - ease(0.35, 0.68, t));
    p.drag = trails([[0, 0], [0.1, -0.6], [0.3, 0.1], [0.5, 0]], t);
    p.pins[0] = 1 + 0.2 * back;
  },
  /** Its threads have snapped: the dummy folds over like an empty coat, and the shears whirl under it on their own. At the end it winds itself up again. */
  broken(t, p) {
    const last = timing.broken;
    p.down = ease(-0.02, 0.4, t) * (1 - ease(last - 0.52, last - 0.04, t));
    p.turned = 3 * TURN * ease(-0.1, last - 0.1, t);
    const up = ease(last - 0.55, last - 0.06, t);
    const wobble = p.down * Math.sin(p.turned * 2);
    p.hips = [0.02 * wobble, flow([[0, LOW], [0.06, LOW + 0.03], [0.34, -0.6], [0.48, -0.54], [0.62, -0.57], [last - 0.5, -0.56], [last - 0.12, 0], [last, LOW]], t) + 0.015 * wobble, -0.05 * p.down];
    p.tips = [flow([[0, 0], [0.08, -0.12], [0.36, 0.34], [0.5, 0.2], [0.66, 0.26], [last - 0.5, 0.24], [last - 0.14, -0.05], [last, 0]], t), 0.16 * p.down * Math.sin(p.turned), 0.05 * p.down * Math.cos(p.turned * 2)];
    p.bust = [flow([[0, 0], [0.1, -0.18], [0.42, 1.52], [0.56, 1.2], [0.72, 1.36], [0.9, 1.3], [last - 0.46, 1.3], [last - 0.08, -0.05], [last, 0]], t), 0.1 * p.down * Math.sin(p.turned - 0.7), 0.12 * p.down * Math.cos(p.turned * 2 - 0.9)];
    for (const s of SIDES) p.jaws[s] = p.down * (0.35 + 0.3 * Math.sin(p.turned * 1.5 + s)) + SHUT * 0.8 * Math.sin(Math.PI * up);
    p.cross = 1 - ease(0, 0.06, t) + ease(last - 0.36, last - 0.16, t);
    p.ends = ease(0, 0.05, t) * (1 - ease(last - 0.42, last - 0.2, t));
    const spread = trails([[0, 0], [0.08, -0.7], [0.3, 0.2], [0.5, 0]], t, [[0, 0], [0.3, 0.2], [0.5, 0]], 1.2);
    p.drag = (link) => { const [b, l] = spread(link); return [b + 0.22 * p.down * Math.cos(p.turned - link * 0.5), l + 0.22 * p.down * Math.sin(p.turned - link * 0.5)]; };
  },
  /** One last bristling; then nothing holds it. The points slide apart, one ahead, one behind, it sits down hard, the pins spring out, and it leans over. */
  death(t, p) {
    const slides = flow([[0.06, 0], [0.3, 0.42], [0.46, 1], [0.6, 1.04], [0.75, 1]], t);
    p.hips = [0, flow([[0, LOW], [0.08, 0], [0.3, -0.34], [0.47, -0.8], [0.57, -0.74], [0.68, -0.785], [0.95, -0.72], [1.15, -0.7]], t), -0.05 * slides];
    p.tips = [flow([[0, 0], [0.1, -0.1], [0.34, 0.12], [0.5, 0.16], [0.7, 0.02], [1.15, -0.1]], t), 0.25 * slides, flow([[0.5, 0], [0.98, 0.42], [1.15, 0.44]], t)];
    p.bust = [flow([[0, 0], [0.1, -0.22], [0.4, -0.1], [0.56, 0.62], [0.74, 0.3], [1, 0.5], [1.15, 0.52]], t), -0.2 * slides, flow([[0.5, 0], [0.7, 0.12], [1.06, 0.6], [1.15, 0.62]], t)];
    for (const s of SIDES) {
      p.feet[s] = [-0.05 * slides, 0, s * 0.62 * slides];
      p.jaws[s] = flow([[0, 0], [0.1, 0.4], [0.5, 0.75], [0.62, 0.56], [0.9, 0.68 + s * 0.3]], t);
    }
    p.cross = 1 - ease(0.05, 0.11, t);
    p.ends = 1 - p.cross;
    p.pins = [flow([[0, 1], [0.09, 1.4], [0.42, 1.15], [0.55, 1.5]], t), flow([[0, 1], [0.09, 1.2], [0.45, 1.1], [0.9, 2.2]], t), flow([[0.45, 0], [0.72, 0.62], [0.85, 0.66], [1.15, 0.2]], t)];
    p.drag = trails([[0, 0], [0.1, -0.5], [0.4, 0.2], [0.6, 0]], t);
  },
};

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const p = stands();
  (ACTS[act] ?? ACTS["idle"]!)(t, p, moment);
  rig.move("hips", ...p.hips).turn("hips", ...p.tips).turn("bust", ...p.bust);
  rig.size("pins", p.pins[1], p.pins[0], p.pins[1]).move("pins", 0, p.pins[2], 0);
  for (const s of SIDES) plant(rig, s, p.feet[s] as Vec3);
  thrown(rig, p.kick);
  whirl(rig, p.turned, p.down);
  const floor = act !== "rise" || t > 0.6;
  for (const s of SIDES) open(rig, s, p.jaws[s]!, floor);
  rig.size("cord", Math.max(0.001, p.cross));
  const [pitch, roll] = [p.tips[0], p.tips[2]];
  const [bent, tipped] = [pitch + p.bust[0], roll + p.bust[2]];
  const buried = act === "rise" && t < 0.6;
  for (const [name, at, long] of [["loop", [0.065, 0.9, 0.06], 0.44], ["loose", [0.113, 0.9, -0.05], 0.68], ["tape", [-0.24, 0.9, 0.15], 0.3]] as const) hangs(rig, name, pitch, roll, p.drag, buried ? 1 : roomOf(rig, "hips", at, long));
  for (const s of SIDES) {
    // Those on its shoulders are thinner and swing further; they keep clear of its sides.
    const wide: Drag = (link) => { const [b, l] = p.drag(link); return [b * 1.25, l * 1.2 + s * 0.06]; };
    hangs(rig, `stray${s}`, bent, tipped, wide, buried ? 1 : roomOf(rig, "bust", [s * 0.336, 1.7, 0.02], 0.42));
    hangs(rig, `ends${s}`, bent, tipped, wide);
    rig.size(`ends${s}.0`, Math.max(0.001, p.ends));
  }
}
