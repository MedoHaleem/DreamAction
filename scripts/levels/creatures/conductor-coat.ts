import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, HIP, KNEE, STRANDS, type Strand } from "./conductor-shape";

/**
 * The skirt of his coat: strands of cloth, three links each. Every strand hangs straight down, whichever way he leans,
 * unless a leg holds it off: then it runs tight as far as the knee and falls from there. On the floor it lies down in folds.
 */

export interface Cloth {
  /** How far it is swept back, and how far it stands out all round. */
  back: number;
  out: number;
  /** How far each link has swung: to his left and forward. */
  swing(link: number): readonly [left: number, forward: number];
  /** A small movement of its own, for the heading at which a strand hangs. */
  sway(heading: number, link: number): number;
  /** Whether there are legs in it: 1, or less when nobody is left. */
  legs: number;
}

/** Points along a leg, as modelled for his left, and how far the cloth keeps from them. */
const LEG: readonly (readonly [bone: string, at: Vec3, r: number])[] = [
  ["thigh", [KNEE[0], lerp(HIP, KNEE[1], 0.25), -0.043], 0.105], ["thigh", [KNEE[0], lerp(HIP, KNEE[1], 0.5), -0.04], 0.11], ["thigh", [KNEE[0], lerp(HIP, KNEE[1], 0.78), -0.036], 0.105], ["thigh", KNEE, 0.105],
  ["shin", [KNEE[0], lerp(KNEE[1], ANKLE[1], 0.3), -0.04], 0.09], ["shin", [KNEE[0], lerp(KNEE[1], ANKLE[1], 0.6), -0.045], 0.09], ["shin", [KNEE[0], lerp(KNEE[1], ANKLE[1], 0.85), -0.05], 0.085],
];
const DOWN = new Vector3(0, -1, 0);
const clamp = (v: number, least: number, most: number): number => Math.min(most, Math.max(least, v));
const larger = (a: number, b: number): number => (a + b + Math.hypot(a - b, 0.06)) / 2;

interface Leg { x: number; y: number; z: number; r: number; held: number }
/** The angle out of the upright at which a strand from here runs past everything that is in the way. */
function past(from: Vec3, [ox, oz]: Strand["out"], legs: readonly Leg[], rest: number, long: number): number {
  let angle = rest;
  for (const { x, y, z, r, held } of legs) {
    const [dx, down, dz] = [x - from[0], from[1] - y, z - from[2]];
    const [out, aside] = [dx * ox + dz * oz, Math.abs(dx * oz - dz * ox)];
    if (down < 0 && out < 0) continue;
    const far = Math.hypot(out, down);
    const holds = held * (1 - smooth(0.1, 0.26, aside)) * (1 - smooth(long, long + 0.12, far));
    if (holds <= 0) continue;
    const needs = Math.asin(Math.min(1, r / Math.max(far, 1e-3))) + Math.atan2(out, down);
    if (needs > rest) angle = Math.max(angle, lerp(rest, needs, holds));
  }
  return Math.min(angle, 1.5);
}

/** Call it once hips and legs are in place, and before anything moves the whole of him. */
export function hang(rig: Rig, { back, out, swing, sway, legs: held }: Cloth): void {
  const hips = rig.world("hips");
  const home = rig.bones[rig.at("hips")]!.at;
  const into = hips.clone().invert();
  const legs = (["L", "R"] as const).flatMap((side) => LEG.map(([bone, at, r]): Leg => {
    const p = new Vector3(...rig.point(`${bone}${side}`, [side === "L" ? at[0] : -at[0], at[1], at[2]])).applyMatrix4(into);
    return { x: p.x + home[0], y: p.y + home[1], z: p.z + home[2], r, held };
  }));
  const down = DOWN.clone().transformDirection(into);
  const wind = [0, 1, 2].map((link) => swing(link));

  const angles = STRANDS.map((strand) => {
    const [ox, oz] = strand.out;
    const heading = Math.atan2(ox, oz);
    let from = strand.points[0]!;
    let above = 0;
    return [0, 1, 2].map((link) => {
      const [a, b] = [strand.points[link]!, strand.points[link + 1]!];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const flare = Math.atan2((b[0] - a[0]) * ox + (b[2] - a[2]) * oz, a[1] - b[1]);
      const [left, forward] = wind[link]!;
      const falls = Math.atan2((down.x + left) * ox + (down.z + forward - back * 0.8) * oz, -down.y);
      const free = Math.max(flare - 0.3, flare + clamp(falls, -1, 1) * 0.85 + out * 0.7 + sway(heading, link));
      // Cloth is stiff: a lower link does not hang quite straight below the one above it.
      const rest = link ? lerp(free, above, 0.25) : free;
      const angle = larger(rest, past(from, strand.out, legs, rest, link === 0 ? 0.75 : 0.45));
      above = angle;
      from = [from[0] + ox * Math.sin(angle) * long, from[1] - Math.cos(angle) * long, from[2] + oz * Math.sin(angle) * long];
      return { angle, flare, long };
    });
  });
  const at = (side: "L" | "R", column: number) => angles[STRANDS.findIndex((one) => one.side === side && one.column === column)]!;
  const lift = (own: ReturnType<typeof at>, over: readonly ReturnType<typeof at>[]): void => own.forEach((one, link) => {
    for (const other of over) one.angle = Math.max(one.angle, other[link]!.angle - other[link]!.flare + one.flare);
  });
  // A strand between two that are held off does not stay behind; the lap goes over whatever is under it, and the back does not gape.
  const alone = angles.map((links) => links.map(({ angle, flare }) => angle - flare));
  STRANDS.forEach(({ column }, i) => {
    if (column === 0 || column === 10) return;
    angles[i]!.forEach((one, link) => (one.angle = Math.max(one.angle, one.flare + (alone[i - 1]![link]! + alone[i + 1]![link]!) * 0.45)));
  });
  lift(at("L", 0), [at("R", 1), at("R", 2)]);
  lift(at("L", 1), [at("R", 0), at("R", 1)]);
  lift(at("L", 10), [at("R", 10)]);
  lift(at("R", 10), [at("L", 10)]);

  STRANDS.forEach(({ bones, points, out: [ox, oz], column }, i) => {
    const tilt = Math.atan2(down.x * ox + down.z * oz, -down.y);
    let high = rig.point("hips", points[0]!)[1] - 0.045;
    const across = new Vector3(-oz, 0, ox);
    const along = clamp((down.x + wind[1]![0]) * oz - (down.z + wind[1]![1] - back * 0.8) * ox, -0.4, 0.4) * 0.8;
    let before = 0;
    angles[i]!.forEach(({ angle, flare, long }, link) => {
      const least = high < long ? Math.acos(clamp(high / long, -0.15, 1)) + (column % 2 ? 0.12 : -0.04) * smooth(long, long * 0.6, high) : 0;
      const turned = Math.max(angle - tilt, least) + tilt;
      high -= Math.cos(turned - tilt) * long;
      const own = rig.turns[rig.at(bones[link]!)]!.setFromAxisAngle(across, turned - flare - before);
      if (link === 0) own.premultiply(new Quaternion().setFromAxisAngle(new Vector3(ox, 0, oz), along));
      before = turned - flare;
    });
  });
}
