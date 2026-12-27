import { describe, expect, test } from "vitest";
import { playThrough, type Report, SKILLS } from "../pilot";
import { flatGap, type World } from "../world";
import { street, type StreetOwn } from "./street";
import { SHEETS } from "./street-plan";

/** What the machine meets on the erased street: whether its ideas happen at all, and whether they are fair. */
interface Told {
  report: Report;
  /** Whoever came: how far from him, and in which beat. */
  came: { who: string; beat: string; gap: number; at: number }[];
  /** What a brush took, and when. */
  wiped: { at: number; beat: string }[];
  sheets: number[];
  woken: number;
}
function tell(skill: keyof typeof SKILLS, seed: number): Told {
  const told: Omit<Told, "report"> = { came: [], wiped: [], sheets: [], woken: 0 };
  let [clock, last] = [0, 0];
  const watch = (w: World<StreetOwn>): void => {
    if (w.time < last) clock += last;
    last = w.time;
    const at = clock + w.time;
    const beat = Object.entries(w.beats).find(([, { begun, done }]) => begun !== null && done === null)?.[0] ?? "-";
    for (const event of w.events) {
      if (event.kind === "rise") {
        const foe = w.foes.find(({ id }) => id === event.id);
        told.came.push({ who: event.who, beat: foe?.beat ?? beat, gap: flatGap(event, w.hero), at });
      }
      if (event.kind !== "own") continue;
      if (event.what === "wiped") told.wiped.push({ at, beat });
      if (["sheet-shot", "sheet-pulled", "sheet-caught"].includes(event.what)) told.sheets.push(at);
      if (event.what === "chalk-wakes") told.woken++;
    }
  };
  const report = playThrough(street, { skill: SKILLS[skill], seed, most: 1500, watch: watch as (w: World) => void });
  return { report, ...told };
}
const RUNS = ([["fair", 1], ["fair", 2], ["good", 3], ["new", 4], ["fair", 5], ["good", 6], ["fair", 7], ["new", 8]] as const).map(([skill, seed]) => ({ skill, seed, ...tell(skill, seed) }));

describe("the erased street", () => {
  for (const { skill, seed, report, came, wiped, sheets, woken } of RUNS) {
    console.info(`${skill} ${seed}: ${report.seconds.toFixed(0)} s, parts ${report.parts.map((t) => t.toFixed(0)).join(" ")}, lost ${report.lostHealth.toFixed(0)}, retries ${report.retries}
  beats ${report.beats.map(({ id, lasts }) => `${id} ${lasts.toFixed(1)}`).join(", ")}
  came ${came.map(({ who, beat, gap }) => `${beat}/${who} ${gap.toFixed(1)}`).join(", ")}
  wiped ${wiped.map(({ beat }) => beat).join(" ")}; sheets ${sheets.map((t) => (t - (sheets[0] ?? 0)).toFixed(1)).join(" ")}; woken ${woken}${report.stuck ? `\n  STUCK ${JSON.stringify(report.stuck)}` : ""}`);
  }

  test("it is always won", () => {
    for (const { report } of RUNS) expect(report.won, JSON.stringify(report.stuck)).toBe(true);
  });
  test("nobody comes out right beside him", () => {
    // The Kite comes out high above its peg, not beside him.
    for (const { came } of RUNS) for (const { who, beat, gap } of came) if (who !== "kite") expect(gap, `${who} in ${beat}`).toBeGreaterThan(4);
  });
  test("brushes take his cover away", () => {
    for (const { wiped } of RUNS) expect(wiped.length).toBeGreaterThanOrEqual(3);
  });
  test("the washing falls one sheet after another", () => {
    for (const { sheets } of RUNS) {
      expect(sheets.length).toBeGreaterThanOrEqual(SHEETS.length);
      for (let i = 1; i < sheets.length; i++) expect(sheets[i]! - sheets[i - 1]!).toBeGreaterThan(0);
    }
  });
});
