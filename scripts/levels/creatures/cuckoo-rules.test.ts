import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { BEAK, CUCKOO, cuckoo, type CuckooOwn, stanceOf, TIP } from "../../../src/levels/foes/cuckoo";
import { strike } from "../../../src/levels/hits";
import { advance, createWorld } from "../../../src/levels/play";
import { stairwell } from "../../../src/levels/places/stairwell";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { trialOf } from "../../../src/levels/trial";
import { ahead, type Foe, STAND, STEP, type World } from "../../../src/levels/world";
import { cornersOf, Rig, strike as pose } from "../../arena/creatures/rig";
import { creature } from "./cuckoo";

/** The shapes test skips a nightmare that says itself where it can be met: this looks whether it says the truth. */

type Cuckoo = Foe<CuckooOwn>;
const cuckoosOf = (w: World): Cuckoo[] => w.foes.filter(({ who }) => who === "cuckoo") as Cuckoo[];
function trial(count = 1, seed = 1): World {
  const w = createWorld(trialOf({ who: "cuckoo", count }), { seed });
  while (cuckoosOf(w).length < count && w.time < 10) advance(w, STAND);
  return w;
}
const go = (w: World, seconds: number, until: () => boolean = () => false): void => {
  for (const end = w.time + seconds; w.time < end && !until(); ) advance(w, STAND);
};
const actOf = (w: World, foe: Foe): string => cuckoo.doing(foe, w).act;
/** Up to the first step of its dive, with him gone from where it aims if `away`. */
function diving(away = false): { w: World; foe: Cuckoo } {
  const w = trial();
  const foe = cuckoosOf(w)[0]!;
  go(w, 12, () => foe.mood === "lunge");
  expect(foe.mood).toBe("lunge");
  if (away) w.hero.x += 3;
  return { w, foe };
}
const SHOT = { points: 20, weak: true, by: "shot" as const };

it("can be met where it is drawn, in every act", () => {
  const w = trial();
  const foe = cuckoosOf(w)[0]!;
  Object.assign(foe, { x: 0, y: 0, z: 0, heading: 0, id: 0 });
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  const middle = (points: readonly (readonly number[])[]): number[] => [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2);
  const states: Readonly<Record<string, Partial<Cuckoo> & { why?: CuckooOwn["why"]; from?: number }>> = {
    fly: { mood: "chase", pace: { ahead: 3, left: 0 } }, windup: { mood: "windup" }, dive: { mood: "lunge" }, stagger: { mood: "stagger" }, flinch: { mood: "flinch" },
    stuck: { mood: "rest", why: "stuck" }, nailed: { mood: "rest", why: "nailed" }, bounce: { mood: "rest", why: "bounce" },
    hack: { mood: "rest" }, free: { mood: "rest", why: "stuck", from: CUCKOO.stuck }, off: { mood: "rest", why: "nailed", from: CUCKOO.stuck },
  };
  const bare = new Set<string>();
  for (const [act, { why = null, from = 0, ...state }] of Object.entries(states)) {
    for (let i = 0; i < 20; i++) {
      Object.assign(foe, state, { t: from + (i / 20) * creature.acts[act]!.seconds });
      Object.assign(foe.own, { why, sits: act === "hack", lands: CUCKOO.dive });
      w.dream = i / 20;
      const doing = cuckoo.doing(foe, w);
      expect(doing.act).toBe(act);
      const t = doing.t ?? 0;
      pose(creature, rig, { act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
      const corners = cornersOf(creature, rig, parts);
      const drawn = (one: (part: (typeof corners)[number]["part"]) => boolean): number[] => middle(corners.filter(({ part }) => one(part)).flatMap(({ points }) => points as never));
      const near = (ball: { x: number; y: number; z: number }, to: number[], by: number, what: string): void =>
        expect(Math.hypot(ball.x - to[0]!, ball.y - to[1]!, ball.z - to[2]!), `${what}, ${act} ${t.toFixed(2)} s: ${[ball.x, ball.y, ball.z].map((v) => v.toFixed(2))} is drawn at ${to.map((v) => v.toFixed(2))}`).toBeLessThan(by);
      // As it sways the balls stay behind by some centimetres.
      // He stands where its breast looks, and then behind its back.
      const { nod } = stanceOf(act, t);
      for (const side of [1, -1]) {
        Object.assign(w.hero, { x: 0, y: -Math.sin(nod) * 5 * side - 1.1, z: Math.cos(nod) * 5 * side });
        const [body, head, ...weak] = cuckoo.volumes!(foe, w);
        near(body!, drawn(({ bone }) => bone === "body"), 0.1, "body");
        near(head!, drawn(({ bone }) => bone === "head"), 0.13, "head");
        expect(weak.length, `${act} ${t.toFixed(2)} s, side ${side}`).toBe(side === 1 ? 1 : 0);
        if (weak[0]) near(weak[0], drawn(({ lit }) => lit === "weak"), 0.09, "gear");
        if (weak[0]) bare.add(act);
      }
    }
  }
  expect(bare.size).toBe(Object.keys(states).length);
});

it("holds the point of its beak in one place from the dive to the end of being stuck", () => {
  const rig = new Rig(creature.bones);
  for (const [act, from] of [["dive", 0.14], ["stuck", 0], ["nailed", 0]] as const) for (let t = from; t < creature.acts[act]!.seconds; t += 0.02) {
    pose(creature, rig, { act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
    const [x, y, z] = rig.point("head", [0, BEAK[0], BEAK[1]]);
    expect(Math.hypot(x, y - TIP[0], z - TIP[1]), `${act} ${t.toFixed(2)} s`).toBeLessThan(0.05);
  }
});

it("goes from each act into the next without a jump", () => {
  const rig = new Rig(creature.bones);
  const at = (act: string, t: number): number[] => {
    pose(creature, rig, { act, t, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
    return [...rig.point("body", [0, 0.36, 0]), ...rig.point("head", [0, 0.62, 0.05]), ...rig.point("wingL", [0.6, 0.75, -0.5])];
  };
  for (const [one, next] of [["rise", "idle"], ["windup", "dive"], ["dive", "stuck"], ["dive", "nailed"], ["stuck", "free"], ["nailed", "off"], ["free", "fly"], ["off", "fly"], ["bounce", "fly"], ["stagger", "fly"], ["flinch", "fly"]] as const) {
    const [a, b] = [at(one, creature.acts[one]!.seconds), at(next, 0)];
    // The wings of the flying acts keep time of their own; what is left is blended.
    for (let i = 0; i < 6; i++) expect(Math.abs(a[i]! - b[i]!), `${one} to ${next}`).toBeLessThan(0.09);
  }
});

it("circles three to four metres above him and six off", () => {
  const w = trial();
  const foe = cuckoosOf(w)[0]!;
  go(w, 12, () => foe.mood === "windup");
  expect(foe.y - w.hero.y).toBeGreaterThan(3);
  expect(foe.y - w.hero.y).toBeLessThan(4.2);
  const gap = Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z);
  expect(gap).toBeGreaterThan(CUCKOO.from);
  expect(gap).toBeLessThan(CUCKOO.to);
});

it("dives on the stroke of a second, one at a time", () => {
  const w = trial(4, 3);
  const dives: number[] = [];
  const before = new Map<number, string>();
  while (w.time < 60) {
    [w.hero.health, w.hero.x, w.hero.z] = [100, Math.sin(w.time) * 2, 0];
    advance(w, STAND);
    const all = cuckoosOf(w);
    expect(all.filter(({ mood }) => mood === "windup").length).toBeLessThan(2);
    expect(all.filter(({ mood, t }) => mood === "lunge" && t > 0.02 && t < 0.25).length).toBeLessThan(2);
    for (const { id, mood } of all) {
      if (mood === "lunge" && before.get(id) !== "lunge") dives.push(w.dream);
      before.set(id, mood);
    }
  }
  expect(dives.length).toBeGreaterThan(12);
  for (const [i, at] of dives.entries()) {
    expect(Math.abs(at - Math.round(at)), `dive at ${at}`).toBeLessThan(STEP * 2.5);
    if (i) expect(at - dives[i - 1]!).toBeGreaterThan(0.9);
  }
});

it("hits him where he stood still, once", () => {
  const { w } = diving();
  go(w, 1);
  expect(w.lostHealth).toBe(cuckoo.tune.damage);
});

it("misses him when he has gone, and is stuck for 1.4 s in the floor where he was", () => {
  const { w, foe } = diving(true);
  const { aim } = foe.own;
  go(w, 2, () => foe.mood === "rest");
  expect(actOf(w, foe)).toBe("stuck");
  expect(w.lostHealth).toBe(0);
  const tip = ahead(foe, TIP[1]);
  // It goes on through where his breast was, down to the floor behind him.
  expect(Math.hypot(tip.x - aim!.x, tip.z - aim!.z)).toBeLessThan(2);
  expect(foe.y).toBeCloseTo(0, 2);
  const since = w.time;
  go(w, 3, () => actOf(w, foe) !== "stuck");
  expect(w.time - since).toBeGreaterThan(CUCKOO.stuck - 0.05);
  expect(w.time - since).toBeLessThan(CUCKOO.stuck + 0.05);
  go(w, 3);
  expect(foe.y).toBeGreaterThan(2.5);
});

it("goes spinning away when its gear is shot out in the dive, and is broken by what stops it", () => {
  const { w, foe } = diving(true);
  go(w, 0.2);
  const from = { x: foe.x, z: foe.z };
  strike(w, foe, SHOT, [0, 0, 1]);
  expect(actOf(w, foe)).toBe("spin");
  expect(w.foes).toContain(foe);
  const way = foe.own.way.z;
  expect(way).toBeGreaterThan(5);
  go(w, 0.3);
  expect(Math.hypot(foe.x - from.x, foe.z - from.z)).toBeGreaterThan(1.5);
  go(w, 3, () => !w.foes.includes(foe));
  expect(w.foes).not.toContain(foe);
  expect(w.lostHealth).toBe(0);
});

it("does not fall before its first dive: the first hit rouses it, and the next ones ring off", () => {
  for (const weak of [true, false]) for (const points of [20, 90]) {
    const w = trial();
    const foe = cuckoosOf(w)[0]!;
    go(w, 6, () => foe.mood === "chase");
    strike(w, foe, { points, weak, by: "shot" }, [0, 0, 1]);
    expect(foe.health).toBe(points === 90 ? 1 : weak ? 10 : 1);
    const [left, since] = [foe.health, w.dream];
    // Whatever he does, it calls and comes.
    const comes = (): boolean => foe.mood === "lunge";
    while (!comes() && w.dream < since + 5) {
      go(w, 0.24, comes);
      if (!comes()) strike(w, foe, { points, weak, by: "shot" }, [0, 0, 1]);
    }
    expect(foe.mood, `${points} ${weak}`).toBe("lunge");
    expect(w.dream - since).toBeLessThan(3.2);
    expect(foe.health).toBeLessThanOrEqual(left);
  }
});

it("falls to one shot in the gear while it circles after its first dive, and to two anywhere else", () => {
  for (const [weak, points, needed] of [[true, 20, 1], [false, 10, 2]] as const) {
    const { w, foe } = diving(true);
    go(w, 6, () => foe.mood === "chase");
    let shots = 0;
    for (; w.foes.includes(foe) && shots < 9; shots++) strike(w, foe, { points, weak, by: "shot" }, [0, 0, 1]);
    expect(shots).toBe(needed);
  }
});

it("gets to dive at a machine that plays, alone and in the tower", () => {
  for (const [name, level, part] of [["trial", trialOf({ who: "cuckoo", count: 2 }), 0], ["tower", stairwell, 0]] as const) {
    let [all, dived] = [0, 0];
    for (const seed of [1, 2, 3]) {
      const w = createWorld(level, { seed, part });
      const pilot = createPilot(w, SKILLS.fair, seed);
      const seen = new Map<number, boolean>();
      while (w.time < 45 && !w.over && w.part === part) {
        advance(w, steer(w, pilot));
        for (const { id, mood } of cuckoosOf(w)) seen.set(id, (seen.get(id) ?? false) || mood === "lunge");
      }
      all += seen.size;
      dived += [...seen.values()].filter(Boolean).length;
    }
    expect(all, name).toBeGreaterThan(5);
    expect(dived / all, `${name}: ${dived} of ${all}`).toBeGreaterThan(0.66);
  }
});
