import { Matrix4, Quaternion, Vector3 } from "three";
import { MIDNIGHT } from "../../../src/arena/waves";
import { turnTo } from "../../../src/ui/campaign/town/motion";
import type { HandPlace } from "../../../src/ui/campaign/town/pose";
import { BONES, type Bone, JOINT } from "../../../src/ui/campaign/town/skeleton";
import { GREAT } from "./clock";
import { smooth, soft } from "./scene-cameras";

/** What the banisher does at midnight: he lowers his weapon and stares, holds his hat against the wind, and gives way when it lands. */

export interface Stare {
  /** Where the hand at the hat is, when his head is far from straight. */
  holds?: HandPlace;
  /** How far his aim is given up, 0..1; how far he has turned away from it, in radians. */
  off: number;
  turn: number;
  /** Metres per second at which his feet go while he turns on the spot. */
  treads: number;
  /** How far his left hand is up at his hat, 0..1. */
  hat: number;
  look: { yaw: number; nod: number };
  /** Leans his back forward. */
  bow: number;
  /** What the wind does to his coat, in metres. */
  drag: { x: number; z: number };
  /** Seconds since the thing landed, for the step back; null before that. He stands `AHEAD` of his place until then. */
  shies: number | null;
  ahead: number;
}

const { strikes: S, stages, opens, rises, lands, ends } = MIDNIGHT;
/** How far in front of his place he stands and stares, to have somewhere to step back to. */
export const AHEAD = 0.46;
/** Seconds after the landing: when the body goes, and each foot, the right one first. */
const GIVES = { body: [0.03, 0.42], right: [0.04, 0.27], left: [0.25, 0.47], done: 0.5 } as const;

/** The gun hangs beside his thigh, its mouth clear of the floor. */
export const LOWERED: HandPlace = { at: [-0.35, 0.86, 0.07], fingers: [-0.06, -0.9, 0.42], palm: [0.97, 0, 0.12] };
/** His other hand hangs too, open towards what comes. */
export const HANGS: HandPlace = { at: [0.35, 0.83, 0.04], fingers: [0.08, -0.97, 0.16], palm: [-0.95, -0.08, -0.25] };
/** Flat on the crown of his hat, his thumb under the brim. */
export const HOLDS: HandPlace = { at: [0.24, 1.7, 0.03], fingers: [-0.8, 0.55, 0.12], palm: [-0.5, -0.82, 0.05] };

/** The wind, 0..1.4 or so: it freshens with every stroke, dies in the held breath, and comes back as a storm. */
export function windAt(t: number): number {
  const before = 0.35 + 0.65 * smooth(0, S[6], t);
  const dies = 1 - smooth(S[10] - 0.05, S[10] + 0.4, t);
  return before * dies + 1.35 * smooth(opens, opens + 0.18, t) * (1 - 0.5 * smooth(opens + 0.6, rises, t)) * (1 - smooth(lands + 0.1, ends, t)) + 1.3 * Math.exp(-(((t - lands - 0.1) / 0.13) ** 2));
}

export function stareAt(t: number, at: { x: number; z: number }, yaw: number, clock: number): Stare {
  const off = smooth(0.12, 0.7, t) * (1 - soft(lands + 0.42, ends - 0.04, t));
  const staged = t >= stages;
  const away = staged ? 0 : turnTo(yaw, Math.atan2(GREAT.x - at.x, GREAT.z - at.z));
  const turn = away * soft(0.12, 1.25, t);
  const turning = staged ? 0 : Math.min(1, Math.abs(away) / 1.2) * smooth(0.12, 0.35, t) * (1 - smooth(1.05, 1.3, t));
  // He looks at the hands, then after the strings into the storm, and his eyes come down with what falls out of it.
  const up = 0.24 * smooth(0.2, 1, t) + 0.4 * smooth(opens + 0.35, rises, t) - 0.42 * smooth(rises + 0.5, lands, t);
  const wind = windAt(t);
  const flap = Math.sin(clock * 9.1) * 0.3 + Math.sin(clock * 14.3 + 1) * 0.2;
  const hit = t < lands ? 0 : smooth(lands, lands + 0.08, t) * (1 - smooth(lands + 0.2, ends - 0.05, t));
  return {
    off, turn, treads: turning * 1.15,
    hat: smooth(S[3], S[3] + 0.45, t) * (1 - smooth(S[10] + 0.1, S[10] + 0.75, t)) + smooth(opens + 0.05, opens + 0.3, t) * (1 - smooth(lands + 0.05, lands + 0.4, t)),
    look: { yaw: off * 0.05 * Math.sin(t * 0.9), nod: -up * off + 0.12 * hit },
    bow: off * (-0.05 + 0.09 * Math.min(1, wind)) + 0.16 * hit,
    drag: { x: 0.09 * wind * flap, z: -0.15 * wind * (1 + 0.55 * flap) },
    shies: staged && t >= lands ? t - lands : null,
    ahead: staged ? AHEAD * (1 - soft(lands + GIVES.body[0], lands + GIVES.body[1], t)) : 0,
  };
}

const LEGS = ([1, -1] as const).map((side) => {
  const own = (p: readonly [number, number, number]): Vector3 => new Vector3(p[0] * side, p[1], p[2]);
  const tag = side > 0 ? "L" : "R";
  return { side, hip: own(JOINT.hip), knee: own(JOINT.knee), ankle: own(JOINT.ankle), bones: [`thigh${tag}`, `shin${tag}`, `foot${tag}`] as unknown as readonly [Bone, Bone, Bone] };
});
const [THIGH, SHIN] = [LEGS[0]!.hip.distanceTo(LEGS[0]!.knee), LEGS[0]!.knee.distanceTo(LEGS[0]!.ankle)];
const LEG_BONES = new Set<Bone>(LEGS.flatMap(({ bones }) => bones));
const read = (bones: Float32Array, bone: Bone): Matrix4 => new Matrix4().fromArray(bones, BONES.indexOf(bone) * 16);
const place = (bones: Float32Array, bone: Bone, joint: Vector3, at: Vector3, turn: Quaternion): void => {
  new Matrix4().makeRotationFromQuaternion(turn).setPosition(at.clone().sub(joint.clone().applyQuaternion(turn))).toArray(bones, BONES.indexOf(bone) * 16);
};

/** One step back out of a standing pose, `t` seconds into it. The body is already where it should be; the feet stay where they stand until they go. */
export function giveWay(bones: Float32Array, legs: Float32Array, yaw: number, ahead: number, t: number): void {
  if (t >= GIVES.done) return;
  const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
  const front = new Vector3(0, 0, 1).applyQuaternion(facing);
  const goal = LEGS.map(({ side, hip, ankle, bones: [thigh, , foot] }) => {
    const [from, to] = side > 0 ? GIVES.left : GIVES.right;
    const k = smooth(from, to, t);
    const [stood, hipAt] = [read(bones, foot), hip.clone().applyMatrix4(read(bones, thigh))];
    const at = ankle.clone().applyMatrix4(stood).addScaledVector(front, AHEAD * (1 - k) - ahead);
    at.y += 0.07 * Math.sin(Math.PI * k);
    // Its ball goes down first.
    const turn = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0).applyQuaternion(facing), 0.42 * Math.sin(Math.PI * Math.min(1, k * 0.9))).multiply(new Quaternion().setFromRotationMatrix(stood));
    return { at, turn, hipAt };
  });
  // He sinks into his knees, and as low as the longer leg needs.
  let drop = 0.05 * Math.sin(Math.PI * Math.min(1, t / GIVES.done));
  const most = (THIGH + SHIN) * 0.995;
  for (const { at, hipAt } of goal) drop = Math.max(drop, hipAt.y - at.y - Math.sqrt(Math.max(0.1, most * most - (at.x - hipAt.x) ** 2 - (at.z - hipAt.z) ** 2)));
  for (const bone of BONES) if (!LEG_BONES.has(bone)) bones[BONES.indexOf(bone) * 16 + 13]! -= drop;
  LEGS.forEach(({ side, hip, knee, ankle, bones: [thigh, shin, foot] }, i) => {
    const { at, turn, hipAt } = goal[i]!;
    const from = hipAt.setY(hipAt.y - drop);
    const straight = at.clone().sub(from);
    const far = Math.min(straight.length(), (THIGH + SHIN) * 0.9995);
    straight.normalize();
    const along = (far * far + THIGH * THIGH - SHIN * SHIN) / (2 * far);
    const pole = front.clone().addScaledVector(new Vector3(1, 0, 0).applyQuaternion(facing), side * 0.14);
    const bend = pole.addScaledVector(straight, -pole.dot(straight)).normalize();
    const mid = from.clone().addScaledVector(straight, along).addScaledVector(bend, Math.sqrt(Math.max(0, THIGH * THIGH - along * along)));
    const end = from.clone().addScaledVector(straight, far);
    const onto = (a: Vector3, b: Vector3, p: Vector3, q: Vector3): Quaternion =>
      new Quaternion().setFromUnitVectors(b.clone().sub(a).applyQuaternion(facing).normalize(), q.clone().sub(p).normalize()).multiply(facing);
    place(bones, thigh, hip, from, onto(hip, knee, from, mid));
    place(bones, shin, knee, mid, onto(knee, ankle, mid, end));
    place(bones, foot, ankle, end, turn);
    for (const [k, p] of [from, mid, end].entries()) p.toArray(legs, i * 9 + k * 3);
  });
}
