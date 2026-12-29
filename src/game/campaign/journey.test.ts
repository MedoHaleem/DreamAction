import type { Spell } from "../../arena/cards";
import { describe, expect, it, vi } from "vitest";
import type { LevelName } from "../../levels/world";
import {
  actIsDue, actSeen, agreed, browserStorage, endingIsDue, endingSeen, entered, hasStarted, isOpen, isWon, type Journey, JOURNEY_KEY, type JourneyStorage,
  loadJourney, openAct, prologueSeen, type Reached, reached, restart, resumed, saveJourney, told, woke, wonCount,
} from "./journey";
import { type Act, LEVEL_NAMES, NIGHTS } from "./nights";

function memoryStorage(initial?: string): JourneyStorage & { text: () => string | null } {
  let text = initial ?? null;
  return { getItem: (key) => (key === JOURNEY_KEY ? text : null), setItem: (_key, value) => void (text = value), text: () => text };
}
const win = (journey: Journey, ...levels: readonly LevelName[]): Journey =>
  levels.reduce((now, level) => told(woke(entered(now, level, NIGHTS.find((night) => night.level === level)!.gifts[0]), level, "won")), journey);
const ofAct = (act: Act): LevelName[] => NIGHTS.filter((night) => night.act === act).map(({ level }) => level);
const openIn = (journey: Journey): LevelName[] => LEVEL_NAMES.filter((level) => isOpen(journey, level));

describe("a journey", () => {
  it("starts with nobody met and the first act open", () => {
    const journey = restart();
    expect(LEVEL_NAMES.map((level) => journey.nights[level])).toEqual(LEVEL_NAMES.map(() => ({ status: "new", tries: 0 })));
    expect([hasStarted(journey), wonCount(journey), openAct(journey), actIsDue(journey), endingIsDue(journey)]).toEqual([false, 0, 1, false, false]);
    expect(openIn(journey)).toEqual(ofAct(1));
  });

  it("has started with the prologue, or with the first person who agreed", () => {
    expect(hasStarted(prologueSeen(restart()))).toBe(true);
    expect(hasStarted(agreed(restart(), "train"))).toBe(true);
  });

  it("opens the next act only when every night of this one is won, and says so once", () => {
    let journey = restart();
    for (const act of [1, 2, 3] as const) {
      const before = ofAct(act);
      // Won in the other order, so that the last one of the act is the first of the list.
      for (const level of [...before].reverse()) {
        expect([openAct(journey), actIsDue(journey)], level).toEqual([act, false]);
        expect(openIn(journey)).not.toContain(ofAct((act + 1) as Act)[0]);
        journey = win(journey, level);
      }
      expect([openAct(journey), actIsDue(journey)]).toEqual([act + 1, true]);
      expect(openIn(journey)).toEqual(NIGHTS.filter((night) => night.act <= act + 1).map(({ level }) => level));
      journey = actSeen(journey);
      expect(actIsDue(journey)).toBe(false);
    }
  });

  it("is due an ending once all nine are won, and only until it was seen", () => {
    const eight = actSeen(win(restart(), ...LEVEL_NAMES.slice(0, -1)));
    expect([wonCount(eight), endingIsDue(eight)]).toEqual([8, false]);
    const nine = win(eight, LEVEL_NAMES.at(-1)!);
    expect([wonCount(nine), endingIsDue(nine), openAct(nine), actIsDue(nine)]).toEqual([9, true, 4, false]);
    expect(endingIsDue(endingSeen(nine))).toBe(false);
  });

  it("never changes the journey it was given", () => {
    const journey = entered(restart(), "train", "blanket");
    const text = JSON.stringify(journey);
    for (const next of [agreed(journey, "street"), entered(journey, "street", "embrace"), woke(journey, "train", "won"), told(journey), prologueSeen(journey), actSeen(journey), endingSeen(journey)]) expect(next).not.toBe(journey);
    expect(JSON.stringify(journey)).toBe(text);
  });
});

describe("a dream", () => {
  it("counts a try each time he goes in, and keeps the memory of the last", () => {
    const once = entered(agreed(restart(), "train"), "train", "lamplighter");
    expect(once).toMatchObject({ inside: "train", waking: null, nights: { train: { status: "agreed", tries: 1, gift: "lamplighter" }, street: { status: "new", tries: 0 } } });
    const twice = entered(woke(once, "train", "left"), "train", "blanket");
    expect(twice).toMatchObject({ inside: "train", waking: null, nights: { train: { status: "agreed", tries: 2, gift: "blanket" } } });
  });

  it("wakes him once, with news until that night has been won", () => {
    const inside = entered(restart(), "train", "lamplighter");
    const left = woke(inside, "train", "left");
    expect([left.inside, left.waking, isWon(left, "train")]).toEqual([null, { level: "train", how: "left", news: true }, false]);
    const won = woke(entered(left, "train", "lamplighter"), "train", "won");
    expect([won.waking, isWon(won, "train")]).toEqual([{ level: "train", how: "won", news: true }, true]);
    expect(told(won)).toEqual({ ...won, waking: null });
    for (const how of ["won", "left"] as const) {
      const again = woke(entered(told(won), "train", "blanket"), "train", how);
      expect([again.waking, isWon(again, "train"), again.nights.train.tries]).toEqual([{ level: "train", how, news: false }, true, 3]);
    }
  });

  it("is not ended by a page he is not in", () => {
    const [outside, inside] = [restart(), entered(restart(), "train", "lamplighter")];
    expect(woke(outside, "train", "won")).toBe(outside);
    expect(woke(inside, "street", "won")).toBe(inside);
    const once = woke(inside, "train", "won");
    expect(woke(once, "train", "left")).toBe(once);
  });

  it("still counts as won when the town was opened in a second tab meanwhile", () => {
    const left = woke(entered(restart(), "train", "lamplighter"), "train", "left");
    for (const awake of [left, told(left)]) {
      const late = woke(awake, "train", "won");
      expect([isWon(late, "train"), late.waking, late.nights.train.tries]).toEqual([true, { level: "train", how: "won", news: true }, 1]);
      expect(woke(late, "train", "won"), "once").toBe(late);
      expect(woke(awake, "train", "left")).toBe(awake);
    }
    const agreedOnly = agreed(restart(), "train");
    expect(woke(agreedOnly, "train", "won"), "he never went in").toBe(agreedOnly);
    const elsewhere = entered(left, "street", "embrace");
    expect(woke(elsewhere, "train", "won")).toBe(elsewhere);
  });

  it("stays won when somebody is asked again", () => {
    const won = win(restart(), "train");
    expect(agreed(won, "train")).toBe(won);
  });
});

describe("a dream that is still open", () => {
  const at: Reached = { part: 3, upgrades: ["lamplighter", "toy"], choices: ["sight", "stand"], spent: 200, tries: 2 };
  const inside = reached(entered(restart(), "train", "lamplighter"), "train", at);

  it("keeps the part he reached when he wakes, and is no new try when he goes on", () => {
    const left = woke(inside, "train", "left");
    expect(left.nights.train).toEqual({ status: "agreed", tries: 1, gift: "lamplighter", reached: at });
    expect(resumed(told(left), "train")).toEqual(told(inside));
    expect(resumed(left, "train"), "whatever was still to be told").toEqual(inside);
  });

  it("is given up by a new one, by its beginning and by a win, and by no other night", () => {
    for (const over of [entered(inside, "train", "blanket"), reached(inside, "train", null), woke(inside, "train", "won")]) expect(over.nights.train.reached).toBeUndefined();
    expect(entered(woke(inside, "train", "left"), "street", "embrace").nights.train.reached).toEqual(at);
  });

  it("goes on being kept when the town was opened in a second tab, but not once he is elsewhere or has begun again", () => {
    const later = { ...at, part: 4 };
    const left = woke(inside, "train", "left");
    expect(reached(left, "train", later)).toMatchObject({ inside: null, nights: { train: { reached: later } } });
    for (const journey of [restart(), entered(left, "street", "embrace"), win(restart(), "train")]) expect(reached(journey, "train", later)).toBe(journey);
  });
});

describe("the save", () => {
  const full = woke(entered(actSeen(prologueSeen(win(restart(), ...ofAct(1)))), "bridge", "collapse"), "bridge", "left");

  it("comes back the way it was kept", () => {
    for (const journey of [restart(), full, entered(full, "rooftops", "stand"), endingSeen(win(full, ...LEVEL_NAMES))]) {
      const storage = memoryStorage();
      expect(saveJourney(storage, journey)).toBe(true);
      expect(loadJourney(storage)).toEqual(journey);
    }
  });

  it("starts over when it is missing, damaged or of another version", () => {
    const damaged = (change: (save: any) => void): string => {
      const save = JSON.parse(JSON.stringify(full));
      change(save);
      return JSON.stringify(save);
    };
    for (const text of [
      undefined, "", "{", "null", "7", "[]", "{}", '"da"',
      damaged((save) => (save.version = 2)), damaged((save) => delete save.nights), damaged((save) => delete save.nights.opera), damaged((save) => (save.nights.opera = null)),
      damaged((save) => (save.nights.opera.status = "healed")), damaged((save) => (save.nights.opera.tries = -1)), damaged((save) => (save.nights.opera.tries = 1.5)), damaged((save) => (save.nights.opera.tries = "1")),
    ]) expect(loadJourney(memoryStorage(text)), text).toEqual(restart());
  });

  it("forgets only what makes no sense in it", () => {
    const load = (change: object): Journey => loadJourney(memoryStorage(JSON.stringify({ ...full, ...change })));
    for (const inside of ["cellar", 3, {}, undefined]) expect(load({ inside })).toEqual(full);
    for (const waking of ["train", {}, { level: "cellar", how: "won" }, { level: "train", how: "asleep" }, 7]) expect(load({ waking })).toEqual(told(full));
    expect(load({ waking: { level: "train", how: "won" } }).waking).toEqual({ level: "train", how: "won", news: true });
    for (const seen of [0, 5, "2", null]) expect(load({ actSeen: seen })).toEqual({ ...full, actSeen: 1 });
    for (const seen of ["yes", 1, null]) expect(load({ prologueSeen: seen, endingSeen: seen })).toEqual({ ...full, prologueSeen: false, endingSeen: false });
    for (const gift of ["lantern", null, 4]) {
      const { gift: _lost, ...bridge } = full.nights.bridge;
      expect(load({ nights: { ...full.nights, bridge: { ...bridge, gift } } }).nights).toEqual({ ...full.nights, bridge });
    }
  });

  it("keeps where a dream goes on, and forgets only that when it makes no sense", () => {
    const at: Reached = { part: 2, upgrades: ["collapse", "toy"], choices: ["sight"], spent: 90, tries: 3 };
    const load = (value: unknown, gift: unknown = "collapse"): Journey =>
      loadJourney(memoryStorage(JSON.stringify({ ...full, nights: { ...full.nights, bridge: { ...full.nights.bridge, gift, reached: value } } })));
    expect(load(at)).toEqual({ ...full, nights: { ...full.nights, bridge: { ...full.nights.bridge, reached: at } } });
    for (const value of [null, 3, "2", [], {}, { ...at, part: 0 }, { ...at, part: 1.5 }, { ...at, part: "2" }, { ...at, upgrades: ["lantern"] }, { ...at, upgrades: "toy" }]) expect(load(value), JSON.stringify(value)).toEqual(full);
    expect(load(at, "lantern").nights.bridge.reached, "without the memory").toBeUndefined();
    const { choices: _none, ...chosen } = at;
    const hand: Spell[] = ["walker", "embrace", "angel", "moon", "blanket", "sheep"];
    expect(load({ ...at, hand }).nights.bridge.reached).toEqual({ ...at, hand });
    for (const wrong of [undefined, [], ["moon"], [...hand].reverse(), "moon"]) expect(load({ ...at, hand: wrong }).nights.bridge.reached).toEqual(at);
    for (const choices of [undefined, [], ["lantern"], ["toy"], 4]) expect(load({ ...at, choices }).nights.bridge.reached).toEqual(chosen);
    expect(load({ ...at, spent: -1, tries: 0 }).nights.bridge.reached).toEqual({ ...at, spent: 0, tries: 1 });
  });

  it("plays on where the storage is blocked", () => {
    const blocked: JourneyStorage = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("full"); },
    };
    for (const storage of [blocked, null]) expect([loadJourney(storage), saveJourney(storage, full)]).toEqual([restart(), false]);
    vi.stubGlobal("window", { get localStorage(): never { throw new Error("locked away"); } });
    expect(browserStorage()).toBeNull();
    vi.unstubAllGlobals();
  });
});
