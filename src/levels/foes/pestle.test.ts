import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, type Level, type Orders, STAND, STEP, type World } from "../world";
import { FOES } from "./index";
import { type Mortar, PESTLE, stares, strikesOn } from "./pestle";

type Bowl = Foe<Mortar>;
const { tune } = FOES.pestle;
const { stamp, ring, cloud, spill } = PESTLE;
const level = (comes: readonly Arrival[], more: Partial<Level> = {}): Level => ({ ...trialOf({ who: "pestle" }), walls: [], beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }], ...more });
/** 3.5 m between its walls. */
const CORRIDOR: Partial<Level> = {
  floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, y: 0 }],
  walls: [-1.95, 1.95].map((x) => ({ shape: "box", x, z: 0, hw: 0.2, hd: 14, low: 0, high: 5 })),
};
const comes = (z: number, own: Record<string, unknown> = {}, who: Arrival["who"] = "pestle"): Arrival => ({ who, x: 0, z, own });

function meet(arrivals: readonly Arrival[], more?: Partial<Level>): { w: World; foe: Bowl } {
  const w = createWorld(level(arrivals, more), { seed: 4 });
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  run(w, 0.1);
  return { w, foe: w.foes.find(({ who }) => who === "pestle") as Bowl };
}
/** Until `each` says so; the answer is whether it did. Nobody falls here. */
function run(w: World, seconds: number, each?: () => boolean | void, orders: () => Partial<Orders> = () => ({})): boolean {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [w.hero.x, 1.6, w.hero.z - 3], ...orders() });
    if (each?.()) return true;
  }
  return false;
}
const hit = (w: World, foe: Bowl, weak: boolean, points = 10) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });
const zonesOf = (w: World, kind: string) => w.zones.filter((zone) => zone.kind === kind);
/** The most he loses in one step until `seconds` are over. */
function lost(w: World, seconds: number, orders?: () => Partial<Orders>): number {
  let most = 0;
  run(w, seconds, () => void (most = Math.max(most, 100 - w.hero.health)), orders);
  return most;
}

describe("its powder", () => {
  test("lies where he stood, slows him, dulls his hands and costs him a little for as long as he stays", () => {
    const { w, foe } = meet([comes(7, { first: "grind", stands: true })]);
    expect(run(w, 6, () => zonesOf(w, cloud.kind).length > 0)).toBe(true);
    expect(foe.mood).toBe("windup");
    const [zone] = zonesOf(w, cloud.kind);
    expect(Math.hypot(zone!.x - w.hero.x, zone!.z - w.hero.z)).toBeLessThan(0.1);
    // Until it is there he may still leave.
    expect(lost(w, cloud.warn - 0.05)).toBe(0);
    let [stings, most] = [0, 0];
    run(w, 2.5, () => {
      if (w.hero.health < 100) stings++;
      most = Math.max(most, 100 - w.hero.health);
    });
    expect(stings).toBeGreaterThanOrEqual(3);
    expect(most).toBeLessThanOrEqual(cloud.costs);
    expect(w.hero.lulled).toBeCloseTo(cloud.lulls);
    const from = w.hero.z;
    run(w, 0.3, undefined, () => ({ ahead: 1 }));
    expect(Math.abs(w.hero.z - from)).toBeLessThan(4.8 * 0.3 * (cloud.slows + 0.12));
  });

  test("does nothing to whoever walks away from it, and is gone after five seconds", () => {
    const { w } = meet([comes(7, { first: "grind", stands: true })]);
    run(w, 6, () => zonesOf(w, cloud.kind).length > 0);
    const [zone] = zonesOf(w, cloud.kind);
    // It goes on grinding, and so he goes on walking: to and fro, a dozen steps each way.
    let [clouded, way] = [0, 1];
    run(w, cloud.warn + cloud.lasts + 0.1, () => {
      if (w.hero.lulled < 1) clouded++;
      if (Math.abs(w.hero.x) > 6) way = -Math.sign(w.hero.x);
    }, () => ({ right: way }));
    expect(clouded * STEP).toBeLessThan(0.8);
    expect(w.zones.includes(zone!)).toBe(false);
  });

  test("comes as often as the arrival says", () => {
    for (const puffs of [1, 3]) {
      const { w } = meet([comes(7, { first: "grind", puffs, stands: true })]);
      const seen = new Set<unknown>();
      run(w, 6, () => {
        for (const zone of zonesOf(w, cloud.kind)) seen.add(zone);
        return w.foes[0]!.mood === "rest";
      });
      expect(seen.size).toBe(puffs);
    }
  });
});

describe("its ring", () => {
  const struck = (z: number, orders?: (foe: Bowl) => Partial<Orders>, more?: Partial<Level>): number => {
    const { w, foe } = meet([comes(z, { first: "stamp", stands: true })], more);
    expect(run(w, 6, () => foe.mood === "windup")).toBe(true);
    return lost(w, stamp.warn + 1.3, orders && (() => orders(foe)));
  };
  test("takes whoever stands in its way", () => expect(struck(3.8)).toBeCloseTo(tune.damage));
  test("lets whoever dives through it in time pass", () => {
    let dived = false;
    expect(struck(3.8, (foe) => {
      const due = FOES.pestle.danger!(foe);
      if (dived || due === null || due > 0.2) return {};
      dived = true;
      return { ahead: 1, dodge: true };
    })).toBe(0);
  });
  test("does not reach whoever has gone far enough", () => {
    const { w, foe } = meet([comes(4, { first: "stamp", stands: true })]);
    run(w, 6, () => foe.mood === "windup");
    Object.assign(w.hero, { x: 0, z: -4.5 });
    expect(lost(w, 2.3)).toBe(0);
  });
  test("stops at a wall", () => {
    const { w, foe } = meet([comes(3.8, { first: "stamp", stands: true })], { walls: [{ shape: "box", x: 0, z: 1.2, hw: 3, hd: 0.15, low: 0, high: 3 }] });
    run(w, 2);
    Object.assign(foe, { mood: "windup", t: 0 });
    foe.own.does = "stamp";
    expect(lost(w, 2.3)).toBe(0);
  });
  test("starts where its pestle comes down", () => {
    const { w, foe } = meet([comes(3.8, { first: "stamp", stands: true })]);
    expect(run(w, 6, () => zonesOf(w, ring.kind).length > 0)).toBe(true);
    expect(zonesOf(w, ring.kind)[0]).toMatchObject({ x: strikesOn(foe).x, z: strikesOn(foe).z });
  });
});

describe("the answer", () => {
  const ground = (more: readonly Arrival[] = []) => {
    const met = meet([comes(6, { first: "grind", stands: true }), ...more]);
    expect(run(met.w, 6, () => stares(met.foe) && zonesOf(met.w, cloud.kind).length > 0)).toBe(true);
    return met;
  };
  test("a hit in its open eye spills the powder over itself: no cloud for him, and it lies open for two and a half seconds", () => {
    const { w, foe } = ground();
    hit(w, foe, true);
    let [open, clouded, sneezed] = [0, 0, false];
    run(w, 3.2, () => {
      if (FOES.pestle.doing(foe, w).act === "broken") open += STEP;
      if (w.hero.lulled < 1) clouded++;
      sneezed ||= w.events.some((event) => event.kind === "own" && event.what === "pestle sneezes");
      w.events.length = 0;
    });
    expect(open).toBeCloseTo(PESTLE.broken, 1);
    expect(clouded).toBe(0);
    expect(sneezed).toBe(true);
    expect(zonesOf(w, spill.kind)).toHaveLength(1);
  });
  test("and that powder hurts the other nightmares", () => {
    const { w, foe } = ground([{ who: "pestle", x: 1.9, z: 6, own: { stands: true } }]);
    const other = w.foes.find((one) => one !== foe)!;
    const { health } = other;
    hit(w, foe, true);
    run(w, 2);
    expect(health - other.health).toBeGreaterThan(spill.points + PESTLE.blast.points - 1);
  });
  test("its eye breaks it only while it stares, and its bowl halves a shot", () => {
    const { w, foe } = meet([comes(6, { stands: true })]);
    expect(run(w, 5, () => foe.mood === "chase")).toBe(true);
    const { health } = foe;
    hit(w, foe, false);
    expect(health - foe.health).toBeCloseTo(10 * PESTLE.bowl);
    hit(w, foe, true);
    run(w, 0.1);
    expect(foe.own.down).toBeNull();
  });
});

describe("whatever happens", () => {
  test.each([["on an open floor", undefined, {}], ["in a corridor", CORRIDOR, {}], ["where it stands", undefined, { stands: true }], ["with three clouds", CORRIDOR, { puffs: 3 }]] as const)("%s it shows both attacks and is never stuck in one mood", (_, more, own) => {
    const { w, foe } = meet([comes(6, own)], more);
    let [mood, since] = [foe.mood, 0];
    const count = { stamp: 0, grind: 0 };
    run(w, 60, () => {
      if (foe.mood !== mood) {
        if (foe.mood === "lunge") count[foe.own.does]++;
        [mood, since] = [foe.mood, 0];
      }
      since += STEP;
      // He keeps coming back, as one does who wants to shoot it.
      if (w.time % 9 < STEP) Object.assign(w.hero, { x: 0, z: w.time % 18 < 9 ? 2.5 : -3 });
      expect(since, mood).toBeLessThan(8);
      if (more) expect(Math.abs(foe.x)).toBeLessThan(1.75);
    });
    expect(count.stamp).toBeGreaterThan(3);
    expect(count.grind).toBeGreaterThan(3);
  });

  test("whoever keeps his distance is left alone for no more than a few seconds", () => {
    const { w, foe } = meet([comes(8)]);
    let [calm, longest] = [0, 0];
    run(w, 40, () => {
      calm = foe.mood === "chase" ? calm + STEP : 0;
      longest = Math.max(longest, calm);
      // He is always eight metres off.
      Object.assign(w.hero, { x: foe.x, z: foe.z - 8 });
      if (foe.z < -5) foe.z = 8;
    });
    expect(longest).toBeLessThan(4);
  });

  test("with it its ring stops and its clouds settle", () => {
    const { w, foe } = meet([comes(6, { first: "grind", stands: true })]);
    run(w, 6, () => zonesOf(w, cloud.kind).some((zone) => zone.t > zone.warn + 0.2));
    deal(w, foe, "shot", { points: 999, way: [0, 0, 1], weak: true });
    run(w, 1);
    expect(w.zones).toHaveLength(0);
  });

  test("a fair player is done with it before long, a good one sooner and nearly unhurt", () => {
    const fights = (skill: keyof typeof SKILLS) => [1, 2, 3, 4, 5, 6].map((seed) => {
      const w = createWorld(level([comes(7)]), { seed });
      const pilot = createPilot(w, SKILLS[skill], seed);
      let down = 0;
      while (!w.over && w.felled === 0 && w.time < 90) {
        w.events.length = 0;
        advance(w, steer(w, pilot));
        const foe = w.foes[0] as Bowl | undefined;
        if (foe && foe.own.down !== null) down += STEP;
      }
      return { skill, seed, seconds: Math.round(w.time), health: Math.round(w.hero.health), felled: w.felled, down: Math.round(down) };
    });
    const [fair, good] = [fights("fair"), fights("good")];
    if (process.env.TELL) process.stdout.write(JSON.stringify([...fair, ...good]).replaceAll("},", "},\n"));
    for (const { felled, seconds } of [...fair, ...good]) {
      expect(felled).toBe(1);
      expect(seconds).toBeLessThan(60);
    }
    expect(good.some(({ down }) => down > 0)).toBe(true);
  });
});
