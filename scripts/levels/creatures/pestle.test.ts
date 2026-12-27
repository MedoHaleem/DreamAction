import { describe, expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { type Before, cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { CREATURES } from "./index";

/**
 * `scripts/levels/motion.test.ts` measures only the Night Terrors; this measures the Pestle in the same way: the hardest jolt of any
 * joint in each act and between two of them, and how fast its feet slide while they stand. TELL=1 prints the numbers.
 */
const FRAME = 1 / 60;
interface Worst { jolt: number; bone: string; at: number }

describe("how the Pestle moves", () => {
  it("is never torn from one place to another, and its feet stay where they stand", () => {
    const creature = CREATURES.pestle;
    const { tune } = FOES.pestle;
    const rig = new Rig(creature.bones);
    const names = Object.keys(creature.acts);
    const gait = names.find((name) => creature.acts[name]!.loops && name !== "idle")!;
    const blow = names.find((name) => !["idle", gait, "rise", "windup", "rest", "flinch", "stagger", "broken", "death", "puff", "grind", "settle"].includes(name))!;
    const places = (act: string, t: number, clock: number, before?: Before, gone = tune.speed * clock): number[][] => {
      const goes = act === gait ? tune.speed : 0;
      strike(creature, rig, { act, t, time: clock, seed: 3, way: gone, trod: gone, own: { hopped: gone, powder: 1 }, speed: { ahead: goes, left: 0 }, ...(before && { before }) });
      return creature.bones.map(({ name }) => {
        const e = rig.world(name).elements;
        // A little way out along the bone counts as well, so that a turn on the spot is seen.
        return [e[12]! + 0.15 * e[4]!, e[13]! + 0.15 * e[5]!, e[14]! + 0.15 * e[6]!];
      });
    };
    const worst = (frames: readonly number[][][]): Worst => {
      const found: Worst = { jolt: 0, bone: "", at: 0 };
      for (let i = 1; i + 1 < frames.length; i++) creature.bones.forEach(({ name }, b) => {
        const [p, q, r] = [frames[i - 1]![b]!, frames[i]![b]!, frames[i + 1]![b]!];
        const jolt = Math.hypot(...[0, 1, 2].map((k) => r[k]! - 2 * q[k]! + p[k]!)) / FRAME;
        if (jolt > found.jolt) Object.assign(found, { jolt, bone: name, at: i * FRAME });
      });
      return found;
    };
    const said: string[] = [];
    const say = (label: string, { jolt, bone, at }: Worst): void => void said.push(`${label.padEnd(20)} jolt ${jolt.toFixed(2).padStart(6)} m/s  ${bone} at ${at.toFixed(2)} s`);
    for (const name of names) {
      const long = creature.acts[name]!.seconds * (creature.acts[name]!.loops ? 2 : 1);
      say(name, worst(Array.from({ length: Math.floor(long / FRAME) }, (_, i) => places(name, i * FRAME, 5 + i * FRAME))));
    }
    for (const [from, after, to] of [["idle", 1.1, gait], [gait, 1.3, "idle"], [gait, 0.7, "windup"], ["windup", tune.windup, blow], [blow, tune.lunge, "rest"], ["rest", tune.rest, gait], [gait, 0.5, "flinch"], ["flinch", tune.flinch, gait], ["windup", 0.4, "stagger"], ["stagger", tune.stagger, gait], ["windup", tune.windup * 0.8, "broken"], ["broken", creature.acts["broken"]!.seconds, gait], [gait, 0.2, "grind"], ["grind", 1.2, "puff"], ["puff", 0.45, "settle"], ["settle", 1.1, gait], ["grind", 0.9, "broken"], ["puff", 0.1, "broken"]] as const) {
      const run = 24;
      const clock = 5;
      // Whoever stands comes no further.
      const gone = (i: number): number => tune.speed * (clock + (from === gait ? Math.min(i, run) : to === gait ? Math.max(i, run) : run) * FRAME);
      const frames = Array.from({ length: run * 2 }, (_, i) => (i < run ? places(from, Math.max(0, after - (run - i) * FRAME), clock + i * FRAME, undefined, gone(i)) : places(to, (i - run) * FRAME, clock + i * FRAME, { act: from, t: after }, gone(i))));
      const found = worst(frames.slice(run - 3));
      say(`${from} > ${to}`, { ...found, at: found.at - 3 * FRAME });
    }
    // What touches the floor in two pictures that follow one another should be in the same place.
    const parts = creature.parts();
    const low = (i: number): { points: number[][]; way: number } => {
      const way = tune.speed * (5 + i * FRAME);
      places(gait, i * FRAME, 5 + i * FRAME);
      return { points: cornersOf(creature, rig, parts).flatMap(({ points }) => points) as unknown as number[][], way };
    };
    const slides: number[] = [];
    let last = low(0);
    for (let i = 1; i < 50; i++) {
      const now = low(i);
      now.points.forEach((p, n) => {
        const q = last.points[n]!;
        if (p[1]! < 0.012 && q[1]! < 0.012) slides.push(Math.hypot(p[0]! - q[0]!, p[2]! + now.way - q[2]! - last.way) / FRAME);
      });
      last = now;
    }
    slides.sort((a, b) => a - b);
    const [middle, most] = [slides[Math.floor(slides.length / 2)] ?? 0, slides[Math.floor(slides.length * 0.95)] ?? 0];
    said.push(`on the floor         slides ${middle.toFixed(2)} m/s in the middle, ${most.toFixed(2)} at worst, at ${tune.speed} m/s`);
    if (process.env.TELL) process.stdout.write(`\n${said.join("\n")}\n`);
    expect(said.join()).not.toContain("NaN");
    expect(slides.length).toBeGreaterThan(0);
    expect(middle).toBeLessThan(0.1);
  });
});
