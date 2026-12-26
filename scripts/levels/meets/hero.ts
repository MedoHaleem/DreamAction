import { turnTo } from "../../../src/ui/campaign/town/motion";
import { AHEAD, HOLDS, type Stare } from "../../arena/midnight/scene-hero";
import { smooth, soft } from "./camera";

/** What the banisher does while he meets a boss. He lowers his weapon and stares; the rest is up to the scene. */

export { AHEAD, type Stare };
export interface Acting {
  /** Where he looks now, in the world. */
  looks: readonly [number, number, number];
  /** 0..1: how far his left hand is up at his hat. */
  hat?: number;
  /** 0..1.4 or so: the wind in his coat, and the way it blows to, from +z towards +x. */
  wind?: number;
  blows?: number;
  /** Radians by which he leans forward, on top of the wind. */
  bow?: number;
  /** The second at which something lands before him and he gives way by a step. He stands `AHEAD` metres in front of his place until then. */
  shies?: number;
}
/** The hand at his hat goes along with his head, which turns and nods on his neck. */
const NECK = 1.5;
function hatAt(yaw: number, nod: number): NonNullable<Stare["holds"]> {
  const turned = ([x, y, z]: readonly [number, number, number]): [number, number, number] => {
    const [up, out] = [y * Math.cos(nod) - z * Math.sin(nod), z * Math.cos(nod) + y * Math.sin(nod)];
    return [x * Math.cos(yaw) + out * Math.sin(yaw), up, out * Math.cos(yaw) - x * Math.sin(yaw)];
  };
  const [x, y, z] = turned([HOLDS.at[0], HOLDS.at[1] - NECK, HOLDS.at[2]]);
  return { at: [x, y + NECK, z], fingers: turned(HOLDS.fingers), palm: turned(HOLDS.palm) };
}
/** `yaw` is where the player had him look; until `stages` he turns from there to what he looks at. He has his weapon up again at `ends`. */
export function stareOf(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number, { stages, ends }: { stages: number; ends: number }, { looks, hat = 0, wind = 0.3, blows = Math.PI, bow = 0, shies }: Acting): Stare {
  const off = smooth(0.1, 0.65, t) * (1 - soft(ends - 0.7, ends - 0.04, t));
  const [dx, dy, dz] = [looks[0] - at.x, looks[1] - at.y - 1.65, looks[2] - at.z];
  const way = turnTo(at.yaw, Math.atan2(dx, dz));
  const staged = t >= stages;
  // Before the cut his whole body comes round; after it he stands where the fight begins, and only his head goes.
  const turn = staged ? 0 : way * soft(0.1, Math.min(1.25, stages), t);
  const turning = staged ? 0 : Math.min(1, Math.abs(way) / 1.2) * smooth(0.1, 0.35, t) * (1 - smooth(stages - 0.45, stages - 0.2, t));
  const flap = Math.sin(clock * 9.1) * 0.3 + Math.sin(clock * 14.3 + 1) * 0.2;
  const since = shies === undefined || t < shies ? null : t - shies;
  const hit = since === null ? 0 : smooth(0, 0.08, since) * (1 - smooth(0.2, 0.9, since));
  const limit = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
  const look = { yaw: off * limit(staged ? way : 0, 0.9), nod: off * limit(-Math.atan2(dy, Math.hypot(dx, dz)), 0.7) + 0.12 * hit };
  return {
    off, turn, treads: turning * 1.15, hat,
    look, holds: hatAt(look.yaw, look.nod),
    bow: off * (-0.05 + 0.09 * Math.min(1, wind) + bow) + 0.16 * hit,
    drag: { x: Math.sin(blows) * 0.15 * wind * (1 + 0.55 * flap) + 0.05 * wind * flap, z: Math.cos(blows) * 0.15 * wind * (1 + 0.55 * flap) },
    shies: staged ? since : null,
    ahead: staged && shies !== undefined ? AHEAD * (1 - soft(shies + 0.03, shies + 0.42, t)) : 0,
  };
}
