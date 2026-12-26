import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { HOUND, hound, placeOf, stanceOf } from "../../../src/levels/foes/hound";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, headingTo, turnTo, type World } from "../../../src/levels/world";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./hound";
import { GALLOP } from "./hound-rig";
import { at } from "./hound-shape";

/** The shapes test skips a nightmare that says itself where it can be met: this looks whether it says the truth, and whether its paws hold the floor. */

const rig = new Rig(creature.bones);
const parts = creature.parts();
const pose = (act: string, t: number, way = 0): ReturnType<typeof cornersOf> => {
  strike(creature, rig, { act, t, time: t, seed: 0, way, speed: { ahead: 0, left: 0 } });
  return cornersOf(creature, rig, parts);
};
const middle = (points: readonly (readonly number[])[]): number[] => [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2);
const FIGHTS = ["run", "windup", "leap", "snarl", "snap", "spring", "recoil", "sprawl", "flinch", "stagger"];

it.each(FIGHTS)("can be met where it is drawn: %s", (act) => {
  const { seconds } = creature.acts[act]!;
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * seconds;
    const corners = pose(act, t, act === "run" ? (i / 20) * GALLOP.stride : 0);
    const stance = stanceOf(act, t);
    const near = (name: Parameters<typeof placeOf>[0], drawn: number[], by: number): void => {
      const says = placeOf(name, stance);
      expect(Math.hypot(...says.map((v, k) => v - drawn[k]!)), `${name}, ${act} ${t.toFixed(2)} s: ${says.map((v) => v.toFixed(2))} is drawn at ${drawn.map((v) => v.toFixed(2))}`).toBeLessThan(by);
    };
    near("tangle", middle(corners.filter(({ part }) => part.lit === "weak").flatMap(({ points }) => points)), 0.1);
    near("head", middle(corners.filter(({ part }) => part.bone === "head").flatMap(({ points }) => points)), 0.16);
    near("haunch", middle(corners.filter(({ part }) => part.bone === "hips").flatMap(({ points }) => points)), 0.16);
  }
});

it("keeps above the floor in every act", () => {
  const low: string[] = [];
  for (const [act, { seconds }] of Object.entries(creature.acts)) {
    if (act === "rise") continue;
    const worst = new Map<string, [number, number]>();
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * seconds;
      for (const { part, points } of pose(act, t, (i / 24) * GALLOP.stride)) {
        const y = Math.min(...points.map((p) => p[1]));
        if (y < (worst.get(part.bone)?.[0] ?? -0.03)) worst.set(part.bone, [y, t]);
      }
    }
    for (const [bone, [y, t]] of worst) low.push(`${act} ${t.toFixed(2)} s: ${bone} ${(y * 100).toFixed(1)} cm`);
  }
  expect(low).toEqual([]);
});

it("does not slide on a paw that stands, in the run", () => {
  const soles = (["L", "R"] as const).flatMap((side) => [[`paw${side}`, at("frontSole", side === "L" ? 1 : -1)], [`toes${side}`, at("hindSole", side === "L" ? 1 : -1)]] as const);
  let worst = 0;
  for (const act of ["run", "runL", "runR"]) {
    let before: number[][] | null = null;
    for (let way = 0; way < GALLOP.stride * 2; way += 0.05) {
      pose(act, way / hound.tune.speed, way);
      const now = soles.map(([bone, p]) => [...rig.point(bone, p)]);
      if (before) now.forEach((p, i) => {
        const was = before![i]!;
        // Flat on the floor in both steps: over the ground it must not have moved.
        if (p[1]! < 0.008 && was[1]! < 0.008) worst = Math.max(worst, Math.abs(p[2]! + 0.05 - was[2]!));
      });
      before = now;
    }
  }
  expect(worst).toBeLessThan(0.02);
});

it("does not jump from one act into the next", () => {
  const leads: [string, number, string][] = [["windup", HOUND.leap.warns, "leap"], ["snarl", HOUND.snap.warns, "snap"], ["leap", HOUND.leap.lasts, "sprawl"], ["snap", HOUND.snap.lasts, "sprawl"]];
  for (const [from, t, to] of leads) {
    const [a, b] = [stanceOf(from, t), stanceOf(to, 0)];
    expect(Math.abs(a.up - b.up) + Math.abs(a.forth - b.forth), `${from} to ${to}`).toBeLessThan(0.14);
    expect(creature.acts[from]!.seconds).toBe(t);
  }
});

/** He stands there and looks where he is told to; `each` sees every step. */
function stands(count: number, seconds: number, looks: (w: World, first: Foe | undefined) => number, each: (w: World) => void): void {
  const w = createWorld(trialOf({ who: "hound", count }), { seed: 4 });
  const pilot = createPilot(w, SKILLS.good, 4);
  [w.hero.x, w.hero.z] = [0, -4];
  while (w.time < seconds) {
    w.hero.health = 100;
    advance(w, { ...steer(w, pilot), ahead: 0, right: 0, fire: false, dodge: false, cast: null, yaw: looks(w, w.foes[0]) });
    each(w);
    w.events.length = 0;
  }
}
type Own = { low: boolean; lying: number | null; circles: number };
const watches = (w: World, first: Foe | undefined): number => (first ? headingTo(w.hero, first) : 0);

it("leaps at his back when he looks away, and at his legs when he has watched it for four seconds", () => {
  for (const [looks, low, least] of [[(w: World, first?: Foe) => watches(w, first) + Math.PI, false, HOUND.shows], [watches, true, HOUND.patience]] as const) {
    let seen: Own | null = null;
    let warned = 0;
    stands(1, 12, looks, (w) => {
      const foe = w.foes[0];
      if (!foe || seen) return;
      if (foe.mood === "windup") warned = foe.t;
      if (foe.mood === "lunge") seen = { ...(foe.own as unknown as Own) };
    });
    expect(seen).not.toBeNull();
    expect(seen!.low).toBe(low);
    expect(seen!.circles).toBeGreaterThan(least);
    expect(warned).toBeGreaterThanOrEqual(0.6);
  }
});

it("never runs straight at him while it circles, and two of them soon run on opposite sides", () => {
  let [straight, apart, steps] = [0, 0, 0];
  stands(2, 14, watches, (w) => {
    const running = w.foes.filter(({ mood, t }) => mood === "chase" && t > 0.5);
    for (const foe of running) if (Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < 0.3) straight++;
    if (running.length < 2 || w.time < 4) return;
    steps++;
    if (Math.abs(turnTo(headingTo(w.hero, running[0]!), headingTo(w.hero, running[1]!))) > 1.6) apart++;
  });
  expect(straight).toBe(0);
  expect(steps).toBeGreaterThan(30);
  expect(apart / steps).toBeGreaterThan(0.6);
});

it("skids for a metre and a half after a miss, and then lies with its ribs towards him", () => {
  let from: { x: number; z: number } | null = null;
  let [done, aside] = [false, false];
  stands(1, 12, watches, (w) => {
    const foe = w.foes[0]!;
    if (!foe || done) return;
    // He steps aside at the last moment.
    if (foe.mood === "lunge" && !aside) [aside, w.hero.x, w.hero.z] = [true, w.hero.x + Math.cos(foe.heading) * 2.4, w.hero.z - Math.sin(foe.heading) * 2.4];
    if (w.events.some((event) => event.kind === "own" && event.what === "hound-skids")) from = { x: foe.x, z: foe.z };
    if (!from || foe.t < 0.9) return;
    done = true;
    expect(Math.hypot(foe.x - from.x, foe.z - from.z)).toBeGreaterThan(1.3);
    expect(Math.hypot(foe.x - from.x, foe.z - from.z)).toBeLessThan(1.7);
    // Its left side, where its legs and the open ribs are.
    expect(Math.abs(turnTo(foe.heading + Math.PI / 2, headingTo(foe, w.hero)))).toBeLessThan(1.1);
    expect(hound.volumes!(foe, w).find(({ weak }) => weak)!.r).toBeGreaterThan(0.2);
  });
  expect(done).toBe(true);
});
