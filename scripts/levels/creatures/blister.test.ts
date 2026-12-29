import { expect, it } from "vitest";
import "../../../src/levels/foes";
import { BLISTER, type BlisterOwn, blister, SPINES } from "../../../src/levels/foes/blister";
import { FOES } from "../../../src/levels/foes";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, headingTo, STEP, type World } from "../../../src/levels/world";
import { BLEND, cornersOf, type Moment, Rig, strike } from "../../arena/creatures/rig";
import { creature, tells } from "./blister";
import { onLeg, PACKS, POINT, SIDES } from "./blister-shape";

/** The shapes test skips a nightmare that says itself where it can be met: this looks whether it says the truth, and whether its needles hold the floor. */

const rig = new Rig(creature.bones);
const parts = creature.parts();
type Points = readonly (readonly number[])[];
const middle = (points: Points): number[] => [0, 1, 2].map((i) => (Math.min(...points.map((p) => p[i]!)) + Math.max(...points.map((p) => p[i]!))) / 2);
const GAITS: Readonly<Record<string, number>> = { crawl: blister.tune.speed, run: BLISTER.flees.fast };

it("keeps above the floor in every act, however long it is", () => {
  const low: string[] = [];
  for (const [act, { seconds }] of Object.entries(creature.acts)) for (const phase of [0, 1, 2]) {
    const worst = new Map<string, [number, number]>();
    for (let i = 0; i <= 30; i++) {
      const t = (i / 30) * seconds;
      const ahead = GAITS[act] ?? 0;
      strike(creature, rig, { act, t, time: t, seed: -1 - phase, way: ahead * t, speed: { ahead, left: 0 }, phase });
      // Its needles may go in: the one it stings with, and the points of its feet.
      const most = (bone: string): number => (/needle/.test(bone) && /sting|stuck|pulls/.test(act) ? -0.12 : -0.03);
      for (const { part, points } of cornersOf(creature, rig, parts)) {
        const y = Math.min(...points.map((p) => p[1]));
        if (y < (worst.get(part.bone)?.[0] ?? most(part.bone))) worst.set(part.bone, [y, t]);
      }
    }
    for (const [bone, [y, t]] of worst) low.push(`${act} (${5 - phase} packs) ${t.toFixed(2)} s: ${bone} ${(y * 100).toFixed(1)} cm`);
  }
  expect(low).toEqual([]);
});

it("does not jump from one act into the next", () => {
  const first = (act: string): readonly number[] => SPINES[act]![0]!.slice(1);
  const last = (act: string): readonly number[] => SPINES[act]!.at(-1)!.slice(1);
  for (const [from, to] of [["rise", "crawl"], ["crawl", "windup"], ["windup", "spit"], ["spit", "rest"], ["rest", "crawl"], ["crawl", "arch"], ["arch", "sting"], ["sting", "stuck"], ["sting", "pulls"], ["stuck", "crawl"], ["pulls", "crawl"], ["flinch", "crawl"], ["stagger", "crawl"]] as const) {
    first(to).forEach((v, i) => expect(Math.abs(v - last(from)[i]!), `${from} to ${to}, number ${i}`).toBeLessThan(0.08));
  }
  for (const [act, { seconds, loops }] of Object.entries(creature.acts)) if (!loops) expect(SPINES[act]!.at(-1)![0], act).toBeCloseTo(seconds, 5);
});

interface Watch {
  (w: World, foe: Foe<BlisterOwn> | undefined, step: number): void;
}
/** He stands there with his weapon down unless he is told otherwise; `each` sees every step. */
function stands(seconds: number, each: Watch, his: Partial<ReturnType<typeof steer>> = {}, seed = 4): World {
  const w = createWorld(trialOf({ who: "blister" }), { seed });
  const pilot = createPilot(w, SKILLS.good, seed);
  [w.hero.x, w.hero.z] = [0, -4];
  for (let step = 0; w.time < seconds; step++) {
    const foe = w.foes[0] as Foe<BlisterOwn> | undefined;
    w.hero.health = 100;
    advance(w, { ...steer(w, pilot), ahead: 0, right: 0, fire: false, dodge: false, cast: null, yaw: foe ? headingTo(w.hero, foe) : 0, ...his });
    each(w, w.foes[0] as Foe<BlisterOwn> | undefined, step);
    w.events.length = 0;
  }
  return w;
}
const shoot = (w: World, foe: Foe, weak = false): void => {
  // As the shots do it, without aiming.
  const points = FOES.blister.takes!(w, foe, { points: 5, weak, by: "shot" } as never, [0, 0, 1]);
  foe.health -= points as number;
};

it("can be met where it is drawn, and stands on needles that do not slide, in a whole fight", () => {
  let [far, slides, sinks, seen] = [["", 0] as [string, number], ["", 0] as [string, number], ["", 0] as [string, number], new Set<string>()];
  let [act, since, before]: [string, number, Moment["before"]] = ["", 0, undefined];
  let was: { act: string; feet: number[][]; stood: boolean[] } | null = null;
  stands(40, (w, foe, step) => {
    if (!foe || foe.mood === "rise") return;
    if ([900, 1300].includes(step)) shoot(w, foe);
    const now = blister.doing(foe, w);
    if (now.act !== act) [before, act, since] = [act ? { act, t: was ? since : 0 } : undefined, now.act, 0];
    else since += STEP;
    seen.add(act);
    strike(creature, rig, { act, t: now.t ?? w.dream, time: w.dream, seed: foe.id, way: foe.way, speed: foe.pace, own: tells(foe, w, 1), since, ...(before ? { before } : {}) });
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    const inWorld = ([x, y, z]: readonly number[]): number[] => [foe.x + x! * cos + z! * sin, foe.y + y!, foe.z - x! * sin + z! * cos];
    if (since > BLEND) {
      const drawn = inWorld(middle(cornersOf(creature, rig, parts).filter(({ part }) => part.lit === "weak").flatMap(({ points }) => points)));
      const ball = blister.volumes!(foe, w).find(({ weak }) => weak)!;
      const off = Math.hypot(ball.x - drawn[0]!, ball.y - drawn[1]!, ball.z - drawn[2]!);
      if (off > far[1]) far = [`${act} ${foe.t.toFixed(2)}`, off];
    }
    const feet = PACKS.slice(0, foe.own.packs).flatMap((pack) => SIDES.map(([side, left]) => inWorld(rig.point(`shin${pack}${side}`, onLeg(pack, left, POINT)))));
    // Both moments lie after the blend: while one act leads over into the next, the legs of neither stand quite where its feet are.
    if (was?.act === act && since - STEP > BLEND && was.feet.length === feet.length) feet.forEach((p, i) => {
      const old = was!.feet[i]!;
      if (p[1]! < 0.006 && old[1]! < 0.006 && foe.own.feet[i]!.goes === null && was!.stood[i]) {
        const slid = Math.hypot(p[0]! - old[0]!, p[2]! - old[2]!);
        if (slid > slides[1]) slides = [`${act} ${foe.t.toFixed(2)}: foot ${i}`, slid];
      }
      if (-p[1]! > sinks[1]) sinks = [`${act} ${foe.t.toFixed(2)}: foot ${i}`, -p[1]!];
    });
    was = { act, feet, stood: foe.own.feet.map(({ goes }) => goes === null) };
  });
  expect([...seen].sort()).toEqual(expect.arrayContaining(["arch", "crawl", "rest", "spit", "sting", "windup"]));
  expect(far[1], far[0]).toBeLessThan(0.1);
  // The jerk of its blow drags the front pair by two centimetres.
  expect(slides[1], slides[0]).toBeLessThan(0.025);
  expect(sinks[1], sinks[0]).toBeLessThan(0.04);
});

it("spits three pills that burst a second after they lie there", () => {
  let [thrown, warned] = [0, 9];
  const lies = new Map<number, number>();
  stands(9, (w, foe) => {
    thrown += w.events.filter((event) => event.kind === "bolt" && event.what === "thrown").length;
    if (foe?.mood === "lunge" && !foe.own.stings && foe.t < 2 * STEP) warned = Math.min(warned, BLISTER.spit.warns);
    for (const zone of w.zones) if (zone.kind === "pill" && zone.t < zone.warn) lies.set(zone.id, zone.t);
  });
  expect(thrown).toBeGreaterThanOrEqual(3);
  expect(thrown % 3).toBe(0);
  expect(warned).toBeGreaterThanOrEqual(0.6);
  expect(Math.max(...lies.values())).toBeGreaterThan(0.95);
  expect(lies.size).toBeGreaterThanOrEqual(3);
});

it("stings him who stays near, and leaves him slow for two seconds", () => {
  let [slow, stung, whole, steps] = [0, false, 0, 0];
  stands(40, (w, foe) => {
    if (w.events.some((event) => event.kind === "attack" && event.who === "blister")) if (foe!.own.got) [stung, w.hero.x, w.hero.z] = [true, 0, 9];
    if (!stung || steps > 200) return;
    steps++;
    if (w.hero.slowed === BLISTER.poison.share) slow++;
    else if (w.hero.slowed === 1) whole++;
  });
  expect(stung).toBe(true);
  expect(slow * STEP).toBeGreaterThan(1.9);
  expect(slow * STEP).toBeLessThan(2.1);
  expect(whole).toBeGreaterThan(0);
});

it("gets stuck in the floor when he steps out of the way", () => {
  let [stuck, longest] = [false, 0];
  stands(40, (w, foe) => {
    if (!foe) return;
    if (foe.mood === "lunge" && foe.own.stings && foe.t < 2 * STEP) [w.hero.x, w.hero.z] = [w.hero.x + Math.cos(foe.heading) * 1.3, w.hero.z - Math.sin(foe.heading) * 1.3];
    if (foe.mood === "rest" && foe.own.stings && !foe.own.got) [stuck, longest] = [true, Math.max(longest, foe.t)];
  });
  expect(stuck).toBe(true);
  expect(longest).toBeGreaterThan(1.4);
});

it("loses a pack with a shot, gets faster, and with only three left flees four metres first", () => {
  let [from, gone, fastest]: [{ x: number; z: number } | null, number, number] = [null, 0, 0];
  let bursts = 0;
  let after: string | null = null;
  stands(12, (w, foe, step) => {
    if (!foe) return;
    if (step === 150 || step === 180 || step === 480) shoot(w, foe);
    bursts += w.events.filter((event) => event.kind === "own" && event.what === "blister-bursts").length;
    if (step === 170) expect(foe.own.packs).toBe(4);
    if (step === 181) [expect(foe.own.packs).toBe(3), from = { x: foe.x, z: foe.z }];
    if (from && foe.own.flees > 0) [gone, fastest] = [Math.hypot(foe.x - from.x, foe.z - from.z), Math.max(fastest, foe.pace.ahead)];
    if (from && foe.own.flees <= 0 && after === null) after = foe.mood;
  });
  expect(bursts).toBe(2);
  expect(gone).toBeGreaterThan(2.6);
  expect(gone).toBeLessThan(4.2);
  expect(fastest).toBeGreaterThan(blister.tune.speed);
  expect(after).toBe("chase");
});

it("fits under shelves with 0.9 m of room", () => {
  expect(blister.tune.tall).toBeLessThanOrEqual(0.8);
  for (const act of ["crawl", "run", "rise"]) for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * creature.acts[act]!.seconds;
    // It only gets up on its feet when it is out.
    if (act === "rise" && t > 1) continue;
    const ahead = GAITS[act] ?? 0;
    strike(creature, rig, { act, t, time: t, seed: -9, way: ahead * t, speed: { ahead, left: 0 } });
    expect(Math.max(...cornersOf(creature, rig, parts).flatMap(({ points }) => points.map((p) => p[1]))), `${act} ${t.toFixed(2)}`).toBeLessThan(0.9);
  }
});
