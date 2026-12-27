import { describe, expect, it } from "vitest";
import "../foes";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { STAND, type World } from "../world";
import { stairwell } from "./stairwell";
import { CLOCKS, MASTERS } from "./stairwell-plan";
import { ESCAPE, HOLD, type Tower } from "./stairwell-rules";
import { isShaded, swayAt } from "./stairwell-under-rules";
import { CRADLE, ESCAPEMENT, LIFT, OUT, SISTER } from "./stairwell-under-plan";
import { LEADS, LOWER, UPPER } from "./stairwell-behind-plan";
import { OVERWOUND } from "./stairwell-behind-rules";
import { HURRY, rateOf } from "./stairwell-beat";
import { S } from "./stairwell-way";

/** Plays from the beginning of a part until a beat is done, once more when he fell before that, and tells what the tower said meanwhile, and when by its own clock, which a card can slow down. */
function plays(part: number, beat: string, seed = 2): { w: World<Tower>; said: { what: string; t: number }[] } {
  const w = createWorld(stairwell, { seed, part }) as World<Tower>;
  const p = createPilot(w, SKILLS.fair, seed);
  const said: { what: string; t: number }[] = [];
  while (w.beats[beat]!.done === null && w.time < 200 && !w.over) {
    advance(w, steer(w, p));
    for (const event of w.events.splice(0)) if (event.kind === "own") said.push({ what: event.what, t: w.own.t });
  }
  if (w.over && w.won === null && seed < 12) return plays(part, beat, seed + 1);
  advance(w, steer(w, p));
  return { w, said };
}

describe("the clock tower", () => {
  it("lets him walk 22 m around the shaft before anything comes", () => {
    expect(S.cuckoo).toBeGreaterThan(21);
    expect(S.cuckoo).toBeLessThan(24);
  });

  it("falls silent with the twelve clocks that lead", () => {
    expect(new Set(MASTERS).size).toBe(12);
    for (const { master } of CLOCKS) expect(CLOCKS[master]!.leads).toBe(true);
    const { w, said } = plays(2, "clocks");
    expect(said.filter(({ what }) => what === "clocks-silenced")).toHaveLength(1);
    expect(w.own.clocks.every(({ silent }) => silent)).toBe(true);
    expect(w.bolts.some(({ kind }) => kind.startsWith("clock"))).toBe(false);
    expect(w.foes.some((foe) => foe.beat === "clocks")).toBe(false);
  });

  it("has the hanging stair held for fifteen seconds, and then nobody is left on it", () => {
    const { w } = plays(8, "chains");
    const { begun, done } = w.beats.chains!;
    expect(done! - begun!).toBeCloseTo(HOLD.seconds, 1);
    expect(w.foes.some((foe) => foe.beat === "chains")).toBe(false);
  });

  it("ticks with the big hand in the last part of the fight only, a second after its flash and never twice within three", () => {
    const { said } = plays(13, "toll");
    const [warns, ticks] = ["hand-warns", "hand-ticks"].map((name) => said.filter(({ what }) => what === name).map(({ t }) => t));
    const second = said.filter(({ what }) => what === "bell-mark")[1]!.t;
    expect(ticks!.length).toBeGreaterThan(0);
    expect(warns![0]!).toBeGreaterThan(second);
    for (const [i, t] of ticks!.entries()) {
      expect(t - warns![i]!).toBeCloseTo(ESCAPE.warn, 1);
      if (i > 0) expect(t - ticks![i - 1]!).toBeGreaterThan(2.9);
    }
  });

  it("sinks the floor of one glass and raises that of the other, with him on it, as far as the next door", () => {
    const { w } = plays(5, "sinks");
    for (let i = 0; i < 60 * 20 && w.own.works.sand[0]! < UPPER.beats; i++) advance(w, STAND);
    advance(w, STAND);
    expect(w.movers["sand-a"]!.now.y).toBeCloseTo(UPPER.to, 2);
    expect(w.hero.y).toBeCloseTo(UPPER.to, 1);
    expect(w.own.works.buried.size).toBe(0);
    expect(createWorld(stairwell, { part: 6 }).movers["sand-b"]!.now.y).toBeCloseTo(LOWER.to, 2);
  });

  it("leaves him standing on a weight until both sacks across from it are shot off", () => {
    const w = createWorld(stairwell, { part: 6 }) as World<Tower>;
    const [lead] = LEADS;
    Object.assign(w.hero, { x: lead!.x, y: lead!.y, z: lead!.z, on: null });
    const waits = (seconds: number): void => { for (let i = 0; i < seconds * 60; i++) advance(w, STAND); };
    waits(2);
    expect(w.own.works.leads[0]).toMatchObject({ up: 0, hung: true });
    expect(w.own.works.leads[0]!.sacks).toHaveLength(2);
    w.bolts = [];
    waits(4);
    expect(w.hero.y).toBeCloseTo(lead!.y + lead!.lifts, 1);
  });

  it("stops as the Overwound falls, who is a champion within reason, and hurries from the hanging stair to the last lift", () => {
    expect(1 / OVERWOUND).toBeLessThanOrEqual(1.6);
    expect(rateOf(createWorld(stairwell, { part: 7 }))).toBe(1);
    expect(rateOf(createWorld(stairwell, { part: 8 }))).toBe(0);
    expect(rateOf(createWorld(stairwell, { part: 11 }))).toBe(HURRY);
    expect(rateOf(createWorld(stairwell, { part: 13 }))).toBe(1);
  });

  it("does not take him for one on the gallery when he stands below it on the sunken sand, and lets him into the neck from there", () => {
    const { w } = plays(5, "sinks");
    expect(w.beats.sinks!.done).not.toBeNull();
    const walk = (x: number, z: number, seconds: number): void => {
      for (let i = 0; i < seconds * 60 && Math.hypot(x - w.hero.x, z - w.hero.z) > 0.3; i++) advance(w, { ...STAND, ahead: 1, yaw: Math.atan2(x - w.hero.x, z - w.hero.z) });
    };
    // As he once was after a long round along the edge.
    Object.assign(w.hero, { x: 46.6, z: -9.6 });
    w.s = 236;
    advance(w, STAND);
    expect(w.s).toBeGreaterThanOrEqual(S.sinks);
    walk(44.5, -17.8, 8);
    walk(40.8, -18.6, 8);
    expect(w.beats.neck!.begun).not.toBeNull();
  });

  it("sends those who hurry the Overwound even when one blow fells him from above half his health", () => {
    const w = createWorld(stairwell, { part: 7 }) as World<Tower>;
    const p = createPilot(w, SKILLS.fair, 2);
    const champion = (): boolean => w.foes.some((foe) => foe.beat === "overwound" && foe.who === "winder" && foe.mood !== "rise");
    while (!champion() && w.time < 60) advance(w, steer(w, p));
    expect(champion()).toBe(true);
    w.foes.length = 0;
    for (let i = 0; i < 60 * 3; i++) advance(w, STAND);
    expect(w.beats.overwound!.queue.some(({ who }) => who === "sandglass")).toBe(false);
  });

  it("lets him over the broken ledge with the wind in his back, and only then", () => {
    const w = createWorld(stairwell, { part: 9 }) as World<Tower>;
    let [open, shut] = [0, 0];
    for (let i = 0; i < 60 * 8; i++) {
      w.s = S.ledge + 4;
      advance(w, STAND);
      const blows = w.own.under.gust !== null && w.own.under.gust >= 0.05;
      expect(!w.off.has("leap-wind")).toBe(blows);
      if (blows) open++;
      else shut++;
    }
    expect(open).toBeGreaterThan(60);
    expect(shut).toBeGreaterThan(60);
    expect(OUT.gap[0] - OUT.gap[1]).toBeGreaterThan(18);
  });

  it("lets him down on the long hand from twelve to six, and up again in the lift", () => {
    const { w } = plays(9, "hand");
    expect(w.own.under.cradle).toBeCloseTo(CRADLE.beats, 5);
    expect(w.hero.y).toBeLessThan(CRADLE.y - CRADLE.r + 0.6);
    const { w: up } = plays(12, "lift");
    expect(up.hero.y).toBeCloseTo(LIFT.top, 1);
  });

  it("sews nothing to a shadow that has moved on, and swings the little sister twice as quick as the big one", () => {
    const { w } = plays(10, "lantern");
    const dark = (deg: number): boolean => isShaded(w.own.under, { x: Math.sin(deg), y: 0, z: Math.cos(deg) });
    const shares = Array.from({ length: 360 }, (_, i) => dark((i * Math.PI) / 180)).filter(Boolean).length / 360;
    expect(shares).toBeGreaterThan(0.3);
    expect(shares).toBeLessThan(0.5);
    expect(swayAt(1)).toBeCloseTo(SISTER.far, 5);
    expect(swayAt(2)).toBeCloseTo(-SISTER.far, 5);
  });

  it("stops the wheel with the third pin, and not before", () => {
    const { w, said } = plays(11, "unhook");
    const names = said.map(({ what }) => what);
    expect(names.filter((what) => what === "pin-breaks")).toHaveLength(3);
    expect(names.indexOf("wheel-stops")).toBeGreaterThan(names.lastIndexOf("pin-breaks"));
    expect(names).toContain("claw-tick");
    expect(names).toContain("claw-tock");
    const { turn } = w.movers.escapement!.now;
    for (let i = 0; i < 90; i++) advance(w, STAND);
    expect(w.movers.escapement!.now.turn).toBe(turn);
    expect(ESCAPEMENT.r1 - ESCAPEMENT.r0).toBeGreaterThan(6);
  });
});
