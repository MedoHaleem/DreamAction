import { describe, expect, test } from "vitest";
import { BROKEN } from "./bars";
import { FOES } from "./foes";
import { LEVELS } from "./index";
import { type Objective, objectiveOf } from "./objective";
import { playThrough, SKILLS } from "./pilot";
import { advance, bring, createWorld } from "./play";
import { TASKS } from "./tasks";
import { type Level, STAND, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train", title: "", about: "", parts: [{ name: "a", at: 0, line: "" }, { name: "the next room", at: 30, line: "", plain: true }], path: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }, { x: 20, y: 0, z: 20 }],
  floors: [{ shape: "box", x: 10, z: 10, hw: 14, hd: 14, y: 0 }], walls: [], beats: [{ id: "end", part: 1, at: 39, idea: "", until: "now" }], ...more,
});
const begun = (level: Level): World => {
  const w = createWorld(level);
  advance(w, STAND);
  return w;
};

describe("what he has to do", () => {
  test("he goes on to the next part, and the waypoint stands where he can see it", () => {
    const w = begun(plain());
    expect(objectiveOf(w)).toMatchObject({ kind: "go", does: "Advance to the next room", at: { x: 0, z: 18 } });
    expect(objectiveOf(w)!.far).toBeCloseTo(30, 0);
    // Behind a wall it comes nearer.
    const walled = begun(plain({ walls: [{ shape: "box", x: 0, z: 12, hw: 6, hd: 0.3, low: 0, high: 4 }] }));
    expect(objectiveOf(walled)!.at!.z).toBeCloseTo(10, 0);
  });
  test("he is told how many nightmares are left, those that are still to come with them, and shown the nearest", () => {
    const w = begun(plain({ beats: [{ id: "fight", part: 0, at: 0, idea: "", says: "Here they come.", comes: [{ who: "teeth", x: 2, z: 12 }, { who: "teeth", x: 0, z: 6 }, { who: "teeth", x: 0, z: 9, after: 60 }] }, ...plain().beats] }));
    expect(objectiveOf(w)).toMatchObject({ kind: "fight", does: "Banish the remaining nightmares (3 left)", says: "Here they come." });
    expect(objectiveOf(w)!.far).toBeCloseTo(6, 0);
    w.foes.length = 1;
    w.beats.fight!.queue.length = 0;
    expect(objectiveOf(w)!.does).toBe("Banish the last nightmare");
  });
  test("a boss comes before all else", () => {
    const w = begun(plain());
    bring(w, { who: "chair", x: 0, z: 9 }, "end");
    expect(objectiveOf(w)).toMatchObject({ kind: "boss", does: `Defeat ${FOES.chair.boss!.title}` });
  });
  test("there is nothing left to do once it is won or lost", () => {
    for (const end of [{ over: true }, { won: 0 }]) expect(objectiveOf(Object.assign(begun(plain()), end))).toBeNull();
  });
});

describe.each(Object.values(LEVELS))("the tasks of $name", (level) => {
  const ends = level.beats.filter(({ until, comes = [] }) => until && until !== "now" && "flag" in until && until.flag !== BROKEN && !comes.some(({ who }) => FOES[who].boss));
  test("every beat that a flag ends says what to do, and no other", () => {
    expect(Object.keys(TASKS[level.name]).sort()).toEqual(ends.map(({ id }) => id).sort());
  });
  test("there is something to do at every moment of the way, at a place that is there", { timeout: 120_000 }, () => {
    const seen = new Set<Objective["kind"]>();
    // A short stretch from every third part on: also those that a machine reaches late.
    for (let part = 0; part < level.parts.length; part += 3) {
      let step = 0;
      playThrough(level, { skill: SKILLS.good, part, most: 14, watch(w) {
        if (step++ % 30 || w.over || w.won !== null) return;
        const now = objectiveOf(w);
        const about = `part ${w.part}, s ${w.s.toFixed(1)}: ${JSON.stringify(now)}`;
        expect(now?.does, about).toBeTruthy();
        expect(Number.isFinite(now!.far) && now!.far >= 0, about).toBe(true);
        if (now!.at) expect([now!.at.x, now!.at.y, now!.at.z].every(Number.isFinite), about).toBe(true);
        else expect(["task", "boss"], about).toContain(now!.kind);
        seen.add(now!.kind);
      } });
    }
    expect(seen).toContain("go");
    expect(seen).toContain("fight");
  });
});
