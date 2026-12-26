import { Matrix4, Quaternion, Vector3 } from "three";
import { FORMALIN, formalin } from "../../../src/levels/foes/formalin";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Rig } from "../../arena/creatures/rig";
import { SIDES, type Timing } from "./terror-kit";

/** The joints of the Formalin-Totem and its measures, and how one of its legs is set down. */

export const timing: Timing = { tune: formalin.tune, gait: "scuttle", strike: "pour", gather: 0.54, hits: FORMALIN.pours, broken: FORMALIN.broken, round: 0.35, death: 1.3 };
export const HIGH = 2.6;
/** The floors of the three jars, which is where the collars sit, and how high the murk stands in each. */
export const [BASE, FIRST, SECOND] = [0.68, 1.246, 1.807];
export const LEVELS = [1.211, 1.772, 2.168] as const;
/** The glass from its middle: the murk ends, the wall is bright where one looks along it, and dark at its very edge. */
export const [MURK, WIDE, EDGE] = [0.321, 0.3385, 0.3455];
/** Where the four iron rods stand about the column: none before the flame. */
export const RODS = [1.45, 2.62, -2.62, -1.45] as const;
export const JARS = [0, 1, 2] as const;
export const VIAL: Vec3 = [0.455, 1.9, 0.07];

export const bones: Bone[] = [
  { name: "base", at: [0, 0.44, 0] }, { name: "col0", parent: "base", at: [0, BASE, 0] }, { name: "col1", parent: "col0", at: [0, FIRST, 0] }, { name: "col2", parent: "col1", at: [0, SECOND, 0] },
  { name: "full1", parent: "col1", at: [0, FIRST, 0] }, { name: "full2", parent: "col2", at: [0, SECOND, 0] },
  { name: "shard1", parent: "col1", at: [0, FIRST, 0] }, { name: "shard2", parent: "col2", at: [0, SECOND, 0] }, { name: "cork", parent: "full2", at: [0, 2.42, 0] },
  { name: "flame", parent: "col0", at: [0, 0.745, 0] }, { name: "flametip", parent: "flame", at: [0, 0.86, 0] },
  { name: "shape0", parent: "col0", at: [0, 1.2, 0] }, { name: "shape1", parent: "full1", at: [0.02, 1.47, 0] }, { name: "shape2", parent: "full2", at: [0, 1.955, 0] },
  { name: "tail1", parent: "shape1", at: [0.03, 1.37, 0] }, { name: "tail2", parent: "shape2", at: [0.06, 1.92, 0] },
];
export const JAR = ["col0", "full1", "full2"] as const;
for (const n of JARS) {
  bones.push({ name: `tide${n}`, parent: JAR[n], at: [0, LEVELS[n], 0] });
  for (const i of [0, 1]) bones.push({ name: `bubbles${n}${i}`, parent: JAR[n], at: [0, [0.98, 1.5, 2][n]!, 0] });
}
for (const s of SIDES) {
  const at0: Vec3 = [s * 0.05, 1.18, 0];
  bones.push({ name: `limb0${s}`, parent: "shape0", at: at0 }, { name: `tip0${s}`, parent: `limb0${s}`, at: [s * 0.155, 1.02, 0.02] });
  bones.push({ name: `limb1${s}`, parent: "shape1", at: [s * 0.045 + 0.06, 1.51, 0.05] }, { name: `ampoule${s}`, parent: "col2", at: [s * 0.405, SECOND, 0.06] });
}
export interface Stand { upper: string; lower: string; hip: Vec3; knee: Vec3; foot: Vec3; phase: number }
export const legs: Stand[] = [];
for (const s of SIDES) for (const [i, a] of [0.62, 1.53, 2.36].entries()) {
  const at = (r: number, y: number): Vec3 => [s * Math.sin(a) * r, y, Math.cos(a) * r];
  const leg: Stand = { upper: `leg${s}${i}`, lower: `shin${s}${i}`, hip: at(0.27, 0.455), knee: at(0.635, 0.66), foot: at(0.9, 0), phase: (i + (s > 0 ? 1 : 0)) % 2 ? 0.5 : 0 };
  bones.push({ name: leg.upper, parent: "base", at: leg.hip }, { name: leg.lower, parent: leg.upper, at: leg.knee });
  legs.push(leg);
}

const v = (a: Vec3): Vector3 => new Vector3(...a);
/**
 * Sets a leg on its foot. The knee always bends about the same line, the one that lies across the leg as modelled: `Rig.reach` turns
 * a limb over by half a turn where its knee passes a right angle, which these legs do at every step.
 */
export function plant(rig: Rig, { upper, lower, hip, knee, foot }: Stand, target: Vec3): void {
  const back = rig.world("base", new Matrix4()).invert();
  const middle = v(rig.bones[rig.at("base")]!.at);
  const from = v(hip).sub(middle);
  const [thigh, shin] = [v(knee).sub(v(hip)), v(foot).sub(v(knee))];
  const [p, q] = [thigh.length(), shin.length()];
  const way = v(target).applyMatrix4(back).sub(from);
  const far = Math.min(Math.max(way.length(), q - p + 1e-3), (p + q) * 0.998);
  way.normalize();
  const across = v(foot).sub(v(hip)).cross(new Vector3(0, 1, 0)).normalize();
  const line = across.clone().addScaledVector(way, -across.dot(way)).normalize();
  const along = (p * p - q * q + far * far) / (2 * far);
  const bent = way.clone().multiplyScalar(along).addScaledVector(line.clone().cross(way), Math.sqrt(Math.max(0, p * p - along * along)));
  const frame = (d: Vector3, z: Vector3): Quaternion => {
    const x = d.clone().normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  };
  const first = frame(bent, line).multiply(frame(thigh, across).invert());
  const second = frame(way.multiplyScalar(far).sub(bent), line).multiply(frame(shin, across).invert());
  rig.turns[rig.at(upper)]!.copy(first);
  rig.turns[rig.at(lower)]!.copy(first.clone().invert().multiply(second));
}
