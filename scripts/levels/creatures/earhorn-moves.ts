import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { climbs, songOf, TAPS, wants } from "./earhorn-acts";
import { ANKLE, ELBOW, FINGERS, GRIP, HIP, KNEE, luck, SHOULDER, TIP, timing, WRIST } from "./earhorn-rig";
import { drift, ease, flow, swing } from "./motion";
import { mix, SIDES, TURN } from "./terror-kit";

/** Puts the Eavesdropper where its acts want it: hips first, then chest, hood and horn, hands and rags a moment later each. Feet and cane stand on the floor by themselves. */

export interface Told { heard: number }

/** Metres of one round of its hobble: two steps and the cane. */
const STRIDE = timing.tune.speed * timing.round;
/** Which way it goes over the floor, as [ahead, left]; straight ahead when it hardly goes. */
const wayOf = ({ ahead, left }: Moment["speed"]): [number, number] => { const fast = Math.hypot(ahead, left); return fast < 0.05 ? [1, 0] : [ahead / fast, left / fast]; };
const part = (x: number): number => x - Math.floor(x);

/** Something that is carried from place to place, `on` the floor for that share of a round: how far along it is, in rounds, and how high. */
function carried(phase: number, on: number): { k: number; along: number; up: number } {
  const k = part(phase);
  if (k < on) return { k, along: on / 2 - k, up: 0 };
  // It leaves the floor and comes down on it with the speed of the floor, so nothing jolts.
  const u = (k - on) / (1 - on), far = on / 2 + 0, slow = -(1 - on);
  const [u2, u3] = [u * u, u * u * u];
  return { k, along: -far * (2 * u3 - 3 * u2 + 1) + far * (3 * u2 - 2 * u3) + slow * (u3 - 2 * u2 + u + u3 - u2), up: Math.sin(Math.PI * u) ** 2 * (1.2 - 0.4 * u) };
}
const hop = (from: number, to: number, t: number): { k: number; up: number } => { const k = ease(from, to, t); return { k, up: Math.sin(Math.PI * k) ** 2 }; };

/** Where an ankle is from where it was modelled, and how far its heel is up. */
function foot(act: string, t: number, s: number, { way, trod = way, speed }: Moment): { at: Vec3; pitch: number } {
  let at: Vec3 = [0, 0, 0], pitch = 0;
  if (act === "walk") {
    const [ahead, left] = wayOf(speed);
    // The left one is stiff: it comes down with the cane and is soon off the floor again. The right one carries it.
    const { k, along, up } = carried(trod / STRIDE + (s > 0 ? 0 : 0.52), s > 0 ? 0.46 : 0.52);
    pitch = flow([[0, -0.24], [0.09, 0], [0.26, 0], [0.5, 0.5], [0.62, 0.55], [0.86, -0.2], [1, -0.24]], k) * ahead;
    at = [along * STRIDE * left - s * 0.03, up * (s > 0 ? 0.085 : 0.12), along * STRIDE * ahead + (s > 0 ? -0.05 : 0.13)];
  }
  const song = songOf(act, t);
  if (song >= 0) {
    // It sets its feet apart before it plays, and draws them together when it is done.
    const [out, home] = s > 0 ? [hop(0.36, 0.58, song), hop(2.36, 2.66, song)] : [hop(0.5, 0.74, song), hop(2.1, 2.42, song)];
    const k = out.k - home.k;
    at = [s * 0.05 * k, 0.05 * (out.up + home.up), (s > 0 ? 0.02 : -0.13) * k];
    pitch = 0.3 * (out.up + home.up);
  }
  if (act === "stagger" && s < 0) { const [a, b] = [hop(0.02, 0.24, t), hop(0.48, 0.76, t)]; at = [-0.05 * (a.k - b.k), 0.07 * (a.up + b.up), -0.19 * (a.k - b.k)]; pitch = 0.3 * b.up; }
  if (act === "broken") {
    const [a, b] = s > 0 ? [hop(0.68, 0.96, t), hop(1.78, 2.06, t)] : [hop(0.03, 0.24, t), hop(1.9, 2.2, t)];
    at = [s * 0.06 * (a.k - b.k), 0.06 * (a.up + b.up), (s > 0 ? -0.06 : -0.17) * (a.k - b.k)];
    pitch = 0.3 * (a.up + b.up);
  }
  if (act === "rise") at = [0, Math.min(0, climbs(t - 0.015)) + 0.09 * flow([[0.8, 0], [0.98, 1], [1.15, 0]], t - (s > 0 ? 0.05 : 0)), 0];
  if (act === "death") { const k = ease(0.22, 0.64, t); at = [s * 0.05 * k, 0, -0.07 * k]; pitch = 0.85 * k; }
  // It rolls over its ball or lands on its heel, and what touches the floor stays where it is.
  const [c, n] = [Math.cos(pitch), Math.sin(pitch)], pivot = pitch > 0 ? 0.14 : -0.08;
  return { at: [at[0], at[1] + 0.1 * (c - 1) + pivot * n, at[2] + 0.1 * n + pivot * (1 - c)], pitch };
}

/** Where the tip of the cane is, from where it was modelled. */
function tip(act: string, t: number, { way, trod = way, speed }: Moment): Vec3 {
  if (act === "walk") {
    const [ahead, left] = wayOf(speed);
    const { along, up } = carried(trod / STRIDE + 0.03, 0.5);
    return [along * STRIDE * left - 0.02 * up, 0.12 * up, along * STRIDE * ahead + 0.02];
  }
  const song = songOf(act, t);
  if (song >= 0) {
    const taps = TAPS.reduce((sum, at) => sum + flow([[at - 0.1, 0], [at - 0.045, 1], [at, 0]], song), 0);
    const [out, home] = [hop(0.5, 0.74, song), hop(2.5, 2.8, song)], k = out.k - home.k;
    return [-0.09 * k, 0.06 * taps + 0.08 * out.up + 0.06 * home.up, 0.04 * k];
  }
  if (act === "stagger") { const [a, b] = [hop(0.05, 0.26, t), hop(0.5, 0.76, t)]; return [-0.14 * (a.k - b.k), 0.12 * a.up + 0.06 * b.up, -0.2 * (a.k - b.k)]; }
  if (act === "broken") { const [a, b, c] = [hop(0.04, 0.3, t), hop(0.62, 0.92, t), hop(1.86, 2.16, t)]; return [-0.12 * (a.k - b.k) + 0.2 * (b.k - c.k), 0.16 * a.up + 0.1 * b.up + 0.06 * c.up, -0.1 * (a.k - b.k) - 0.1 * (b.k - c.k)]; }
  // It is thrust up out of the floor, a little too far, and set down.
  if (act === "rise") return [0, flow([[0, -1.6], [0.28, 0.07], [0.42, 0]], t), 0];
  if (act === "death") { const k = ease(0.2, 0.7, t); return [-0.05 * k, 0.02 * k, 0.16 * k]; }
  return [0, 0, 0];
}

/** What it listens to just now, -1 to 1: a quick turn to somewhere else, a little too far, and then it holds quite still. */
function ear(time: number, seed: number, every: number): number {
  const n = Math.floor(time / every), at = (i: number): number => luck(i, seed) * 2 - 1;
  return lerp(at(n - 1), at(n), flow([[0, 0], [0.24, 1.07], [0.4, 1]], time - n * every));
}

const [v, w, m] = [new Vector3(), new Vector3(), new Matrix4()];
const turnOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(rig.world(bone, m));
const euler = (x: number, y: number, z: number): Quaternion => new Quaternion().setFromEuler(new Euler(x, y, z, "ZYX"));
const far = (a: Vec3, b: Vec3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** A limb that is almost stretched out is pulled a little out of its joint: so its elbow or knee never snaps straight. */
function gives(rig: Rig, parent: string, bone: string, joint: Vec3, length: number, goal: Vec3): void {
  const at = rig.point(bone, joint);
  v.set(goal[0] - at[0], goal[1] - at[1], goal[2] - at[2]);
  const long = v.length(), [near, most] = [length * 0.88, length * 0.985];
  if (long < near) return;
  const pull = Math.min(0.14, long - near - (most - near) * (1 - Math.exp(-(long - near) / (most - near))));
  v.multiplyScalar(pull / long).applyQuaternion(turnOf(rig, parent).invert());
  rig.moves[rig.at(bone)]!.add(v);
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, way, trod = way, turning = 0, surge = { ahead: 0, left: 0 } } = moment;
  const heard = (moment.own as Told | undefined)?.heard ?? 0;
  const [now, back, head, hand] = [0, 0.04, 0.07, 0.1].map((ago) => wants(act, t - ago)) as [ReturnType<typeof wants>, ReturnType<typeof wants>, ReturnType<typeof wants>, ReturnType<typeof wants>];
  const goes = act === "walk" ? 1 : 0, calm = act === "idle" ? 1 : 0, awake = goes || calm;
  const deep = act === "rise" ? climbs(t) : 0;
  const tremble = (ago: number, hz: number): number => 0.5 * (Math.sin((t - ago) * hz) + Math.sin((t - ago) * hz * 1.37 + 1));
  // ---- The round of its hobble: it falls on the stiff leg and the cane, and is pushed up again by the other one.
  const round = (ago: number): number => (trod / STRIDE - (ago / timing.round)) * TURN;
  const dips = (ago: number): number => goes * (0.016 * Math.cos(round(ago) * 2 - 1.5) + 0.02 * Math.sin(round(ago) + 2.6));
  const sways = (ago: number): number => goes * Math.sin(round(ago) + 0.4);
  // ---- Standing: it breathes in slowly and lets go, and its weight wanders from foot to cane.
  const breath = (ago: number): number => Math.sin((time - ago) * 1.9 + seed + 0.5 * Math.sin((time - ago) * 1.9 + seed));
  const rests = (ago: number): number => calm * drift(time - ago, seed, 0.16);
  const press = Math.max(-0.16, Math.min(0.16, surge.ahead * 0.022)), tips = Math.max(-0.16, Math.min(0.16, turning * 0.055 + surge.left * 0.015));
  const strain = heard * awake;

  rig.move("hips", now.x - 0.025 * sways(0) + 0.022 * rests(0), now.y + deep - 0.075 * goes + dips(0) + 0.004 * breath(0) - 0.006 * Math.abs(rests(0)), now.z + 0.02 * goes)
    .turn("hips", 0.05 * goes + 0.5 * press, 0.1 * goes * Math.cos(round(0)) + 0.02 * rests(0), 0.055 * sways(0.02) - 0.4 * tips + 0.02 * rests(0.1));
  const bow = back.bow + 0.09 * goes + press + 0.02 * breath(0.05) + 0.12 * strain - 1.1 * dips(0.05) + 0.012 * now.shake * tremble(0, 41);
  const list = back.list - 0.07 * sways(0.05) - 0.6 * tips - 0.03 * rests(0.25);
  const hears = awake * ear(time, seed, 1.7 - 0.6 * heard), later = awake * ear(time - 0.12, seed, 1.7 - 0.6 * heard);
  rig.turn("chest", bow, back.wring - 0.09 * goes * Math.cos(round(0.05)) + 0.1 * later + 0.4 * tips, list).size("chest", 1 + 0.01 * breath(0), 1 + 0.008 * breath(0), 1 + 0.016 * breath(0));

  // Whatever its back does, the horn goes on looking where it listens; its weight nods after every step.
  const look = head.look + (0.38 - 0.18 * goes) * hears + 1.5 * tips - (back.wring - 0.09 * goes * Math.cos(round(0.05)) + 0.1 * later) * (act === "death" ? 0 : 0.8);
  const nod = head.nod + calm * 0.12 * ear(time + 4, seed + 5, 1.7 - 0.6 * heard) - 0.1 * strain - 0.06 * goes - 1.6 * dips(0.1) - 0.5 * press + 0.02 * head.shake * tremble(0, 47);
  const cock = head.cock + awake * 0.2 * ear(time - 0.05, seed + 9, 1.7 - 0.6 * heard) + 0.045 * sways(0.1) + 0.03 * head.shake * tremble(0.02, 53);
  rig.turn("hood", 0.42 * (nod - bow), 0.36 * look, 0.36 * cock - 0.4 * list);
  rig.turn("horn", 0.58 * (nod - bow), 0.64 * look, 0.64 * cock - 0.5 * list);
  const swell = head.swell + 0.045 * strain + 0.012 * calm * breath(0.3);
  rig.move("horn", 0, 0, head.poke + 0.03 * strain).size("horn", 1 + swell, 1 + swell, 1 + 0.35 * swell);
  rig.turn("wax", 0, now.spin * TURN + awake * time * 1.5, 0);

  // ---- Feet and hems.
  for (const s of SIDES) {
    const { at, pitch } = foot(act, t, s, moment), [ax, ay, az] = ANKLE(s), hip = HIP(s), knee = KNEE(s);
    const goal: Vec3 = [ax + at[0], ay + at[1], az + at[2]];
    gives(rig, "hips", `thigh${s}`, hip, far(hip, knee) + far(knee, ANKLE(s)), goal);
    rig.reach(`thigh${s}`, `shin${s}`, ANKLE(s), goal, [knee[0] + s * 0.35, 0.7 + deep, 2]);
    // Its soles lie flat, however its shins lean.
    rig.turns[rig.at(`foot${s}`)]!.copy(turnOf(rig, `shin${s}`).invert().multiply(euler(pitch, 0, 0)));
    // The thigh pushes the cloth, which hangs down again behind it.
    const joint = rig.point(`shin${s}`, knee), top = rig.point(`thigh${s}`, hip);
    const lean = Math.atan2(joint[2] - top[2], top[1] - joint[1]) - Math.atan2(knee[2] - hip[2], hip[1] - knee[1]);
    // Where it sinks down on its knees they spread the cloth, which has nowhere else to go.
    const sinks = act === "walk" || act === "rise" ? 0 : smooth(0.06, 0.24, -now.y), aside = s * (joint[0] - top[0] - knee[0] + hip[0]);
    rig.size(`hem${s}`, 1 + 0.16 * sinks, 1, 1 + 0.42 * sinks);
    rig.turn(`hem${s}`, -(lean > 0 ? 0.72 + 0.3 * sinks : 0.42) * Math.tanh(1.3 * lean) - 0.05 * goes * Math.sin(round(0.12) * 2), 0, 0.04 * sways(0.12) + s * sinks * Math.max(0, Math.min(0.7, 2.6 * aside)));
  }

  // ---- What hangs: it is drawn after the body, comes late and swings on.
  const drawn = (ago: number): number => { const then = wants(act, t - ago); return 2.2 * then.z + 0.5 * then.bow + 1.2 * then.y; };
  const follows = drawn(0) - swing((x) => drawn(t - x), t, { hz: 1.5, damp: 0.3 });
  const trails = drawn(0) - swing((x) => drawn(t - x), t, { hz: 1.1, damp: 0.25 });
  const flaps = goes * Math.sin(round(0.1) * 2), wind = drift(time, seed + 3, 0.4);
  rig.turn("skirt", 0.06 * goes + 0.35 * follows + 0.03 * flaps + 0.012 * wind, 0, 0.05 * sways(0.13));
  rig.turn("tail", 0.03 * goes + 0.35 * press - Math.max(-0.1, bow) * 0.95 + 0.5 * follows + 0.035 * flaps + 0.015 * wind, 0, 0.05 * sways(0.15) - 0.6 * list);
  rig.turn("tail2", 0.03 * goes + 0.6 * trails + 0.06 * goes * Math.sin(round(0.2) * 2) + 0.03 * drift(time, seed + 6, 0.45), 0, 0.05 * sways(0.24));

  // ---- The cane stands on its tip and leans to where the shoulder wants its hand; the hand goes with it, until it lets go.
  const lets = act === "death" ? ease(0.2, 0.58, t) : 0;
  const stick = tip(act, t, moment), stands: Vec3 = [TIP[0] + stick[0], stick[1], TIP[2] + stick[2]];
  const wish = mix([GRIP[0] + stick[0] * 0.7, GRIP[1] + stick[1], GRIP[2] + stick[2] * 0.7], rig.point("chest", GRIP), act === "rise" ? 0.35 * ease(0.6, 1.1, t) : 0.42);
  v.set(0, 1, 0);
  w.set(wish[0] - stands[0], wish[1] - stands[1], wish[2] - stands[2]).normalize();
  if (act === "death") { const k = flow([[0.22, 0], [0.74, 1.04], [0.84, 0.985], [0.94, 1]], t); w.set(lerp(w.x, -0.86, k), lerp(w.y, 0.035, k), lerp(w.z, 0.5, k)).normalize(); }
  rig.move("cane", stick[0], stick[1], stick[2]);
  const leaned = new Quaternion().setFromUnitVectors(v, w);
  rig.turns[rig.at("cane")]!.copy(leaned);
  const arm = (s: number, goal: Vec3, pole: Vec3): void => {
    const [a, e, h] = [SHOULDER(s), ELBOW(s), WRIST(s)];
    gives(rig, "chest", `arm${s}`, a, far(a, e) + far(e, h), goal);
    rig.reach(`arm${s}`, `fore${s}`, h, goal, pole);
  };
  const floor: Vec3 = [-0.42, 0.1, 0.5];
  const holds = mix(rig.point("cane", WRIST(-1)), floor, lets);
  arm(-1, holds, mix([-1.3, 0.2 + 0.5 * deep, -0.9], [-1.4, 0.9, -0.4], lets));
  const grip = turnOf(rig, "fore-1").invert().multiply(leaned).slerp(new Quaternion(), lets);
  rig.turns[rig.at("hand-1")]!.copy(grip);

  // ---- The other hand hangs and feels about. Before it plays it is laid behind the horn, as behind an ear.
  const cups = Math.min(1, hand.cup + 0.4 * strain * calm), { clutch, lean } = hand;
  const stray: Vec3 = [0.025 * drift(time, seed + 11, 0.35) * awake, 0.02 * drift(time, seed + 12, 0.3) * awake, 0.03 * drift(time, seed + 13, 0.28) * awake];
  const chest = rig.point("chest", WRIST(1)), hang: Vec3 = [lerp(WRIST(1)[0], chest[0], 0.7) + stray[0], WRIST(1)[1] + hand.y + (act === "rise" ? climbs(t - 0.05) : 0) + stray[1] + 0.03 * sways(0.1), lerp(WRIST(1)[2], chest[2], 0.45) + stray[2] - 0.13 * goes * Math.sin(round(0.06) + 0.9)];
  let goal = mix(hang, rig.point("horn", [0.42, 1.2, 0.5]), cups);
  goal = mix(goal, rig.point("horn", [0.4, 1.06, 0.68]), clutch);
  goal = mix(goal, rig.point("hand-1", [WRIST(-1)[0] + 0.09, WRIST(-1)[1] + 0.07, WRIST(-1)[2] + 0.02]), lean);
  if (act === "death") goal = mix(goal, [0.5, 0.09, 0.42], ease(0.3, 0.72, t));
  const lifted = Math.max(cups, clutch);
  arm(1, goal, mix(mix([0.95, 0.4 + deep, -1.6], [1.7, 0.5, -0.5], lifted), [1.4, 0.7, -0.5], lean));
  // Its palm turns towards what it holds.
  const free = euler(-0.2 * goes * Math.sin(round(0.16) + 0.9) + 0.1 * drift(time, seed + 14, 0.5) + 0.05 * hand.shake * tremble(0.03, 49), 0.1 * drift(time, seed + 15, 0.33), 0.08 * drift(time, seed + 16, 0.4));
  const fore = turnOf(rig, "fore1").invert(), at = rig.turns[rig.at("hand1")]!.copy(free);
  if (cups > 0.001) at.slerp(fore.clone().multiply(turnOf(rig, "horn")).multiply(euler(-2.5, 0.35, 0.5)), cups);
  if (clutch > 0.001) at.slerp(fore.clone().multiply(turnOf(rig, "horn")).multiply(euler(-2.2, 0.2, 0.7)), clutch);
  if (lean > 0.001) at.slerp(fore.clone().multiply(euler(-0.9, 0.2, -0.5)), lean);
  // Its fingers are never quiet: one after the other they feel for the sound.
  FINGERS.forEach((_, i) => {
    const feels = 0.13 * drift(time - 0.09 * i, seed + 20, 0.7) + 0.05 * Math.sin((time - 0.1 * i) * 3.1 + seed) * awake;
    const opens = wants(act, t - 0.1 - 0.022 * i).open + 0.5 * strain;
    const curl = -(feels - 0.42 * opens + 0.35 * clutch + 0.5 * lean + 0.05 * hand.shake * tremble(0.02 * i, 44));
    rig.turn(`finger${i}`, curl, 0, (1.5 - i) * -0.07 * opens).turn(`tip${i}`, curl * 1.15, 0, 0);
  });
  // ---- The sleeves hang straight down from the arm, and swing after it.
  for (const s of SIDES) {
    const down = v.set(0, -1, 0).applyQuaternion(turnOf(rig, `fore${s}`).invert());
    const [e, h] = [ELBOW(s), WRIST(s)], rest = w.set(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize();
    // As modelled it hangs already; only what the arm has turned since then is taken back, in part.
    const own = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), down.normalize());
    rig.turns[rig.at(`cuff${s}`)]!.identity().slerp(own, 0.3 * smooth(-1.2, -0.2, -Math.abs(rest.y))).multiply(euler(0.3 * follows - 0.05 * goes * Math.sin(round(0.18) + 0.9), 0, 0.03 * drift(time, seed + 30 + s, 0.5)));
  }
}
