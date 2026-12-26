import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, HIP, KNEE, STRANDS } from "./queuer-shape";

/**
 * The skirt of its coat: strands of cloth, three links each. A strand hangs straight down however the Queuer leans, unless
 * wind or a leg holds it off; near the floor it folds. It knows no clock, so whoever stands still has a coat that stands still.
 */
export interface Cloth {
  /** How far it is swept back, and how far it stands out all round. */
  back: number;
  out: number;
  /** A swing of the whole skirt: to its left, and forward. */
  swing: readonly [left: number, forward: number];
  /** What one strand does besides, for the heading at which it hangs, link by link. */
  sway(heading: number, link: number): number;
}

/** Points along a leg, as modelled for his left, and how far the cloth keeps from them: while it stands, and with the knee thrust out, whose trouser is broad. */
const LEG: readonly (readonly [bone: string, from: Vec3, to: Vec3, k: number, stands: number, thrust: number])[] = [
  ["thigh", HIP, KNEE, 0.35, 0.105, 0.105], ["thigh", HIP, KNEE, 0.7, 0.115, 0.155], ["thigh", HIP, KNEE, 0.9, 0.12, 0.175], ["thigh", HIP, KNEE, 1, 0.12, 0.17], ["shin", KNEE, ANKLE, 0.35, 0.11, 0.14], ["shin", KNEE, ANKLE, 0.7, 0.095, 0.095], ["shin", KNEE, ANKLE, 0.95, 0.095, 0.095],
];
/** Metres that a knee is before the hip when it begins to count as thrust out, and when it is. */
const THRUST = [0.14, 0.3] as const;
const DOWN = new Vector3(0, -1, 0);
const clamp = (v: number, least: number, most: number): number => Math.min(most, Math.max(least, v));

/** Call it when hips and legs are in place. */
export function hang(rig: Rig, { back, out, swing, sway }: Cloth): void {
  const hips = rig.world("hips");
  const home = rig.bones[rig.at("hips")]!.at;
  const into = hips.clone().invert();
  const legs = (["L", "R"] as const).flatMap((side) => {
    const on = (bone: string, x: number, y: number, z: number): Vector3 => new Vector3(...rig.point(`${bone}${side}`, [(side === "L" ? 1 : -1) * x, y, z])).applyMatrix4(into);
    const out = smooth(...THRUST, on("shin", ...KNEE).z - on("thigh", ...HIP).z);
    return LEG.map(([bone, from, to, k, stands, thrust]) => {
      const p = on(bone, lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
      return { x: p.x + home[0], y: p.y + home[1], z: p.z + home[2], r: lerp(stands, thrust, out), out };
    });
  });
  const down = DOWN.clone().transformDirection(into);

  const lean = STRANDS.map(({ points, out: [ox, oz] }) => {
    const heading = Math.atan2(ox, oz);
    let from = points[0]!;
    let above = 0;
    return [0, 1, 2].map((link) => {
      const [a, b] = [points[link]!, points[link + 1]!];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const flare = Math.atan2((b[0] - a[0]) * ox + (b[2] - a[2]) * oz, a[1] - b[1]);
      const less = 0.6 + link * 0.2;
      const falls = Math.atan2((down.x + swing[0] * less) * ox + (down.z + (swing[1] - back) * less) * oz, -down.y);
      let angle = Math.max(-0.35, flare + clamp(falls, -1.2, 1.2) * 0.9 + out + sway(heading, link));
      if (link) angle = lerp(angle, above + flare, above > 0.2 ? 0.5 : 0.35);
      // A leg that comes through pushes the cloth before it.
      const free = angle;
      for (const { x, y, z, r, out: thrust } of legs) {
        const [dx, dy, dz] = [x - from[0], from[1] - y, z - from[2]];
        const [forth, aside] = [dx * ox + dz * oz, Math.abs(dx * oz - dz * ox)];
        const far = Math.hypot(forth, dy);
        const holds = (1 - smooth(lerp(0.09, 0.14, thrust), lerp(0.24, 0.32, thrust), aside)) * (1 - smooth(long * 1.1, long * 1.1 + 0.12, far));
        if (holds <= 0 || (dy < 0 && forth < 0)) continue;
        const needs = Math.min(lerp(1.2, 1.45, thrust), Math.atan2(forth, dy) + Math.asin(Math.min(1, r / Math.max(far, 1e-3))));
        if (needs > free) angle = Math.max(angle, lerp(free, needs, holds));
      }
      above = angle - flare;
      from = [from[0] + ox * Math.sin(angle) * long, from[1] - Math.cos(angle) * long, from[2] + oz * Math.sin(angle) * long];
      return { angle, flare, long };
    });
  });
  // No strand stays behind when both of its neighbours are held off; the two in front may part.
  const alone = lean.map((links) => links.map(({ angle, flare }) => angle - flare));
  lean.forEach((links, i) => {
    if (i === 0 || i === lean.length - 1) return;
    links.forEach((one, link) => (one.angle = Math.max(one.angle, one.flare + (alone[i - 1]![link]! + alone[i + 1]![link]!) * 0.42)));
  });

  STRANDS.forEach(({ bones, points, out: [ox, oz] }, i) => {
    const tilt = Math.atan2(down.x * ox + down.z * oz, -down.y);
    let high = rig.point("hips", points[0]!)[1] - 0.03;
    const across = new Vector3(-oz, 0, ox);
    // Wind along the cloth: it leans over as a whole.
    const along = clamp((down.x + swing[0]) * oz - (down.z + swing[1] - back) * ox, -0.7, 0.7) * 0.7;
    let before = 0;
    lean[i]!.forEach(({ angle, flare, long }, link) => {
      const least = high < long ? Math.acos(clamp(high / long, -0.1, 1)) + (i % 2 ? 0.1 : 0) * smooth(long, long * 0.6, high) : 0;
      const turned = Math.max(angle - tilt, least) + tilt;
      high -= Math.cos(turned - tilt) * long;
      const own = rig.turns[rig.at(bones[link]!)]!.setFromAxisAngle(across, turned - flare - before);
      if (link === 0) own.premultiply(new Quaternion().setFromAxisAngle(new Vector3(ox, 0, oz), along));
      before = turned - flare;
    });
  });
}
