import { Vector3 } from "three";
import { PHOROPTER, phoropter } from "../../../src/levels/foes/phoropter";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, swing } from "./motion";
import { bend } from "./phoropter-legs";
import { ASIDE, EYE, type Limb, LIMBS, ROLLS } from "./phoropter-shape";
import { AFTER, ATTACK, BEAM, IDLE, LOCKS, luck, ROUND, SHINES, wound } from "./phoropter-wheels";
import { SIDES, type Timing, TURN } from "./terror-kit";

/**
 * How the Oculist's Rig moves. Warning, beam and rest lie on one line of time, so that nothing begins anew between them. The foot
 * leads, the head follows, the wings come after it, and the glasses rattle last.
 */

export const timing: Timing = { tune: phoropter.tune, gait: "walk", strike: "beam", gather: 0.55, hits: PHOROPTER.shines, broken: PHOROPTER.broken, round: 0.34, death: 1.2 };
/** Where one body part is in an act that is not an attack. */
const DROP = [[0, 0], [0.09, 0.06], [0.4, -0.54], [0.5, -0.485], [0.61, -0.53]] as const, REEL = [[0, 0], [0.13, 1], [0.32, 0.72], [0.56, 0.1], [0.68, -0.06], [0.8, 0]] as const;
const HURT = [[0, 0], [0.075, 1], [0.13, 0.8], [0.2, 0.35], [0.42, 0]] as const, CLIMB = [[0, -2.2], [0.08, -2.1], [0.36, -0.97], [0.5, -0.68], [0.82, 0.05], [0.95, -0.025], [1.08, 0]] as const;

/** Waiting, it takes another glass every now and then, and holds its head another way to look through it: never twice the same. */
function glance(t: number, seed: number): { tilt: number; look: number; nod: number; part: number } {
  const round = Math.floor(t / ROUND);
  const x = t - round * ROUND;
  const aim = (n: number): [number, number, number] => (n < 0 ? [0, 0, 0] : [(n % 2 ? -1 : 1) * (0.13 + 0.3 * luck(n + seed)), 0.5 * (luck(n * 1.7 + seed + 5) - 0.5), 0.2 * (luck(n * 2.3 + seed + 9) - 0.45)]);
  let [part, value] = [0, aim(round * 3 - 1)];
  IDLE.forEach((at, i) => {
    const k = flow([[at - 0.06, 0], [at + 0.2, 1.06], [at + 0.36, 1]], x);
    const to = aim(round * 3 + i);
    // At one glass of the three it opens a little, to see better.
    part += (i === Math.floor(luck(round + seed) * 3) ? 1 : 0.22) * flow([[at, 0], [at + 0.16, 1], [at + 0.3, 0.8], [at + 0.46, 0]], x);
    value = value.map((v, n) => v + (to[n]! - v) * k) as [number, number, number];
  });
  return { part, tilt: value[0], look: value[1], nod: value[2] };
}

/** How it holds itself; everything that hangs on something else has been left behind by it already. */
interface Stance { x: number; up: number; far: number; pitch: number; yaw: number; roll: number; nod: number; look: number; tilt: number; rise: number; open: readonly [number, number]; fling: readonly [number, number]; slide: number; droop: number; crank: number; rattle: number; gap: number }
const STILL: Stance = { x: 0, up: 0, far: 0, pitch: 0, yaw: 0, roll: 0, nod: 0, look: 0, tilt: 0, rise: 0, open: [0, 0], fling: [0, 0], slide: 0, droop: 0, crank: 0, rattle: 0, gap: 0.018 };

const attack = (at: number): Stance => {
  const of = (name: keyof typeof ATTACK, t = at): number => flow(ATTACK[name], t);
  // The blow runs up through it: the wings fly back as the head is stopped, and swing out.
  const fling = swing((t) => of("kick", t), at - 0.015, { hz: 3.1, damp: 0.2 });
  const [open, lag] = [of("open"), swing((t) => of("open", t), at, { hz: 5, damp: 0.4 })];
  return {
    ...STILL, up: of("up"), far: of("far"), pitch: of("pitch"), nod: of("nod", at - 0.02), rise: 0.03 * of("slide"),
    open: [0.5 * (open + lag), lag], fling: [fling, 0.9 * fling], slide: of("slide"), crank: 0.4 * fling,
    rattle: smooth(LOCKS[0], LOCKS[1], at) * 0.35 * Math.exp(-Math.max(0, at - LOCKS[1]) * 9) + smooth(SHINES - 0.01, SHINES + 0.03, at) * Math.exp(-Math.max(0, at - SHINES) * 5.5) + 0.3 * smooth(1.76, 1.8, at) * Math.exp(-Math.max(0, at - 1.8) * 9),
  };
};

function stand(act: string, t: number, { time, seed, way, trod = way, turning = 0, surge }: Moment): Stance {
  const slow = (n: number, hz: number): number => drift(time, seed + n, hz);
  switch (act) {
    case "windup": return attack(t);
    case "beam": return attack(BEAM + t);
    case "rest": return attack(AFTER + t);
    case "walk": {
      const [ahead, left] = [Math.max(-6, Math.min(6, surge?.ahead ?? 0)), Math.max(-6, Math.min(6, surge?.left ?? 0))];
      const lean = Math.max(-3, Math.min(3, turning));
      const round = (trod / STRIDE) * TURN;
      const bob = -Math.cos(2 * (round - 1.26));
      const flap = Math.cos(2 * (round - 1.26) - 1.3);
      // Whatever its legs do, its head stays level as it goes: it never loses him.
      return {
        ...STILL, x: 0.012 * Math.sin(round), up: 0.02 * bob - 0.015, far: 0.008 * Math.sin(2 * round), pitch: 0.06 + 0.026 * ahead + 0.014 * Math.sin(2 * round), yaw: 0.035 * Math.sin(round - 0.5) + 0.03 * lean, roll: 0.035 * Math.sin(round) - 0.035 * lean - 0.02 * left,
        rise: -0.012 * bob, nod: -0.05 - 0.02 * ahead - 0.014 * Math.sin(2 * round - 0.4), look: -0.03 * Math.sin(round - 0.5) + 0.07 * lean + 0.05 * slow(4, 0.4), tilt: -0.03 * Math.sin(round) + 0.03 * lean + 0.07 * slow(5, 0.3),
        open: [0.03 * flap + 0.02 * slow(6, 0.5), 0.03 * flap + 0.02 * slow(7, 0.5)], fling: [0.05 * flap + 0.05 * ahead, 0.05 * flap + 0.05 * ahead], crank: 0.05 * Math.sin(round - 1), rattle: 0.16, gap: 0.024,
      };
    }
    case "flinch": {
      const [h, w] = [flow(HURT, t), flow(HURT, t - 0.03)];
      // It blinks: both wings clap shut over the glass.
      return { ...STILL, x: 0.03 * h, up: -0.07 * h, far: -0.1 * h, pitch: -0.12 * h, roll: -0.08 * h, nod: -0.24 * w, look: 0.18 * w, tilt: 0.26 * w, open: [-0.13 * h, -0.13 * h], fling: [-0.35 * w, -0.5 * w], slide: -0.2 * h, crank: 0.08 * w, rattle: 0.8 * h, gap: 0.018 - 0.03 * h };
    }
    case "stagger": {
      const [r, w] = [flow(REEL, t), swing((at) => flow(REEL, at), t, { hz: 3, damp: 0.3 })];
      return { ...STILL, x: -0.05 * r, up: -0.13 * r, far: -0.17 * r, pitch: -0.24 * r, yaw: 0.2 * r, roll: 0.1 * r, nod: -0.34 * w, look: 0.3 * w, tilt: -0.24 * w, open: [0.62 * w, 0.4 * w], fling: [0.45 * (r - w) + 0.2 * w, 0.6 * (r - w) + 0.2 * w], slide: 0.7 * r, droop: 0.2 * w, crank: 0.5 * w, rattle: Math.max(0, r) };
    }
    case "broken": {
      const x = Math.min(1, t / PHOROPTER.broken);
      const down = flow([[0, 0], [0.16, 1], [1.2, 0.85], [1.66, 0]], t);
      const angle = 8.4 * t - 1.7 * t * t;
      const [c, s] = [Math.cos(angle) * down * (1 - 0.45 * x), Math.sin(angle) * down * (1 - 0.45 * x)];
      const flap = (n: number): number => down * (0.42 + 0.38 * Math.sin(angle * 1.31 - 1 + n * 1.9)) + 0.12 * flow([[1.5, 0], [1.62, -1], [1.72, 0.4], [1.8, 0]], t);
      return { ...STILL, x: 0.1 * s, up: -0.1 * down + 0.03 * c, far: 0.09 * c - 0.06 * down, pitch: 0.17 * c - 0.05 * down, yaw: 0.1 * s, roll: -0.19 * s, nod: 0.26 * Math.cos(angle - 0.7) * down * (1 - 0.4 * x) - 0.22 * down, look: 0.4 * Math.sin(angle * 0.7) * down, tilt: -0.32 * Math.sin(angle - 0.8) * down, open: [flap(0), flap(1)], fling: [0.35 * Math.cos(angle - 1.5) * down, 0.35 * Math.sin(angle - 1.1) * down], slide: 0.8 * down, droop: 0.35 * down + 0.22 * Math.cos(angle - 1.4) * down, crank: 3 * ease(0, 1.5, t), rattle: 0.6 * down };
    }
    case "rise": {
      const [up, late] = [flow(CLIMB, t), flow([[0, 0.62], [0.42, 0.6], [0.74, 0.16], [0.88, -0.06], [1.04, 0]], t)];
      const parts = flow([[0, -0.08], [0.6, -0.08], [0.78, 0.42], [0.92, 0.1], [1.0, -0.02], [1.08, 0]], t);
      return { ...STILL, up, far: -0.05 * late, pitch: -0.12 * late, roll: 0.14 * flow([[0, 0], [0.45, 1], [0.62, -0.6], [0.8, 0]], t), nod: late, tilt: -0.2 * flow([[0, 0], [0.5, 1], [0.86, -0.4], [1.05, 0]], t), open: [parts, parts], fling: [-0.3 * late, -0.3 * late], crank: 3 * ease(0.4, 1.08, t), rattle: 0.5 * smooth(0.74, 0.8, t) * (1 - smooth(0.8, 1.05, t)), gap: 0.018 };
    }
    case "death": {
      const k = ease(0.03, 0.42, t);
      const hang = (hz: number, later: number): number => swing((at) => ease(0.1, 0.42, at), t - later, { hz, damp: 0.22 });
      return { ...STILL, x: 0.08 * k, up: flow(DROP, t), far: 0.05 * k, pitch: 0.16 * k, yaw: 0.22 * k, roll: -0.2 * hang(3, 0), nod: 0.62 * hang(2.2, 0.03), look: 0.3 * k, tilt: 0.34 * hang(1.9, 0.02), open: [0.95 * hang(2.1, 0.04), 0.42 * hang(1.7, 0)], fling: [0.4 * hang(2, 0.05), 0.7 * hang(1.6, 0.05)], slide: 0.95 * ease(0.05, 0.3, t), droop: 0.6 * hang(2.6, 0.04), crank: 3 * ease(0.05, 1.1, t), rattle: smooth(0.36, 0.42, t) * Math.exp(-Math.max(0, t - 0.42) * 6) };
    }
    default: {
      const [g, slower] = [glance(t, seed), glance(Math.max(0, t - 0.1), seed)];
      const breath = Math.sin(time * 1.9 + seed * 1.7);
      // The weight goes over first, and to the other side of where it looks.
      return {
        ...STILL, x: 0.016 * slow(1, 0.21) - 0.05 * g.tilt, up: 0.011 * breath - 0.012 * g.part, far: 0.012 * slow(2, 0.17) + 0.02 * g.part, pitch: 0.012 * breath + 0.02 * slow(3, 0.2), yaw: 0.25 * g.look, roll: -0.1 * g.tilt,
        nod: slower.nod + 0.018 * slow(4, 0.5), look: 0.75 * slower.look + 0.025 * slow(8, 0.4), tilt: slower.tilt + 0.02 * slow(5, 0.6), open: [0.1 * slower.part + 0.014 * slow(6, 0.45), 0.1 * slower.part + 0.014 * slow(7, 0.45)], fling: [0.05 * slower.part, 0.05 * slower.part],
        slide: 0.12 * g.part + 0.02 * breath, gap: 0.02 + 0.003 * breath + 0.008 * slower.part,
      };
    }
  }
}

const STRIDE = 1.12, AIR = 0.6;
/** Where a point is set down, away from where it stands as modelled, and how high it is lifted. */
function tread(limb: Limb, act: string, t: number, { way, trod = way, speed, seed }: Moment): [number, number, number, number] {
  const { s, z, phase } = limb;
  const first = phase < 0.4 || phase > 1;
  const over = (from: number, to: number, x = t): number => Math.sin(Math.PI * ease(from, to, x)) ** 2;
  if (act === "walk") {
    // Which way it goes; as it stops, the way it went last is ahead.
    const fast = Math.hypot(speed.ahead, speed.left);
    const [aside, ahead] = fast > 1e-6 ? [speed.left / fast, speed.ahead / fast] : [0, 1];
    const round = trod / STRIDE + phase;
    const k = round - Math.floor(round);
    const [span, u] = [STRIDE * (1 - AIR), Math.max(0, (k - 1 + AIR) / AIR)];
    // It leaves the floor and comes down on it as fast as the floor goes by.
    const steep = AIR / (1 - AIR);
    const along = u > 0 ? span * (3 * u * u - 2 * u ** 3 - steep * (2 * u ** 3 - 3 * u * u + u) - 0.5) : span * 0.5 - STRIDE * k;
    return [along * aside, 0.15 * Math.sin(Math.PI * u) ** 1.7 * (1.2 - 0.4 * u), along * ahead, u];
  }
  if (act === "windup" || act === "beam" || act === "rest") {
    const at = act === "windup" ? t : act === "beam" ? BEAM + t : AFTER + t;
    const [a, b] = first ? [0.01, 0.17] : [0.15, 0.32], [c, d] = first ? [2.06, 2.28] : [2.24, 2.46];
    const set = ease(a, b, at) - ease(c, d, at);
    return [s * 0.12 * set, 0.1 * over(a, b, at) + 0.08 * over(c, d, at), z * 0.1 * set, 0];
  }
  if (act === "idle") {
    // One of its points raps on the floor now and then, as fingers do on a table.
    const round = Math.floor(t / ROUND);
    const x = t - round * ROUND;
    if (LIMBS.indexOf(limb) !== Math.floor(luck(round * 3.3 + seed) * 4)) return [0, 0, 0, 0];
    return [s * 0.03 * over(1.35, 2, x), 0.1 * over(1.35, 1.72, x) + 0.045 * over(1.72, 1.94, x), z * 0.05 * over(1.35, 2, x), 0];
  }
  if (act === "flinch") return first ? [0, 0.07 * flow(HURT, t), -0.05 * flow(HURT, t), 0] : [0, 0, 0, 0];
  if (act === "stagger") {
    const [a, b] = first ? [0.02, 0.22] : [0.14, 0.34], [c, d] = first ? [0.46, 0.64] : [0.58, 0.78];
    const set = ease(a, b, t) - ease(c, d, t);
    return [s * 0.08 * set, 0.12 * over(a, b) + 0.07 * over(c, d), -0.16 * set, 0];
  }
  if (act === "broken") {
    // It staggers from one pair to the other, and stands wider each time.
    const beat = (t - 0.1) * 2.5 + (first ? 0 : 0.5);
    const down = flow([[0, 0], [0.2, 1], [1.25, 1], [1.7, 0]], t);
    return [s * 0.1 * down, down * 0.13 * Math.max(0, Math.sin(beat * TURN)) ** 2, z * 0.08 * down, 0];
  }
  if (act === "rise") {
    const late = 0.055 * LIMBS.indexOf(limb);
    const [a, b] = [0.13 + late, 0.5 + late];
    // Folded under it until one after the other comes up through the floor and is driven in beside the hole.
    const under = 1 - ease(a, b, t);
    return [s * -0.2 * under, (flow(CLIMB, t) + 0.1) * under + 0.24 * over(a + 0.05, b), z * -0.18 * under, 0];
  }
  // The legs give way: their points slide out from beneath it, one pair sooner.
  const out = ease(first ? 0.06 : 0.12, first ? 0.42 : 0.5, t);
  return [s * 0.3 * out, 0, z * (first ? 0.26 : 0.12) * out, 0];
}

/** How far the glowing lens may sway to a side: a third of what the rules count as a hit is 4.7 cm. */
const STRAYS = 0.03;

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const o = stand(act, t, moment);
  const { time } = moment;
  const tried = wound(moment);
  rig.move("body", o.x, o.up, o.far).turn("body", o.pitch, o.yaw, o.roll);
  rig.move("head", ASIDE + 0.04 * o.open[0], o.rise, 0).turn("head", o.nod, o.look, o.tilt);
  // Each glass costs it one stroke of the crank.
  rig.turn("crank", 0, -(TURN / 3) * o.crank - 0.45 * Math.sin(Math.PI * tried) ** 2, 0).turn("rods", (TURN / 3) * tried, 0, 0);
  rig.turn("needle", 0, 0, 0.42 - 0.84 * Math.min(1, 0.5 * (o.open[0] + o.open[1])) + 0.1 * drift(time, 2, 1.3) + 0.5 * o.fling[0] * o.rattle);
  // The prism lies askew and deep behind its aperture, until it falls into line as the wings lock. Its cracks come up as it breaks, and heal.
  const askew = 1 - Math.max(0, Math.min(1.1, o.slide));
  const burst = act === "broken" ? ease(0, 0.09, t) - ease(1.45, 1.75, t) : act === "death" ? ease(0, 0.12, t) : 0;
  rig.move("prism", 0.005 * askew, -0.004 * askew - 0.006 * o.droop, -0.01 * askew).turn("prism", 0.16 * askew, -0.2 * askew, 0.55 * askew).move("crack", 0, 0, 0.022 * burst);
  const wide = act === "windup" ? ease(0.36, 0.64, t) : act === "beam" ? 1 : act === "rest" ? 1 - ease(0, 0.22, t) : 0;
  SIDES.forEach((s, i) => {
    const [open, fling] = [o.open[i]!, o.fling[i]!];
    if (s > 0) rig.move("wing1", o.gap + 0.12 * open, 0.03 * open, 0.03 * open - 0.09 * fling).turn("wing1", -0.12 * fling, 0.55 * fling - 0.3 * open, 0.74 * open + 0.1 * fling);
    else {
      // This one opens about its glowing lens, which stays where it is.
      rig.turn("wing-1", -0.12 * fling, -0.06 * open - 0.25 * fling, -0.3 * open - 0.06 * fling);
      const arm = new Vector3(EYE[0] + 0.12, EYE[1] - 1.62, EYE[2]);
      const kept = arm.clone().sub(arm.clone().applyQuaternion(rig.turns[rig.at("wing-1")]!));
      rig.move("wing-1", kept.x - o.gap - 0.05 * open, kept.y + 0.02 * open, kept.z + 0.02 * open - 0.07 * fling);
    }
    // One wing holds the prism before him and only rocks its wheels; the other tries glass after glass.
    const turn = s < 0 ? -0.11 * Math.sin(Math.PI * tried) ** 2 : (TURN / 3) * tried;
    rig.turn(`turret${s}`, 0, 0, -turn).turn(`disc${s}`, 0, 0, turn).turn(`knob${s}`, 0, 0, -ROLLS * turn).turn(`low${s}`, 0, 0, s * (TURN / 3) * tried);
    [0, 1, 2].forEach((n) => {
      const shakes = o.rattle * Math.sin(time * 71 + n * 2.1 + s);
      rig.move(`lens${s}${n}`, 0, 0, 0.007 * shakes).turn(`lens${s}${n}`, 0.09 * shakes, 0.08 * o.rattle * Math.sin(time * 63 + n * 1.3 - s), 0);
    });
    rig.move(`iris${s}`, 0, 0, 0.034 * wide);
  });
  // Whatever the head does, the glowing lens stays over the foot of it, where the rules look for it: the body gives way beneath.
  const strays = rig.point("prism", EYE)[0];
  const x = o.x - strays + STRAYS * Math.tanh(strays / STRAYS);
  rig.move("body", x, o.up, o.far);
  for (const limb of LIMBS) {
    const [dx, y, z, air] = tread(limb, act, t, moment);
    const { foot, ankle } = limb;
    const at: Vec3 = [foot[0] + dx, foot[1] + y, foot[2] + z];
    // Its point stands where it is set, and the leg tips over it; in the air it trails behind.
    const swept = 0.5 * Math.sin(Math.PI * air) ** 2 * 0.24;
    const lean: Vec3 = [ankle[0] - foot[0] + 0.3 * (x - dx), ankle[1] - foot[1], ankle[2] - foot[2] + 0.3 * (o.far - z) + swept];
    bend(rig, limb, at, lean);
  }
}

/** Long where it calms down; the attack is one movement, so its acts need hardly any. */
export const blend = (act: string): number => (act === "beam" || act === "rest" ? 0.06 : act === "windup" ? 0.18 : act === "flinch" ? 0.05 : act === "stagger" || act === "broken" ? 0.12 : act === "death" ? 0.1 : act === "idle" ? 0.42 : act === "walk" ? 0.3 : 0.08);
