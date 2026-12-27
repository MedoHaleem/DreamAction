import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, type Level, STAND, STEP, type World } from "../world";
import { DOORWAY, type Doorway, guestsOf, letIn, lockOf } from "./doorway";
import { DOORWAY_ACTS } from "./doorway-stance";
import { FOES } from "./index";

type Door = Foe<Doorway>;
const level = (comes: readonly Arrival[], more: Partial<Level> = {}): Level => ({ ...trialOf({ who: "doorway" }), walls: [], ...more, beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }] });
const door = (own: Record<string, unknown> = {}, more: Partial<Arrival> = {}): Arrival => ({ who: "doorway", x: 0, z: 0, heading: Math.PI, own, ...more });
/** He stands five metres before it. */
function meet(comes: readonly Arrival[] = [door()], more: Partial<Level> = {}): { w: World; foe: Door } {
  const w = createWorld(level(comes, more), { seed: 4 });
  Object.assign(w.hero, { x: 0, y: 0, z: -5 });
  advance(w, STAND);
  advance(w, STAND);
  return { w, foe: w.foes.find(({ who }) => who === "doorway") as Door };
}
/** Time goes by, and he comes to no harm. `each` ends it with true. */
function run(w: World, seconds: number, each?: () => boolean | void): boolean {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [0, 1.6, -8] });
    if (each?.()) return true;
  }
  return false;
}
const shoot = (w: World, foe: Foe, weak: boolean, points = 1) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });
const others = (w: World, foe: Foe): Foe[] => w.foes.filter((one) => one !== foe);
const untilStage = (w: World, foe: Door, stage: Doorway["stage"], seconds = 20): boolean => run(w, seconds, () => foe.own.stage === stage);
const untilSomebodyComes = (w: World, foe: Door): boolean => run(w, 20, () => foe.own.through !== null && foe.own.through > 0.4);

describe("letting others in", () => {
  test("it warns for a second and more, and then they come one by one, in the beat of the door and before its sill", () => {
    const { w, foe } = meet();
    expect(untilStage(w, foe, "knock")).toBe(true);
    const from = w.time;
    expect(run(w, 9, () => others(w, foe).length === 1)).toBe(true);
    expect(w.time - from).toBeGreaterThan(DOORWAY_ACTS.knock.lasts + DOORWAY.comes);
    const [one] = others(w, foe) as [Foe];
    expect([one.who, one.beat]).toEqual(["teeth", "trial"]);
    expect(Math.hypot(one.x - foe.x, one.z - foe.z)).toBeLessThan(1.4);
    const came = w.time;
    run(w, 5, () => one.mood !== "rise");
    expect(w.time - came).toBeGreaterThanOrEqual(DOORWAY.finds - 2 * STEP);
  });

  test.each([[{}, 5, 3], [{ brings: 2 }, 2, 3], [{ brings: 4, atOnce: 1 }, 4, 1], [{ brings: 0 }, 0, 3]])("%o: so many in its life and so many at once, and then it comes itself", (own, all, most) => {
    const { w, foe } = meet([door(own)]);
    foe.health = 1e6;
    const known = new Set<number>();
    let [at, since] = [0, 0];
    run(w, 150, () => {
      for (const one of others(w, foe)) if (!known.has(one.id)) {
        known.add(one.id);
        since = w.time;
      }
      at = Math.max(at, others(w, foe).length);
      // One of them falls from time to time.
      if (w.time - since > 9) for (const one of others(w, foe).slice(0, 1)) [since] = [w.time, shoot(w, one, false, 999)];
      return known.size === all && foe.mood === "lunge" && others(w, foe).length === 0;
    });
    expect(known.size).toBe(all);
    expect(at).toBe(Math.min(all, most));
    expect(foe.mood).toBe("lunge");
  });

  test("a guest of another name comes with what it was given, and never a boss", () => {
    const { w, foe } = meet([door({ guest: "sootling" })]);
    expect(run(w, 20, () => others(w, foe).some(({ who }) => who === "sootling"))).toBe(true);
    expect([meet([door({ guest: "sleeper" })]).foe.own.guest, meet([door({ guest: "doorway" })]).foe.own.guest]).toEqual(["teeth", "teeth"]);
  });

  test("when it falls, those that came stay, nobody follows, and the beat is over only without them", () => {
    const { w, foe } = meet();
    run(w, 20, () => others(w, foe).length === 1 && foe.own.through !== null);
    shoot(w, foe, false, 9999);
    run(w, 8);
    expect(w.foes.map(({ who }) => who)).toEqual(["teeth"]);
    expect(w.beats.trial!.done).toBeNull();
    shoot(w, w.foes[0]!, false, 999);
    run(w, 0.1);
    expect(w.beats.trial!.done).not.toBeNull();
  });
});

describe("what one does about it", () => {
  test("a shot at the lock slams it: whoever was halfway through is lost, and it stands dazed", () => {
    const { w, foe } = meet();
    untilSomebodyComes(w, foe);
    shoot(w, foe, false);
    run(w, 0.05);
    expect(foe.own.stage).toBe("open");
    shoot(w, foe, true);
    run(w, 0.05);
    expect([foe.own.stage, foe.own.brings]).toEqual(["slammed", DOORWAY.brings - 1]);
    const before = foe.health;
    shoot(w, foe, false, 10);
    expect(before - foe.health).toBe(10 * DOORWAY.dazed);
    run(w, 2);
    expect(others(w, foe)).toHaveLength(0);
    expect(run(w, 20, () => foe.own.stage === "open")).toBe(true);
  });

  test("shots do little to it while it is shut, and all they can once it is open or empty", () => {
    const costs = (own: Record<string, unknown>, stage: Doorway["stage"]): number => {
      const { w, foe } = meet([door(own)]);
      if (stage) untilStage(w, foe, stage);
      else run(w, 2);
      const before = foe.health;
      shoot(w, foe, false, 10);
      return before - foe.health;
    };
    expect([costs({}, "knock"), costs({}, "open"), costs({ brings: 0 }, null)]).toEqual([10 * DOORWAY.shut, 10, 10]);
  });

  test("somebody who fights it as people do sees it open", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = createWorld(trialOf({ who: "doorway" }), { seed });
      const pilot = createPilot(w, SKILLS.good, seed);
      let opened = false;
      while (w.won === null && w.time < 120) {
        w.hero.health = 100;
        advance(w, steer(w, pilot));
        opened ||= w.foes.some((foe) => foe.who === "doorway" && (foe as Door).own.stage === "open");
      }
      expect(opened, `seed ${seed}`).toBe(true);
    }
  });

  test("whoever shuts it every time is done with it", () => {
    const { w, foe } = meet();
    foe.health = 1e6;
    run(w, 90, () => {
      if (foe.own.through !== null && foe.own.through > 0.3) shoot(w, foe, true);
      expect(others(w, foe)).toHaveLength(0);
      return foe.own.brings === 0;
    });
    expect(foe.own.brings).toBe(0);
    expect(run(w, 20, () => foe.mood === "lunge")).toBe(true);
  });

  test("he can hit the lock from before it, open and shut, and not through it from behind", () => {
    for (const stage of ["knock", "open"] as const) {
      const { w, foe } = meet();
      untilStage(w, foe, stage);
      if (stage === "open") run(w, 0.9);
      const weak = (): boolean => FOES.doorway.volumes!(foe, w).some((ball) => ball.weak);
      for (const [x, z, seen] of [[0, -5, true], [2.5, -4, true], [-2.5, -4, true], [0, 4, false]] as const) {
        Object.assign(w.hero, { x, z });
        expect(weak(), `${stage} from ${x}, ${z}`).toBe(seen);
      }
      expect(lockOf(foe, w).y).toBeGreaterThan(0.6);
    }
  });

  test("nobody comes while he is behind it, and there it cannot reach him", () => {
    const { w, foe } = meet();
    untilStage(w, foe, "open");
    Object.assign(w.hero, { x: 0, z: 1.2 });
    const lost = w.lostHealth;
    run(w, 6, () => foe.own.stage !== "open");
    expect(others(w, foe)).toHaveLength(0);
    expect(w.lostHealth).toBe(lost);
  });

  test("it shoves whoever stands before it, and nobody else", () => {
    const { w, foe } = meet([door({ brings: 0 })]);
    Object.assign(w.hero, { x: 0, z: -1.4 });
    expect(run(w, 12, () => foe.mood === "lunge" && foe.struck)).toBe(true);
    expect(w.lostHealth).toBe(FOES.doorway.tune.damage);
    run(w, 6, () => foe.mood === "windup" && foe.t > 0.9);
    const lost = w.lostHealth;
    Object.assign(w.hero, { x: foe.x - Math.sin(foe.heading) * 1.2, z: foe.z - Math.cos(foe.heading) * 1.2 });
    run(w, 1);
    expect(w.lostHealth).toBe(lost);
  });
});

describe("where it stands", () => {
  test("nobody comes out into a wall or over an edge", () => {
    const wall: Level["walls"] = [{ shape: "box", x: 0, z: -1.5, hw: 3, hd: 0.2, low: 0, high: 0.8 }];
    const ledge: Level["floors"] = [{ shape: "box", x: 0, z: 0.6, hw: 3, hd: 1.4, y: 0 }, { shape: "box", x: 0, z: -6, hw: 3, hd: 2, y: 0 }];
    for (const more of [{ walls: wall }, { floors: ledge }]) {
      const { w, foe } = meet([door({ stays: true })], more);
      run(w, 25);
      expect(others(w, foe)).toHaveLength(0);
    }
  });

  test("in a corridor all of them come out onto its floor", () => {
    const floors: Level["floors"] = [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 12, y: 0 }];
    const { w, foe } = meet([door()], { floors });
    foe.health = 1e6;
    const known = new Set<number>();
    run(w, 60, () => {
      for (const one of others(w, foe)) {
        known.add(one.id);
        expect(Math.abs(one.x)).toBeLessThanOrEqual(1.75);
        expect(one.y).toBeCloseTo(0);
        if (one.mood !== "rise") shoot(w, one, false, 99);
      }
      return known.size === 5;
    });
    expect(known.size).toBe(5);
  });

  test("it backs up to a wall before it knocks", () => {
    const { w, foe } = meet([door()], { walls: [{ shape: "box", x: 0, z: 2, hw: 4, hd: 0.2, low: 0, high: 3 }] });
    untilStage(w, foe, "knock");
    expect(1.8 - foe.z).toBeLessThan(0.75);
  });

  test("one that sleeps is a door until he comes near or shoots it; one that stays never leaves its place", () => {
    const { w, foe } = meet([door({ sleeps: 3 })]);
    run(w, 6);
    expect(FOES.doorway.doing(foe, w).act).toBe("waits");
    expect(foe.own.hides).toBe(true);
    shoot(w, foe, false);
    expect(run(w, 9, () => (foe.own.stage as string) === "knock")).toBe(true);
    const kept = meet([door({ stays: true })]);
    let opened = 0;
    run(kept.w, 40, () => {
      expect(Math.hypot(kept.foe.x, kept.foe.z)).toBeLessThan(0.3);
      expect(kept.foe.heading).toBeCloseTo(Math.PI);
      opened = Math.max(opened, kept.foe.own.opened);
    });
    expect(opened).toBeGreaterThan(0);
  });

  test("one that waits opens when the level says so, and those that take turns never stand open together", () => {
    const { w, foe } = meet([door({ waits: true })]);
    run(w, 10);
    expect(foe.own.opened).toBe(-1);
    letIn(foe);
    expect(untilStage(w, foe, "open", 9)).toBe(true);
    const own = { turns: true, stays: true, brings: 2 };
    const ring = meet([door(own), door(own, { x: 3 }), door(own, { x: -3 })]);
    const doors = ring.w.foes as Door[];
    const opened: number[] = [];
    run(ring.w, 60, () => {
      const open = doors.filter((one) => one.who === "doorway" && one.own.stage === "open");
      expect(open.length).toBeLessThan(2);
      if (open[0] && opened.at(-1) !== open[0].id) opened.push(open[0].id);
      for (const one of ring.w.foes) if (one.who === "teeth") shoot(ring.w, one, false, 99);
    });
    expect(new Set(opened.slice(0, 3)).size).toBe(3);
  });
});

test("a fight with it ends, and it never stays in one act", () => {
  for (const seed of [1, 2, 3, 4]) {
    const w = createWorld(level([door({}, { z: 3 }), { who: "intruder", x: 3, z: 4 }], { floors: seed % 2 ? trialOf({ who: "doorway" }).floors : [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, y: 0 }] }), { seed });
    const pilot = createPilot(w, SKILLS.fair, seed);
    let [same, longest, last] = [0, 0, ""];
    while (w.won === null && w.time < 200) {
      w.hero.health = 100;
      advance(w, steer(w, pilot));
      const foe = w.foes.find(({ who }) => who === "doorway");
      if (!foe) continue;
      const { act } = FOES.doorway.doing(foe, w);
      same = act === last ? same + STEP : 0;
      last = act;
      longest = Math.max(longest, same);
    }
    expect(w.won, `seed ${seed}`).not.toBeNull();
    expect(longest).toBeLessThan(10);
  }
  // Left alone it goes through all it can do.
  const { w, foe } = meet();
  const acts = new Set<string>();
  foe.health = 1e6;
  run(w, 90, () => {
    acts.add(FOES.doorway.doing(foe, w).act);
    for (const { id } of guestsOf(w, foe)) shoot(w, w.foes.find((one) => one.id === id)!, false, 99);
  });
  expect([...acts]).toEqual(expect.arrayContaining(["idle", "stalk", "knock", "open", "shut", "windup", "shove", "rest"]));
});
