import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { BELL_PIECES, spotsOf, sweepAt } from "../../../src/levels/foes/bell";
import { spots, type Spots } from "../../../src/levels/foes/bell-spots";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, STAND } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./bell";
import { HANGER } from "./bell-shape";

/**
 * Its crack and its two hangers go wherever the bell goes, also round with it, and so the rules know each of them as a
 * place of its own. After a change to the model or its acts:
 * WRITE_SHAPES=bell node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/creatures/bell-spots
 */
const writes = (process.env.WRITE_SHAPES ?? "").split(",").includes("bell");
/** Rows to a second: a turn of the sweep takes less than one. */
const RATE = 10;

const parts = creature.parts();
function at(act: string, t: number): [weak: Vec3, left: Vec3, right: Vec3] {
  const speed = creature.acts[act]!.loops && !act.startsWith("idle") ? FOES.bell.tune.speed : 0;
  const rig = new Rig(creature.bones);
  strike(creature, rig, { act, t, time: t, seed: 1, way: speed * t, speed: { ahead: speed, left: 0 } });
  const crack = cornersOf(creature, rig, parts.filter(({ lit }) => lit === "weak")).flatMap(({ points }) => points);
  const middle = (i: 0 | 1 | 2): number => {
    const [from, to] = crack.reduce(([a, b], p) => [Math.min(a, p[i]), Math.max(b, p[i])], [Infinity, -Infinity]);
    return (from! + to!) / 2;
  };
  return [[middle(0), middle(1), middle(2)], rig.point("piece-left", HANGER), rig.point("piece-right", [-HANGER[0], HANGER[1], HANGER[2]])];
}
const tidy = (rows: readonly Vec3[]): number[] => rows.flatMap((p) => p.map((v) => Math.round(v * 100) / 100 + 0));
function measure(): Record<string, Spots> {
  const all: Record<string, Spots> = {};
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
    if (/^(rise|death|meet)/.test(act)) continue;
    if (loops) {
      const rows = Array.from({ length: 8 }, (_, i) => at(act, (i / 8) * seconds));
      all[act] = { seconds: 0, rows: [tidy([0, 1, 2].map((k) => [0, 1, 2].map((i) => rows.reduce((sum, row) => sum + row[k]![i]!, 0) / 8) as unknown as Vec3))] };
      continue;
    }
    const steps = Math.round(seconds * RATE);
    all[act] = { seconds, rows: Array.from({ length: steps + 1 }, (_, i) => tidy(at(act, (i / steps) * seconds))) };
  }
  return all;
}
if (writes) {
  const lines = Object.entries(measure()).map(([act, { seconds, rows }]) => `  ${act}: { seconds: ${seconds}, rows: [${rows.map((row) => `[${row.join(", ")}]`).join(", ")}] },\n`);
  writeFileSync(fileURLToPath(new URL("../../../src/levels/foes/bell-spots.ts", import.meta.url)), `/** Measured on the model by \`scripts/levels/creatures/bell-spots.test.ts\`, which also writes this file. Not to be edited by hand. */
export interface Spots {
  /** 0 for a movement that goes round and round: its one row is the mean of a round. */
  seconds: number;
  /** The middle of its crack, of its left hanger and of its right one, each to its left, up and ahead of where it stands. */
  rows: readonly (readonly number[])[];
}
export const spots: Readonly<Record<string, Spots>> = {
${lines.join("")}};
`);
}

const far = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
describe.skipIf(writes)("the Toll's crack and hangers", () => {
  it("are where the rules have them, also between two of the measured moments", () => {
    const acts = Object.keys(creature.acts).filter((act) => !/^(rise|death|meet)/.test(act));
    expect(Object.keys(spots).sort()).toEqual([...acts].sort());
    const all: number[] = [];
    for (const act of acts.filter((name) => !creature.acts[name]!.loops)) {
      const offs: number[] = [];
      for (let t = 0; t <= creature.acts[act]!.seconds; t += 0.0437) {
        const [drawn, known] = [at(act, t), spotsOf({ act, t })];
        offs.push(Math.max(far(drawn[1], known[1]!), far(drawn[2], known[2]!)));
      }
      offs.sort((a, b) => a - b);
      if (process.env.TELL) process.stderr.write(`${act}: half ${(offs[Math.floor(offs.length / 2)]! * 100).toFixed(1)} cm, nine tenths ${(offs[Math.floor(offs.length * 0.9)]! * 100).toFixed(1)}, worst ${(offs.at(-1)! * 100).toFixed(0)}\n`);
      // A blow jerks it a hand's breadth in less than a tenth of a second; that is less than a hanger is wide.
      expect(offs.at(-1), act).toBeLessThan(0.5);
      all.push(...offs);
    }
    all.sort((a, b) => a - b);
    expect(all[Math.floor(all.length * 0.9)]).toBeLessThan(0.08);
  });
  it("can be met as long as they are there, and the crack only from before it", () => {
    const w = createWorld(trialOf({ who: "bell" }), { seed: 1 });
    while (w.foes[0]?.mood !== "chase") advance(w, { ...STAND, yaw: 0, eye: [w.hero.x, 1.65, w.hero.z] });
    const foe = w.foes[0] as Foe<{ pieces: Record<string, number> }>;
    const list = () => FOES.bell.volumes!(foe, w);
    [foe.heading, w.hero.x, w.hero.z] = [0, foe.x, foe.z + 6];
    expect(list().filter(({ piece }) => piece).map(({ piece }) => piece).sort()).toEqual(Object.keys(BELL_PIECES).sort());
    expect(list().some(({ weak }) => weak)).toBe(true);
    w.hero.z = foe.z - 6;
    expect(list().some(({ weak }) => weak)).toBe(false);
    foe.own.pieces.left = 0;
    expect(list().filter(({ piece }) => piece).map(({ piece }) => piece)).toEqual(["right"]);
    expect(sweepAt(3).spin).toBeCloseTo(Math.PI * 2);
  });
});
