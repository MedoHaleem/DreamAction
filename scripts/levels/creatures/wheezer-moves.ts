import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Moment, Rig } from "../../arena/creatures/rig";
import { ease, flow } from "./motion";
import { mix, SIDES, TURN } from "./terror-kit";
import { BANGS, BREATH, carried, climbs, secondOf, slips, spread, STRIDE, wants } from "./wheezer-acts";
import { CUFF, ELBOW, HIP, KNEE, PAD, SHOULDER, TIP, WRIST } from "./wheezer-limbs";
import { TAP } from "./wheezer-shape";

/** Puts the Mouth-Bellows where his acts want him: hips first, then chest, neck and skull a moment later each. His crutches stand on their feet and lean to his armpits, and his arms and legs reach for what stands. */

/** The same small number for the same breath. */
const luck = (n: number): number => { const v = Math.sin(n * 91.7) * 4375.85; return v - Math.floor(v) - 0.5; };

/** Which way he goes over the floor, as [ahead, left]; straight ahead when he hardly goes. */
const wayOf = ({ ahead, left }: Moment["speed"]): [number, number] => { const fast = Math.hypot(ahead, left); return fast < 0.05 ? [1, 0] : [ahead / fast, left / fast]; };

interface Stand { at: Vec3; pitch: number }

/** How a boot stands: how far from where it was modelled, and how far its heel is up. */
function boot(act: string, t: number, s: number, { way, trod = way, speed }: Moment): Stand {
  if (act === "walk") {
    const [ahead, left] = wayOf(speed);
    // The right one comes a little late, and is hardly lifted.
    const { along, up, k } = carried(trod / STRIDE - (s < 0 ? 0.53 : 0.47), 0.53);
    const pitch = flow([[0, -0.2], [0.08, 0], [0.36, 0], [0.55, 0.36], [0.7, 0.4], [0.9, -0.16], [1, -0.2]], k) * ahead;
    return { at: [along * STRIDE * left, up * (s < 0 ? 0.06 : 0.1), along * STRIDE * ahead], pitch };
  }
  const hop = (from: number, to: number): { k: number; up: number } => { const k = ease(from, to, t); return { k, up: Math.sin(Math.PI * k) ** 2 }; };
  if (act === "stagger" && s < 0) { const [a, b] = [hop(0.03, 0.27), hop(0.56, 0.86)]; return { at: [-0.05 * (a.k - b.k), 0.06 * (a.up + b.up), -0.2 * (a.k - b.k)], pitch: 0.2 * b.up }; }
  if (act === "broken") {
    const home = hop(s < 0 ? 1.42 : 1.6, s < 0 ? 1.72 : 1.9);
    const back = BANGS.reduce((sum, [at, far]) => sum + far * ease(at + (s < 0 ? 0.02 : 0.05), at + (s < 0 ? 0.24 : 0.28), t), 0);
    const up = BANGS.reduce((sum, [at]) => sum + hop(at + (s < 0 ? 0.02 : 0.05), at + (s < 0 ? 0.24 : 0.28)).up, 0);
    return { at: [s * 0.05 * (1 - home.k) * ease(0, 0.2, t), 0.06 * up + 0.07 * home.up, -back * (1 - home.k)], pitch: 0.25 * up + 0.2 * home.up };
  }
  if (act === "rise") return { at: [0, Math.min(0.09, climbs(t - (s < 0 ? 0.07 : 0.02))) + 0.1 * flow([[0.8, 0], [1, 1], [1.16, 0]], t - (s < 0 ? 0.05 : 0)), 0], pitch: 0.5 * (1 - ease(0.95, 1.16, t)) };
  if (act === "death") { const k = ease(0.2, 0.62, t); return { at: [s * 0.06 * k, 0, -0.1 * k], pitch: 0.75 * k }; }
  return { at: [0, 0, 0], pitch: 0 };
}

/** Where the foot of a crutch is, from where it was modelled. */
function tip(act: string, t: number, s: number, { way, trod = way, speed, seed }: Moment): Vec3 {
  if (act === "walk") {
    const [ahead, left] = wayOf(speed);
    const { along, up } = carried(trod / STRIDE + (s < 0 ? 0.02 : -0.02), 0.54);
    return [along * STRIDE * left + s * 0.03 * up, 0.13 * up, along * STRIDE * ahead + 0.03];
  }
  const T = secondOf(act, t);
  if (T >= 0) { const { k, up } = spread(s, T); return [s * 0.13 * k, up, 0.1 * k]; }
  const hop = (from: number, to: number): { k: number; up: number } => { const k = ease(from, to, t); return { k, up: Math.sin(Math.PI * k) ** 2 }; };
  if (act === "idle") {
    // With every other breath he sets one of them down anew, never quite where it stood.
    const n = Math.floor(t / BREATH), turn = s > 0 ? 1 : 0;
    const place = (i: number): Vec3 => { const m = Math.floor((i + turn) / 2); return m < 1 ? [0, 0, 0] : [0.05 * luck(m + seed + turn * 7), 0, 0.09 * luck(m * 3 + seed + turn * 5)]; };
    const { k, up } = (n + turn) % 2 ? { k: 1, up: 0 } : { k: ease(1.72, 2.22, t - n * BREATH), up: Math.sin(Math.PI * ease(1.72, 2.22, t - n * BREATH)) ** 2 };
    const [x, , z] = mix(place(n - 1), place(n), k);
    return [x, 0.07 * up, z];
  }
  if (act === "stagger") {
    const [a, b] = s > 0 ? [hop(0.02, 0.28), hop(0.6, 0.88)] : [hop(0.1, 0.3), hop(0.46, 0.7)];
    return [s * (s > 0 ? 0.16 : 0.08) * (a.k - b.k), (s > 0 ? 0.16 : 0.07) * a.up + 0.07 * b.up, (s > 0 ? -0.26 : 0.1) * (a.k - b.k)];
  }
  if (act === "broken") {
    // Flung up by every bang, one higher than the other, and stamped down again further back.
    const flung = BANGS.reduce((sum, [at, , side]) => sum + (0.7 + 0.3 * side * s) * flow([[0, 0], [0.13, 1], [0.21, 0.9], [0.42, 0]], t - at - 0.015), 0);
    const home = hop(s < 0 ? 1.34 : 1.46, s < 0 ? 1.62 : 1.74);
    const back = BANGS.reduce((sum, [at, far]) => sum + far * ease(at + 0.02, at + 0.4, t), 0);
    return [s * (0.24 * flung + 0.08 * ease(0, 0.4, t) * (1 - home.k)), 0.3 * flung + 0.07 * home.up, 0.3 * flung - back * (1 - home.k)];
  }
  if (act === "rise") return [0, flow([[0, -1.45], [0.12, -0.95], [0.32, 0.1], [0.42, 0]], t - (s < 0 ? 0 : 0.06)), 0];
  if (act === "death") { const k = slips(s, t); return [s * 0.62 * k, 0.02 * k, (s < 0 ? 0.42 : 0.2) * k]; }
  return [0, 0, 0];
}

const [from, to] = [new Vector3(), new Vector3()];
const long = (a: Vec3, b: Vec3, c: Vec3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
/** A limb that is almost stretched out is pulled a little out of its joint: so its elbow or knee never snaps straight. */
function gives(rig: Rig, parent: string, bone: string, joint: Vec3, length: number, goal: Vec3): void {
  const at = rig.point(bone, joint);
  from.set(goal[0] - at[0], goal[1] - at[1], goal[2] - at[2]);
  const far = from.length(), [near, most] = [length * 0.86, length * 0.985];
  if (far < near) return;
  const pull = Math.min(0.16, far - near - (most - near) * (1 - Math.exp(-(far - near) / (most - near))));
  from.multiplyScalar(pull / far).applyQuaternion(new Quaternion().setFromRotationMatrix(rig.world(parent)).invert());
  rig.moves[rig.at(bone)]!.add(from);
}
export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { turning = 0, surge = { ahead: 0, left: 0 } } = moment;
  const [hips, chest, neck, head] = [0, 0.035, 0.06, 0.085].map((ago) => wants(act, t, moment, ago)) as [ReturnType<typeof wants>, ReturnType<typeof wants>, ReturnType<typeof wants>, ReturnType<typeof wants>];
  // He leans into a start, hangs back in a stop, and tips into a bend; his head has seen it before the rest of him.
  const press = Math.max(-0.16, Math.min(0.16, surge.ahead * 0.02)), tips = Math.max(-0.14, Math.min(0.14, turning * 0.05 + surge.left * 0.015));

  rig.move("hips", hips.x, hips.y, hips.z).turn("hips", hips.tilt + press * 0.4, hips.twist, hips.roll - tips * 0.5);
  rig.turn("chest", chest.bow + press, chest.wring + tips * 0.4, chest.lean - tips * 0.6);
  // The deeper he bows, the higher his back arches and the further his ribs lift, as a visor does: so the coals stay in sight.
  const bows = Math.max(0, chest.bow + press);
  rig.move("chest", 0, 0.2 * bows, -0.05 * bows).turn("cage", -0.5 * bows, 0, 0);
  rig.size("cage", 1 + chest.wide, 1 + chest.wide * 0.3, 1 + chest.wide * 1.1).size("bellows", 1 + chest.wide * 1.25, 1 + chest.wide * 0.35, 1 + chest.wide * 1.3);
  rig.move("neck", 0, 0, neck.out).turn("neck", neck.crane - press * 0.5, tips, 0);
  rig.turn("skull", head.nod - press * 0.5, head.look + tips * 1.6, head.cock + tips * 0.5).turn("jaw", hips.jaw + 0.1, 0, 0.05 * head.cock);
  // A breath turns the guard before the coals, the great one turns the tap on his back as well.
  const T = secondOf(act, t);
  rig.turn("guard", 0, 0, act === "broken" ? (TURN / 3) * flow([[0, 0], [0.25, 0.7], [0.8, 2.4], [1.9, 3]], t) : T >= 0 ? (TURN / 3) * ease(0.18, 0.76, T) : 1.4 * chest.wide);
  const spun = act === "broken" ? TURN * flow([[0, 0], [0.3, 0.45], [0.9, 1.5], [1.9, 2]], t) : T >= 0 ? 0.42 * TURN * flow([[0.1, 0], [0.76, 1], [1.05, 1.06], [1.5, 0.4], [2.2, 0]], T) : 0;
  rig.turns[rig.at("tap")]!.setFromAxisAngle(to.set(...TAP.along), spun);
  // The chain hangs down whatever he does, each link later than the one above it.
  for (let i = 0; i < 3; i++) {
    const then = wants(act, t, moment, 0.08 + 0.07 * i);
    const lag = Math.max(-0.5, Math.min(0.5, 2.6 * (then.z - hips.z)));
    rig.turn(`chain${i}`, (i ? 0 : -hips.tilt) - lag, 0, (i ? 0 : -hips.roll) + Math.max(-0.5, Math.min(0.5, 2.6 * (then.x - hips.x))));
  }

  for (const s of SIDES) {
    const foot = boot(act, t, s, moment), [x, y, z] = tip(act, t, s, moment);
    // It rolls over its toe, or lands on its heel, and what touches the floor stays where it is.
    const about = foot.pitch > 0 ? 0.2 : -0.15;
    rig.move(`boot${s}`, foot.at[0], foot.at[1] + about * Math.sin(foot.pitch), foot.at[2] + about * (1 - Math.cos(foot.pitch))).turn(`boot${s}`, foot.pitch, 0, 0);
    const [lift, hip, elbow] = [chest.shrug + s * chest.load, HIP(s), ELBOW(s)];
    rig.move(`arm${s}`, s * -0.2 * Math.max(0, lift), lift, 0);

    // The crutch turns about its foot, so that its pad stays under his arm.
    const stands: Vec3 = [TIP(s)[0] + x, TIP(s)[1] + y, TIP(s)[2] + z], pad = PAD(s), under = rig.point("chest", [pad[0], pad[1] + 0.4 * lift, pad[2]]);
    let leans: Vec3 = under;
    if (act === "rise") leans = mix([pad[0] + x, pad[1] + y, pad[2] + z], under, ease(0.62, 1.02, t));
    if (act === "death") leans = mix(under, [s * 0.36 - 0.1, 0.16, -0.12], slips(s, t));
    from.set(pad[0] - TIP(s)[0], pad[1] - TIP(s)[1], pad[2] - TIP(s)[2]).normalize();
    to.set(leans[0] - stands[0], leans[1] - stands[1], leans[2] - stands[2]).normalize();
    rig.move(`crutch${s}`, x, y, z);
    rig.turns[rig.at(`crutch${s}`)]!.setFromUnitVectors(from, to);

    const [cuff, wrist] = [rig.point(`boot${s}`, CUFF(s)), rig.point(`crutch${s}`, WRIST(s))];
    gives(rig, "hips", `thigh${s}`, hip, long(hip, KNEE(s), CUFF(s)), cuff);
    gives(rig, "chest", `arm${s}`, SHOULDER(s), long(SHOULDER(s), elbow, WRIST(s)), wrist);
    rig.moves[rig.at(`pad${s}`)]!.copy(rig.moves[rig.at(`arm${s}`)]!);
    rig.reach(`thigh${s}`, `shin${s}`, CUFF(s), cuff, [hip[0] + s * 0.75, 0.75, 1.6 + foot.at[2]]);
    rig.reach(`arm${s}`, `fore${s}`, WRIST(s), wrist, [elbow[0] + s * (act === "rise" ? 0.15 : 0.9), elbow[1] + 0.3 + hips.y, -1.5 + hips.z]);
    // The shoulder plate rides on the sleeve and follows it half the way.
    rig.turns[rig.at(`pad${s}`)]!.copy(new Quaternion().slerp(rig.turns[rig.at(`arm${s}`)]!, 0.45));
  }
}
