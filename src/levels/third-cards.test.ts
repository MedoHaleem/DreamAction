import { describe, expect, test } from "vitest";
import { isHand, SPELL_NAMES, SPELLS, THIRD_SPELLS, type ThirdSpell, UPGRADED_SPELLS, withCard } from "../arena/cards";
import { weaponStats } from "../arena/weapons";
import { deal } from "./blows";
import { LEVELS } from "./index";
import { startMeeting } from "./meet";
import { advance, bring, createWorld, type Start } from "./play";
import { playThrough, SKILLS } from "./pilot";
import { dragOf, hangs, wayBackTo } from "./third-cards";
import { type Foe, type FoeName, hurt, type Level, type Orders, STAND, STEP, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train", title: "", about: "",
  parts: [{ name: "a", at: 0, line: "" }, { name: "b", at: 40, line: "" }],
  path: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 60 }],
  floors: [{ shape: "box", x: 0, z: 30, hw: 20, hd: 40, y: 0 }], walls: [],
  beats: [{ id: "end", part: 1, at: 59, idea: "", until: "now" }],
  ...more,
});
/** A world in which he holds the six third cards and has all three stars. */
const holding = (awake = false, more: Partial<Level> = {}, start: Start = {}): World => {
  const w = createWorld(plain(more), { hand: THIRD_SPELLS, ...(awake && { upgrades: [...THIRD_SPELLS] }), ...start });
  w.hero.lucidity = 3;
  w.events = [];
  return w;
};
const orders = (w: World, more: Partial<Orders> = {}): Orders => ({ ...STAND, eye: [w.hero.x, w.hero.y + 1.6, w.hero.z - 3], ...more });
const run = (w: World, seconds: number, more: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(w, orders(w, more));
};
const play = (w: World, spell: ThirdSpell, more: Partial<Orders> = {}): void => advance(w, orders(w, { ...more, cast: spell }));
const put = (w: World, x: number, z: number, who: FoeName = "intruder"): Foe => {
  const foe = bring(w, { who, x, z }, "end");
  foe.mood = "chase";
  return foe;
};
/** Holds them still, so that only the card is measured. */
const hold = (w: World, foes: readonly Foe[], seconds: number): void => {
  const at = foes.map(({ x, z }) => ({ x, z }));
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    foes.forEach((foe, n) => Object.assign(foe, at[n]!, { vx: 0, vz: 0, kx: 0, kz: 0, ...(foe.mood === "windup" || foe.mood === "lunge" ? { mood: "chase", t: 0 } : {}) }));
    w.hero.safe = 1;
    advance(w, orders(w));
  }
};
const did = (w: World, what: string): number => w.events.filter((event) => event.kind === "card" && event.what === what).length;
const lost = (foe: Foe, whole: number): number => whole - foe.health;

describe("the third hand", () => {
  test("a third card can be held beside any other", () => {
    expect(isHand(THIRD_SPELLS)).toBe(true);
    expect(isHand(withCard(withCard(SPELL_NAMES, "wish"), "milk"))).toBe(true);
    expect(isHand(["cranes", "minutes", "wish", "kite", "milk", "musicbox"])).toBe(false);
  });
  test("a scene ends whatever is at work, and nobody is left hanging", () => {
    const w = holding();
    const foe = put(w, 0, 6);
    foe.health = 900;
    run(w, 1);
    for (const spell of THIRD_SPELLS) {
      w.hero.lucidity = 3;
      w.hero.casting = null;
      w.hero.leap = null;
      play(w, spell);
      expect(w[spell], spell).not.toBeNull();
    }
    startMeeting(w, { beat: "end", hero: { x: 0, y: 0, z: 0, heading: 0 }, rises: 9, stages: 9, seconds: 9, again: 0 } as never);
    for (const spell of THIRD_SPELLS) expect(w[spell], spell).toBeNull();
    expect(hangs(w, foe)).toBe(false);
  });
});

describe("Five More Minutes", () => {
  test("takes him back to where he stood, with the health he had there", () => {
    const w = holding();
    run(w, 2);
    run(w, 4, { ahead: 1 });
    const far = w.hero.z;
    expect(far).toBeGreaterThan(8);
    hurt(w, 40, { x: 0, z: far + 1 });
    play(w, "minutes");
    expect(w.hero.lucidity).toBeLessThan(2.1);
    run(w, 0.7);
    expect(w.hero.z).toBeLessThan(1);
    expect(w.hero.on).not.toBeNull();
    expect(w.hero.health).toBe(100);
  });
  test("never gives less health than he has, and makes him wait", () => {
    const w = holding();
    w.hero.health = 30;
    run(w, 4.2);
    w.hero.health = 90;
    play(w, "minutes");
    run(w, 1);
    expect(w.hero.health).toBe(90);
    run(w, 3);
    w.events = [];
    play(w, "minutes");
    expect(w.events).toContainEqual({ kind: "fizzle", spell: "minutes", why: "busy" });
    run(w, 8);
    expect(w.minutes).toBeNull();
  });
  test("goes back only as far as nothing has closed behind him", () => {
    const wall = { shape: "box", id: "gate", x: 0, z: 5, hw: 20, hd: 0.2, low: 0, high: 4 } as const;
    const w = holding(false, { walls: [wall], off: ["gate"] });
    run(w, 3.5, { ahead: 1 });
    expect(w.hero.z).toBeGreaterThan(7);
    w.off.delete("gate");
    const way = wayBackTo(w, 4)!;
    expect(way.path.at(-1)!.z).toBeGreaterThan(5.4);
    w.off.add("gate");
    expect(wayBackTo(w, 4)!.path.at(-1)!.z).toBeLessThan(1);
  });
  test("has nothing to do right at the beginning", () => {
    const w = holding();
    play(w, "minutes");
    expect(w.minutes).toBeNull();
    expect(w.hero.lucidity).toBeCloseTo(3);
  });
  test("saves him out of a fall", () => {
    const w = holding(false, { floors: [{ shape: "box", x: 0, z: 0, hw: 5, hd: 6, y: 0, open: true }] });
    run(w, 1);
    for (let i = 0; i < 400 && w.hero.y > -2; i++) advance(w, orders(w, { ahead: 1 }));
    expect(w.hero.on).toBeNull();
    play(w, "minutes");
    run(w, 0.8);
    expect(w.hero.on).not.toBeNull();
    expect([w.hero.y, w.hero.health]).toEqual([0, 100]);
  });
  test("awakened it goes further, loads everything and leaves a burst", () => {
    const w = holding(true);
    run(w, 1);
    run(w, 5, { ahead: 1 });
    const foe = put(w, 1, w.hero.z + 1);
    const whole = foe.health;
    w.hero.shots = 0;
    w.hero.rounds.mirror = 0;
    play(w, "minutes");
    run(w, 0.8);
    expect(w.hero.z).toBeLessThan(1);
    expect(lost(foe, whole)).toBeCloseTo(UPGRADED_SPELLS.minutes.burst);
    expect([w.hero.shots, w.hero.rounds.mirror]).toEqual([weaponStats("lamplighter", false).shots, weaponStats("mirror", false).shots]);
  });
});

describe("Paper Cranes", () => {
  test("each strikes once, and none goes for who is far", () => {
    const w = holding();
    const [near, far] = [put(w, 0, 3), put(w, 0, 9)];
    [near.health, far.health] = [500, 500];
    play(w, "cranes");
    hold(w, [near, far], 9);
    expect(lost(near, 500)).toBeCloseTo(7 * SPELLS.cranes.damage);
    expect(far.health).toBe(500);
    expect(w.cranes).toBeNull();
  });
  test("those that struck nobody fold up after ten seconds", () => {
    const w = holding();
    play(w, "cranes");
    run(w, 9.8);
    expect(w.cranes!.flock.every(({ does }) => does === "rings")).toBe(true);
    run(w, 0.4);
    expect(w.cranes).toBeNull();
  });
  test("awakened there are ten, and each dives twice", () => {
    const w = holding(true);
    const foes = [put(w, 0, 3), put(w, 2.5, 0), put(w, -2.5, 0)];
    for (const foe of foes) foe.health = 500;
    play(w, "cranes");
    hold(w, foes, 9.8);
    expect(foes.reduce((sum, foe) => sum + lost(foe, 500), 0)).toBeCloseTo(20 * SPELLS.cranes.damage);
  });
});

describe("Make a Wish", () => {
  test("the star falls on the target, and hurts the others less", () => {
    const w = holding();
    const [foe, other] = [put(w, 0, 8), put(w, 1.6, 8)];
    [foe.health, other.health] = [500, 500];
    play(w, "wish");
    hold(w, [foe, other], 1.4);
    expect(foe.health).toBe(500);
    hold(w, [foe, other], 0.3);
    expect([lost(foe, 500), lost(other, 500)]).toEqual([150, 40]);
  });
  test("one who is quick at the last moment gets away from it, but not once it is awake", () => {
    for (const awake of [false, true]) {
      const w = holding(awake);
      const foe = put(w, 0, 8);
      foe.health = 900;
      play(w, "wish");
      hold(w, [foe], 1.2);
      foe.x = 6;
      hold(w, [foe], 2);
      // Awakened, both small stars come down on the only one there is.
      expect(lost(foe, 900)).toBe(awake ? 150 + 2 * 40 : 0);
    }
  });
  test("needs somebody to fall on", () => {
    const w = holding();
    play(w, "wish");
    expect(w.wish).toBeNull();
    expect(w.hero.lucidity).toBeCloseTo(3);
  });
});

describe("The Kite", () => {
  test("holds one in the air with its weak spot open, and drops it", () => {
    const w = holding();
    const foe = put(w, 0, 6);
    foe.health = 500;
    play(w, "kite");
    run(w, 1);
    expect(foe.y).toBeCloseTo(SPELLS.kite.high);
    expect(hangs(w, foe)).toBe(true);
    expect(foe.lit).toBeGreaterThan(w.time);
    const at = foe.x;
    run(w, 2);
    expect([foe.x, w.hero.health]).toEqual([at, 100]);
    run(w, 1);
    expect(w.kite).toBeNull();
    expect(foe.y).toBeCloseTo(0);
    expect(foe.on).not.toBeNull();
    expect(lost(foe, 500)).toBeCloseTo(25);
  });
  test("lifts less high under a ceiling, and not at all under a very low one", () => {
    for (const [high, lifts] of [[3, true], [2.4, false]] as const) {
      const w = holding(false, { walls: [{ shape: "box", tag: "ceiling", x: 0, z: 6, hw: 3, hd: 3, low: high, high: high + 0.5 }] });
      const foe = put(w, 0, 6);
      play(w, "kite");
      run(w, 1);
      expect(foe.y > 0.5).toBe(lifts);
      expect(foe.y).toBeLessThan(1.3);
    }
  });
  test("a boss is only dazed", () => {
    const w = holding();
    const boss = put(w, 0, 6, "stoker");
    const whole = boss.health;
    play(w, "kite");
    run(w, 0.5);
    expect(boss.y).toBeCloseTo(0);
    expect(boss.mood).toBe("stagger");
    expect(lost(boss, whole)).toBeGreaterThan(10);
  });
  test("one that falls in the air lets the kite go", () => {
    const w = holding();
    const foe = put(w, 0, 6);
    play(w, "kite");
    run(w, 1);
    deal(w, foe, "slam", { points: 9999 });
    run(w, 0.1);
    expect(w.kite).toBeNull();
  });
  test("awakened the tail takes two more, and the drop hurts all around", () => {
    const w = holding(true);
    const foes = [put(w, 0, 6), put(w, 1.5, 6), put(w, -1.5, 6), put(w, 0, 8.4)];
    for (const foe of foes) foe.health = 500;
    play(w, "kite");
    expect(w.kite!.held).toHaveLength(3);
    const rest = foes.filter((foe) => !hangs(w, foe));
    hold(w, rest, 3.8);
    expect(foes.map((foe) => Math.round(lost(foe, 500)))).toEqual([25, 25, 25, 25]);
  });
});

describe("Warm Milk", () => {
  test("heals him while he stays by it", () => {
    const w = holding();
    w.hero.health = 20;
    play(w, "milk");
    run(w, 6.2);
    expect(w.milk).toBeNull();
    expect(w.hero.health).toBeGreaterThan(20 + 44);
    expect(w.hero.health).toBeLessThan(20 + 49);
    const away = holding();
    away.hero.health = 20;
    play(away, "milk");
    run(away, 6, { ahead: 1 });
    expect(away.hero.health).toBeLessThan(32);
  });
  test("a blow stills it for a moment", () => {
    const w = holding();
    w.hero.health = 50;
    play(w, "milk");
    run(w, 1);
    hurt(w, 10, { x: 0, z: 1 });
    const { health } = w.hero;
    run(w, 1.4);
    expect(w.hero.health).toBe(health);
    run(w, 1);
    expect(w.hero.health).toBeGreaterThan(health + 5);
  });
  test("awakened, what is too much becomes a shield that takes the next blows", () => {
    const w = holding(true);
    play(w, "milk");
    run(w, 8.2);
    expect(w.hero.shield).toBeCloseTo(30);
    w.hero.safe = 0;
    hurt(w, 10, { x: 0, z: 1 });
    expect(w.hero.health).toBe(100);
    expect(w.hero.shield).toBeLessThan(21);
    w.hero.safe = 0;
    hurt(w, 40, { x: 0, z: 1 });
    expect(w.hero.shield).toBe(0);
    expect(w.hero.health).toBeLessThan(90);
    expect(w.hero.health).toBeGreaterThan(50);
  });
});

describe("Music Box", () => {
  /** He looks at the floor before them, and the box comes down there. */
  const look = { pitch: 0.3 };
  test("whoever hears it dances and does not strike", () => {
    const w = holding();
    const foes = [put(w, 0, 3), put(w, 2, 4), put(w, -2, 4)];
    play(w, "musicbox", look);
    run(w, 4.9);
    expect(w.hero.health).toBe(100);
    expect(foes.every((foe) => foe.id in w.musicbox!.dancers)).toBe(true);
    run(w, 6);
    expect(w.musicbox).toBeNull();
    expect(w.hero.health).toBeLessThan(100);
  });
  test("a dancer who loses a third of its health stops, and is not caught again", () => {
    const w = holding();
    const foe = put(w, 0, 6);
    const whole = foe.health;
    play(w, "musicbox", look);
    run(w, 1);
    deal(w, foe, "shot", { points: whole * 0.2 });
    run(w, 0.5);
    expect(foe.id in w.musicbox!.dancers).toBe(true);
    deal(w, foe, "shot", { points: whole * 0.2 });
    run(w, 0.5);
    expect(foe.id in w.musicbox!.dancers).toBe(false);
    expect(did(w, "caught")).toBe(1);
    expect(did(w, "away")).toBe(1);
  });
  test("a boss only slows down", () => {
    const w = holding();
    const boss = put(w, 0, 7, "stoker");
    play(w, "musicbox", look);
    run(w, 1);
    expect(w.musicbox!.dancers).toEqual({});
    expect(dragOf(w, boss)).toBe(SPELLS.musicbox.slows);
    run(w, 5);
    expect(dragOf(w, boss)).toBe(1);
  });
  test("awakened, the last note strikes all who heard it", () => {
    const w = holding(true);
    const foes = [put(w, 0, 6), put(w, 3, 6)];
    for (const foe of foes) foe.health = 500;
    play(w, "musicbox", look);
    run(w, 7.1);
    expect(foes.map((foe) => lost(foe, 500))).toEqual([30, 30]);
  });
});

test("the machine gets through a night with the third hand", () => {
  const { won, falls } = playThrough(LEVELS.street, { skill: SKILLS.good, seed: 3, arsenal: true, hand: THIRD_SPELLS });
  expect(won).toBe(true);
  expect(falls).toBeLessThan(40);
}, 120_000);
