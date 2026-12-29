import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { advance, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Arrival, type Foe, type Level, type Orders, STAND, STEP, type World } from "../world";
import { type Blow, CHIME, type ChimeKeeper, isFast } from "./chimekeeper";
import { FOES } from "./index";

type Keeper = Foe<ChimeKeeper>;
const { tune } = FOES.chimekeeper;
const { cogs, bash, stomp } = CHIME;
const level = (comes: readonly Arrival[]): Level => ({ ...trialOf({ who: "chimekeeper" }), walls: [], beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: 9, comes }] });

/** Until `each` says so; the answer is whether it did. Nobody falls here. */
function run(w: World, seconds: number, each?: () => boolean | void, orders: () => Partial<Orders> = () => ({})): boolean {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    w.hero.health = 100;
    advance(w, { ...STAND, eye: [w.hero.x, 1.6, w.hero.z - 3], ...orders() });
    if (each?.()) return true;
  }
  return false;
}
/** Him, up and ready, so many metres before the banisher. */
function meet(z: number, first?: Blow): { w: World; foe: Keeper } {
  const w = createWorld(level([{ who: "chimekeeper", x: 0, z, heading: Math.PI, own: first ? { first } : {} }]), { seed: 4 });
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  run(w, 0.1);
  const foe = w.foes[0] as Keeper;
  expect(run(w, tune.rise + 0.2, () => foe.mood !== "rise")).toBe(true);
  return { w, foe };
}
const cogsOf = (w: World) => w.bolts.filter(({ kind }) => kind === "chime cog");
const hit = (w: World, foe: Keeper, weak: boolean, points: number) => deal(w, foe, "shot", { points, way: [0, 0, 1], weak });

describe("his cogs", () => {
  test("three leave his claw together after a fair warning, and cost whoever stands still one hit", () => {
    const { w, foe } = meet(10, "cogs");
    const from = w.time;
    expect(run(w, 3, () => cogsOf(w).length > 0)).toBe(true);
    expect(w.time - from).toBeGreaterThanOrEqual(0.8);
    expect(foe.own.does).toBe("cogs");
    expect(cogsOf(w)).toHaveLength(3);
    const before = w.lostHealth;
    run(w, 1);
    expect(w.lostHealth - before).toBe(cogs.damage);
  });

  test("leave room to step between them", () => {
    const { w } = meet(9, "cogs");
    run(w, 3, () => cogsOf(w).length > 0);
    // Half the room between two of them, where they come past him.
    Object.assign(w.hero, { x: 0.9 });
    const before = w.lostHealth;
    run(w, 0.9);
    expect(w.lostHealth).toBe(before);
  });

  test("two more fly at the gaps once he is hurt, and not before", () => {
    for (const [health, all] of [[tune.health, 3], [tune.health * 0.4, 5]] as const) {
      const { w, foe } = meet(11, "cogs");
      foe.health = health;
      const seen = new Set<number>();
      run(w, 2.2, () => {
        cogsOf(w).forEach(({ id }) => seen.add(id));
        return foe.mood === "chase" && seen.size > 0;
      });
      expect(seen.size).toBe(all);
    }
  });

  test("break when they are shot", () => {
    const { w } = meet(12, "cogs");
    run(w, 3, () => cogsOf(w).length > 0);
    expect(cogsOf(w).every(({ health }) => health != null && health <= 10)).toBe(true);
  });
});

describe("how he presses", () => {
  test("he lets nobody stand off: over ten seconds he begins a blow at least every two and a half", () => {
    for (const z of [3, 7, 12]) {
      const { w, foe } = meet(z);
      let [begun, was] = [0, foe.mood];
      run(w, 10, () => {
        if (foe.mood === "windup" && was !== "windup") begun++;
        was = foe.mood;
      });
      expect(begun, `from ${z} m`).toBeGreaterThanOrEqual(4);
    }
  });

  test("whoever stays after a blow gets the next at once, and never a third", () => {
    const { w, foe } = meet(2, "cleave");
    let [row, most, was] = [0, 0, foe.mood];
    run(w, 14, () => {
      if (foe.mood === "windup" && was !== "windup") {
        row = foe.own.second ? row + 1 : 1;
        most = Math.max(most, row);
      }
      was = foe.mood;
    });
    expect(most).toBe(2);
  });

  test("he runs at whoever is some metres away, and stands bent over when he has missed", () => {
    const { w, foe } = meet(6, "bash");
    run(w, 2, () => foe.mood === "lunge");
    const from = foe.z;
    Object.assign(w.hero, { x: 5 });
    expect(run(w, 1.5, () => foe.mood === "rest")).toBe(true);
    expect(from - foe.z).toBeGreaterThan(3);
    expect(foe.own.until).toBe(bash.missed);
  });

  test("his hoof reaches all round him, and no further than its ring", () => {
    for (const [away, costs] of [[stomp.r - 0.4, stomp.damage], [stomp.r + 0.7, 0]] as const) {
      const { w, foe } = meet(2, "stomp");
      run(w, 2, () => foe.mood === "lunge");
      Object.assign(w.hero, { x: foe.x, z: foe.z + away });
      const before = w.lostHealth;
      run(w, 0.3, () => foe.struck);
      expect(w.lostHealth - before).toBe(costs);
    }
  });
});

describe("his clockwork", () => {
  test("runs fast below half his health", () => {
    const { foe } = meet(8);
    expect(isFast(foe)).toBe(false);
    foe.health = tune.health * 0.49;
    expect(isFast(foe)).toBe(true);
  });

  test("jams under enough hits while he gathers for a blow, and then holds for a while", () => {
    const { w, foe } = meet(8, "cogs");
    run(w, 2, () => foe.mood === "windup");
    hit(w, foe, true, CHIME.jams);
    expect(foe.mood).toBe("stagger");
    run(w, 3, () => foe.mood === "windup");
    hit(w, foe, true, CHIME.jams);
    expect(foe.mood).toBe("windup");
  });

  test("does not mind hits on his case, nor hits while he only walks", () => {
    const { w, foe } = meet(8, "cogs");
    run(w, 2, () => foe.mood === "windup");
    hit(w, foe, false, 60);
    expect(foe.mood).toBe("windup");
  });
});
