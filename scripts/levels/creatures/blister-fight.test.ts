import { expect, it } from "vitest";
import "../../../src/levels/foes";
import type { BlisterOwn } from "../../../src/levels/foes/blister";
import { createPilot, type Skill, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import type { Foe } from "../../../src/levels/world";

/** Whether it gets to show what it can before a player of some skill has felled it. Its life is counted from when it is up. */

interface Fight {
  lives: number;
  spits: number;
  arches: number;
  stings: number;
  lost: number;
}
function fight(skill: Skill, seed: number, count = 1): Fight {
  const w = createWorld(trialOf({ who: "blister", count }), { seed });
  const pilot = createPilot(w, skill, seed * 13 + 5);
  const seen: Fight = { lives: 0, spits: 0, arches: 0, stings: 0, lost: 0 };
  const before = new Map<number, string>();
  for (let step = 0; step < 60 * 60 && (step < 60 || w.foes.length > 0); step++) {
    advance(w, steer(w, pilot));
    for (const foe of w.foes as Foe<BlisterOwn>[]) {
      if (foe.mood !== "rise") seen.lives += 1 / 60 / count;
      const now = `${foe.mood}${foe.own.stings ? "/sting" : ""}`;
      if (now === before.get(foe.id)) continue;
      before.set(foe.id, now);
      if (now === "lunge") seen.spits++;
      if (now === "windup/sting") seen.arches++;
      if (now === "lunge/sting") seen.stings++;
    }
    w.events.length = 0;
  }
  seen.lost = w.lostHealth;
  return seen;
}
const mean = (list: readonly number[]): number => list.reduce((sum, v) => sum + v, 0) / list.length;
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

it("spits and arches before it falls, and does not outstay its welcome", () => {
  const all = SEEDS.map((seed) => fight(SKILLS.fair, seed));
  expect(Math.min(...all.map(({ spits, arches }) => spits + arches))).toBeGreaterThanOrEqual(1);
  expect(mean(all.map(({ spits }) => spits))).toBeGreaterThan(0.9);
  expect(mean(all.map(({ arches }) => arches))).toBeGreaterThan(0.6);
  expect(mean(all.map(({ lives }) => lives))).toBeGreaterThan(5);
  expect(mean(all.map(({ lives }) => lives))).toBeLessThan(9);
});
it("stings even the good when there are two of it", () => {
  expect(mean(SEEDS.map((seed) => fight(SKILLS.good, seed, 2).stings))).toBeGreaterThan(0.7);
});
