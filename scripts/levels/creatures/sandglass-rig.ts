import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Rig } from "../../arena/creatures/rig";
import { SIDES } from "./terror-kit";

/** The joints of the Sandglass and its measures (`parts.json`), how its sand lies in its glass, and how hands and feet are set down. */

export const HIGH = 2;
/** The narrowest place of the glass, and the middle of the lower plate about which its body turns. */
export const NECK = 1.242;
export const HIP = 0.82;
/** From the middle of the lower plate to the line of the shoulders. */
export const TRUNK = 1.615 - HIP;
/** The glass, from its neck outwards both ways: [metres from the neck, radius at its corners]. */
export const GLASS = [[0, 0.025], [0.016, 0.03], [0.07, 0.079], [0.15, 0.151], [0.265, 0.181], [0.335, 0.152]] as const;
export const DEEP = 0.335;
export const EIGHT = 8;
/** One side faces each way. */
export const TWIST = Math.PI / EIGHT;
export const glassAt = (h: number): number => {
  const i = Math.max(0, Math.min(GLASS.length - 2, GLASS.findIndex(([at]) => at > h) - 1));
  const [[h0, r0], [h1, r1]] = [GLASS[h >= DEEP ? GLASS.length - 2 : i]!, GLASS[h >= DEEP ? GLASS.length - 1 : i + 1]!];
  return lerp(r0, r1, (Math.min(h, DEEP) - h0) / (h1 - h0));
};
const within = (h: number): number => Math.max(0.004, glassAt(h) - 0.011);

export interface Limb { upper: string; lower: string; end: string; root: Vec3; joint: Vec3; at: Vec3 }
export const arms = SIDES.map((s): Limb => ({ upper: `arm${s}`, lower: `fore${s}`, end: `hand${s}`, root: [s * 0.256, 1.615, 0], joint: [s * 0.446, 1.259, -0.022], at: [s * 0.632, 0.93, 0] }));
/** The left foot stands a little further forward than the right one. */
export const legs = SIDES.map((s): Limb & { phase: number } => ({ upper: `thigh${s}`, lower: `shin${s}`, end: `foot${s}`, root: [s * 0.165, 0.79, 0], joint: [s * 0.165, 0.495, 0.03 + s * 0.03], at: [s * 0.154, 0.096, -0.03 + s * 0.05], phase: s > 0 ? 0 : 0.5 }));

// ---------- Sand ----------

const LEVELS = 6;
export const BULBS = { up: 1, low: -1 } as const;
export type Bulb = keyof typeof BULBS;
/** As modelled the upper bulb is a little more than half full, and what has run down lies in the lower one. */
const table = ((): { neck: number[]; plate: number[] } => {
  const steps = 200;
  const slice = (h: number): number => within(h) ** 2 * (DEEP / steps);
  const all = Array.from({ length: steps }, (_, i) => slice(((i + 0.5) * DEEP) / steps));
  const full = all.reduce((sum, v, i) => sum + (((i + 0.5) * DEEP) / steps < 0.262 ? v : 0), 0);
  const level = (list: readonly number[]): number[] => Array.from({ length: 51 }, (_, n) => {
    let left = (n / 50) * full;
    let i = 0;
    while (left > 0 && i < list.length) left -= list[i++]!;
    return Math.max(0, ((i + (left < 0 ? left / list[i - 1]! : 0)) / steps) * DEEP);
  });
  return { neck: level(all), plate: level([...all].reverse()) };
})();
const levelOf = (list: readonly number[], share: number): number => {
  const at = Math.min(1, Math.max(0, share)) * 50;
  return lerp(list[Math.floor(at)]!, list[Math.ceil(at)]!, at % 1);
};
/** From where to where sand lies in a bulb, metres from the neck: `rests` 0 on the neck, 1 on the plate. */
export const heapOf = (share: number, rests: number): [from: number, to: number] => [lerp(0, DEEP - levelOf(table.plate, share), rests), lerp(levelOf(table.neck, share), DEEP, rests)];
const MODELLED: Readonly<Record<Bulb, [number, number]>> = { up: heapOf(0.55, 0), low: heapOf(0.45, 1) };
export const levelsOf = (bulb: Bulb): { bone: string; h: number; y: number; r: number }[] => {
  const [from, to] = MODELLED[bulb];
  return Array.from({ length: LEVELS }, (_, i) => {
    const h = lerp(from, to, i / (LEVELS - 1));
    return { bone: `sand-${bulb}${i}`, h, y: NECK + BULBS[bulb] * h, r: within(h) };
  });
};
const levels = { up: levelsOf("up"), low: levelsOf("low") };
export const tipsOf = (bulb: Bulb): { bone: string; y: number }[] => [levels[bulb][0]!, levels[bulb][LEVELS - 1]!].map(({ y }, i) => ({ bone: `sand-${bulb}-tip${i}`, y }));

/** Lays the sand of one bulb: how much, on which end, and how far its middle stands out of its surface (below 0 it is hollow). */
export function pour(rig: Rig, bulb: Bulb, share: number, rests: number, heap: number): void {
  const [from, to] = heapOf(share, rests);
  const way = BULBS[bulb];
  const there = share < 0.004 ? 1e-3 : 1;
  levels[bulb].forEach(({ bone, y, r }, i) => {
    const h = lerp(from, to, i / (LEVELS - 1));
    const wide = there * (within(h) / r);
    rig.move(bone, 0, NECK + way * h - y, 0).size(bone, wide, 1, wide);
  });
  const middle = [from - heap * rests, to + heap * (1 - rests)];
  tipsOf(bulb).forEach(({ bone, y }, i) => rig.move(bone, 0, NECK + way * Math.min(DEEP, Math.max(0, middle[i]!)) - y, 0));
}
/** The thread of sand that falls from the neck into a bulb, as far as what lies there; `much` 0 when none falls. */
export function thread(rig: Rig, bulb: Bulb, share: number, heap: number, much: number): void {
  const thin = Math.max(1e-3, much);
  const long = much <= 0.01 ? 1e-3 : Math.max(0.02, (heapOf(share, 1)[0] - heap * 0.8) / DEEP);
  rig.size(`thread-${bulb}`, thin, long, thin);
}

// ---------- Bones ----------

export const bones: Bone[] = [
  { name: "body", at: [0, HIP, 0] }, { name: "glass", parent: "body", at: [0, NECK, 0] },
  { name: "neck", parent: "body", at: [0, 1.7, 0] }, { name: "head", parent: "neck", at: [0, 1.815, 0] }, { name: "jaw", parent: "head", at: [0, 1.83, -0.045] },
  ...(["up", "low"] as const).flatMap((bulb): Bone[] => [
    ...levels[bulb].map(({ bone, y }): Bone => ({ name: bone, parent: "glass", at: [0, y, 0] })), ...tipsOf(bulb).map(({ bone, y }): Bone => ({ name: bone, parent: "glass", at: [0, y, 0] })),
    { name: `thread-${bulb}`, parent: "glass", at: [0, NECK, 0] },
  ]),
];
for (const [i, s] of SIDES.entries()) {
  const [arm, leg] = [arms[i]!, legs[i]!];
  bones.push({ name: arm.upper, parent: "body", at: arm.root }, { name: arm.lower, parent: arm.upper, at: arm.joint }, { name: arm.end, parent: arm.lower, at: arm.at });
  bones.push({ name: `claw${s}`, parent: arm.end, at: [s * 0.662, 0.8, 0] }, { name: `tips${s}`, parent: `claw${s}`, at: [s * 0.695, 0.712, 0] }, { name: `thumb${s}`, parent: arm.end, at: [s * 0.605, 0.868, 0.02] });
  bones.push({ name: leg.upper, parent: "body", at: leg.root }, { name: leg.lower, parent: leg.upper, at: leg.joint }, { name: leg.end, parent: leg.lower, at: leg.at }, { name: `toes${s}`, parent: leg.end, at: [leg.at[0], 0.045, leg.at[2] + 0.1] });
}

/** Turns a hand or a foot as it lies in the world: `turn` from how it is modelled, and how much of that counts against hanging loosely. */
export function lay(rig: Rig, bone: string, turn: Quaternion, much = 1): void {
  if (much <= 0) return;
  const i = rig.at(bone);
  const parent = rig.bones.find(({ name }) => name === bone)!.parent!;
  const above = new Quaternion().setFromRotationMatrix(rig.world(parent, new Matrix4()));
  rig.turns[i]!.slerp(above.invert().multiply(turn), much);
}
export const about = (x: number, y = 0, z = 0): Quaternion => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x));
/** A hand flat on the floor, its fingers to the front. */
export const flat = (s: number): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, s, 0), new Vector3(0, 0, -1), new Vector3(-s, 0, 0)));
