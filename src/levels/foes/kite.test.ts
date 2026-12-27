import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, type Level, type Orders, STAND, STEP, type World } from "../world";
import { FOES } from "./index";
import { isOpen, KITE, type KiteOwn, knotOf, stanceNow } from "./kite";

type Kite = Foe<KiteOwn>;
const { tune } = FOES.kite;
const level = (comes: readonly Arrival[], more: Partial<Level> = {}): Level => ({ ...trialOf({ who: "kite" }), walls: [], beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }], ...more });
const alone: Arrival = { who: "kite", x: 0, z: 5 };
/** 3.5 m between its walls. */
const CORRIDOR: Partial<Level> = {
  floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, y: 0 }],
  walls: [-1.95, 1.95].map((x) => ({ shape: "box", x, z: 0, hw: 0.2, hd: 14, low: 0, high: 5 })),
};

function meet(comes: readonly Arrival[] = [alone], more?: Partial<Level>): { w: World; foe: Kite } {
  const w = createWorld(level(comes, more), { seed: 4 });
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  run(w, 0.1);
  return { w, foe: w.foes.find(({ who }) => who === "kite") as Kite };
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
const until = (w: World, foe: Kite, mood: Foe["mood"], t = 0): void => expect(run(w, 20, () => foe.mood === mood && foe.t >= t), `${mood} ${t}`).toBe(true);
const hit = (w: World, foe: Kite, weak: boolean, points = 10) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });
const hitPeg = (w: World, foe: Kite, points = 20) => deal(w, foe, "shot", { points: 0, way: [0, 0, 1], pieces: { peg: points } });
const knotGap = (w: World, foe: Kite): number => {
  const [knot, { peg }] = [knotOf(foe, stanceNow(foe, w)), foe.own];
  return Math.hypot(knot.x - peg.x, knot.y - peg.y, knot.z - peg.z);
};

describe("on its string", () => {
  test("it circles above him, out of his arms' reach, with its knot dark", () => {
    const { w, foe } = meet();
    until(w, foe, "chase", 0.8);
    expect(foe.y).toBeGreaterThan(2.9);
    expect(foe.y).toBeLessThan(4);
    expect(isOpen(foe)).toBe(false);
    expect(FOES.kite.volumes!(foe, w).filter(({ weak }) => weak)).toHaveLength(0);
    const { health } = foe;
    hit(w, foe, false);
    expect(health - foe.health).toBeCloseTo(10 * KITE.paper);
  });

  test("it never comes further than its string is long, and leaves whoever has walked out of its circle alone", () => {
    const { w, foe } = meet([{ ...alone, own: { peg: { x: 0, y: 0, z: 5 }, string: 7 } }]);
    until(w, foe, "chase");
    let furthest = 0;
    run(w, 20, () => void (furthest = Math.max(furthest, knotGap(w, foe))), () => ({ ahead: w.time % 8 < 4 ? 1 : -1, right: w.time % 6 < 3 ? 0.6 : -0.6 }));
    expect(furthest).toBeLessThan(7.35);
    Object.assign(w.hero, { x: 0, z: -7 });
    run(w, 2);
    Object.assign(w.hero, { x: 0, z: -7 });
    expect(run(w, 8, () => foe.mood === "windup")).toBe(false);
    expect(foe.own.strains).toBe(true);
  });

  test("its hook takes whoever stays where he is, and misses whoever walks aside", () => {
    const struck = (right: number): number => {
      const { w, foe } = meet();
      until(w, foe, "windup", KITE.aims + 0.03);
      let lost = 0;
      run(w, 3, () => {
        lost = Math.max(lost, 100 - w.hero.health);
        return foe.mood === "rest";
      }, () => ({ right }));
      return lost;
    };
    expect(struck(0)).toBeCloseTo(tune.damage);
    expect(struck(1)).toBe(0);
    expect(struck(-1)).toBe(0);
  });

  test("a hit in its knot as it tips brings it down, and it goes up on its string again", () => {
    const { w, foe } = meet();
    until(w, foe, "windup", 0.4);
    hit(w, foe, true);
    expect(run(w, 1.5, () => FOES.kite.doing(foe, w).act === "lie")).toBe(true);
    expect(foe.y).toBeLessThan(0.1);
    expect(isOpen(foe)).toBe(true);
    expect(run(w, KITE.lies.torn + 1, () => foe.own.down === null)).toBe(true);
    expect(foe.own.cut).toBe(false);
    until(w, foe, "windup");
    expect(foe.y).toBeGreaterThan(2.5);
  });
});

describe("its peg", () => {
  test("stands where the level says, or below the place where it arrives", () => {
    expect(meet().foe.own.peg).toMatchObject({ x: 0, y: 0, z: 5 });
    const { w, foe } = meet([{ ...alone, y: 4, own: { peg: { x: 3, y: 0, z: 6 } } }]);
    expect(foe.own.peg).toEqual({ x: 3, y: 0, z: 6 });
    until(w, foe, "chase", 0.1);
    expect(FOES.kite.volumes!(foe, w)).toContainEqual({ x: 3, y: KITE.peg.up, z: 6, r: KITE.peg.r, piece: "peg" });
  });

  test("shot away it lies open for two and a half seconds, and flies lower and slower from then on", () => {
    const { w, foe } = meet();
    until(w, foe, "chase", 0.5);
    let fast = 0;
    run(w, 1, () => void (fast = Math.max(fast, Math.hypot(foe.vx, foe.vz))));
    hitPeg(w, foe);
    expect(foe.own.cut).toBe(false);
    hitPeg(w, foe);
    expect(foe.own.cut).toBe(true);
    let lay = 0;
    expect(run(w, 6, () => {
      if (FOES.kite.doing(foe, w).act === "lie") lay += STEP;
      return foe.own.down === null;
    })).toBe(true);
    expect(lay).toBeCloseTo(2.5, 1);
    expect(FOES.kite.volumes!(foe, w).some(({ piece }) => piece === "peg")).toBe(false);
    let [high, slow] = [0, 0];
    run(w, 12, () => {
      if (foe.mood === "chase") [high, slow] = [Math.max(high, foe.y), Math.max(slow, Math.hypot(foe.vx, foe.vz))];
      return false;
    });
    expect(high).toBeLessThan(2.4);
    expect(slow).toBeLessThan(fast * 0.85);
    expect(isOpen(foe)).toBe(true);
  });
});

describe("whatever happens", () => {
  test.each([["on an open floor", undefined, {}], ["in a corridor", CORRIDOR, {}], ["in a corridor with a short string", CORRIDOR, { string: 6 }]] as const)("%s it goes on attacking and is never stuck in one mood", (_, more, own) => {
    for (const cut of [false, true]) {
      const { w, foe } = meet([{ ...alone, z: 4, own }], more);
      until(w, foe, "chase", 0.1);
      if (cut) hitPeg(w, foe, 90);
      let [mood, since, swoops] = [foe.mood, 0, 0];
      run(w, 40, () => {
        if (foe.mood !== mood) {
          if (foe.mood === "lunge") swoops++;
          [mood, since] = [foe.mood, 0];
        }
        // Whoever is thrown out of its circle stands outside: that is his good luck, and no mood it is stuck in.
        if (foe.own.strains) Object.assign(w.hero, { x: 0, z: 0 });
        since += STEP;
        expect(since, `${mood}, cut ${cut}`).toBeLessThan(8);
        expect(Math.abs(foe.x)).toBeLessThan(more ? 1.75 : 14);
      });
      expect(swoops, `cut ${cut}`).toBeGreaterThan(4);
    }
  });

  test("two of them never swoop at once", () => {
    const { w } = meet([{ ...alone, x: -2 }, { ...alone, x: 2 }]);
    run(w, 40, () => {
      expect(w.foes.filter(({ mood }) => mood === "windup").length).toBeLessThan(2);
    });
  });

  test("a fair player is done with it before long, with and without its string", () => {
    const ends = [1, 2, 3, 4, 5, 6].map((seed) => {
      const w = createWorld(level([alone]), { seed });
      const pilot = createPilot(w, SKILLS.fair, seed);
      let [cut, down] = [false, 0];
      while (!w.over && w.felled === 0 && w.time < 60) {
        w.events.length = 0;
        advance(w, steer(w, pilot));
        const foe = w.foes[0] as Kite | undefined;
        if (foe) cut = foe.own.cut;
        if (foe && foe.own.down !== null) down += STEP;
      }
      return { seed, seconds: w.time, health: w.hero.health, felled: w.felled, cut, down };
    });
    if (process.env.TELL) process.stdout.write(JSON.stringify(ends).replaceAll("},", "},\n"));
    for (const { felled, seconds } of ends) {
      expect(felled).toBe(1);
      expect(seconds).toBeLessThan(40);
    }
    // With an honest aim he finds the peg by himself.
    expect(ends.some(({ cut }) => cut)).toBe(true);
  });
});
