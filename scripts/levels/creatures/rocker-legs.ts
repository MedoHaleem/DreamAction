import { Matrix4, Quaternion, Vector3 } from "three";
import { hex, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Moment, type Part, type Rig } from "../../arena/creatures/rig";
import { ball, darker, pipe } from "./rocker-shape";
import { piece } from "./opera-chamber";
import { ease } from "./motion";
import { mix, SIDES } from "./terror-kit";

/** The six knitting needles the Cradle-Spider goes on: a thigh, a shin and a long point, each on a joint of its own, so that a point can stand still while everything above it moves. */

export interface Needle {
  s: number;
  row: number;
  bones: readonly [string, string, string];
  hip: Vec3;
  knee: Vec3;
  ball: Vec3;
  foot: Vec3;
  /** Its place in the round of steps, 0 to 1. */
  phase: number;
}
/** Where a point stands, which way its needle leans from there up to its ball, and how far its knee is swung out sideways (0: it stands up, 1: it lies out). */
export interface Stand { foot: Vec3; up: Vec3; out?: number }

const ROWS = [
  { hip: [0.31, 0.44, 0.2], knee: [0.49, 0.63, 0.42], ball: [0.6, 0.36, 0.62], foot: [0.58, 0, 0.68] },
  { hip: [0.315, 0.44, 0], knee: [0.555, 0.69, 0], ball: [0.766, 0.43, 0], foot: [0.755, 0, 0.02] },
  { hip: [0.31, 0.44, -0.2], knee: [0.45, 0.67, -0.4], ball: [0.54, 0.41, -0.6], foot: [0.52, 0, -0.66] },
] as const;
export const legs: readonly Needle[] = SIDES.flatMap((s) => ROWS.map((at, row): Needle => {
  const [hip, knee, joint, foot] = [at.hip, at.knee, at.ball, at.foot].map(([x, y, z]): Vec3 => [s * x, y, z]) as [Vec3, Vec3, Vec3, Vec3];
  // Three stand while three go; the hindmost of three is a little early, as with every spider.
  return { s, row, bones: [`leg${s}${row}`, `shin${s}${row}`, `point${s}${row}`], hip, knee, ball: joint, foot, phase: ((row + (s > 0 ? 1 : 0)) % 2 ? 0.5 : 0) + (row - 1) * -0.035 };
}));
export const legBones: readonly Bone[] = legs.flatMap(({ bones: [leg, shin, point], hip, knee, ball: joint }) => [{ name: leg, parent: "body", at: hip }, { name: shin, parent: leg, at: knee }, { name: point, parent: shin, at: joint }]);

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const upOf = ({ ball: joint, foot }: Needle): Vec3 => sub(joint, foot);

/**
 * Puts a point where it is to stand. Each piece is turned the shortest way from how it was modelled, so nothing ever spins about its own
 * length, as `Rig.reach` lets a limb do that bends past a right angle. Call it once the body is in place.
 */
export function stand(rig: Rig, { bones: [leg, shin, point], hip, knee, ball: joint, foot, s, row }: Needle, { foot: to, up, out: lies = 0 }: Stand): void {
  const back = rig.world("body").clone().invert();
  const at = rig.bones[rig.at("body")]!.at;
  const own = (p: Vec3): Vector3 => new Vector3(...p).applyMatrix4(back);
  const long = Math.hypot(...sub(joint, foot));
  const high = Math.hypot(...up) || 1;
  const goal = own([to[0] + (up[0] / high) * long, to[1] + (up[1] / high) * long, to[2] + (up[2] / high) * long]);
  const tip = own(to);
  const root = new Vector3(...sub(hip, at));
  const [first, second, third] = [new Vector3(...sub(knee, hip)), new Vector3(...sub(joint, knee)), new Vector3(...sub(foot, joint))];
  const [p, q] = [first.length(), second.length()];
  const way = goal.clone().sub(root);
  // It never quite straightens a knee: the last tenth comes slower and slower, or the knee would snap.
  const [asked, free, most] = [way.length(), (p + q) * 0.88, (p + q) * 0.985];
  const far = asked < free ? Math.max(asked, Math.abs(p - q) + 0.05) : free + (most - free) * Math.tanh((asked - free) / (most - free));
  way.normalize();
  // Its knee stands up over a low ball, and has to swing out of the way of a high one: with the act, so that it never jumps across.
  const swung = lies * 1.5;
  const up1 = new Vector3(0, 1, 0).addScaledVector(way, -way.y).normalize();
  const out = new Vector3(way.z, 0, -way.x).multiplyScalar(row === 2 ? -s : s).normalize();
  const side = up1.multiplyScalar(Math.cos(swung)).addScaledVector(out, Math.sin(swung));
  const along = (p * p - q * q + far * far) / (2 * far);
  const thigh = way.clone().multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, p * p - along * along)));
  const ankle = root.clone().addScaledVector(way, far);
  const lower = ankle.clone().sub(root).sub(thigh);
  const turn = (from: Vector3, into: Vector3): Quaternion => new Quaternion().setFromUnitVectors(from.clone().normalize(), into.clone().normalize());
  const [u, l, n] = [leg, shin, point].map((bone) => rig.turns[rig.at(bone)]!) as [Quaternion, Quaternion, Quaternion];
  u.copy(turn(first, thigh));
  // Each from the one before it: a joint never opens so far that its shortest way would jump over to the other side.
  const back1 = u.clone().invert();
  l.copy(turn(second, lower.applyQuaternion(back1)));
  n.copy(turn(third, tip.sub(ankle).applyQuaternion(back1).applyQuaternion(l.clone().invert())));
}
/** A stand given on the body itself, such as over its rim. */
export function carried(rig: Rig, foot: Vec3, joint: Vec3): Stand {
  const place = new Matrix4().copy(rig.world("body"));
  const at = rig.bones[rig.at("body")]!.at;
  const [f, j] = [foot, joint].map((p) => new Vector3(...sub(p, at)).applyMatrix4(place)) as [Vector3, Vector3];
  return { foot: [f.x, f.y, f.z], up: [j.x - f.x, j.y - f.y, j.z - f.z], out: 0.95 };
}
/** From one stand to another; the needle is swung round evenly on its way. */
export function between(a: Stand, b: Stand, k: number): Stand {
  if (k <= 0) return a;
  const [from, to] = [new Vector3(...a.up).normalize(), new Vector3(...b.up).normalize()];
  const up = from.clone().applyQuaternion(new Quaternion().slerp(new Quaternion().setFromUnitVectors(from, to), k));
  return { foot: mix(a.foot, b.foot, k), up: [up.x, up.y, up.z], out: lerp(a.out ?? 0, b.out ?? 0, k) };
}

/** Metres it comes forward with one round of all its legs, and how much of that round each stands. */
export const STRIDE = 1.6;
const STANDS = 0.42;
/** Steps are not all set in the same place. */
const astray = (step: number, i: number): number => { const v = Math.sin(step * 78.233 + i * 12.9898) * 43758.5453; return (v - Math.floor(v) - 0.5) * 0.07; };
/**
 * Where a needle is in its round: how far before its place, how high, how far its ball runs ahead of the point, and how far aside it is set.
 * While it stands it goes back exactly as fast as the body comes forward; in the air it is drawn up first and then reaches out.
 */
function going({ phase, s, row }: Needle, { way, trod = way }: Moment): { along: number; up: number; ahead: number; aside: number } {
  const round = trod / STRIDE + phase;
  const [step, i] = [Math.floor(round), s * 3 + row];
  const k = round - step;
  const reach = (STRIDE * STANDS) / 2;
  const [here, next] = [astray(step, i), astray(step + 1, i)];
  if (k < STANDS) return { along: reach - k * STRIDE, up: 0, ahead: -0.05 * Math.cos((k / STANDS) * Math.PI), aside: here };
  const x = (k - STANDS) / (1 - STANDS);
  // It leaves and lands with the speed of the floor, and without a jerk.
  const v = -STRIDE * (1 - STANDS);
  const over = x ** 3 * (10 - 15 * x + 6 * x * x);
  const along = -reach + 2 * reach * over + v * (x - 10 * x ** 3 + 15 * x ** 4 - 6 * x ** 5);
  return { along, up: 0.2 * Math.sin(Math.PI * x) ** 2 * (1.2 - 0.4 * x), ahead: 0.05 * Math.cos(Math.PI * x), aside: lerp(here, next, over) };
}
/**
 * Set down after a run: what is in the air comes down first, then the others are lifted over, so that none is dragged into place.
 * How much of its step is left, and how high it is lifted on the way.
 */
export function gathered(leg: Needle, moment: Moment, t: number): { share: number; up: number } {
  const from = 0.02 + 0.13 * (1 - Math.min(1, going(leg, moment).up / 0.08));
  const k = ease(from, from + 0.24, t);
  return { share: 1 - k, up: 0.06 * Math.sin(Math.PI * k) ** 2 };
}
/** The stand of a needle while it goes, `share` of a full step: its ball comes only half the way of its point, so that the needle swings about its tip. */
export function walking(leg: Needle, moment: Moment, share: number, more: Vec3 = [0, 0, 0]): Stand {
  const { speed } = moment;
  const { along, up, ahead, aside } = share > 0 ? going(leg, moment) : { along: 0, up: 0, ahead: 0, aside: 0 };
  // As it comes to a stop there is hardly any speed left, but it still says which way that was.
  const fast = Math.hypot(speed.ahead, speed.left);
  const [x, z] = fast > 1e-6 ? [(share * speed.left) / fast, (share * speed.ahead) / fast] : [0, share];
  const rest = upOf(leg);
  const off = ahead - along * 0.6;
  // As it goes, its needles are set a little farther back than where it stands.
  const drawn = share * [-0.05, 0, -0.03][leg.row]!;
  return {
    foot: [leg.foot[0] + x * along + z * aside + more[0], leg.foot[1] + share * up + more[1], leg.foot[2] + drawn + z * along - x * aside + more[2]],
    up: [rest[0] + x * off - more[0] * 0.5, rest[1], rest[2] + z * off - more[2] * 0.5],
  };
}

// ---------- Shape ----------

const [INK, STEEL, GLINT, RUST] = [hex("#1b1a20"), hex("#2d2c34"), hex("#8b7a76"), hex("#49342d")];
export function legParts(list: Part[], body: PaintMesh): void {
  for (const { hip, knee, ball: joint, foot, s, row, bones: [leg, shin, point] } of legs) {
    const [thigh, calf, needle] = [piece(list, leg), piece(list, shin), piece(list, point)];
    // Dark steel, bright along its upper side, brown with rust where it rubs in its joints.
    const steel = (rub: (k: number) => number) => (k: number, n: Vec3) => {
      const base = mix(mix(INK, STEEL, Math.min(1, Math.max(0, 0.5 + 0.5 * n[1] + 0.25 * n[0] * s))), RUST, rub(k));
      return mix(base, GLINT, Math.max(0, n[1] * 0.55 + n[0] * s * 0.4 + n[2] * 0.25 - 0.42) * 1.1);
    };
    const joints = (_: number, n: Vec3) => mix(steel(() => 0.3)(0, n), GLINT, Math.max(0, n[1] - 0.55) * 0.9);
    const root: Vec3 = [s * 0.17, 0.555, hip[2] * 0.85];
    pipe(body, [root, hip], [0.026, 0.021], steel(() => 0.15), 6);
    ball(body, hip, 0.037, joints, 6, 3);
    pipe(thigh, [hip, mix(hip, knee, 0.16), mix(hip, knee, 0.86), knee], [0.022, 0.027, 0.018, 0.024], steel((k) => (k > 0.6 || k < 0.1 ? 0.5 : 0)), 6);
    ball(calf, knee, 0.036, joints, 6);
    if (s > 0 && row === 0) {
      // Hair has wound itself about one of them.
      const wound = Array.from({ length: 10 }, (_, i): Vec3 => { const [a, k] = [i * 1.3, 0.1 + i * 0.02]; const p = mix(knee, joint, k); return [p[0] + Math.cos(a) * 0.025, p[1] + Math.sin(a) * 0.012 + 0.004, p[2] + Math.sin(a) * 0.023]; });
      pipe(calf, [...wound, [knee[0] + 0.05, knee[1] - 0.17, knee[2] + 0.07]], [...wound.map(() => 0.0065), 0.001], (_, n) => mix(hex("#5b4631"), hex("#9a7d60"), Math.max(0, n[1])), 3);
    }
    pipe(calf, [knee, mix(knee, joint, 0.2), mix(knee, joint, 0.88), joint], [0.026, 0.0185, 0.0145, 0.02], steel((k) => (k > 0.7 ? 0.45 : 0)), 6);
    ball(needle, joint, 0.029, joints, 6);
    // The point: a collar under its ball, a belly, and a long bent tip.
    const bent = (k: number): Vec3 => { const p = mix(joint, foot, k); const out = Math.sin(k * Math.PI) * 0.016; return [p[0] + s * out, p[1], p[2] + (row === 1 ? 0 : Math.sign(foot[2]) * out)]; };
    pipe(needle, [bent(0.05), bent(0.1), bent(0.15), bent(0.3), bent(0.62), bent(0.86), foot], [0.024, 0.024, 0.0165, 0.022, 0.015, 0.008, 0.0015], (k, n) => darker(steel((q) => (q < 0.3 ? 0.55 : 0))(k, n), 1 - 0.15 * k), 6);
  }
}
