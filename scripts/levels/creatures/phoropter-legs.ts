import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Rig } from "../../arena/creatures/rig";
import type { Limb } from "./phoropter-shape";

/**
 * A calliper of four links from the foot of the rig to the floor. `Rig.reach` turns a limb over about its own length where its joint
 * passes a right angle, which these do at every step; here the plane they bend in decides, and it never jumps.
 */

const [from, to, side, plane] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const UP = new Vector3(0, 1, 0);
const basis = (d: Vector3, n: Vector3): Quaternion => {
  const x = d.clone().normalize();
  const z = n.clone().addScaledVector(x, -n.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
};
const less = (a: Vec3, b: Vec3): Vector3 => new Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Sets the point of `limb` down `at` a place, its ankle `lean` away from there. Call it once the body is in place. */
export function bend(rig: Rig, { strut, upper, lower, point, low, knee, ankle, foot, s }: Limb, at: Vec3, lean: Vec3): void {
  const { elements: e } = rig.world("body");
  const back = new Matrix4().fromArray(e).invert();
  // The first link swings after the foot, ahead and up, as a hip does.
  const seen = new Vector3(...at).applyMatrix4(back).add(new Vector3(0, 0.8, 0));
  const swung = Math.max(-0.4, Math.min(0.4, seen.z - foot[2]));
  const raised = Math.max(-0.3, Math.min(0.62, seen.y));
  rig.turn(strut, 0, -s * 0.8 * swung, s * 0.75 * raised);
  const carry = rig.world(strut);
  const away = carry.clone().invert();
  const joint = rig.bones[rig.at(strut)]!.at;
  const hip = less(low, joint);
  const goal = new Vector3(at[0] + lean[0], at[1] + lean[1], at[2] + lean[2]).applyMatrix4(away);
  const [first, second] = [less(knee, low), less(ankle, knee)];
  const [p, q] = [first.length(), second.length()];
  const way = goal.sub(hip);
  const far = Math.min(Math.max(way.length(), Math.abs(p - q) + 0.01), (p + q) * 0.998);
  way.normalize();
  // It bends in the upright plane in which it stands out from the body: its knee is above it where it reaches outwards, outside where it reaches down.
  plane.set(ankle[0] - low[0], 0, ankle[2] - low[2]).cross(UP).normalize();
  side.crossVectors(plane, way).normalize();
  plane.crossVectors(way, side);
  const along = (p * p - q * q + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, p * p - along * along));
  from.copy(way).multiplyScalar(along).addScaledVector(side, out);
  to.copy(way).multiplyScalar(far).sub(from);
  const rest = first.clone().add(second);
  const flat = rest.clone().cross(first);
  const [u, l] = [basis(from, plane).multiply(basis(first, flat).invert()), basis(to, plane).multiply(basis(second, flat).invert())];
  rig.turns[rig.at(upper)]!.copy(u);
  rig.turns[rig.at(lower)]!.copy(u.clone().invert().multiply(l));
  // The point turns about its ankle until it stands on its place.
  const held = rig.world(lower);
  const end = new Vector3(...at).sub(new Vector3().setFromMatrixPosition(rig.world(point))).normalize();
  const turned = new Quaternion().setFromUnitVectors(less(foot, ankle).normalize(), end);
  rig.turns[rig.at(point)]!.copy(new Quaternion().setFromRotationMatrix(held).invert().multiply(turned));
}
