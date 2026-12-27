import "../../../src/levels/foes";
import { describe, expect, it } from "vitest";
import { LEVELS } from "../../../src/levels";
import type { Blank } from "../../../src/levels/foes/blank";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { PART } from "../../../src/levels/places/street-beats";
import { advance, createWorld } from "../../../src/levels/play";
import { STEP } from "../../../src/levels/world";

/** What the Blanks of the street come to do before they fall, against a machine that keeps its distance from everything. */

interface Tally { seconds: number; warned: number; strokes: number; flicks: number; fills: number; broken: number }

function tally(part: number, seed: number): { did: Tally[]; ends: number; cost: number } {
  const w = createWorld(LEVELS.street, { seed, part });
  const pilot = createPilot(w, SKILLS.fair, seed);
  const [blanks, was] = [new Map<number, Tally>(), new Map<number, string>()];
  while (!w.over && w.won === null && w.part === part && w.time < 90) {
    advance(w, steer(w, pilot));
    w.events.length = 0;
    for (const foe of w.foes) {
      if (foe.who !== "blank") continue;
      const did = blanks.get(foe.id) ?? { seconds: 0, warned: 0, strokes: 0, flicks: 0, fills: 0, broken: 0 };
      blanks.set(foe.id, did);
      did.seconds += STEP;
      const [now, last] = [`${foe.mood} ${(foe.own as Blank).does}`, was.get(foe.id) ?? ""];
      was.set(foe.id, now);
      if (now === last) continue;
      if (now === "windup stroke") did.warned++;
      if (foe.mood === "lunge") did.strokes++;
      if (now === "rest flick") did.flicks++;
      if (now === "rest fill") did.fills++;
      if (foe.mood === "stagger" && last.startsWith("windup")) did.broken++;
    }
  }
  return { did: [...blanks.values()], ends: w.time, cost: w.lostHealth };
}

describe("the Blanks of the street", () => {
  // Where he first meets them nearly every one has to show its stroke; later they are many, and he shoots better.
  it.each([[PART.white, 0.9], [PART.cars, 0.9], [PART.square, 0.5], [PART.alley, 0.7], [PART.coffee, 0.7]])("in part %i show what their brush does, a share of %f of them", (part, share) => {
    const all = Array.from({ length: 6 }, (_, i) => tally(part, i + 1));
    console.info(all.map(({ did, ends, cost }) => `part ${part}, ${ends.toFixed(0)} s, cost ${cost.toFixed(0)}: ${did.map((one) => Object.entries(one).map(([what, n]) => `${what} ${Math.round(n)}`).join(" ")).join(" | ")}`).join("\n"));
    const blanks = all.flatMap(({ did }) => did);
    expect(blanks.filter(({ strokes }) => strokes > 0).length / blanks.length).toBeGreaterThanOrEqual(share);
  });
});
