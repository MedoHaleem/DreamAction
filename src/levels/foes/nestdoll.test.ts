import { describe, expect, test } from "vitest";
import { deal, fell } from "../blows";
import { type Floor, footing, pushOut, type Wall } from "../ground";
import { weakOf } from "../hits";
import { advance, bring, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Foe, type Level, moodOf, type Orders, STAND, STEP, type World } from "../world";
import { type Nested, NESTDOLL, nestdoll, SIZES, sizeOf } from "./nestdoll";
import { BEATS, DOLL, footOf, placed, stanceOf } from "./nestdoll-stance";

type Doll = Foe<Nested>;
const world = (more: Partial<Level> = {}): World => {
  const w = createWorld({ ...trialOf({ who: "nestdoll" }), ...more });
  w.beats.trial!.queue.length = 0;
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  return w;
};
const put = (w: World, x: number, z: number, own: Record<string, unknown> = {}): Doll => {
  const foe = bring(w, { who: "nestdoll", x, z, own }, "trial") as Doll;
  moodOf(foe, "chase");
  foe.own.age = 9;
  return foe;
};
const dolls = (w: World): Doll[] => w.foes as Doll[];
const run = (w: World, seconds: number, each?: () => void, orders: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [0, 1.6, -3], ...orders });
    each?.();
  }
};
const shoot = (w: World, foe: Foe, points: number, weak = false) => deal(w, foe, "shot", { points, way: [0, 0, 1], push: 1, weak });

describe("one in the other", () => {
  test("shot down, it lets out two smaller ones that are wide awake, and these two again; the beat waits for all of them", () => {
    const w = world();
    const large = put(w, 0, 6);
    shoot(w, large, 77);
    expect(dolls(w)).toEqual([large]);
    shoot(w, large, 10);
    expect(dolls(w).map(({ own }) => own.size)).toEqual([1, 1]);
    run(w, BEATS.out.lasts + 0.1);
    expect(dolls(w).every(({ own }) => own.dazed === null && own.out === null)).toBe(true);
    for (const foe of [...dolls(w)]) shoot(w, foe, 40);
    expect(dolls(w).map(({ own }) => own.size)).toEqual([2, 2, 2, 2]);
    expect(w.beats.trial!.done).toBeNull();
    run(w, 0.5);
    expect(w.beats.trial!.done).toBeNull();
    for (const foe of [...dolls(w)]) shoot(w, foe, 20);
    expect(dolls(w)).toEqual([]);
    run(w, 0.1);
    expect(w.beats.trial!.done).not.toBeNull();
  });

  test("a hit in the knob opens it at once, and what comes out lies dazed", () => {
    const w = world();
    const large = put(w, 0, 6);
    shoot(w, large, 20, true);
    run(w, STEP);
    expect(dolls(w).map(({ own }) => own.size)).toEqual([1, 1]);
    run(w, 1);
    expect(dolls(w).map((foe) => nestdoll.doing(foe, w).act)).toEqual(["dazed", "dazed"]);
    run(w, 1.6);
    expect(dolls(w).every(({ mood }) => mood !== "stagger")).toBe(true);
  });

  test("whatever comes out does nothing for its first moments, even when he stands beside it", () => {
    const w = world();
    const large = put(w, 0, 1.6);
    shoot(w, large, 100);
    run(w, NESTDOLL.grace - 0.05, () => expect(dolls(w).some(({ mood }) => mood === "windup" || mood === "lunge")).toBe(false));
    expect(w.lostHealth).toBe(0);
  });

  test("is worth about one and a half strong nightmares, and a small one falls to one good shot or two poor ones", () => {
    const [large, middle, small] = SIZES.map(({ health }) => health) as [number, number, number];
    const family = large + 2 * middle + 4 * small;
    expect(family).toBeGreaterThan(170);
    expect(family).toBeLessThan(215);
    expect(small).toBeLessThanOrEqual(20);
    const w = world();
    const foe = put(w, 0, 6, { size: "small" });
    shoot(w, foe, 4, true);
    expect(dolls(w)).toEqual([]);
  });

  test("takes its insides with it where nobody opened it", () => {
    const w = world();
    fell(w, put(w, 0, 6), false, "away");
    expect(dolls(w)).toEqual([]);
  });

  test("a level may bring it smaller, with less inside, or as a toy that waits", () => {
    const w = world();
    expect(put(w, 0, 9, { size: "middle" }).own).toMatchObject({ size: 1, inside: 1 });
    expect(put(w, 0, 9, { size: "small", inside: 2 }).own).toMatchObject({ size: 2, inside: 0 });
    w.foes.length = 0;
    const hollow = put(w, 0, 6, { inside: 0 });
    shoot(w, hollow, 20, true);
    run(w, STEP);
    expect(dolls(w)).toEqual([hollow]);
    shoot(w, hollow, 100);
    expect(dolls(w)).toEqual([]);
    const toy = bring(w, { who: "nestdoll", x: 0, z: 9, own: { stands: true } }, "trial") as Doll;
    run(w, 12);
    expect([toy.x, toy.z, toy.own.stands]).toEqual([0, 9, true]);
    Object.assign(w.hero, { z: 4 });
    run(w, 0.2);
    expect(toy.own.stands).toBe(false);
  });
});

describe("where they come out", () => {
  const floors: Floor[] = [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 12, y: 0 }];
  const sides: Wall[] = [-1, 1].map((s) => ({ shape: "box", x: s * 2, z: 0, hw: 0.25, hd: 12, low: 0, high: 3 }));
  const holds = (w: World, foe: Doll): void => {
    const { radius, tall } = sizeOf(foe);
    expect(footing(w, foe, 0.1), "stands on a floor").not.toBeNull();
    const at = { x: foe.x, y: foe.y, z: foe.z };
    pushOut(w, at, radius, tall);
    expect(Math.hypot(at.x - foe.x, at.z - foe.z), "is in no wall").toBeLessThan(0.12);
  };
  test.each([["between walls", sides], ["on a narrow bridge", []]] as const)("never in a wall and never over an edge: %s", (_, walls) => {
    for (const [x, z] of [[1.1, 11.3], [-1.1, 5], [0, -11.4], [1.1, 0]] as const) {
      const w = world({ floors, walls: [...walls, { shape: "box", x: 0, z: 12.2, hw: 2, hd: 0.2, low: 0, high: 3 }] });
      const large = put(w, x, z);
      Object.assign(w.hero, { x: 0, z: z > 0 ? z - 5 : z + 5 });
      run(w, 0.1);
      shoot(w, large, 100);
      expect(dolls(w)).toHaveLength(2);
      run(w, 1, () => dolls(w).forEach((foe) => holds(w, foe)));
      for (const foe of [...dolls(w)]) shoot(w, foe, 100);
      expect(dolls(w)).toHaveLength(4);
      run(w, 1, () => dolls(w).forEach((foe) => holds(w, foe)));
    }
  });

  test("a small one goes through a hole that keeps the larger ones out", () => {
    const wall: Wall[] = [[-4.35, 4], [4.35, 4]].map(([x, hw]): Wall => ({ shape: "box", x: x!, z: 3, hw: hw!, hd: 0.15, low: 0, high: 3 }));
    const lintel: Wall = { shape: "box", x: 0, z: 3, hw: 0.4, hd: 0.15, low: 0.95, high: 3, see: true };
    const beyond = (size: string): number => {
      const w = world({ walls: [...wall, lintel] });
      const foe = put(w, 0, 5, { size });
      run(w, 3);
      return foe.z;
    };
    expect(beyond("small")).toBeLessThan(2.5);
    expect(beyond("middle")).toBeGreaterThan(3.4);
    expect(beyond("large")).toBeGreaterThan(3.6);
  });
});

describe("how it fights", () => {
  test("a family finds him in a corridor 3.5 m wide, and none of it gets stuck there", () => {
    const w = world({ floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 12, y: 0 }], walls: [-1, 1].map((s): Wall => ({ shape: "box", x: s * 2, z: 0, hw: 0.25, hd: 12, low: 0, high: 3 })) });
    const large = put(w, 0.8, 9);
    const struck = (seconds: number): number => {
      const before = w.lostHealth;
      run(w, seconds);
      return w.lostHealth - before;
    };
    expect(struck(12)).toBeGreaterThan(0);
    shoot(w, large, 100);
    expect(struck(8)).toBeGreaterThan(0);
    for (const foe of [...dolls(w)]) shoot(w, foe, 100);
    expect(struck(8)).toBeGreaterThan(0);
    expect(dolls(w)).toHaveLength(4);
  });
  test.each(["large", "middle", "small"])("the %s one warns, strikes whoever stays, and rests", (size) => {
    const w = world();
    const foe = put(w, 0, 2.2, { size, inside: 0 });
    let [warned, rested] = [0, 0];
    run(w, 6, () => {
      if (foe.mood === "windup") warned = Math.max(warned, foe.t);
      if (foe.mood === "rest") rested = Math.max(rested, foe.t);
      if (w.lostHealth === 0) expect(foe.mood).not.toBe("rest");
    });
    expect(warned).toBeGreaterThanOrEqual(0.78);
    expect(rested).toBeGreaterThan(1.2);
    expect(w.lostHealth).toBeGreaterThanOrEqual(9);
  });
  test("whoever steps out of its line is not under the large one as it falls", () => {
    const w = world();
    const foe = put(w, 0, 2.2);
    run(w, 3.2, () => {
      if (foe.mood === "windup" && foe.t > 0.75) w.hero.x = 1.4;
    });
    expect(w.lostHealth).toBe(0);
  });
  test("its knob shows from the front, and not from behind or while it lies on it", () => {
    const w = world();
    const foe = put(w, 0, 4);
    foe.heading = Math.PI;
    const shows = (): boolean => nestdoll.volumes!(foe, w).some(({ weak }) => weak);
    expect(shows()).toBe(true);
    expect(weakOf(w, foe)[2]).toBeLessThan(4 - 0.5);
    Object.assign(w.hero, { z: 8 });
    expect(shows()).toBe(false);
    Object.assign(w.hero, { z: 0 });
    moodOf(foe, "rest");
    foe.t = 0.4;
    expect(shows()).toBe(false);
  });
  test("two that are set down on one spot come apart", () => {
    const w = world();
    const [a, b] = [put(w, 0, 6), put(w, 0, 6)];
    run(w, 1);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1);
  });
  test("four small ones do not all leap at once", () => {
    const w = world();
    for (const x of [-3, -1, 1, 3]) put(w, x, 3, { size: "small" });
    run(w, 10, () => expect(w.foes.filter(({ mood }) => mood === "windup" || mood === "lunge").length).toBeLessThanOrEqual(3));
  });
  test("never gets stuck in one mood, whatever hits it", () => {
    const w = world();
    const foe = put(w, 0, 4, { inside: 0 });
    let [mood, since, longest] = ["", 0, 0];
    let i = 0;
    run(w, 60, () => {
      foe.health = 78;
      if (++i % 23 === 0) shoot(w, foe, 1);
      if (i % 311 === 0) deal(w, foe, "pulse", { points: 1, way: [0, 0, 1], push: 1 });
      since = foe.mood === mood ? since + STEP : 0;
      mood = foe.mood;
      if (mood !== "chase") longest = Math.max(longest, since);
    });
    expect(longest).toBeLessThan(BEATS.rest + 0.2);
  });
});

test("neither sinks into the floor nor hangs above it, however it tips", () => {
  for (const [act, lasts] of [["slam", BEATS.slam.lasts], ["rest", BEATS.rest], ["dazed", BEATS.dazed], ["sprawl", BEATS.sprawl], ["windup", BEATS.windup]] as const) for (let t = 0; t <= lasts; t += 0.05) {
    const stance = { ...stanceOf(act, t, { way: 0, clock: 0, seed: 3 }), gape: 0, tall: 1 };
    const low = Math.min(...DOLL.rows.flatMap(([h, r]) => Array.from({ length: 32 }, (_, i) => placed(stance, [Math.sin(i / 5.093) * r, h, Math.cos(i / 5.093) * r])[1])));
    expect(Math.abs(low - stance.up), `${act} ${t.toFixed(2)}`).toBeLessThan(0.012);
  }
  expect(footOf({ nod: 0, lean: 0 }).up).toBeCloseTo(0);
});
