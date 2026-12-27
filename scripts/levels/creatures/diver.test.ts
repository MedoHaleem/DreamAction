import { describe, expect, test } from "vitest";
import { DIVER } from "../../../src/levels/foes/diver-hook";
import { diver } from "../../../src/levels/foes/diver";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Moment, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./diver";
import { ANKLE, GRIP, KNEE, NECK, WRIST } from "./diver-rig";

/** Joints and what hangs on them, by bone. */
const POINTS: readonly (readonly [string, Vec3])[] = [
  ["hips", [0, 0.92, 0]], ["helmet", NECK], ["helmet", [0, 1.86, 0.3]], ["foreL", WRIST], ["foreR", [-WRIST[0], WRIST[1], WRIST[2]]], ["handR", GRIP],
  ["shinL", KNEE], ["shinR", [-KNEE[0], KNEE[1], KNEE[2]]], ["footL", ANKLE], ["footR", [-ANKLE[0], ANKLE[1], ANKLE[2]]], ["hose3", [0.7, 1.42, -0.7]], ["foreL", [0.508, 1.155, -0.035]], ["foreR", [-0.508, 1.155, -0.035]],
];
const FRAME = 1 / 60;
const rig = new Rig(creature.bones);
const at = (moment: Partial<Moment> & { act: string; t: number }): Vec3[] => {
  strike(creature, rig, { time: moment.t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, ...moment });
  return POINTS.map(([bone, p]) => rig.point(bone, p));
};
/** The hardest change of speed from one picture to the next, in metres a picture, and where. */
function jolt(frames: readonly Vec3[][]): { much: number; where: string } {
  let worst = { much: 0, where: "" };
  for (let i = 2; i < frames.length; i++) frames[i]!.forEach((p, n) => {
    const [a, b] = [frames[i - 1]![n]!, frames[i - 2]![n]!];
    const much = Math.hypot(...[0, 1, 2].map((k) => p[k]! - 2 * a[k]! + b[k]!));
    if (much > worst.much) worst = { much, where: `${POINTS[n]![0]}#${n} picture ${i}` };
  });
  return worst;
}

describe("the Diver moves as heavy things do", () => {
  const { speed } = diver.tune;
  test("on his way the foot on the ground stays where it is", () => {
    let slides = 0;
    const count = 240;
    const walk = Array.from({ length: count }, (_, i) => at({ act: "walk", t: i * FRAME, way: i * FRAME * speed, trod: i * FRAME * speed, speed: { ahead: speed, left: 0 } }));
    for (let i = 1; i < count; i++) for (const n of [8, 9]) {
      const [now, was] = [walk[i]![n]!, walk[i - 1]![n]!];
      if (now[1] < ANKLE[1] + 0.004 && was[1] < ANKLE[1] + 0.004) slides = Math.max(slides, Math.hypot(now[0] - was[0], now[2] - was[2] + speed * FRAME));
    }
    expect(slides).toBeLessThan(0.004);
    expect(jolt(walk).much).toBeLessThan(0.02);
  });

  /** One act after the other, each led over from the last, as in a fight. */
  const CHAINS: Readonly<Record<string, readonly (readonly [act: string, until: number])[]>> = {
    "catches and breaks": [["idle", 0.5], ["windup", DIVER.swing.lasts], ["throw", 0.55], ["haul", 1.7], ["broken", DIVER.broken], ["idle", 0.5]],
    "catches and strikes": [["walk", 0.5], ["windup", DIVER.swing.lasts], ["throw", 0.5], ["haul", 3], ["raise", DIVER.fist.raise], ["fist", DIVER.fist.lasts], ["rest", DIVER.rests], ["walk", 0.5]],
    "misses": [["idle", 0.5], ["windup", DIVER.swing.lasts], ["throw", 0.9], ["reel", DIVER.reel.lasts], ["idle", 0.5]],
    "sits fast": [["idle", 0.5], ["windup", DIVER.swing.lasts], ["throw", 0.4], ["stuck", DIVER.stuck.lasts], ["idle", 0.5], ["stagger", diver.tune.stagger], ["dazzled", 1], ["idle", 0.4]],
    "comes and goes": [["rise", diver.tune.rise], ["idle", 0.4], ["death", 1.5]],
  };
  /** The throw may be sudden, and the fist stops where it lands: they are what the warning was for; the windup ends in the throw. */
  const most = (act: string): number => (act === "fist" ? 0.16 : act === "throw" ? 0.1 : act === "windup" ? 0.07 : act === "broken" || act === "stagger" || act === "death" || act === "stuck" ? 0.065 : 0.045);
  test.each(Object.entries(CHAINS))("%s without a jolt", (_, chain) => {
    let [clock, way] = [0, 0];
    let before: Moment["before"];
    let tail: Vec3[][] = [];
    for (const [act, until] of chain) {
      const frames: Vec3[][] = [...tail];
      let t = 0;
      for (; t < until; t += FRAME, clock += FRAME) frames.push(at({ act, t, time: clock, way: (way += act === "walk" ? speed * FRAME : 0), trod: way, speed: { ahead: act === "walk" ? speed : 0, left: 0 }, ...(before && { before }) }));
      const { much, where } = jolt(frames);
      expect(much, `${act}: ${where}`).toBeLessThan(most(act));
      before = { act, t };
      tail = frames.slice(-2);
    }
  });

  test("no bone is ever nowhere", () => {
    for (const [act, { seconds }] of Object.entries(creature.acts)) for (let i = 0; i <= 40; i++) for (const p of at({ act, t: (seconds * i) / 40 })) for (const v of p) expect(Number.isFinite(v)).toBe(true);
  });
});
