import { Matrix4, Quaternion, Vector3 } from "three";
import { CRAB, crab, type CrabOwn, DOWN, grounded, HOME, spent, type Stance, stanceOf } from "../../../src/levels/foes/crab";
import type { Foe, World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { ARM, crabParts, type Leg, LEGS, onArm, onLeg, type Side } from "./crab-shape";

/**
 * How the Crab moves. Its body as a whole follows `stanceOf`, which the rules know too; its six feet stand where the rules
 * have set them down. What is told here is all the rest: claws, eyes, jaws, and the loose tin of the car, which always comes later.
 */

type Three = readonly [number, number, number];
interface Posture {
  /** Added to the stance: how far, and its turn. */
  at: Three;
  tilt: Three;
  /** The crab inside its car: how far it has drawn back. */
  core: Three;
  /** A claw: where its wrist is as the body is modelled, which way the hand points, which way its knobs look, and how wide it gapes. */
  Rw: Three; Ra: Three; Rf: Three;
  Lw: Three; La: Three; Lf: Three;
  gape: readonly [right: number, left: number];
  /** Each eye: folded forward, and turned aside. */
  eyes: readonly [foldL: number, asideL: number, foldR: number, asideR: number];
  jaws: readonly [number];
  /** The bonnet's lid, and how far the bumper hangs. */
  tin: readonly [bonnet: number, bumper: number];
}
const CHANNELS = ["at", "tilt", "core", "Rw", "Ra", "Rf", "Lw", "La", "Lf", "gape", "eyes", "jaws", "tin"] as const;
type Channel = (typeof CHANNELS)[number];
const LATE: Readonly<Partial<Record<Channel, number>>> = { Lw: 0.05, La: 0.06, Lf: 0.06, eyes: 0.07, tin: 0.05 };

const minus = (a: Vec3, b: Vec3): Three => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const HAND = {
  R: { way: minus(ARM.R.tip, ARM.R.wrist), face: [-0.24, 0.12, 1] as Three },
  L: { way: minus(ARM.L.tip, ARM.L.wrist), face: [0.38, 0.24, 1] as Three },
} as const;
const unit = (a: Three): Three => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};
const STAND: Posture = {
  at: [0, 0, 0], tilt: [0, 0, 0], core: [0, 0, 0], Rw: onArm("R", "wrist"), Ra: unit(HAND.R.way), Rf: unit(HAND.R.face), Lw: onArm("L", "wrist"), La: unit(HAND.L.way), Lf: unit(HAND.L.face),
  gape: [0, 0], eyes: [0, 0, 0, 0], jaws: [0], tin: [0, 0],
};
const as = (change: Partial<Posture>, from: Posture = STAND): Posture => ({ ...from, ...change });

/** Its guard: the big claw across the right of its face and the small one before the left, and the eyes look over them. */
const GUARD = as({
  Rw: [-0.5, 0.67, 0.98], Ra: unit([0.8, -0.03, 0.42]), Rf: unit([-0.38, 0.2, 0.9]), Lw: [0.52, 0.71, 0.92], La: unit([-0.66, -0.24, 0.6]), Lf: unit([0.5, 0.35, 0.8]), gape: [0.05, 0.05],
});

type Way = "even" | "hit" | "out" | "over";
const WAYS: Readonly<Record<Way, (k: number) => number>> = {
  even: (k) => k * k * (3 - 2 * k), hit: (k) => k ** 1.7, out: (k) => 1 - (1 - k) ** 3, over: (k) => 1 - Math.exp(-5 * k) * Math.cos(k * 9) * (1 - k * k),
};
type Keys = readonly (readonly [second: number, posture: Posture, way?: Way])[];
function valueAt(keys: Keys, t: number, channel: Channel): number[] {
  const next = keys.findIndex(([second]) => second > t);
  if (next === 0) return [...keys[0]![1][channel]];
  if (next < 0) return [...keys[keys.length - 1]![1][channel]];
  const [[t0, a], [t1, b, way = "even"]] = [keys[next - 1]!, keys[next]!];
  const k = WAYS[way]((t - t0) / (t1 - t0));
  return a[channel].map((v, i) => lerp(v, b[channel][i]!, k));
}
const between = (keys: Keys, t: number): Posture => Object.fromEntries(CHANNELS.map((name) => [name, valueAt(keys, t - (LATE[name] ?? 0), name)])) as unknown as Posture;

// ---------- What it does with its claws ----------

/** The hook of the big claw: hauled out and up, wide open. */
const HAULED = as({
  tilt: [0, 0, -0.05], Rw: [-0.98, 0.84, 0.62], Ra: unit([-0.5, 0.8, 0.36]), Rf: unit([0.35, 0.1, 0.93]), Lw: [0.68, 0.68, 0.78], La: unit([0.25, -0.45, 0.85]), Lf: unit([0.5, 0.75, 0.3]),
  gape: [0.95, 0.35], eyes: [-0.1, 0.1, -0.35, -0.2], jaws: [0.35],
});
const SHUT = as({
  tilt: [0, 0, 0.03], Rw: [-0.28, 0.62, 1.2], Ra: unit([0.12, -0.1, 1]), Rf: unit([-0.1, 1, 0.12]), Lw: [0.7, 0.7, 0.68], La: unit([0.55, -0.4, 0.6]), Lf: unit([0.4, 0.8, 0.3]),
  gape: [-0.3, 0.1], eyes: [0.3, 0, 0.35, 0], jaws: [-0.1],
});
/** Swept back along the doors: only the bumper and the lights are in front. */
const TUCKED = as({
  Rw: [-0.86, 0.72, 0.6], Ra: unit([-0.12, -0.08, -0.98]), Rf: unit([-0.97, 0.25, 0.1]), Lw: [0.8, 0.68, 0.58], La: unit([0.12, -0.08, -0.98]), Lf: unit([0.97, 0.25, 0.1]),
  gape: [-0.28, -0.28], eyes: [0.95, 0.25, 0.95, -0.25], jaws: [-0.1],
});
const SPREAD = as({
  Rw: [-0.96, 0.74, 0.74], Ra: unit([-0.75, 0.1, 0.6]), Rf: unit([0.2, 0.9, 0.35]), Lw: [0.9, 0.76, 0.72], La: unit([0.75, 0.05, 0.6]), Lf: unit([-0.2, 0.9, 0.35]), gape: [0.55, 0.45], eyes: [-0.25, 0.25, -0.25, -0.25], jaws: [0.4],
});
/** Half-way from hanging before it to lying along the doors, round the outside. */
const OUTWARD: Partial<Posture> = {
  Rw: [-0.92, 0.72, 0.8], Ra: unit([-0.85, -0.15, 0.4]), Rf: unit([-0.35, 0.75, 0.5]), Lw: [0.84, 0.7, 0.76], La: unit([0.85, -0.15, 0.4]), Lf: unit([0.35, 0.75, 0.5]),
};
/** On its back its arms fall towards the ground, which is where its roof is. */
const LYING = as({
  Rw: [-0.96, 0.92, 0.62], Ra: unit([-0.72, 0.5, 0.42]), Rf: unit([-0.35, -0.6, 0.7]), Lw: [0.9, 0.9, 0.6], La: unit([0.72, 0.5, 0.42]), Lf: unit([0.35, -0.6, 0.7]), gape: [0.35, 0.35], eyes: [0.55, 0.3, 0.55, -0.3], tin: [-0.32, -0.1],
});
const INSIDE = as({
  core: [0, 0, -0.34], Rw: [-0.36, 0.72, 0.62], Ra: unit([0.35, -0.05, -0.93]), Rf: unit([0, 1, 0]), Lw: [0.36, 0.72, 0.62], La: unit([-0.35, -0.05, -0.93]), Lf: unit([0, 1, 0]), eyes: [1.5, 0, 1.5, 0],
});

const { snap, ram, flip, rise, skid } = CRAB;
const OUT = rise.seconds - 0.75;
const KEYS: Readonly<Record<string, Keys>> = {
  windup: [
    [0, GUARD],
    // First it dips towards him; then the claw is dragged out behind that.
    [0.17, as({ tilt: [0, 0, 0.03], Rw: [-0.44, 0.62, 1.04], Ra: unit([0.7, -0.35, 0.5]), gape: [-0.2, -0.1], eyes: [0.15, 0, 0.15, 0] }, GUARD)],
    [0.32, as({ tilt: [0, 0, 0], Rw: [-0.86, 0.72, 0.82], Ra: unit([-0.5, 0.05, 0.85]), Rf: unit([0.1, 0.7, 0.7]), gape: [0.35, 0.2], jaws: [0.2] }, GUARD)],
    [0.47, as({ tilt: [0, 0, -0.06], gape: [1.02, 0.35] }, HAULED), "out"],
    [snap.warns, HAULED],
  ],
  snap: [
    [0, HAULED],
    [0.055, as({ tilt: [0, 0, 0], Rw: [-0.72, 0.7, 1.02], Ra: unit([-0.42, 0.12, 0.9]), Rf: unit([0.1, 0.85, 0.45]), gape: [0.95, 0.3] }, HAULED), "hit"],
    [snap.at, SHUT, "hit"],
    [0.18, as({ tilt: [0.02, 0, 0.06], Rw: [-0.14, 0.6, 1.16], Ra: unit([0.42, -0.16, 0.9]), tin: [-0.12, 0] }, SHUT), "out"],
    [snap.lasts, as({ tilt: [0, 0, 0.03], Rw: [-0.18, 0.62, 1.15], Ra: unit([0.34, -0.12, 0.93]) }, SHUT)],
  ],
  rest: [
    [0, as({ tilt: [0, 0, 0.03], Rw: [-0.18, 0.62, 1.15], Ra: unit([0.34, -0.12, 0.93]) }, SHUT)],
    // It has caught nothing: the claw goes slack, and is too heavy to be brought back at once.
    [0.34, as({ tilt: [0.02, 0, 0.02], Rw: [-0.22, 0.61, 1.13], Ra: unit([0.3, -0.16, 0.94]), gape: [0.12, 0.05], eyes: [0.45, 0.15, 0.5, -0.1], jaws: [0.3] }, SHUT)],
    [0.62, as({ tilt: [0, 0, 0], Rw: [-0.28, 0.6, 1.1], Ra: unit([0.3, -0.18, 0.9]), Rf: unit([-0.15, 0.85, 0.5]), gape: [-0.1, 0], eyes: [0.1, 0.2, 0.1, 0.2] }, SHUT)],
    [1, as({ tilt: [0, 0, -0.02], Rw: [-0.6, 0.64, 0.94], Ra: unit([0.55, -0.3, 0.6]), gape: [0.3, 0.2] }, GUARD)],
    [snap.rests, GUARD],
  ],
  draw: [
    [0, GUARD],
    [0.16, as({ tilt: [0, 0, 0.02], ...OUTWARD, gape: [0.4, 0.4], eyes: [-0.3, 0.1, -0.3, -0.1], jaws: [0.4] })],
    [0.4, as({ tin: [-0.1, 0] }, TUCKED), "hit"],
    [0.52, as({ tin: [0, 0] }, TUCKED)],
    [ram.warns, TUCKED],
  ],
  charge: [[0, TUCKED]],
  skid: [
    [0, TUCKED],
    [0.1, as({ ...OUTWARD, eyes: [0.6, 0, 0.6, 0], tin: [-0.8, -0.05] }, TUCKED), "out"],
    [0.26, as({ tilt: [0, 0, 0], Rw: [-0.72, 0.74, 0.96], Ra: unit([0.1, -0.35, 0.93]), Rf: unit([-0.2, 0.93, 0.3]), Lw: [0.68, 0.72, 0.9], La: unit([-0.05, -0.4, 0.9]), Lf: unit([0.2, 0.9, 0.4]), eyes: [0.9, 0.1, 0.9, -0.1], tin: [-0.55, 0.03] })],
    [0.5, as({ tilt: [0, 0, 0], Rw: [-0.66, 0.66, 0.92], Ra: unit([0.3, -0.5, 0.8]), gape: [0.4, 0.35], eyes: [-0.6, 0.3, -0.6, -0.3], jaws: [0.45], tin: [-0.3, -0.05] })],
    // The weight has come after it: it sits down hard, and everything claps shut.
    [0.68, as({ tilt: [0, 0, 0.02], Rw: [-0.66, 0.58, 0.95], Ra: unit([0.35, -0.6, 0.72]), Lw: [0.6, 0.58, 0.88], eyes: [0.6, 0.1, 0.6, -0.1], gape: [-0.1, -0.05], jaws: [-0.1], tin: [0.02, 0.02] })],
    [0.85, as({ Rw: [-0.62, 0.62, 0.93], eyes: [0.25, -0.35, 0.2, -0.35], gape: [0.2, 0.2], jaws: [0.1] })],
    [skid.lasts, GUARD],
  ],
  flinch: [
    [0, GUARD],
    // The blow drives the claws back against its face, and the eyes go down behind them.
    [0.07, as({ tilt: [-0.03, 0, 0.035], core: [0, 0.01, -0.06], Rw: [-0.47, 0.74, 0.9], Ra: unit([0.8, 0.08, 0.36]), Lw: [0.46, 0.75, 0.86], La: unit([-0.68, -0.1, 0.55]), gape: [-0.25, -0.2], eyes: [1.15, 0.2, 1.15, -0.2], jaws: [-0.2], tin: [-0.12, 0] }, GUARD), "out"],
    [0.3, GUARD],
  ],
  stagger: [
    [0, GUARD],
    [0.12, as({ tilt: [0, 0, 0.06], eyes: [-0.7, 0.4, -0.7, -0.4], tin: [-0.5, -0.04] }, SPREAD), "out"],
    [0.34, as({ tilt: [0, 0, -0.07], Rw: [-0.8, 0.62, 0.84], Ra: unit([-0.1, -0.35, 0.9]), Lw: [0.74, 0.66, 0.84], La: unit([0.1, -0.5, 0.85]), eyes: [0.9, 0, 0.9, 0], tin: [0.02, 0.02] })],
    [0.6, as({ tilt: [0, 0, 0.03], eyes: [-0.15, 0.35, -0.1, 0.35], jaws: [0.3], tin: [-0.05, 0] })],
    [0.9, GUARD],
  ],
  flip: [
    [0, as({ tin: [0, 0] }, TUCKED)],
    [0.08, as({ core: [0, 0, 0.05], Rw: [-0.84, 0.76, 0.86], Ra: unit([-0.3, -0.1, 0.95]), Rf: unit([-0.9, 0.3, 0.2]), Lw: [0.78, 0.74, 0.84], La: unit([0.3, -0.1, 0.95]), Lf: unit([0.9, 0.3, 0.2]), tin: [-0.7, -0.08] }, TUCKED), "hit"],
    [0.26, as({ tin: [-1.25, -0.2] }, SPREAD), "out"],
    [0.5, as({ Ra: unit([-0.6, 0.35, 0.7]), La: unit([0.6, 0.35, 0.7]), tin: [-0.8, -0.05] }, SPREAD)],
    [flip.lands, as({ tin: [-0.1, -0.15] }, LYING), "hit"],
    [0.74, as({ Rw: [-0.98, 0.98, 0.62], Lw: [0.92, 0.96, 0.6], Ra: unit([-0.8, 0.56, 0.2]), La: unit([0.8, 0.56, 0.2]), tin: [-0.42, -0.02] }, LYING), "out"],
    [1.1, LYING],
    [flip.lands + flip.lies - 0.28, as({ gape: [0.1, 0.1] }, LYING)],
    // The big claw finds the ground and heaves.
    [flip.lands + flip.lies, as({ Rw: [-0.94, 1, 0.5], Ra: unit([-0.5, 0.8, 0.2]), gape: [-0.2, 0.3], jaws: [0.5] }, LYING)],
    [flip.lands + flip.lies + 0.4, as({ Rw: [-1, 0.96, 0.52], Ra: unit([-0.8, 0.55, 0.2]), Lw: [0.62, 0.8, 0.86], La: unit([-0.1, -0.1, 1]), Lf: unit([0.9, 0.3, 0.1]), gape: [0.5, 0], tin: [-0.1, 0] }, LYING)],
    [flip.lands + flip.lies + 0.76, as({ eyes: [-0.4, 0, -0.4, 0], tin: [-0.3, -0.05] }, SPREAD)],
    [DOWN, as({ eyes: [0.3, 0.3, 0.3, 0.3], gape: [0.2, 0.2] }, GUARD)],
  ],
  rise: [
    [0, INSIDE], [0.41, INSIDE], [0.44, as({ tin: [0.02, -0.03] }, INSIDE)], [0.5, as({ tin: [-0.55, -0.04] }, INSIDE), "out"], [0.62, as({ tin: [0, 0] }, INSIDE), "hit"], [OUT, INSIDE],
    [OUT + 0.14, as({ core: [0, 0, 0], ...OUTWARD, gape: [-0.25, -0.25], eyes: [1.3, 0, 1.3, 0] })],
    [OUT + 0.3, as({ ...SPREAD, eyes: [1, 0, 1, 0], gape: [0.8, 0.6] }), "out"],
    [OUT + 0.42, as({ ...SPREAD, eyes: [-0.45, 0.2, -0.45, -0.2], gape: [-0.3, 0.5], jaws: [0.5], tin: [-0.12, 0] }), "hit"],
    [rise.seconds, GUARD],
  ],
};

/** The four outer legs come out through the wheel arches while the car still lies on its sills; the middle ones once it is up. */
const ORDER: readonly Leg[] = ["FL", "BR", "BL", "FR", "ML", "MR"];
const comes = (leg: Leg): number => OUT - 0.42 + ORDER.indexOf(leg) * 0.075 + (leg[0] === "M" ? 0.17 : 0);
/** When a leg that stands too far out steps in under it, three by three. */
const gathers = (leg: Leg): number => OUT + (firstThree(leg) ? 0.42 : 0.56);

/** Drops out of the sky, or wakes where it stood; then the car stands up. */
function arriving(t: number): Stance {
  const heave = through([[OUT - 0.16, 0], [OUT - 0.08, -0.03], [OUT + 0.2, 0.62], [OUT + 0.36, 1.07], [OUT + 0.52, 0.97], [rise.seconds, 1]], t);
  // On the ground it stands on its sills, and tips over whichever corner is lifted first.
  const strain = smooth(OUT - 0.42, OUT, t) * (1 - smooth(OUT + 0.1, OUT + 0.3, t));
  const shiver = smooth(0.92, 1.05, t) * (1 - smooth(OUT + 0.15, OUT + 0.4, t)) * 0.012;
  const pitch = through([[0, 0.34], [0.42, 0.17], [0.5, -0.06], [0.56, 0.02], [0.65, 0]], t) + shiver * Math.sin(t * 61) + 0.03 * strain * Math.sin(t * 17);
  const roll = shiver * Math.sin(t * 73) + 0.035 * strain * Math.sin(t * 21 + 1);
  const sink = 0.47 * (1 - Math.min(1, heave));
  const drop = t < 0.42 ? 9 * (1 - (t / 0.42) ** 1.8) : t < 0.56 ? 0.13 * Math.sin((Math.PI * (t - 0.42)) / 0.14) : 0;
  const lying = grounded(pitch, roll, sink);
  return { up: Math.max(-0.39 * (1 - heave), lying) + drop, forth: 0, pitch, yaw: 0, roll, sink };
}

// ---------- Where its feet are ----------

/** The world it walks in and how far the picture lies after its last step, as `crab-effects.ts` hands them over; null in the workshop. */
export const stage: { w: World | null; k: number } = { w: null, k: 1 };
interface Stand { x: number; up: number; z: number }
type Feet = Record<Leg, Stand>;
const known = new Map<number, Feet>();
const firstThree = (leg: Leg): boolean => leg === "FL" || leg === "MR" || leg === "BL";
const feetBy = (of: (leg: Leg) => Stand): Feet => Object.fromEntries(LEGS.map((leg) => [leg, of(leg)])) as Feet;
const AT_HOME: Feet = feetBy((leg) => ({ x: HOME[leg][0], up: 0, z: HOME[leg][1] }));

function standing({ seed, act, t, speed }: Moment): Feet {
  const foe = stage.w?.foes.find(({ id, who }) => id === seed && who === "crab");
  if (foe) {
    const { feet } = foe.own as CrabOwn;
    const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    // It is drawn between two steps, and its feet have to stand still for all that.
    const [x, z] = [lerp(foe.was.x, foe.x, stage.k), lerp(foe.was.z, foe.z, stage.k)];
    const now = feetBy((leg) => {
      const [dx, dz] = [feet[leg].x - x, feet[leg].z - z];
      return { x: dx * c - dz * s, up: feet[leg].up, z: dx * s + dz * c };
    });
    known.set(seed, now);
    return now;
  }
  const last = known.get(seed);
  if (last && stage.w) return last;
  if (act !== "sidle") return AT_HOME;
  // Alone in the workshop it walks to its left.
  const [round, fast] = [0.34, speed.left || crab.tune.speed];
  return feetBy((leg) => {
    const phase = (t / round + (firstThree(leg) ? 0 : 0.5)) % 1;
    const swings = Math.max(0, (phase - 0.52) / 0.48);
    const off = fast * round * (phase < 0.52 ? 0.26 - phase : lerp(-0.26, 0.26, smooth(0, 1, swings)));
    return { x: HOME[leg][0] + off, up: Math.sin(Math.PI * swings) * 0.17, z: HOME[leg][1] };
  });
}
/** Drawn in under the car, and drumming there while it charges. */
const UNDER = { F: [0.6, 0.5], M: [0.68, 0.04], B: [0.56, -0.44] } as const;
const STRIDE = 1.05;
function under(leg: Leg, way: number | null): Stand {
  const [x, z] = UNDER[leg[0] as "F" | "M" | "B"];
  const side = leg[1] === "L" ? 1 : -1;
  if (way === null) return { x: x * side, up: 0, z };
  const phase = (((way / STRIDE + (firstThree(leg) ? 0 : 0.5)) % 1) + 1) % 1;
  const back = STRIDE * 0.36;
  const swings = Math.max(0, (phase - 0.36) / 0.64);
  return { x: x * side, up: Math.sin(Math.PI * swings) * 0.13, z: z + (phase < 0.36 ? back / 2 - STRIDE * phase : lerp(-back / 2, back / 2, smooth(0, 1, swings))) };
}
const step = (a: Stand, b: Stand, k: number, high: number): Stand => ({ x: lerp(a.x, b.x, k), up: lerp(a.up, b.up, k) + high * Math.sin(Math.PI * k), z: lerp(a.z, b.z, k) });
/** Legs in the air, as its body is modelled: wild at first, then tired, and wild again before it throws itself over. */
function waving(leg: Leg, t: number, seed: number): Vec3 {
  const side = leg[1] === "L" ? 1 : -1;
  const own = LEGS.indexOf(leg) * 1.9 + seed;
  const wild = through([[0, 0.5], [flip.lands, 1.1], [1.4, 1], [2.1, 0.35], [2.5, 0.8], [2.95, 0.3], [3.25, 1.2], [3.7, 1.2], [4.05, 0.6]], t);
  const turn = 1.7 * t + 5.2 * (t + 0.18 * Math.sin(t * 2.1)) + own;
  const { hip } = { hip: onLeg(leg, "hip") };
  return [
    side * (0.86 + 0.14 * wild * Math.cos(turn)), hip[1] - 0.34 + 0.3 * wild * Math.sin(turn) + 0.26 * (1 - Math.min(1, wild)), HOME[leg][1] * 1.12 + 0.2 * wild * Math.cos(turn * 0.8 + own),
  ];
}

// ---------- From a posture to the bones ----------

const v = ([x, y, z]: Vec3): Vector3 => new Vector3(x, y, z);
const frame = (way: Vector3, side: Vector3): Quaternion => {
  const x = way.clone().normalize();
  const z = side.clone().addScaledVector(x, -side.dot(x));
  if (z.lengthSq() < 1e-8) z.set(x.y, -x.x, 0.01);
  z.normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
};
/** Turns a bone so that what was modelled along `was` points along `way`, and does not twist: `side` stays beside it. */
function point(rig: Rig, bone: string, parent: string, was: Vector3, wasSide: Vector3, way: Vector3, side: Vector3): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(frame(way, side).multiply(frame(was, wasSide).invert())));
}
const rotationOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(rig.world(bone)));

/** Three pieces in one plane that stands on the ground, or on its belly when that is up. `out` is how far the claw leans outwards. */
function setLeg(rig: Rig, leg: Leg, foot: Vector3, out = 0.12): void {
  const [root, knee, ankle, tip] = (["hip", "knee", "ankle", "tip"] as const).map((joint) => v(onLeg(leg, joint))) as [Vector3, Vector3, Vector3, Vector3];
  const [first, second, last] = [knee.clone().sub(root), ankle.clone().sub(knee), tip.clone().sub(ankle)];
  const turned = rotationOf(rig, "body");
  const up = new Vector3(0, 1, 0).applyQuaternion(turned);
  const hip = v(rig.point("body", onLeg(leg, "hip")));
  const side = leg[1] === "L" ? 1 : -1;
  const splay = new Vector3(side, 0, HOME[leg][1] * 0.75).normalize();
  const away = foot.clone().sub(hip);
  away.addScaledVector(up, -away.dot(up));
  const own = splay.clone().applyQuaternion(turned);
  // Where the foot comes under the hip, the knee still points its own way.
  const lies = away.length();
  away.normalize().lerp(own, 0.3 + 0.7 * smooth(0.5, 0.2, lies)).normalize();
  const way = away.clone().multiplyScalar(out).sub(up).normalize();
  const gap = foot.clone().addScaledVector(way, -last.length()).sub(hip);
  const [p, q] = [first.length(), second.length()];
  const long = Math.min(Math.max(gap.length(), Math.abs(p - q) + 0.03), (p + q) * 0.998);
  gap.normalize();
  const across = away.clone().cross(up);
  across.addScaledVector(gap, -across.dot(gap)).normalize();
  const along = (p * p - q * q + long * long) / (2 * long);
  const raised = gap.clone().multiplyScalar(along).addScaledVector(across.clone().cross(gap), Math.sqrt(Math.max(0, p * p - along * along)));
  const flat = splay.clone().cross(new Vector3(0, 1, 0));
  point(rig, `thigh${leg}`, "body", first, flat, raised, across);
  const bent = gap.clone().multiplyScalar(long).sub(raised);
  point(rig, `shin${leg}`, `thigh${leg}`, second, flat, bent, across);
  // Out of reach, the last piece points at where it wanted to go.
  const reached = hip.clone().addScaledVector(gap, long);
  point(rig, `tip${leg}`, `shin${leg}`, last, flat, foot.clone().sub(reached), across);
}

/** The outermost points of each hand, as modelled: a claw that would go into the ground is lifted by what these say. */
let outermost: Record<Side, readonly { bone: string; at: Vec3 }[]> | null = null;
function outside(): Record<Side, readonly { bone: string; at: Vec3 }[]> {
  if (outermost) return outermost;
  const parts = crabParts();
  const ways: Vec3[] = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) ways.push([x, y, z]);
  const of = (bone: string): { bone: string; at: Vec3 }[] => {
    const points = parts.filter((part) => part.bone === bone).flatMap(({ mesh: { data } }) => Array.from({ length: data.length / 14 }, (_, i): Vec3 => [data[i * 14]!, data[i * 14 + 1]!, data[i * 14 + 2]!]));
    const along = (p: Vec3, way: Vec3): number => p[0] * way[0] + p[1] * way[1] + p[2] * way[2];
    return [...new Set(ways.map((way) => points.reduce((best, p) => (along(p, way) > along(best, way) ? p : best))))].map((at) => ({ bone, at }));
  };
  return (outermost = { L: [...of("handL"), ...of("thumbL")], R: [...of("handR"), ...of("thumbR")] });
}

function setClaw(rig: Rig, side: Side, wrist: Three, way: Three, face: Three, gape: number): void {
  const out = side === "L" ? 1 : -1;
  const turned = rotationOf(rig, "body");
  const elbow = rig.point("body", [wrist[0] * 0.5 + out * 1.3, wrist[1] * 0.5 + 0.55, wrist[2] * 0.5 - 0.1]);
  const [x, y, z] = rig.point("body", wrist);
  const reach = (up: number): void => {
    rig.reach(`arm${side}`, `fore${side}`, onArm(side, "wrist"), [x, y + up, z], elbow);
    point(rig, `hand${side}`, `fore${side}`, v(HAND[side].way), v(HAND[side].face), v(way).applyQuaternion(turned), v(face).applyQuaternion(turned));
  };
  rig.turns[rig.at(`thumb${side}`)]!.setFromAxisAngle(v(HAND[side].face).normalize(), -out * gape);
  reach(0);
  const low = Math.min(...outside()[side].map(({ bone, at }) => rig.point(bone, at)[1]));
  if (low < 0.01) reach(0.01 - low);
}

function take(rig: Rig, stance: Stance, p: Posture, loose: readonly [up: number, pitch: number, roll: number]): void {
  rig.turn("root", stance.pitch + p.tilt[0], stance.yaw + p.tilt[1], stance.roll + p.tilt[2]).move("root", p.at[0], stance.up + p.at[1], stance.forth + p.at[2]);
  // The car only lies on it: it comes later than the body does, and turns less.
  rig.move("car", 0, -stance.sink + loose[0], 0).turn("car", loose[1], -stance.yaw * 0.12, loose[2]);
  rig.turn("bonnet", Math.min(0.03, p.tin[0])).turn("bumper", 0, 0, p.tin[1]);
  rig.move("body", ...p.core);
  rig.turn("jawL", 0, 0, p.jaws[0]).turn("jawR", 0, 0, -p.jaws[0]);
  rig.turn("eyeL", p.eyes[0], 0, -p.eyes[1]).turn("eyeR", p.eyes[2], 0, -p.eyes[3]);
  setClaw(rig, "R", p.Rw, p.Ra, p.Rf, p.gape[0]);
  setClaw(rig, "L", p.Lw, p.La, p.Lf, p.gape[1]);
}

// ---------- The acts ----------

const TAU = Math.PI * 2;
const BREATH = 3.6;
export const acts: Readonly<Record<string, Act>> = {
  idle: { seconds: BREATH, loops: true }, sidle: { seconds: 0.68, loops: true }, windup: { seconds: snap.warns, loops: false }, snap: { seconds: snap.lasts, loops: false }, rest: { seconds: snap.rests, loops: false },
  draw: { seconds: ram.warns, loops: false }, charge: { seconds: 0.5, loops: true }, skid: { seconds: skid.lasts, loops: false }, flip: { seconds: DOWN, loops: false },
  flinch: { seconds: 0.3, loops: false }, stagger: { seconds: crab.tune.stagger, loops: false }, rise: { seconds: rise.seconds, loops: false }, wake: { seconds: rise.seconds - rise.wakes, loops: false }, death: { seconds: 1.8, loops: false },
};

const plus = (a: Three, x: number, y: number, z: number): Three => [a[0] + x, a[1] + y, a[2] + z];
/** Breathing, looking about, and its habit: the small claw wipes one eye clean. */
function calm(moment: Moment, walks: number): Posture {
  const { time, seed } = moment;
  const own = time + seed * 1.37;
  const k = (own / BREATH) % 1;
  const air = Math.sin(own * 1.75 + 0.35 * Math.sin(own * 1.75));
  const late = Math.sin(own * 1.75 - 0.6);
  const wipe = walks > 0 ? 0 : smooth(0.34, 0.44, k) * (1 - smooth(0.66, 0.76, k));
  const rub = wipe * Math.sin(k * TAU * 9);
  const snaps = Math.max(0, Math.sin((k - 0.02) * TAU * 2)) ** 6 * (1 - wipe);
  const look = (at: number): number => 0.3 * Math.tanh(3 * Math.sin(own * 0.9 + at)) + 0.08 * Math.sin(own * 5.3 + at * 3);
  const mixed = (a: Three, b: Three): Three => [lerp(a[0], b[0], wipe), lerp(a[1], b[1], wipe), lerp(a[2], b[2], wipe)];
  return as({
    at: [0, 0.016 * air, 0], tilt: [0.008 * late, 0, 0.006 * Math.sin(own * 0.8)],
    Rw: plus(GUARD.Rw, 0, 0.018 * late, 0.012 * air), Rf: GUARD.Rf, Ra: unit(plus(GUARD.Ra, 0, 0.03 * late, 0)), gape: [0.05 + 0.3 * snaps, 0.06 + 0.12 * Math.max(0, air) + 0.2 * wipe],
    Lw: mixed(plus(GUARD.Lw, 0, 0.014 * late, 0), [0.6, 0.62 + 0.03 * rub, 0.96]), La: unit(mixed(GUARD.La, [-0.72, 0.42 + 0.1 * rub, 0.46])), Lf: unit(mixed(GUARD.Lf, [0.5, 0.8, 0.3])),
    eyes: [-0.05 + 0.1 * look(1.3) + 0.5 * wipe + 0.18 * rub, look(0) * (1 - wipe) - 0.25 * wipe, -0.05 + 0.1 * look(2.6), look(0.5)], jaws: [0.12 + 0.12 * Math.sin(own * 7.3) * (0.5 + 0.5 * Math.sin(own * 1.1))],
  });
}

const goneFrom = 0.92;
export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, before } = moment;
  if (act === "death" && before?.act === "flip") {
    curlUp(rig, t, before.t, seed);
    return;
  }
  const awake = act === "wake" ? t + rise.wakes : t;
  const arrives = act === "rise" || act === "wake" ? arriving(awake) : null;
  const stance = act === "death" ? sinking(t) : arrives ?? stanceOf(act, t);
  const keys = KEYS[act === "wake" ? "rise" : act];
  const feet = standing(moment);
  const p = act === "death" ? DYING(t) : keys ? between(keys, awake) : calm(moment, act === "sidle" ? 1 : 0);
  let loose: [number, number, number] = [0, 0, 0];
  if (act === "sidle") {
    // Whichever three are in the air, the body leans over the other three, and the car sways after that.
    const [one, two] = [(feet.FL.up + feet.MR.up + feet.BL.up) / 0.51, (feet.FR.up + feet.ML.up + feet.BR.up) / 0.51];
    const { ahead, left } = moment.speed;
    const sway = one - two;
    Object.assign(p, {
      at: [0, -0.035 + 0.045 * Math.max(one, two), 0], tilt: [0.03 * ahead * 0.4 + 0.012 * sway, 0.03 * sway, -0.03 * Math.max(-1, Math.min(1, left)) + 0.028 * sway],
      Rw: plus(p.Rw, -0.02 * left, 0.05 + 0.025 * sway, 0), Lw: plus(p.Lw, -0.02 * left, 0.04 - 0.025 * sway, 0),
    });
    loose = [0.012 * Math.abs(sway), 0.012 * sway, -0.03 * sway];
  } else if (act !== "flip" && act !== "rise" && act !== "wake" && act !== "idle" && act !== "charge") {
    const was = act === "death" ? sinking(t - 0.07) : stanceOf(act, t - 0.07);
    loose = [(was.up - stance.up) * 0.22, (was.pitch - stance.pitch) * 0.45, 0];
  }
  if (act === "windup") Object.assign(p, { gape: [p.gape[0] + 0.05 * smooth(0.45, 0.6, t) * Math.sin(time * 43), p.gape[1]], tilt: plus(p.tilt, 0.006 * smooth(0.45, 0.6, t) * Math.sin(time * 51), 0, 0) });
  if (act === "draw" || act === "charge") {
    // The strain before it lets go; then it rattles over the ground.
    const much = act === "charge" ? 1 : smooth(0.55, 0.85, t) * 0.7;
    const beat = act === "charge" ? moment.way * 11 : time * 58;
    Object.assign(p, { at: [0.006 * much * Math.sin(beat * 1.3), 0.012 * much * Math.sin(beat), 0], tin: [p.tin[0] - 0.05 * much * Math.max(0, Math.sin(beat * 0.7)), 0.02 * much * Math.sin(beat * 0.9)] });
    loose = [loose[0] + 0.01 * much * Math.sin(beat + 1), loose[1] + 0.008 * much * Math.sin(beat * 0.8), 0.012 * much * Math.sin(beat * 0.6)];
  }
  if (act === "flip" && t > 0.7 && t < 3.4) {
    // Dizzy: its eyes go round, its claws snap at nothing.
    const much = smooth(0.7, 0.95, t) * (1 - smooth(3.2, 3.4, t));
    Object.assign(p, {
      eyes: [p.eyes[0] + 0.32 * much * Math.sin(t * 6), p.eyes[1] + 0.32 * much * Math.cos(t * 6), p.eyes[2] + 0.32 * much * Math.sin(t * 6 + 1.5), p.eyes[3] + 0.32 * much * Math.cos(t * 6 + 1.5)],
      gape: [p.gape[0] + 0.35 * much * Math.sin(t * 7.1), p.gape[1] + 0.35 * much * Math.sin(t * 8.3 + 1)], jaws: [0.2 + 0.25 * much * Math.sin(t * 13)],
      Rw: plus(p.Rw, 0, 0.07 * much * Math.sin(t * 3.3), 0.05 * much * Math.sin(t * 2.7)), Lw: plus(p.Lw, 0, 0.08 * much * Math.sin(t * 3.9 + 2), 0.05 * much * Math.sin(t * 3.1)),
    });
  }
  take(rig, stance, p, loose);
  for (const leg of LEGS) {
    const foot = feet[leg];
    const order = LEGS.indexOf(leg);
    const inBody = (at: Vec3): Vector3 => v(rig.point("body", at));
    const ground = ({ x, up, z }: Stand): Vector3 => new Vector3(x, up, z);
    if (act === "draw") {
      const k = smooth(0, 1, (t - 0.14 - (order % 3) * 0.05 - (firstThree(leg) ? 0 : 0.04)) / 0.17);
      setLeg(rig, leg, ground(step(foot, under(leg, null), k, 0.12)), lerp(0.12, 0.02, k));
    } else if (act === "charge") setLeg(rig, leg, ground(under(leg, moment.way)), 0.02);
    else if (act === "skid" && t < 0.42) {
      const k = smooth(0.01 + order * 0.012, 0.13 + order * 0.012, t);
      // Dug in wide and well ahead, for as long as it slides.
      const braced = smooth(0.02, 0.14, t) * (1 - smooth(0.27, 0.41, t));
      const { x, z } = AT_HOME[leg];
      setLeg(rig, leg, ground(step(under(leg, null), { x: x * (1 + 0.13 * braced), up: 0, z: z + 0.17 * braced }, k, 0.1)), 0.12);
    } else if (act === "flip") {
      const lift = smooth(0.03, 0.2, t);
      const down = smooth(DOWN - 0.42 + order * 0.02, DOWN - 0.16 + order * 0.02, t);
      const air = inBody(waving(leg, t, seed));
      if (lift < 1) air.lerpVectors(ground(under(leg, null)), air, lift);
      if (down > 0) air.lerp(ground(AT_HOME[leg]), down);
      // Rolling over, those that come underneath fold up against it.
      if (t > flip.lands) air.y = Math.max(air.y, 0.03);
      setLeg(rig, leg, air, lerp(lerp(0.05, 0.5, lift), 0.12, down));
    } else if (arrives) {
      const k = smooth(0, 0.17, awake - comes(leg));
      const [side, home] = [leg[1] === "L" ? 1 : -1, AT_HOME[leg]];
      const inside: Stand = leg[0] === "M" ? { x: 0.5 * side, up: 0.24, z: 0 } : { x: 0.5 * side, up: 0.14, z: Math.sign(home.z) * 0.56 };
      // Low and wide it gets most out of them; then it gathers them in.
      const far = leg[0] === "M" ? 1.3 : 1.46;
      const wide: Stand = { x: home.x * far, up: 0, z: home.z * far };
      const gathered = smooth(0, 0.13, awake - gathers(leg));
      setLeg(rig, leg, ground(k < 1 ? step(inside, wide, k, 0.09) : step(wide, home, gathered, 0.11)), lerp(1.6, 0.12, smooth(OUT, OUT + 0.45, awake)));
      if (k < 1) rig.size(`thigh${leg}`, lerp(0.1, 1, smooth(0, 0.6, k)));
    } else if (act === "death") {
      const falls = leg[1] === "R" ? 0.22 : 0.36;
      const k = smooth(falls + order * 0.008, falls + 0.2 + order * 0.012, t);
      const twitch = 0.05 * Math.max(0, Math.sin(t * 19 + order * 2)) * smooth(0.62, 0.72, t) * (1 - smooth(0.85, 1.2, t));
      setLeg(rig, leg, ground(step(foot, { x: HOME[leg][0] * 1.24, up: 0.015 + twitch, z: HOME[leg][1] * 1.2 }, k, 0.06)), lerp(0.12, 1.5, k));
    } else setLeg(rig, leg, ground(foot));
  }
  if (arrives) {
    // Hidden in the car, the claws have to be small.
    const k = smooth(OUT, OUT + 0.12, awake);
    if (k < 1) for (const side of ["L", "R"] as const) rig.size(`arm${side}`, lerp(0.35, 1, k));
  }
}

/** Hit to the heart it rears up and hangs there; then the legs give way, those on its right first, and the car comes down a moment later on top of it. */
function sinking(t: number): Stance {
  return {
    up: through([[0, 0], [0.13, 0.11], [0.25, 0.08], [0.43, -0.35], [0.51, -0.31], [0.61, -0.45], [0.69, -0.425], [0.78, -0.44]], t), forth: through([[0, 0], [0.13, -0.13], [0.25, -0.12], [0.45, 0.02]], t),
    pitch: through([[0, 0], [0.13, -0.27], [0.25, -0.23], [0.43, 0.07], [0.56, -0.01], [0.7, 0.02]], t), yaw: 0, roll: through([[0.13, 0], [0.25, 0.05], [0.43, 0.17], [0.61, -0.045], [0.72, 0.03], [0.82, 0.02]], t),
    sink: through([[0.22, 0], [0.32, -0.05], [0.47, 0.15], [0.55, 0.07], [0.65, 0.16]], t),
  };
}
const FALLEN: Partial<Posture> = { core: [0, 0, -0.17], Rw: [-0.82, 0.62, 0.86], Ra: unit([0.3, -0.02, 0.94]), Rf: unit([-0.2, 0.95, 0.2]), Lw: [0.78, 0.6, 0.84], La: unit([-0.16, -0.04, 0.96]), Lf: unit([0.2, 0.95, 0.2]) };
const DEAD: Keys = [
  [0, GUARD],
  [0.12, as({ Rw: [-0.96, 0.96, 0.7], Ra: unit([-0.5, 0.82, 0.25]), Rf: unit([0.35, 0.2, 0.9]), Lw: [0.88, 0.94, 0.7], La: unit([0.5, 0.8, 0.25]), Lf: unit([-0.35, 0.2, 0.9]), gape: [0.95, 0.8], eyes: [-0.8, 0.45, -0.8, -0.45], jaws: [0.6], tin: [-0.35, 0] }), "out"],
  [0.25, as({ core: [0, 0, -0.02], Rw: [-0.98, 0.98, 0.66], Ra: unit([-0.56, 0.8, 0.12]), Rf: unit([0.35, 0.2, 0.9]), Lw: [0.9, 0.95, 0.66], La: unit([0.58, 0.78, 0.12]), Lf: unit([-0.35, 0.2, 0.9]), gape: [1.05, 0.9], eyes: [-0.6, 0.55, -0.9, -0.3], jaws: [0.45], tin: [-0.1, 0] })],
  [0.45, as({ ...FALLEN, gape: [0.5, 0.4], eyes: [0.6, 0.2, 0.6, -0.2], tin: [-0.95, -0.02] }), "hit"],
  // Big as it is, the claw bounces once.
  [0.54, as({ ...FALLEN, Rw: [-0.82, 0.7, 0.87], gape: [0.2, 0.2], eyes: [1, 0.3, 1, -0.3], tin: [-0.7, -0.12] })],
  [0.66, as({ ...FALLEN, gape: [0.42, 0.3], eyes: [1.3, 0.3, 1.3, -0.3], tin: [0, -0.06] }), "hit"],
  [1.05, as({ ...FALLEN, gape: [0.06, 0.02], eyes: [1.35, 0.3, 1.4, -0.3], jaws: [-0.1], tin: [0, -0.09] })],
];
const DYING = (t: number): Posture => between(DEAD, t);

/** Felled on its back it stays there: the legs fold in over the belly, as those of dead crabs do. */
function curlUp(rig: Rig, t: number, was: number, seed: number): void {
  const from = Math.max(flip.lands + 0.4, Math.min(was, flip.lands + flip.lies - 0.3));
  const roll = Math.PI + 0.12 * Math.exp(-2.6 * t) * Math.sin(t * 9);
  const k = smooth(0.15, 0.8, t);
  const p = between([[0, LYING], [0.12, as({ gape: [0.9, 0.8], eyes: [-0.4, 0.4, -0.4, -0.4], jaws: [0.5] }, LYING), "out"], [0.7, as({ Rw: [-0.9, 0.98, 0.6], Lw: [0.86, 0.96, 0.58], gape: [0, 0], eyes: [1.1, 0.5, 1.1, -0.5] }, LYING)]], t);
  take(rig, { up: grounded(0, roll), forth: 0, pitch: 0, yaw: 0, roll, sink: 0 }, p, [0, 0, 0]);
  for (const leg of LEGS) {
    const [air, side] = [waving(leg, from + t * 0.6 * (1 - k), seed), leg[1] === "L" ? 1 : -1];
    const in_: Vec3 = [side * 0.42, 0.18, HOME[leg][1] * 0.5 + 0.1];
    setLeg(rig, leg, v(rig.point("body", [lerp(air[0], in_[0], k), lerp(air[1], in_[1], k), lerp(air[2], in_[2], k)])), lerp(0.5, -0.4, k));
  }
}

/** Once its soft place has had enough, it goes dark until the claws open again. */
export function glow(act: string, t: number, moment: Moment): Glow {
  const shines = shine(act, t, moment);
  const foe = stage.w?.foes.find(({ id, who }) => id === moment.seed && who === "crab");
  return foe && spent(foe as Foe<CrabOwn>) ? { ...shines, weak: 0.34 } : shines;
}
function shine(act: string, t: number, moment: Moment): Glow {
  const { time, seed } = moment;
  const beat = 0.5 + 0.5 * Math.sin(time * 2.6 + seed);
  // Behind its claws the amber only smoulders; it flares up as soon as they open. And the light that it has left has a loose contact.
  const flicker = Math.sin(time * 1.9 + seed) > 0.93 ? 0.55 : 1;
  const calmly = { weak: 0.72 + 0.12 * beat, threat: 0.95 * flicker, gone: 0 };
  switch (act) {
    case "windup": return { ...calmly, weak: through([[0.1, 0.8], [0.32, 1.3]], t), threat: through([[0, 1], [0.3, 1.3], [0.7, 2.3]], t) };
    case "snap": return { ...calmly, weak: 1.3, threat: 2.3 };
    case "rest": return { ...calmly, weak: through([[0, 1.3], [0.2, 1.5], [0.9, 1.5], [1.25, 0.8]], t), threat: through([[0, 2], [0.4, 0.7], [1.2, 1]], t) };
    // Three flashes, each longer than the last; after the third they stay on.
    case "draw": return { ...calmly, weak: 1.2, threat: (t > 0.1 && t < 0.2) || (t > 0.32 && t < 0.48) || t > 0.6 ? 3 : 0.25 };
    case "charge": return { ...calmly, weak: 1.2, threat: 2.8 + 0.3 * Math.sin(time * 40) };
    case "skid": return { ...calmly, weak: through([[0, 1.2], [0.4, 1.45], [1.1, 1.4], [1.5, 0.8]], t), threat: through([[0, 2.6], [0.3, 0.8], [1.5, 1]], t) };
    case "flip": return { weak: through([[0, 1.2], [0.6, 1.7], [3.5, 1.6], [4.3, 1.1], [DOWN, 0.8]], t) + 0.25 * Math.sin(t * 7), threat: t < 0.1 ? 3 : t < 3.6 ? (Math.sin(t * 31) * Math.sin(t * 12.7) > 0.45 ? 1 : 0.12) : 1, gone: 0 };
    case "flinch": return { ...calmly, weak: 1.3 - 1.8 * t };
    case "stagger": return { ...calmly, weak: through([[0, 1.1], [0.1, 1.4], [0.6, 1.4], [0.9, 0.8]], t), threat: Math.sin(t * 40) > 0 ? 1 : 0.2 };
    case "rise": case "wake": {
      const now = act === "wake" ? t + rise.wakes : t;
      const lit = now < 0.96 ? 0 : now < 1.02 ? 1.4 : now < 1.1 ? 0.05 : now < 1.16 ? 1.8 : now < 1.24 ? 0.1 : smooth(1.24, 1.5, now) * 1.5;
      return { weak: through([[OUT, 0], [OUT + 0.4, 1.2], [rise.seconds, 0.8]], now), threat: lit, gone: 0 };
    }
    case "death": return { weak: 1.6 * (1 - smooth(0.45, 1.3, t)) + 0.25, threat: t < 0.25 ? 2.4 : t < 0.62 ? (Math.sin(t * 60) > 0 ? 1.6 : 0.1) : 0.9 * Math.max(0, Math.sin(t * 25)) * (1 - smooth(0.7, 1.1, t)), gone: smooth(goneFrom, 1.8, t) };
    default: return calmly;
  }
}
