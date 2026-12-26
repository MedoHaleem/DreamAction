import { describe, expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { type ChairOwn, LEGS, ownPlace, STAB } from "../../../src/levels/foes/chair";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import type { Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./chair";
import { stage } from "./chair-acts";
import { ELBOW, EYES, footOf, LAMP, onLeg, WRIST } from "./chair-shape";

/** Whatever the Empty Chair does, its feet are drawn where the rules have them, its point lands where it was marked, and nothing jumps. */

const SEEN: readonly [bone: string, at: Vec3][] = [["seat", [0, 1.98, 0]], ["back", EYES], ["lamp", LAMP], ["foreL", WRIST], ["sleeveL", ELBOW], ...LEGS.map((leg): [string, Vec3] => [`shin${leg}`, onLeg(leg, 9)])];

function play(only: string, seconds: number) {
  const w = createWorld(trialOf({ who: "chair", count: 1, only }), { seed: 5 });
  const pilot = createPilot(w, SKILLS.good, 5);
  stage.w = w;
  const rig = new Rig(creature.bones);
  const worst = { foot: 0, footAt: "", tip: 0, jump: 0, jumpAt: "", stabs: 0 };
  let last: number[][] | null = null;
  let [act, since, t] = ["", 9, 0];
  let before: { act: string; t: number } | null = null;
  while (!w.over && w.time < seconds) {
    w.hero.health = 100;
    const [foe] = w.foes as [Foe<ChairOwn>?];
    if (foe) foe.health = Math.max(foe.health, 2000);
    advance(w, steer(w, pilot));
    w.events.length = 0;
    if (!foe || foe.mood === "rise") continue;
    const doing = FOES.chair.doing(foe, w);
    if (doing.act !== act || (doing.t ?? 9) < t - 0.1) [before, act, since, t] = [act ? { act, t } : null, doing.act, 0, 0];
    else since += 1 / 60;
    t = doing.t ?? t + 1 / 60;
    strike(creature, rig, { act, t, since, ...(before && { before }), time: w.time, seed: foe.id, way: foe.way, speed: { ahead: foe.vx * Math.sin(foe.heading) + foe.vz * Math.cos(foe.heading), left: foe.vx * Math.cos(foe.heading) - foe.vz * Math.sin(foe.heading) } });
    const where = `${act} ${t.toFixed(2)}`;
    for (const leg of LEGS) {
      const foot = foe.own.feet[leg];
      if (foot.held || since < 0.13) continue; // a leg that was in the air when it was interrupted comes down in the blend
      const [x, z] = ownPlace(foe, foot);
      const p = rig.point(`tip${leg}`, footOf(leg));
      const off = Math.hypot(p[0] - x, p[1] - foot.up, p[2] - z);
      if (off > worst.foot) [worst.foot, worst.footAt] = [off, `${leg} ${where}`];
    }
    if (foe.attack === "stab") for (const { at } of STAB.hits) if (Math.abs(foe.at - at) < 0.009) {
      const [x, z] = ownPlace(foe, foe.own.aim!);
      const p = rig.point("tipFL", footOf("FL"));
      worst.tip = Math.max(worst.tip, Math.hypot(p[0] - x, p[2] - z));
      worst.stabs++;
    }
    const now = SEEN.map(([bone, at]) => [...rig.point(bone, at)]);
    if (last) now.forEach((p, i) => {
      const fast = Math.hypot(p[0]! - last![i]![0]!, p[1]! - last![i]![1]!, p[2]! - last![i]![2]!);
      if (fast > worst.jump) [worst.jump, worst.jumpAt] = [fast, `${SEEN[i]![0]} ${where}`];
    });
    last = now;
  }
  stage.w = null;
  return worst;
}

describe("the Empty Chair", () => {
  it.each(["stab", "sit", "sleeves", "scrape", "cane", "chairs"])("stands on its own feet in %s", (only) => {
    const worst = play(only, 40);
    console.info(only, JSON.stringify(worst, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v)));
    expect(worst.foot, worst.footAt).toBeLessThan(0.12); // idle, it lifts a short foot by 10 cm
    expect(worst.tip).toBeLessThan(0.15);
    expect(worst.jump, worst.jumpAt).toBeLessThan(1.5); // the fastest blow
  });
});
