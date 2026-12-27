import { describe, expect, it } from "vitest";
import { LEVELS } from "../../levels/index";
import { UPGRADE_IDS } from "../../arena/upgrades";
import { NIGHT_STORIES } from "./night-stories";
import { isLevel, LEVEL_NAMES, nightAt, nightOf, NIGHTS } from "./nights";
import { PATIENT_IDS } from "./story";
import { TOWNSPERSON_IDS } from "./townspeople";

describe("the nights", () => {
  it("play every level exactly once", () => {
    expect([...LEVEL_NAMES].sort()).toEqual(Object.keys(LEVELS).sort());
  });

  it("belong each to somebody of their own, whom the town knows", () => {
    const people = NIGHTS.map(({ who }) => who);
    expect(new Set(people).size).toBe(people.length);
    for (const who of people) expect([...PATIENT_IDS, ...TOWNSPERSON_IDS]).toContain(who);
  });

  it("lend two different upgrades each", () => {
    for (const { level, gifts } of NIGHTS) {
      expect(new Set(gifts).size, level).toBe(2);
      for (const gift of gifts) expect(UPGRADE_IDS, level).toContain(gift);
    }
  });

  it("go from act to act without a gap or a way back", () => {
    const acts = NIGHTS.map(({ act }) => act);
    expect(acts).toEqual([...acts].sort());
    expect([...new Set(acts)]).toEqual([1, 2, 3, 4]);
  });

  it("are found by level and by person", () => {
    for (const night of NIGHTS) expect([nightAt(night.level), nightOf(night.who)]).toEqual([night, night]);
    expect([nightOf("banisher"), nightOf(null)]).toEqual([undefined, undefined]);
    expect(["train", "cellar", "", null].map(isLevel)).toEqual([true, false, false, false]);
  });

  it("have a story that agrees with them", () => {
    expect(Object.keys(NIGHT_STORIES).sort()).toEqual([...LEVEL_NAMES].sort());
    for (const { level, who } of NIGHTS) {
      const story = NIGHT_STORIES[level];
      expect([story.level, story.who]).toEqual([level, who]);
      expect(story.gifts.map(({ memory }) => memory.trim().length > 0), level).toEqual([true, true]);
      expect(story.questions.map(({ id }) => id), level).toContain("dream");
      expect(story.questions, level).toHaveLength(3);
    }
  });
});
