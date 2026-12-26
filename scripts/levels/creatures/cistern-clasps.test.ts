import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SPOTS as KNOWN, type Spots } from "../../../src/levels/foes/cistern-clasps";
import { FOES } from "../../../src/levels/foes";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./cistern";
import { claspOf, CRACK } from "./cistern-shape";

/**
 * Where its crack and its two clasps are in every act: they hang on a body that rears and spins, so the rules get them measured.
 * After a change to its shape or its acts:
 * WRITE_CLASPS=1 node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/creatures/cistern-clasps
 */

const EACH = 12;
const LOOPS = 12;
const { WRITE_CLASPS: writes } = process.env;

function measure(): Record<string, Spots> {
  const rig = new Rig(creature.bones);
  const at = (act: string, t: number): number[] => {
    const ahead = act === "walk" ? FOES.cistern.tune.speed : 0;
    strike(creature, rig, { act, t, time: t, seed: 1, way: ahead * t, speed: { ahead, left: 0 } });
    const spots: Vec3[] = [rig.point("base", [CRACK[0], CRACK[1], CRACK[2] - 0.2]), rig.point("tank", claspOf("upper")), rig.point("tank", claspOf("lower"))];
    return spots.flatMap((spot) => [...spot]).map((v) => Math.round(v * 100) / 100 + 0);
  };
  const all: Record<string, Spots> = {};
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
    if (act === "rise" || act === "death" || act === "meet") continue;
    if (loops) {
      const rows = Array.from({ length: LOOPS }, (_, i) => at(act, (i / LOOPS) * seconds));
      all[act] = { seconds: 0, rows: [rows[0]!.map((_, i) => Math.round((rows.reduce((sum, row) => sum + row[i]!, 0) / LOOPS) * 100) / 100 + 0)] };
    } else {
      const steps = Math.round(seconds * EACH);
      all[act] = { seconds, rows: Array.from({ length: steps + 1 }, (_, i) => at(act, (i / steps) * seconds)) };
    }
  }
  return all;
}

const measured = measure();
if (writes) {
  const lines = Object.entries(measured).map(([act, { seconds, rows }]) => `  ${act}: { seconds: ${seconds}, rows: [${rows.map((row) => `[${row.join(", ")}]`).join(", ")}] },\n`);
  writeFileSync(fileURLToPath(new URL("../../../src/levels/foes/cistern-clasps.ts", import.meta.url)), `/** In its own metres [to its left, up, ahead]: a hand behind the crack, the clasp of the upper hoop, that of the lower one, for even steps of an act. */
export interface Spots {
  seconds: number;
  rows: readonly (readonly number[])[];
}
/** Measured on the model by \`scripts/levels/creatures/cistern-clasps.test.ts\`, which also writes this file. Not to be edited by hand. */
export const SPOTS: Readonly<Record<string, Spots>> = {
${lines.join("")}};
`);
}

describe.skipIf(writes)("the clasps of the Cistern", () => {
  it("are where the rules have them, in every act", () => {
    expect(Object.keys(KNOWN)).toEqual(Object.keys(measured));
    for (const [act, { seconds, rows }] of Object.entries(measured)) {
      expect(KNOWN[act]!.seconds, act).toBe(seconds);
      rows.forEach((row, i) => row.forEach((v, k) => expect(Math.abs(KNOWN[act]!.rows[i]![k]! - v), `${act}, row ${i}, number ${k}`).toBeLessThan(0.03)));
    }
  });
});
