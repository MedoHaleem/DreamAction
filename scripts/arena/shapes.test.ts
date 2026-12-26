import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KINDS, type Kind } from "../../src/arena/fight";
import type { Row, Shape } from "../../src/arena/shape";
import { SHAPES } from "../../src/arena/shapes";
import { CREATURES } from "./creatures";
import { cornersOf, Rig, strike } from "./creatures/rig";

/**
 * The rules know the nightmares only as numbers, and these are measured on the models. After a change to a model,
 * run this test once with WRITE_SHAPES=1 in the environment: it writes `src/arena/shapes.ts` anew.
 */

const NAMES = ["intruder", "phone", "teeth", "pursuer", "marionette"] as const;
/** What a shot does not meet as a body: arms, coats and cords; and the Marionette's cross, strings and skirt. */
const LOOSE = /^(cross|string|skirt|scarf|arm|fore|hand|finger|coil|wire|plug|sparks|cape|front|back|flap)/;
const STEPS = 6;
/** The boss's acts are long and hold several movements, so they are measured more closely. */
const stepsOf = (who: string, seconds: number): number => (who === "marionette" ? Math.round(seconds * 12) : STEPS);

function measure(who: (typeof NAMES)[number]): Record<string, Shape> {
  const creature = CREATURES[who]!;
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  const row = (act: string, t: number, share = 1): Row => {
    const ahead = act === "charge" ? KINDS[who].lungeSpeed : /glide|drift|scuttle|walk/.test(act) ? KINDS[who].speed * share : 0;
    strike(creature, rig, { act, t, time: t, seed: 1, way: ahead * t, speed: { ahead, left: 0 } });
    const corners = cornersOf(creature, rig, parts);
    const weak = corners.filter(({ part }) => part.lit === "weak").flatMap(({ points }) => points);
    const body = corners.filter(({ part }) => !LOOSE.test(part.bone)).flatMap(({ points }) => points);
    const middle = (points: typeof body, i: 1 | 2): number => (Math.min(...points.map((p) => p[i])) + Math.max(...points.map((p) => p[i]))) / 2;
    const [low, high] = [Math.min(...body.map((p) => p[1])), Math.max(...body.map((p) => p[1]))];
    const third = (n: number): number => {
      const points = body.filter((p) => p[1] >= low + ((high - low) * n) / 3 - 1e-6 && p[1] <= low + ((high - low) * (n + 1)) / 3 + 1e-6);
      return points.length ? points.reduce((sum, p) => sum + p[2], 0) / points.length : 0;
    };
    return [middle(weak, 1), middle(weak, 2), Math.max(0, low), high, third(0), third(1), third(2)];
  };
  const shapes: Record<string, Shape> = {};
  const tidy = (values: readonly number[]): Row => values.map((v) => Math.round(v * 100) / 100 + 0) as unknown as Row;
  const mean = (act: string, seconds: number, share = 1): Row => {
    const rows = Array.from({ length: STEPS + 1 }, (_, i) => row(act, (i / (STEPS + 1)) * seconds, share));
    return tidy(rows[0]!.map((_, i) => rows.reduce((sum, r) => sum + r[i]!, 0) / rows.length));
  };
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
    if (act === "rise" || act === "death") continue;
    shapes[act] = loops ? { seconds: 0, rows: [mean(act, seconds)] } : { seconds, rows: Array.from({ length: stepsOf(who, seconds) + 1 }, (_, i) => tidy(row(act, (i / stepsOf(who, seconds)) * seconds))) };
    // It leans as far as it is fast.
    if (act === "glide") for (const [name, share] of [["glide still", 0], ["glide back", -0.5]] as const) shapes[name] = { seconds: 0, rows: [mean(act, seconds, share)] };
  }
  return shapes;
}

const measured = Object.fromEntries(NAMES.map((who) => [who, measure(who)])) as Record<Exclude<Kind, "block">, Record<string, Shape>>;
if (process.env.WRITE_SHAPES) {
  const lines = NAMES.map((who) => `  ${who}: {\n${Object.entries(measured[who]).map(([act, { seconds, rows }]) => `    ${/ /.test(act) ? JSON.stringify(act) : act}: { seconds: ${seconds}, rows: [${rows.map((row) => `[${row.join(", ")}]`).join(", ")}] },\n`).join("")}  },\n`);
  writeFileSync(fileURLToPath(new URL("../../src/arena/shapes.ts", import.meta.url)), `import type { Kind } from "./fight";
import type { Shape } from "./shape";

/** Measured on the models by \`scripts/arena/shapes.test.ts\`, which also writes this file. Not to be edited by hand. */
export const SHAPES: Readonly<Record<Exclude<Kind, "block">, Readonly<Record<string, Shape>>>> = {
${lines.join("")}};
`);
}

describe.skipIf(process.env.WRITE_SHAPES)("the numbers the rules know", () => {
  it.each(NAMES)("are where the %s's body and weak spot are drawn, in every act", (who) => {
    expect(Object.keys(SHAPES[who]).sort()).toEqual(Object.keys(measured[who]).sort());
    for (const [act, { seconds, rows }] of Object.entries(measured[who])) {
      expect(SHAPES[who][act]!.seconds, act).toBe(seconds);
      rows.forEach((row, i) => row.forEach((v, k) => expect(Math.abs(SHAPES[who][act]!.rows[i]![k]! - v), `${act}, row ${i}, number ${k}`).toBeLessThan(0.03)));
    }
  });
});
