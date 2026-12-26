import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DIVE, DIVE_BAR, diveOn, dives, HERO, type Hero, loads, type Orders, runs, STEP, takes, trigger } from "./banisher";
import { createFight } from "./fight";
import { SWITCH, WEAPONS } from "./weapons";

const hero = (own: Partial<Hero> = {}): Hero => Object.assign(createFight().hero, own);
const orders = (own: Partial<Orders> = {}): Orders => ({ ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, -3], aim: false, fire: false, dodge: false, reload: false, ...own });
const GUN = WEAPONS.lamplighter;

describe("on his feet he", () => {
  it.each([["runs", {}, HERO.run], ["sprints", { sprinting: true }, HERO.sprint], ["aims", { aiming: true }, HERO.aimed]] as const)("%s at his own speed, also aslant", (_, own, speed) => {
    const him = hero(own);
    for (let i = 0; i < 60; i++) runs(him, orders({ ahead: 1, right: 1 }));
    expect(Math.hypot(him.vx, him.vz)).toBeCloseTo(speed, 2);
  });
  it("is slowed, held, and hardly turned in the air", () => {
    const [slow, held, aired, runner] = [hero(), hero(), hero(), hero()];
    for (let i = 0; i < 60; i++) {
      runs(slow, orders({ ahead: 1 }), 0.5);
      runs(held, orders({ ahead: 1 }), 0);
    }
    for (let i = 0; i < 6; i++) {
      runs(aired, orders({ ahead: 1 }), 1, true);
      runs(runner, orders({ ahead: 1 }));
    }
    expect(slow.vz).toBeCloseTo(HERO.run / 2, 2);
    expect(held.vz).toBe(0);
    expect(aired.vz).toBeLessThan(runner.vz / 2);
  });
});

describe("a dive", () => {
  it("begins once, lands once, and has to be waited for", () => {
    const him = hero({ reloading: 1 });
    expect(dives(him, orders())).toBeNull();
    const dive = dives(him, orders({ dodge: true, right: 1 }))!;
    expect([dive.step, him.step, him.reloading]).toEqual(["right", "right", 0]);
    expect(dives(him, orders({ dodge: true }))).toBeNull();
    let [lands, high, t] = [0, 0, 0];
    while (him.diving) {
      if (diveOn(him, him.diving)) lands++;
      high = Math.max(high, dive.y);
      t += STEP;
    }
    expect([lands, him.dodging, him.dodgeWait]).toEqual([1, null, DIVE.wait]);
    expect(high).toBeCloseTo(DIVE.height, 2);
    expect(t).toBeCloseTo(DIVE.total, 1);
    expect(him.diveBar).toBeCloseTo(DIVE_BAR.max - DIVE_BAR.cost, 5);
    expect(dives(him, orders({ dodge: true }))).toBeNull();
  });
  it("does not land where the floor has ended", () => {
    const him = hero();
    dives(him, orders({ dodge: true }));
    let lands = 0;
    while (him.diving) if (diveOn(him, him.diving, false)) lands++;
    expect(lands).toBe(0);
  });
});

describe("his weapon", () => {
  it("fires while it has shots, and is loaded by itself after the last", () => {
    const him = hero({ shots: 1 });
    expect(trigger(him, orders({ fire: true }), GUN)).toEqual({ loads: false, fires: true });
    expect(trigger(him, orders({ fire: true }), GUN)).toEqual({ loads: true, fires: false });
    expect(trigger(him, orders({ fire: true }), GUN)).toEqual({ loads: false, fires: false });
    let steps = 1;
    while (!loads(him, GUN)) steps++;
    expect(steps * STEP).toBeCloseTo(GUN.reload, 1);
    expect(him.shots).toBe(GUN.shots);
    expect(loads(him, GUN)).toBe(false);
  });
  it("is not loaded in a dive, nor when it is full", () => {
    const him = hero({ shots: 0 });
    dives(him, orders({ dodge: true }));
    expect(trigger(him, orders({ fire: true, reload: true }), GUN)).toEqual({ loads: false, fires: false });
    expect(trigger(hero({ shots: GUN.shots }), orders({ reload: true }), GUN)).toEqual({ loads: false, fires: false });
  });
  it("keeps its shots while he holds another", () => {
    const him = hero({ shots: 2, reloading: 1 });
    expect([takes(him, "lamplighter"), takes(him, null)]).toEqual([false, false]);
    expect(takes(him, "toy")).toBe(true);
    expect([him.weapon, him.reloading, him.drawing]).toEqual(["toy", 0, SWITCH]);
    expect(trigger(him, orders({ fire: true }), WEAPONS.toy).fires).toBe(false);
    takes(him, "lamplighter");
    expect(him.shots).toBe(2);
  });
});

/** What both fights share must not know the arena's own, or a level would carry a second fight with it. */
it("knows nothing of the fight he is in, and neither does what the levels take from the arena", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const files = (dir: string): string[] => readdirSync(root + dir, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts")).map((name) => `${dir}/${name.replaceAll("\\", "/")}`);
  const shared = ["banisher", "cards", "kinds", "place", "marionette-acts", "weapons", "upgrades", "shape", "shapes", "waves"].map((name) => `src/arena/${name}.ts`);
  const knows = [...shared, ...files("src/levels"), ...files("scripts/levels")].filter((file) => {
    const from = file.startsWith("src/arena/") ? /^import \{[^}]*\} from "\.\/(fight|spells|marionette)"/m : /^import \{[^}]*\} from "[./]*(src\/)?arena\/(fight|spells|marionette)"/m;
    return from.test(readFileSync(root + file, "utf8"));
  });
  expect(knows).toEqual([]);
});
