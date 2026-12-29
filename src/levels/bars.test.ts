import { describe, expect, it } from "vitest";
import { barOf, breakBar, isBetween, kindOf, markBetween, planOf, readyBoss, takeForm, tuneOf } from "./bars";
import { type BossOwn, bossDanger } from "./boss";
import { FOES } from "./foes";
import { bring, createWorld } from "./play";
import { trialOf } from "./trial";
import { type Foe, type FoeName, type Level, strikeUp, type World } from "./world";

/** Whoever asks about a boss hears about the form it has now, and every form of every boss is whole. */

const BOSSES = (Object.keys(FOES) as FoeName[]).filter((who) => FOES[who].boss);
/** What a boss shows and does not hurt anybody with: it breaks at a mark, or changes its place. */
const HARMLESS: ReadonlySet<string> = new Set(["stoker boils", "chair breaks", "leviathan arrive", "leviathan rage", "leviathan dive", "leviathan surface"]);
/** A boss in its `form`-th form, having lost the bars before. */
function inForm(who: FoeName, form: number): { w: World; foe: Foe } {
  const level: Level = { ...trialOf({ who }), beats: [{ id: "none", part: 0, at: 99, idea: "" }] };
  const w = createWorld(level);
  const foe = bring(w, { who, x: 0, z: 0, heading: Math.PI }, "none");
  for (let i = 0; i < form; i++) {
    expect(breakBar(w, foe)).toBe(true);
    takeForm(w, foe, foe, "none");
  }
  return { w, foe };
}
const forms = BOSSES.flatMap((who) => (FOES[who].boss!.bars ?? [null]).map((_, form) => [who, form] as const));

describe.each(forms)("the %s in form %i", (who, form) => {
  it("is asked about as it is now", () => {
    const { foe } = inForm(who, form);
    const { boss, tune } = FOES[who];
    const bar = boss!.bars?.[form];
    expect(tuneOf(foe)).toBe(bar?.tune ?? tune);
    expect(kindOf(foe).tune).toBe(tuneOf(foe));
    expect(kindOf(foe).volumes).toBe(FOES[who].volumes);
    expect(planOf(foe)).toBe(bar?.plan ?? boss!.plan);
    expect([foe.health, barOf(foe).health]).toEqual([tuneOf(foe).health, tuneOf(foe).health]);
  });

  it("warns him of all that it does for long enough to answer", () => {
    const { foe } = inForm(who, form);
    const attacks = Object.entries(planOf(foe).attacks);
    expect(attacks.length).toBeGreaterThan(0);
    for (const [name, { warn, seconds }] of attacks) {
      if (HARMLESS.has(`${who} ${name}`)) expect(warn, name).toBe(0);
      else expect(warn, `${name} warns`).toBeGreaterThanOrEqual(0.7);
      expect(seconds, `${name} lasts`).toBeGreaterThanOrEqual(warn);
    }
  });

  it("tells when each of its attacks will hurt", () => {
    const { w, foe } = inForm(who, form);
    for (const name of Object.keys(planOf(foe).attacks)) {
      strikeUp(w, foe, name);
      expect(bossDanger(foe), name).toBe(planOf(foe).attacks[name]!.warn || null);
    }
  });
});

describe("boss lifecycle helpers", () => {
  it("the Uncoupled Engine attacks, even if the Stoker's first bar ran out before his backdraft came", () => {
    const { w, foe } = inForm("stoker", 0);
    const { own } = foe as Foe<BossOwn & { draws: boolean }>;
    Object.assign(own, { phase: 2 });
    planOf(foe).changes!(w, foe as Foe<BossOwn>);
    expect([own.only, own.draws]).toEqual(["backdraft", true]);
    expect(isBetween(foe)).toBe(false);
    breakBar(w, foe);
    takeForm(w, foe, foe, "none");
    expect([own.only, own.draws]).toEqual([null, false]);
    // What somebody has put on trial by itself stays.
    const { w: trial, foe: tried } = inForm("stoker", 0);
    (tried.own as unknown as BossOwn).only = "railCharge";
    breakBar(trial, tried);
    takeForm(trial, tried, tried, "none");
    expect((tried.own as unknown as BossOwn).only).toBe("railCharge");
  });


  it("marks a boss between forms in rest mood", () => {
    const { foe } = inForm("stoker", 0);
    markBetween(foe as Foe<BossOwn>);
    expect([foe.mood, isBetween(foe)]).toEqual(["rest", true]);
  });

  it("clears form-display time and enforces a minimum attack wait", () => {
    const foe = inForm("stoker", 0).foe as Foe<BossOwn>;
    foe.own.shows = 1.2;
    foe.own.wait = 0.2;
    readyBoss(foe, 1.4);
    expect([foe.own.shows, foe.own.wait]).toEqual([0, 1.4]);
    foe.own.wait = 2.5;
    readyBoss(foe, 1.4);
    expect(foe.own.wait).toBe(2.5);
  });
});
