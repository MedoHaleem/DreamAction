import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { GLEAMS } from "./confessor-box";
import { crawl } from "./confessor-gait";
import { FINGERS, WITHIN } from "./confessor-rig";
import { drift, ease, flow, late, swing } from "./motion";
import { type Beats, beatsOf, type Timing, TURN } from "./terror-kit";

/** How the Whisper-Grille moves: the box first, for it is heavy; the lamp, the crest and the rags after it; and last whoever sits within. */

const unit = ([x, y, z]: Vec3): Vector3 => new Vector3(x, y, z).normalize();
/** The axis about which each finger closes, as it is bent already in the pose it was modelled in. */
const HINGES = WITHIN.map(({ fingers }) => fingers.map(([a, b, c, d]) => {
  const by = (p: Vec3, q: Vec3): Vector3 => new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  return by(a, b).cross(by(b, c)).add(by(b, c).cross(by(c, d))).normalize();
}));
/** Metres between two prints of the same hand. */
export const STRIDE = 1.46;
const FORWARD = unit([0, 0, 1]);

/** What the hands do: clasp the light, open away from it, hang slack; `drum` says how far a finger is lifted. */
interface Hands { clasp: number; open: (finger: number) => number; slack: number; shake: number; drum: (hand: number, finger: number) => number }
function hands(rig: Rig, { clasp, open, slack, shake, drum }: Hands): void {
  WITHIN.forEach(({ side: s }, h) => {
    const wide = open(1.5);
    // The right hand turns up and away from the light; the left one folds over it first, and is flung out to its own side.
    if (s < 0) rig.move(`palm${s}`, -0.015 * wide + 0.05 * clasp, 0.02 * wide + 0.045 * clasp - 0.03 * slack, 0.02 * clasp + 0.02 * wide).turn(`palm${s}`, 0.5 * slack, 0.35 * clasp - 0.25 * wide, 1.15 * wide - 0.18 * clasp - 0.5 * slack);
    else rig.move(`palm${s}`, 0.1 * wide - 0.045 * clasp, 0.05 * clasp - 0.03 * slack, 0.03 * clasp + 0.02 * wide).turn(`palm${s}`, 0.6 * slack, -1.15 * clasp + 0.1 * wide, 0.12 * clasp + 0.1 * wide - 0.75 * slack);
    for (const i of FINGERS) {
      const [mine, lifts] = [open(i), drum(h, i)];
      const curl = 0.42 * clasp - 0.42 * mine + 0.55 * slack - 0.75 * lifts;
      const hinge = HINGES[h]![i]!;
      const fan = (1.5 - i) * (0.17 * mine - 0.05 * clasp) + shake * Math.sin(i * 2.3 + h);
      rig.turns[rig.at(`finger${s}${i}`)]!.setFromAxisAngle(hinge, curl).premultiply(new Quaternion().setFromAxisAngle(FORWARD, s * fan));
      rig.turns[rig.at(`middle${s}${i}`)]!.setFromAxisAngle(hinge, 0.5 * clasp - 0.4 * mine + 0.35 * slack + 0.4 * lifts);
      rig.turns[rig.at(`tip${s}${i}`)]!.setFromAxisAngle(hinge, 0.3 * clasp - 0.3 * mine + 0.2 * slack + 0.3 * lifts);
    }
    rig.turn(`thumb${s}`, 0, -0.3 * clasp * s, s * (0.35 * clasp - 0.4 * wide + 0.3 * slack));
  });
}

/** Where wood and weight want curves of their own: it catches as it sinks, falls on its face and bounces, and gets up in two heaves. */
function curvesOf({ hits, broken }: Timing, act: string, t: number, b: Beats): Beats {
  // A shot knocks it back in a moment; it has not come forward again when the next act begins, and leads over from there.
  if (act === "flinch") return { ...b, hurt: flow([[0, 0], [0.07, 1], [0.2, 0.6]], t) };
  if (act === "windup") return { ...b, gather: flow([[0, 0], [0.2, 0.42], [0.29, 0.47], [0.45, 1], [0.58, 0.96], [0.76, 0]], t) };
  if (act === "penance") return { ...b, held: flow([[0, 1], [hits * 0.4, 0.8], [hits + 0.05, 0]], t), blow: flow([[0, 0], [hits, 1], [hits + 0.07, 1.14], [hits + 0.2, 0.92], [hits + 0.32, 1]], t) };
  if (act === "broken") return { ...b, down: flow([[0, 0], [0.2, 1.05], [0.3, 0.92], [0.44, 1], [broken - 0.52, 1], [broken - 0.3, 0.55], [broken - 0.2, 0.6], [broken, 0]], t) };
  if (act === "death") return { ...b, fall: flow([[0, 0], [0.12, -0.16], [0.4, 1], [0.49, 0.9], [0.6, 1]], t) };
  return b;
}

export const poseOf = (timing: Timing, high: number) => (rig: Rig, act: string, t: number, moment: Moment): void => {
  const { time, seed, way, turning = 0, surge } = moment;
  const beats = (at: number): Beats => curvesOf(timing, act, at, beatsOf(timing, act, at, moment));
  const b = beats(t);
  // Out of the floor its hands come first and take hold; on them it draws up the box, and the feet follow last.
  const rises = act === "rise";
  const deep = rises ? -(high + 0.15) * (1 - flow([[0, 0], [0.42, 0.52], [0.6, 0.6], [0.98, 1.03], [1.2, 1]], t)) : 0;
  const feet = rises ? -(high + 0.15) * (1 - ease(0.35, 0.95, t)) : 0;
  const round = (way / STRIDE) * TURN;
  const { goes } = b;
  const [lean, tips] = [Math.max(-0.12, Math.min(0.12, (surge?.ahead ?? 0) * 0.014)), Math.max(-0.12, Math.min(0.12, turning * 0.04))];
  const spent = act === "rest" ? flow([[0, 0], [0.3, 1], [0.5, 0.88], [0.72, 1], [0.92, 0.8], [1.4, 0]], t) : 0;
  const strikes = b.blow * (1 - spent);
  // It leans to one side and listens, now and then, and shifts its weight between its hands all the while.
  const still = act === "idle" ? 1 : 0;
  const listens = still * smooth(0.25, 0.75, Math.abs(drift(time, seed, 0.11))) * Math.sign(drift(time, seed, 0.11));
  const sways = still * drift(time, seed + 1, 0.21);

  // How far down, forward and nodding the box is at a second of this act: what hangs on it asks for seconds gone by.
  const heave = (at: number): number => { const c = beats(at); return -0.2 * c.gather - 0.3 * c.down + 0.07 * c.held - 0.09 * c.blow - 0.06 * c.hurt - 0.1 * c.reel; };
  const nods = (at: number): number => { const c = beats(at); return 0.17 * c.gather - 0.21 * c.held + 0.07 * c.blow - 0.2 * c.hurt - 0.26 * c.reel + 0.3 * c.down; };
  const sink = heave(t) * (1 - 0.4 * spent) - 0.1 * spent - 0.34 * b.fall;
  rig.move("box", 0.035 * goes * Math.sin(round) + 0.03 * sways, deep + 0.012 * b.breath + goes * (0.03 * Math.sin(round * 2 + 0.6) - 0.03) + sink, 0.05 * b.gather - 0.1 * b.held + 0.09 * strikes - 0.13 * b.hurt - 0.13 * b.reel + 0.04 * b.down);
  rig.turn("box", 0.012 * b.breath + nods(t) + 0.09 * spent + 0.05 * goes + lean + 0.035 * goes * Math.sin(round * 2 + 1.5) + 0.16 * b.fall - (rises ? 0.3 * smooth(1.15, 0.5, t) : 0),
    0.07 * goes * Math.sin(round + 0.4) + 0.07 * listens + tips, 0.075 * goes * Math.sin(round) + 0.1 * listens + 0.02 * sways + 0.12 * b.hurt + 0.2 * b.reel + 0.07 * b.down + 0.28 * b.fall - tips * 0.8);
  // What hangs on it comes after.
  const [lag, tug] = [swing(nods, t, { hz: 1.5, damp: 0.22 }) - nods(t), swing(heave, t, { hz: 2.2, damp: 0.25 }) - heave(t)];
  const bared = act === timing.strike ? 1 : Math.max(b.held, strikes);
  rig.turn("lamp", 0.9 * lag + 0.05 * Math.sin(time * 1.5 + seed) - 0.06 * goes * Math.sin(round * 2 - 0.5), 0, (0.05 * Math.sin(time * 1.1 + seed) - 0.07 * goes * Math.sin(round - 0.9)) * (1 - bared)).move("lamp", 0, 0.12 * tug, 0.05 * bared);
  rig.turn("crest", 0.12 * lag, 0, 0.03 * b.down).move("crest", 0, 0.05 * tug, 0);
  const low = Math.max(b.down, b.fall);
  rig.size("skirt", 1 + 0.1 * low, 1 - 0.6 * low - 0.35 * b.gather + 0.4 * Math.max(-0.2, Math.min(0.2, tug)), 1).turn("skirt", 0.6 * lag + 0.05 * goes * Math.sin(round * 2 - 1.2) + 0.03 * drift(time, seed, 0.4), 0, -0.05 * goes * Math.sin(round - 1));
  rig.size("wings", 1, 1 - 0.55 * low - 0.3 * b.gather, 1);
  const shines = act === "broken" && b.down > 0.01;
  const out = shines ? smooth(0, 0.12, b.down) : 0;
  rig.move("shine", 0, 0, GLEAMS.z * out).size("shine", 1 - 0.05 * out, 1 - 0.03 * out, 1).size("gleam", 1 + (1 / GLEAMS.x - 1) * out, 1, 1);

  const opens = (i: number): number => (act === "windup" ? 1.05 * ease(0.47 + i * 0.03, 0.7 + i * 0.03, t) : act === "rest" ? 1 - ease(0.35 + i * 0.09, 1 + i * 0.09, t) : 1.05 * bared + 0.35 * b.hurt + 0.6 * b.reel + (act === timing.strike ? 0.25 * swing((at) => (at < timing.hits ? 0 : 1), t, { hz: 4, damp: 0.3 }) * smooth(0.45, 0.2, t) : 0));
  const clasp = act === "windup" ? flow([[0, 0.12], [0.1, 0], [0.42, 1], [0.5, 1], [0.66, 0]], t) : 0.12 * (1 - bared) * (act === "rest" ? ease(1, 1.5, t) : 1);
  // Its habit: the fingers tap the bars one after another, a few times, and then wait for an answer.
  const taps = (h: number, i: number): number => {
    const beat = (time * (h ? 0.31 : 0.37) + seed * 0.37 + h * 0.5) % 1;
    const at = beat * (h ? 3.2 : 2.7) - i * 0.13;
    return (still + 0.6 * goes) * (at > 0 && at < 1.2 ? Math.sin((at % 0.6) / 0.6 * Math.PI) ** 2 : 0);
  };
  const slack = Math.max(late((at) => beats(at).down, t, 0.08), 0.9 * b.fall);
  hands(rig, { clasp: clasp * (1 - slack), open: (i) => opens(i) * (1 - slack), slack, shake: 0.03 * bared * Math.sin(t * 43) + 0.02 * drift(time, seed + 4, 0.7), drum: taps });
  crawl(rig, moment, {
    goes, stride: STRIDE, lift: 0.15,
    shift({ side: s, fore }) {
      const spread = 0.1 * b.gather + 0.05 * strikes + 0.16 * b.down + 0.24 * b.fall;
      return {
        // In its stride it has them further under it than where it stands, the left foot out from under the box and behind the hand.
        at: [s * spread + (!fore && s > 0 ? 0.13 * goes : 0), fore ? 0 : feet, fore ? (s > 0 ? -0.22 : -0.17) * goes + 0.06 * b.gather + 0.1 * b.down + 0.15 * b.fall : -0.08 * b.down - 0.24 * goes],
        roll: fore ? -0.35 * b.gather - 0.5 * b.down - 0.6 * b.fall : 0.25 * b.gather,
      };
    },
  });
};

/** Its light: the lamp as in all of them, and the pale one that breaks out of every hole while it is broken. */
export const paleOf = (broken: number, t: number): number => flow([[0, 2.6], [0.12, 2.4], [0.5, 1], [1.1, 0.85], [broken - 0.4, 0.6], [broken - 0.08, 0]], t) * (0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 11));
