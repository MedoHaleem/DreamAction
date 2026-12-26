import { ATTACKS } from "../../../src/arena/marionette-acts";
import { marionette } from "../creatures/marionette";
import { onSide, PALM } from "../creatures/marionette-shape";
import { Rig, strike } from "../creatures/rig";
import type { V } from "./brush";

/**
 * Where the puppet's joints are while strings are fastened to them, in its own metres: to its left, up, ahead. A second rig is
 * put into the same pose as the puppet itself, so the strings follow whatever it does.
 */
const rig = new Rig(marionette.bones);
const wrist = marionette.bones.find(({ name }) => name === "handR")!.at;
function joint(act: "hand" | "snare", t: number, bone: string, p: Parameters<Rig["point"]>[1]): V {
  strike(marionette, rig, { act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, reach: ATTACKS.hand.reach });
  return [...rig.point(bone, p)];
}
/** The end of its right arm while the hand is away. */
export const forearmAt = (at: number): V => joint("hand", at, "foreR", wrist);
/** The palm of its right hand as it hauls the noose in, hand over hand. */
export const fistAt = (at: number): V => joint("snare", at, "handR", onSide(PALM, -1));
/** Below and behind the middle of the flying hand its wrist is. */
export const WRIST = { up: 0.74, back: 0.06 } as const;
