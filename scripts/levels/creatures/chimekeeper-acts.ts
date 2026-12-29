import "../../../src/levels/foes";
import { Euler, Matrix4, Quaternion } from "three";
import { CHIME, chimekeeper } from "../../../src/levels/foes/chimekeeper";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { BONES, type Clip, play } from "./chimekeeper-body";
import { drift, ease, flow, stride, swing } from "./motion";

/** How the Chime-Keeper moves: his four blows are clips, led along his rules' own seconds; all the rest is worked out here. He moves as a clock does, tooth by tooth. */

const { cleave, sweep, stomp, bash, cogs } = CHIME;
const { rise, stagger, flinch } = chimekeeper.tune;
/** Seconds into his fall: he gives at the knees, lies there, and is gone. */
export const DIES = { gives: 0.75, lands: 1.3, seconds: 2.5 } as const;
export const RISES = [0.22, 0.52, 0.82, 1.1] as const;

/** For each blow: the second of the rules, and the second of the clip that belongs to it. Between them it flows; every warning ends in a held breath. */
type Lead = readonly (readonly [second: number, clip: number])[];
const LEADS: Readonly<Record<string, { clip: Clip; lead: Lead }>> = {
  cleave: { clip: "hour_cleave", lead: [[0, 0.22], [0.5, 0.78], [0.66, 0.98], [cleave.warn - 0.04, 1.1], [cleave.hits - 0.06, 1.3], [cleave.hits, 1.42], [cleave.hits + 0.08, 1.52], [1.3, 1.9], [cleave.ends + 0.2, 2.75]] },
  sweep: { clip: "pendulum_sweep", lead: [[0, 0.38], [0.45, 0.92], [0.64, 1.14], [sweep.warn - 0.04, 1.3], [sweep.hits - 0.05, 1.45], [sweep.hits, 1.53], [sweep.hits + 0.09, 1.7], [1.3, 2.05], [sweep.ends + 0.2, 2.9]] },
  stomp: { clip: "chime_stomp", lead: [[0, 0.24], [0.42, 0.66], [stomp.warn - 0.03, 0.92], [stomp.hits - 0.04, 1.02], [stomp.hits, 1.12], [stomp.hits + 0.08, 1.22], [1.35, 1.65], [stomp.ends + 0.2, 2.6]] },
  bash: { clip: "mirror_bash", lead: [[0, 0.12], [0.42, 0.52], [bash.warn, 0.62]] },
  bashed: { clip: "mirror_bash", lead: [[0, 0.78], [bash.hits - 0.02, 0.96], [bash.hits + 0.06, 1.08], [bash.ends - 0.25, 1.4], [bash.missed + 0.15, 2.1]] },
};
const led = (act: string, t: number): number => flow(LEADS[act]!.lead, t);

export const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 4, loops: true }, walk: { seconds: 0.9, loops: true }, rise: { seconds: rise, loops: false },
  windup: { seconds: cogs.warn, loops: false }, throw: { seconds: cogs.ends, loops: false }, volley: { seconds: cogs.twice, loops: false },
  cleave: { seconds: cleave.ends, loops: false }, sweep: { seconds: sweep.ends, loops: false }, stomp: { seconds: stomp.ends, loops: false },
  bash: { seconds: bash.warn, loops: false }, charge: { seconds: 0.4, loops: true }, bashed: { seconds: bash.missed, loops: false },
  flinch: { seconds: flinch, loops: false }, stagger: { seconds: stagger, loops: false }, death: { seconds: DIES.seconds, loops: false },
};

// ---------- What he stands on ----------

const at = (name: string): Vec3 => BONES.find((bone) => bone.name === name)!.at;
interface Leg { upper: string; lower: string; foot: string; stands: Vec3; pole: Vec3; late: number }
const LEGS: readonly Leg[] = [
  { upper: "leg_l_upper", lower: "leg_l_lower", foot: "foot_l", stands: at("foot_l"), pole: [-1.4, 0.75, 0.9], late: 0 },
  { upper: "leg_r_upper", lower: "leg_r_lower", foot: "foot_r", stands: at("foot_r"), pole: [1.4, 0.75, 0.7], late: 0.5 },
];
const HAND = at("hand");
export const CLAW: Vec3 = [-0.62, 0.7, 0.355];

/** Bends a leg so that its hoof is there, and keeps the hoof level, or tipped by `tip`. */
function stand(rig: Rig, { upper, lower, foot, stands, pole }: Leg, to: Vec3, tip = 0): void {
  rig.reach(upper, lower, stands, to, pole);
  const under = new Quaternion().setFromRotationMatrix(rig.world(lower, new Matrix4()));
  rig.turn(foot, tip);
  const own = rig.turns[rig.at(foot)]!;
  own.premultiply(under.invert());
}
/** Where a hoof is while he goes: `long` metres for both steps, on the ground for half of them. */
function step({ stands, late }: Leg, moment: Moment, long: number, high: number): { to: Vec3; tip: number } {
  const { ahead, left } = moment.speed;
  const fast = Math.hypot(ahead, left);
  const [z, x] = fast > 0.05 ? [ahead / fast, left / fast] : [1, 0];
  const phase = ((((moment.trod ?? moment.way) / long + late) % 1) + 1) % 1;
  const reach = long / 4;
  if (phase < 0.5) {
    const on = reach * (1 - 4 * phase);
    return { to: [stands[0] + x * on, stands[1], stands[2] + z * on], tip: 0 };
  }
  const { along, up } = stride((phase - 0.5) * 2);
  const on = reach * (2 * along - 1);
  return { to: [stands[0] + x * on, stands[1] + up * high, stands[2] + z * on], tip: 0.5 * up * (1 - along * 1.6) };
}
const WALK = { long: 1.75, high: 0.2 } as const;
const CHARGE = { long: 2.3, high: 0.3 } as const;

/** The claw goes to a place of his own metres; `turn` is how the hand hangs on it. */
function claw(rig: Rig, to: Vec3, pole: Vec3, turn: Vec3 = [0, 0, 0]): void {
  rig.reach("arm_upper", "arm_lower", HAND, to, pole);
  rig.turn("hand", ...turn);
}
const ELBOW: Vec3 = [-1.6, 1.0, -0.3];
/** A wheel that waits, and then jumps on by a tooth: 0 to 1 for every whole of `x`. */
const tooth = (x: number): number => Math.floor(x) + ease(0.62, 1, x - Math.floor(x));
/** To and fro by teeth, as an escapement goes. */
const sway = (x: number): number => { const n = Math.floor(x); return (n % 2 ? -1 : 1) * (2 * (tooth(x) - n) - 1); };
const trail = (rig: Rig, moment: Moment, swings: number): void => {
  const hangs = -0.05 * moment.speed.ahead;
  rig.turn("pendulum", hangs * 0.6, 0, swings);
  rig.turn("cloth", hangs + 0.05 * drift(moment.time, moment.seed, 0.5), 0, swings * 0.3);
};

// ---------- What is no clip ----------

function idle(rig: Rig, { time, seed }: Moment): void {
  const beat = sway(time * 1.6 + seed);
  rig.move("pelvis", 0.02 * beat, -0.05 + 0.012 * drift(time, seed), 0);
  rig.turn("pelvis", 0.06, 0.05 * beat, -0.025 * beat);
  rig.turn("torso", 0.06, 0.09 * drift(time, seed + 2), 0.03 * beat);
  rig.turn("head", -0.06, -0.12 * beat, 0.16 * sway(time * 0.8 + seed));
  rig.turn("door", 0, 0.12 + 0.1 * beat, 0);
  rig.turn("pendulum", 0, 0, 0.3 * Math.sin((time * 1.6 + seed) * Math.PI));
  rig.turn("cloth", 0.03 * drift(time, seed, 0.5), 0, 0.03 * beat);
  claw(rig, [-0.62 + 0.02 * beat, 1.02 + 0.03 * drift(time, seed + 5), 0.46], ELBOW, [-0.5, 0, 0.12 * beat]);
  for (const leg of LEGS) stand(rig, leg, leg.stands);
}

/** He lurches: the case falls onto each hoof and is caught, and the dial stays on him. */
function walk(rig: Rig, moment: Moment): void {
  const { time, seed } = moment;
  const phase = (moment.trod ?? moment.way) / WALK.long;
  const [side, fall] = [Math.sin(phase * Math.PI * 2), Math.cos(phase * Math.PI * 4)];
  const goes = Math.max(-1, Math.min(1.3, moment.speed.ahead / chimekeeper.tune.speed));
  const turning = Math.max(-2, Math.min(2, moment.turning ?? 0));
  rig.move("pelvis", 0.05 * side, -0.1 + 0.028 * fall, 0.05 * goes);
  rig.turn("pelvis", 0.17 * goes + 0.02 * fall, 0.13 * side, 0.075 * side - 0.03 * turning);
  rig.turn("torso", 0.12 * goes, -0.2 * side + 0.05 * turning, -0.09 * side);
  rig.turn("head", -0.22 * goes, 0.08 * side, 0.12 * sway(phase * 2 + seed));
  rig.turn("door", 0, 0.15 + 0.15 * side, 0);
  trail(rig, moment, 0.42 * Math.sin(phase * Math.PI * 2 - 0.7));
  // The claw is up already: he has not come to talk.
  claw(rig, [-0.64, 1.2 + 0.05 * fall, 0.42 - 0.14 * side], ELBOW, [-0.85 + 0.06 * drift(time, seed, 1.4), 0, 0.1 * side]);
  for (const leg of LEGS) {
    const { to, tip } = step(leg, moment, WALK.long, WALK.high);
    stand(rig, leg, to, tip);
  }
}

/** He reaches into his own chest, takes the wheels out, and holds them far out to his side: arm, claw and wheels stand clear of him for as long as it is a warning. */
function windup(rig: Rig, t: number, moment: Moment): void {
  const [takes, back] = [ease(0, 0.26, t), ease(0.32, 0.66, t)];
  const shakes = 0.012 * Math.sin(t * 70) * smooth(0.62, 0.7, t);
  rig.move("pelvis", lerp(0.02, -0.14, back), -0.06 - 0.12 * back, lerp(0, -0.1, back));
  rig.turn("pelvis", lerp(0.12 * takes, -0.1, back), -0.2 * back, 0.1 * back);
  rig.turn("torso", lerp(0.34 * takes, -0.1, back), -0.3 * back + shakes, 0.1 * back);
  // The case turns away, the dial does not.
  rig.turn("head", lerp(0.3 * takes, 0.05, back), 0.42 * back, -0.16 * back);
  rig.turn("door", 0, 0.6 * smooth(0, 0.16, t) - 0.2 * back, 0);
  trail(rig, moment, swing((s) => -0.5 * ease(0.32, 0.66, s), t, { hz: 1.4, damp: 0.25 }));
  const to: Vec3 = [flow([[0, -0.6], [0.26, -0.24], [0.42, -0.66], [0.66, -1.14]], t), flow([[0, 1.05], [0.26, 1.26], [0.42, 1.2], [0.66, 1.5]], t), flow([[0, 0.45], [0.26, 0.5], [0.42, 0.44], [0.66, -0.2]], t)];
  claw(rig, to, [-1.4, 0.7, 0.1 - 0.5 * back], [lerp(-1.1 * takes, -0.2, back), 0, lerp(0.9 * takes, -0.15, back)]);
  for (const leg of LEGS) {
    const goes = leg.late ? ease(0.34, 0.66, t) : 0;
    stand(rig, leg, [leg.stands[0], leg.stands[1] + 0.16 * Math.sin(goes * Math.PI), leg.stands[2] + 0.34 * goes]);
  }
}
/** The arm shoots out straight and points after them. With `again` it comes back from his other side with two more. */
function throws(rig: Rig, t: number, moment: Moment, again: boolean): void {
  const { leaves } = cogs;
  const ends = again ? cogs.twice : cogs.ends;
  const goes = 1 - ease(ends - 0.42, ends + 0.05, t);
  // -1 wound up to his right, 1 swung through to his left.
  const turn = again
    ? flow([[0, -1], [leaves, 0.35], [0.26, 0.85], [0.44, 1.15], [cogs.again - 0.12, 1.1], [cogs.again, -0.2], [cogs.again + 0.12, -0.75], [0.95, -0.7], [ends, 0]], t)
    : flow([[0, -1], [leaves, 0.35], [0.26, 0.8], [0.42, 0.75], [ends, 0]], t);
  const out = again ? Math.max(1 - ease(leaves + 0.08, 0.4, t), ease(cogs.again - 0.12, cogs.again, t) * goes) * (t < leaves ? ease(0, leaves, t) : 1) : ease(0, leaves, t) * goes;
  rig.move("pelvis", 0.12 * turn * goes, -0.06 - 0.12 * goes, 0.14 * out - 0.1 * (1 - ease(0, leaves, t)));
  rig.turn("pelvis", 0.12 * out - 0.1 * (1 - ease(0, leaves, t)), 0.22 * turn * (0.3 + 0.7 * goes), -0.09 * turn);
  rig.turn("torso", 0.2 * out - 0.06, 0.32 * turn * goes, -0.12 * turn * goes);
  rig.turn("head", -0.16 * out, -0.44 * turn * goes, 0.14 * turn);
  rig.turn("door", 0, 0.4 * goes, 0);
  trail(rig, moment, swing((s) => (again ? flow([[0, -0.5], [leaves, 0.4], [0.44, 0.5], [cogs.again, -0.4], [ends, 0]], s) : flow([[0, -0.5], [leaves, 0.5], [ends, 0]], s)), t, { hz: 1.4, damp: 0.25 }));
  const wide = again && t > 0.26 ? smooth(0.26, 0.44, t) * (1 - ease(cogs.again - 0.12, cogs.again, t)) : 0;
  const to: Vec3 = [
    lerp(lerp(-0.62, lerp(-1.14, 0.12, smooth(-1, 1, turn)), goes), 0.42, wide),
    lerp(lerp(lerp(1.05, 1.5, goes * (1 - ease(0, leaves, t))), 1.3, out), 1.15, wide),
    lerp(lerp(0.45, lerp(-0.2, 1.08, smooth(-0.9, 0.3, turn)), Math.max(out, 1 - ease(0, leaves, t))), 0.62, wide),
  ];
  claw(rig, to, [-1.2, 0.7, 0.1], [lerp(-0.5, lerp(-0.2, -0.5, ease(0, leaves, t)), goes), 0, lerp(-0.15 * (1 - ease(0, leaves, t)), 0.9, wide)]);
  for (const leg of LEGS) {
    const back = leg.late ? 1 - ease(ends - 0.36, ends, t) : 0;
    stand(rig, leg, [leg.stands[0], leg.stands[1] + (back > 0 && back < 1 ? 0.13 * Math.sin(back * Math.PI) : 0), leg.stands[2] + 0.34 * back]);
  }
}

/** Head down behind the dial, as fast as his legs go. */
function charge(rig: Rig, moment: Moment): void {
  play(rig, "mirror_bash", 0.62);
  const phase = (moment.trod ?? moment.way) / CHARGE.long;
  const side = Math.sin(phase * Math.PI * 2);
  rig.move("pelvis", 0.04 * side, -0.16 + 0.04 * Math.cos(phase * Math.PI * 4), 0.16);
  rig.turn("pelvis", 0.36, 0.1 * side, 0.07 * side);
  trail(rig, moment, 0.5 * side);
  for (const leg of LEGS) {
    const { to, tip } = step(leg, moment, CHARGE.long, CHARGE.high);
    stand(rig, leg, to, tip * 1.4);
  }
}

/** Folded up like something that was put away; tooth by tooth he stands. */
function rises(rig: Rig, t: number, moment: Moment): void {
  const up = RISES.reduce((sum, on) => sum + ease(on - 0.14, on + 0.04, t), 0) / RISES.length;
  const down = 1 - up;
  const calm = ease(rise - 0.3, rise, t);
  rig.move("pelvis", 0.02, -0.05 - 0.36 * down, -0.16 * down);
  rig.turn("pelvis", 0.06 + 0.62 * down, 0.2 * Math.sin(up * 9) * down, 0.08 * down);
  rig.turn("torso", 0.06 + 0.5 * down, -0.25 * down, 0.1 * Math.sin(up * 12) * down);
  rig.turn("head", 0.5 * down - 0.35 * smooth(0.95, 1.15, t) * (1 - calm), 0, 0.5 * down + 0.3 * Math.sin((t - 1.1) * 26) * smooth(1.1, 1.15, t) * (1 - calm));
  rig.turn("door", 0, 0.7 * smooth(1, 1.12, t) * (1 - calm), 0);
  trail(rig, moment, swing((s) => 0.5 * Math.sin(8 * s) * (s < 1.1 ? 1 : 0), t, { hz: 1.2, damp: 0.2 }));
  claw(rig, [-0.68, lerp(1.02, 0.5, down), lerp(0.46, 0.66, down)], ELBOW, [lerp(-0.5, 0.4, down), 0, 0]);
  for (const leg of LEGS) stand(rig, leg, leg.stands);
}

/** The wheels have jammed: it throws him back, the door flies open, and he hangs over his own knees until they turn again. */
function jams(rig: Rig, t: number, moment: Moment): void {
  const struck = 1 - ease(0.08, 0.34, t);
  const hangs = ease(0.12, 0.42, t) * (1 - ease(stagger - 0.42, stagger, t));
  const grinds = hangs * 0.05 * Math.sin(t * 46) * (Math.sin(t * 7.5) > 0.2 ? 1 : 0);
  rig.move("pelvis", 0.05 * hangs, -0.05 - 0.27 * hangs, -0.16 * struck * ease(0, 0.06, t) - 0.12 * hangs);
  rig.turn("pelvis", 0.06 - 0.4 * struck * ease(0, 0.06, t) + 0.34 * hangs, 0.14 * hangs + grinds, 0.13 * hangs);
  rig.turn("torso", 0.06 - 0.3 * struck * ease(0, 0.06, t) + 0.42 * hangs, 0.12 * hangs, 0.16 * hangs + grinds);
  rig.turn("head", 0.3 * hangs - 0.3 * struck, 0, 0.55 * hangs + grinds * 3);
  rig.turn("door", 0, swing((s) => (s > 0.03 ? 0.8 : 0) * (1 - ease(stagger - 0.4, stagger - 0.1, s)), t, { hz: 2, damp: 0.25 }), 0);
  trail(rig, moment, swing((s) => (s > 0 && s < 0.2 ? 1.1 : 0), t, { hz: 1.1, damp: 0.12 }));
  claw(rig, [lerp(-0.62, -0.72, hangs), lerp(1.02, 0.5, hangs) + 0.4 * struck * ease(0, 0.06, t), lerp(0.46, 0.3, hangs)], ELBOW, [lerp(-0.5, 0.2, hangs), 0, 0]);
  for (const leg of LEGS) stand(rig, leg, leg.stands);
}

/** He strikes once more, all his hours at once; then his knees give, and he lies on his dial. */
function dies(rig: Rig, t: number, moment: Moment): void {
  const chimes = Math.sin(t * 38) * smooth(0, 0.1, t) * (1 - smooth(DIES.gives - 0.05, DIES.gives + 0.1, t));
  const knees = ease(0.5, DIES.gives + 0.25, t);
  const falls = Math.min(1, Math.max(0, (t - DIES.gives) / (DIES.lands - DIES.gives))) ** 2.2;
  const again = 0.09 * Math.sin(Math.min(1, Math.max(0, (t - DIES.lands) / 0.26)) * Math.PI);
  rig.move("pelvis", 0.03 * chimes, lerp(-0.05 - 0.36 * knees, -0.5, falls) + 0.4 * again, lerp(-0.1 * knees, 0.25, falls));
  rig.turn("pelvis", lerp(-0.22 * smooth(0, 0.2, t) + 0.34 * knees, 1.42, falls) - again, 0.1 * chimes, 0.05 * chimes);
  rig.turn("torso", lerp(-0.2 * smooth(0, 0.2, t), 0.05, falls), 0.12 * chimes, 0.06 * chimes);
  rig.turn("head", lerp(-0.2, -0.3, falls), 0, 0.35 * chimes + 0.4 * falls);
  rig.turn("door", 0, 0.8 * smooth(0, 0.16, t) * (1 - falls), 0);
  trail(rig, moment, 0.5 * chimes);
  claw(rig, [lerp(-0.7, -0.85, falls), lerp(1.25 - 0.5 * knees, 0.3, falls), lerp(0.35, 1.1, falls)], ELBOW, [-0.6 * (1 - falls), 0, 0]);
  for (const leg of LEGS) stand(rig, leg, [leg.stands[0], leg.stands[1], leg.stands[2] - 0.3 * falls], 0.7 * falls);
}

function flinches(rig: Rig, t: number, moment: Moment): void {
  idle(rig, moment);
  const back = Math.sin(Math.min(1, t / flinch) * Math.PI);
  rig.turn("pelvis", 0.06 - 0.16 * back, 0.1 * back, 0);
  rig.turn("head", -0.2 * back, 0, 0.3 * back);
  for (const leg of LEGS) stand(rig, leg, leg.stands);
}

/** A blow as it was animated. While he still comes on his hooves go with the ground; then they stand where the clip has them. */
function strikes(rig: Rig, act: string, t: number, moment: Moment): void {
  play(rig, LEADS[act]!.clip, led(act, t));
  const comes = act === "cleave" || act === "sweep" ? 1 - smooth(0.36, 0.6, t) : act === "bash" ? 1 - smooth(0.05, 0.25, t) : 0;
  if (comes > 0) for (const leg of LEGS) {
    const own = rig.point(leg.foot, leg.stands);
    const { to } = step(leg, moment, WALK.long, WALK.high);
    stand(rig, leg, [0, 1, 2].map((k) => lerp(own[k]!, to[k]!, comes)) as unknown as Vec3);
  }
  if (act !== "bash") return;
  // A bull before it runs: the case sinks back on its haunches, the dial goes down, and one hoof scrapes.
  const k = smooth(0.06, 0.34, t);
  const own = LEGS.map((leg) => rig.point(leg.foot, leg.stands));
  const pelvis = rig.at("pelvis");
  rig.moves[pelvis]!.y -= 0.17 * k;
  rig.moves[pelvis]!.z -= 0.2 * k;
  rig.turns[pelvis]!.multiply(new Quaternion().setFromEuler(new Euler(0.2 * k, 0, 0)));
  rig.turns[rig.at("torso")]!.multiply(new Quaternion().setFromEuler(new Euler(0.3 * k, 0, 0)));
  const scrape = Math.max(0, Math.sin((t - 0.12) * 21)) * smooth(0.1, 0.2, t) * (1 - smooth(0.52, 0.62, t));
  LEGS.forEach((leg, i) => stand(rig, leg, [own[i]![0], own[i]![1] + (leg.late ? 0.1 * scrape : 0), own[i]![2] - (leg.late ? 0.3 * k * (1 - scrape) : 0)]));
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  switch (act) {
    case "idle": return idle(rig, moment);
    case "walk": return walk(rig, moment);
    case "charge": return charge(rig, moment);
    case "windup": return windup(rig, t, moment);
    case "throw": case "volley": return throws(rig, t, moment, act === "volley");
    case "rise": return rises(rig, t, moment);
    case "stagger": return jams(rig, t, moment);
    case "flinch": return flinches(rig, t, moment);
    case "death": return dies(rig, t, moment);
    default: return strikes(rig, act, t, moment);
  }
}

export function glow(act: string, t: number, { time, seed }: Moment): Glow {
  const beat = Math.max(0, Math.sin((time * 1.6 + seed) * Math.PI * 2)) ** 6;
  const open = (from: number, to: number): number => 1.2 + 1.1 * smooth(0, from, t) * (1 - smooth(to, to + 0.4, t)) + 0.2 * beat;
  const heat = (hits: number): number => 0.25 + 1.9 * smooth(0.1, hits, t) * (1 - smooth(hits + 0.1, hits + 0.45, t));
  switch (act) {
    case "rise": return { weak: 0.2 + 1.6 * smooth(1, 1.12, t), threat: 0.2, gone: 0 };
    case "windup": return { weak: open(0.2, cogs.warn), threat: 0.4 + 1.8 * smooth(0.2, 0.5, t), gone: 0 };
    case "throw": return { weak: 1.4 - 0.3 * smooth(0, 0.4, t), threat: 2.2 * (1 - smooth(cogs.leaves, 0.4, t)) + 0.25, gone: 0 };
    case "volley": return { weak: 1.6, threat: 2.2 * (1 - smooth(cogs.again, cogs.again + 0.3, t)) + 0.25, gone: 0 };
    case "cleave": return { weak: open(0.3, cleave.warn), threat: heat(cleave.hits), gone: 0 };
    case "sweep": return { weak: open(0.3, sweep.warn), threat: heat(sweep.hits), gone: 0 };
    case "stomp": return { weak: open(0.3, stomp.warn), threat: heat(stomp.hits), gone: 0 };
    case "bash": return { weak: open(0.25, bash.warn), threat: heat(bash.warn), gone: 0 };
    case "charge": return { weak: 1.5, threat: 2.2, gone: 0 };
    case "bashed": return { weak: 1.3 + 0.5 * smooth(0.2, 0.4, t), threat: 0.25 + 1.9 * (1 - smooth(0.15, 0.4, t)), gone: 0 };
    case "stagger": return { weak: 2.2 + 0.5 * Math.sin(t * 40) * (1 - smooth(0.2, 0.6, t)), threat: 0.1, gone: 0 };
    case "death": return { weak: 2.6 * (1 - smooth(DIES.lands, DIES.lands + 0.5, t)), threat: 0.1, gone: smooth(DIES.lands + 0.15, DIES.seconds, t) };
    default: return { weak: 1.1 + 0.4 * beat, threat: 0.25, gone: 0 };
  }
}
