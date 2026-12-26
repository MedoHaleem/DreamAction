import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Moment, Rig } from "../../arena/creatures/rig";
import { AXIS, FOOT, HIP, hinge, POINT, SCREW } from "./stitcher-shears";
import { LINKS } from "./stitcher-threads";
import { SIDES } from "./terror-kit";

/** How the Shadow-Stitcher stands on its points, opens its blades, and how what hangs off it swings. */

/** What a leg's screw points at: straight on from where it is modelled, so that the shears stay in their own plane. */
const POLE = (s: number): Vec3 => {
  const [h, f, c] = [new Vector3(...HIP(s)), new Vector3(...FOOT(s)), new Vector3(...SCREW(s))];
  const way = f.sub(h).normalize();
  const out = c.clone().sub(h.addScaledVector(way, c.clone().sub(h).dot(way))).normalize();
  return c.addScaledVector(out, 3).toArray() as unknown as Vec3;
};

/** Metres from one landing of a point to its next, and the share of that time it stands. It runs: for a moment neither point touches the floor. */
export const STRIDE = 2.6;
export const STANDS = 0.3;
/** Where a point is in its round: how far ahead, how high, and how far through the air, 0 to 1. A standing one goes back exactly as fast as the body comes on, and the other leaves and lands at that speed. */
export function pace(phase: number): { along: number; up: number; air: number } {
  const k = phase - Math.floor(phase);
  const reach = STRIDE * STANDS;
  if (k < STANDS) return { along: reach / 2 - STRIDE * k, up: 0, air: 0 };
  const u = (k - STANDS) / (1 - STANDS);
  const back = -STRIDE * (1 - STANDS);
  return { along: -reach / 2 + back * u + (reach - back) * u * u * u * (u * (u * 6 - 15) + 10), up: Math.sin(Math.PI * u ** 0.86) ** 2, air: u };
}

/** Sets a point down at so many metres from where it stands as modelled. */
export function plant(rig: Rig, s: number, [x, y, z]: Vec3): void {
  const [fx, fy, fz] = FOOT(s);
  const goal: Vec3 = [fx + s * x, fy + y, fz + z];
  rig.reach(`haunch${s}`, `shear${s}`, [fx, fy, fz], goal, rig.point("hips", POLE(s)));
  // Its haunch is short: with the point drawn up close, the screw rises above the hip, and there `reach` turns the haunch over about its own length.
  const [hip, screw, foot] = [new Vector3(...HIP(s)), new Vector3(...SCREW(s)), new Vector3(...FOOT(s))];
  const far = new Vector3(...rig.point("hips", HIP(s))).distanceTo(new Vector3(...goal));
  if (far ** 2 >= foot.distanceToSquared(screw) - screw.distanceToSquared(hip)) return;
  const over = new Quaternion().setFromAxisAngle(screw.sub(hip).normalize(), Math.PI);
  rig.turns[rig.at(`haunch${s}`)]!.multiply(over);
  rig.turns[rig.at(`shear${s}`)]!.premultiply(over.invert());
}
/** The direction it goes in, for steps back and aside as well. */
export const heading = ({ speed: { ahead, left } }: Moment): [left: number, ahead: number] => {
  const fast = Math.hypot(ahead, left);
  return fast < 0.05 ? [0, 1] : [left / fast, ahead / fast];
};

/** Turns a bone, whatever carries it, towards a direction in the creature's own metres; `k` is how far. */
export function towards(rig: Rig, bone: string, parent: string, turn: Quaternion, k: number): void {
  if (k <= 0) return;
  const from = new Quaternion().setFromRotationMatrix(rig.world(parent)).invert();
  rig.turns[rig.at(bone)]!.slerp(from.multiply(turn), Math.min(1, k));
}

/** Opens a cutting blade by so much. Where its point would go into the floor it slides up on its screw, as worn shears do. */
export function open(rig: Rig, s: number, angle: number, floor: boolean): void {
  const [bone, shaft] = [`jaw${s}`, new Vector3(...SCREW(s)).sub(new Vector3(...FOOT(s))).normalize()];
  hinge(rig, bone, s * angle);
  if (!floor) return;
    // It begins to slide a little before it has to, and so without a jolt.
  const sinks = 0.018 - rig.point(bone, POINT(s))[1];
  const deep = (sinks + Math.hypot(sinks, 0.03)) / 2;
  if (deep < 5e-4) return;
  const [low, high] = [rig.point(`shear${s}`, FOOT(s)), rig.point(`shear${s}`, SCREW(s))];
  const steep = (high[1] - low[1]) / Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
  const slides = Math.min(0.06, deep / Math.max(0.5, steep));
  rig.move(bone, shaft.x * slides, shaft.y * slides, shaft.z * slides);
}

/** How what hangs leans at a second: back, and to its left side. Each link asks a little earlier than the one above it. */
export type Drag = (link: number) => readonly [back: number, side: number];
/** `pitch` and `roll` of what carries it are taken out again, for a thread hangs down whoever leans. */
export function hangs(rig: Rig, name: string, pitch: number, roll: number, drag: Drag, room = 1): void {
  let [back, side] = [0, 0];
  for (let i = 0; i < LINKS[name]!; i++) {
    const [b, l] = drag(i);
    rig.turn(`${name}.${i}`, i ? b * 1.25 - back : b - pitch, 0, i ? l * 1.25 - side : l - roll);
    [back, side] = i ? [b * 1.25, l * 1.25] : [b, l];
  }
  // On the floor a thread lies in folds instead of going through it.
  if (room < 1) rig.size(`${name}.0`, 1, Math.max(0.02, room), 1);
}
/** How much of a thread `long` metres has room between where it hangs and the floor. */
export const roomOf = (rig: Rig, bone: string, at: Vec3, long: number): number => Math.max(0.02, Math.min(1, (rig.point(bone, at)[1] - 0.02) / long));

/** Lets both pairs of shears lie level with the floor and whirl about their screws, one each way, under the dummy. */
export function whirl(rig: Rig, turned: number, k: number): void {
  if (k <= 0) return;
  for (const s of SIDES) {
    const lies = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), s * 0.36);
    towards(rig, `haunch${s}`, "hips", lies, k);
    const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), s * turned).multiply(new Quaternion().setFromUnitVectors(new Vector3(...AXIS), new Vector3(0, 1, 0)));
    towards(rig, `shear${s}`, `haunch${s}`, flat, k);
  }
}
/** Lays both forward, one beside the other, open towards him. */
export function thrown(rig: Rig, k: number): void {
  for (const s of SIDES) {
    const [haunch, shear] = [`haunch${s}`, `shear${s}`].map((name) => rig.turns[rig.at(name)]!);
    if (k <= 0) return;
    haunch!.slerp(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -1.2).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), s * 0.05)), k);
    shear!.slerp(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -s * 0.22), k);
  }
}
