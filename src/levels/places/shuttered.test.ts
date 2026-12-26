import { KEPT } from "../meets/shuttered";
import { expect, test } from "vitest";
import { bossOwn } from "../boss";
import { BREATH, breathOf, DARK, draughtAt, fullAt, lampsAt, SOOT } from "../breath";
import { castRay, footing, isClear } from "../ground";
import { advance, bring, createWorld } from "../play";
import { type Foe, pathAt, STAND, STEP, type World } from "../world";
import { shuttered } from "./shuttered";
import { ASH, BED, DAMPERS, FLUES, HOODS, LONG, S, WEIGHTS, Y } from "./shuttered-plan";
import { FLUE, type House } from "./shuttered-rules";

type Shut = World<House>;
/** Begins at a part, and says where he stands. */
function at(part: number, spot: { x: number; y: number; z: number }): Shut {
  const w = createWorld(shuttered, { part, skipUpgradeOffer: true, met: true });
  Object.assign(w.hero, spot, { was: { ...spot }, health: 100 });
  w.hero.on = footing(w, w.hero, 1)?.floor ?? null;
  return w;
}
function run(w: Shut, seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    advance(w, { ...STAND, yaw: w.hero.yaw });
    each?.();
  }
}
/** Shoots a mark, as far as the rules can tell. */
const shot = (w: Shut, kind: string, near?: { x: number; z: number }): void => {
  const one = w.bolts.filter((bolt) => bolt.kind === kind).sort((a, b) => (near ? Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z) : 0))[0]!;
  w.bolts.splice(w.bolts.indexOf(one), 1);
};

test("the breath is four seconds in, one held and three out, and the lamps lean before they go", () => {
  expect(BREATH.inhale + BREATH.hold + BREATH.exhale).toBe(BREATH.every);
  expect([draughtAt(2) > 0.99, draughtAt(4.5), draughtAt(6.5) < -0.99]).toEqual([true, 0, true]);
  expect([fullAt(0), fullAt(4.5)]).toEqual([0, 1]);
  expect(lampsAt(DARK.from - DARK.warns - 0.01)).toBe(1);
  expect(lampsAt(DARK.from - 0.05)).toBeLessThan(0.9);
  expect(lampsAt(DARK.from + 0.5)).toBe(0);
  expect(SOOT.warns).toBeGreaterThanOrEqual(1);
  expect(DARK.from + DARK.lasts).toBeLessThan(BREATH.every);
});
test("the bed can be seen from the railing of the top gallery, and nothing else is as far down", () => {
  const w = createWorld(shuttered);
  const eye: [number, number, number] = [-2, Y.top + 1.7, 12.9];
  expect(isClear(w, eye, [BED.x, BED.y + 4.2, BED.z])).toBe(true);
  expect(castRay(w, eye, [0, -1, 0.001], 60).far).toBeLessThan(2);
});
test("soot hurts whoever stands in its strip, him and them, but nobody beside a lamp under glass", () => {
  const strip = ASH[1];
  for (const [spot, lost] of [[strip, 11], [{ ...strip, z: 11.9 }, 11], [{ ...HOODS[1]!, x: HOODS[1]!.x + 0.4 }, 0]] as const) {
    const w = at(2, { x: spot.x, y: Y.ward, z: spot.z });
    w.foes.length = 0;
    run(w, BREATH.every, () => {
      w.foes.length = 0;
      for (const beat of Object.values(w.beats)) beat.queue.length = 0;
    });
    expect(w.lostHealth, `at ${spot.x}, ${spot.z}`).toBeCloseTo(lost);
  }
});
test("an opened flue drags a nurse into its grate on the inhale, and only once in each", () => {
  const w = at(3, { x: 12.4, y: Y.flue, z: 33 });
  w.beats["ash-ledge"]!.begun = w.beats["ash-ledge"]!.done = 0;
  w.s = S.trap + 0.5;
  run(w, 0.1);
  expect(w.beats["inhale-trap"]!.begun).not.toBeNull();
  w.beats["inhale-trap"]!.queue.length = 0;
  w.foes.length = 0;
  const nurse = bring(w, { who: "warder", x: 14.5, y: Y.flue, z: FLUES[1]!.mouth.z }, "inhale-trap");
  nurse.guard = 1;
  expect(w.bolts.filter(({ kind }) => kind === "damper-wheel")).toHaveLength(3);
  shot(w, "damper-wheel", FLUES[1]!.mouth);
  run(w, 4);
  expect(nurse.health).toBeLessThanOrEqual(120 - FLUE.damage);
  expect(w.own.fed).toBe(1);
});
test("each damper of the courtyard takes hold of the bed once, for the same cost", () => {
  const w = at(5, { x: 0, y: Y.court, z: 23.6 });
  // The scene in which he meets it comes first.
  run(w, KEPT.ends + 0.2);
  expect(w.meet).toBeNull();
  Object.assign(w.hero, { x: 8.5, z: 15 });
  run(w, 3.2);
  const bed = w.foes.find(({ who }) => who === "sleeper") as Foe<ReturnType<typeof bossOwn>>;
  expect(bed).toBeDefined();
  expect(w.bolts.filter(({ kind }) => kind === "damper-wheel")).toHaveLength(DAMPERS.length);
  shot(w, "damper-wheel");
  w.hero.safe = 99;
  run(w, 9.5);
  expect(bed.health).toBe(1100 - FLUE.boss);
  run(w, 16);
  expect(bed.health).toBe(1100 - FLUE.boss);
  expect(w.bolts.filter(({ kind }) => kind === "damper-wheel")).toHaveLength(DAMPERS.length - 1);
});
test("both weights can be shot from the middle of the gallery at some moment of every breath", () => {
  const w = at(1, { x: 0, y: Y.paper, z: 38.6 });
  for (const weight of WEIGHTS) {
    let [free, all] = [0, 0];
    for (; w.dream < BREATH.every || all < 480; all++) {
      w.dream += STEP;
      shuttered.rules!.step(w, STEP);
      if (isClear(w, [weight.x, Y.paper + 1.5, 38.6], [weight.x, weight.y, weight.z - 0.3])) free++;
      if (all >= 480) break;
    }
    expect(free / all).toBeGreaterThan(0.25);
    expect(free / all).toBeLessThan(0.95);
    expect(breathOf(w)).toBeLessThan(BREATH.every);
  }
});
test("the way falls to the cistern, and no part of it climbs", () => {
  for (let s = 1; s < LONG; s += 1) expect(pathAt(shuttered, s).y).toBeLessThanOrEqual(pathAt(shuttered, s - 1).y + 1e-6);
});
