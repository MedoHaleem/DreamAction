import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, flatGap, type Level, type Orders, STAND, STEP, type World } from "../world";
import { FOES } from "./index";
import { LUSTRE, type LustreOwn } from "./lustre";

type Lustre = Foe<LustreOwn>;
const { tune } = FOES.lustre;
const alone: Arrival = { who: "lustre", x: 0, z: 5 };
const level = (comes: readonly Arrival[], more: Partial<Level> = {}): Level => ({ ...trialOf({ who: "lustre" }), walls: [], beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }], ...more });
/** 3.5 m between its walls. */
const CORRIDOR: Partial<Level> = {
  floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, y: 0 }],
  walls: [-1.95, 1.95].map((x) => ({ shape: "box", x, z: 0, hw: 0.2, hd: 14, low: 0, high: 5 })),
};

function meet(comes: readonly Arrival[] = [alone], more?: Partial<Level>): { w: World; foe: Lustre } {
  const w = createWorld(level(comes, more), { seed: 4 });
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  run(w, 0.1);
  return { w, foe: w.foes.find(({ who }) => who === "lustre") as Lustre };
}
/** Until `each` says so; the answer is whether it did. Nobody falls here. */
function run(w: World, seconds: number, each?: () => boolean | void, orders: () => Partial<Orders> = () => ({})): boolean {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [w.hero.x, 1.6, w.hero.z - 3], ...orders() });
    if (each?.()) return true;
  }
  return false;
}
const until = (w: World, foe: Lustre, mood: Foe["mood"], t = 0): void => expect(run(w, 20, () => foe.mood === mood && foe.t >= t), `${mood} ${t}`).toBe(true);
const hit = (w: World, foe: Lustre, weak: boolean, points = 20) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });
const act = (w: World, foe: Lustre): string => FOES.lustre.doing(foe, w).act;
const amber = (w: World, foe: Lustre) => FOES.lustre.volumes!(foe, w).find(({ weak }) => weak)!;
const drops = (w: World, foe: Lustre): void => {
  for (let i = 0; i < 6 && act(w, foe) !== "stagger"; i++) {
    hit(w, foe, true);
    run(w, STEP);
  }
  expect(act(w, foe)).toBe("stagger");
};

describe("its light and its crystals", () => {
  test("it hangs over him, slowly, with its amber where he can aim at it", () => {
    const { w, foe } = meet([{ ...alone, z: 9 }]);
    until(w, foe, "chase");
    let fast = 0;
    run(w, 5, () => void (fast = Math.max(fast, Math.hypot(foe.vx, foe.vz))));
    expect(fast).toBeLessThan(LUSTRE.speed.far + 0.01);
    expect(flatGap(foe, w.hero)).toBeLessThan(2.6);
    expect(amber(w, foe).y).toBeGreaterThan(2.3);
    expect(amber(w, foe).y).toBeLessThan(3.1);
  });

  test("each crystal falls where its light has stopped, at least 0.8 s before; whoever stays is hit, whoever walks is not", () => {
    const struck = (orders: (w: World) => Partial<Orders>): number => {
      const { w, foe } = meet();
      let hits = 0;
      const places = new Map<number, { x: number; z: number }>();
      run(w, 14, () => {
        hits += w.events.filter(({ kind }) => kind === "hurt").length;
        for (const { id, x, z, warn } of w.zones) {
          expect(warn).toBeGreaterThanOrEqual(0.8);
          const first = places.get(id) ?? { x, z };
          places.set(id, first);
          expect([x, z]).toEqual([first.x, first.z]);
        }
      }, () => orders(w));
      expect(places.size).toBeGreaterThanOrEqual(3);
      expect(foe.health).toBe(tune.health);
      return hits;
    };
    expect(struck(() => ({}))).toBeGreaterThan(2);
    expect(struck((w) => ({ ahead: Math.cos(w.time * 0.9), right: Math.sin(w.time * 0.9) }))).toBe(0);
  });

  test("it rests after every volley, lower than before", () => {
    const { w, foe } = meet();
    until(w, foe, "chase", 0.5);
    const before = foe.y;
    until(w, foe, "rest", 0.9);
    expect(foe.y).toBeLessThan(before - 0.2);
    expect(w.zones).toHaveLength(0);
  });
});

describe("its amber", () => {
  test("five hits there bring it down, it lies open for three seconds, and climbs up again", () => {
    const { w, foe } = meet();
    until(w, foe, "chase", 0.4);
    hit(w, foe, false);
    expect(tune.health - foe.health).toBeCloseTo(20 * LUSTRE.aloft);
    drops(w, foe);
    expect(run(w, 1, () => act(w, foe) === "lie")).toBe(true);
    expect(foe.y).toBeCloseTo(0);
    expect(amber(w, foe).y).toBeGreaterThan(0.7);
    expect(amber(w, foe).y).toBeLessThan(1.6);
    const { health } = foe;
    hit(w, foe, false, 10);
    expect(health - foe.health).toBeCloseTo(10);
    expect(run(w, 2.8, () => act(w, foe) !== "lie")).toBe(false);
    until(w, foe, "windup");
    expect(foe.y).toBeGreaterThan(1.9);
  });

  test("shot down in its volley it keeps back what has not let go yet", () => {
    const { w, foe } = meet();
    until(w, foe, "lunge", 0.1);
    expect(w.zones).toHaveLength(1);
    drops(w, foe);
    expect(w.zones).toHaveLength(0);
  });

  test("it strikes the other nightmares below it, and not him", () => {
    const { w, foe } = meet([alone, { who: "mourner", x: 6, z: 6 }]);
    const other = w.foes.find(({ who }) => who === "mourner")!;
    until(w, foe, "chase", 0.3);
    drops(w, foe);
    let hurt = 0;
    const { health } = other;
    run(w, 1, () => {
      if (act(w, foe) === "stagger") Object.assign(other, { x: foe.x + 0.6, y: 0, z: foe.z });
      Object.assign(w.hero, { x: foe.x, z: foe.z - 0.8 });
      hurt += w.events.filter(({ kind }) => kind === "hurt").length;
      return act(w, foe) === "lie";
    });
    expect(other.health).toBeLessThan(health);
    expect(hurt).toBe(0);
  });

  test("its last blow brings it down first, and over the depths that is its end", () => {
    const { w, foe } = meet();
    until(w, foe, "chase", 0.3);
    hit(w, foe, true, 900);
    expect(w.foes).toContain(foe);
    let low = 9;
    expect(run(w, 2, () => {
      low = foe.y;
      return !w.foes.includes(foe);
    })).toBe(true);
    expect(low).toBeCloseTo(0);

    const over = meet([{ ...alone, y: 2.4 }], { floors: [{ shape: "box", x: 0, z: -5, hw: 3, hd: 6, y: 0 }] });
    Object.assign(over.foe.own, { stays: { x: 0, z: 5, r: 1 } });
    until(over.w, over.foe, "chase", 0.3);
    drops(over.w, over.foe);
    expect(run(over.w, 2, () => !over.w.foes.includes(over.foe))).toBe(true);
  });
});

describe("what a level may ask of it", () => {
  test("a lamp like any other, until he comes near or shoots it", () => {
    const lamp: Arrival = { who: "lustre", x: 0, y: 0.4, z: 9, own: { waits: 4 } };
    const { w, foe } = meet([lamp]);
    expect(run(w, 6, () => act(w, foe) !== "lamp")).toBe(false);
    expect(foe.y).toBeCloseTo(0.4);
    Object.assign(w.hero, { z: 5.5 });
    expect(run(w, 0.2, () => act(w, foe) === "wake")).toBe(true);
    until(w, foe, "windup");
    expect(foe.y).toBeGreaterThan(1.9);

    const shot = meet([lamp]);
    run(shot.w, 2);
    hit(shot.w, shot.foe, false, 5);
    expect(run(shot.w, 0.2, () => act(shot.w, shot.foe) === "wake")).toBe(true);
  });

  test("it stays within its circle", () => {
    const { w, foe } = meet([{ ...alone, own: { stays: { x: 0, z: 6, r: 2 } } }]);
    let furthest = 0;
    run(w, 25, () => void (furthest = Math.max(furthest, Math.hypot(foe.x, foe.z - 6))), () => ({ right: Math.sin(w.time), ahead: -0.4 }));
    expect(furthest).toBeLessThan(2.2);
    expect(w.foes).toContain(foe);
  });

  test("it goes for a place, says when it has cut it, and leaves it alone when it was shot down before", () => {
    const place = { x: 4, y: 0, z: 6 };
    const { w, foe } = meet([{ ...alone, own: { cuts: place } }]);
    const cut = (): boolean => w.events.some((event) => event.kind === "own" && event.what === "lustre-cuts" && Math.hypot(event.x - 4, event.z - 6) < 0.3);
    until(w, foe, "lunge", 0.1);
    drops(w, foe);
    expect(run(w, 2.5, cut)).toBe(false);
    expect(foe.own.cuts).toEqual(place);
    expect(run(w, 15, cut)).toBe(true);
    expect(foe.own.cuts).toBeNull();
  });

  test("under a low ceiling it hangs lower, and none of it is in the ceiling", () => {
    const { w, foe } = meet([{ ...alone, y: 0 }], { floors: [{ shape: "box", x: 0, z: 0, hw: 14, hd: 14, y: 0 }, { shape: "box", x: 0, z: 0, hw: 14, hd: 14, y: 3.2 }] });
    until(w, foe, "chase", 0.5);
    let top = 0;
    run(w, 6, () => void (top = Math.max(top, foe.y + 1.65)));
    expect(top).toBeLessThan(3.15);
    expect(foe.y).toBeGreaterThan(0.9);
  });
});

describe("it never gets stuck", () => {
  test.each([["on an open floor", {}], ["in a corridor", CORRIDOR]] as const)("%s it attacks again and again, whatever hits it", (_, more) => {
    const { w, foe } = meet([alone], more);
    let [volleys, last, quiet, longest] = [0, "", 0, 0];
    let next = 3;
    run(w, 90, () => {
      foe.health = tune.health;
      const now = act(w, foe);
      if (now === "volley" && last !== "volley") [volleys, quiet] = [volleys + 1, 0];
      last = now;
      longest = Math.max(longest, quiet += STEP);
      if (w.time < next) return;
      next += 3.1;
      const by = Math.floor(w.time) % 4;
      if (by === 0) deal(w, foe, "stand", { points: 10, way: [0, 0, 1], push: 5 });
      else hit(w, foe, by !== 1, 20);
    }, () => ({ right: Math.sin(w.time * 0.7), ahead: Math.cos(w.time * 0.5) }));
    expect(volleys).toBeGreaterThan(3);
    expect(longest).toBeLessThan(25);
    expect(Math.hypot(foe.x, foe.z)).toBeLessThan(16);
  });

  test("three at once keep apart, and attack one after the other", () => {
    const { w } = meet([-4, 0, 4].map((x) => ({ who: "lustre", x, z: 5 }) as const));
    let [close, most] = [9, 0];
    run(w, 20, () => {
      if (w.time > 4) for (const a of w.foes) for (const b of w.foes) if (a.id < b.id) close = Math.min(close, flatGap(a, b));
      most = Math.max(most, w.foes.filter(({ mood }) => mood === "windup" || mood === "lunge").length);
    });
    expect(close).toBeGreaterThan(1.9);
    expect(most).toBe(1);
  });

  test.each(["open floor", "corridor"])("the pilot fells it: %s", (where) => {
    const { w } = meet([alone], where === "corridor" ? CORRIDOR : {});
    const p = createPilot(w, SKILLS.fair);
    let seconds = 0;
    while (w.foes.length > 0 && seconds < 90 && !w.over) {
      advance(w, steer(w, p));
      seconds += STEP;
    }
    expect(w.foes).toHaveLength(0);
  });
});
