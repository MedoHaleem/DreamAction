import { writeFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { BADGE, carried, CASES, PORTER, stanceOf } from "../../../src/levels/foes/porter-stance";
import { type Before, cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./porter";
import { GAITS } from "./porter-acts";

/** The Porter's body against his rules, and how smoothly he moves. With `MOTION=<file>` it writes down every jolt. */

const FRAME = 1 / 60;
const { tune } = FOES.porter;
const FAST: Readonly<Record<string, number>> = { walk: tune.speed, run: 4.4, ram: tune.lungeSpeed };
const rig = new Rig(creature.bones);
const parts = creature.parts();
const put = (act: string, t: number, { clock = 5 + t, gone = (FAST[act] ?? 0) * clock, cases, before }: { clock?: number; gone?: number; cases?: number; before?: Before } = {}): void =>
  strike(creature, rig, { act, t, time: clock, seed: 3, way: gone, trod: gone, speed: { ahead: FAST[act] ?? 0, left: 0 }, ...(cases !== undefined && { own: { cases } }), ...(before && { before }) });
const steps = (act: string): number[] => Array.from({ length: 13 }, (_, i) => (i / 12) * creature.acts[act]!.seconds);

describe("his rules know where", () => {
  test.each(["guard", "walk", "run", "heave", "windup", "ram", "spent", "crash", "buried", "idle", "rest", "stagger"])("his badge is as he does this: %s", (act) => {
    for (const t of steps(act)) {
      put(act, t);
      const [x, y, z] = rig.point("chest", [BADGE.x, BADGE.y, BADGE.z]);
      const told = carried(BADGE, "chest", stanceOf(act, t));
      expect(Math.hypot(x - told.x, y - told.y, z - told.z), `${act} ${t.toFixed(2)}`).toBeLessThan(0.16);
    }
  });

  test.each(["guard", "walk", "windup", "ram", "spent", "idle"])("his luggage is as he does this: %s", (act) => {
    for (const t of steps(act)) {
      put(act, t);
      CASES.forEach(({ x, y, z }, i) => {
        const at = rig.point(`case${i}`, [x, y, z]);
        const told = carried({ x, y, z }, "rack", stanceOf(act, t));
        expect(Math.hypot(at[0] - told.x, at[1] - told.y, at[2] - told.z), `${act} ${t.toFixed(2)} suitcase ${i}`).toBeLessThan(0.24);
      });
    }
  });
});

test("he shows as many suitcases as he has", () => {
  for (const cases of [0, 1, 2, 3, 4]) {
    put("walk", 0.2, { cases });
    const seen = new Set(cornersOf(creature, rig, parts).filter(({ part, points }) => /^case/.test(part.bone) && Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0])) > 0.1).map(({ part }) => part.bone));
    expect(seen.size, String(cases)).toBe(cases);
  }
});

test("nothing of him goes through the floor but where he comes from and where he ends", () => {
  for (const act of Object.keys(creature.acts)) {
    if (act === "rise" || act === "death") continue;
    for (const t of steps(act)) {
      put(act, t);
      for (const { part, points } of cornersOf(creature, rig, parts)) expect(Math.min(...points.map((p) => p[1])), `${act} ${t.toFixed(2)} ${part.bone}`).toBeGreaterThan(-0.06);
    }
  }
});

describe("he moves", () => {
  interface Worst { jolt: number; bone: string; at: number }
  const joints = (): number[][] => creature.bones.map(({ name }) => {
    const e = rig.world(name).elements;
    return [e[12]! + 0.15 * e[4]!, e[13]! + 0.15 * e[5]!, e[14]! + 0.15 * e[6]!];
  });
  const worst = (frames: readonly number[][][], skip: RegExp | null = null): Worst => {
    const found: Worst = { jolt: 0, bone: "", at: 0 };
    for (let i = 1; i + 1 < frames.length; i++) creature.bones.forEach(({ name }, b) => {
      if (skip?.test(name)) return;
      const [p, q, r] = [frames[i - 1]![b]!, frames[i]![b]!, frames[i + 1]![b]!];
      const jolt = Math.hypot(...[0, 1, 2].map((k) => r[k]! - 2 * q[k]! + p[k]!)) / FRAME;
      if (jolt > found.jolt) Object.assign(found, { jolt, bone: name, at: i * FRAME });
    });
    return found;
  };
  const said: string[] = [];
  const say = (label: string, { jolt, bone, at }: Worst): void => void said.push(`${label.padEnd(20)} jolt ${jolt.toFixed(2).padStart(6)} m/s  ${bone} at ${at.toFixed(2)} s`);
  /** A suitcase that has left his hands or burst is in no place. */
  const CASES_LEAVE = /^case/;

  test("without being torn from one place to another", () => {
    for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
      const frames = Array.from({ length: Math.floor((loops ? 2 * seconds : seconds) / FRAME) }, (_, i) => {
        put(act, i * FRAME);
        return joints();
      });
      const found = worst(frames, act === "toss" || act === "buried" ? CASES_LEAVE : null);
      say(act, found);
      expect(found.jolt, `${act}: ${found.bone} at ${found.at.toFixed(2)}`).toBeLessThan(9);
    }
    if (process.env.MOTION) writeFileSync(process.env.MOTION, said.join("\n"));
  });

  test("from one thing into the next", () => {
    for (const [from, after, to] of [["idle", 1.1, "guard"], ["guard", 1, "walk"], ["walk", 1.3, "guard"], ["walk", 0.7, "heave"], ["heave", PORTER.heave, "toss"], ["toss", PORTER.toss, "rest"], ["rest", PORTER.rest, "walk"], ["walk", 0.5, "windup"], ["windup", PORTER.windup, "ram"], ["ram", PORTER.ram, "spent"], ["ram", 0.4, "crash"], ["spent", PORTER.spent, "walk"], ["crash", PORTER.crash, "walk"], ["heave", 0.8, "buried"], ["buried", PORTER.buried.lasts, "run"], ["walk", 0.6, "flinch"], ["flinch", 0.3, "walk"], ["run", 0.4, "idle"]] as const) {
      const half = 24;
      const [a, b] = [FAST[from] ?? 0, FAST[to] ?? 0];
      const frames = Array.from({ length: half * 2 }, (_, i) => {
        const gone = 9 + FRAME * (a * Math.min(i - half, 0) + b * Math.max(i - half, 0));
        const cases = /buried|run/.test(from) && /run|idle/.test(to) ? 0 : undefined;
        const more = { clock: 5 + i * FRAME, gone, ...(cases !== undefined && { cases }) };
        if (i < half) put(from, Math.max(0, after - (half - i) * FRAME), more);
        else put(to, (i - half) * FRAME, { ...more, before: { act: from, t: after } });
        return joints();
      });
      const found = worst(frames.slice(half - 3), to === "buried" || to === "rest" || to === "toss" ? CASES_LEAVE : null);
      say(`${from} > ${to}`, { ...found, at: found.at - 3 * FRAME });
      expect(found.jolt, `${from} > ${to}: ${found.bone} at ${found.at.toFixed(2)}`).toBeLessThan(10);
    }
    if (process.env.MOTION) writeFileSync(process.env.MOTION, said.join("\n"));
  });

  test.each(Object.keys(GAITS))("with feet that stay where they stand: %s", (act) => {
    const slides: number[] = [];
    const soles = (i: number): { points: number[][]; way: number } => {
      put(act, i * FRAME);
      return { points: cornersOf(creature, rig, parts).filter(({ part }) => part.bone.startsWith("foot")).flatMap(({ points }) => points) as unknown as number[][], way: FAST[act]! * (5 + i * FRAME) };
    };
    let last = soles(0);
    for (let i = 1; i < 80; i++) {
      const now = soles(i);
      now.points.forEach((p, n) => {
        const q = last.points[n]!;
        if (p[1]! < 0.012 && q[1]! < 0.012) slides.push(Math.hypot(p[0]! - q[0]!, p[2]! + now.way - q[2]! - last.way) / FRAME);
      });
      last = now;
    }
    slides.sort((a, b) => a - b);
    say(`${act} slides`, { jolt: slides[Math.floor(slides.length * 0.5)]!, bone: `worst ${slides[Math.floor(slides.length * 0.95)]!.toFixed(2)}`, at: 0 });
    if (process.env.MOTION) writeFileSync(process.env.MOTION, said.join("\n"));
    expect(slides[Math.floor(slides.length / 2)]!).toBeLessThan(0.25);
  });
});
