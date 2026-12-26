import { Matrix4, Quaternion, Vector3 } from "three";
import { TALLOW, tallow } from "../../../src/levels/foes/tallow";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { SMALL } from "./tallow-frost";
import { DRIPS } from "./tallow-limbs";
import { ARMS, HIP, KNEE, TIP } from "./tallow-rig";
import { mix, SIDES, TURN } from "./terror-kit";

/** How Weeping Tallow moves: soft and heavy, hips first, then chest and head, and last of all what hangs on him. */

const { rise, windup, stagger, flinch } = tallow.tune;
const STRIDE = 1.08;
/** The share of a step that a hand or knee stands. */
const STANDS = 0.45;

/** What he does at a second of an act, each 0 to 1. Asked for earlier seconds too, for what comes late; so it holds still before 0. */
interface Does { gather: number; open: number; toss: number; slump: number; hurt: number; reel: number; stiff: number; sinks: number; /** His weight comes down on his hands. */ lands: number }
function does(act: string, t: number): Does {
  const d: Does = { gather: 0, open: 0, toss: 0, slump: 0, hurt: 0, reel: 0, stiff: 0, sinks: 0, lands: 0 };
  if (act === "windup") {
    d.gather = flow([[0, 0], [0.33, 1], [0.44, 0.97], [0.68, 0]], t);
    d.open = flow([[0.38, 0], [0.7, 1.03], [windup, 1]], t);
  } else if (act === "heave") {
    d.open = 1 - ease(0, 0.2, t);
    d.toss = flow([[0, 0], [TALLOW.heaves, 0.5], [0.27, 1], [0.42, 1.03]], t);
    d.lands = flow([[0.2, 0], [0.33, 1], [0.42, 0.72]], t);
  } else if (act === "rest") {
    d.toss = flow([[0, 1.03], [0.62, 0.8], [1.16, 0]], t);
    d.lands = flow([[0, 0.72], [0.22, 0.1], [0.4, 0.25], [0.7, 0]], t);
    d.slump = flow([[0, 0], [0.38, 1], [0.66, 0.9], [1.12, 0]], t);
  } else if (act === "flinch") d.hurt = flow([[0, 0], [0.075, 1], [flinch, 0]], t);
  else if (act === "stagger") d.reel = flow([[0, 0], [0.17, 1], [0.34, 0.86], [stagger - 0.03, 0]], t);
  else if (act === "broken") d.stiff = ease(0, 0.3, t) * (1 - ease(TALLOW.brittle - 0.55, TALLOW.brittle - 0.03, t));
  else if (act === "death") [d.reel, d.sinks, d.slump] = [0.6 * flow([[0, 0], [0.14, 1], [0.5, 0]], t), ease(0.1, 1, t), ease(0.12, 0.7, t)];
  else if (act === "rise") [d.sinks, d.slump, d.toss] = [1 - ease(0, 0.72, t), 1 - ease(0.3, rise - 0.08, t), 1 - ease(0.42, rise - 0.02, t)];
  return d;
}
/** How far his chest leans forward, for whatever swings after it. */
const leans = ({ gather, open, toss, slump, hurt, reel, stiff, lands }: Does): number => 0.46 * gather - 0.34 * Math.max(open, 0.9 * stiff) + 0.48 * toss + 0.1 * slump + 0.14 * lands - 0.34 * hurt - 0.52 * reel;

const axes = new Matrix4();
const facing = (x: number, y: number, z: number): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().makeRotationZ(z).multiply(axes.makeRotationY(y)).multiply(new Matrix4().makeRotationX(x)));
const turnOf = (rig: Rig, bone: string): Quaternion => {
  const q = new Quaternion();
  rig.world(bone).decompose(new Vector3(), q, new Vector3());
  return q;
};
/**
 * Bends an arm so that its wrist comes to `to` with the elbow towards `pole`. Unlike `Rig.reach` it never turns the forearm over about
 * its own length: each half swings the shortest way from where it was modelled, so wax and hand follow without a jerk.
 */
function bendArm(rig: Rig, s: number, to: Vec3, pole: Vec3): void {
  const { shoulder, elbow, wrist } = ARMS[s]!;
  const back = rig.world("chest").invert();
  const pivot = new Vector3(0, 0.67, -0.13);
  const [a, goal, out] = [new Vector3(...shoulder).sub(pivot), new Vector3(...to).applyMatrix4(back), new Vector3(...pole).applyMatrix4(back)];
  const [upper, lower] = [new Vector3(...elbow).sub(new Vector3(...shoulder)), new Vector3(...wrist).sub(new Vector3(...elbow))];
  const [p, q] = [upper.length(), lower.length()];
  const way = goal.sub(a);
  // The last bit of its reach comes softly, or the elbow would snap straight.
  const most = (p + q) * 0.995;
  const from = most * 0.93;
  const asked = way.length();
  const far = asked > from ? from + (most - from) * (1 - Math.exp(-(asked - from) / (most - from))) : Math.max(asked, Math.abs(p - q) + 0.02);
  way.normalize();
  const side = out.sub(a);
  side.addScaledVector(way, -side.dot(way)).normalize();
  const along = (p * p - q * q + far * far) / (2 * far);
  const joint = way.clone().multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, p * p - along * along)));
  const first = new Quaternion().setFromUnitVectors(upper.normalize(), joint.clone().normalize());
  rig.turns[rig.at(`arm${s}`)]!.copy(first);
  rig.turns[rig.at(`fore${s}`)]!.setFromUnitVectors(lower.normalize(), way.multiplyScalar(far).sub(joint).normalize().applyQuaternion(first.invert()));
}
/** Points a thigh at its knee and draws it as long as the way there is: wax gives. The knee itself stands on its own. */
function kneel(rig: Rig, s: number, knee: Vec3): void {
  const v = new Vector3(...KNEE(s)).sub(new Vector3(...HIP(s)));
  const to = new Vector3(...knee).applyMatrix4(rig.world("hips").invert()).sub(new Vector3(...HIP(s)).sub(new Vector3(0, HIP(s)[1], HIP(s)[2])));
  const long = Math.sqrt(Math.max(0.02, to.lengthSq() - v.x * v.x - v.z * v.z)) / -v.y;
  v.y *= long;
  rig.size(`thigh${s}`, 1, long, 1).turns[rig.at(`thigh${s}`)]!.setFromUnitVectors(v.normalize(), to.normalize());
}

export const pose: Creature["pose"] = (rig, act, t, moment: Moment) => {
  const { time, seed, trod = moment.way, speed, turning = 0, surge } = moment;
  const [b, chest, head] = [does(act, t), does(act, t - 0.03), does(act, t - 0.075)];
  const go = act === "crawl" ? 1 : 0;
  const live = (1 - b.stiff) * (1 - b.sinks);
  const calm = live * (1 - go);
  const own = moment.own as { fed: number; cold: boolean } | undefined;
  const fed = 1 + (own?.fed ?? 0) * TALLOW.feeds.grows;
  const breath = Math.sin(time * 1.9 + seed * 1.7) + 0.25 * Math.sin(time * 3.1 + seed);
  const shiver = b.stiff * 0.007 * (Math.sin(time * 83) + Math.sin(time * 61));
  // While he waits his head melts slowly to one side, until he notices.
  const round = (time * 0.15 + seed * 0.31) % 1;
  const melts = act === "idle" ? ease(0.2, 0.84, round) * (1 - ease(0.9, 0.96, round)) : 0;
  const spread = Math.max(b.open, 0.7 * b.stiff);

  // ---- The trunk. In a crawl it rolls towards the side that stands, and swings its shoulders against its hips.
  const at = (n: number): number => { const p = trod / (STRIDE * fed) + n; return p - Math.floor(p); };
  const wave = (late: number, times = 1): number => go * Math.sin((trod / (STRIDE * fed) - late) * TURN * times);
  // Which way his limbs swing. As he stops it has no way any more: then it is forwards.
  const fast = Math.hypot(speed.ahead, speed.left);
  const [ahead, aside] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const push = Math.max(-0.16, Math.min(0.16, 0.014 * (surge?.ahead ?? 0)));
  const bank = Math.max(-0.16, Math.min(0.16, 0.045 * turning + 0.01 * (surge?.left ?? 0)));
  const shift = calm * 0.02 * drift(time, seed, 0.16);
  rig.move("hips", 0.022 * wave(0.02) + shift - 0.07 * b.reel, -0.02 * go + 0.011 * wave(0.06, 2) + 0.004 * breath * calm - 0.045 * b.gather + 0.035 * spread - 0.07 * b.toss - 0.035 * b.slump - 0.045 * b.lands - 0.05 * b.reel, -0.05 * b.gather - 0.02 * spread + 0.07 * b.toss + 0.03 * b.lands - 0.09 * b.reel - 0.03 * b.hurt);
  rig.turn("hips", 0.15 * go + push + 0.012 * wave(0.1, 2) + 0.4 * leans(b) * 0.8, 0.1 * wave(0) * ahead + 0.24 * b.reel - 0.1 * b.stiff, 0.05 * wave(0.02) - 0.08 * b.reel - bank + shiver * 0.5 + 0.4 * shift);
  rig.turn("chest", 0.17 * go + push * 0.5 + 0.03 * wave(0.16, 2) + 0.68 * leans(chest) + 0.028 * breath * calm + 0.035 * drift(time, seed + 2, 0.14) * calm, -0.17 * wave(0.05) * ahead + 0.5 * chest.reel - (0.2 + 0.07 * ease(0.3, 2, t)) * chest.stiff + 0.07 * drift(time, seed + 3, 0.12) * calm + 0.1 * chest.toss * (1 - chest.slump), -0.05 * wave(0.07) - 0.15 * go - bank * 0.5 - 0.2 * chest.reel + 0.05 * chest.slump + 0.14 * chest.stiff + 1.6 * shift);
  // His head keeps out of the light of the flame: it lies back, or to one side.
  rig.turn("head", -0.2 * go - push + 0.05 * wave(0.25, 2) + 0.42 * head.gather - 0.42 * Math.max(head.open, 1.15 * head.stiff) - 0.34 * head.toss + 0.2 * head.lands + 0.2 * head.slump - 0.52 * head.hurt - 0.42 * head.reel + 0.1 * melts + 0.02 * breath * calm,
    0.12 * wave(0.12) + 0.2 * drift(time, seed + 5, 0.19) * calm - 0.62 * head.reel + (0.24 + 0.1 * ease(0.4, 2.1, t)) * head.stiff, 0.06 * go + 0.06 * wave(0.14) - 0.46 * melts + 0.05 * drift(time, seed + 1, 0.2) * live - 0.56 * head.slump + 0.42 * head.reel - 0.2 * head.stiff + shiver);
  rig.size("mouth", 1 + 0.12 * spread, 1 + 0.07 * breath * calm + 0.07 * wave(0.1, 2) - 0.3 * b.gather + 0.42 * spread + 0.35 * b.toss * (1 - b.slump) + 0.3 * (b.hurt + b.reel), 1 + 0.05 * spread);

  const run = (n: number): { along: number; up: number } => {
    const p = at(n);
    if (p < STANDS) return { along: go * fed * STRIDE * (STANDS / 2 - p), up: 0 };
    // `stride` lands at the speed of the floor when half of a step stands; here the way back is longer in the air.
    const { along, up } = stride((p - STANDS) / (1 - STANDS));
    return { along: go * fed * STRIDE * STANDS * (along - 0.5), up: go * up };
  };
  for (const s of SIDES) {
    rig.turn(`rib${s}`, 0, s * (0.66 * spread + 0.22 * b.toss * (1 - 0.5 * b.slump) + 0.12 * go + 0.045 * breath * calm + 0.13 * calm - 0.12 * b.gather), s * 0.08 * spread);
    // ---- Knees: they stand where they stand, and shins lie behind them.
    const knee = run(s > 0 ? 0 : 0.5);
    const [x, y, z] = KNEE(s);
    const wide = lerp(x, s * 0.25, go) + s * 0.05 * b.sinks;
    const on: Vec3 = [wide + (knee.along / fed) * aside, y + 0.05 * knee.up, lerp(z, -0.1, go) + (knee.along / fed) * ahead];
    rig.move(`shin${s}`, on[0] - x, on[1] - y, on[2] - z).turn(`shin${s}`, 0.18 * knee.up, s * (0.03 * go - 0.1 * knee.up), 0);
    kneel(rig, s, on);

    // ---- Arms.
    const { shoulder, elbow, wrist } = ARMS[s]!;
    const lag = s > 0 ? 0.025 : 0;
    const hand = run(s > 0 ? 0.5 : 0);
    const flung = act === "heave" ? t - lag : 9;
    const landed: Vec3 = [s * 0.43, 0.215, 0.5];
    // Thrown from his ribs forwards and up, then down on both palms.
    const thrown: Vec3 = [s * flow([[0, 0.32], [0.12, 0.25], [0.26, 0.38], [0.33, 0.43]], flung), flow([[0, 0.78], [0.1, 0.95], [0.16, 0.86], [0.3, 0.215]], flung), flow([[0, 0.2], [0.13, 0.66], [0.2, 0.68], [0.31, 0.5]], flung)];
    const ribs = rig.point(`rib${s}`, [s * 0.055, 0.76, 0.14]);
    let to = act === "heave" ? thrown : wrist;
    let [floor, tears] = [s < 0 || act === "heave" ? 1 : 0, 0];
    if (go) [to, floor] = [[s * (0.37 + 0.05 * hand.up) + (hand.along / fed) * aside, 0.215 + 0.15 * hand.up, 0.145 + (hand.along / fed) * ahead], 1];
    if (act === "rest" || act === "rise") {
      // First he hangs on both, then one hand after the other comes back.
      const back = act === "rest" ? ease(s > 0 ? 0.5 : 0.72, s > 0 ? 1.1 : 1.12, t) : ease(s > 0 ? 0.4 : 0.62, s > 0 ? rise - 0.05 : 1.05, t);
      to = mix(landed, wrist, back);
      to = [to[0], to[1] + 0.075 * Math.sin(Math.PI * back) ** 2, to[2]];
      floor = s < 0 ? 1 : 1 - back;
    }
    if (act === "death") [to, floor] = [mix(wrist, [s * 0.62, 0.2, 0.42], b.sinks), s < 0 ? 1 : b.sinks];
    if (b.gather > 0) [to, floor] = [mix(to, [s * 0.21, 0.25, 0.17], b.gather), s < 0 ? 1 : Math.min(1, b.gather)];
    if (b.reel > 0) to = mix(to, s > 0 ? [0.68, 0.92, 0.2] : [-0.52, 0.215 + 0.12 * Math.sin(Math.PI * Math.min(1, b.reel)), 0.06], b.reel);
    // In the blow his hands are gone from the ribs before these have closed.
    tears = Math.min(1, act === "heave" ? 1 - ease(0, 0.17, t) : b.open);
    if (tears > 0) to = mix(to, [ribs[0] + s * 0.235, ribs[1] - 0.045, ribs[2] + 0.035], tears);
    // The cold takes him leaning on one hand, the other clawing at the air.
    if (b.stiff > 0 && s > 0) to = mix(to, [0.5, 1.2, 0.3], b.stiff);
    if (s > 0) to = [to[0], to[1] + calm * (1 - floor) * 0.03 * drift(time, seed + 7, 0.27), to[2] + calm * (1 - floor) * 0.035 * drift(time, seed + 9, 0.2)];
    const pole = mix(mix(mix(shoulder, wrist, 0.5), elbow, 4), [s * 1.7, 1.15, -0.45], tears);
    bendArm(rig, s, to, go ? [s * 1.3, 0.75, -0.9] : pole);
    const flat = facing(-1.16 + 0.24 * go * hand.up, s * 0.5, 0);
    const hangs = facing(ARMS[s]!.tilt[0], ARMS[s]!.tilt[1], 0);
    const way = hangs.clone().slerp(flat, floor).slerp(facing(-0.05, 0, -s * 1.72), tears).slerp(facing(-2.5, 0, -0.5), s > 0 ? b.stiff : 0).slerp(facing(-1.9, 0, s * 0.5), s > 0 ? 0.8 * b.reel : 0);
    if (act === "heave") way.slerp(facing(-1.95, -s * 0.35, 0), smooth(0, 0.1, flung) * (1 - smooth(0.14, 0.28, flung)));
    rig.turns[rig.at(`hand${s}`)]!.copy(turnOf(rig, `fore${s}`).invert().multiply(way).multiply(hangs.clone().invert()));
    rig.turn(`fing${s}`, 0.24 * go * hand.up + 0.35 * tears + 0.25 * b.gather + (s > 0 ? 0.55 * b.stiff + 0.3 * b.reel : 0) + (s > 0 ? calm * (1 - floor) * (0.1 + 0.12 * drift(time, seed + 11, 0.23)) : 0) - 0.35 * smooth(0.02, 0.1, flung) * (1 - smooth(0.16, 0.28, flung)));
  }

  // ---- What hangs on him hangs straight down, comes late and swings on.
  const lead = (at_: number): number => leans(does(act, at_));
  const quiet = act === "idle" || act === "crawl";
  const [slow, quick] = [1.3, 2].map((hz) => (quiet ? 0 : lead(t) - swing(lead, t, { hz, damp: 0.28 }))) as [number, number];
  const parents = new Map<string, Quaternion>();
  DRIPS.forEach(({ bone, name, long }, i) => {
    if (!name) return;
    if (!parents.has(bone)) parents.set(bone, turnOf(rig, bone).invert());
    const own = long > 0.16 ? slow : quick;
    const x = 0.2 * go * ahead + 0.12 * wave(0.1 + i * 0.03, 2) + 1.1 * own * (1 - 0.8 * b.stiff) + push * 1.5 + live * 0.05 * drift(time, seed + i, 0.4);
    const z = -0.2 * go * aside + 0.14 * wave(0.2 + i * 0.03) + live * 0.05 * drift(time, seed + i + 20, 0.33) + 0.3 * (b.reel - head.reel);
    rig.turns[rig.at(name)]!.copy(parents.get(bone)!).multiply(facing(x, 0, z));
  });
  // The flame stands upright whatever he does, and lies back from the draught.
  const flicker = 0.6 * Math.sin(time * 17 + seed) + 0.4 * Math.sin(time * 27.3 + seed * 2);
  const out = act === "broken" ? ease(0.02, 0.16, t) * (1 - ease(TALLOW.brittle - 0.42, TALLOW.brittle - 0.12, t)) : 0;
  const high = (1 + 0.07 * flicker + 0.22 * spread - 0.25 * b.gather - 0.3 * b.hurt - 0.2 * b.reel) * (1 - 0.7 * out);
  // As he melts it is the last of him that stands: a light on a puddle.
  const low = Math.max(0.03, 1 - 0.955 * b.sinks);
  rig.size("flame", (1 - 0.04 * flicker + 0.12 * spread) * (1 - 0.6 * out), (high * (1 + 0.3 * b.sinks)) / low, (1 - 0.04 * flicker + 0.12 * spread) * (1 - 0.6 * out));
  const draught = facing(-0.22 * go * ahead - 0.9 * quick + 0.06 * drift(time, seed, 1.1), 0, 0.2 * go * aside + 0.07 * drift(time, seed + 2, 0.9));
  rig.turns[rig.at("flame")]!.copy(turnOf(rig, "chest").invert().slerp(new Quaternion(), 0.25 * (1 - b.sinks))).multiply(draught);

  // What runs from his fingers as long as he holds still, and the wax he kneels in.
  const tip = rig.point("fing1", TIP);
  const runs = (act === "idle" || act === "rest" ? (act === "rest" ? ease(0.82, 1.22, t) : 1) * smooth(0.36, 0.28, tip[1]) * smooth(0.14, 0.2, tip[1]) : 0) + 1e-3;
  const near = act === "idle" || act === "rest" ? 1 : 0;
  rig.move("stream", (tip[0] - TIP[0]) * near, near ? 0 : 0.03, (tip[2] - TIP[2]) * near).size("stream", runs, Math.max(1e-3, (tip[1] / TIP[1]) * Math.min(1, runs * 4)), runs);
  const lying = go ? 1e-3 : act === "rise" ? lerp(1, 1.45, b.sinks) : 1 + 0.01 * breath * live + 0.7 * b.sinks;
  // Out of sight it is above the floor, within him.
  rig.move("pool", 0, go ? 0.3 : 0, 0).size("pool", lying, go ? 1e-3 : 1, lying);
  // Before the first of the crust is seen it has its full breadth, and it loses it after the last.
  const crust = Math.max(1, SMALL * ease(0, 0.12, b.stiff));
  for (const { name } of rig.bones) if (name.startsWith("cold-")) rig.size(name, crust, 1, crust);
  // He comes up out of a puddle, and goes down into one.
  // Shattered he is gone at once: his pieces fly in the effects.
  const whole = act === "death" && own?.cold ? Math.max(1e-3, 1 - smooth(0.02, 0.09, t)) : 1;
  rig.size("root", fed * whole * (1 + 0.25 * b.sinks), fed * whole * low, fed * whole * (1 + 0.25 * b.sinks));
};
