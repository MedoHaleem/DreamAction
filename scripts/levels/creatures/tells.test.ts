import { describe, expect, it } from "vitest";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import type { FoeName } from "../../../src/levels/world";
import { Rig, strike } from "../../arena/creatures/rig";
import { CREATURES, tellsOf } from "./index";

/** Those whose body needs more than its act: what it is told is all it knows. */
describe.each<[FoeName, stands: string]>([["chair", "idle"], ["crab", "sidle"], ["blister", "crawl"]])("the body of the %s", (who, stands) => {
  const creature = CREATURES[who];
  const w = createWorld(trialOf({ who, count: 1 }), { seed: 5 });
  const pilot = createPilot(w, SKILLS.good, 5);
  for (let i = 0; i < 60 * 9; i++) {
    w.hero.health = 100;
    advance(w, { ...steer(w, pilot), fire: false });
  }
  const foe = w.foes[0]!;
  const still = { t: 0.1, time: 1, seed: foe.id, way: foe.way, speed: { ...foe.pace } };
  const drawn = (own: unknown, act = stands): string => {
    const rig = new Rig(creature.bones);
    const moment = { ...still, act, own };
    strike(creature, rig, moment);
    return JSON.stringify([creature.bones.map(({ name }) => [...rig.point(name, [0, 0, 0])].map((v) => v.toFixed(4))), creature.glow(act, 0.1, moment)]);
  };

  it("looks the same whoever was drawn before it", () => {
    const [here, alone] = [tellsOf(foe, w, 1), drawn(undefined)];
    const first = drawn(here);
    expect(first).not.toBe(alone);
    expect(drawn(undefined)).toBe(alone);
    expect(drawn(here)).toBe(first);
  });
  it("keeps what it was told, whatever becomes of the fight", () => {
    const here = tellsOf(foe, w, 1);
    const falls = drawn(here, "death");
    for (let i = 0; i < 60; i++) advance(w, steer(w, pilot));
    expect(drawn(here, "death")).toBe(falls);
  });
});
it("is told nothing where its act says it all", () => {
  const w = createWorld(trialOf({ who: "hound", count: 1 }), { seed: 5 });
  for (let i = 0; i < 120; i++) advance(w, steer(w, createPilot(w, SKILLS.good, 5)));
  expect(tellsOf(w.foes[0]!, w, 1)).toBeUndefined();
});
