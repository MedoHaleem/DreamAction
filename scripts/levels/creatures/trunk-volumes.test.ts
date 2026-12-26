import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { stanceOf, trunk, TRUNK } from "../../../src/levels/foes/trunk";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { STAND, type Foe } from "../../../src/levels/world";
import { strike } from "../../../src/levels/hits";
import { cornersOf, Rig, strike as pose } from "../../arena/creatures/rig";
import { creature } from "./trunk";
import { ARMS } from "./trunk-form";

/** The shapes test skips a nightmare that says itself where it can be met: this looks whether it says the truth. */

const RESTS = ["hide", "glows", "wake", "gulp", "sprawl", "torn"];

function middle(points: readonly (readonly number[])[]): number[] {
  return [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2);
}

it("can be met where it is drawn, in every act", () => {
  const w = createWorld(trialOf({ who: "trunk", count: 1 }), { seed: 1 });
  while (!w.foes.length && w.time < 10) advance(w, STAND);
  const foe = w.foes[0]! as Foe & { own: Record<string, unknown> };
  [w.hero.x, w.hero.y, w.hero.z] = [0, 0, 3];
  Object.assign(foe, { x: 0, y: 0, z: 0, heading: 0, id: 0 });
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  const seen = new Set<string>();
  for (const act of [...RESTS, "windup", "hold", "pounce", "stagger", "flinch"]) {
    const { seconds } = creature.acts[act]!;
    for (let i = 0; i <= 20; i++) {
      const t = (i / 20) * seconds;
      foe.mood = RESTS.includes(act) ? "rest" : act === "pounce" ? "lunge" : act === "hold" ? "windup" : (act as Foe["mood"]);
      foe.t = t;
      Object.assign(foe.own, { why: act === "glows" ? "hide" : act, glows: act === "glows", holds: act === "hold", duck: 0 });
      const doing = trunk.doing(foe, w);
      expect(doing.act).toBe(act);
      pose(creature, rig, { act, t: doing.t ?? 0, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
      const corners = cornersOf(creature, rig, parts);
      const drawn = (bone: string): number[] => middle(corners.filter(({ part }) => part.bone === bone).flatMap(({ points }) => points as never));
      const lock = middle(corners.filter(({ part }) => part.lit === "weak").flatMap(({ points }) => points as never));
      const volumes = trunk.volumes!(foe as never, w);
      const near = (balls: readonly { x: number; y: number; z: number }[], to: number[], by: number, what: string): void => {
        const at = middle(balls.map(({ x, y, z }) => [x, y, z]));
        expect(Math.hypot(at[0]! - to[0]!, at[1]! - to[1]!, at[2]! - to[2]!), `${what}, ${act} ${t.toFixed(2)} s: ${at.map((v) => v.toFixed(2))} is drawn at ${to.map((v) => v.toFixed(2))}`).toBeLessThan(by);
      };
      near(volumes.filter((v) => v.worth === 0), drawn("lid"), 0.12, "lid");
      near(volumes.filter((v) => v.worth !== 0 && !v.weak), drawn("case"), 0.12, "case");
      const weak = volumes.filter((v) => v.weak);
      const open = stanceOf(act, doing.t ?? 0).gape > TRUNK.bare;
      expect(weak.length, `${act} ${t.toFixed(2)} s`).toBe(open ? 1 : 0);
      if (open) near(weak, lock, 0.08, "lock");
      if (open) seen.add(act);
    }
  }
  expect([...seen].sort()).toEqual(expect.arrayContaining(["pounce", "sprawl", "torn", "windup"]));
  expect(seen).not.toContain("wake");
});

function placed(own: Record<string, unknown> = {}): { w: ReturnType<typeof createWorld>; foe: Foe } {
  const level = trialOf({ who: "trunk", count: 1 });
  const w = createWorld({ ...level, beats: level.beats.map((beat) => ({ ...beat, comes: beat.comes!.map((one) => ({ ...one, own: { placed: true, ...own } })) })) }, { seed: 2 });
  while (!w.foes.length && w.time < 10) advance(w, STAND);
  return { w, foe: w.foes[0]! };
}
const go = (w: ReturnType<typeof createWorld>, seconds: number, until: () => boolean = () => false): void => {
  for (const end = w.time + seconds; w.time < end && !until(); ) advance(w, STAND);
};

it("stands shut among the luggage until he is near", () => {
  const { w, foe } = placed();
  const { x, z } = foe;
  w.hero.z = z - TRUNK.wakes - 0.5;
  go(w, 6);
  expect([trunk.doing(foe as never, w).act, foe.x, foe.z]).toEqual(["hide", x, z]);
  w.hero.z = z - TRUNK.wakes + 0.3;
  go(w, 0.2);
  expect(trunk.doing(foe as never, w).act).toBe("wake");
});

it("shows its embers while it waits in the dark", () => {
  const { w, foe } = placed();
  w.hero.z = foe.z - TRUNK.wakes - 1;
  go(w, 0.2);
  expect(trunk.doing(foe as never, w).act).toBe("hide");
  w.own = { dark: 1 };
  go(w, 0.1);
  expect(trunk.doing(foe as never, w).act).toBe("glows");
});

/** Up to the step in which its jaws are around him, and not yet shut. */
function caught(): { w: ReturnType<typeof createWorld>; act: () => string } {
  const { w, foe } = placed();
  w.hero.z = foe.z - 3;
  const act = (): string => trunk.doing(foe as never, w).act;
  go(w, 12, () => act() === "hold");
  expect(act()).toBe("hold");
  expect(w.lostHealth).toBe(0);
  return { w, act };
}
it("bites as its lid claps shut, holds him, and lets go of him when he dodges", () => {
  const { w, act } = caught();
  go(w, TRUNK.snaps - 0.03);
  expect(w.lostHealth).toBe(0);
  go(w, 0.06);
  expect(act()).toBe("hold");
  expect(w.lostHealth).toBe(trunk.tune.damage);
  expect(w.hero.snared).toBeGreaterThan(0.6);
  go(w, 0.2);
  advance(w, { ...STAND, dodge: true });
  go(w, 0.1);
  expect(act()).toBe("torn");
  expect(w.hero.snared).toBe(0);
});
it("bites on nothing when he dodges before its lid is shut", () => {
  const { w, act } = caught();
  advance(w, { ...STAND, dodge: true });
  go(w, 0.2);
  expect(act()).toBe("sprawl");
  expect(w.lostHealth).toBe(0);
  expect(w.hero.snared).toBe(0);
});

it("leaps once in spite of hits in the lock, and is broken off by them afterwards", () => {
  const { w, foe } = placed({ awake: true });
  w.hero.z = foe.z - 3;
  const blow = { points: 1, weak: true, by: "shot" as const };
  const windup = (): void => {
    go(w, 12, () => foe.mood === "windup");
    go(w, 0.4);
    expect(foe.mood).toBe("windup");
    strike(w, foe, blow, [0, 0, 1]);
    go(w, 0.05);
  };
  windup();
  expect([foe.mood, foe.t > 0.4]).toEqual(["windup", true]);
  go(w, 6, () => foe.mood === "rest");
  windup();
  expect(foe.mood).toBe("stagger");
});

it("keeps its hands where they stand while it runs", () => {
  const rig = new Rig(creature.bones);
  const { speed } = trunk.tune;
  const last = new Map<string, readonly number[]>();
  let slips = 0;
  for (let t = 0; t < 0.8; t += 1 / 60) {
    pose(creature, rig, { act: "scuttle", t, time: t, seed: 0, way: speed * t, speed: { ahead: speed, left: 0 } });
    for (const { name, wrist } of ARMS) {
      const [x, y, z] = rig.point(`hand${name}`, wrist);
      const [was, now] = [last.get(name), [x, y, z + speed * t]];
      if (was && was[1]! < 0.078 && y < 0.078) slips = Math.max(slips, Math.hypot(now[0]! - was[0]!, now[2]! - was[2]!));
      last.set(name, now);
    }
  }
  expect(slips).toBeLessThan(0.03);
});
