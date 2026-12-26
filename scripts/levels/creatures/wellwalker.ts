import { Euler, Quaternion, Vector3 } from "three";
import { WELL, wellwalker } from "../../../src/levels/foes/wellwalker";
import { type Creature, type Moment, type Part, smooth, through } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { drift, ease } from "./motion";
import { actsOf, lightOf, SIDES, type Timing, TURN } from "./terror-kit";
import { stanceOf } from "./wellwalker-acts";
import { arm, lantern, ropes } from "./wellwalker-arm";
import { effectsOf } from "./wellwalker-effects";
import { bones, HIGH, HOOK, spinOf, STONES, stoneAt, WRIST } from "./wellwalker-rig";
import { coil, drag, feels, going, type Lash, reachOut, ROUND, whip } from "./wellwalker-ropes";
import { collar, dice } from "./wellwalker-stone";

/** The Well-Crawler: the collar of a well on wet ropes, and out of its shaft an arm that holds a lantern over the dark. */

const GAIT = "slide";
const timing: Timing = { tune: wellwalker.tune, gait: GAIT, strike: "lash", gather: 0.55, hits: WELL.lashes, broken: WELL.broken, round: ROUND / 2 / wellwalker.tune.speed, death: 1.3 };

/** What one haul does to the collar, by the metres it has gone: lifted soon, let fall late; `drop` is the moment it comes down. */
interface Haul { up: number; along: number; nose: number; side: number; drop: number }
function haulAt(trod: number, goes: number): Haul {
  const two = trod / (ROUND / 2);
  const u = two - Math.floor(two);
  const skew = u + 0.11 * Math.sin(TURN * u);
  const lift = 0.5 - 0.5 * Math.cos(TURN * skew);
  const fell = ((u + 0.18) % 1) / 0.4;
  return {
    up: goes * 0.07 * lift, along: goes * 0.085 * Math.sin(TURN * skew - 1.1), nose: goes * -0.06 * Math.sin(TURN * skew - 0.35), side: goes * 0.036 * Math.sin((trod / ROUND) * TURN - 0.4),
    drop: fell < 1 ? goes * Math.sin(Math.PI * fell) ** 2 * (1 - 0.4 * fell) : 0,
  };
}
/** How far the lantern is behind, haul after haul. */
const plumb = (trod: number): number => 0.17 * Math.sin((trod / ROUND) * 2 * TURN - 2.3) + 0.05 * Math.sin((trod / ROUND) * TURN - 0.8);
/** 0, and now and then for two seconds 1. */
const listens = (time: number, seed: number): number => {
  const k = (time / 7.7 + seed * 0.31) % 1;
  return ease(0.5, 0.58, k) * (1 - ease(0.76, 0.87, k));
};
/** How far its ropes are still out on their way. One that is stopped short leaves them where they had gripped, and draws them in as soon as it has time. */
const outOf = (act: string, t: number, { before }: Moment, i: number): number =>
  act === GAIT ? 1 : before?.act !== GAIT || act === "death" || act === "rise" ? 0 : act === "flinch" ? 1 : 1 - ease(0.02 + 0.025 * i, 0.34 + 0.03 * i, t);

export { loose } from "./wellwalker-rig";
export const finish: Finish = { crease: (bone) => (/^(stone|course|well)/.test(bone) ? 44 : bone === "lantern" ? 40 : 75), melt: 0, hollow: 0.62, around: 0.3, wear: 0.34, grain: 0.12, ground: 0.24, rim: 0.18 };
export const effects = effectsOf(timing);
export const creature: Creature = {
  name: "wellwalker", height: HIGH, shadow: 1.35, bones, acts: actsOf(timing),
  // Warning, blow and rest are one movement, and go on from one another without a seam.
  blend: (act, before) => (act === "lash" || (act === "rest" && before === "lash") ? 0.03 : act === "flinch" ? 0.08 : /^(stagger|broken|death)$/.test(act) ? 0.12 : act === "windup" ? 0.2 : 0.3),
  parts() {
    const list: Part[] = [];
    collar(list);
    ropes(list);
    arm(list);
    lantern(list);
    return list;
  },
  pose(rig, act, t, moment) {
    const { time, seed, way, trod = way, turning = 0, surge = { ahead: 0, left: 0 } } = moment;
    const does = stanceOf(act, t, moment);
    const [calm, goes] = [act === "idle" ? 1 : 0, act === GAIT ? 1 : 0];
    const [gx, gz] = going(moment);
    // Two hauls in a round: heaved up on its ropes, dragged forward, and dropped again.
    const round = (trod / ROUND) * TURN;
    const haul = haulAt(trod, goes);
    // Every so often it holds its breath and lets the lantern down, as if something had stirred below.
    const looks = calm * listens(time, seed);
    const lean = Math.max(-0.05, Math.min(0.05, 0.007 * surge.ahead));
    const nods = does.nose + haul.nose * gz + lean + 0.013 * calm * drift(time, seed, 0.21) + 0.035 * looks;
    const tips = does.side + haul.side - haul.nose * gx - 0.02 * turning - 0.006 * surge.left + 0.012 * calm * drift(time, seed + 4, 0.17);
    // Whichever way it tips, it stands on that edge.
    rig.move("well", haul.along * gx, does.up + haul.up + 1.16 * Math.sqrt(nods * nods + tips * tips + 1e-4), does.z + haul.along * gz);
    rig.turn("well", nods, 0.05 * goes * Math.sin(round - 0.5) + 0.02 * calm * drift(time, seed + 8, 0.13), tips);

    // Its courses are loose: each comes round a little after the one below, stone on stone.
    const grinds = (lag: number): number => 0.055 * goes * Math.sin(round - lag) - 0.03 * turning * lag + 0.02 * calm * drift(time - lag * 0.4, seed + 2, 0.15);
    rig.turn("course0", 0, -0.35 * (grinds(0) + does.twist));
    rig.turn("course1", 0, 0.35 * (grinds(0.7) + does.twist));
    rig.move("rim", 0, 0.005 * calm * Math.sin(time * 2.2 + seed * 1.7) - does.crumbles, 0).turn("rim", 0, grinds(1.4) + does.twist);
    const axis = new Vector3();
    for (let i = 0; i < STONES; i++) {
      const a = stoneAt(i);
      // A breath goes round the rim, stone after stone; on the way they jump as it comes down, one a little after another.
      const wave = Math.max(0, Math.sin(time * 1.1 + seed - a)) ** 3 * (1 + 1.2 * looks);
      const jump = 0.017 * wave * calm + haulAt(trod - 0.07 - 0.12 * dice(i, 71), goes).drop * (0.02 + 0.03 * dice(i, 72));
      const [out, up, over] = does.stone(i);
      rig.move(`stone${i}`, Math.sin(a) * out, up + jump + does.crumbles, Math.cos(a) * out);
      rig.turns[rig.at(`stone${i}`)]!.setFromAxisAngle(axis.set(Math.cos(a), 0, -Math.sin(a)), 1.6 * jump - over);
    }

    drag(rig, (trail, i, at) => {
      const end = reachOut(trail, at, moment, outOf(act, t, moment, i));
      const [felt, [out, up, bunch, under], far] = [calm ? feels(i, time, seed) : [0, 0, 0], does.end(i), Math.hypot(at[0], at[2])];
      return { ...end, to: [end.to[0] + felt[0]! + (at[0] / far) * out, end.to[1] + up + felt[1]!, end.to[2] + felt[2]! + (at[2] / far) * out], bunch: (end.bunch ?? 0) + bunch, under };
    });
    for (const s of SIDES) {
      const lash = does.lash(s);
      // Their ends feel about in front of the stones; on the way they are thrown up and swing after every haul.
      const free = (i: number): number => Math.max(0, i - 3) / 3;
      const sways = (i: number): number => free(i) * (calm * 0.3 * drift(time - i * 0.17, seed + s * 3, 0.34) + 0.2 * goes * Math.sin(round - 0.9 - i * 0.35) - 0.12 * turning * s);
      const lifts = (i: number): number => free(i) * free(i) * (calm * 0.34 * (0.5 + 0.5 * drift(time - i * 0.2, seed + s * 7, 0.27)) + 0.42 * goes * (0.5 - 0.5 * Math.cos(round * 2 - 1 - i * 0.4)));
      whip(rig, s, lash === coil(s) ? ({ ...lash, heading: lash.heading.map((h, i) => h + sways(i)), up: lash.up.map((u, i) => u + lifts(i)) } satisfies Lash) : lash);
    }

    // The arm: whatever it does, the lantern hangs over the middle. It is the last to follow each haul, and searches slowly from side to side.
    const after = haulAt(trod - 0.16, goes);
    const hook = [
      HOOK[0] + does.hook[0] + calm * 0.05 * drift(time, seed + 5, 0.23) + after.along * gx * 0.6 - 0.05 * turning,
      HOOK[1] - 0.03 + (act === "rise" ? does.up : 0.5 * does.up) + does.hook[1] - 0.2 * looks + 0.012 * calm * Math.sin(time * 2.2 + seed * 1.7 - 0.6) + 0.5 * after.up,
      HOOK[2] + does.hook[2] + 0.5 * does.z + after.along * gz * 0.6 + 0.04 * calm * drift(time, seed + 6, 0.19) - 1.5 * lean,
    ] as const;
    rig.reach("arm", "fore", WRIST, [hook[0] + WRIST[0] - HOOK[0], hook[1] + WRIST[1] - HOOK[1], hook[2] + WRIST[2] - HOOK[2]], [2.2, 1.6 + does.up, -1.6]);
    const wrist = new Euler(does.wrist + 0.1 * looks + 1.2 * after.nose, 0.12 * calm * drift(time, seed + 9, 0.2), -0.5 * after.side);
    rig.turns[rig.at("fist")]!.copy(spinOf(rig, "fore").invert().multiply(new Quaternion().setFromEuler(wrist)));
    // The lantern hangs in its hand like a plumb: it lags behind what the hand does, swings past and comes to rest.
    const hang = new Quaternion().setFromEuler(new Euler(
      does.hang[0] + goes * plumb(trod) * gz + 0.06 * calm * drift(time, seed + 11, 0.55) + 0.03 * surge.ahead, 0,
      does.hang[1] - goes * plumb(trod) * gx + 0.045 * calm * drift(time, seed + 12, 0.5) + 0.07 * goes * Math.sin(round - 1.4) - 0.06 * turning));
    rig.turns[rig.at("lantern")]!.copy(spinOf(rig, "fist").invert().multiply(hang));
  },
  glow(act, t, { time, seed }) {
    const full = lightOf(timing, act, t);
    // Its flame draws up and ducks, never twice alike.
    const light = { ...full, weak: full.weak * (1 + 0.09 * drift(time, seed, 2.6) + 0.05 * drift(time, seed + 3, 6)) };
    // It has fallen in before it burns away.
    if (act === "death") return { ...light, weak: 0.95 * (1 - smooth(0.5, 1, t)), gone: smooth(0.5, timing.death!, t) };
    // Broken, it still burns, in fits, in the mouth of the shaft: there he has to hit it.
    return act === "broken" ? { ...light, weak: through([[0, 2.3], [0.12, 2.3], [0.42, 1.25], [2, 1.35], [WELL.broken, 1]], t) * (0.86 + 0.14 * Math.sin(t * 27) * Math.sin(t * 11)) } : light;
  },
};
