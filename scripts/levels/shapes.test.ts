import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Row, Shape } from "../../src/arena/shape";
import { FOES } from "../../src/levels/foes";
import { NEW_FOES, type NewFoe } from "../../src/levels/world";
import { cornersOf, Rig, strike } from "../arena/creatures/rig";
import { CREATURES, LOOSE } from "./creatures";

/**
 * The rules know a nightmare only as numbers, and these are measured on its model. After a change to a model or its acts:
 * WRITE_SHAPES=<name> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/shapes
 * writes `src/levels/foes/<name>-shapes.ts` anew. FOE=<name> tests that one alone.
 */

const STEPS = 6;
const { WRITE_SHAPES: writes, FOE: only } = process.env;
const NAMES = NEW_FOES.filter((who) => (writes ?? only ?? who).split(",").includes(who));

function measure(who: NewFoe): Record<string, Shape> {
  const creature = CREATURES[who];
  const { speed, lungeSpeed } = FOES[who].tune;
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  const loose = LOOSE[who];
  const row = (act: string, t: number, share = 1): Row => {
    const ahead = act === "charge" ? lungeSpeed : creature.acts[act]!.loops && act !== "idle" ? speed * share : 0;
    strike(creature, rig, { act, t, time: t, seed: 1, way: ahead * t, speed: { ahead, left: 0 } });
    const corners = cornersOf(creature, rig, parts);
    const weak = corners.filter(({ part }) => part.lit === "weak").flatMap(({ points }) => points);
    const body = corners.filter(({ part }) => !loose?.test(part.bone)).flatMap(({ points }) => points);
    // Not `Math.min(...points)`: a sculpted body has more corners than a call may have arguments.
    const span = (points: typeof body, i: 1 | 2): [number, number] => points.reduce<[number, number]>(([from, to], p) => [Math.min(from, p[i]), Math.max(to, p[i])], [Infinity, -Infinity]);
    const middle = (points: typeof body, i: 1 | 2): number => span(points, i).reduce((a, b) => a + b) / 2;
    const [low, high] = span(body, 1);
    const third = (n: number): number => {
      const points = body.filter((p) => p[1] >= low + ((high - low) * n) / 3 - 1e-6 && p[1] <= low + ((high - low) * (n + 1)) / 3 + 1e-6);
      return points.length ? points.reduce((sum, p) => sum + p[2], 0) / points.length : 0;
    };
    return [middle(weak, 1), middle(weak, 2), Math.max(0, low), high, third(0), third(1), third(2)];
  };
  const tidy = (values: readonly number[]): Row => values.map((v) => Math.round(v * 100) / 100 + 0) as unknown as Row;
  const mean = (act: string, seconds: number, share = 1): Row => {
    const rows = Array.from({ length: STEPS + 1 }, (_, i) => row(act, (i / (STEPS + 1)) * seconds, share));
    return tidy(rows[0]!.map((_, i) => rows.reduce((sum, r) => sum + r[i]!, 0) / rows.length));
  };
  const shapes: Record<string, Shape> = {};
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
    if (act === "rise" || act === "death") continue;
    const steps = Math.max(STEPS, Math.round(seconds * 6));
    shapes[act] = loops ? { seconds: 0, rows: [mean(act, seconds)] } : { seconds, rows: Array.from({ length: steps + 1 }, (_, i) => tidy(row(act, (i / steps) * seconds))) };
  }
  return shapes;
}

const measured = new Map(NAMES.map((who) => [who, measure(who)]));
if (writes) {
  for (const [who, shapes] of measured) {
    const lines = Object.entries(shapes).map(([act, { seconds, rows }]) => `  ${/^\w+$/.test(act) ? act : JSON.stringify(act)}: { seconds: ${seconds}, rows: [${rows.map((row) => `[${row.join(", ")}]`).join(", ")}] },\n`);
    writeFileSync(fileURLToPath(new URL(`../../src/levels/foes/${who}-shapes.ts`, import.meta.url)), `import type { Shape } from "../../arena/shape";

/** Measured on the model by \`scripts/levels/shapes.test.ts\`, which also writes this file. Not to be edited by hand. */
export const shapes: Readonly<Record<string, Shape>> = {
${lines.join("")}};
`);
  }
}

describe.skipIf(writes)("the numbers the rules know", () => {
  it.each(NAMES)("are where the %s's body and weak spot are drawn, in every act", (who) => {
    const { shapes, volumes } = FOES[who];
    if (volumes) return; // it says itself where it can be met
    expect(Object.keys(shapes).sort()).toEqual(Object.keys(measured.get(who)!).sort());
    for (const [act, { seconds, rows }] of Object.entries(measured.get(who)!)) {
      expect(shapes[act]!.seconds, act).toBe(seconds);
      rows.forEach((row, i) => row.forEach((v, k) => expect(Math.abs(shapes[act]!.rows[i]![k]! - v), `${act}, row ${i}, number ${k}`).toBeLessThan(0.03)));
    }
  });
});
