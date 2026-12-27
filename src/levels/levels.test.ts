import { describe, expect, test } from "vitest";
import { footing, outOf, poseOf } from "./ground";
import { LEVELS } from "./index";
import { playThrough, SKILLS } from "./pilot";
import { createWorld } from "./play";
import { LEVEL_NAMES, lengthOf, NEW_FOES, NEWCOMERS, NIGHT_TERRORS, pathAt } from "./world";
import { FOES } from "./foes";

/** What every level must keep to. LEVEL=<name> tests one alone. */

/** How long each was, how many kinds of nightmares it had, and how long the machine may play, before the nights grew to three times their length. */
const WAS = {
  train: { long: 196, kinds: 7, most: 1200 }, street: { long: 254, kinds: 6, most: 1300 }, pharmacy: { long: 220, kinds: 6, most: 1200 }, rooftops: { long: 209, kinds: 7, most: 1200 },
  stairwell: { long: 221, kinds: 6, most: 1300 }, bridge: { long: 246, kinds: 6, most: 1300 }, midnight: { long: 340, kinds: 8, most: 1500 }, opera: { long: 421, kinds: 9, most: 1700 },
  shuttered: { long: 1086, kinds: 21, most: 3900 },
} as const satisfies Record<(typeof LEVEL_NAMES)[number], unknown>;
/**
 * Retries that a night may cost, on average over all its runs: hard for whoever is fair, and still to be won by whoever is new.
 * No part takes more than `part` of them in any run. One run says little, so this is judged only with `PLAY=all`, which takes minutes:
 * `PLAY=all LEVEL=train` with vitest on this file. Without it each level is played three times, to see that it can be won.
 */
const TRIES = { fair: { least: 1, most: 9, part: 5 }, good: { least: 0, most: 4, part: 3 }, new: { least: 0, most: 16, part: 9 } } as const;
const ALL = process.env.PLAY === "all";
const RUNS: readonly (readonly [keyof typeof TRIES, readonly number[]])[] = ALL ? [["fair", [1, 2, 3, 4, 5]], ["good", [1, 3]], ["new", [1, 2]]] : [["fair", [1, 2]], ["good", [3]]];

const NAMES = LEVEL_NAMES.filter((name) => (process.env.LEVEL ?? name).split(",").includes(name));

test("every terror of the night lies in wait somewhere, and says something as it comes", () => {
  const met = new Set(Object.values(LEVELS).flatMap(({ beats }) => beats.flatMap(({ comes = [] }) => comes.map(({ who }) => who))));
  for (const who of NIGHT_TERRORS) {
    expect(met, who).toContain(who);
    expect(FOES[who].says, who).toBeTruthy();
  }
});

describe.each(NAMES)("%s", (name) => {
  const level = LEVELS[name];

  test("its plan holds together", () => {
    const long = lengthOf(level);
    const was = WAS[name];
    expect(long, "about three times as long as it was").toBeGreaterThanOrEqual(was.long * 2.85);
    expect(level.parts.length).toBeGreaterThanOrEqual(9);
    expect(level.parts.length).toBeLessThanOrEqual(name === "shuttered" ? 26 : name === "opera" ? 16 : 14);
    expect(level.parts[0]!.at).toBe(0);
    level.parts.slice(1).forEach(({ at, name: next }, i) => expect(at - level.parts[i]!.at, `the part before ${next}`).toBeLessThanOrEqual(name === "shuttered" ? 150 : 95));
    const gifts = level.parts.slice(1).filter(({ plain }) => !plain).length;
    expect(gifts, "parts that offer a gift").toBeGreaterThanOrEqual(5);
    expect(gifts).toBeLessThanOrEqual(name === "shuttered" ? 11 : 7);
    level.parts.slice(1).forEach(({ at }, i) => expect(at).toBeGreaterThan(level.parts[i]!.at));
    const ids = level.beats.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(level.beats.map(({ idea }) => idea)).size, "no beat repeats another's idea").toBe(ids.length);
    for (const { id, at, after } of level.beats) {
      expect(at !== undefined || after !== undefined, `${id} begins somewhere`).toBe(true);
      if (at !== undefined) expect(at).toBeLessThan(long);
      if (after !== undefined) expect(ids).toContain(after);
    }
    const who = new Set(level.beats.flatMap(({ comes = [] }) => comes.map((one) => one.who)));
    const terrors: readonly string[] = NIGHT_TERRORS;
    const own = [...who].filter((one) => (NEW_FOES as readonly string[]).includes(one) && !terrors.includes(one));
    expect([...who].filter((one) => terrors.includes(one)).length, "terrors of the night among them").toBeGreaterThanOrEqual(name === "shuttered" ? NIGHT_TERRORS.length : 4);
    expect([...who], "its newcomer").toContain(NEWCOMERS[name]);
    expect(level.beats.filter(({ comes = [] }) => comes.some((one) => one.who === NEWCOMERS[name])).length, "met alone, with others, and again").toBeGreaterThanOrEqual(3);
    expect(who.size, "more kinds of nightmares than before").toBeGreaterThanOrEqual(was.kinds + (name === "shuttered" ? 1 : 4));
    if (name === "opera") {
      const earlier = Object.values(LEVELS).filter((other) => other !== level && other.name !== "shuttered");
      expect(long).toBeGreaterThan(Math.max(...earlier.map(lengthOf)));
      const opposition = (plan: typeof level) => plan.beats.reduce((total, beat) => total + (beat.comes ?? []).reduce((sum, one) => sum + FOES[one.who].tune.health, 0), 0);
      // Among the most, not the most of all: more health only makes fights longer. It is the last of the eight by its length.
      expect(opposition(level)).toBeGreaterThan(Math.max(...earlier.map(opposition)) * 0.85);
    }
    expect(own.filter((one) => FOES[one].boss), "and a boss").toHaveLength(1);
  });

  test("its way lies on floors, or over gaps that he leaps", () => {
    const w = createWorld(level);
    w.off.clear();
    const leaps = level.leaps ?? [];
    for (let s = 0; s < lengthOf(level); s += 0.5) {
      const at = pathAt(level, s);
      const over = leaps.some(({ from, to }) => {
        const [dx, dz] = [to.x - from.x, to.z - from.z];
        const long = Math.hypot(dx, dz);
        const on = ((at.x - from.x) * dx + (at.z - from.z) * dz) / long;
        return on > -1.5 && on < long + 1.5 && Math.abs((at.x - from.x) * dz - (at.z - from.z) * dx) / long < 2.5;
      });
      // Where a floor moves, he waits for it: that is left to the machine that plays.
      const moved = level.floors.some((floor) => {
        if (floor.mover === undefined) return false;
        const { x, z } = outOf(poseOf(w, floor.mover), { x: floor.x, y: 0, z: floor.z });
        const wide = floor.shape === "box" ? Math.hypot(floor.hw, floor.hd) : floor.r1;
        // Or it carries him, and then the way goes where it goes.
        return Math.hypot(at.x - x, at.z - z) < wide + 5 || (level.rides?.[floor.mover] ?? []).some((stop) => Math.hypot(at.x - stop.x, at.y - stop.y, at.z - stop.z) < wide);
      });
      if (!over && !moved) expect(footing(w, { ...at, y: at.y + 0.3 }, 0.8), `there is a floor ${s.toFixed(1)} m along the way`).not.toBeNull();
    }
  });

  test("every pilot wins it, and not without a fight", () => {
    for (const [skill, seeds] of RUNS) {
      const { least, most, part } = TRIES[skill];
      const more = name === "shuttered" ? 2 : 1;
      let all = 0;
      for (const seed of seeds) {
        const report = playThrough(level, { skill: SKILLS[skill], seed, upgrades: true, most: WAS[name].most * 2 });
        const tries = Object.values(report.triesByPart);
        console.info(`${name}, ${skill}: ${report.seconds.toFixed(0)} s, parts ${report.parts.map((t) => t.toFixed(0)).join(" ")}, ${report.retries} tries more (${report.triesByPart.join(" ")}), ${report.falls} falls, lost ${report.lostHealth} health, felled ${report.felled}`);
        expect(report.stuck, "it is never stuck").toBeNull();
        expect(report.won).toBe(true);
        expect(report.seconds).toBeGreaterThan(WAS[name].long * 1.7);
        // Whoever is new may take as long as he likes.
        if (skill !== "new") expect(report.seconds).toBeLessThan(WAS[name].most);
        all += report.retries;
        expect(report.retries).toBeLessThanOrEqual(most * more * 2);
        if (ALL) expect(Math.max(...tries), "no part is a wall").toBeLessThanOrEqual(part);
      }
      if (ALL) expect(all / seeds.length, `tries more, ${skill}`).toBeGreaterThanOrEqual(least);
      if (ALL) expect(all / seeds.length, `tries more, ${skill}`).toBeLessThanOrEqual(most * more);
    }
  }, name === "shuttered" ? 1_800_000 : 900_000);
});
