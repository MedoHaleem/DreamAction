import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Vector3 } from "three";
import { expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { STRIDE, type Valve, VALVE, valveAt, VALVES } from "../../../src/levels/foes/stoker";
import type { ValveRow } from "../../../src/levels/foes/stoker-valves";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./stoker";

/**
 * The valves turn, bow and swell with the boiler, and a shot has to meet them where they are drawn, in every act. After a
 * change to its acts: WRITE_VALVES=1 node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/creatures/stoker-valve
 * writes `src/levels/foes/stoker-valves.ts` anew.
 */
const STEP = 1 / 30;
const rig = new Rig(creature.bones);
function drawn(act: string, t: number, piece: Valve, ahead = 0): Vector3 {
  strike(creature, rig, { act, t, time: t, seed: 0, way: ahead * t, speed: { ahead, left: 0 } });
  const bone = creature.bones.find(({ name }) => name === `piece-${piece}`)!;
  return new Vector3(VALVES[piece] * Math.sin(VALVE.turn) * VALVE.out, VALVE.up, Math.cos(VALVE.turn) * VALVE.out).sub(new Vector3(...bone.at)).applyMatrix4(rig.world(bone.name));
}
const row = (act: string, t: number, ahead = 0): ValveRow => (["valve-left", "valve-right"] as const).flatMap((piece) => drawn(act, t, piece, ahead).toArray()) as unknown as ValveRow;
const tidy = (values: readonly number[]): string => `[${values.map((v) => Math.round(v * 100) / 100 + 0).join(", ")}]`;
const fast = (act: string): number => (act === "walk" ? FOES.stoker.tune.speed : 0);

it.runIf(process.env.WRITE_VALVES)("writes down where they are", () => {
  const lines = Object.entries(creature.acts).filter(([act]) => act !== "rise" && act !== "death").map(([act, { seconds, loops }]) => {
    // Its walk goes by the way that it has gone, its breath by a clock that the rules do not have.
    const lasts = act === "walk" ? STRIDE / fast(act) : seconds;
    const many = loops ? 24 : Math.round(seconds / STEP);
    const rows = Array.from({ length: many + (act === "idle" ? 0 : 1) }, (_, i) => row(act, (i / many) * lasts, fast(act)));
    const kept = act === "idle" ? [rows[0]!.map((_, k) => rows.reduce((sum, one) => sum + one[k]!, 0) / rows.length)] : rows;
    return `  ${/^\w+$/.test(act) ? act : JSON.stringify(act)}: [${kept.map(tidy).join(", ")}],\n`;
  });
  writeFileSync(fileURLToPath(new URL("../../../src/levels/foes/stoker-valves.ts", import.meta.url)), `/** Metres to its left, up and forward, of the left valve and then of the right one. */
export type ValveRow = readonly [number, number, number, number, number, number];
/** Where its valves are in every act, evenly spread over its seconds. Measured on the model by \`scripts/levels/creatures/stoker-valve.test.ts\`, which also writes this file. Not to be edited by hand. */
export const VALVE_ROWS: Readonly<Record<string, readonly ValveRow[]>> = {
${lines.join("")}};
`);
});

it.skipIf(process.env.WRITE_VALVES)("has its valves where the rules know them", () => {
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
    if (act === "rise" || act === "death") continue;
    for (let i = 0; i < 97; i++) {
      const t = (i / 97) * seconds;
      for (const piece of ["valve-left", "valve-right"] as const) {
        const known = new Vector3(...valveAt(act, act === "walk" ? t * fast(act) : loops ? 0 : t, piece));
        expect(drawn(act, t, piece, fast(act)).distanceTo(known), `${piece} in ${act} at ${t.toFixed(2)}`).toBeLessThan(act === "idle" ? 0.06 : 0.05);
      }
    }
  }
});

it("shows amber on both of them", () => {
  const glass = creature.parts().filter(({ bone, lit }) => bone.startsWith("piece-valve") && lit === "weak");
  expect(glass.map(({ bone }) => bone).sort()).toEqual(["piece-valve-left", "piece-valve-right"]);
});
