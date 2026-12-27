import { describe, expect, test } from "vitest";
import { type BossOwn, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes, DAZED, hasPiece, press, snap } from "./boss";
import { barOf, BROKEN, FORM, isBetween, tuneOf } from "./bars";
import { FOES } from "./foes";
import { fell } from "./blows";
import { isAloft, shoot, strike } from "./hits";
import { advance, bring, createWorld, settleRise } from "./play";
import { trialOf } from "./trial";
import { ahead, type Foe, type FoeKind, layZone, type Level, moodOf, STAND, strikeUp, type Volume, type World } from "./world";

/** Pieces that break off a boss, the daze that follows, and what the level's own danger does to it. */

const plan: BossPlan = {
  attacks: { hit: { seconds: 2, warn: 1, step: () => {} } }, keeps: 3, pause: [1], falters: 200, hide: 0.4,
  pieces: { left: { health: 100 }, right: { health: 100, gives: 0.25 } },
};
/** The Stoker's body with pieces of the test's own on it: no boss of the game has to stay as it is for this. */
function fight(pieces: Volume[] = []): { w: World; foe: Foe<BossOwn>; done: () => void } {
  const level: Level = { ...trialOf({ who: "stoker" }), beats: [{ id: "none", part: 0, at: 99, idea: "" }] };
  const w = createWorld(level);
  const foe = bring(w, { who: "stoker", x: 0, z: 0, heading: Math.PI }, "none") as Foe<BossOwn>;
  foe.own = { ...foe.own, ...bossOwn({}, plan.pieces) };
  moodOf(foe, "chase");
  const kind = FOES.stoker as { -readonly [K in keyof FoeKind]: FoeKind[K] };
  const { takes, volumes, boss } = kind;
  kind.boss = { ...boss!, plan };
  kind.takes = (world, one, blow) => bossTakes(world, one, blow);
  kind.volumes = (one) => [{ ...ahead(one, 0, 0, 1.5), r: 0.8 }, ...pieces.filter(({ piece }) => hasPiece(one, piece!))];
  return { w, foe, done: () => void Object.assign(kind, { takes, volumes, boss }) };
}
const shot = (points: number, pieces?: Record<string, number>) => ({ points, weak: false, by: "shot" as const, ...(pieces && { pieces }) });

describe("pieces of a boss", () => {
  test("half of what a piece takes goes through, and what is too much for it is lost", () => {
    const { w, foe, done } = fight();
    expect(bossTakes(w, foe, shot(0, { left: 60 }))).toBe(30);
    expect(foe.own.pieces.left).toBe(40);
    expect(bossTakes(w, foe, shot(0, { left: 1000 }))).toBe(20);
    expect(bossTakes(w, foe, shot(0, { left: 1000 }))).toBe(0);
    expect(bossTakes(w, foe, shot(0, { right: 40 }))).toBe(10);
    done();
  });
  test("as one breaks it is dazed for a moment, keeps its armour, and says so", () => {
    const { w, foe, done } = fight();
    foe.attack = "hit";
    layZone(w, foe, foe, { kind: "x", r: 3, warn: 1, lasts: 1, damage: 9 });
    w.events.length = 0;
    snap(w, foe, "left");
    expect([foe.mood, foe.attack, foe.own.dazed, w.zones.length]).toEqual(["stagger", null, DAZED.breaks, 0]);
    expect(w.events.filter(({ kind }) => kind === "piece")).toHaveLength(1);
    expect(bossTakes(w, foe, shot(10))).toBeCloseTo(4);
    foe.t = DAZED.breaks / 2;
    expect(bossDoing(foe)).toEqual({ act: "stagger", t: FOES.stoker.tune.stagger / 2 });
    foe.t = DAZED.breaks;
    bossMind(w, foe, 0.02);
    expect([foe.mood, foe.own.dazed]).toEqual(["chase", null]);
    done();
  });
  test("what it has suffered at its weak spot is kept across a mark, and faltering ends before the next phase begins", () => {
    const { w, foe, done } = fight();
    foe.own.sore = 150;
    foe.health = FOES.stoker.tune.health * 0.6;
    bossMind(w, foe, 0.02);
    expect([foe.own.phase, foe.own.sore]).toEqual([1, 150]);
    bossTakes(w, foe, { points: 60, weak: true, by: "shot" });
    expect([foe.mood, foe.own.dazed]).toEqual(["stagger", null]);
    foe.health = FOES.stoker.tune.health * 0.3;
    foe.t = 1;
    bossMind(w, foe, 0.02);
    expect(foe.own.phase).toBe(1);
    foe.t = 9;
    bossMind(w, foe, 0.02);
    expect(foe.own.phase).toBe(2);
    done();
  });
  test("the level's danger costs it the same whatever he carries, and never fells it", () => {
    const { w, foe, done } = fight();
    const before = foe.health;
    press(w, foe, 90);
    expect([before - foe.health, foe.own.dazed]).toEqual([90, DAZED.pressed]);
    foe.health = 20;
    press(w, foe, 90);
    expect(foe.health).toBe(1);
    done();
  });
  test("a shot meets the piece that lies on it, and a burst all that lie in it", () => {
    for (const weapon of ["lamplighter", "toy"] as const) {
      const { w, foe, done } = fight([{ x: 0.5, y: 1.5, z: -1.2, r: 0.3, weak: true, piece: "left" }, { x: -0.6, y: 1.5, z: -1.2, r: 0.3, weak: true, piece: "right" }]);
      Object.assign(w.hero, { x: 0.5, y: 0, z: -7, yaw: 0, pitch: 0, weapon });
      const before = foe.health;
      shoot(w, [0.5, 1.5, -10]);
      expect(foe.own.pieces.left).toBeLessThan(100);
      if (weapon === "lamplighter") expect([foe.own.pieces.left, foe.own.pieces.right, before - foe.health]).toEqual([80, 100, 10]);
      else expect(foe.own.pieces.right).toBeLessThan(90);
      done();
    }
  });
});

describe("a boss with two bars", () => {
  /** The Stoker, if he had a second form that is quicker and has pieces of its own. */
  function twice(run: (w: World, foe: Foe<BossOwn>) => void, turns = false): void {
    const kind = FOES.stoker as { -readonly [K in keyof FoeKind]: FoeKind[K] };
    const { boss, think, tune } = kind;
    kind.boss = { ...boss!, plan, bars: [{ title: "One", health: tune.health, marks: boss!.marks }, { title: "Two", health: 700, marks: [0.5], tune: { ...tune, speed: 9 } }], turned: (_, foe) => void (foe.own.pieces = { tail: 50 }) };
    kind.think = (w, foe, dt) => bossMind(w, foe, dt);
    const base = trialOf({ who: "stoker" });
    const w = createWorld({
      ...base,
      beats: turns
        ? [{ id: "one", part: 0, idea: "", until: { flag: BROKEN } }, { id: "way", part: 0, after: "one", idea: "", until: { seconds: 1 } }, { id: "two", part: 0, after: "way", idea: "", turns: { x: 3, y: 0, z: 2 } }]
        : [{ id: "one", part: 0, idea: "" }],
    });
    const foe = bring(w, { who: "stoker", x: 0, z: 0 }, "one") as Foe<BossOwn>;
    moodOf(foe, "chase");
    try {
      run(w, foe);
    } finally {
      Object.assign(kind, { boss, think });
    }
  }
  const wait = (w: World, seconds: number): void => {
    for (let i = 0; i < seconds * 60; i++) advance(w, STAND);
  };

  test("breaks as the first is empty: what was too much is lost, and nothing hurts either of them", () => {
    twice((w, foe) => {
      [w.sight, w.hero.lucidity] = [{ x: 0, y: 0, z: 0, t: 1, lasts: 6 } as World["sight"], 1];
      layZone(w, foe, foe, { kind: "x", r: 3, warn: 1, lasts: 1, damage: 9 });
      strike(w, foe, { points: 99_999, weak: true }, [0, 0, 1]);
      expect([w.foes.length, foe.health, isBetween(foe), isAloft(foe), w.zones.length, w.hero.lucidity, w.felled]).toEqual([1, 1, true, true, 0, 2, 0]);
      expect(bossDoing(foe).act).toBe("breaks");
      press(w, foe, 100);
      fell(w, foe, false, "collapse");
      expect([w.foes.length, foe.health, foe.mood]).toEqual([1, 1, "rest"]);
    });
  });
  test("turns by itself where no beat of the level tells it to, and falls with its last bar", () => {
    twice((w, foe) => {
      foe.own.sore = 90;
      strike(w, foe, { points: 99_999, weak: false }, [0, 0, 1]);
      wait(w, FORM.alone + 0.1);
      expect([barOf(foe).title, foe.health, tuneOf(foe).speed, foe.own.sore, foe.own.pieces]).toEqual(["Two", 700, 9, 0, { tail: 50 }]);
      expect(bossDoing(foe).act).toBe("shows");
      wait(w, FORM.shows);
      expect(foe.own.shows).toBeLessThanOrEqual(0);
      foe.health = 300;
      strikeUp(w, foe, null);
      bossMind(w, foe, 0.01);
      expect(foe.own.phase).toBe(1);
      strike(w, foe, { points: 99_999, weak: false }, [0, 0, 1]);
      expect(w.foes).toHaveLength(0);
    });
  });
  test("comes again where the beat of the second arena says, and that beat ends with its fall", () => {
    twice((w, foe) => {
      wait(w, 0.1);
      expect(w.beats.one!.done).toBeNull();
      strike(w, foe, { points: 99_999, weak: false }, [0, 0, 1]);
      wait(w, 0.5);
      expect([w.beats.one!.done === null, w.beats.way!.done, isBetween(foe)]).toEqual([false, null, true]);
      wait(w, 0.8);
      expect([isBetween(foe), foe.beat, foe.x, foe.z, w.beats.two!.done]).toEqual([false, "two", 3, 2, null]);
      strike(w, foe, { points: 99_999, weak: false }, [0, 0, 1]);
      wait(w, 0.1);
      expect([w.beats.two!.done === null, w.won === null]).toEqual([false, false]);
    }, true);
  });
});

describe("the Mirror", () => {
  test("goes off a wall, and meets a back that is turned to it", () => {
    const level: Level = { ...trialOf({ who: "teeth" }), beats: [{ id: "none", part: 0, at: 99, idea: "" }], walls: [{ shape: "box", x: 0, z: 6, hw: 2, hd: 0.2, turn: Math.PI / 4, low: 0, high: 4 }] };
    const hits = (["mirror", "lamplighter"] as const).map((weapon) => {
      const w = createWorld(level);
      for (const side of [-1, 1]) moodOf(bring(w, { who: "intruder", x: side * 4, z: 5.8, heading: 0 }, "none"), "chase");
      Object.assign(w.hero, { x: 0, y: 0, z: -2, yaw: 0, pitch: 0, weapon });
      shoot(w, [0, 1.2, -5]);
      const event = w.events.find((one) => one.kind === "shot");
      return { lost: w.foes.reduce((sum, foe) => sum + FOES.intruder.tune.health - foe.health, 0), bounces: event?.kind === "shot" ? (event.bounces ?? []).length : 0 };
    });
    expect(hits[0]!.lost).toBeGreaterThan(0);
    expect(hits[0]!.bounces).toBeGreaterThan(0);
    expect(hits[1]).toEqual({ lost: 0, bounces: 0 });
  });
  test("flies on for as many walls as it has bounces, and no further", () => {
    const wall = (z: number): Level["walls"][number] => ({ shape: "box", x: 0, z, hw: 20, hd: 0.2, low: 0, high: 4 });
    const w = createWorld({ ...trialOf({ who: "teeth" }), beats: [{ id: "none", part: 0, at: 99, idea: "" }], walls: [wall(-6), wall(6)] });
    Object.assign(w.hero, { x: 0, y: 0, z: 0, yaw: 0.2, pitch: 0, weapon: "mirror" });
    shoot(w, [0, 1.5, -2]);
    const event = w.events.find((one) => one.kind === "shot");
    expect(event?.kind === "shot" && event.bounces?.map(({ hit }) => hit)).toEqual(["stone", "stone"]);
    advance(w, STAND);
  });
});

describe("settleRise", () => {
  test("exits rise quietly without mutating w.meet or emitting events", () => {
    const level: Level = { ...trialOf({ who: "leviathan" }), beats: [{ id: "none", part: 0, at: 99, idea: "" }] };
    const w = createWorld(level);
    const foe = bring(w, { who: "leviathan", x: 0, z: 0, heading: Math.PI }, "none") as Foe<BossOwn>;
    const meet = {
      plan: { beat: "none", lasts: 5, stages: 0, hero: { x: 0, y: 0, z: -8, heading: 0 }, rises: 0, again: 0, doing: () => ({ act: "idle", t: null }) },
      t: 1, staged: true, risen: true, told: 0, skips: false,
    };
    w.meet = meet;
    const before = [...w.events];
    const eventsRef = w.events;
    settleRise(w, foe);
    expect(foe.mood).toBe("chase");
    expect(w.meet).toBe(meet);
    expect(w.events).toBe(eventsRef);
    expect(w.events).toEqual(before);
  });
});
