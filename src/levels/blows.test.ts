import { describe, expect, test } from "vitest";
import { WEAPON_NAMES } from "../arena/weapons";
import { barOf, isBetween, tuneOf } from "./bars";
import { type BlowName, BLOWS, deal } from "./blows";
import { FOES } from "./foes";
import { type Blank } from "./foes/blank";
import { type Conductor } from "./foes/conductor";
import { QUEUER, type Queuer } from "./foes/queuer";
import { type Luggage } from "./foes/trunk";
import { advance, bring, createWorld } from "./play";
import { trialOf } from "./trial";
import { type AiDiagnostics, type Foe, type FoeName, type Level, moodOf, STAND, type World } from "./world";

/** Every kind of blow against every kind of nightmare. What a blow does is one table, and here it is read back from the outside. */

const NAMES = Object.keys(BLOWS) as BlowName[];
const CARDS: BlowName[] = ["stand", "slam", "lightning", "shock", "pulse", "nova", "double", "moon", "light", "web", "flung", "wool", "bell", "crane", "star", "kite", "chime"];

/** One nightmare alone in a room, coming on. */
function meet(who: FoeName): { w: World; foe: Foe } {
  const level: Level = { ...trialOf({ who }), beats: [{ id: "none", part: 0, at: 99, idea: "" }] };
  const w = createWorld(level);
  const foe = bring(w, { who, x: 0, z: 0, heading: Math.PI }, "none");
  moodOf(foe, "chase");
  return { w, foe };
}
/** The answer to one blow of kind `name`, and what is left of whom it met. */
const after = (who: FoeName, name: BlowName, hit: Partial<Parameters<typeof deal>[3]> = {}, set: Partial<Foe> = {}) => {
  const { w, foe } = meet(who);
  Object.assign(foe, set);
  const before = foe.health;
  const { points, ended } = deal(w, foe, name, { points: 5, way: [0, 0, 1], push: 1, ...hit });
  return { w, foe, points, ended, lost: before - foe.health };
};

describe("a blow", () => {
  test("costs what it says it cost, whoever deals it", () => {
    for (const name of NAMES) for (const who of ["intruder", "pursuer", "stoker"] as const) {
      const { points, lost, ended } = after(who, name);
      expect(points, `${name} at the ${who}`).toBeGreaterThan(0);
      expect([lost, ended], `${name} at the ${who}`).toEqual([points, false]);
    }
  });

  test("throws what is light, moves what is heavy a little, and no boss at all", () => {
    for (const name of NAMES) {
      const { push, heavy = 1 } = BLOWS[name] as { push: string; heavy?: number };
      const kick = (who: FoeName): number => (push === "kick" ? FOES[who].tune.kick : 1);
      expect(after("intruder", name).foe.kz, name).toBeCloseTo(kick("intruder"));
      expect(FOES.pursuer.tune.heavy).toBe(true);
      expect(after("pursuer", name).foe.kz, name).toBeCloseTo(kick("pursuer") * heavy);
      expect(after("stoker", name).foe.kz, name).toBe(0);
    }
  });

  test("is a push along the ground, however steeply it comes", () => {
    const { foe } = after("intruder", "shot", { way: [0, -0.8, 0.6] });
    expect(foe.kz).toBeCloseTo(FOES.intruder.tune.kick);
  });

  test("makes it reel as its row says", () => {
    const mood = (who: FoeName, name: BlowName, was: Foe["mood"], hit = {}): string => after(who, name, hit, { mood: was }).foe.mood;
    const always = NAMES.filter((name) => BLOWS[name].reels === "always");
    expect(always).toEqual(["stand", "slam", "lightning", "shock", "nova", "double", "moon", "web", "wool", "jolt", "bell", "crane", "star", "kite", "chime", "mass"]);
    for (const name of always) expect([mood("intruder", name, "lunge"), mood("pursuer", name, "chase")], name).toEqual(["stagger", "stagger"]);
    expect([mood("intruder", "pulse", "lunge"), mood("pursuer", "pulse", "chase")]).toEqual(["stagger", "chase"]);
    expect([mood("intruder", "burst", "windup"), mood("intruder", "burst", "lunge"), mood("pursuer", "burst", "chase")]).toEqual(["stagger", "lunge", "chase"]);
    expect([mood("intruder", "shot", "chase"), mood("intruder", "shot", "windup"), mood("intruder", "shot", "windup", { weak: true }), mood("intruder", "shot", "windup", { breaks: true })]).toEqual(["flinch", "windup", "stagger", "stagger"]);
    for (const name of ["pull", "hug", "scald"] as const) expect(mood("intruder", name, "chase"), name).toBe("chase");
  });

  test("of a card gets through to a boss by half at least, and does not ask for a guard", () => {
    for (const name of CARDS) {
      const worth = 10 * ((BLOWS[name] as { boss?: number }).boss ?? 1);
      expect(after("stoker", name, { points: 10 }).points, name).toBeGreaterThanOrEqual(worth / 2);
      expect(after("intruder", name, {}, { guard: 0.5 }).points, name).toBe(5);
    }
    for (const name of ["shot", "burst", "trap"] as const) expect(after("intruder", name, {}, { guard: 0.5 }).points, name).toBe(2.5);
  });

  test("of a trap is the same whatever weapon he holds", () => {
    const all = WEAPON_NAMES.map((weapon) => {
      const { w, foe } = meet("intruder");
      w.hero.weapon = weapon;
      deal(w, foe, "trap", { points: 30, way: [1, 0, 0], push: 1 });
      return [foe.health, foe.kx, foe.kz, foe.mood];
    });
    for (const one of all) expect(one).toEqual(all[0]);
  });

  test("that is the last one fells it by its own name, and only his own fill the bar for his dives", () => {
    for (const name of NAMES) {
      const { w, foe } = meet("intruder");
      w.hero.diveBar = 0;
      w.events.length = 0;
      expect(deal(w, foe, name, { points: 9999 }).ended, name).toBe(true);
      expect(w.foes, name).toHaveLength(0);
      const { fells } = BLOWS[name];
      expect(w.events.filter(({ kind }) => kind === "fall")).toMatchObject([{ by: fells }]);
      expect(w.hero.diveBar > 0, name).toBe(fells !== "away");
    }
  });

  test("breaks the first bar of a boss that has two, and does nothing to it until it stands again", () => {
    const twice = (Object.keys(FOES) as FoeName[]).filter((who) => FOES[who].boss?.bars?.[1]);
    expect(twice.length).toBeGreaterThan(0);
    for (const who of twice) for (const name of NAMES) {
      const { w, foe } = meet(who);
      foe.health = 1;
      // Some take nothing from some blows; what matters is that none of them fells it.
      deal(w, foe, name, { points: 9999 });
      expect(w.foes, `${name} at the ${who}`).toHaveLength(1);
      if (!isBetween(foe)) continue;
      expect(deal(w, foe, name, { points: 9999 }), `${name} at the ${who}`).toEqual({ points: 0, ended: false });
      expect([w.foes.length, foe.health]).toEqual([1, 1]);
      expect(barOf(foe).health).toBe(tuneOf(foe).health);
    }
  });
});

function withAi(w: World): AiDiagnostics {
  return (w.ai = {
    trace: [], maxTrace: 64, oscillations: 0, teleports: 0, deflections: 0, barks: 0,
    attacks: {}, toggles: {}, barkHistory: {}, nearCadence: 0, farCadence: 0, grants: {}, slots: {}, lastStep: 0,
  });
}

describe("canReel and deflect events", () => {
  test("blank holds stance on firm/sure attacks, emits firm deflect without mood rollback", () => {
    const { w, foe } = meet("blank");
    const ai = withAi(w);
    const blankFoe = foe as Foe<Blank>;
    Object.assign(blankFoe, { mood: "windup", t: 0.35, health: 200 });
    blankFoe.own.sure = true;
    w.events.length = 0;

    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeCloseTo(0.35);
    expect(ai.deflections).toBe(1);
    expect(w.events).toContainEqual({
      kind: "deflect", who: "blank", id: foe.id, reason: "firm",
      x: foe.x, y: foe.y + FOES.blank.tune.tall * 0.6, z: foe.z,
    });

    advance(w, STAND);
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeGreaterThan(0.35);

    // Firm after stagger also deflects while chasing, without flipping mood to stagger.
    Object.assign(blankFoe, { mood: "chase", t: 0.2 });
    blankFoe.own.sure = false;
    blankFoe.own.firm = 1;
    w.events.length = 0;
    deal(w, foe, "stand", { points: 10, weak: false, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("chase");
    expect(ai.deflections).toBe(2);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "blank", reason: "firm" }));
  });

  test("queuer emits stone deflect with zeroed knockback, firm deflect when roused/staggered, and yields to angel", () => {
    const { w, foe } = meet("queuer");
    const ai = withAi(w);
    const qFoe = foe as Foe<Queuer>;
    Object.assign(qFoe, { mood: "chase", t: 0.4, health: 500 });
    qFoe.own.still = true;
    w.events.length = 0;

    // Non-weak shot against stone queuer: mood stays chase, kx/kz zeroed, deflect reason "stone".
    deal(w, foe, "shot", { points: 10, weak: false, breaks: false, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("chase");
    expect([foe.kx, foe.kz]).toEqual([0, 0]);
    expect(ai.deflections).toBe(1);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "queuer", reason: "stone" }));
    advance(w, STAND);
    expect(foe.mood).toBe("chase");

    // Weak shot while still rouses queuer and deflects as "firm" with zeroed knockback and without flipping mood.
    qFoe.own.still = true;
    qFoe.own.roused = 0;
    w.events.length = 0;
    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("chase");
    expect([foe.kx, foe.kz]).toEqual([0, 0]);
    expect(qFoe.own.roused).toBe(QUEUER.roused);
    expect(ai.deflections).toBe(2);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "queuer", reason: "firm" }));

    // Early rise (< QUEUER.wakes) with weak breaking hit still deflects as "stone" with zero knockback.
    Object.assign(qFoe, { mood: "rise", t: 0.2 });
    w.events.length = 0;
    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("rise");
    expect([foe.kx, foe.kz]).toEqual([0, 0]);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "queuer", reason: "stone" }));

    // Already staggered queuer deflects as "firm" without resetting stagger timer.
    Object.assign(qFoe, { mood: "stagger", t: 0.5 });
    w.events.length = 0;
    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("stagger");
    expect(foe.t).toBeCloseTo(0.5);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "queuer", reason: "firm" }));

    // Angel slam bypasses queuer defenses and staggers.
    Object.assign(qFoe, { mood: "chase", t: 0.1 });
    qFoe.own.still = true;
    qFoe.own.roused = 0;
    w.events.length = 0;
    deal(w, foe, "slam", { points: 10, weak: false, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("stagger");

    // Mass blow (as: undefined, reels: "always") keeps full authority and staggers stone queuer.
    Object.assign(qFoe, { mood: "chase", t: 0.1 });
    qFoe.own.still = true;
    qFoe.own.roused = 0;
    deal(w, foe, "mass", { points: 10, weak: false, way: [0, 0, 1], push: 4 });
    expect(foe.mood).toBe("stagger");
  });

  test("conductor deflects while firm without next-tick mood rollback", () => {
    const { w, foe } = meet("conductor");
    const ai = withAi(w);
    const cFoe = foe as Foe<Conductor>;
    Object.assign(cFoe, { mood: "windup", t: 0.3, health: 400 });
    cFoe.own.firm = 0.8;
    w.events.length = 0;

    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeCloseTo(0.3);
    expect(ai.deflections).toBe(1);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "conductor", id: foe.id, reason: "firm" }));

    advance(w, STAND);
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeGreaterThan(0.3);
  });

  test("trunk deflects as armor while waking or stubborn in windup without mood rollback", () => {
    const { w, foe } = meet("trunk");
    const ai = withAi(w);
    const tFoe = foe as Foe<Luggage>;
    Object.assign(tFoe, { mood: "rest", t: 0.25, health: 200 });
    tFoe.own.why = "wake";
    tFoe.own.awake = true;
    w.events.length = 0;

    deal(w, foe, "shot", { points: 10, weak: true, breaks: true, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("rest");
    expect(foe.t).toBeCloseTo(0.25);
    expect(ai.deflections).toBe(1);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "trunk", id: foe.id, reason: "armor" }));
    advance(w, STAND);
    expect(foe.mood).toBe("rest");

    Object.assign(tFoe, { mood: "windup", t: 0.2 });
    tFoe.own.stubborn = true;
    tFoe.own.holds = false;
    w.events.length = 0;
    deal(w, foe, "stand", { points: 10, weak: false, way: [0, 0, 1], push: 1 });
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeCloseTo(0.2);
    expect(ai.deflections).toBe(2);
    expect(w.events).toContainEqual(expect.objectContaining({ kind: "deflect", who: "trunk", id: foe.id, reason: "armor" }));
    advance(w, STAND);
    expect(foe.mood).toBe("windup");
  });
});
