import { describe, expect, test } from "vitest";
import { footing, outOf, poseOf } from "./ground";
import { LEVELS } from "./index";
import { playThrough, SKILLS } from "./pilot";
import { createWorld } from "./play";
import { LEVEL_NAMES, lengthOf, NEW_FOES, NIGHT_TERRORS, pathAt } from "./world";
import { FOES } from "./foes";

/** What every level must keep to. LEVEL=<name> tests one alone. */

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
    expect(level.parts).toHaveLength(6);
    expect(level.parts[0]!.at).toBe(0);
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
    expect([...who].filter((one) => terrors.includes(one)).length, "terrors of the night among them").toBeGreaterThanOrEqual(2);
    expect(own.filter((one) => !FOES[one].boss), "nightmares of its own").toHaveLength(name === "opera" ? 6 : name === "shuttered" ? 0 : 2);
    if (name === "opera") {
      const earlier = Object.values(LEVELS).filter((other) => other !== level);
      expect(long).toBeGreaterThan(Math.max(...earlier.map(lengthOf)));
      const opposition = (plan: typeof level) => plan.beats.reduce((total, beat) => total + (beat.comes ?? []).reduce((sum, one) => sum + FOES[one.who].tune.health, 0), 0);
      expect(opposition(level)).toBeGreaterThan(Math.max(...earlier.map(opposition)));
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

  test(name === "opera" ? "both pilots can finish the extended finale beyond the five-minute nights" : "both pilots win in three to five minutes", () => {
    for (const [skill, seeds] of [["fair", [1, 2]], ["good", [3]]] as const) {
      for (const seed of seeds) {
        const report = playThrough(level, { skill: SKILLS[skill], seed });
        console.info(`${name}, ${skill}: ${report.seconds.toFixed(0)} s, parts ${report.parts.map((t) => t.toFixed(0)).join(" ")}, ${report.retries} tries more, ${report.falls} falls, lost ${report.lostHealth} health, felled ${report.felled}`);
        expect(report.stuck, "it is never stuck").toBeNull();
        expect(report.won).toBe(true);
        expect(report.seconds).toBeGreaterThan(name === "opera" ? 300 : 165);
        expect(report.seconds).toBeLessThan(name === "opera" ? 720 : 300);
      }
    }
  }, 60_000);
});
