import { CRONE, crone } from "../../../src/levels/foes/crone";
import type { Foe, World } from "../../../src/levels/world";
import { type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { BEFORE, BEHIND, ROUND, SEAT } from "./crone-chair";
import { ease } from "./motion";
import { SIDES, TURN } from "./terror-kit";

/**
 * How the Needle-Crone travels: her chair rolls forward on its runners until it stands on their tips, she stabs her needles into the
 * floor ahead, hauls herself past them through the air, and comes down on the back of the runners. The rules move her in the first half
 * of each round and let her stand in the second, so she flies in the first and rolls in the second: whatever touches the floor stays put.
 */

export interface Told {
  rocked: number;
  comes: boolean;
  /** Metres she has come since this round began. */
  gone: number;
  /** To which side her chair slews as it goes over: away from him, so that its seat does not hide her heart. */
  slews: number;
}
/** Where each one's round began, so that needles in the floor can stay where they went in. */
const began = new WeakMap<Foe, { round: number; way: number }>();
const fell = new WeakMap<Foe, number>();
export function tells(foe: Foe, { hero }: World): Told {
  const rocked = (foe.own as Partial<Told> | undefined)?.rocked ?? 0, round = Math.floor(rocked / CRONE.rocks);
  let start = began.get(foe);
  if (start?.round !== round) began.set(foe, (start = { round, way: foe.way }));
  if ((foe.own as { down?: number | null }).down == null) fell.set(foe, (hero.x - foe.x) * Math.cos(foe.heading) - (hero.z - foe.z) * Math.sin(foe.heading) > 0 ? -1 : 1);
  return { rocked, comes: foe.mood === "chase", gone: foe.way - start.way, slews: fell.get(foe) ?? 1 };
}

export interface Round {
  /** Rounds so far, and how far through this one she is. */
  u: number;
  k: number;
  gone: number;
  /** 0 while she rocks on the spot, 1 while she really comes on. */
  goes: number;
  /** In the workshop the floor runs evenly under her; this puts her where the rules would have her. */
  along: number;
}
const LONG = crone.tune.speed * CRONE.rocks;
export function roundOf(t: number, told?: Told): Round {
  const u = (told?.rocked ?? t) / CRONE.rocks, k = u - Math.floor(u);
  const come = k < 0.5 ? (1 - Math.cos(k * TURN)) / 2 : 1;
  const gone = told ? told.gone : LONG * come;
  return { u, k, gone, goes: smooth(0, 1.3, Math.abs(gone)), along: told ? 0 : LONG * (come - k - 0.25) };
}
/** Forward over the tips of the runners as she stabs, back on their ends as she lands. */
export const rocks = (u: number): number => 0.035 + 0.435 * Math.cos(u * TURN);
/** She lands on one runner and then on the other, a little askew each time. */
export function askew({ u, k, goes }: Round): { yaw: number; tilt: number; side: number } {
  const n = Math.floor(u), to = n % 2 ? -1 : 1;
  const side = k < 0.5 ? to * (2 * ease(0, 0.5, k) - 1) : to;
  const air = k < 0.5 ? Math.sin(k * TURN) ** 2 : 0;
  return { yaw: 0.1 * side, tilt: -0.1 * to * air * goes, side };
}
export const hops = ({ k, goes }: Round): number => (k < 0.5 ? 0.2 * goes * Math.sin(k * TURN) ** 2 : 0);

/** Where the points of one hand's needles are: in the floor from shortly before she leaps until she has passed them, then forward in a high arc. */
export function stabs(s: number, { u, k, gone, goes }: Round): { at: number; up: number; swing: number } {
  // One hand always lets go and strikes a little before the other, in turns.
  const first = s * (Math.floor(u) % 2 ? -1 : 1) * 0.025;
  const [from, to] = [0.3 + first, 0.87 + first];
  const x = Math.min(1, Math.max(0, (k - from) / (to - from)));
  return { at: 1.5 - gone * (1 - ease(0, 1, x)), up: (0.18 + 0.16 * goes) * Math.sin(Math.PI * x) ** 2, swing: x };
}

const CORNERS = [[0.486, 2.08, -0.6], [0.44, SEAT, 0.5], [0.488, 0.98, 0.53]] as const;
export interface Rolled { lean: number; up?: number; along?: number; yaw?: number; tilt?: number }
/** Sets the chair down, tipped forward by `lean`: it rolls on its runners, and beyond their ends it tips over them. */
export function rolls(rig: Rig, { lean, up = 0, along = 0, yaw = 0, tilt = 0 }: Rolled): void {
  const on = Math.max(-BEHIND, Math.min(BEFORE, lean));
  const over = lean - on;
  const [y, z] = [ROUND * Math.cos(over) - ROUND * Math.cos(lean), ROUND * on + ROUND * Math.sin(over) - ROUND * Math.sin(lean)];
  rig.turn("chair", lean).move("chair", 0, y, z);
  // Far over, it lies on its back or its front instead of on its runners.
  const low = Math.min(...CORNERS.map((p) => rig.point("chair", [...p])[1]));
  rig.turn("chair", lean, yaw, tilt).move("chair", Math.sin(yaw) * z, y + Math.max(0, -low) + up, Math.cos(yaw) * z + along);
}
/** She leans into a turn and into whatever speeds her up. Neither is known in the workshop. */
export const leansInto = ({ turning = 0, surge }: Moment): { side: number; ahead: number } => ({ side: Math.max(-0.16, Math.min(0.16, turning * 0.05)), ahead: Math.max(-0.1, Math.min(0.12, (surge?.ahead ?? 0) * 0.006)) });
export const both = <V>(of: (s: -1 | 1) => V): V[] => SIDES.map(of);
