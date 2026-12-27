import { afterAll, expect, it } from "vitest";
import { CHARGE, HELD, WHIRL, weathercock } from "../../../src/levels/foes/weathercock";
import { type Before, cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./weathercock";

/**
 * How smoothly it moves, as `motion.test.ts` measures it for the Night Terrors: the hardest jolt of any joint in each act and where one leads
 * into the next, and how far its spike slides on the floor in its hop and in its run. MOTION=weathercock prints all of it.
 */
const FRAME = 1 / 60;
const { speed } = weathercock.tune;
const PACE: Readonly<Record<string, number>> = { walk: speed, charge: CHARGE.fast };
await creature.skin?.load();
const rig = new Rig(creature.bones);
const put = (act: string, t: number, clock: number, way: number, before?: Before, pace = PACE[act] ?? 0): number[][] => {
  strike(creature, rig, { act, t, time: clock, seed: 3, way, trod: way, speed: { ahead: pace, left: 0 }, ...(before && { before }) });
  return creature.bones.map(({ name }) => {
    const e = rig.world(name).elements;
    return [0, 1, 2].map((k) => e[12 + k]! + 0.15 * e[4 + k]!);
  });
};
const worst = (frames: readonly number[][][]): { jolt: number; bone: string; at: number } => {
  let found = { jolt: 0, bone: "", at: 0 };
  for (let i = 1; i + 1 < frames.length; i++) creature.bones.forEach(({ name }, b) => {
    const jolt = Math.hypot(...[0, 1, 2].map((k) => frames[i + 1]![b]![k]! - 2 * frames[i]![b]![k]! + frames[i - 1]![b]![k]!)) / FRAME;
    if (jolt > found.jolt) found = { jolt, bone: name, at: i * FRAME };
  });
  return found;
};
const said: string[] = [];
afterAll(() => {
  if (process.env.MOTION === "weathercock") console.log(said.join("\n"));
});
const tell = (label: string, { jolt, bone, at }: ReturnType<typeof worst>): void => void said.push(`${label.padEnd(18)} jolt ${jolt.toFixed(2).padStart(6)} m/s  ${bone} at ${at.toFixed(2)} s`);

it("is never torn from one place to another", () => {
  for (const [name, { seconds, loops }] of Object.entries(creature.acts)) {
    const found = worst(Array.from({ length: Math.floor((loops ? Math.max(2, seconds * 2) : seconds) / FRAME) }, (_, i) => put(name, i * FRAME, 5 + i * FRAME, (PACE[name] ?? 0) * (5 + i * FRAME))));
    tell(name, found);
    // What lands, strikes or is stopped by a wall may jolt; the rest may not.
    expect.soft(found.jolt, `${name}: ${found.bone} at ${found.at.toFixed(2)}`).toBeLessThan(name === "rise" ? 14 : ["stuck", "death", "charge", "over"].includes(name) ? 9 : 6);
  }
  for (const [from, after, to] of [["idle", 1.1, "walk"], ["walk", 1.3, "idle"], ["walk", 0.7, "windup"], ["windup", CHARGE.warns, "charge"], ["charge", 0.5, "spin"], ["charge", 0.5, "stuck"], ["charge", 0.5, "brink"], ["charge", 0.5, "over"], ["spin", HELD.spin, "walk"], ["stuck", HELD.stuck, "walk"], ["brink", HELD.brink, "walk"], ["walk", 0.7, "coil"], ["coil", WHIRL.warns, "whirl"], ["whirl", WHIRL.lasts, "rest"], ["rest", WHIRL.rests, "walk"], ["walk", 0.5, "flinch"], ["windup", 0.4, "stagger"], ["stagger", 0.9, "walk"], ["rise", 1.25, "walk"]] as const) {
    const run = 24;
    let [way, pace] = [17, PACE[from] ?? 0];
    const frames = Array.from({ length: run * 2 }, (_, i) => {
      // The page lets its speed run out as well: `ease` with 0.05 s.
      pace += ((PACE[i < run ? from : to] ?? 0) - pace) * (1 - Math.exp(-FRAME / 0.05));
      way += pace * FRAME;
      return i < run ? put(from, Math.max(0, after - (run - i) * FRAME), 5 + i * FRAME, way, undefined, pace) : put(to, (i - run) * FRAME, 5 + i * FRAME, way, { act: from, t: after }, pace);
    });
    const found = worst(frames.slice(run - 3));
    tell(`${from} > ${to}`, { ...found, at: found.at - 3 * FRAME });
    expect.soft(found.jolt, `${from} > ${to}: ${found.bone}`).toBeLessThan(to === "stuck" ? 17 : 10);
  }
});

it.each(["walk", "charge"])("stands still on its spike in its %s", (act) => {
  const parts = creature.parts();
  const pace = PACE[act]!;
  const slides: number[] = [];
  let [last, was]: [number[][] | null, number] = [null, 0];
  for (let i = 0; i < 70; i++) {
    const way = pace * (5 + i * FRAME);
    put(act, i * FRAME, 5 + i * FRAME, way);
    const now = cornersOf(creature, rig, parts).flatMap(({ points }) => points) as unknown as number[][];
    if (last) now.forEach((p, n) => {
      const q = last![n]!;
      if (p[1]! < 0.012 && q[1]! < 0.012) slides.push(Math.hypot(p[0]! - q[0]!, p[2]! + way - q[2]! - was) / FRAME);
    });
    [last, was] = [now, way];
  }
  slides.sort((a, b) => a - b);
  expect(slides.length).toBeGreaterThan(0);
  const at = slides[Math.floor(slides.length / 2)]!;
  said.push(`${act} slides ${at.toFixed(2)} m/s in the middle, ${slides[Math.floor(slides.length * 0.95)]!.toFixed(2)} at worst, at ${pace} m/s`);
  expect(at).toBeLessThan(pace * 0.06);
});
