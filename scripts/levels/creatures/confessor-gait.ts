import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, Rig } from "../../arena/creatures/rig";
import { type Limb, LIMBS } from "./confessor-rig";
import { flow, stride } from "./motion";

/** How the four limbs of the Whisper-Grille stand and go: palms roll over fingers that stay on the floor, and drop limp as they come off it. */

const X = new Vector3(1, 0, 0);
const v = (p: Vec3): Vector3 => new Vector3(p[0], p[1], p[2]);
const frame = (x: Vector3, z: Vector3): Quaternion => {
  const [a, c] = [x.clone().normalize(), z.clone().normalize()];
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(a, c.clone().cross(a), c));
};

/**
 * Bends a limb as `Rig.reach` does, but by the plane it bends in and not by the way each half points. The knees of this one are bent
 * further than a right angle, and there `reach` turns a limb over from one picture to the next.
 */
function bend(rig: Rig, { upper, lower, joints: [a, b, c], pole }: Limb, target: Vector3): void {
  const [u, l] = [rig.at(upper), rig.at(lower)];
  rig.turns[u]!.identity();
  rig.turns[l]!.identity();
  const back = rig.world("box").clone().invert();
  const box = v(rig.bones[rig.at("box")]!.at);
  const hip = v(a).sub(box).add(rig.moves[u]!);
  const [first, second] = [v(b).sub(v(a)), v(c).sub(v(b))];
  const way = target.clone().applyMatrix4(back).sub(hip);
  const [p, q] = [first.length(), second.length()];
  // It never snaps straight: the last tenth of its reach is given out more and more slowly.
  const [most, wants] = [(p + q) * 0.995, Math.max(way.length(), Math.abs(p - q) + 0.02)];
  const easy = most * 0.9;
  const far = wants < easy ? wants : easy + (most - easy) * (1 - Math.exp((easy - wants) / (most - easy)));
  way.normalize();
  const side = v(pole).applyMatrix4(back).sub(hip);
  side.addScaledVector(way, -side.dot(way)).normalize();
  const along = (p * p - q * q + far * far) / (2 * far);
  const knee = way.clone().multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, p * p - along * along)));
  const [flat, was] = [side.clone().cross(way), first.clone().cross(second)];
  const top = frame(knee, flat).multiply(frame(first, was).invert());
  const low = frame(way.clone().multiplyScalar(far).sub(knee), flat).multiply(frame(second, was).invert());
  rig.turns[u]!.copy(top);
  rig.turns[l]!.copy(top.clone().invert().multiply(low));
}

export interface Steps {
  goes: number;
  stride: number;
  lift: number;
  /** Where a limb stands apart from where it was modelled, how far its palm is off its fingers, and how limp these hang. */
  shift(limb: Limb): { at: Vec3; roll?: number; limp?: number };
}

const turnOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(rig.world(bone)));

export function crawl(rig: Rig, { way, trod = way, speed }: Moment, { goes, stride: long, lift, shift }: Steps): void {
  // Where it has come to a stand it still has to know which way its limbs were going.
  const fast = Math.hypot(speed.ahead, speed.left);
  const [ahead, left] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  for (const limb of LIMBS) {
    const phase = trod / long + limb.phase;
    const k = phase - Math.floor(phase);
    const air = stride((k - 0.5) * 2);
    const along = goes * long * (k < 0.5 ? 0.25 - k : lerp(-0.25, 0.25, air.along));
    const up = goes * (k < 0.5 ? 0 : lift * (limb.fore ? 1.1 : 0.75) * air.up);
    const { at: [x, y, z], roll = 0, limp = 0 } = shift(limb);
    // The wrist peels off the floor over the fingers, swings through behind them, and comes down fingers first.
    const rolls = roll + goes * (limb.fore ? 1 : 0.7) * flow([[0, 0.2], [0.12, 0], [0.28, 0], [0.5, 0.5], [0.66, 0.8], [0.9, 0.17], [1, 0.2]], k);
    const hangs = limp + goes * flow([[0, 0], [0.5, 0], [0.56, -0.12], [0.73, 0.6], [0.93, -0.14], [1, 0]], k);
    const turn = new Quaternion().setFromAxisAngle(X, rolls);
    const ball = v(limb.ball).add(new Vector3(x + along * left, y + up, z + along * ahead));
    bend(rig, limb, v(limb.foot).sub(v(limb.ball)).applyQuaternion(turn).add(ball));
    rig.turns[rig.at(limb.end)]!.copy(turnOf(rig, limb.lower).invert().multiply(turn));
    rig.turns[rig.at(limb.digits)]!.copy(turn.clone().invert().multiply(new Quaternion().setFromAxisAngle(X, hangs)));
  }
}
