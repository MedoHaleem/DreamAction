import { describe, expect, it } from "vitest";
import { NIGHTS } from "../../../game/campaign/nights";
import type { PatientId } from "../../../game/campaign/story";
import type { Standing, TownState } from "../town-stage";
import { createSettling, dip } from "./settling";

/** Everybody else is at peace, which must not matter to the two who have a corner to change. */
const town = (mariam: Standing, kamal: Standing, dawn = 0): TownState =>
  ({ people: { ...(Object.fromEntries(NIGHTS.map(({ who }) => [who, "rests"])) as TownState["people"]), mariam, kamal }, dawn, awake: 1, lamp: true });

const start = () => {
  const seen: { moved: PatientId | null; settled: PatientId[]; dark: number }[] = [];
  const settling = createSettling((moved) => seen.push({ moved, settled: [...settling.settled].sort(), dark: settling.dark }));
  const run = (seconds: number, frame = 1 / 60): void => {
    for (let t = 0; t < seconds; t += frame) settling.advance(frame);
  };
  return { settling, seen, run };
};

describe("settling down after a healing", () => {
  it("shows healed patients settled from the start", () => {
    const { settling, seen } = start();
    settling.reset(town("rests", "agreed"));
    expect(seen).toEqual([{ moved: null, settled: ["mariam"], dark: 0 }]);
    settling.reset(town("waiting", "waiting"));
    expect([...settling.settled]).toEqual([]);
  });

  it("keeps a held patient as before until the moment comes, and moves in the dark", () => {
    const { settling, seen, run } = start();
    settling.reset(town("rests", "rests"), "mariam");
    run(5);
    expect([...settling.settled]).toEqual(["kamal"]);
    expect(settling.dark).toBe(0);
    settling.settle("mariam", false);
    expect([...settling.settled]).toEqual(["kamal"]);
    run(1);
    expect(seen.slice(1)).toEqual([{ moved: "mariam", settled: ["kamal", "mariam"], dark: 1 }]);
    expect(settling.dark).toBe(0);
  });

  it("moves in a dark frame on a slow device too", () => {
    const { settling, seen, run } = start();
    settling.reset(town("waiting", "rests"), "kamal");
    settling.settle("kamal", false);
    run(2, 0.1);
    expect(seen.at(-1)).toEqual({ moved: "kamal", settled: ["kamal"], dark: 1 });
    expect(settling.dark).toBe(0);
  });

  it("changes at once when asked to, or when the town stops half-way", () => {
    const { settling, seen } = start();
    settling.reset(town("rests", "waiting"), "mariam");
    settling.settle("mariam", true);
    expect(seen.at(-1)).toEqual({ moved: "mariam", settled: ["mariam"], dark: 0 });
    settling.reset(town("rests", "rests"), "kamal");
    settling.settle("kamal", false);
    settling.advance(0.05);
    settling.finish();
    expect([...settling.settled].sort()).toEqual(["kamal", "mariam"]);
    expect(settling.dark).toBe(0);
  });

  it("has nothing to do for anybody who is not held", () => {
    const { settling, seen, run } = start();
    settling.settle("mariam", false);
    settling.finish();
    settling.reset(town("rests", "agreed"), "kamal");
    settling.settle("kamal", false);
    settling.settle("mariam", true);
    settling.settle("idris", true);
    run(1);
    expect(seen).toHaveLength(1);
    expect([...settling.settled]).toEqual(["mariam"]);
  });

  it("has nothing to do for a walker who is held", () => {
    const { settling, seen, run } = start();
    settling.reset(town("rests", "waiting"), "salma");
    expect(seen).toEqual([{ moved: null, settled: ["mariam"], dark: 0 }]);
    settling.settle("salma", false);
    run(1);
    expect(seen).toHaveLength(1);
    expect(settling.dark).toBe(0);
  });

  it("darkens and clears again well within a second", () => {
    expect(dip(0)).toBe(0);
    expect(dip(0.25)).toBe(1);
    expect(dip(0.6)).toBeCloseTo(0);
    expect(dip(Infinity)).toBe(0);
    for (let t = 0; t < 1; t += 1 / 60) expect(Math.abs(dip(t + 1 / 60) - dip(t))).toBeLessThan(0.15);
  });
});

describe("the night", () => {
  it("is as near to morning as the town's state says", () => {
    for (const dawn of [0, 0.3, 1]) {
      const { settling } = start();
      settling.reset(town("waiting", "agreed", dawn));
      expect(settling.dawn).toBe(dawn);
    }
  });

  it("shows a waking under its own sky, and glides on from there with the next state", () => {
    const { settling, run } = start();
    settling.reset(town("rests", "rests", 0.4), "mariam");
    run(10);
    settling.settle("mariam", false);
    run(10);
    expect(settling.dawn).toBe(0.4);
    settling.reset(town("rests", "rests", 1));
    expect(settling.dawn).toBe(0.4);
    run(1);
    expect(settling.dawn).toBeGreaterThan(0.5);
    expect(settling.dawn).toBeLessThan(0.8);
    run(4);
    expect(settling.dawn).toBeGreaterThan(0.9);
    run(20);
    expect(settling.dawn).toBe(1);
  });

  it("does the same for somebody who has no corner to change", () => {
    const { settling, run } = start();
    settling.reset(town("rests", "rests", 0.5));
    settling.reset(town("rests", "rests", 0.6), "sayed");
    expect(settling.dawn).toBe(0.6);
    settling.reset(town("rests", "rests", 0.7));
    run(0.5);
    expect(settling.dawn).toBeGreaterThan(0.6);
    expect(settling.dawn).toBeLessThan(0.7);
  });

  it("falls at once when the campaign begins again", () => {
    const { settling } = start();
    settling.reset(town("rests", "rests", 1));
    settling.reset(town("waiting", "waiting", 0));
    expect(settling.dawn).toBe(0);
  });
});
