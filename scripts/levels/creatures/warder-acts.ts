import { WARDER, warder } from "../../../src/levels/foes/warder";
import type { Moment } from "../../arena/creatures/rig";
import { SIDES, type Timing } from "./terror-kit";
import { blowOf, STAND } from "./warder-blows";
import { between, CUT, hand, type Joint, type Picture, picture, PICTURE, plus, type Shot, shown, snap, stays } from "./warder-pictures";

/** How the Night-Nurse stands and walks, picture by picture; what she does to him is in `warder-blows`. Turns: +x nods forward (an arm goes back), +y to her left, +z lifts her left side. */

export const timing: Timing = { tune: warder.tune, gait: "walk", strike: "cleave", gather: 0.45, hits: WARDER.cuts, broken: WARDER.broken, round: 0.9 };

// ---------- Idle ----------

/** Shakes the quicksilver down and holds the glass before her upside-down eyes, as nurses do. */
const READS: readonly Shot[] = [
  [0, STAND],
  [0.01, plus(STAND, { chest: [0.02, 0.06, 0.02], "arm-1": [-0.25, 0, -0.18], "fore-1": [-1.1, 0, 0], "hand-1": [-0.25, 0, 0] })],
  [0.3, plus(STAND, { chest: [0.05, 0.03, 0.03], "arm-1": [-0.05, 0, -0.22], "fore-1": [-0.55, 0, 0], "hand-1": [0.65, 0, 0] })],
  [0.45, plus(STAND, { chest: [0.0, 0.07, 0.02], "arm-1": [-0.3, 0, -0.2], "fore-1": [-1.15, 0, 0], "hand-1": [-0.35, 0, 0] })],
  [0.6, plus(STAND, { chest: [0.06, 0.02, 0.03], "arm-1": [0, 0, -0.22], "fore-1": [-0.5, 0, 0], "hand-1": [0.7, 0, 0] })],
  [0.9, plus(STAND, { chest: [0.08, 0.22, 0.03], neck: [0.05, -0.18, 0.1], nape: [0.06, -0.12, 0], head: [0, 0, -0.16], "arm-1": [-0.8, 0.12, -0.12], "fore-1": [-1.4, 0, 0], "hand-1": [0.5, 0, 0] })],
  [1.35, plus(STAND, { chest: [0.1, 0.24, 0.03], neck: [0.12, -0.2, 0.14], nape: [0.12, -0.14, 0], head: [0, 0, 0.32], "arm-1": [-0.82, 0.12, -0.12], "fore-1": [-1.4, 0, 0], "hand-1": [0.62, 0, 0] })],
  [2.1, plus(STAND, { chest: [0.03, 0.08, 0.01], "arm-1": [-0.3, 0.1, -0.08], "fore-1": [-0.7, 0, 0], "hand-1": [0.3, 0, 0] })],
  [2.25, STAND],
];
/** Hears something: the head goes over in clicks, and the free hand opens. */
const HEARS: readonly Shot[] = [
  [0, STAND],
  [0.01, plus(STAND, { nape: [0, 0.12, 0.1], head: [0, 0, 0.35], hand1: [-0.3, 0, 0] })],
  [0.15, plus(STAND, { neck: [0, 0.12, 0.05], nape: [0, 0.2, 0.16], head: [0, 0, 0.7], hand1: [-0.45, 0, 0.1], fore1: [-0.2, 0, 0] })],
  [0.9, plus(STAND, { neck: [0, 0.14, 0.05], nape: [0, 0.24, 0.16], head: [0, 0, 0.95], hand1: [0.15, 0, 0.1], fore1: [-0.35, 0, 0] })],
  [1.35, plus(STAND, { head: [0, 0, 0.3], fore1: [-0.15, 0, 0] })],
  [1.5, STAND],
];
/** What the puppeteer cannot keep out of any picture: nothing stands quite where it stood in the last one. */
const boil = (time: number, seed: number, on: Picture, much = 1): Picture => {
  const n = Math.floor(time / PICTURE + 1e-6) + seed * 31;
  const by = (of: number): number => 0.011 * much * hand(n, of);
  return plus(on, { chest: [by(1), by(2), by(3)], neck: [by(4), 0, by(5)], head: [0, by(6), 2 * by(7)], arm1: [by(8), 0, by(9)], fore1: [2 * by(10)], hand1: [3 * by(11), 0, 2 * by(12)], "arm-1": [by(13), 0, by(14)], "hand-1": [by(15)] });
};
function idle({ time, seed }: Moment): Picture {
  const round = PICTURE * 37;
  const at = time + seed * 2.3;
  const n = Math.floor(at / round);
  const since = at - n * round - PICTURE * Math.floor((hand(n, seed) + 1) * 8);
  const habit = shown(hand(n, seed + 5) > -0.1 ? READS : HEARS, since);
  const of = (what: number, pictures: number): number => stays(time, seed * 7 + what, pictures);
  // She breathes in four pictures and out in six.
  const p = time / (PICTURE * 10) + seed * 0.37;
  const air = Math.sin(Math.PI * 2 * (Math.floor((p - Math.floor(p)) * 10) / 10));
  const [weight, looks] = [of(1, 17), of(2, 9)];
  return boil(time, seed, plus(habit, {
    hips: [0.045 * weight, 0.004 * air - 0.012 * Math.abs(weight), 0.02 * of(3, 13), 0, 0.05 * looks, 0.05 * weight], chest: [-0.026 * air + 0.04 * of(4, 11), 0.08 * looks, -0.08 * weight],
    neck: [0.02 * air, 0.1 * looks, 0.08 * of(5, 7)], nape: [0.07 * of(6, 5), 0.14 * of(7, 8), 0.06 * of(8, 12)], head: [0, 0.05 * of(9, 4), 0.2 * of(10, 6)],
    arm1: [0.09 * of(11, 14), 0, 0.03 * air], fore1: [-0.12 + 0.2 * of(12, 6)], hand1: [0.28 * of(13, 3), 0, 0.12 * of(14, 5)], "arm-1": [0.04 * of(15, 16), 0, -0.02 * air], "hand-1": [0.07 * of(16, 10)],
  }));
}

// ---------- Gait ----------

/** Metres in which each foot is set down once: four pictures, at her speed 0.15 s each. A foot falls every 0.3 s. */
export const ROUND = 2.34;
/** She has come down on her right foot, and stands on it as the other passes. The two on the left are the same the other way round, but for the glass. */
const HEAVY = picture({ hips: [-0.03, -0.185, 0.02, 0.13, 0.2, 0.02], chest: [0.16, -0.3, -0.05], neck: [0.03, 0.12, 0.05], nape: [0.1, 0.06, 0], head: [0, 0, 0.1], arm1: [-0.5, 0, 0.06], fore1: [-0.62, 0, 0], hand1: [0.1, 0, 0], "arm-1": [0.42, 0, -0.1], "fore-1": [-0.3, 0, 0], "hand-1": [-0.02, 0, 0] });
const PASSES = picture({ hips: [-0.055, -0.158, 0, 0.09, 0.02, -0.075], chest: [0.1, -0.06, 0.09], neck: [-0.05, 0.03, -0.07], nape: [-0.06, 0, -0.04], head: [0, 0, -0.06], arm1: [-0.08, 0, 0.09], fore1: [-0.5, 0, 0], hand1: [-0.2, 0, 0], "arm-1": [0.12, 0, -0.08], "fore-1": [-0.42, 0, 0], "hand-1": [0.12, 0, 0] });
const HEAVY_LEFT = picture({ hips: [0.03, -0.185, 0.02, 0.13, -0.2, -0.02], chest: [0.16, 0.3, 0.05], neck: [0.03, -0.12, -0.03], nape: [0.1, -0.06, 0], head: [0, 0, -0.08], arm1: [0.44, 0, 0.08], fore1: [-0.16, 0, 0], hand1: [0.25, 0, 0], "arm-1": [-0.3, 0, -0.08], "fore-1": [-0.52, 0, 0], "hand-1": [0.3, 0, 0] });
const PASSES_LEFT = picture({ hips: [0.055, -0.158, 0, 0.09, -0.02, 0.075], chest: [0.1, 0.06, -0.09], neck: [-0.05, -0.03, 0.09], nape: [-0.06, 0, 0.05], head: [0, 0, 0.08], arm1: [0.1, 0, 0.09], fore1: [-0.36, 0, 0], hand1: [0.0, 0, 0], "arm-1": [0, 0, -0.1], "fore-1": [-0.44, 0, 0], "hand-1": [0.16, 0, 0] });
const GAIT = [HEAVY, PASSES, HEAVY_LEFT, PASSES_LEFT] as const;
/** Where a foot is while it is in the air, as shares of half a step before her, and metres up. */
const [FOLDED, THROWN] = [[0.4, 0.15], [0.92, 0.09]] as const;

function walk({ way, trod = way, speed, time, seed }: Moment): Picture {
  const fast = Math.hypot(speed.ahead, speed.left);
  const p = (trod / ROUND) * 4;
  const n = Math.floor(p);
  // However slowly she goes, each picture is there after three frames.
  const cut = Math.min(0.9, Math.max(0.12, (CUT * Math.max(fast, 0.6) * 4) / ROUND));
  const k = snap((p - n) / cut);
  const which = ((n % 4) + 4) % 4;
  const made = plus(boil(time, seed, between(GAIT[(which + 3) % 4]!, GAIT[which]!, k), 2), { nape: [0, 0.05 * stays(time, seed + 21, 5), 0], hand1: [0.2 * stays(time, seed + 22, 3)] });
  const [ahead, left] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const feet: Partial<Record<Joint, readonly number[]>> = {};
  for (const s of SIDES) {
    const phase = p / 4 + (s > 0 ? 0.5 : 0);
    const at = phase - Math.floor(phase);
    // A foot that stands stays where it is on the floor; one in the air goes with her, from picture to picture.
    const stood = 4 * (0.25 - at);
    const [from, to, share] = at < 0.25 ? [[THROWN[0], THROWN[1]], [stood, 0], k] : at < 0.5 ? [[stood, 0], [stood, 0], 1] : at < 0.75 ? [[-1, 0], FOLDED, k] : [FOLDED, THROWN, k];
    const [along, up] = [from[0]! + (to[0]! - from[0]!) * share, from[1]! + (to[1]! - from[1]!) * share];
    feet[`foot${s}`] = [-s * 0.07 + (along * left * ROUND) / 4, Math.max(0, up), 0.02 + (along * ahead * ROUND) / 4];
  }
  return plus(made, feet);
}
/** How she stands at this moment of an act, but for her cloth. */
export function pictureOf(act: string, t: number, moment: Moment): Picture {
  if (act === "walk") return walk(moment);
  const blow = blowOf(act, t);
  return !blow ? idle(moment) : act === "rest" || act === "stagger" ? boil(moment.time, moment.seed, blow) : blow;
}
