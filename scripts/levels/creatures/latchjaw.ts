import { type Creature, lerp } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { armBones, armParts } from "./latchjaw-arms";
import { pose, timing } from "./latchjaw-acts";
import { HOLE } from "./latchjaw-iron";
import { doorParts, HIGH, HINGE } from "./latchjaw-shape";
import { ease } from "./motion";
import { actsOf, lightOf } from "./terror-kit";

/** The key only smoulders until the door bursts open, and as soon as that is shut again: before, a shot does it little harm. */
const glow: NonNullable<Creature["glow"]> = (act, t) => {
  const own = lightOf(timing, act, t);
  const bare = act === "windup" ? ease(0.38, 0.48, t) : act === "rest" ? 1 - ease(0.1, 0.4, t) : act === "grab" || act === "broken" || act === "death" ? 1 : 0;
  return { ...own, weak: own.weak * lerp(0.3, 1, bare) };
};
/**
 * Latch-Jaw: a cellar door that walks in its own frame, from corner to corner as one walks a wardrobe. It stands ajar, and
 * from behind its edge four arms of jointed wood feel for whoever stands before it.
 */
export const creature: Creature = {
  name: "latchjaw", height: HIGH, shadow: 0.75,
  bones: [{ name: "frame", at: [0, 0, 0] }, { name: "leaf", parent: "frame", at: HINGE }, { name: "lock", parent: "frame", at: [HOLE[0], HOLE[1], 0] }, { name: "key", parent: "lock", at: HOLE }, ...armBones],
  parts: () => [...doorParts(), ...armParts()],
  acts: actsOf(timing), pose,
  glow,
};
export const loose = /^(arm|leaf)/;
/** Turned wood is round and planks are sawn: soft across the arms, hard along the boards. */
export const finish: Finish = { crease: (bone) => (bone.startsWith("arm") ? 58 : 34), melt: 0.35, hollow: 0.6, around: 0.26, wear: 0.34, grain: 0.1, ground: 0.2, rim: 0.4 };
export { effects } from "./latchjaw-effects";
