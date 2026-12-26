import { describe, expect, it } from "vitest";
import { createActs, type Cues, goesOn, stretchOf } from "./cues";

const CUES: Cues = { stagger: [[0.01, "crack", 1, 1], [0.5, "creak", 1, 2]], hide: [[0.2, "peek", 1, 1]], fall: [[0, "bang", 1, 1]] };
const foe = { id: 1, x: 0, y: 0, z: 0 };
/** Shows the act at these seconds, one picture each, and answers with what was heard in each. */
function heard(pictures: readonly (readonly [act: string, t: number | null, dt?: number])[], how = {}): string[] {
  let now: string[] = [];
  const acts = createActs((name) => void now.push(name), CUES);
  return pictures.map(([act, t, dt = 1 / 60]) => {
    now = [];
    acts.hear(foe, act, t, dt, how);
    return now.join(" ");
  });
}

describe("the clock of an act", () => {
  it("plays every cue once, whatever the pictures take", () => {
    for (const each of [1 / 240, 1 / 60, 1 / 12]) {
      const pictures = Array.from({ length: Math.ceil(1 / each) }, (_, i) => ["stagger", i * each, each] as const);
      expect(heard(pictures).filter(Boolean), `${each} s`).toEqual(["crack", "creak"]);
    }
  });
  it("plays them again as the same act begins again", () => {
    expect(heard([["stagger", 0.02], ["stagger", 0.55], ["stagger", 0.02], ["stagger", 0.6]])).toEqual(["crack", "creak", "crack", "creak"]);
  });
  it("does not begin again because a picture lies a little behind the last one", () => {
    expect(heard([["stagger", 0.03], ["stagger", 0.01], ["stagger", 0.05]])).toEqual(["crack", "", ""]);
  });
  it("leaves out what is over when an act is joined in the middle", () => {
    expect(heard([["walk", null], ["stagger", 0.49], ["stagger", 0.51]])).toEqual(["", "", "creak"]);
    expect(heard([["stagger", 0.3], ["stagger", 0.51]])).toEqual(["", "creak"]);
  });
  it("plays what is due at once", () => {
    expect(heard([["fall", 0], ["fall", 0.1]])).toEqual(["bang", ""]);
  });
  it("counts by itself for what goes round and round", () => {
    const pictures = Array.from({ length: 125 }, () => ["hide", null] as const);
    expect(heard(pictures, { round: 1 }).filter(Boolean)).toEqual(["peek", "peek"]);
  });
  it("keeps what a creature notes until that creature is gone", () => {
    const acts = createActs<{ feet: number }>(() => {}, CUES);
    const first = acts.hear(foe, "walk", null, 0.1);
    expect([first.known, first.goes]).toEqual([false, false]);
    first.own.feet = 3;
    const second = acts.hear(foe, "stagger", 0, 0.1);
    expect([second.known, second.goes, second.own.feet, acts.ownOf(1).feet]).toEqual([true, false, 3, 3]);
    const gone: number[] = [];
    acts.keep([foe], (id) => gone.push(id));
    expect(gone).toEqual([]);
    acts.keep([], (id) => gone.push(id));
    expect([gone, acts.hear(foe, "stagger", 0.1, 0.1).known, acts.ownOf(1)]).toEqual([[1], false, {}]);
  });
  it("says which act goes on, and what lies in a stretch of one", () => {
    expect([goesOn(undefined, "a", 1), goesOn({ act: "a", t: 1 }, "a", null), goesOn({ act: "a", t: 1 }, "a", 0.97), goesOn({ act: "a", t: 1 }, "a", 0.9), goesOn({ act: "a", t: 1 }, "b", 2)]).toEqual([false, true, true, false, false]);
    const { passes } = stretchOf(1, 2);
    expect([passes(1), passes(1.5), passes(2), passes(2.1)]).toEqual([false, true, true, false]);
    // An act that repeats itself every 1.5 s, a quarter further on: from 1.25 of one round to 0.75 of the next.
    expect([stretchOf(2.75, 3.25).passes(0.1, 1.5), stretchOf(3, 3.25).passes(0.1, 1.5), stretchOf(3, 3.25).passes(0.3, 1.5, 0.2)]).toEqual([false, true, true]);
  });
});
