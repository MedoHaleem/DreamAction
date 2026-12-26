import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { ACROSS, ANKLE, BALL, CLAPPER, CORD, ELBOW, HEEL, HIP, LINK, LINKS, radiusAt, RIM, SADDLE, SPLIT, TIPS, TOE, WRIST } from "./bell-shape";

/**
 * From a posture to the Toll's bones. What hangs on it is not in the postures: cords, clapper, the yoke that lies loose on
 * its crown, the wrists and the swing of the arms follow from where the bell was a moment ago.
 */

export type Three = readonly [number, number, number];
type Two = readonly [left: number, right: number];
/** Metres and radians. Sides are its own: L is +x. Turns are x (nods forward), y (to its left), z (its left side up). */
export interface Posture {
  /** The whole of it: how high above the floor, and how far turned on the spot. */
  lift: readonly [number];
  spin: readonly [number];
  /** The bell from where it is modelled, how it is tipped, and how much it rests with its lip on the floor instead. */
  bell: Three;
  tip: Three;
  sit: readonly [number];
  /** The yoke on its crown: nod and roll, besides what it does by itself. */
  yoke: readonly [number, number];
  /** Where the clapper swings, forwards and to its left, as far as `led` says; otherwise it hangs. */
  clap: readonly [number, number];
  led: readonly [number];
  /** A foot from its modelled place, for as much as `plant` says; otherwise it stands where walking has left it. */
  footL: readonly [aside: number, ahead: number, up: number, roll: number];
  footR: readonly [aside: number, ahead: number, up: number, roll: number];
  plant: Two;
  /** Where a wrist is, as the bell is modelled, or over the floor as far as `floor` says; and where its elbow points. */
  handL: Three;
  handR: Three;
  floor: Two;
  elbowL: Three;
  elbowR: Three;
  fistL: Three;
  fistR: Three;
  /** How far a hand is open: 0 a fist, 1 fingers stretched. */
  grip: Two;
  /** How far an arm slides out of its collar. */
  slide: Two;
  /** How wide its eyes are, and how far its brows come down. */
  eyes: Two;
  brow: readonly [number];
}
export const STAND: Posture = {
  lift: [0], spin: [0], bell: [0, -0.05, 0], tip: [0.03, 0, 0], sit: [0], yoke: [0, 0], clap: [0, 0], led: [0],
  footL: [0, 0, 0, 0], footR: [0, 0, 0, 0], plant: [0, 0],
  handL: [1.78, 1.02, 0.4], handR: [-1.78, 1.02, 0.4], floor: [0, 0], elbowL: [2.6, 2, -0.9], elbowR: [-2.6, 2, -0.9],
  fistL: [0, 0, 0], fistR: [0, 0, 0], grip: [0, 0], slide: [0, 0], eyes: [1, 1], brow: [0],
};
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
const mirror = ([x, y, z]: Three): Three => [-x, y, z];
/** Both arms alike: written for the left one. */
export const arms = (hand: Three, elbow: Three = [2.6, 2, -0.9], fist: Three = [0, 0, 0]): Partial<Posture> => ({
  handL: hand, handR: mirror(hand), elbowL: elbow, elbowR: mirror(elbow), fistL: fist, fistR: [fist[0], -fist[1], -fist[2]],
});
/** Sitting on the floor like a bell that somebody has put down: its legs are folded inside. */
export const DOWNED: Posture = posture(STAND, {
  bell: [0, -0.95, 0], tip: [0, 0, 0], sit: [1], plant: [1, 1], footL: [-0.06, 0.12, 0, 0], footR: [-0.06, 0.12, 0, 0],
  floor: [1, 1], ...arms([1.95, 0.86, 0.35], [2.6, 1.6, -0.9]),
});
const NAMES = Object.keys(STAND) as (keyof Posture)[];

/** `slam` arrives at full speed and stops there, as whatever strikes does. */
export type Key = readonly [second: number, posture: Posture, how?: "slam"];

/** A value led through keys without a halt at each one: it slows down only where it turns back, and never overshoots. */
export function flow(times: readonly number[], values: readonly number[], slams: readonly boolean[], t: number): number {
  const n = times.length;
  if (t <= times[0]!) return values[0]!;
  if (t >= times[n - 1]!) return values[n - 1]!;
  let i = 0;
  while (times[i + 1]! <= t) i++;
  const steep = (k: number): number => (values[k + 1]! - values[k]!) / (times[k + 1]! - times[k]!);
  const at = (k: number): number => {
    if (k === 0 || k === n - 1 || slams[k]) return 0;
    const [a, b] = [steep(k - 1), steep(k)];
    if (a * b <= 0) return 0;
    const [p, q] = [times[k]! - times[k - 1]!, times[k + 1]! - times[k]!];
    return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  };
  const long = times[i + 1]! - times[i]!;
  const k = (t - times[i]!) / long;
  const [m0, m1] = [at(i) * long, slams[i + 1] ? steep(i) * long * 2.1 : at(i + 1) * long];
  const [k2, k3] = [k * k, k * k * k];
  return (2 * k3 - 3 * k2 + 1) * values[i]! + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * values[i + 1]! + (k3 - k2) * m1;
}
export function between(keys: readonly Key[], t: number): Posture {
  const times = keys.map(([s]) => s);
  const slams = keys.map(([, , how]) => how === "slam");
  // Feet are set down, whatever the rest of it does.
  const never = slams.map(() => false);
  return Object.fromEntries(NAMES.map((name) => [name, keys[0]![1][name].map((_, i) => flow(times, keys.map(([, p]) => p[name][i]!), /foot|plant/.test(name) ? never : slams, t))])) as unknown as Posture;
}

// ---------- Its feet ----------

/** Metres to one round of both feet, and the share of it that each is on the floor. */
export const GAIT = { stride: 1.9, down: 0.62, lands: 0.5, high: 0.2 } as const;
const round = (v: number): number => v - Math.floor(v);
/** 0 as the left foot comes down. At the start both stand side by side. */
export const phaseOf = (way: number): number => round(way / GAIT.stride + 0.27);
/** One foot in its round: on the floor it goes back exactly as fast as the body goes on, and it comes down when the walk ends. */
export function step(k: number, moving: number): readonly [ahead: number, up: number, roll: number] {
  const { stride, down, lands, high } = GAIT;
  if (k < down) return [lands - stride * k, 0, 0.3 * moving * smooth(0.8 * down, down, k)];
  const s = (k - down) / (1 - down);
  const back = lands - stride * down;
  return [lerp(back, lands, s * s * (3 - 2 * s)), high * moving * Math.sin(Math.PI * s) ** 0.8, moving * lerp(0.3, -0.12, smooth(0, 0.8, s)) * (1 - smooth(0.9, 1, s))];
}

const SIDES = [["L", 1], ["R", -1]] as const;
/** The leg almost straight, and as far as it can fold. */
const LEG = 1.03;
const FOLDED = 0.2;

// ---------- From a posture to the bones ----------

const DOWN = new Vector3(0, -1, 0);
const HEAVY = 9.8;

/** Points of the outside that must not go through the floor when it lies or rests: the lip, the ends of the yoke, the collars. */
const OUTSIDE: readonly Vec3[] = [
  ...Array.from({ length: 24 }, (_, i): Vec3 => [Math.sin((i / 24) * Math.PI * 2) * 1.3, i % 2 ? RIM.y : RIM.y + 0.05, Math.cos((i / 24) * Math.PI * 2) * 1.3]),
  [1.25, 3.62, 0.16], [1.25, 4.06, 0.16], [1.25, 3.62, -0.16], [1.25, 4.06, -0.16], [-1.25, 3.62, 0.16], [-1.25, 4.06, 0.16], [-1.25, 3.62, -0.16], [-1.25, 4.06, -0.16],
  [0.98, 2.27, 0], [-0.98, 2.27, 0], [0.98, 2.92, 0], [-0.98, 2.92, 0],
];
const FIST: readonly Vec3[] = [[2.1, 0.16, 1.02], [2.12, 0.14, 0.6], [2.05, 0.2, 0.38], [1.45, 0.24, 1.0], [1.42, 0.2, 0.7], [1.5, 0.2, 0.42], [1.35, 0.36, 1.02], [1.35, 0.8, 1.02], [2.15, 0.7, 0.95], [2.15, 0.7, 0.35], [2.0, 0.13, 0.85], [1.75, 0.13, 0.55], [1.7, 0.18, 1.05], [2.12, 0.3, 1.08], [1.6, 1.05, 0.75]];
const FINGERS: readonly Vec3[] = [1.4, 1.95].flatMap((x) => [0.36, 0.72, 1.08].flatMap((z): Vec3[] => [[x, 0.1 + 0.1 * (z - 0.36) * 1.3, z], [x, 0.62, z]])).filter(([x, y]) => x < 1.5 || y < 0.5);

/** Where the thick of a forearm is, as shares of the way from the elbow to the wrist, and how thick it is there. */
const FOREARM = [[0.3, 0.34], [0.55, 0.36], [0.8, 0.33], [1, 0.3]] as const;
/** How deep a ball of radius `r` around a point is in the bell, as if the bell were full; the point is as the bell is modelled. */
export const deepIn = ([x, y, z]: Vec3, r = 0): number => Math.min(radiusAt(Math.min(3.4, Math.max(RIM.y, y))) * 0.97 + r - Math.hypot(x, z), y + r - RIM.y, 3.4 + r - y);

const probe = new Vector3();
function lowestOf(rig: Rig): number {
  const carried = rig.world("bell");
  return Math.min(...OUTSIDE.map((q) => probe.set(q[0] - TIPS[0], q[1] - TIPS[1], q[2] - TIPS[2]).applyMatrix4(carried).y));
}
function setBell(rig: Rig, p: Posture): void {
  const [x, y, z] = p.bell;
  rig.turn("root", 0, p.spin[0]).move("root", 0, p.lift[0], 0).turn("bell", ...p.tip).move("bell", x, y, z);
  const lowest = lowestOf(rig) - p.lift[0];
  // Resting, it lies on the floor however it is tipped; otherwise it only never goes through it.
  rig.move("bell", x, y - (lowest < 0 ? lowest : lowest * p.sit[0]), z);
}
/** The lip's own way over the floor when it rocks on its hind edge. */
export const rocked = (nod: number): number => -1.3 + 0.3 * Math.sin(nod) + 1.3 * Math.cos(nod);

/**
 * Which way something hangs now whose upper end was at these places, the last one first and `LAG` apart: a pendulum let go
 * at the first of them. `keeps` is how much of its swing it keeps in a second.
 */
function hangs(ends: readonly Vec3[], long: number, keeps: number): Vector3 {
  const stays = keeps ** LAG;
  const oldest = ends.at(-1)!;
  const now = new Vector3(oldest[0], oldest[1] - long, oldest[2]);
  const was = now.clone().add(new Vector3(...oldest)).sub(new Vector3(...ends.at(-2)!));
  for (let i = ends.length - 2; i >= 0; i--) {
    const top = new Vector3(...ends[i]!);
    const next = now.clone().addScaledVector(now.clone().sub(was), stays);
    next.y -= HEAVY * LAG * LAG;
    was.copy(now);
    now.copy(next.sub(top).setLength(long).add(top));
  }
  return now.sub(new Vector3(...ends[0]!)).normalize();
}
/** Turns a bone that hangs straight down as modelled so that it points along `way`, in the creature's own directions. */
function point(rig: Rig, bone: string, parent: string, way: Vector3, most = 9): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent)).invert();
  const own = way.clone().applyQuaternion(carried);
  const turn = new Quaternion().setFromUnitVectors(DOWN, own);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)));
  if (angle > most) turn.slerpQuaternions(new Quaternion(), turn.clone(), most / angle);
  rig.turns[rig.at(bone)]!.copy(turn);
}

/** What no longer hangs on it, or has opened: see `bell-shape.ts`. */
function wearOut(rig: Rig, worn: number): void {
  const [one, two] = [Math.min(1, worn), Math.max(0, worn - 1)];
  const GONE = 0.001;
  if (one > 0.5) rig.size("endR", GONE).size("cordR", GONE).size("tasselR", GONE);
  if (two > 0.5) rig.size("shard", GONE);
  const out = (much: number): number => lerp(1, 1 / SPLIT.hidden, much);
  rig.size("split1", out(one), 1, out(one)).size("split2", out(two), 1, out(two));
}

/** `past` holds where it was one `LAG` ago, two, and so on, and is `PAST` long; `ball` is its place while it is out on its rope. */
export const LAG = 0.045;
export const PAST = 20;
export function take(rig: Rig, now: Posture, past: readonly Posture[], moment: Moment, ball: { ahead: number; up: number } | null, worn = 0, rolls: { left: number; ahead: number; up: number; way: number; share: number } | null = null): void {
  const { time, seed } = moment;
  const yokeEnd = (way: number): Vec3 => rig.point("yoke", [way * CORD[0], CORD[1], 0]);
  const traces = [now, ...past].map((p) => {
    setBell(rig, p);
    return { ends: [yokeEnd(1), yokeEnd(-1)] as const, top: rig.point("bell", CLAPPER), saddle: rig.point("bell", SADDLE)[1], bell: rig.world("bell").clone() };
  });
  rig.reset();
  setBell(rig, now);
  const [t0, t1] = [traces[0]!, traces[2]!];

  // The yoke lies on the crown by its own weight and rocks after the bell.
  const lagging = new Quaternion().setFromRotationMatrix(t0.bell).invert().multiply(new Quaternion().setFromRotationMatrix(t1.bell));
  rig.turn("yoke", now.yoke[0] + clamp(lagging.x * 0.5, 0.1), clamp(lagging.y * 0.7, 0.16), now.yoke[1] - 0.085 * Math.min(1, worn) + clamp(lagging.z * 0.6, 0.13)).move("yoke", 0, hops(traces.map(({ saddle }) => saddle)), 0);
  SIDES.forEach(([side], i) => {
    const wind = 0.05 * Math.sin(time * 1.3 + i * 2 + seed) + 0.03 * Math.sin(time * 2.9 + i);
    const ends = traces.map((trace) => trace.ends[i]!);
    const cord = hangs(ends, 0.7, 0.12).add(new Vector3(wind, 0, wind * 0.7)).normalize();
    // The tassel is behind the cord that it hangs on.
    const tail = hangs(ends.slice(2), 0.4, 0.2).add(new Vector3(wind * 1.6, 0, wind)).normalize();
    point(rig, `cord${side}`, "yoke", cord);
    point(rig, `tassel${side}`, `cord${side}`, tail);
  });

  // Its feet stand where they are, and the bell comes down as far as they need.
  const moving = smooth(0.12, 0.7, Math.hypot(moment.speed.ahead, moment.speed.left));
  const phase = phaseOf(moment.way);
  const lift = now.lift[0];
  const [turned, back] = [Math.cos(now.spin[0]), Math.sin(now.spin[0])];
  const ankles = SIDES.map(([side, way]) => {
    const [on, high, tilt] = step(round(phase + (way > 0 ? 0 : 0.5)), moving);
    const set = side === "L" ? now.footL : now.footR;
    const k = now.plant[way > 0 ? 0 : 1];
    // It is lifted from the one place to the other, however little.
    const over = 0.44 * k * (1 - k) * smooth(0.02, 0.2, Math.hypot(set[0], set[1] - on));
    const [aside, ahead, up, roll] = [set[0] * k, lerp(on, set[1], k), Math.max(over, lerp(high, set[2], k)), lerp(tilt, set[3], k)];
    const pivot = roll > 0 ? TOE : HEEL;
    const [y, z] = [ANKLE[1], ANKLE[2] - pivot];
    const [lx, lz] = [way * (ANKLE[0] + aside), ahead + pivot + y * Math.sin(roll) + z * Math.cos(roll)];
    const at: [number, number, number] = [lx * turned + lz * back, lift + up + y * Math.cos(roll) - z * Math.sin(roll), lz * turned - lx * back];
    return { side, way, at, roll };
  });
  for (let turn = 0; turn < 3; turn++) {
    for (const { way, at } of ankles) {
      const hip = rig.point("bell", [way * HIP[0], HIP[1], HIP[2]]);
      const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
      const over = hip[1] - at[1] - Math.sqrt(Math.max(0.01, LEG * LEG - flat * flat));
      // A foot in the air follows; one that stands holds the bell down.
      if (over > 0 && at[1] - lift < 0.32) rig.moves[rig.at("bell")]!.y -= Math.min(over, Math.max(0, lowestOf(rig) - lift)) * (1 - now.sit[0]);
    }
  }
  const upright = new Quaternion();
  for (const { side, way, at, roll } of ankles) {
    const hip = rig.point("bell", [way * HIP[0], HIP[1], HIP[2]]);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) at[1] = Math.max(lift + 0.12, hip[1] - FOLDED);
    // Knees go forwards, and up as well where it sits low, or they would go through the floor.
    const [fx, , fz] = rig.point("bell", [way * (HIP[0] + 0.12), HIP[1], 3]);
    const fore: Vec3 = [fx, hip[1] - 0.3 + 5 * (1 - smooth(0.3, 0.85, hip[1] - lift)), fz];
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, fore);
    face(rig, `foot${side}`, `shin${side}`, upright.setFromAxisAngle(new Vector3(0, 1, 0), now.spin[0]).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), roll)));
  }

  // Arms: the fists are a beat behind the bell, except where they are put on the floor.
  const root = rig.world("root").clone();
  const put = (m: Matrix4, p: Three, from: Vec3): Vector3 => new Vector3(p[0] - from[0], p[1] - from[1], p[2] - from[2]).applyMatrix4(m);
  SIDES.forEach(([side, way], i) => {
    const [hand, elbow, fist] = side === "L" ? [now.handL, now.elbowL, now.fistL] : [now.handR, now.elbowR, now.fistR];
    const down = now.floor[i]!;
    rig.move(`arm${side}`, way * now.slide[i]!, 0, 0).move(`stub${side}`, way * now.slide[i]!, 0, 0);
    const goal = put(t0.bell, hand, TIPS).lerp(put(t1.bell, hand, TIPS), 0.55 * (1 - 0.85 * Math.min(1, now.slide[i]! / 0.4))).lerp(put(root, hand, [0, 0, 0]), down);
    const pole = put(rig.world("bell"), elbow, TIPS);
    const turn = spun(fist);
    // A fist of stone is dragged along by its wrist.
    const before = side === "L" ? past[1]!.handL : past[1]!.handR;
    const drag = put(t0.bell, hand, TIPS).sub(put(t1.bell, before, TIPS)).multiplyScalar(0.03 / (2 * LAG)).clampLength(0, 0.3).multiplyScalar(1 - down);
    rig.turns[rig.at(`grip${side}`)]!.setFromAxisAngle(new Vector3(ACROSS[0], ACROSS[1] * way, ACROSS[2] * way), 1.25 * now.grip[i]!);
    const place = (): number => {
      rig.reach(`arm${side}`, `fore${side}`, [way * WRIST[0], WRIST[1], WRIST[2]], goal.toArray(), pole.toArray());
      const carried = new Quaternion().setFromRotationMatrix(rig.world(`fore${side}`));
      const [e, h] = [rig.point(`fore${side}`, [way * ELBOW[0], ELBOW[1], ELBOW[2]]), rig.point(`fore${side}`, [way * WRIST[0], WRIST[1], WRIST[2]])];
      const on = new Vector3(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize();
      const lags = new Quaternion().setFromUnitVectors(on, on.clone().sub(drag).normalize());
      rig.turns[rig.at(`fist${side}`)]!.copy(carried.clone().invert().multiply(lags).multiply(carried).multiply(turn));
      if (down > 0) {
        // On the floor a fist stands upright, however the arm comes down to it.
        const name = rig.at(`fist${side}`);
        face(rig, `fist${side}`, `fore${side}`, new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), now.spin[0]).multiply(turn));
        rig.turns[name]!.copy(turn.clone().slerp(rig.turns[name]!, down));
      }
      return Math.min(...FIST.map(([x, y, z]) => rig.point(`fist${side}`, [x * way, y, z])[1]), ...FINGERS.map(([x, y, z]) => rig.point(`grip${side}`, [x * way, y, z])[1]));
    };
    const [bronze, around] = [rig.world("bell").clone(), rig.world("bell").clone().invert()];
    /** Stone does not go through bronze: how far out of the bell the hand has to move, or null. */
    const outOf = (): Vector3 | null => {
      const worst = { deep: 0.02, out: null as Vector3 | null };
      const ask = (at: Vec3, r = 0): void => {
        const own = probe.set(...at).applyMatrix4(around);
        const [x, y, z]: Vec3 = [own.x + TIPS[0], own.y + TIPS[1], own.z + TIPS[2]];
        const deep = deepIn([x, y, z], r);
        if (deep > worst.deep) [worst.deep, worst.out] = [deep, new Vector3(x, 0, z)];
      };
      for (const [x, y, z] of FIST) ask(rig.point(`fist${side}`, [x * way, y, z]), 0.07);
      for (const [x, y, z] of FINGERS) ask(rig.point(`grip${side}`, [x * way, y, z]), 0.07);
      for (const [k, r] of FOREARM) ask(rig.point(`fore${side}`, [way * lerp(ELBOW[0], WRIST[0], k), lerp(ELBOW[1], WRIST[1], k), lerp(ELBOW[2], WRIST[2], k)]), r);
      return worst.out && worst.out.transformDirection(bronze).multiplyScalar(worst.deep - 0.01);
    };
    for (let k = 0; k < 7; k++) {
      const low = place();
      const out = outOf();
      if (low >= 0.02 && !out) break;
      if (low < 0.02) goal.y += 0.03 - low;
      if (out) goal.add(out);
    }
  });

  // The clapper hangs, unless it is led, and it cannot swing further than the bell is wide.
  point(rig, "clapper", "bell", hangs(traces.map(({ top }) => top), 1.6, 0.05), 0.44);
  if (now.led[0] > 0) {
    const [fore, aside] = now.clap;
    const led = new Quaternion().setFromUnitVectors(DOWN, new Vector3(Math.sin(aside), -Math.cos(aside) * Math.cos(fore), Math.sin(fore)).normalize());
    rig.turns[rig.at("clapper")]!.slerp(led, now.led[0]);
  }
  let hung = rig.point("clapper", BALL);
  // Where there is no room for all of it, as when the bell sits on the floor, it is drawn up into the bell.
  const room = lift + 0.25;
  if (hung[1] < room) {
    const [, top] = t0.top;
    const share = Math.max(0.3, (top - room) / (top - hung[1]));
    rig.size("clapper", 1, share, 1);
    hung = rig.point("clapper", BALL);
  }
  const at: Vec3 = ball ? [0, ball.up, ball.ahead] : hung;
  rig.move("ball", at[0] - BALL[0], at[1] - BALL[1] - lift, at[2] - BALL[2]);
  const spin = rig.at("ball");
  if (now.spin[0] && !ball) rig.moves[spin]!.set(...inRoot(rig, hung));
  rig.turns[spin]!.setFromRotationMatrix(ball ? new Matrix4().makeRotationX(-1.35) : root.clone().invert().multiply(new Matrix4().extractRotation(rig.world("clapper"))));
  if (rolls) {
    // Off its rod, it goes on by itself.
    const { left, ahead, up, way, share } = rolls;
    rig.move("ball", lerp(at[0], left, share) - BALL[0], lerp(at[1], up, share) - BALL[1], lerp(at[2], ahead, share) - BALL[2]);
    rig.turns[spin]!.setFromAxisAngle(new Vector3(0, 0, 1), 1.5 + way / 0.235);
    rig.size("clapper", 1, 0.5, 1).size("hot", 0.001);
  }
  rope(rig, ball ? at : null);
  if (ball) rig.size("clapper", 1, 0.35, 1);

  wearOut(rig, worn);
  SIDES.forEach(([side, way], i) => {
    const wide = now.eyes[i]!;
    rig.size(`eye${side}`, 1, Math.max(0.03, wide), 1);
    rig.move(`brow${side}`, 0, -0.05 * now.brow[0] - 0.045 * Math.max(0, 1 - wide), 0).turn(`brow${side}`, 0, 0, way * 0.14 * now.brow[0]);
  });
}
const clamp = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
const spun = ([x, y, z]: Three) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x));
function inRoot(rig: Rig, at: Vec3): [number, number, number] {
  const v = new Vector3(...at).applyMatrix4(rig.world("root").invert());
  return [v.x - BALL[0], v.y - BALL[1], v.z - BALL[2]];
}

/** How far the yoke is off its crown: it lies there by its weight alone, and stays behind when the bell drops away from under it. */
function hops(saddles: readonly number[]): number {
  let [y, v] = [saddles.at(-1)!, 0];
  for (let i = saddles.length - 2; i >= 0; i--) {
    v -= HEAVY * LAG;
    y += v * LAG;
    if (y > saddles[i]!) continue;
    y = saddles[i]!;
    v = (saddles[i]! - saddles[i + 1]!) / LAG;
  }
  const off = Math.max(0, y - saddles[0]!);
  return 0.11 * (1 - Math.exp(-off / 0.11)); // the straps hold it
}

/** The rope runs out of the mouth, under the lip and along the floor to the ball; while it is not out, it lies in the throat. */
function rope(rig: Rig, to: Vec3 | null): void {
  const from = rig.point("bell", [0, 1.5, 0.05]);
  const start = new Vector3(0, 1.6, 0);
  for (let i = 0; i < LINKS; i++) {
    const bone = `line${i}`;
    if (!to) {
      rig.move(bone, from[0], from[1] - start.y, from[2]).size(bone, 0.05);
      continue;
    }
    // Round the edge of the lip as it stands now, and from there down to the floor.
    const [a, edge, c] = [new Vector3(...from), new Vector3(...rig.point("bell", [0, 0.87, 1.25])), new Vector3(to[0], to[1] + 0.05, to[2] - 0.2)];
    edge.y = Math.max(0.12, Math.min(edge.y, a.y - 0.1));
    const out = smooth(-0.1, 0.25, c.z - edge.z);
    const lip = c.clone().lerp(edge, out);
    const sag = new Vector3(0, lerp(lip.y, Math.min(lip.y, c.y + 0.1), 0.7), lerp(lip.z, c.z, 0.3));
    const INSIDE = 3;
    const bow = (n: number): Vector3 => {
      if (n <= INSIDE) return a.clone().lerp(lip, n / INSIDE);
      // Closer together where it bends.
      const k = ((n - INSIDE) / (LINKS - INSIDE)) ** 1.4;
      return lip.clone().multiplyScalar((1 - k) ** 2).add(sag.clone().multiplyScalar(2 * k * (1 - k))).add(c.clone().multiplyScalar(k * k));
    };
    const [p, q] = [bow(i), bow(i + 1)];
    const way = q.clone().sub(p);
    rig.move(bone, p.x, p.y - start.y, p.z).size(bone, 1, (way.length() + 0.02) / LINK, 1);
    rig.turns[rig.at(bone)]!.setFromUnitVectors(DOWN, way.normalize());
  }
}

/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}
