import { describe, expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { type ChairOwn, LEGS, OPENS, ownPlace, SIT, STAB } from "../../../src/levels/foes/chair";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import type { Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./chair";
import { stage } from "./chair-acts";
import { ELBOW, EYES, footOf, LAMP, onLeg, WRIST } from "./chair-shape";

/** Whatever the Empty Chair does, its feet are drawn where the rules have them, its point lands where it was marked, and nothing jumps.
 * What can be shot at is where the rules have it: the bindings of its front legs, and its lamp once one of them is gone. */

const SEEN: readonly [bone: string, at: Vec3][] = [["seat", [0, 1.98, 0]], ["back", EYES], ["lamp", LAMP], ["foreL", WRIST], ["sleeveL", ELBOW], ...LEGS.map((leg): [string, Vec3] => [`shin${leg}`, onLeg(leg, 9)])];

function play(only: string, seconds: number, broken: readonly string[] = []) {
  const w = createWorld(trialOf({ who: "chair", count: 1, only }), { seed: 5 });
  const pilot = createPilot(w, SKILLS.good, 5);
  stage.w = w;
  const rig = new Rig(creature.bones);
  const worst = { foot: 0, footAt: "", tip: 0, jump: 0, jumpAt: "", stabs: 0, piece: 0, pieceAt: "", lamp: 0, lampAt: "" };
  let last: number[][] | null = null;
  let [act, since, t] = ["", 9, 0];
  let before: { act: string; t: number } | null = null;
  while (!w.over && w.time < seconds) {
    w.hero.health = 100;
    const [foe] = w.foes as [Foe<ChairOwn>?];
    if (foe) {
      foe.health = 2000;
      for (const name of Object.keys(foe.own.pieces)) foe.own.pieces[name] = broken.includes(name) ? 0 : 260;
    }
    advance(w, steer(w, pilot));
    w.events.length = 0;
    if (!foe || foe.mood === "rise") continue;
    const doing = FOES.chair.doing(foe, w);
    if (doing.act !== act || (doing.t ?? 9) < t - 0.1) [before, act, since, t] = [act ? { act, t } : null, doing.act, 0, 0];
    else since += 1 / 60;
    t = doing.t ?? t + 1 / 60;
    strike(creature, rig, { act, t, since, broken, ...(before && { before }), time: w.time, seed: foe.id, way: foe.way, speed: { ahead: foe.vx * Math.sin(foe.heading) + foe.vz * Math.cos(foe.heading), left: foe.vx * Math.cos(foe.heading) - foe.vz * Math.sin(foe.heading) } });
    const where = `${act} ${t.toFixed(2)}`;
    for (const leg of LEGS) {
      const foot = foe.own.feet[leg];
      if (foot.held || since < 0.13) continue; // a leg that was in the air when it was interrupted comes down in the blend
      const [x, z] = ownPlace(foe, foot);
      const p = rig.point(`tip${leg}`, footOf(leg));
      const off = Math.hypot(p[0] - x, p[1] - foot.up, p[2] - z);
      if (off > worst.foot) [worst.foot, worst.footAt] = [off, `${leg} ${where}`];
    }
    if (since > 0.13 && !FOES.chair.aloft!(foe)) for (const ball of FOES.chair.volumes!(foe, w)) {
      if (!ball.weak) continue;
      const [x, z] = ownPlace(foe, ball);
      const leg = ball.piece === "legL" ? "FL" : "FR";
      const p = ball.piece === undefined ? rig.point("lamp", LAMP) : rig.point(`tip${leg}`, onLeg(leg, 16));
      const off = Math.hypot(p[0] - x, p[1] - (ball.y - foe.y), p[2] - z);
      if (act === "sit" && t < SIT.lands + 0.1) continue; // nothing hits what is in the air
      if (ball.piece !== undefined && off > worst.piece) [worst.piece, worst.pieceAt] = [off, `${leg} ${where}`];
      if (ball.piece === undefined && off > worst.lamp && OPENS[act] && t > OPENS[act][0] + 0.2 && t < OPENS[act][1]) [worst.lamp, worst.lampAt] = [off, where];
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
  it.each(["stab", "sit", "sleeves", "scrape", "cane", "chairs", "spill"])("stands on its own feet in %s", (only) => {
    const worst = play(only, 40);
    console.info(only, JSON.stringify(worst, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v)));
    expect(worst.foot, worst.footAt).toBeLessThan(0.12); // idle, it lifts a short foot by 10 cm
    expect(worst.tip).toBeLessThan(0.15);
    expect(worst.piece, worst.pieceAt).toBeLessThan(0.25);
    expect(worst.lamp, worst.lampAt).toBeLessThan(0.27); // it swings to the sides, and its ball is 0.36 wide
    expect(worst.jump, worst.jumpAt).toBeLessThan(1.5); // the fastest blow
  });
  it.each([["legL"], ["legR"], ["legL", "legR"]])("without %s %s", (...broken) => {
    const worst = play("cane", 30, broken.filter(Boolean));
    console.info(broken, JSON.stringify(worst, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v)));
    expect(worst.foot, worst.footAt).toBeLessThan(0.12);
    expect(worst.piece, worst.pieceAt).toBeLessThan(0.25);
    expect(worst.lamp, worst.lampAt).toBeLessThan(0.27); // it swings to the sides, and its ball is 0.36 wide
    expect(worst.jump, worst.jumpAt).toBeLessThan(1.5);
  });
});
