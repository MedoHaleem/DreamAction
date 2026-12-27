import { describe, expect, test } from "vitest";
import { deal, fell } from "../blows";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, type Level, moodOf, STAND, STEP, type World } from "../world";
import { FOES } from "./index";
import { callOf, helped, hurries, SANDGLASS, type Sandglass } from "./sandglass";

const FAR = { x: 0, y: 0, z: -9 };
const level = (comes: readonly Arrival[], floors?: Level["floors"]): Level => ({
  ...trialOf({ who: "sandglass" }), walls: [], ...(floors && { floors }), beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }],
});
/** All of them stand there and have risen; he is far off and nothing hurts him. */
function meet(comes: readonly Arrival[], floors?: Level["floors"]): { w: World; glass: Foe<Sandglass>; others: Foe[] } {
  const w = createWorld(level(comes, floors), { seed: 4 });
  Object.assign(w.hero, FAR);
  run(w, 0.1);
  const glass = w.foes.find(({ who }) => who === "sandglass") as Foe<Sandglass>;
  for (const foe of w.foes) if (foe.mood === "rise") moodOf(foe, "chase");
  return { w, glass, others: w.foes.filter((foe) => foe !== glass) };
}
function run(w: World, seconds: number, each?: () => boolean | void): void {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [0, 1.6, -12] });
    if (each?.()) return;
  }
}
const shoot = (w: World, foe: Foe, weak: boolean, points = 1) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });
const glass = (own: Record<string, unknown> = {}): Arrival => ({ who: "sandglass", x: 0, z: 6, own });
const man: Arrival = { who: "intruder", x: 2, z: 4 };
/** Until it stands on its hands. */
const untilItCalls = (w: World, foe: Foe<Sandglass>): void => run(w, 20, () => callOf(foe) !== null && callOf(foe)! > 0.1);

describe("while its sand runs", () => {
  test("whoever is near it walks quicker, by no more than three tenths, and nobody else does", () => {
    const walked = (own: Arrival[]): number => {
      const { w, others } = meet([{ who: "pursuer", x: 0, z: 9 }, ...own]);
      const from = others[0]!.z;
      run(w, 1.2);
      return from - others[0]!.z;
    };
    const alone = walked([]);
    const lent = walked([{ ...glass(), x: 4 }]);
    expect(alone).toBeGreaterThan(1);
    expect(lent / alone).toBeGreaterThan(1.15);
    expect(lent / alone).toBeLessThanOrEqual(1.3 + 1e-6);
    // Two of them lend no more than one.
    expect(walked([{ ...glass(), x: 4 }, { ...glass(), x: -4 }]) / alone).toBeLessThan(1.32);
  });

  test("a warning lasts as long as ever, and a rest a little less", () => {
    const { w, others: [other] } = meet([man, glass()]);
    const { windup, rest } = FOES.intruder.tune;
    Object.assign(other!, { x: 0, z: -7 });
    Object.assign(w.foes.find(({ who }) => who === "sandglass")!, { x: 0, z: -4 });
    moodOf(other!, "windup");
    let [warned, rested] = [0, 0];
    run(w, 6, () => {
      if (other!.mood === "windup") warned += STEP;
      if (other!.mood === "rest") rested += STEP;
      return rested > 0 && other!.mood !== "rest";
    });
    expect(warned).toBeGreaterThan(windup - 0.03);
    expect(rested).toBeGreaterThan(rest / 1.3 - 0.05);
    expect(rested).toBeLessThan(rest * 0.85);
  });

  test("a hit in the glass stops it for a while, one on the brass does not", () => {
    const { w, glass: foe } = meet([man, glass()]);
    expect(helped(w, foe)).toHaveLength(1);
    shoot(w, foe, false);
    expect(hurries(foe)).toBe(true);
    shoot(w, foe, true);
    expect(helped(w, foe)).toHaveLength(0);
    run(w, SANDGLASS.jams - 0.2);
    expect(hurries(foe)).toBe(false);
    run(w, 0.4);
    expect(hurries(foe)).toBe(true);
  });
});

describe("as it turns itself over", () => {
  const falls = (own: Record<string, unknown> = { sand: 0.1 }) => {
    const all = meet([man, glass(own)]);
    deal(all.w, all.others[0]!, "shot", { points: 999 });
    expect(all.w.foes).toHaveLength(1);
    return all;
  };

  test("one that fell near it gets up with half its health, after two seconds at least, and never a second time", () => {
    const { w, glass: foe } = falls();
    let calls = 0;
    run(w, 20, () => {
      if (callOf(foe) !== null) calls += STEP;
      return w.foes.length > 1;
    });
    expect(calls).toBeGreaterThan(2);
    const back = w.foes.find((one) => one !== foe)!;
    expect([back.who, back.beat, back.mood]).toEqual(["intruder", "trial", "rise"]);
    expect(back.health).toBe(FOES.intruder.tune.health / 2);
    deal(w, back, "shot", { points: 999 });
    let most = 0;
    run(w, 30, () => void (most = Math.max(most, w.foes.length)));
    expect(most).toBe(1);
  });

  test("a hit in its glass topples it, and nobody comes; it gets up again and runs on", () => {
    const { w, glass: foe } = falls();
    untilItCalls(w, foe);
    shoot(w, foe, false);
    run(w, 0.2);
    expect(callOf(foe)).toBeGreaterThan(0.1);
    shoot(w, foe, true);
    run(w, 0.1);
    expect(FOES.sandglass.doing(foe, w).act).toBe("topple");
    run(w, SANDGLASS.topples - 0.3);
    expect(FOES.sandglass.doing(foe, w).act).toBe("topple");
    run(w, 30, () => w.foes.length > 1);
    expect(w.foes).toHaveLength(1);
  });

  test("it calls one at a time, and neither a boss, a champion, another of its kind, nor whoever only went away", () => {
    const { w, glass: foe, others } = meet([man, { ...man, x: -2 }, { ...man, x: 3 }, { ...glass(), x: 3 }, { who: "teeth", x: 1, z: 7 }, glass({ sand: 0.1 })]);
    // The first of the two that it finds is the one under test.
    const [a, b, champion, gone] = others as [Foe, Foe, Foe, Foe];
    champion.guard = 0.5;
    fell(w, gone, false, "away");
    for (const one of others) if (one.who === "sandglass" || one === champion || one === a || one === b) deal(w, one, "shot", { points: 9999 });
    foe.own.sand = 0.05;
    let [most, count] = [0, 0];
    const known = new Set<number>([foe.id]);
    run(w, 40, () => {
      for (const one of w.foes) if (!known.has(one.id)) {
        known.add(one.id);
        count++;
        expect(one.who).toBe("intruder");
      }
      most = Math.max(most, w.foes.length);
    });
    expect(count).toBe(1);
    expect(most).toBe(2);
  });

  test("nobody gets up where the floor is gone, nor when it is told to call nobody", () => {
    const floors: Level["floors"] = [{ shape: "box", x: 0, z: 0, hw: 14, hd: 14, y: 0, id: "all" }];
    const { w, glass: foe, others } = meet([man, glass({ sand: 0.05 })], [...floors, { shape: "box", x: 0, z: 6, hw: 1, hd: 1, y: 0 }, { shape: "box", x: 0, z: -9, hw: 2, hd: 2, y: 0 }]);
    deal(w, others[0]!, "shot", { points: 999 });
    untilItCalls(w, foe);
    w.off.add("all");
    run(w, 5);
    expect(w.foes.filter((one) => one !== foe)).toHaveLength(0);
    const quiet = falls({ sand: 0.05, raises: false });
    run(quiet.w, 20);
    expect(quiet.w.foes).toHaveLength(1);
  });
});

describe("a fight with it", () => {
  test("ends, whoever is felled first, and alone it comes and strikes", () => {
    for (const seed of [1, 2, 3, 4]) {
      const w = createWorld(level([man, { who: "teeth", x: -2, z: 5 }, { who: "pursuer", x: 0, z: 8 }, glass()]), { seed });
      const pilot = createPilot(w, SKILLS.good, seed);
      while (w.won === null && w.time < 200) {
        w.hero.health = 100;
        advance(w, steer(w, pilot));
      }
      expect(w.won, `seed ${seed}`).not.toBeNull();
    }
  });

  test("it strikes whoever stands still, and never stays in one mood", () => {
    const { w, glass: foe } = meet([glass()]);
    const { lostHealth } = w;
    let [same, longest, last] = [0, 0, ""];
    const acts = new Set<string>();
    run(w, 45, () => {
      const { act } = FOES.sandglass.doing(foe, w);
      acts.add(act);
      same = act === last ? same + STEP : 0;
      last = act;
      longest = Math.max(longest, same);
    });
    expect(w.lostHealth).toBeGreaterThan(lostHealth);
    expect([...acts]).toEqual(expect.arrayContaining(["windup", "strike", "rest", "turn", "stalk"]));
    expect(longest).toBeLessThan(9);
  });

  test("in a corridor it keeps behind the others, and where it stays it stays", () => {
    const floors: Level["floors"] = [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 12, y: 0 }];
    const { w, glass: foe } = meet([{ ...man, x: 0 }, glass()], floors);
    w.foes[0]!.health = 1e5;
    run(w, 12, () => void expect(Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z)).toBeGreaterThan(3));
    const kept = meet([glass({ stays: true })]);
    run(kept.w, 25, () => void expect(Math.hypot(kept.glass.x, kept.glass.z - 6)).toBeLessThan(1.5));
  });
});
