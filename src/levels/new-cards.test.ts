import { describe, expect, test } from "vitest";
import { ALL_SPELLS, isHand, NEW_SPELLS, type NewSpell, nextOf, sharing, SPELL_NAMES, SPELLS, THIRD_SPELLS, UPGRADED_SPELLS, withCard } from "../arena/cards";
import { followHand, rollUpgradeChoices, UPGRADES, type UpgradeId } from "../arena/upgrades";
import { deal } from "./blows";
import { LEVELS } from "./index";
import { startMeeting } from "./meet";
import { fooledBy } from "./new-cards";
import { advance, bring, chooseUpgrade, createWorld, maySwap, type Start, swapCard } from "./play";
import { playThrough, SKILLS } from "./pilot";
import { boldness, type Foe, type FoeName, layZone, type Level, type Orders, STAND, STEP, throwBolt, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train", title: "", about: "",
  parts: [{ name: "a", at: 0, line: "" }, { name: "b", at: 40, line: "" }],
  path: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 60 }],
  floors: [{ shape: "box", x: 0, z: 30, hw: 20, hd: 40, y: 0 }], walls: [],
  beats: [{ id: "end", part: 1, at: 59, idea: "", until: "now" }],
  ...more,
});
/** A world in which he holds the six new cards and has all three stars. */
const holding = (awake = false, more: Partial<Level> = {}, start: Start = {}): World => {
  const w = createWorld(plain(more), { hand: NEW_SPELLS, ...(awake && { upgrades: [...NEW_SPELLS] }), ...start });
  w.hero.lucidity = 3;
  w.events = [];
  return w;
};
const orders = (w: World, more: Partial<Orders> = {}): Orders => ({ ...STAND, eye: [w.hero.x, w.hero.y + 1.6, w.hero.z - 3], ...more });
const run = (w: World, seconds: number, more: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(w, orders(w, more));
};
const play = (w: World, spell: NewSpell, more: Partial<Orders> = {}): void => advance(w, orders(w, { ...more, cast: spell }));
/** One that stands where it is put and is awake; its own mind is what the level gives it. */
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

describe("the hand", () => {
  test("the three cards of a key cost the same, and one leads to the next", () => {
    for (const [i, first] of SPELL_NAMES.entries()) {
      expect(sharing(first)).toEqual([first, NEW_SPELLS[i], THIRD_SPELLS[i]]);
      for (const spell of sharing(first)) {
        expect(SPELLS[spell].cost).toBe(SPELLS[first].cost);
        expect(sharing(spell)).toEqual(sharing(first));
        expect(nextOf(nextOf(nextOf(spell)))).toBe(spell);
      }
    }
    expect(NEW_SPELLS.map(nextOf)).toEqual(THIRD_SPELLS);
    expect(new Set(ALL_SPELLS).size).toBe(18);
  });
  test("a hand has one card for every key, each in its place", () => {
    expect(isHand(SPELL_NAMES)).toBe(true);
    expect(isHand(withCard(SPELL_NAMES, "lamp"))).toBe(true);
    for (const wrong of [null, "sight", [], [...SPELL_NAMES].reverse(), ["walker", "sight", "lamp", "moon", "catcher", "sheep"], [...SPELL_NAMES, "moon"]]) expect(isHand(wrong)).toBe(false);
  });
  test("only what he holds can be played", () => {
    const w = createWorld(plain());
    w.hero.lucidity = 3;
    play(w, "walker");
    expect([w.walker, w.hero.lucidity]).toEqual([null, 3]);
    expect(swapCard(w, "walker")).toBe(false); // the night has begun
    const other = createWorld(plain());
    expect(swapCard(other, "walker")).toBe(true);
    expect(swapCard(other, "walker")).toBe(false);
    play(other, "walker");
    expect(other.walker).not.toBeNull();
    expect(other.hero.lucidity).toBeCloseTo(0);
  });
  test("an awakening stays with its card, and what is laid aside does not make the night bolder", () => {
    const w = createWorld(plain(), { upgrades: ["sight", "toy"] });
    expect(boldness(w)).toBe(2);
    swapCard(w, "walker");
    expect([boldness(w), w.upgrades.has("walker"), w.upgrades.has("sight")]).toEqual([1, false, true]);
    swapCard(w, "sight");
    expect(boldness(w)).toBe(2);
    w.hero.lucidity = 3;
    advance(w, orders(w, { cast: "sight" }));
    expect(w.sight?.upgraded).toBe(true);
  });
  test("only cards in his hand are offered", () => {
    let n = 0;
    const rng = (): number => (n = (n * 16807 + 7) % 2147483647) / 2147483647;
    const hand = withCard(withCard(SPELL_NAMES, "moon"), "sheep");
    for (let i = 0; i < 60; i++) for (const id of rollUpgradeChoices(new Set(), rng, 3, hand)) expect(UPGRADES[id].kind === "weapon" || hand.includes(id as never)).toBe(true);
  });
  test("what is on the table follows the hand, and swapping to and fro is no new roll", () => {
    const w = createWorld(plain(), { part: 1, choices: ["sight", "toy", "angel"] });
    expect(maySwap(w)).toBe(true);
    swapCard(w, "walker");
    expect(w.pendingChoices).toEqual(["walker", "toy", "angel"]);
    swapCard(w, "minutes");
    expect(w.pendingChoices).toEqual(["minutes", "toy", "angel"]);
    swapCard(w, "sight");
    expect(w.pendingChoices).toEqual(["sight", "toy", "angel"]);
    swapCard(w, "thread");
    expect(w.pendingChoices).toEqual(["sight", "toy", "angel"]);
    // Swapping still leaves him his choice.
    expect(chooseUpgrade(w, "toy")).toBe(true);
    run(w, 0.1);
    expect(maySwap(w)).toBe(false);
  });
  test("a card that is awake already makes room for another, and an empty table is cleared", () => {
    const hand = withCard(SPELL_NAMES, "walker");
    expect(followHand(["sight", "toy"], "walker", new Set(["walker"]), hand)).toEqual(["embrace", "toy"]);
    const all = new Set<UpgradeId>([...(Object.keys(UPGRADES) as UpgradeId[])].filter((id) => id !== "sight"));
    const w = createWorld(plain(), { part: 1, choices: ["sight"], upgrades: all });
    swapCard(w, "walker");
    expect(w.pendingChoices).toBeNull();
  });
  test("a scene ends whatever is at work", () => {
    const w = holding();
    put(w, 0, 6);
    put(w, 2, 6);
    for (const spell of NEW_SPELLS) {
      w.hero.lucidity = 3;
      play(w, spell);
      expect(w[spell], spell).not.toBeNull();
      w.hero.casting = null;
      w.hero.leap = null;
    }
    startMeeting(w, { beat: "end", hero: { x: 0, y: 0, z: 0, heading: 0 }, rises: 9, stages: 9, seconds: 9, again: 0 } as never);
    for (const spell of NEW_SPELLS) expect(w[spell], spell).toBeNull();
  });
});

describe("Sleepwalker", () => {
  test("nightmares go for the double, and he loses nothing", () => {
    const w = holding();
    const foes = [put(w, -2, 9), put(w, 2, 9)];
    play(w, "walker");
    const [double] = w.walker!.doubles;
    // He goes away from it, and they do not follow.
    run(w, 2.5, { ahead: -1 });
    expect(double!.body.z).toBeGreaterThan(3);
    for (const foe of foes) expect(Math.hypot(foe.x - double!.body.x, foe.z - double!.body.z)).toBeLessThan(Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z));
    run(w, 3);
    expect(w.hero.health).toBe(100);
    expect(did(w, "burst")).toBe(1);
  });
  test("it takes the blows, bursts when it has had enough, and hurts who stands there", () => {
    const w = holding();
    const foe = put(w, 0, 4);
    const { health } = foe;
    play(w, "walker");
    w.walker!.doubles[0]!.body.health = 1;
    run(w, 3);
    expect(did(w, "hurt")).toBeGreaterThan(0);
    expect(did(w, "burst")).toBe(1);
    expect(foe.health).toBeLessThan(health);
    expect(w.lostHealth === 0 || w.time > 2).toBe(true);
  });
  test("a shot beside one shows it who is real, but not the awakened doubles' prey", () => {
    for (const awake of [false, true]) {
      const w = holding(awake);
      const foe = put(w, 1.5, 1.5);
      put(w, 0, 9);
      play(w, "walker");
      run(w, 0.2);
      expect(foe.fooled).toBeTruthy();
      w.hero.drawing = 0;
      advance(w, orders(w, { fire: true, yaw: Math.PI }));
      expect(w.fired).toBe(1);
      if (foe.mood === "chase") {
        run(w, 0.05);
        expect(Boolean(foe.fooled)).toBe(awake);
      }
      expect(w.walker!.doubles).toHaveLength(awake ? 2 : 1);
    }
  });
  test("something thrown ends at the double, and it stops at an edge", () => {
    const w = holding(false, { floors: [{ shape: "box", x: 0, z: 0, hw: 5, hd: 4, y: 0 }] });
    const foe = put(w, 0, 3.8);
    foe.asleep = 99;
    play(w, "walker");
    run(w, 1);
    const { body } = w.walker!.doubles[0]!;
    throwBolt(w, foe, { x: 0, y: 1.2, z: body.z + 1.5 }, { vx: 0, vy: 0, vz: -10 }, { kind: "ball", damage: 10 });
    run(w, 0.4);
    expect([w.bolts.length, body.health, w.hero.health]).toEqual([0, 50, 100]);
    run(w, 2.5);
    expect(body.z).toBeLessThanOrEqual(4);
    expect(body.y).toBe(0);
  });
  test("a boss is fooled for a moment only", () => {
    const w = holding();
    const boss = put(w, 0, 9, "marionette");
    play(w, "walker");
    Object.assign(boss, { mood: "chase", attack: null });
    expect(fooledBy(w, boss)).not.toBeNull();
    w.walker!.t = 1.6;
    Object.assign(boss, { mood: "chase", attack: null });
    expect(fooledBy(w, boss)).toBeNull();
  });
});

describe("Moonstep", () => {
  test("takes him ten metres to where he looks, unhurt, and strikes who is in the way", () => {
    const w = holding();
    const [near, far] = [put(w, 0.4, 5), put(w, 6, 5)];
    const before = [near.health, far.health];
    play(w, "moon");
    run(w, 0.5);
    expect(w.hero.z).toBeGreaterThan(9);
    expect(w.hero.z).toBeLessThan(10.5);
    expect(near.health).toBeCloseTo(before[0]! - 22);
    expect(far.health).toBe(before[1]);
    expect(w.hero.lucidity).toBeCloseTo(2);
    // He stands where he came out.
    const { z } = w.hero;
    run(w, 0.3);
    expect(w.hero.z).toBeCloseTo(z, 1);
  });
  test("goes no further than a wall, a gate of bars or a gap, and costs nothing when there is no way", () => {
    const wall = { shape: "box", x: 0, z: 6, hw: 20, hd: 0.2, low: 0, high: 4 } as const;
    for (const more of [{ walls: [wall] }, { walls: [{ ...wall, see: true }] }, { floors: [{ shape: "box", x: 0, z: 0, hw: 20, hd: 6, y: 0 }, { shape: "box", x: 0, z: 12, hw: 20, hd: 4, y: 0 }] }] as Partial<Level>[]) {
      const w = holding(false, more);
      play(w, "moon");
      run(w, 0.5);
      expect(w.hero.z).toBeGreaterThan(3);
      expect(w.hero.z).toBeLessThan(6.1);
    }
    const w = holding(false, { walls: [{ ...wall, z: 1 }] });
    play(w, "moon");
    expect([w.moon, w.hero.lucidity]).toEqual([null, 3]);
    expect(w.events.some((event) => event.kind === "fizzle" && event.why === "target")).toBe(true);
  });
  test("tears him loose from whatever snares him", () => {
    const w = holding();
    w.hero.snared = 3;
    w.hero.pinned = { x: 0, y: 0, z: 0, t: 3 };
    play(w, "moon");
    run(w, 0.4);
    expect([w.hero.snared, w.hero.pinned]).toEqual([0, null]);
    expect(w.hero.z).toBeGreaterThan(8);
  });
  test("Full Moon: a blow where he comes out, and once back for nothing", () => {
    const w = holding(true);
    const foe = put(w, 1.5, 13);
    const { health } = foe;
    play(w, "moon");
    run(w, 0.7);
    expect(w.hero.z).toBeGreaterThan(12);
    expect(foe.health).toBeLessThan(health);
    expect(w.hero.lucidity).toBeCloseTo(2);
    play(w, "moon", { yaw: 1 });
    run(w, 0.7);
    expect(Math.abs(w.hero.z)).toBeLessThan(0.8);
    expect(w.hero.lucidity).toBeCloseTo(2);
    expect(w.moon?.open ?? false).toBe(false);
  });
});

describe("Golden Thread", () => {
  test("needs two, and lets the others feel half", () => {
    const alone = holding();
    put(alone, 0, 5);
    play(alone, "thread");
    expect([alone.thread, alone.hero.lucidity]).toEqual([null, 3]);

    const w = holding();
    const foes = [put(w, 0, 5), put(w, 3, 5), put(w, -3, 5)];
    foes[0]!.health = 500;
    play(w, "thread");
    expect(w.thread!.ids).toHaveLength(3);
    const before = foes.map(({ health }) => health);
    // Hold fire on the first one only.
    const stars = w.hero.lucidity;
    w.thread!.owed.push({ from: foes[0]!.id, points: 20 });
    hold(w, foes, 0.05);
    expect(foes.map(({ health }, i) => before[i]! - health)).toEqual([0, 10, 10]);
    expect(w.hero.lucidity).toBe(stars);
    hold(w, foes, 6.1);
    expect(w.thread).toBeNull();
    expect(did(w, "ends")).toBe(1);
  });
  test("a shot at one is felt by the others", () => {
    const w = holding();
    const foes = [put(w, 0, 6), put(w, 4, 6)];
    play(w, "thread");
    const before = foes.map(({ health }) => health);
    run(w, 0.3);
    advance(w, orders(w, { fire: true, eye: [w.hero.x, 1.4, w.hero.z - 3] }));
    run(w, 0.1);
    const lost = foes.map(({ health }, i) => before[i]! - health);
    expect(lost[0]).toBeGreaterThan(0);
    expect(lost[1]).toBeCloseTo(lost[0]! / 2);
  });
  test("Woven Fate: when one falls, the others are jolted", () => {
    const w = holding(true);
    const foes = [put(w, 0, 5), put(w, 3, 5), put(w, -3, 5)];
    foes[0]!.health = 1;
    for (const foe of foes.slice(1)) foe.health = 500;
    play(w, "thread");
    w.thread!.owed.push({ from: foes[1]!.id, points: 10 });
    hold(w, foes, 0.1);
    expect(w.foes).not.toContain(foes[0]);
    expect(did(w, "jolt")).toBe(2);
    expect(foes[2]!.health).toBeCloseTo(500 - 6.5 - 24);
  });
});

describe("Dreamcatcher", () => {
  test("throws back what comes from the front, and nothing from behind", () => {
    const w = holding();
    const foe = put(w, 0, 9);
    foe.asleep = 99;
    const { health } = foe;
    play(w, "catcher");
    throwBolt(w, foe, { x: 0, y: 1.2, z: 6 }, { vx: 0, vy: 0, vz: -25 }, { kind: "ball", damage: 10 });
    run(w, 0.9);
    expect([w.hero.health, did(w, "caught"), did(w, "hit"), w.catcher!.left]).toEqual([100, 1, 1, 9]);
    expect(foe.health).toBeCloseTo(health - 15);
    throwBolt(w, foe, { x: 0, y: 1.2, z: -4 }, { vx: 0, vy: 0, vz: 25 }, { kind: "ball", damage: 10 });
    run(w, 0.4);
    expect(w.hero.health).toBeLessThan(100);
  });
  test("catches a ring that runs along the floor", () => {
    const w = holding();
    const foe = put(w, 0, 8);
    foe.asleep = 99;
    play(w, "catcher");
    layZone(w, foe, foe, { kind: "wave", r: 1, inner: 0.4, grows: 8, warn: 0, lasts: 3, damage: 12 });
    run(w, 1.4);
    expect([w.hero.health, w.zones.length]).toEqual([100, 0]);
  });
  test("tears after ten", () => {
    const w = holding();
    const foe = put(w, 0, 12);
    foe.asleep = 99;
    foe.health = 999;
    play(w, "catcher");
    for (let i = 0; i < 12; i++) {
      throwBolt(w, foe, { x: 0, y: 1.2, z: 5 }, { vx: 0, vy: 0, vz: -20 }, { kind: "ball", damage: 1 });
      run(w, 0.1);
    }
    run(w, 0.5);
    expect([w.catcher, did(w, "torn"), did(w, "caught")]).toEqual([null, 1, 10]);
  });
  test("Web of Dawn throws back who walks into it", () => {
    const w = holding(true);
    const foe = put(w, 0, 1.6);
    const { health } = foe;
    play(w, "catcher");
    run(w, 0.3);
    expect(did(w, "shoved")).toBeGreaterThan(0);
    expect(foe.health).toBeLessThan(health);
    expect(foe.z).toBeGreaterThan(1.9);
  });
});

describe("Leave the Light On", () => {
  test("its beam passes everyone once a round and lays the weak spot bare", () => {
    const w = holding();
    const foes = [put(w, 0, 12), put(w, 5, 8), put(w, -5, 8), put(w, 0, 27)];
    for (const foe of foes) foe.health = 500;
    play(w, "lamp", { pitch: 0.2 });
    hold(w, foes, 0.75 + 2.5 * 2);
    const lost = foes.map(({ health }) => 500 - health);
    for (const one of lost.slice(0, 3)) {
      expect(one).toBeGreaterThanOrEqual(14 - 1e-6);
      expect(one).toBeLessThanOrEqual(14 * 3 + 1e-6);
    }
    expect(lost[3]).toBe(0);
    expect(foes[0]!.lit).toBeGreaterThan(0);
    hold(w, foes, 5);
    expect(w.lamp).toBeNull();
  });
  test("a wall stops the light", () => {
    const w = holding(false, { walls: [{ shape: "box", x: 0, z: 14, hw: 20, hd: 0.2, low: 0, high: 5 }] });
    const foe = put(w, 0, 17);
    play(w, "lamp");
    hold(w, [foe], 6);
    expect(foe.health).toBe(put(w, 9, 30).health);
  });
  test("Every Light On has two beams and heals who stands by it", () => {
    const w = holding(true);
    w.hero.health = 40;
    play(w, "lamp", { pitch: 1.2 });
    Object.assign(w.lamp!, { x: 0, z: 1 });
    run(w, 5);
    expect(w.lamp!.beams).toBe(2);
    expect(w.hero.health).toBeGreaterThan(50);
    expect(w.hero.health).toBeLessThan(56);
  });
});

describe("Counting Sheep", () => {
  test("all seven run over who is in the lane; who has been counted three times sleeps", () => {
    const w = holding();
    const [mid, out] = [put(w, 0, 6), put(w, 5, 6)];
    [mid.health, out.health] = [500, 500];
    play(w, "sheep");
    run(w, 2.6);
    expect(did(w, "hit")).toBeGreaterThanOrEqual(3);
    expect(out.health).toBe(500);
    expect(mid.health).toBeLessThanOrEqual(500 - 36);
    expect(did(w, "asleep")).toBeGreaterThanOrEqual(1);
    run(w, 0.5);
    expect(w.sheep).toBeNull();
  });
  test("a sleeper stays where it is, wakes by itself, and the first shot counts twice", () => {
    const shotAt = (asleep: number): number => {
      const w = holding();
      const foe = put(w, 0, 6);
      foe.health = 500;
      foe.asleep = asleep;
      deal(w, foe, "wool", { points: 0 });
      expect(foe.asleep).toBe(asleep);
      deal(w, foe, "shot", { points: 10 });
      expect(foe.asleep).toBe(0);
      return 500 - foe.health;
    };
    const [awake, sleeping] = [shotAt(0), shotAt(9)];
    expect(awake).toBeGreaterThan(0);
    expect(sleeping / awake).toBeCloseTo(2);
    const w = holding();
    const foe = put(w, 0, 6);
    foe.asleep = 1;
    run(w, 0.9);
    expect(foe.z).toBe(6);
    run(w, 1.5);
    expect(foe.z).toBeLessThan(6);
  });
  test("a boss is hurt but never sleeps", () => {
    const w = holding();
    const boss = put(w, 0, 6, "marionette");
    const { health } = boss;
    play(w, "sheep");
    run(w, 2.6);
    expect(boss.health).toBeLessThan(health);
    expect(boss.asleep ?? 0).toBe(0);
  });
  test("The Endless Flock: a ram first, then twelve, and two are enough", () => {
    const w = holding(true);
    const foe = put(w, 0, 8);
    foe.health = 900;
    play(w, "sheep");
    expect([w.sheep!.herd.length, w.sheep!.herd[0]!.ram]).toEqual([13, true]);
    run(w, 1.6);
    expect(did(w, "ram")).toBe(1);
    expect(did(w, "asleep")).toBeGreaterThanOrEqual(1);
    run(w, 2.9);
    expect(w.sheep).toBeNull();
  });
});

test("the awakened forms are never weaker than the first", () => {
  for (const spell of NEW_SPELLS) {
    const [first, up] = [SPELLS[spell], UPGRADED_SPELLS[spell]] as unknown as [Record<string, number>, Record<string, number>];
    for (const name of ["lasts", "damage", "reach", "most", "health", "radius", "wide", "long", "count", "beams", "share"]) if (first[name] !== undefined) expect(up[name], `${spell} ${name}`).toBeGreaterThanOrEqual(first[name]!);
  }
});

test("a whole night can be won with the six new cards, awakened on the way", () => {
  const chosen: UpgradeId[] = [];
  const report = playThrough(LEVELS.train, {
    skill: SKILLS.good, seed: 1, upgrades: true, arsenal: true, hand: NEW_SPELLS,
    watch: (w) => {
      for (const event of w.events) if (event.kind === "upgrade-chosen") chosen.push(event.id);
    },
  });
  expect([report.stuck, report.won]).toEqual([null, true]);
  expect(NEW_SPELLS.filter((spell) => !report.used[spell]), "each of them is played").toEqual([]);
  expect(chosen.filter((id) => (SPELL_NAMES as readonly string[]).includes(id)), "only cards in his hand are offered").toEqual([]);
}, 240_000);
