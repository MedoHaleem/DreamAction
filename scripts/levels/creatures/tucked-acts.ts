import { tucked } from "../../../src/levels/foes/tucked";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, lerp, type Moment, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, late, swing } from "./motion";
import { type Leg, mix, SIDES, step, TURN, turnBack } from "./terror-kit";

/**
 * How the Tucked-In moves. The iron leads; the sheet, whoever is in it and the cover hang on it, come late and swing on. Warning, blow
 * and rest are one movement on one clock, so that nothing begins anew where the rules go from one to the next.
 */
const { windup, lunge, rise, stagger, flinch } = tucked.tune;
/** Metres of one round of steps, and for how much of it a foot stands: the legs reach no further than half a metre along. */
const STRIDE = 1.3, STANDS = 0.4;
/** Where a foot is in a round of steps, `k` from 0 to 1: metres along beside its place, and up. On the floor it goes back exactly as fast as the bed goes on. */
function tread(k: number): [along: number, up: number] {
  if (k < STANDS) return [STRIDE * (STANDS / 2 - k), 0];
  const [x, m] = [(k - STANDS) / (1 - STANDS), 1 - 1 / STANDS];
  return [STRIDE * STANDS * (3 * x * x - 2 * x ** 3 + m * (2 * x ** 3 - 3 * x * x + x) - 0.5), 0.19 * Math.sin(Math.PI * x) ** 2 * (1.18 - 0.36 * x)];
}
type Keys = readonly (readonly [number, number])[];
type Lead = (t: number) => number;
/** Where the bedstead is: up, along, aside, and its three turns. */
interface Leads { up: Lead; on: Lead; side: Lead; nod: Lead; swerve: Lead; tip: Lead }
const still: Lead = () => 0;
const keyed = (keys: Keys): Lead => (t) => flow(keys, t);

// Seconds of the attack from the beginning of the warning: it lands on him at 0.92, comes down at 1.18, rests from 1.22 to 2.52.
const ATTACK: Leads = {
  up: keyed([[0, 0], [0.1, 0.012], [0.4, -0.235], [0.5, -0.225], [0.68, 0.07], [0.8, 0.09], [0.87, 0.13], [0.96, 0.06], [1.17, -0.27], [1.27, -0.3], [1.5, -0.25], [1.74, -0.265], [1.9, -0.1], [2.02, -0.13], [2.2, 0.03], [2.34, -0.012], [2.52, 0]]),
  // Thrown at him with all it has, it is stopped by its own feet: it lands in front of him and not in him.
  on: keyed([[0, 0], [0.42, -0.13], [0.5, -0.135], [0.68, -0.2], [0.8, -0.215], [0.95, 0.16], [1.18, -0.2], [1.3, -0.26], [1.72, -0.25], [1.92, -0.12], [2.08, -0.12], [2.3, 0.01], [2.52, 0]]),
  side: keyed([[0, 0], [1.6, 0], [1.82, 0.035], [2.06, -0.035], [2.35, 0.008], [2.52, 0]]),
  nod: keyed([[0, 0], [0.36, 0.13], [0.48, 0.12], [0.66, -0.52], [0.8, -0.57], [0.86, -0.46], [0.97, 0.17], [1.16, 0.2], [1.25, 0.27], [1.45, 0.19], [1.74, 0.2], [1.92, -0.06], [2.04, 0.02], [2.24, -0.04], [2.4, 0.008], [2.52, 0]]),
  swerve: keyed([[0, 0], [0.4, 0.05], [0.68, -0.03], [0.92, 0], [2.52, 0]]),
  tip: keyed([[0, 0], [0.38, -0.05], [0.64, 0.035], [0.8, 0.05], [0.98, -0.03], [1.24, 0.045], [1.7, 0.03], [1.86, 0.13], [2.06, -0.11], [2.26, 0.035], [2.52, 0]]),
};
/** Its tension gone, the frame leaps up; at every half second it comes down, now with its head, now with its foot. */
const BROKEN: Leads = {
  up: keyed([[0, 0], [0.11, 0.2], [0.27, 0.04], [0.36, 0.13], [0.5, -0.2], [0.72, 0.16], [0.98, -0.18], [1.2, 0.17], [1.49, -0.21], [1.68, -0.02], [1.84, -0.27], [1.98, -0.25], [2.14, 0.03], [2.3, 0]]),
  on: keyed([[0, 0], [0.12, -0.12], [0.5, 0.05], [0.75, -0.06], [1, 0.05], [1.5, -0.03], [2.3, 0]]),
  side: keyed([[0, 0], [0.3, 0.05], [0.75, -0.07], [1.25, 0.07], [1.7, -0.04], [2.3, 0]]),
  nod: keyed([[0, 0], [0.12, -0.3], [0.32, -0.2], [0.5, 0.27], [0.74, 0.33], [1, -0.16], [1.22, -0.36], [1.49, 0.26], [1.68, 0.1], [1.86, 0.16], [2, 0.12], [2.16, -0.06], [2.3, 0]]),
  swerve: keyed([[0, 0], [0.18, 0.1], [0.42, -0.2], [0.72, 0.22], [1, -0.16], [1.3, 0.2], [1.6, -0.1], [2, 0.02], [2.3, 0]]),
  tip: keyed([[0, 0], [0.14, -0.12], [0.48, 0.14], [0.76, -0.2], [0.99, 0.09], [1.24, 0.21], [1.5, -0.12], [1.85, 0.08], [2.1, -0.03], [2.3, 0]]),
};
const s = stagger, f = flinch, r = rise;
const REEL: Leads = {
  up: keyed([[0, 0], [s * 0.13, -0.15], [s * 0.3, -0.29], [s * 0.52, -0.2], [s * 0.72, -0.08], [s * 0.88, 0.015], [s, 0]]), on: keyed([[0, 0], [s * 0.16, -0.2], [s * 0.36, -0.25], [s * 0.75, -0.05], [s, 0]]),
  side: keyed([[0, 0], [s * 0.24, 0.07], [s * 0.6, -0.03], [s, 0]]), nod: keyed([[0, 0], [s * 0.15, -0.24], [s * 0.36, -0.1], [s * 0.52, 0.07], [s * 0.8, -0.02], [s, 0]]),
  swerve: keyed([[0, 0], [s * 0.2, 0.13], [s * 0.5, -0.06], [s, 0]]), tip: keyed([[0, 0], [s * 0.2, -0.17], [s * 0.45, 0.09], [s * 0.72, -0.03], [s, 0]]),
};
const WINCE: Leads = {
  up: keyed([[0, 0], [f * 0.45, -0.05], [f, 0]]), on: keyed([[0, 0], [f * 0.4, -0.055], [f, 0]]), side: still,
  nod: keyed([[0, 0], [f * 0.42, -0.06], [f, 0]]), swerve: keyed([[0, 0], [f * 0.4, 0.035], [f, 0]]), tip: keyed([[0, 0], [f * 0.45, -0.04], [f, 0]]),
};
/** Its legs come through the floor first and take hold; then it heaves the bed up between them. */
const RISE: Leads = {
  up: keyed([[0, -2.12], [r * 0.3, -1.0], [r * 0.4, -0.86], [r * 0.62, -0.36], [r * 0.7, -0.33], [r * 0.88, 0.07], [r, 0]]), on: still, side: keyed([[0, 0], [r * 0.5, 0.05], [r * 0.75, -0.03], [r, 0]]),
  nod: keyed([[0, -0.32], [r * 0.4, -0.3], [r * 0.66, 0.14], [r * 0.86, -0.07], [r, 0]]), swerve: still, tip: keyed([[0, 0.1], [r * 0.46, 0.16], [r * 0.7, -0.12], [r * 0.9, 0.03], [r, 0]]),
};
/** The front legs fold, the headboard strikes the floor, the rest falls after it; what was in the sheet is gone before the iron lies still. */
const DEATH: Leads = {
  up: keyed([[0, 0], [0.09, 0.05], [0.36, -0.36], [0.44, -0.33], [0.6, -0.55], [0.68, -0.53], [0.8, -0.56], [1.15, -0.57]]), on: keyed([[0, 0], [0.36, 0.12], [0.7, 0.06], [1.15, 0.06]]), side: still,
  nod: keyed([[0, 0], [0.09, -0.09], [0.36, 0.33], [0.45, 0.28], [0.62, -0.05], [0.72, 0.035], [0.84, 0]]), swerve: keyed([[0, 0], [0.6, 0.1], [1.15, 0.11]]), tip: keyed([[0, 0], [0.3, -0.07], [0.6, 0.1], [0.7, 0.05], [0.82, 0.075], [1.15, 0.07]]),
};

/** Standing and going, by the clock and the floor it has covered; both go on without a round. */
function goes(goesNow: number, t: number, { time, seed, way, trod = way, speed, turning = 0, surge }: Moment): Leads {
  const fast = goesNow * Math.hypot(speed.ahead, speed.left);
  const clock = (at: number): number => time + at - t;
  const round = (at: number): number => (((trod + fast * (at - t)) / STRIDE) % 1e4) * TURN;
  return {
    up: (at) => 0.012 * Math.sin(clock(at) * 2.1 + seed) + 0.012 * (1 - goesNow) * drift(clock(at), seed, 0.23) - goesNow * (0.065 - 0.014 * Math.sin(round(at) * 2 + 0.5)),
    on: (at) => 0.02 * (1 - goesNow) * drift(clock(at), seed + 1, 0.17) + goesNow * 0.012 * Math.sin(round(at) * 2) + 0.004 * (surge?.ahead ?? 0),
    side: (at) => 0.03 * (1 - goesNow) * drift(clock(at), seed + 2, 0.14) + goesNow * 0.018 * Math.sin(round(at)),
    nod: (at) => 0.014 * drift(clock(at), seed + 3, 0.2) + goesNow * (0.035 + 0.016 * Math.sin(round(at) * 2 + 1.4)) - 0.009 * (surge?.ahead ?? 0),
    swerve: (at) => 0.02 * (1 - goesNow) * drift(clock(at), seed + 4, 0.12) + goesNow * 0.03 * Math.sin(round(at) + 0.9) + 0.03 * turning,
    tip: (at) => 0.02 * drift(clock(at), seed + 5, 0.15) + goesNow * 0.03 * Math.sin(round(at) + 0.3) - 0.035 * turning - 0.006 * (surge?.left ?? 0),
  };
}

/** Where a foot is beside its place on the floor. */
type Foot = (leg: Leg, i: number) => Vec3;
/** A step to the side of a planted foot: it goes over in an arc. */
const hop = (from: number, to: number, t: number, high: number): number => high * Math.sin(Math.PI * smooth(from, to, t)) ** 2;
const attackFoot = (T: number): Foot => ({ foot: [x, , z], phase }, i) => {
  const [side, w] = [Math.sign(x), T - 0.035 * (i % 3) - 0.03 * phase];
  const apart = (z ? 0.1 : 0.05) * (ease(0.06, 0.34, w) - ease(1.86 + 0.1 * (i % 3), 2.12 + 0.1 * (i % 3), w));
  const steps = hop(0.06, 0.34, w, 0.07) + hop(1.86 + 0.1 * (i % 3), 2.12 + 0.1 * (i % 3), w, 0.09);
  // The first pair claws the air as it rears, is thrown at him and takes the fall; the others push off and are dragged after.
  if (z > 0.3) return [
    side * (apart + flow([[0.48, 0], [0.68, -0.16], [0.8, -0.13], [0.95, 0.06], [1.2, 0]], T)),
    steps + flow([[0.47, 0], [0.66, 0.6], [0.8, 0.68], [0.87, 0.74], [0.97, 0.42], [1.15, 0]], w + 0.02 * side) + 0.03 * smooth(0.6, 0.7, T) * smooth(0.86, 0.8, T) * Math.sin(T * 23 + side),
    flow([[0.48, 0], [0.68, 0.24], [0.8, 0.27], [0.95, 0.5], [1.18, 0.12], [1.86, 0.12], [2.12, 0]], T),
  ];
  return [side * apart, steps + flow([[0.8, 0], [0.92, 0.2], [1.04, 0.22], [1.18, 0]], w), flow([[0.8, 0], [0.92, -0.2], [1.02, -0.18], [1.18, 0]], w)];
};
const riseFoot = (t: number, up: number): Foot => ({ foot: [x] }, i) => {
  const own = t - 0.05 * ((i * 2) % 6) * 0.5;
  // Each breaks through on its own and takes hold.
  const high = flow([[0, -1.5], [r * 0.16, -0.5], [r * 0.26, 0.3], [r * 0.3, 0.32], [r * 0.4, 0]], own);
  return [Math.sign(x) * 0.08 * (1 - smooth(r * 0.2, r * 0.42, own)), Math.max(high, up - 0.2), 0];
};
const deathFoot = (t: number): Foot => ({ foot: [x, , z] }, i) => {
  // They slip outwards, and then curl in as a dead spider's do.
  const [out, curl] = [flow([[0.02, 0], [0.4, 0.2], [0.62, 0.22]], t - (z > 0.3 ? 0 : 0.1)), ease(0.55 + 0.03 * i, 1.0 + 0.02 * i, t)];
  return [Math.sign(x) * (out - 0.3 * curl), 0.33 * curl, Math.sign(z) * (0.08 * out - 0.16 * curl)];
};

export const pose = (legs: readonly Leg[], jointOf: (bone: string) => Vec3, timing: { gait: string; strike: string }): Creature["pose"] => (rig, act, t, moment) => {
  const { time, seed } = moment;
  const going = act === timing.gait ? 1 : 0;
  const T = act === "windup" ? t : act === timing.strike ? windup + t : act === "rest" ? windup + lunge + t : -1;
  const [own, at]: [Leads | null, number] = T >= 0 ? [ATTACK, T] : [act === "broken" ? BROKEN : act === "stagger" ? REEL : act === "flinch" ? WINCE : act === "rise" ? RISE : act === "death" ? DEATH : null, t];
  const base = goes(going, at, moment);
  const lead = (way: keyof Leads): Lead => (own ? (when) => own[way](Math.max(0, when)) + 0.5 * base[way](when) : base[way]);
  const [up, on, side, nod, swerve, tip] = (["up", "on", "side", "nod", "swerve", "tip"] as const).map(lead) as [Lead, Lead, Lead, Lead, Lead, Lead];
  const held = T < 0 ? 0 : ease(0.5, 0.68, T) * (1 - ease(0.82, 0.94, T));
  const shiver = 0.004 * held * Math.sin(T * 57);
  rig.move("bed", side(at) + shiver, up(at), on(at)).turn("bed", nod(at), swerve(at), tip(at) + shiver);

  // What hangs on the iron stays behind when it is torn along, and swings past it when it stops.
  const drag = (of: Lead, hz: number, damp: number): number => swing(of, at, { hz, damp }) - of(at);
  const down = act === "broken" ? ease(0, 0.1, t) * (1 - ease(1.86, 2.18, t)) : 0;
  const gone = act === "death" ? ease(0.3, 0.85, t) : 0;
  const breath = Math.sin(time * 2.1 + seed - 0.6);
  // The tension of the sheet: taut as it gathers, flung out with the blow, and slack as soon as it is broken.
  const taut = T < 0 ? 0 : flow([[0, 0], [0.4, 1], [0.52, 0.9], [0.7, -0.5], [0.86, -0.3], [1, -1.3], [1.28, 0.5], [1.6, 0], [2.52, 0]], T);
  const slack = act === "broken" ? swing((k) => ease(0, 0.08, k) * (1 - ease(1.86, 2.18, k)), t, { hz: 2.2, damp: 0.26 }) : 0;
  const [heave, pull] = [drag(up, 2.3, 0.3), drag(on, 1.9, 0.3)];
  rig.size("belly", 1 + 0.015 * breath - 0.04 * slack, Math.max(0.3, 1 + 0.028 * breath - 0.07 * taut - 0.5 * heave + 0.3 * slack - 0.5 * gone), 1 + 0.015 * breath + 0.05 * gone - 0.02 * slack);
  // Its rim is tied to the rails: it may not swing further than the cloth gives.
  const tied = (v: number): number => 0.09 * Math.tanh(v / 0.09);
  rig.move("belly", 0.5 * tied(drag(side, 1.8, 0.28)), 0, 0.6 * tied(0.5 * pull) - 0.03 * taut).turn("belly", tied(0.3 * drag(nod, 1.9, 0.28) - 0.1 * taut * smooth(0.9, 1.1, T)), tied(0.5 * drag(swerve, 1.6, 0.3)), tied(0.8 * drag(tip, 1.7, 0.25)));

  // He presses out of it in slow turns, never both hands alike; before the blow with all he has; and once he is dead there is nobody.
  const blow = T < 0 ? 0 : flow([[0.8, 0], [0.92, 1], [1.05, 1.1], [1.3, 0.7], [1.75, 0]], T);
  const push = 0.4 + 0.45 * drift(time, seed + 6, 0.21) + 1.1 * held + 0.5 * blow;
  const hurt = act === "flinch" ? flow([[0, 0], [f * 0.35, 1], [f, 0]], t) : act === "stagger" ? flow([[0, 0], [s * 0.1, 1], [s * 0.5, 0.5], [s, 0]], t) : 0;
  const loll: Lead = (k) => nod(k) * 0.6 + up(k) * 0.5;
  rig.move("face", 0.02 * drift(time, seed + 7, 0.16) - 0.045 * held + 0.02 * hurt, 0.012 * push - 0.035 * held - 0.03 * slack + 0.4 * drag(loll, 2.6, 0.3), 0.035 * push - 0.05 * hurt - 0.17 * gone)
    .turn("face", 0.09 * drift(time, seed + 8, 0.19) + 0.26 * held - 0.2 * blow + 0.14 * slack - 0.18 * hurt + 0.5 * drag(nod, 2.4, 0.26), 0.2 * drift(time, seed + 9, 0.13) - 0.12 * held + 0.55 * drag(swerve, 2.2, 0.25) + 0.25 * down * Math.sin(t * 7.3), 0.14 * drift(time, seed + 10, 0.11) + 0.16 * hurt + 0.8 * drag(tip, 2, 0.25) - 0.2 * slack)
    .size("face", 1 - 0.25 * gone, 1 - 0.25 * gone, 1 - 0.7 * gone);
  // The wet cloth goes in and out of the mouth as he fights for breath; it is wide open when he screams.
  const gasp = Math.max(0, Math.sin(time * 2.1 + seed + 0.5)) ** 2;
  const mouth = lerp(0.45 + 0.45 * gasp, 1.25, Math.min(1, held + 0.8 * blow + hurt + 0.75 * down));
  // He hangs head down, so his jaw shuts downwards.
  rig.move("jaw", 0, -0.03 * (1 - mouth) + 0.4 * drag(up, 3, 0.3), -0.008 * mouth);
  for (const [n, k] of SIDES.entries()) {
    const claw = drift(time, seed + 11 + n * 3, 0.24);
    const flung: Lead = (when) => up(late((q) => q, when, 0.04 + 0.03 * n));
    rig.move(`hand${k}`, k * (0.012 * claw + 0.03 * held - 0.025 * hurt), 0.022 * claw + 0.045 * held - 0.07 * slack + 0.35 * drag(flung, 2.4, 0.28), 0.03 * claw + 0.075 * held + 0.1 * blow - 0.035 * hurt - 0.13 * gone)
      .turn(`hand${k}`, 0.1 * claw - 0.12 * held + 0.3 * blow + 0.5 * slack, 0, k * (0.09 * drift(time, seed + 12 + n * 5, 0.18) - 0.16 * held + 0.3 * slack))
      .size(`hand${k}`, 1 - 0.2 * gone, 1 - 0.2 * gone, 1 - 0.7 * gone);
    // The cover flaps out as the bed drops and slaps against the rail as it rises.
    rig.turn(`drape${k}`, -0.8 * drag(nod, 1.5, 0.22) - 0.5 * pull, 0, k * Math.max(-0.06, Math.min(1.1, 0.02 + 0.02 * drift(time, seed + 14 + n, 0.3) + 1.5 * drag(up, 1.6, 0.24) + k * 0.8 * drag(tip, 1.4, 0.22) + 0.25 * blow)));
  }
  rig.move("pan", 0, 0.3 * drag(up, 2.8, 0.2) - 0.05 * slack, 0.008 * held + 0.004 * breath).turn("pan", 0.14 * slack * Math.sin(t * 9) + 0.3 * drag(nod, 2.6, 0.2), 0, 0.22 * slack * Math.sin(t * 7 + 1) + 0.5 * drag(tip, 2.2, 0.2));
  rig.move("pillow", 0, Math.max(0, 0.35 * drag(up, 1.6, 0.4)), 0.2 * pull).turn("pillow", Math.min(0.05, 0.4 * drag(nod, 2, 0.3)), 0, 0);

  // While it goes, and while it runs about blindly, its feet step; else they stand, and now and then it sets one down anew.
  const wild = act === "broken" ? ease(0.24, 0.4, t) * (1 - ease(1.66, 1.86, t)) : 0;
  const [turnOf, into] = [Math.floor(time / 1.9 + seed), ((time / 1.9 + seed) % 1) * 1.9];
  const foot: Foot = T >= 0 ? attackFoot(T) : act === "rise" ? riseFoot(t, up(t)) : act === "death" ? deathFoot(t)
    : act === "stagger" ? ({ foot: [x, , z] }, i) => [Math.sign(x) * 0.09 * flow([[0, 0], [s * 0.3, 1], [s * 0.62, 1], [s * 0.94, 0]], t - 0.02 * i), hop(s * 0.03, s * 0.3, t - 0.02 * i, z > 0.3 ? 0.24 : 0.07) + hop(s * 0.6, s * 0.92, t - 0.012 * i, 0.09), z > 0.3 ? -0.1 * flow([[0, 0], [s * 0.3, 1], [s * 0.62, 1], [s * 0.92, 0]], t) : 0]
    : act === "broken" ? ({ foot: [x] }, i) => [Math.sign(x) * (0.16 * ease(1.68, 1.86, t) * (1 - ease(1.96, 2.24, t)) + 0.05 * wild), hop(1.68, 1.86, t, 0.06) + hop(1.96, 2.24, t, 0.09) + 0.1 * wild * Math.max(0, Math.sin(t * 11 + i * 2.1)), 0]
    : (_, i) => [0, act === "idle" && (turnOf * 5 + 1) % 6 === i ? hop(0.1, 0.62, into, 0.075) + hop(0.66, 0.92, into, 0.03) : 0, 0];
  // Where the frame springs up it tears its feet off the floor. While it goes, the outer pairs step closer in, or they would not reach.
  const torn = act === "broken" || act === "stagger" ? 1 : 0;
  // As it stops it is asked for its last step with no speed left: that step still went forwards.
  const [ahead, left] = Math.hypot(moment.speed.ahead, moment.speed.left) < 0.1 ? [going, 0] : [moment.speed.ahead, moment.speed.left];
  const [steps, fast] = [Math.max(going, wild), Math.hypot(ahead, left) || 1];
  const shift: Foot = (leg, i) => {
    const phase = (moment.trod ?? moment.way) / STRIDE + leg.phase;
    const [along, high] = tread(phase - Math.floor(phase));
    const [x, y, z] = foot(leg, i).map((v, n) => v + steps * [(along * left) / fast, high, (along * ahead) / fast][n]!) as unknown as Vec3;
    const hip = up(at) - 0.6 * Math.sign(leg.foot[2]) * (Math.abs(leg.foot[2]) > 0.3 ? 1 : 0) * nod(at) + 0.46 * Math.sign(leg.foot[0]) * tip(at);
    const off = Math.max(0, hip - 0.02);
    const want: Vec3 = [leg.foot[0] + x, leg.foot[1] + y + torn * (off * off) / (off + 0.05), leg.foot[2] + z - 0.06 * going * Math.sign(leg.foot[2]) * (Math.abs(leg.foot[2]) > 0.3 ? 1 : 0)];
    // No leg is ever pulled quite straight, for there it would snap: beyond nine tenths of its length the foot comes along, ever more.
    const [from, a, b] = [rig.point("bed", jointOf(leg.upper)), jointOf(leg.upper), jointOf(leg.lower)];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + Math.hypot(leg.foot[0] - b[0], leg.foot[1] - b[1], leg.foot[2] - b[2]);
    const [far, ease9] = [Math.hypot(want[0] - from[0], want[1] - from[1], want[2] - from[2]) / long, 0.9];
    const k = far > ease9 ? (ease9 + (0.985 - ease9) * (1 - Math.exp((ease9 - far) / (0.985 - ease9)))) / far : 1;
    return [0, 1, 2].map((n) => from[n]! + (want[n]! - from[n]!) * k - leg.foot[n]!) as unknown as Vec3;
  };
  // Low on the floor a knee must point up: were it asked to point outwards, it would turn over as the foot passes that line.
  const crouch = act === "rise" || act === "death" ? smooth(-0.12, -0.4, up(at)) : 0;
  const poles = legs.map((leg): Leg => ({ ...leg, pole: mix([leg.pole[0], leg.pole[1] + Math.min(0, up(at)), leg.pole[2]], [leg.foot[0] * 0.75, 3 + up(at), leg.foot[2] * 0.8], crouch) }));
  step(rig, poles, moment, { goes: 0, stride: 1, lift: 0, shift });
  for (const { upper, lower, foot: end } of legs) {
    const [hip, knee, toe] = [rig.point(upper, jointOf(upper)), rig.point(lower, jointOf(lower)), rig.point(lower, end)];
    if ([0, 1, 2].reduce((sum, k) => sum + (toe[k]! - hip[k]!) * (toe[k]! - knee[k]!), 0) < 0) turnBack(rig, lower, jointOf(lower), end);
  }
};
