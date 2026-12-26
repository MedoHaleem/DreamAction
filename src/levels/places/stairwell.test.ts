import { describe, expect, it } from "vitest";
import "../foes";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import type { World } from "../world";
import { stairwell } from "./stairwell";
import { CLOCKS, MASTERS, S } from "./stairwell-plan";
import { ESCAPE, HOLD, type Tower } from "./stairwell-rules";

/** Plays from the beginning of a part until a beat is done, and tells what the tower said meanwhile, and when by its own clock, which a card can slow down. */
function plays(part: number, beat: string, seed = 2): { w: World<Tower>; said: { what: string; t: number }[] } {
  const w = createWorld(stairwell, { seed, part }) as World<Tower>;
  const p = createPilot(w, SKILLS.fair, seed);
  const said: { what: string; t: number }[] = [];
  while (w.beats[beat]!.done === null && w.time < 200 && !w.over) {
    advance(w, steer(w, p));
    for (const event of w.events.splice(0)) if (event.kind === "own") said.push({ what: event.what, t: w.own.t });
  }
  advance(w, steer(w, p));
  return { w, said };
}

describe("the clock tower", () => {
  it("lets him walk 22 m around the shaft before anything comes", () => {
    expect(S.cuckoo).toBeGreaterThan(21);
    expect(S.cuckoo).toBeLessThan(24);
  });

  it("falls silent with the twelve clocks that lead", () => {
    expect(new Set(MASTERS).size).toBe(12);
    for (const { master } of CLOCKS) expect(CLOCKS[master]!.leads).toBe(true);
    const { w, said } = plays(2, "clocks");
    expect(said.filter(({ what }) => what === "clocks-silenced")).toHaveLength(1);
    expect(w.own.clocks.every(({ silent }) => silent)).toBe(true);
    expect(w.bolts.some(({ kind }) => kind.startsWith("clock"))).toBe(false);
    expect(w.foes.some((foe) => foe.beat === "clocks")).toBe(false);
  });

  it("has the hanging stair held for fifteen beats, and then nobody is left on it", () => {
    const { w } = plays(4, "chains");
    const { begun, done } = w.beats.chains!;
    expect(done! - begun!).toBeCloseTo(HOLD.seconds, 1);
    expect(w.foes.some((foe) => foe.beat === "chains")).toBe(false);
  });

  it("ticks with the big hand in the last part of the fight only, a second after its flash and never twice within three", () => {
    const { said } = plays(5, "toll");
    const [warns, ticks] = ["hand-warns", "hand-ticks"].map((name) => said.filter(({ what }) => what === name).map(({ t }) => t));
    const second = said.filter(({ what }) => what === "bell-mark")[1]!.t;
    expect(ticks!.length).toBeGreaterThan(0);
    expect(warns![0]!).toBeGreaterThan(second);
    for (const [i, t] of ticks!.entries()) {
      expect(t - warns![i]!).toBeCloseTo(ESCAPE.warn, 1);
      if (i > 0) expect(t - ticks![i - 1]!).toBeGreaterThan(2.9);
    }
  });
});
