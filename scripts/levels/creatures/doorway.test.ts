import { appendFileSync } from "node:fs";
import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { doorway } from "../../../src/levels/foes/doorway";
import { FOOT, LOCK, onFrame, onLeaf, stanceOf } from "../../../src/levels/foes/doorway-stance";
import { type Before, cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./doorway";

/** Its lock is where its rules say, it does not go through the floor, its feet stand where it puts them, and nothing of it is torn from one place to another. */

const FRAME = 1 / 60;
const { speed } = doorway.tune;
const rig = new Rig(creature.bones);
const parts = creature.parts();
const put = (act: string, t: number, clock = 5 + t, before?: Before): void => {
  const goes = act === "stalk" ? speed : 0;
  strike(creature, rig, { act, t, time: clock, seed: 3, way: speed * clock, trod: speed * clock, speed: { ahead: goes, left: 0 }, ...(before && { before }) });
};
const ACTS = Object.keys(creature.acts);
const told = process.env.TELL ? (...a: unknown[]) => appendFileSync(process.env.TELL!, `${a.join(" ")}\n`) : () => {};

it("has its lock where its rules say, in every act", () => {
  for (const act of ACTS) for (let i = 0; i <= 24; i++) {
    const t = (creature.acts[act]!.seconds * i) / 24;
    put(act, t);
    const stance = stanceOf(act, t);
    const is = rig.point("leaf", [LOCK.x, LOCK.y, LOCK.z]);
    const says = onFrame(onLeaf(LOCK, stance.leaf), stance);
    expect(Math.hypot(is[0] - says.x, is[1] - says.y, is[2] - says.z), `${act} at ${t.toFixed(2)} s`).toBeLessThan(act === "stalk" ? 0.11 : 0.06);
  }
  expect(FOOT.y).toBeGreaterThan(0);
});

it("does not go through the floor", () => {
  for (const act of ACTS.filter((name) => name !== "rise")) {
    let [low, bone, at] = [0, "", 0];
    for (let t = 0; t < creature.acts[act]!.seconds; t += 0.05) {
      put(act, t);
      for (const { part, points } of cornersOf(creature, rig, parts)) for (const p of points) if (p[1]! < low) [low, bone, at] = [p[1]!, part.bone, t];
    }
    told(act.padEnd(8), `lowest ${(low * 100).toFixed(1)} cm`, bone, at.toFixed(2));
    expect(low, `${act}: ${bone} at ${at.toFixed(2)} s`).toBeGreaterThan(-0.06);
  }
});

it("keeps its feet where they stand", () => {
  const slides: number[] = [];
  let last: { points: number[][]; way: number } | null = null;
  for (let i = 0; i < 60; i++) {
    put("stalk", i * FRAME);
    const now = { points: cornersOf(creature, rig, parts).filter(({ part }) => part.bone.startsWith("foot")).flatMap(({ points }) => points) as unknown as number[][], way: speed * (5 + i * FRAME) };
    if (last) now.points.forEach((p, n) => {
      const q = last!.points[n]!;
      if (p[1]! < 0.016 && q[1]! < 0.016) slides.push(Math.hypot(p[0]! - q[0]!, p[2]! + now.way - q[2]! - last!.way) / FRAME);
    });
    last = now;
  }
  slides.sort((a, b) => a - b);
  told("slides", slides.length, slides[Math.floor(slides.length / 2)], slides[Math.floor(slides.length * 0.95)]);
  expect(slides.length).toBeGreaterThan(100);
  expect(slides[Math.floor(slides.length * 0.95)]).toBeLessThan(0.25);
});

it("is never torn from one place to another", () => {
  const bones = creature.bones.filter(({ name }) => name !== "comer");
  const places = (): number[][] => bones.map(({ name }) => {
    const e = rig.world(name).elements;
    return [e[12]! + 0.15 * e[4]!, e[13]! + 0.15 * e[5]!, e[14]! + 0.15 * e[6]!];
  });
  const worst = (label: string, frames: readonly number[][][], most: number): void => {
    let [jolt, bone, at] = [0, "", 0];
    for (let i = 1; i + 1 < frames.length; i++) bones.forEach(({ name }, b) => {
      const [p, q, r] = [frames[i - 1]![b]!, frames[i]![b]!, frames[i + 1]![b]!];
      const is = Math.hypot(...[0, 1, 2].map((k) => r[k]! - 2 * q[k]! + p[k]!)) / FRAME;
      if (is > jolt) [jolt, bone, at] = [is, name, i * FRAME];
    });
    told(label.padEnd(18), `jolt ${jolt.toFixed(2)} m/s`, bone, at.toFixed(2));
    expect(jolt, `${label}: ${bone} at ${at.toFixed(2)} s`).toBeLessThan(most);
  };
  for (const act of ACTS) worst(act, Array.from({ length: Math.floor(creature.acts[act]!.seconds / FRAME) }, (_, i) => (put(act, i * FRAME), places())), act === "shove" ? 18 : ["slammed", "death", "stagger"].includes(act) ? 9 : act === "stalk" || act === "knock" ? 6 : 3.5);
  for (const [from, after, to] of [["idle", 1.1, "stalk"], ["stalk", 0.7, "knock"], ["knock", 2.2, "open"], ["open", 3, "shut"], ["open", 3, "slammed"], ["shut", 1.2, "idle"], ["slammed", 2.8, "stalk"], ["stalk", 0.4, "windup"], ["windup", 1, "shove"], ["shove", 0.5, "rest"], ["rest", 1.35, "stalk"], ["windup", 0.5, "stagger"], ["stagger", 0.95, "idle"], ["waits", 2, "knock"], ["knock", 1, "stagger"]] as const)
    worst(`${from} > ${to}`, Array.from({ length: 27 }, (_, i) => (i < 3 ? put(from, after - (3 - i) * FRAME, 5 + i * FRAME) : put(to, (i - 3) * FRAME, 5 + i * FRAME, { act: from, t: after }), places())), to === "shove" ? 18 : 9);
});
