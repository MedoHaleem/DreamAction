import { FORMALIN } from "../../../src/levels/foes/formalin";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { JARS, legs, plant, type Stand, timing } from "./formalin-rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { SIDES, TURN } from "./terror-kit";

/** How the Formalin-Totem moves. The base leads, each jar follows the one below it a little later, then the murk in them, and last whoever floats in it. */

type Keys = readonly (readonly [second: number, value: number])[];
/** What an act does to the base (up, forwards, aside), how far each storey nods (`nods`, the base first) and tips to its left (`tips`). */
interface Score { up?: Keys; on?: Keys; side?: Keys; nods?: readonly Keys[]; tips?: readonly Keys[]; spin?: Keys }
const { tune } = timing;
const [WARN, OVER] = [tune.windup, tune.lunge];
const SCORES: Readonly<Record<string, Score>> = {
  // Sinks and bows over its flame, then rears up as high as its legs are long, its neck laid back.
  windup: {
    up: [[0, 0], [0.32, -0.24], [0.44, -0.25], [0.7, 0.26], [WARN, 0.29]], on: [[0, 0], [0.34, -0.05], [0.7, -0.08], [WARN, -0.1]],
    nods: [[[0, 0], [0.3, 0.04], [0.68, -0.03], [WARN, -0.035]], [[0, 0], [0.33, 0.07], [0.45, 0.06], [0.72, -0.06], [WARN, -0.07]], [[0, 0], [0.37, 0.1], [0.48, 0.09], [0.76, -0.08], [WARN, -0.1]], [[0, 0], [0.41, 0.15], [0.52, 0.13], [0.8, -0.13], [WARN, -0.15]]],
  },
  // A whip: the throw runs from the base to the neck, and back again past its rest.
  pour: {
    up: [[0, 0.29], [0.1, 0.03], [0.19, -0.13], [0.33, -0.05], [OVER, -0.07]], on: [[0, -0.1], [0.1, 0.09], [0.19, 0.18], [0.33, 0.11], [OVER, 0.085]],
    nods: [[[0, -0.035], [0.1, 0.11], [0.18, 0.15], [0.32, 0.03], [OVER, 0.035]], [[0, -0.07], [0.11, 0.12], [0.2, 0.15], [0.34, 0.0], [OVER, -0.01]], [[0, -0.1], [0.03, -0.11], [0.13, 0.17], [0.22, 0.24], [0.37, 0.02], [OVER, -0.02]], [[0, -0.15], [0.04, -0.17], [0.15, 0.24], [0.24, 0.35], [0.4, 0.05], [OVER, 0]]],
  },
  rest: {
    up: [[0, -0.07], [0.26, -0.11], [0.62, 0.025], [0.92, -0.008], [1.2, 0]], on: [[0, 0.085], [0.3, 0.05], [0.7, -0.02], [1.1, 0]],
    nods: [[[0, 0.035], [0.24, 0.05], [0.6, -0.025], [0.95, 0]], [[0, -0.01], [0.27, 0.05], [0.62, -0.035], [0.94, 0.012], [1.2, 0]], [[0, -0.02], [0.08, -0.03], [0.32, 0.07], [0.66, -0.05], [0.98, 0.018], [1.25, 0]], [[0, 0], [0.1, -0.07], [0.37, 0.11], [0.71, -0.07], [1.02, 0.025], [1.3, 0]]],
    tips: [[[0, 0], [0.3, 0.02], [0.7, -0.02], [1.1, 0]], [[0, 0], [0.36, 0.03], [0.76, -0.025], [1.15, 0]], [[0, 0], [0.42, 0.04], [0.8, -0.03], [1.2, 0]], [[0, 0], [0.48, 0.05], [0.86, -0.035], [1.25, 0]]],
  },
  flinch: { up: [[0, 0], [0.06, -0.03], [0.18, 0]], on: [[0, 0], [0.07, -0.035], [0.18, 0]], nods: [[[0, 0], [0.05, -0.03], [0.18, 0]], [[0, 0], [0.06, -0.035], [0.18, 0]], [[0, 0], [0.075, -0.045], [0.18, 0]], [[0, 0], [0.09, -0.055], [0.18, 0]]] },
  // Thrown back on its hind legs; the neck cracks forwards as the base is caught, and the pile sways itself upright.
  stagger: {
    up: [[0, 0], [0.12, 0.05], [0.3, -0.12], [0.55, 0.01], [0.8, 0]], on: [[0, 0], [0.16, -0.17], [0.36, -0.13], [0.8, 0]],
    nods: [[[0, 0], [0.13, -0.17], [0.36, 0.03], [0.58, -0.015], [0.8, 0]], [[0, 0], [0.16, -0.1], [0.4, 0.06], [0.62, -0.02], [0.8, 0]], [[0, 0], [0.04, 0.02], [0.2, -0.15], [0.45, 0.09], [0.66, -0.03], [0.8, 0]], [[0, 0], [0.05, 0.05], [0.25, -0.2], [0.5, 0.14], [0.7, -0.03], [0.8, 0]]],
    tips: [[[0, 0], [0.18, 0.07], [0.45, -0.04], [0.8, 0]], [[0, 0], [0.22, -0.08], [0.5, 0.05], [0.8, 0]], [[0, 0], [0.27, 0.09], [0.54, -0.05], [0.8, 0]], [[0, 0], [0.3, -0.07], [0.58, 0.05], [0.8, 0]]],
  },
  // Up through the floor with its legs shut like an umbrella; they open, it drops onto them and gives.
  rise: {
    up: [[0, -3.35], [0.3, -2.4], [0.72, 0.3], [0.82, 0.34], [1.02, -0.13], [1.18, 0.03], [1.3, 0]], spin: [[0, -2.6], [0.8, -0.12], [1.02, 0]],
    nods: [[[0, 0], [1.3, 0]], [[0, 0], [0.8, -0.03], [1.05, 0.05], [1.2, -0.01], [1.3, 0]], [[0, 0], [0.82, -0.04], [1.08, 0.07], [1.22, -0.015], [1.3, 0]], [[0, 0], [0.85, -0.06], [1.11, 0.09], [1.24, -0.02], [1.3, 0]]],
  },
  broken: {
    up: [[0, 0], [0.1, 0.07], [0.3, -0.12], [1.35, -0.09], [1.62, 0.02], [1.8, 0]], on: [[0, 0], [0.2, -0.05], [1.4, -0.03], [1.8, 0]],
    nods: [[[0, 0], [0.12, -0.05], [0.4, 0.02], [1.8, 0]], [[0, 0], [1.8, 0]], [[0, 0], [0.2, -0.06], [0.5, 0.03], [1.8, 0]], [[0, 0], [0.24, -0.09], [0.55, 0.04], [1.8, 0]]],
  },
  // Up on its toes once more, then it goes over like a felled chimney, the top last, and its legs close over it.
  death: {
    up: [[0, 0], [0.13, 0.08], [0.32, 0.03], [0.6, 0.06], [0.7, 0.17], [0.82, 0.13], [1.3, 0.13]], side: [[0, 0], [0.2, 0.05], [0.62, -0.42], [1.3, -0.46]], on: [[0, 0], [0.6, 0.06], [1.3, 0.06]],
    nods: [[[0, 0], [0.2, -0.05], [0.6, 0.02], [1.3, 0]], [[0, 0], [1.3, 0]], [[0, 0], [1.3, 0]], [[0, 0], [1.3, 0]]],
    tips: [[[0, 0], [0.16, -0.05], [0.36, 0.42], [0.61, 1.56], [0.7, 1.5], [0.82, 1.61], [1.3, 1.61]], [[0, 0], [0.2, -0.03], [0.5, -0.09], [0.64, 0.02], [0.74, 0]], [[0, 0], [0.22, -0.04], [0.52, -0.12], [0.67, 0.03], [0.78, 0]], [[0, 0], [0.24, -0.05], [0.54, -0.16], [0.7, 0.035], [0.82, 0]]],
  },
};
const read = (keys: Keys | undefined, t: number): number => (keys ? flow(keys, t) : 0);
/** Every few seconds all of them turn to him at once: from 0 to 1 and back, at uneven times. */
const heed = (time: number, seed: number): number => { const k = (time / 6.1 + seed * 0.37) % 1; return ease(0.6, 0.65, k) * (1 - ease(0.88, 0.95, k)); };

/** How far storey `n` (0 the base, 1 to 3 the jars) nods and tips by itself. */
function leans(n: number, { act, t, time, seed, trod, way, surge, turning, speed }: Moment): [nod: number, tip: number] {
  const score = SCORES[act];
  let [nod, tip] = [read(score?.nods?.[n], t), read(score?.tips?.[n], t)];
  const by = n * 0.42;
  if (act === "idle") {
    const share = [0.35, 0.5, 0.8, 1][n]!;
    nod += share * (0.03 * drift(time - by, seed + 1, 0.21) + 0.012 * Math.sin((time - by * 0.6) * 1.9 + seed));
    tip += share * (0.042 * drift(time - by, seed + 2, 0.17) + 0.012 * Math.sin((time - by) * 1.25 + seed));
  } else if (act === timing.gait) {
    const round = ((trod ?? way) / STRIDE) * TURN;
    // Each set of three feet tips it over to its own side; twice in a round it gives as they land.
    tip += [0.022, -0.02, -0.032, -0.04][n]! * Math.sin(round - by * 1.4);
    nod += [0.05, -0.012, 0.012, 0.02][n]! * Math.sign(speed.ahead || 1) + [0.01, 0.014, 0.018, 0.022][n]! * Math.sin(round * 2 - by * 1.8);
  } else if (act === "broken") {
    const boil = boils(t);
    nod += boil * [0.02, 0.035, 0.05, 0.06][n]! * Math.sin(t * 15.5 - n * 1.9);
    tip += boil * [0.03, 0.045, 0.065, 0.075][n]! * Math.sin(t * 12.3 - n * 2.3 + 0.6);
  }
  const give = [0.5, 0.25, 0.35, 0.45][n]!;
  return [nod + give * 0.016 * clip(surge?.ahead ?? 0, 9), tip - give * (0.016 * clip(surge?.left ?? 0, 9) - 0.03 * clip(turning ?? 0, 4))];
}
const clip = (value: number, most: number): number => Math.min(most, Math.max(-most, value));
const boils = (t: number): number => ease(0.02, 0.3, t) * (1 - ease(FORMALIN.broken - 0.55, FORMALIN.broken - 0.08, t));
const STRIDE = 0.91;

/** Where a foot is: on its place, on its way there, or shut under the belly (`shut`, 0 to 1). */
function footing(rig: Rig, leg: Stand, i: number, { act, t, time, seed, way, trod = way, speed }: Moment, deep: number, halts: number): Vec3 {
  const [x, , z] = leg.foot;
  let [out, up, shut] = [0, 0, 0];
  let [ax, az] = [0, 0];
  /** A step taken between two seconds: how far it has come, and its lift is added. */
  const steps = (from: number, to: number, high: number): number => {
    const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
    up += high * Math.sin(Math.PI * k) ** 2;
    return ease(0, 1, k);
  };
  const front = leg.foot[2] > 0.4;
  if (act === timing.gait) {
    const phase = trod / STRIDE + leg.phase;
    let k = phase - Math.floor(phase);
    // Stopped in the middle of a step, it still sets down the foot that is in the air; those on the floor stay there.
    if (k >= 0.5) k = Math.min(1 - 1e-6, k + (halts * tune.speed) / STRIDE);
    const fast = Math.hypot(speed.ahead, speed.left);
    const along = STRIDE * (k < 0.5 ? 0.25 - k : lerp(-0.25, 0.25, stride((k - 0.5) * 2).along));
    up = k < 0.5 ? 0 : 0.15 * stride((k - 0.5) * 2).up;
    [ax, az] = fast > 0.05 ? [(along * speed.left) / fast, (along * speed.ahead) / fast] : [0, along];
  } else if (act === "idle") {
    // One of the front feet taps on the floor, three times, as fingers do on a table.
    const k = (time / 4.7 + seed * 0.61) % 1;
    const turn = Math.floor(time / 4.7 + seed * 0.61) % 2;
    if (front && (leg.foot[0] > 0 ? 1 : 0) === turn) {
      const lifted = ease(0.05, 0.13, k) * (1 - ease(0.34, 0.4, k));
      up = lifted * (0.12 + 0.1 * Math.cos((k - 0.13) * TURN * 14.3));
      [ax, az] = [x * 0.05 * lifted, 0.07 * lifted];
    }
  } else if (act === "windup") out = -0.24 * steps(0.03 + 0.045 * i, 0.2 + 0.045 * i, 0.09);
  // The front feet are thrown forwards to catch it, the others stay.
  else if (act === "pour") { out = -0.24; if (front) az = 0.3 * steps(0.03, 0.17, 0.07); }
  else if (act === "rest") {
    const back = steps(0.42 + 0.07 * ((i * 5) % 6), 0.6 + 0.07 * ((i * 5) % 6), 0.1);
    [out, az] = [-0.24 * (1 - back), front ? 0.3 * (1 - back) : 0];
  } else if (act === "stagger") {
    const away = steps(0.02 + 0.03 * (i % 3), 0.2 + 0.03 * (i % 3), front ? 0.2 : 0.1) - steps(0.42 + 0.05 * (i % 3), 0.62 + 0.05 * (i % 3), 0.08);
    [az, out] = [-0.16 * away, 0.08 * away];
  } else if (act === "broken") {
    out = 0.12 * (ease(0.02, 0.2, t) - ease(1.45, 1.75, t));
    up = boils(t) * 0.11 * Math.max(0, Math.sin(t * 13 + i * 2.1)) ** 2;
  } else if (act === "rise") shut = 1 - ease(0.7 + 0.02 * i, 0.98 + 0.02 * i, t);
  // Those on the side it falls to buckle first; the others are pulled off the floor.
  else if (act === "death") { const from = (x > 0 ? 0.26 : 0.06) + 0.04 * (i % 3); shut = ease(from, from + 0.56, t); }
  const stands: Vec3 = [x * (1 + out) + ax, up, z * (1 + out) + az];
  if (shut <= 0) return stands;
  const far = act === "death" ? 0.34 + 0.05 * Math.sin(t * 19 + i * 2) * (1 - smooth(0.8, 1.25, t)) : 0.17;
  const under = rig.point("base", [x * far, act === "death" ? 0.02 : -0.5, z * far]);
  // Outwards first and then down, as an umbrella opens.
  const k = 1 - shut;
  const wide = act === "rise" ? 0.35 * Math.sin(Math.PI * k) : 0;
  return [lerp(under[0], stands[0], k) + x * wide, lerp(under[1], stands[1], k) + 0.12 * wide + (act === "rise" ? 0 : Math.min(0, deep)), lerp(under[2], stands[2], k) + z * wide];
}

export function pose(rig: Rig, act: string, t: number, now: Moment): void {
  // While one act leads over into the next, the moment still names the next.
  const moment: Moment = { ...now, act, t };
  const { time, seed, way, trod = way } = moment;
  const jars = (moment.own as { jars: number } | undefined)?.jars ?? 0;
  const score = SCORES[act];
  const boil = act === "broken" ? boils(t) : 0;
  const goes = act === timing.gait;
  const round = (trod / STRIDE) * TURN;
  const lift = act === "windup" ? ease(0.46, 0.76, t) : act === "pour" ? 1 - ease(0.06, 0.3, t) : 0;
  const breath = Math.sin(time * 1.7 + seed);
  const deep = read(score?.up, t);
  rig.move("base",
    read(score?.side, t) + (act === "idle" ? 0.028 * drift(time, seed + 2, 0.17) : 0) + (goes ? 0.02 * Math.sin(round) : 0) + 0.022 * boil * Math.sin(t * 17),
    deep + (act === "idle" ? 0.018 * breath + 0.018 * drift(time, seed + 5, 0.24) : 0) + (goes ? 0.018 * Math.cos(round * 2 + 0.5) - 0.015 : 0) + 0.04 * boil * Math.sin(t * 19) ** 2,
    read(score?.on, t) + (act === "idle" ? 0.02 * drift(time, seed + 1, 0.21) : 0));
  const first = leans(0, moment);
  rig.turn("base", first[0], read(score?.spin, t) + (act === "idle" ? 0.05 * drift(time, seed + 7, 0.13) : 0) + 0.1 * clip(moment.turning ?? 0, 4) * 0.3, first[1]);
  for (const n of JARS) {
    const [nod, tip] = leans(n + 1, moment);
    rig.turn(`col${n}`, nod, act === "idle" ? 0.06 * drift(time - 0.3 * n, seed + 8 + n, 0.12) : 0.05 * boil * Math.sin(t * 11 + n * 2), tip);
    if (n) rig.move(`col${n}`, 0, 0.006 * lift + 0.014 * boil * Math.sin(t * 14.5 + n * 1.7) ** 2, 0);
  }
  float(rig, moment, lift, boil);

  // The flame is drawn out as it rears up, ducks before that and whenever it is shaken, and goes out at the end.
  const flares = 0.09 * drift(time, seed, 2.6) + 0.05 * drift(time, seed + 3, 5.1);
  const ducks = act === "windup" ? flow([[0, 0], [0.32, 1], [0.46, 0.9], [0.66, 0]], t) : act === "stagger" ? flow([[0, 0], [0.14, 0.8], [0.5, 0]], t) : 0;
  const big = 1 + 0.38 * lift - 0.3 * ducks + 0.42 * boil * (0.85 + 0.15 * Math.sin(t * 21)) + (act === "rise" ? -0.6 * (1 - ease(0.6, 1, t)) : 0);
  const lives = act === "death" ? Math.max(1e-3, 1 - ease(0.5, 0.95, t)) : 1;
  rig.size("flame", (0.55 + 0.45 * big - 0.4 * flares) * lives, (big + flares) * lives, (0.55 + 0.45 * big - 0.4 * flares) * lives);
  const whole = (s: number): [number, number] => leansAll(3, { ...moment, t: s }, 1);
  const [nod, tip] = [0, 1].map((k) => swing((s) => whole(s)[k]!, t, { hz: 2.4, damp: 0.3 })) as [number, number];
  rig.turn("flame", -0.5 * nod - (goes ? 0.16 : 0), 0.2 * drift(time, seed + 4, 0.6), -0.5 * tip + 0.06 * drift(time, seed + 6, 1.1));
  rig.turn("flametip", -0.6 * nod - (goes ? 0.22 : 0) + 0.16 * drift(time, seed + 9, 1.7), 0, -0.6 * tip + 0.2 * drift(time, seed + 11, 1.9)).size("flametip", 1 - 0.1 * flares, 1 + 1.6 * flares, 1 - 0.1 * flares);

  // What is broken stays broken: the topmost first.
  for (const [bone, there] of [["full2", jars < 1], ["full1", jars < 2], ["shard2", jars >= 1], ["shard1", jars >= 2]] as const) rig.size(bone, there ? 1 : 1e-3);
  const popped = act === "broken" ? ease(0.16, 0.36, t) * (1 - ease(1.3, 1.62, t)) : 0;
  rig.move("cork", 0.03 * popped * Math.sin(t * 9), 0.03 * lift + popped * (0.26 + 0.07 * Math.sin(t * 13)), 0.03 * popped * Math.cos(t * 7.5)).turn("cork", popped * 0.5 * Math.sin(t * 8), popped * 1.2 * Math.sin(t * 3), popped * 0.6 * Math.sin(t * 7));
  // The ampoules swell out of the upper collar and fill, and are gone as it throws.
  const filled = act === "windup" ? ease(0.2, 0.62, t) : act === "pour" ? 1 - ease(FORMALIN.pours - 0.012, FORMALIN.pours + 0.05, t) : 0;
  for (const s of SIDES) rig.size(`ampoule${s}`, Math.max(1e-3, filled * (0.75 + 0.25 * (act === "windup" ? ease(0.4, 0.76, t) : 1)))).turn(`ampoule${s}`, act === "windup" ? -0.3 * lift : -0.3 + 0.7 * ease(0, FORMALIN.pours, t), 0, -s * 0.22 * lift);
  legs.forEach((leg, i) => plant(rig, leg, footing(rig, leg, i, moment, deep, goes && now.act !== act ? (now.since ?? now.t) : 0)));
}

/** How far the storeys up to `n` nod and tip all together: that is what the murk in the topmost of them feels. */
function leansAll(n: number, moment: Moment, _: number): [number, number] {
  let [nod, tip] = [0, 0];
  for (let i = 0; i <= n; i++) { const [a, b] = leans(i, moment); nod += a; tip += b; }
  return [nod, tip];
}
/** The murk stays level while its jar tips, comes late, runs up the other side and swings itself out. What floats in it is later still. */
function float(rig: Rig, moment: Moment, lift: number, boil: number): void {
  const { act, t, time, seed } = moment;
  const goes = act === timing.gait;
  const round = ((moment.trod ?? moment.way) / STRIDE) * TURN;
  const looks = Math.max(act === "idle" ? heed(time, seed) : 0, lift);
  const wild = act === "windup" ? flow([[0, 0], [0.16, 1], [0.46, 0.9], [0.66, 0]], t) : boil;
  for (const n of JARS) {
    const [most, hz] = [[0.05, 0.06, 0.24][n]!, [1.75, 1.6, 1.4][n]!];
    // Time and the way it has gone run back together with the second of the act.
    const then = (s: number): [number, number] => leansAll(n + 1, goes || act === "idle" ? { ...moment, t: s, time: time + s - t, trod: (moment.trod ?? moment.way) + (s - t) * Math.hypot(moment.speed.ahead, moment.speed.left) } : { ...moment, t: s }, n);
    const [nod, tip] = [0, 1].map((k) => swing((s) => then(s)[k]!, t, { hz, damp: 0.15 })) as [number, number];
    const soft = (x: number): number => most * Math.tanh(x / most);
    // As it walks, every second step throws the murk against the glass.
    const rough = (goes ? 0.5 * most * Math.sin(round * 0.5 - n) : 0) + (n === 2 ? 0.05 : 0.02) * drift(time, seed + n, 0.4) + 0.08 * (boil + 0.5 * wild) * Math.sin(t * 13 + n * 2);
    const [x, z] = [soft(-1.25 * nod - 0.02 * clip(moment.surge?.ahead ?? 0, 9) + rough), soft(-1.25 * tip + 0.02 * clip(moment.surge?.left ?? 0, 9) + (goes ? 0.4 * most * Math.sin(round * 0.5 - n - 1.3) : 0) + (n === 2 ? 0.07 : 0.02) * drift(time, seed + n + 4, 0.36))];
    rig.turn(`tide${n}`, x, 0, z).size(`tide${n}`, 1 / Math.cos(z), 1, 1 / Math.cos(x));

    const [lagNod, lagTip] = [0, 1].map((k) => swing((s) => then(s)[k]!, t, { hz: 0.75 + 0.1 * n, damp: 0.3 })) as [number, number];
    const calm = (1 - looks) * (1 - wild);
    const own = seed + n * 2.7;
    const hangs = n === 0 ? 0.35 : 1;
    rig.move(`shape${n}`, hangs * (0.035 * calm * drift(time, own, 0.16) + 0.022 * wild * Math.sin(t * 19 + n * 2) + 0.12 * lagTip), n ? 0.034 * calm * drift(time, own + 1, 0.21) + (goes ? 0.014 * Math.sin(round * 2 - n) : 0) + 0.02 * wild * Math.sin(t * 16 + n) + 0.02 * looks : 0, hangs * (0.09 * looks - 0.14 * lagNod));
    rig.turn(`shape${n}`, -0.8 * hangs * lagNod + 0.16 * hangs * (calm * drift(time, own + 2, 0.14) + 1.2 * wild * Math.sin(t * 17 + n)), [0.34, 1, 1.5][n]! * calm * drift(time, own + 3, 0.13) + 0.35 * hangs * wild * Math.sin(t * 14 + n * 3), -0.8 * hangs * lagTip + 0.14 * hangs * (goes ? Math.sin(round - 1.2 * n) : 0) + hangs * (0.34 * calm * drift(time, own + 4, 0.15) + 0.25 * wild * Math.sin(t * 18 + n * 4)));
    if (n) rig.turn(`tail${n}`, 0.14 * drift(time, own + 5, 0.3), 0.3 * calm * drift(time, own + 6, 0.24) + 0.5 * wild * Math.sin(t * 16 + 1), 0.22 * Math.sin(time * 1.3 + own) * calm + 0.4 * wild * Math.sin(t * 19 - 1) - 0.2 * looks);
    for (const s of SIDES) {
      if (n === 0) {
        // They sway, feel their way towards the flame, and shrink from it when it leaps up.
        rig.turn(`limb0${s}`, 0.16 * drift(time, own + s, 0.23) - 0.5 * lagNod, 0, s * (0.07 * drift(time, own + 7, 0.2) + 0.2 * lift - 0.05 * looks) - 0.5 * lagTip + 0.2 * wild * Math.sin(t * 17 + s));
        rig.turn(`tip0${s}`, 0.3 * drift(time - 0.5, own + s, 0.23) - 0.5 * lagNod, 0, s * (-0.12 + 0.26 * drift(time, own + s * 2 + 9, 0.31) + 0.4 * lift) + 0.35 * wild * Math.sin(t * 17 + s - 1));
      } else if (n === 1) rig.turn(`limb1${s}`, 0.5 * calm + 0.25 * drift(time, own + s * 3, 0.27) * calm - 0.35 * looks + 0.5 * wild * Math.sin(t * 18 + s), 0.3 * drift(time, own + s * 5, 0.2) * calm, s * 0.2 * looks);
    }
    // Bubbles: up in front of the wall, and back down while they are nothing.
    const races = act === "broken" ? 2 * ease(0, FORMALIN.broken, t) : 0;
    for (const i of [0, 1]) {
      const k = (time * 0.13 + races + i * 0.5 + n * 0.31 + seed * 0.21) % 1;
      const high = [0.24, 0.24, 0.14][n]!;
      const up = k < 0.66 ? k / 0.66 : 1 - ease(0.66, 1, k);
      const there = k < 0.66 ? Math.sin(Math.PI * (k / 0.66)) ** 0.7 * (0.75 + 0.9 * boil) : 1e-3;
      rig.move(`bubbles${n}${i}`, 0.02 * Math.sin(k * 21 + i), lerp(-high, high, up), 0.02 * Math.cos(k * 17 + n)).turn(`bubbles${n}${i}`, 0, k * 2 + i * 2, 0).size(`bubbles${n}${i}`, Math.max(1e-3, there));
    }
  }
}
