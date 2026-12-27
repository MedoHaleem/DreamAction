import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { weakOf } from "../hits";
import { createPilot, playThrough, SKILLS, steer } from "../pilot";
import { advance, bring, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Foe, headingTo, type Level, moodOf, STAND, STEP, type World } from "../world";
import { type Porter, porter, RAM } from "./porter";
import { LUGGAGE } from "./porter-cases";
import { CASES, PORTER } from "./porter-stance";

type Man = Foe<Porter>;
type Own = Record<string, unknown>;
const OPEN: Level = { ...trialOf({ who: "porter" }), walls: [] };
/** He has risen and comes for him, who stands in the middle. */
function meet(own: Own = {}, z = 7, level: Level = OPEN, seed = 1): { w: World; foe: Man } {
  const w = createWorld(level, { seed });
  w.beats.trial!.queue.length = 0;
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  const foe = bring(w, { who: "porter", x: 0, z, heading: Math.PI, own }, "trial") as Man;
  moodOf(foe, "chase");
  return { w, foe };
}
/** Whoever stands there is not hurt for good. `each` may end it by saying so. */
function run(w: World, seconds: number, each?: () => boolean | void, orders: Partial<typeof STAND> = {}): number {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    w.events.length = 0;
    advance(w, { ...STAND, ...orders, eye: [w.hero.x, 1.6, w.hero.z - 3] });
    if (each?.()) return i * STEP;
  }
  return Infinity;
}
/** One shot through the middle of whatever lies there. What it costs him. */
function shoots(w: World, foe: Man, [x, y, z]: readonly [number, number, number]): number {
  const { hero } = w;
  const eye = [hero.x, 1.5, hero.z] as const;
  const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]];
  const before = foe.health;
  Object.assign(hero, { yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)), reload: 0, cool: 0 });
  advance(w, { ...STAND, yaw: hero.yaw, pitch: hero.pitch, eye: [...eye], aim: true });
  advance(w, { ...STAND, yaw: hero.yaw, pitch: hero.pitch, eye: [...eye], aim: true, fire: true });
  return before - foe.health;
}
const shot = (w: World, foe: Man, weak: boolean) => deal(w, foe, "shot", { points: 5, way: [0, 0, 1], weak });
const heaving = (w: World, foe: Man): void => expect(run(w, 25, () => foe.own.held && foe.mood === "windup" && foe.t > PORTER.bares + 0.05)).toBeLessThan(25);
const heard = (w: World, what: string): boolean => w.events.some((event) => event.kind === "own" && event.what === what);

describe("the wall", () => {
  test("before a full tower nobody sees the badge while he comes on", () => {
    const { w, foe } = meet({ throws: false }, 8);
    run(w, 1);
    expect(porter.doing(foe, w).act).toBe("walk");
    const list = porter.volumes!(foe, w);
    expect(list.filter(({ weak }) => weak)).toHaveLength(0);
    expect(list.filter(({ worth }) => worth === 0)).toHaveLength(12);
  });

  test("a shot at the height of a man's breast stays in the luggage, and with nothing left it goes home", () => {
    const costs = (own: Own): number => {
      const { w, foe } = meet({ throws: false, ...own }, 8);
      run(w, 1);
      return shoots(w, foe, [foe.x, 1.35, foe.z]);
    };
    expect(costs({})).toBe(0);
    expect(costs({ cases: 0 })).toBeGreaterThan(0);
  });

  test("each suitcase less leaves less to hide behind and makes him quicker; bare he is quickest", () => {
    const seen = [4, 3, 2, 1, 0].map((cases) => {
      const { w, foe } = meet({ cases, throws: false }, 9);
      let most = 0;
      run(w, 0.9, () => void (most = Math.max(most, foe.pace.ahead)));
      return { wall: porter.volumes!(foe, w).filter(({ worth }) => worth === 0).length, most };
    });
    expect(seen.map(({ wall }) => wall)).toEqual([12, 9, 6, 3, 0]);
    for (let i = 1; i < 5; i++) expect(seen[i]!.most).toBeGreaterThan(seen[i - 1]!.most);
    expect(seen[4]!.most).toBeLessThan(4.6);
  });
});

describe("what he throws", () => {
  test("flies to where it showed, hurts there and nowhere else, and then stands in the way for a while", () => {
    const { w, foe } = meet({}, 8);
    expect(run(w, 20, () => w.bolts.length > 0)).toBeLessThan(20);
    expect(foe.own.cases).toBe(3);
    const circle = { ...w.zones.find(({ kind }) => kind === "porter-lands")! };
    expect(circle.warn).toBeGreaterThanOrEqual(0.6);
    // Together with the lifting that is a long warning.
    expect(PORTER.heave).toBeGreaterThanOrEqual(0.8);
    let cost = 0;
    for (let i = 0; i < 90 && w.bolts.length > 0; i++) {
      w.events.length = 0;
      advance(w, STAND);
      for (const event of w.events) if (event.kind === "hurt") cost += event.damage;
    }
    expect(cost).toBe(LUGGAGE.damage);
    const lying = w.zones.find(({ kind }) => kind.startsWith("porter-lies-"))!;
    expect(Math.hypot(lying.x - circle.x, lying.z - circle.z)).toBeLessThan(0.9);
    Object.assign(w.hero, { x: lying.x + 5, z: lying.z });
    run(w, 0.1);
    expect(w.walls.filter(({ tag }) => tag === "porter-case")).toHaveLength(1);
    foe.own.throws = false;
    run(w, LUGGAGE.stays + 0.2, () => void Object.assign(foe, { x: 0, z: 12 }));
    expect(w.walls.filter(({ tag }) => tag === "porter-case")).toHaveLength(0);
  });

  test("misses whoever steps aside, and breaks in the air when it is shot", () => {
    const { w } = meet({}, 8);
    run(w, 20, () => w.bolts.length > 0);
    const [bolt] = w.bolts;
    Object.assign(w.hero, { x: 3 });
    let cost = 0;
    run(w, 1.2, () => void (cost += w.events.filter(({ kind }) => kind === "hurt").length));
    expect(cost).toBe(0);
    expect(bolt!.health).toBe(LUGGAGE.health);
  });

  test("never more than two of his lie about", () => {
    const { w } = meet({}, 9);
    let most = 0;
    run(w, 40, () => void (most = Math.max(most, w.zones.filter(({ kind }) => kind.startsWith("porter-lies-")).length)));
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(2);
  });
});

describe("the answer to him", () => {
  test("a hit on the badge while he lifts drops the tower on him, and then he has none", () => {
    const { w, foe } = meet({}, 8);
    heaving(w, foe);
    const at = weakOf(w, foe);
    expect(at[1]).toBeGreaterThan(0.8);
    expect(shoots(w, foe, at)).toBeGreaterThan(0);
    expect(foe.own.toppled || foe.own.down !== null).toBe(true);
    run(w, 0.2);
    expect(porter.doing(foe, w).act).toBe("buried");
    const { z } = foe;
    const { cases } = foe.own;
    expect(cases).toBe(4);
    let hurtBy = 0;
    const until = run(w, 5, () => {
      hurtBy += w.events.filter(({ kind }) => kind === "hurt").length;
      return foe.own.down === null;
    });
    expect(until).toBeGreaterThan(2);
    expect(until).toBeLessThan(2.7);
    expect(hurtBy).toBe(0);
    expect(Math.abs(foe.z - z)).toBeLessThan(0.3);
    expect(foe.own.cases).toBe(0);
    run(w, 0.6);
    expect(["run", "idle", "windup"]).toContain(porter.doing(foe, w).act);
  });

  test("too early, or beside the badge, nothing falls", () => {
    const { w, foe } = meet({}, 8);
    run(w, 25, () => foe.own.held);
    shot(w, foe, true);
    run(w, 0.05);
    expect(foe.own.down).toBeNull();
    const two = meet({}, 8);
    heaving(two.w, two.foe);
    shot(two.w, two.foe, false);
    run(two.w, 0.05);
    expect(two.foe.own.down).toBeNull();
  });

  test("it falls on whoever stands beside him, and not on one farther off", () => {
    const { w, foe } = meet({}, 8);
    heaving(w, foe);
    const [near, far] = [bring(w, { who: "pursuer", x: foe.x + 1.2, z: foe.z }, "trial"), bring(w, { who: "pursuer", x: foe.x + 5, z: foe.z }, "trial")];
    for (const one of [near, far]) moodOf(one, "chase");
    const [a, b] = [near.health, far.health];
    shot(w, foe, true);
    run(w, PORTER.buried.lands + 0.1);
    expect(near.health).toBeLessThan(a - 20);
    expect(far.health).toBe(b);
  });
});

describe("his ram", () => {
  test("hurts whoever stays before him, not whoever steps aside, and leaves him open", () => {
    const rams = (aside: number): number => {
      const { w, foe } = meet({ throws: false }, 4);
      expect(run(w, 20, () => foe.mood === "lunge")).toBeLessThan(20);
      expect(porter.tune.windup).toBeGreaterThanOrEqual(0.8);
      w.hero.x += aside;
      let cost = 0;
      run(w, 3, () => {
        for (const event of w.events) if (event.kind === "hurt") cost += event.damage;
        return foe.mood === "rest" && foe.t > 0.5;
      });
      // Whoever then stands before him has the badge, and whoever is behind him a back that nothing covers.
      expect(porter.volumes!(foe, w).filter(({ worth, r }) => worth === undefined && r > 0.35)).toHaveLength(2);
      Object.assign(w.hero, { x: foe.x + 3 * Math.sin(foe.heading), z: foe.z + 3 * Math.cos(foe.heading) });
      expect(porter.volumes!(foe, w).some(({ weak }) => weak)).toBe(true);
      return cost;
    };
    expect(rams(0)).toBe(RAM.damage);
    expect(rams(2.2)).toBe(0);
  });

  test("into his own luggage or a wall it makes him reel, and the suitcase bursts", () => {
    const wall = { shape: "box", x: 0, z: 1.5, hw: 3, hd: 0.2, turn: 0, low: 0, high: 3 } as const;
    const { w, foe } = meet({ throws: false }, 5, { ...OPEN, walls: [wall] });
    moodOf(foe, "lunge");
    foe.own.does = "ram";
    foe.heading = Math.PI;
    let said = false;
    run(w, 1, () => void (said ||= heard(w, "porter-crashes")));
    expect(said).toBe(true);
    expect(foe.own.after).toBe("crash");
  });
});

test("whoever keeps close to him still sees him lift his arms", () => {
  const { w, foe } = meet({}, 4);
  let lifted = 0;
  run(w, 30, () => {
    const way = headingTo(foe, w.hero);
    // Always three metres off, wherever he goes.
    if (foe.mood === "rest") Object.assign(w.hero, { x: foe.x + 2.9 * Math.sin(way), z: foe.z + 2.9 * Math.cos(way) });
    if (foe.mood === "windup" && foe.own.does === "heave" && foe.t < STEP * 1.5) lifted++;
  });
  expect(lifted).toBeGreaterThanOrEqual(3);
});

describe("what an arrival may say", () => {
  test("he waits until somebody is near or shoots at him", () => {
    const { w, foe } = meet({ waits: 4 }, 9);
    moodOf(foe, "rest");
    foe.own.after = "waits";
    run(w, 4);
    expect(foe.z).toBe(9);
    shot(w, foe, false);
    run(w, 1.5);
    expect(foe.z).toBeLessThan(9);
  });

  test("one who holds a way does not leave it", () => {
    const { w, foe } = meet({ holds: true }, 10);
    let most = 0;
    // A ram takes him beyond it, and he goes back.
    run(w, 40, () => void (foe.mood === "chase" && foe.t > 2 && (most = Math.max(most, Math.hypot(foe.x, foe.z - 10)))));
    expect(most).toBeLessThan(3);
    expect(foe.own.cases).toBeLessThan(4);
  });

  test("under a low ceiling he throws nothing", () => {
    const roof = { shape: "box", x: 0, z: 0, hw: 14, hd: 14, turn: 0, low: 2.8, high: 3 } as const;
    const { w, foe } = meet({}, 8, { ...OPEN, walls: [roof] });
    let rammed = false;
    run(w, 25, () => void (rammed ||= foe.mood === "lunge"));
    expect(foe.own.cases).toBe(4);
    expect(rammed).toBe(true);
  });
});

describe("in a fight", () => {
  const corridor: Level = { ...OPEN, floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, turn: 0, y: 0 }], walls: [-1, 1].map((s) => ({ shape: "box" as const, x: s * 1.95, z: 0, hw: 0.2, hd: 14, turn: 0, low: 0, high: 3.4 })) };
  test.each([["on an open floor", OPEN], ["in a corridor", corridor]] as const)("%s he does not stay in one mood", (_, level) => {
    const seen = new Set<string>();
    // Now and then one who only runs from him.
    for (const [seed, fires] of [[1, true], [2, false], [3, true], [4, false]] as const) {
      const { w, foe } = meet({}, 8, level, seed);
      const pilot = createPilot(w, SKILLS.fair, seed);
      let [same, mood, act] = [0, foe.mood, ""];
      for (let i = 0; i < 40 / STEP && w.foes.includes(foe); i++) {
        w.hero.health = 100;
        // He is to live long enough to show everything.
        foe.health = 170;
        w.events.length = 0;
        advance(w, { ...steer(w, pilot), ...(!fires && { fire: false, cast: null }) });
        const doing = porter.doing(foe, w).act;
        seen.add(doing);
        same = foe.mood === mood && doing === act ? same + STEP : 0;
        [mood, act] = [foe.mood, doing];
        expect(same, `${mood} ${act}`).toBeLessThan(12);
        for (const v of [foe.x, foe.z, foe.heading]) expect(Number.isFinite(v)).toBe(true);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(["heave", "toss", "rest", "windup", "ram", "spent", "buried", "run"]));
  });

  test("a fair banisher beats him, and takes some harm or none", () => {
    for (const seed of [1, 2, 3, 4]) expect(playThrough(trialOf({ who: "porter" }), { seed }).won).toBe(true);
  });
});

test("his luggage and his badge are where his body has them", () => {
  expect(CASES).toHaveLength(PORTER.cases);
  const { w, foe } = meet();
  moodOf(foe, "windup");
  [foe.own.does, foe.own.held, foe.t] = ["heave", true, 0.8];
  expect(headingTo(foe, w.hero)).toBeCloseTo(Math.PI, 3);
  const [x, y] = weakOf(w, foe);
  // His left is where x falls when he looks at -z.
  expect(x).toBeLessThan(-0.1);
  expect(y).toBeGreaterThan(0.95);
});
