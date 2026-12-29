import { describe, expect, it } from "vitest";
import { FOES } from "../../src/levels/foes";
import { createPilot, SKILLS, steer } from "../../src/levels/pilot";
import { advance, createWorld } from "../../src/levels/play";
import { trialOf } from "../../src/levels/trial";
import { NEW_FOES, type NewFoe } from "../../src/levels/world";
import { cornersOf, fetched, Rig, strike } from "../arena/creatures/rig";
import { CREATURES } from "./creatures";

/** What every nightmare of the levels must keep to. FOE=<name> tests one alone. */

const NAMES = NEW_FOES.filter((who) => (process.env.FOE ?? who).split(",").includes(who));

for (const who of NAMES) await fetched(CREATURES[who]);

/** Lets one fight the machine, and notes its acts, how long each lasted at most, its attacks, and how the fight went. */
function watch(who: NewFoe, seed: number, count: number): { acts: Map<string, number>; attacks: Set<string>; seconds: number; won: boolean; lost: number } {
  const w = createWorld(trialOf({ who, count }), { seed });
  const pilot = createPilot(w, SKILLS.good, seed);
  const [acts, attacks] = [new Map<string, number>(), new Set<string>()];
  while (!w.over && w.time < 240 && w.won === null) {
    w.hero.health = Math.max(w.hero.health, 60); // here nobody falls: it is about what it does
    advance(w, steer(w, pilot));
    for (const event of w.events.splice(0)) if (event.kind === "attack") attacks.add(event.attack);
    for (const foe of w.foes) {
      expect([foe.x, foe.y, foe.z, foe.heading].every(Number.isFinite), `${who} is somewhere at ${w.time.toFixed(2)} s`).toBe(true);
      const { act, t } = FOES[foe.who].doing(foe, w);
      if (foe.who === who) acts.set(act, Math.max(acts.get(act) ?? 0, t ?? 0));
    }
  }
  return { acts, attacks, seconds: w.time, won: w.won !== null, lost: w.lostHealth };
}

describe.each(NAMES)("the %s", (who) => {
  const creature = CREATURES[who];
  const kind = FOES[who];

  it("has a body, a weak spot and the acts everybody needs, and stays whole in all of them", () => {
    const parts = creature.parts();
    expect(parts.some(({ lit }) => lit === "weak")).toBe(true);
    for (const act of ["idle", "rise", "death", ...(kind.boss ? [] : ["windup", "stagger"])]) expect(Object.keys(creature.acts)).toContain(act);
    const rig = new Rig(creature.bones);
    for (const [act, { seconds }] of Object.entries(creature.acts)) {
      for (let i = 0; i <= 6; i++) {
        strike(creature, rig, { act, t: (seconds * i) / 6, time: i, seed: 3, way: i * 0.4, speed: { ahead: 1, left: 0 } });
        const { weak, threat, gone } = creature.glow(act, (seconds * i) / 6, { act, t: (seconds * i) / 6, time: i, seed: 3, way: 0, speed: { ahead: 0, left: 0 } });
        expect([weak, threat, gone].every(Number.isFinite), `${act} glows`).toBe(true);
        for (const { part, points } of cornersOf(creature, rig, parts)) for (const p of points) if (!p.every(Number.isFinite)) throw new Error(`${act}: ${part.bone} is nowhere`);
      }
    }
  });

  it("plays only acts that its body has, can be felled, and hurts whoever lets it", () => {
    const seen = [1, 2, 3].map((seed) => watch(who, seed, kind.boss ? 1 : 3));
    console.info(who, seen.map(({ seconds, won, lost, attacks }) => `${won ? "felled" : "stands"} after ${seconds.toFixed(0)} s, cost ${lost}${attacks.size ? `, ${[...attacks].join(" ")}` : ""}`).join(" | "));
    for (const { acts, won } of seen) {
      for (const act of acts.keys()) expect(Object.keys(creature.acts), `an act called ${act}`).toContain(act);
      expect(won).toBe(true);
    }
    if (!kind.boss) return;
    const attacks = new Set(seen.flatMap(({ attacks: list }) => [...list]));
    expect(attacks.size, `attacks: ${[...attacks].join(" ")}`).toBeGreaterThanOrEqual(6);
    for (const attack of attacks) expect(Object.keys(creature.acts).some((act) => act.startsWith(attack)), `${attack} has a movement of its own`).toBe(true);
  });
});
