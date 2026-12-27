import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { weakOf } from "../hits";
import { createPilot, playThrough, SKILLS, steer } from "../pilot";
import { advance, bring, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Foe, type Level, moodOf, STAND, STEP, type World } from "../world";
import { type Diver, diver, isLit } from "./diver";
import { DIVER, tug } from "./diver-hook";
import { stun } from "./night-terror";

type Man = Foe<Diver>;
type Orders = Partial<typeof STAND>;
const OPEN: Level = { ...trialOf({ who: "diver" }), walls: [] };
const post = (x: number, z: number, r = 0.2) => ({ shape: "post", x, z, r, low: 0, high: 3 }) as const;
const { swing: SWING, haul: HAUL, stuck: STUCK, fist: FIST } = DIVER;

/** He stands seven metres before the banisher and is about to throw. */
function meet({ own = {}, z = 7, level = OPEN, seed = 1 }: { own?: Record<string, unknown>; z?: number; level?: Level; seed?: number } = {}): { w: World; foe: Man } {
  const w = createWorld(level, { seed });
  w.beats.trial!.queue.length = 0;
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  const foe = bring(w, { who: "diver", x: 0, z, heading: Math.PI, own }, "trial") as Man;
  moodOf(foe, "chase");
  return { w, foe };
}
interface Seen { cost: number; said: string[]; until: number }
/** `each` may end it by saying so, or say what the banisher does. */
function run(w: World, seconds: number, each?: (orders: Orders) => boolean | void): Seen {
  const seen: Seen = { cost: 0, said: [], until: Infinity };
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    w.events.length = 0;
    const orders: Orders = {};
    const ends = each?.(orders);
    advance(w, { ...STAND, ...orders, eye: [w.hero.x, 1.6, w.hero.z - 3] });
    for (const event of w.events) {
      if (event.kind === "hurt") seen.cost += event.damage;
      if (event.kind === "own" && event.what.startsWith("diver ")) seen.said.push(event.what.slice(6));
    }
    if (ends) return { ...seen, until: i * STEP };
  }
  return seen;
}
const hauls = (foe: Man) => (): boolean => foe.mood === "lunge" && foe.own.does === "haul";
const caught = (w: World, foe: Man): void => expect(run(w, 8, hauls(foe)).until).toBeLessThan(8);
const throwing = (w: World, foe: Man): void => expect(run(w, 8, () => foe.mood === "windup" && foe.t > SWING.aims).until).toBeLessThan(8);

describe("the hook", () => {
  test("comes after a long warning, straight along its line, and brings whoever stays there before his fist", () => {
    expect(SWING.lasts).toBeGreaterThanOrEqual(1);
    const { w, foe } = meet();
    throwing(w, foe);
    expect(foe.own.line).toBeGreaterThan(7);
    caught(w, foe);
    const from = foe.z - w.hero.z;
    const { said, cost, until } = run(w, 8, () => foe.mood === "rest");
    expect(until).toBeGreaterThan(1.5);
    expect(from).toBeGreaterThan(6.5);
    expect(foe.z - w.hero.z).toBeLessThan(5);
    expect(said).toContain("strikes");
    expect(cost).toBeGreaterThanOrEqual(FIST.damage);
  });

  test("pulls no faster than he can answer: on an average below his walk with a raised weapon", () => {
    let way = 0;
    for (let t = 0; t < HAUL.every; t += STEP) way += tug(HAUL.slack + t) * HAUL.speed * STEP;
    expect(way / HAUL.every).toBeLessThan(2.6);
    const { w, foe } = meet({ z: 9 });
    caught(w, foe);
    let most = 0;
    run(w, 3, () => {
      const was = w.hero.z;
      return void (most = Math.max(most, was));
    });
    expect(most).toBeLessThan(8);
  });

  test("goes past whoever leaves the line once it is fixed, and he has his hands full then", () => {
    const { w, foe } = meet();
    throwing(w, foe);
    w.hero.x = 1.6;
    const { said, cost } = run(w, 2, () => foe.mood === "rest");
    expect(said).toContain("misses");
    expect(cost).toBe(0);
    expect(diver.doing(foe, w).act).toBe("reel");
    expect(run(w, 5, () => foe.mood === "chase").until).toBeGreaterThan(1.2);
    expect(foe.own.hook).toBeNull();
  });

  test("finds whoever walks on and on the same way, and not whoever turns back", () => {
    const walks = (turns: boolean): string[] => {
      const { w, foe } = meet({ z: 8 });
      const { said } = run(w, 6, (orders) => {
        const late = foe.mood === "lunge" || (foe.mood === "windup" && foe.t > SWING.aims);
        // Aiming he goes slowly; to and fro until it swings, so that he stays before him.
        Object.assign(orders, { aim: true, right: foe.mood === "chase" ? 0 : turns && late ? -1 : 1 });
        return foe.mood === "rest" || foe.own.does === "haul";
      });
      return said;
    };
    expect(walks(false)).toContain("catches");
    expect(walks(true)).toContain("misses");
  });

  test("does not hurt whoever dives through it", () => {
    const { w, foe } = meet();
    run(w, 8, () => foe.mood === "lunge");
    const { said } = run(w, 2, (orders) => {
      const far = Math.hypot(w.hero.x - (foe.own.hook?.x ?? 99), w.hero.z - (foe.own.hook?.z ?? 99));
      if (far < 3.4) Object.assign(orders, { dodge: true, right: 1 });
      return foe.mood === "rest";
    });
    expect(said).not.toContain("catches");
  });
});

describe("the answers", () => {
  test("a dive aside in the first moment tears it out; into his arms it does not, and late it does not", () => {
    const dives = (after: number, orders: Orders): string[] => {
      const { w, foe } = meet({ z: 9 });
      caught(w, foe);
      run(w, after);
      return run(w, 0.5, (now) => void Object.assign(now, orders)).said;
    };
    expect(dives(0.3, { dodge: true, right: 1 })).toContain("slips");
    expect(dives(0.3, { dodge: true, ahead: -1 })).toContain("slips");
    expect(dives(0.3, { dodge: true, ahead: 1 })).not.toContain("slips");
    expect(dives(HAUL.loose + 0.1, { dodge: true, right: 1 })).not.toContain("slips");
  });

  test("a hit at the lit window frees him and brings the Diver to his knees; one at the canvas does nothing of the kind", () => {
    const { w, foe } = meet({ z: 9 });
    caught(w, foe);
    run(w, 1.6);
    expect(isLit(foe)).toBe(true);
    deal(w, foe, "shot", { points: 5, way: [0, 0, 1], weak: false });
    run(w, 0.1);
    expect(foe.own.does).toBe("haul");
    const [x, y, z] = weakOf(w, foe);
    expect(y).toBeGreaterThan(1.5);
    expect(Math.hypot(x - foe.x, z - foe.z)).toBeLessThan(0.7);
    const { health } = foe;
    deal(w, foe, "shot", { points: 10, way: [0, 0, 1], weak: true });
    expect(health - foe.health).toBeCloseTo(14, 5);
    const { said } = run(w, 0.1);
    expect(said).toContain("breaks");
    expect(diver.doing(foe, w).act).toBe("broken");
    run(w, 0.2);
    expect(w.hero.tangled).toBe(0);
    const at = foe.z;
    expect(run(w, 5, () => foe.mood === "chase").until).toBeGreaterThan(1.6);
    expect(foe.z).toBeCloseTo(at, 1);
    expect(foe.own.down).toBeNull();
  });

  test.each([["a post", [post(0, 1.2)]], ["a wall", [{ shape: "box", x: 0, z: 1.4, hw: 1, hd: 0.15, turn: 0, low: 0, high: 3 } as const]], ["a rail", [{ shape: "box", x: 0, z: 0.7, hw: 3, hd: 0.05, turn: 0, low: 0, high: 1.2, clear: true } as const]]] as const)("behind %s the hook sits fast, and he stands there lit", (_, walls) => {
    const { w, foe } = meet({ level: { ...OPEN, walls: [...walls] } });
    // He has begun when somebody stepped behind it.
    moodOf(foe, "windup");
    const { said, cost } = run(w, 3, () => foe.mood === "rest" || foe.own.does === "haul");
    expect(said).toContain("sticks");
    expect(cost).toBe(0);
    expect(isLit(foe)).toBe(true);
    const { x, z } = foe;
    const { until } = run(w, 4, () => foe.mood === "chase");
    expect(until).toBeGreaterThan(STUCK.lasts - 0.1);
    expect(until).toBeLessThan(STUCK.lasts + 0.2);
    expect(Math.hypot(foe.x - x, foe.z - z)).toBeLessThan(0.05);
  });

  test("whoever gets a wall between them while he hauls is off the hook", () => {
    const { w, foe } = meet({ z: 9, level: { ...OPEN, walls: [{ shape: "box", x: 4, z: 3, hw: 2, hd: 0.2, turn: 0, low: 0, high: 3 }] } });
    caught(w, foe);
    run(w, 0.2);
    Object.assign(w.hero, { x: 4, z: 1.5 });
    expect(run(w, 1).said).toContain("slips");
  });

  test("his fist is slow, and misses whoever steps back from it", () => {
    expect(FIST.raise).toBeGreaterThanOrEqual(0.8);
    const { w, foe } = meet({ z: 1.4 });
    expect(run(w, 3, () => foe.mood === "windup" && foe.t > 0.6).until).toBeLessThan(3);
    expect(diver.doing(foe, w).act).toBe("raise");
    w.hero.z = -1.5;
    const { cost, said } = run(w, 2, () => foe.mood === "rest");
    expect(said).toContain("strikes");
    expect(cost).toBe(0);
  });
});

test("never pulls anybody over an edge", () => {
  // A quay, water three metres lower, and his barge.
  const box = (z: number, hd: number, y: number) => ({ shape: "box", x: 0, z, hw: 6, hd, turn: 0, y }) as const;
  const { w, foe } = meet({ z: 6, level: { ...OPEN, floors: [box(-3, 4, 0), box(3, 14, -3), box(7, 3, 0)] } });
  caught(w, foe);
  let [low, far] = [0, -9];
  const { said } = run(w, 5, () => {
    [low, far] = [Math.min(low, w.hero.y), Math.max(far, w.hero.z)];
    return foe.mood === "chase";
  });
  expect(low).toBeGreaterThan(-0.05);
  expect(far).toBeGreaterThan(0.1);
  expect(far).toBeLessThan(1);
  expect(said).toContain("slips");
});

describe("what an arrival may say", () => {
  test("a champion can stand more", () => expect(meet({ own: { health: 260 } }).foe.health).toBe(260));

  test("he waits until somebody is near or shoots at him", () => {
    const { w, foe } = meet({ own: { waits: 5 }, z: 9 });
    run(w, 4);
    expect([foe.z, foe.mood]).toEqual([9, "chase"]);
    deal(w, foe, "shot", { points: 5, way: [0, 0, 1], weak: false });
    expect(run(w, 5, () => foe.mood === "windup").until).toBeLessThan(5);
  });

  test("one who holds his place throws from there", () => {
    const { w, foe } = meet({ own: { holds: true }, z: 12 });
    let [most, throws] = [0, 0];
    run(w, 30, () => void ([most, throws] = [Math.max(most, Math.hypot(foe.x, foe.z - 12)), throws + (foe.mood === "windup" ? 1 : 0)]));
    expect(most).toBeLessThan(2.6);
    expect(throws).toBeGreaterThan(0);
  });

  test("a shorter rope reaches less far", () => {
    const { w, foe } = meet({ own: { rope: 6 }, z: 8 });
    Object.assign(foe.own, { holds: true });
    foe.heading = Math.PI;
    moodOf(foe, "windup");
    expect(run(w, 3, () => foe.mood === "rest").said).toContain("misses");
    expect(foe.own.hook!.far).toBeLessThan(6);
  });

  test("light in his window makes him let go", () => {
    const { w, foe } = meet({ z: 9 });
    caught(w, foe);
    run(w, 0.5);
    stun(foe, 2.5);
    run(w, 0.3);
    expect(diver.doing(foe, w).act).toBe("dazzled");
    expect(w.hero.tangled).toBe(0);
    expect(run(w, 5, () => foe.mood === "chase").until).toBeLessThan(2.6);
  });
});

describe("in a fight", () => {
  const corridor: Level = { ...OPEN, floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, turn: 0, y: 0 }], walls: [-1, 1].map((s) => ({ shape: "box" as const, x: s * 1.95, z: 0, hw: 0.2, hd: 14, turn: 0, low: 0, high: 3 })) };
  const posts: Level = { ...OPEN, walls: [[-3, 0], [3, 0], [0, 3], [0, -3], [-6, 4], [6, 4], [-6, -4], [6, -4]].map(([x, z]) => post(x!, z!, 0.45)) };
  test.each([["on an open floor", OPEN], ["in a corridor", corridor], ["between posts", posts]] as const)("%s he does not stay in one mood", (_, level) => {
    const seen = new Set<string>();
    for (const [seed, fires] of [[1, true], [2, false], [3, true], [4, false]] as const) {
      const { w, foe } = meet({ level, seed });
      const pilot = createPilot(w, SKILLS.fair, seed);
      let [same, mood, act] = [0, foe.mood, ""];
      for (let i = 0; i < 40 / STEP && w.foes.includes(foe); i++) {
        w.hero.health = 100;
        // He is to live long enough to show everything.
        foe.health = 150;
        w.events.length = 0;
        advance(w, { ...steer(w, pilot), ...(!fires && { fire: false, cast: null }) });
        const doing = diver.doing(foe, w).act;
        seen.add(doing);
        same = foe.mood === mood && doing === act ? same + STEP : 0;
        [mood, act] = [foe.mood, doing];
        expect(same, `${mood} ${act}`).toBeLessThan(12);
        for (const v of [foe.x, foe.z, foe.heading, w.hero.x, w.hero.z]) expect(Number.isFinite(v)).toBe(true);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(["windup", "throw", "haul", level === posts ? "stuck" : "reel"]));
  });

  test("a fair banisher beats him", () => {
    for (const seed of [1, 2, 3, 4]) {
      const { won, seconds } = playThrough(trialOf({ who: "diver" }), { seed });
      expect(won).toBe(true);
      expect(seconds).toBeLessThan(70);
    }
  });
});
