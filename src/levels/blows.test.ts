import { describe, expect, test } from "vitest";
import { WEAPON_NAMES } from "../arena/weapons";
import { barOf, isBetween, tuneOf } from "./bars";
import { type BlowName, BLOWS, deal } from "./blows";
import { FOES } from "./foes";
import { bring, createWorld } from "./play";
import { trialOf } from "./trial";
import { type Foe, type FoeName, type Level, moodOf, type World } from "./world";

/** Every kind of blow against every kind of nightmare. What a blow does is one table, and here it is read back from the outside. */

const NAMES = Object.keys(BLOWS) as BlowName[];
const CARDS: BlowName[] = ["stand", "slam", "lightning", "shock", "pulse", "nova"];

/** One nightmare alone in a room, coming on. */
function meet(who: FoeName): { w: World; foe: Foe } {
  const level: Level = { ...trialOf({ who }), beats: [{ id: "none", part: 0, at: 99, idea: "" }] };
  const w = createWorld(level);
  const foe = bring(w, { who, x: 0, z: 0, heading: Math.PI }, "none");
  moodOf(foe, "chase");
  return { w, foe };
}
/** The answer to one blow of kind `name`, and what is left of whom it met. */
const after = (who: FoeName, name: BlowName, hit: Partial<Parameters<typeof deal>[3]> = {}, set: Partial<Foe> = {}) => {
  const { w, foe } = meet(who);
  Object.assign(foe, set);
  const before = foe.health;
  const { points, ended } = deal(w, foe, name, { points: 5, way: [0, 0, 1], push: 1, ...hit });
  return { w, foe, points, ended, lost: before - foe.health };
};

describe("a blow", () => {
  test("costs what it says it cost, whoever deals it", () => {
    for (const name of NAMES) for (const who of ["intruder", "pursuer", "stoker"] as const) {
      const { points, lost, ended } = after(who, name);
      expect(points, `${name} at the ${who}`).toBeGreaterThan(0);
      expect([lost, ended], `${name} at the ${who}`).toEqual([points, false]);
    }
  });

  test("throws what is light, moves what is heavy a little, and no boss at all", () => {
    for (const name of NAMES) {
      const { push, heavy = 1 } = BLOWS[name] as { push: string; heavy?: number };
      const kick = (who: FoeName): number => (push === "kick" ? FOES[who].tune.kick : 1);
      expect(after("intruder", name).foe.kz, name).toBeCloseTo(kick("intruder"));
      expect(FOES.pursuer.tune.heavy).toBe(true);
      expect(after("pursuer", name).foe.kz, name).toBeCloseTo(kick("pursuer") * heavy);
      expect(after("stoker", name).foe.kz, name).toBe(0);
    }
  });

  test("is a push along the ground, however steeply it comes", () => {
    const { foe } = after("intruder", "shot", { way: [0, -0.8, 0.6] });
    expect(foe.kz).toBeCloseTo(FOES.intruder.tune.kick);
  });

  test("makes it reel as its row says", () => {
    const mood = (who: FoeName, name: BlowName, was: Foe["mood"], hit = {}): string => after(who, name, hit, { mood: was }).foe.mood;
    const always = NAMES.filter((name) => BLOWS[name].reels === "always");
    expect(always).toEqual(["stand", "slam", "lightning", "shock", "nova", "mass"]);
    for (const name of always) expect([mood("intruder", name, "lunge"), mood("pursuer", name, "chase")], name).toEqual(["stagger", "stagger"]);
    expect([mood("intruder", "pulse", "lunge"), mood("pursuer", "pulse", "chase")]).toEqual(["stagger", "chase"]);
    expect([mood("intruder", "burst", "windup"), mood("intruder", "burst", "lunge"), mood("pursuer", "burst", "chase")]).toEqual(["stagger", "lunge", "chase"]);
    expect([mood("intruder", "shot", "chase"), mood("intruder", "shot", "windup"), mood("intruder", "shot", "windup", { weak: true }), mood("intruder", "shot", "windup", { breaks: true })]).toEqual(["flinch", "windup", "stagger", "stagger"]);
    for (const name of ["pull", "hug", "scald"] as const) expect(mood("intruder", name, "chase"), name).toBe("chase");
  });

  test("of a card gets through to a boss by half at least, and does not ask for a guard", () => {
    for (const name of CARDS) {
      const worth = 10 * ((BLOWS[name] as { boss?: number }).boss ?? 1);
      expect(after("stoker", name, { points: 10 }).points, name).toBeGreaterThanOrEqual(worth / 2);
      expect(after("intruder", name, {}, { guard: 0.5 }).points, name).toBe(5);
    }
    for (const name of ["shot", "burst", "trap"] as const) expect(after("intruder", name, {}, { guard: 0.5 }).points, name).toBe(2.5);
  });

  test("of a trap is the same whatever weapon he holds", () => {
    const all = WEAPON_NAMES.map((weapon) => {
      const { w, foe } = meet("intruder");
      w.hero.weapon = weapon;
      deal(w, foe, "trap", { points: 30, way: [1, 0, 0], push: 1 });
      return [foe.health, foe.kx, foe.kz, foe.mood];
    });
    for (const one of all) expect(one).toEqual(all[0]);
  });

  test("that is the last one fells it by its own name, and only his own fill the bar for his dives", () => {
    for (const name of NAMES) {
      const { w, foe } = meet("intruder");
      w.hero.diveBar = 0;
      w.events.length = 0;
      expect(deal(w, foe, name, { points: 9999 }).ended, name).toBe(true);
      expect(w.foes, name).toHaveLength(0);
      const { fells } = BLOWS[name];
      expect(w.events.filter(({ kind }) => kind === "fall")).toMatchObject([{ by: fells }]);
      expect(w.hero.diveBar > 0, name).toBe(fells !== "away");
    }
  });

  test("breaks the first bar of a boss that has two, and does nothing to it until it stands again", () => {
    const twice = (Object.keys(FOES) as FoeName[]).filter((who) => FOES[who].boss?.bars?.[1]);
    expect(twice.length).toBeGreaterThan(0);
    for (const who of twice) for (const name of NAMES) {
      const { w, foe } = meet(who);
      foe.health = 1;
      // Some take nothing from some blows; what matters is that none of them fells it.
      deal(w, foe, name, { points: 9999 });
      expect(w.foes, `${name} at the ${who}`).toHaveLength(1);
      if (!isBetween(foe)) continue;
      expect(deal(w, foe, name, { points: 9999 }), `${name} at the ${who}`).toEqual({ points: 0, ended: false });
      expect([w.foes.length, foe.health]).toEqual([1, 1]);
      expect(barOf(foe).health).toBe(tuneOf(foe).health);
    }
  });
});
