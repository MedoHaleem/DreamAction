import { describe, expect, test } from "vitest";
import { cast } from "../cards";
import { FOES } from "../foes";
import { groundAt, slopeOf } from "../foes/cistern";
import { castRay, footing } from "../ground";
import { shoot } from "../hits";
import { advance, bring, createWorld } from "../play";
import { type Foe, STAND, STEP } from "../world";
import { LEAN, POCKET, RIMS, rooftops, type RoofsOwn, TIPPING, TOP, TOWER } from "./rooftops";

type Roofs = ReturnType<typeof createWorld> & { own: RoofsOwn };
const opened = (part: number): Roofs => createWorld(rooftops, { part, met: true }) as Roofs;
const steps = (w: Roofs, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    advance(w, STAND);
  }
};
/** As if this beat had just begun; its last guest never comes, so it does not end by itself. */
const playing = (w: Roofs, beat: string): void => void Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 9999 }] });
/** The last roof with the giant on it, hurt so far that every edge goes; it only stands there. */
function crumbling(at: { x: number; z: number }): { w: Roofs; boss: Foe; still: () => void } {
  const w = opened(5);
  playing(w, "cistern");
  const boss = bring(w, { who: "cistern", x: 13.7, z: 172, heading: Math.PI }, "cistern");
  Object.assign(w.hero, { ...at, y: TOWER.y });
  const still = (): void => {
    Object.assign(boss, { mood: "chase", attack: null, health: 700, x: 13.7, z: 172 });
    Object.assign(boss.own as object, { wait: 9 });
    w.hero.health = 100;
  };
  return { w, boss, still };
}

describe("the last roof", () => {
  test("three edges go one after another, and only then it leans, by six degrees and after a warning", () => {
    const { w, still } = crumbling({ x: 13.7, z: 168 });
    const [broke, said]: [Record<string, number>, Record<string, number>] = [{}, {}];
    let [leans, warned] = [Infinity, Infinity];
    steps(w, 24, () => {
      still();
      for (const { id } of RIMS) if (w.off.has(id)) broke[id] ??= w.time;
      for (const event of w.events) if (event.kind === "own") said[event.what] ??= w.time;
      if (w.zones.some(({ x }) => x > TOP.x1)) warned = Math.min(warned, w.time);
      if (w.own.lean.steep > 1e-3) leans = Math.min(leans, w.time);
      w.events.length = 0;
    });
    expect(broke["rim-1"]).toBeLessThan(broke["rim-2"]!);
    expect(broke["rim-2"]).toBeLessThan(broke["rim-3"]!);
    expect(leans - warned).toBeGreaterThan(2);
    expect(leans - said.groans!).toBeGreaterThan(2);
    expect((Math.atan(w.own.lean.steep) * 180) / Math.PI).toBeCloseTo(6, 5);
    // What is left is still as wide as an arena has to be.
    expect([TOP.x1 - TOP.x0, TOP.z1 - TOP.z0]).toEqual([20, 20]);
  });

  test("it throws nobody off by itself, wherever he stands on what is left", () => {
    for (const x of [TOP.x0 + 0.5, 13.7, TOP.x1 - 0.5]) for (const z of [TOP.z0 + 0.8, 170, 176, 180, TOP.z1 - 0.5]) {
      const { w, still } = crumbling({ x, z });
      let least = Infinity;
      steps(w, 22, () => {
        still();
        least = Math.min(least, TOP.z1 - w.hero.z, TOP.x1 - w.hero.x, w.hero.x - TOP.x0);
      });
      expect(w.own.lean.steep).toBeCloseTo(LEAN.steep, 6);
      expect(w.hero.on?.tag, `from ${x}, ${z}`).toBe("tower");
      expect(least, `from ${x}, ${z}`).toBeGreaterThan(0.2);
      expect(Math.hypot(w.hero.x - x, w.hero.z - z)).toBeLessThan(2.5);
      expect(w.hero.y).toBeCloseTo(TOWER.y - LEAN.steep * (w.hero.z - LEAN.about), 2);
    }
  });

  test("floor, walls, the giant's feet and its puddles lie on one slope, and puddles run down it over the edge", () => {
    const { w, boss, still } = crumbling({ x: 8, z: 168 });
    steps(w, 22, still);
    const lies = (z: number): number => TOWER.y - LEAN.steep * (z - LEAN.about);
    for (const z of [164, 170, 178, 183]) expect(footing(w, { x: 13.7, y: 8, z }, 1)!.y).toBeCloseTo(lies(z), 3);
    expect(slopeOf(boss).x).toBeCloseTo(0, 6);
    expect(slopeOf(boss).z).toBeCloseTo(-LEAN.steep, 6);
    for (const foot of (boss.own as { feet: { x: number; y: number; z: number; step: unknown }[] }).feet) if (!foot.step) expect(foot.y).toBeCloseTo(lies(foot.z), 2);
    const walls = w.level.walls.map((wall, i) => [wall, w.walls[i]!] as const).filter(([wall]) => wall.mover === undefined && wall.z > TOWER.z0);
    expect(walls.length).toBeGreaterThan(10);
    for (const [before, now] of walls) expect(Math.abs(now.high - lies(before.z) - (before.high - TOWER.y))).toBeLessThan(0.05);
    w.zones.push({ id: 9001, by: boss.id, kind: "cistern-puddle", x: 8, y: 0, z: 176, r: 1.4, warn: 0, lasts: 30, damage: 0, every: null, t: 0.1, hit: null, tall: 0.6 } as never);
    const puddle = w.zones.at(-1)!;
    steps(w, 3, still);
    expect(puddle.z).toBeGreaterThan(177);
    expect(puddle.y).toBeCloseTo(groundAt(boss, puddle), 3);
    steps(w, 14, still);
    expect(w.zones).not.toContain(puddle);
  });
});

test("from beside the star in the pocket the Mirror reaches the back of the far dish, and nothing else does", () => {
  for (const [x, z] of [[18.4, 39.8], [19.4, 39.8]] as const) {
    const w = opened(1);
    playing(w, "plank");
    const dish = bring(w, { who: "dish", x: 28, z: 46.6, heading: -Math.PI / 2 }, "plank");
    steps(w, 9, () => void Object.assign(w.hero, { x, y: POCKET.y, z, health: 100, vx: 0, vz: 0, kx: 0, kz: 0 }));
    const met = (weapon: "mirror" | "lamplighter"): number => {
      let count = 0;
      for (let yaw = 0.5; yaw < 1.45; yaw += 0.01) for (const pitch of [0, 0.015, 0.03]) {
        const copy = { ...w, hero: { ...w.hero, weapon, yaw, pitch, shots: 5 }, foes: [{ ...dish, own: structuredClone(dish.own) }], bolts: [], events: [] } as unknown as Roofs;
        shoot(copy, [x - Math.sin(yaw) * 2.6 - Math.cos(yaw) * 0.45, POCKET.y + 1.75, z - Math.cos(yaw) * 2.6 + Math.sin(yaw) * 0.45]);
        const shot = copy.events.find((event) => event.kind === "shot");
        if (shot?.kind !== "shot") continue;
        if (weapon === "mirror" ? shot.bounces?.[0]?.hit === "weak" : shot.hit === "weak") count++;
      }
      return count;
    };
    expect(met("mirror"), `from ${x}, ${z}`).toBeGreaterThan(0);
    expect(met("lamplighter")).toBe(0);
  }
});

test("he can leap to the pocket and back", () => {
  for (const [from, way] of [[{ x: 11, z: 38.7 }, 1], [{ x: 19, z: 38.7 }, -1]] as const) {
    const w = opened(1);
    playing(w, "plank");
    for (const id of ["leap-pocket", "leap-pocket-back"]) w.off.delete(id);
    Object.assign(w.hero, { ...from, y: way > 0 ? 0.9 : POCKET.y, vx: 0, vz: 0 });
    for (let i = 0; i < 2.2 / STEP; i++) advance(w, { ...STAND, ahead: Math.abs(w.hero.x - from.x) < 5.4 ? 1 : 0, yaw: (way * Math.PI) / 2 });
    if (way > 0) expect(w.hero.x).toBeGreaterThan(POCKET.x0);
    else expect(w.hero.x).toBeLessThan(13);
    expect(w.hero.on).not.toBeNull();
  }
});

test("on the tipping slab Stand Tall sends off whoever is near its edge, and nobody from its middle", () => {
  const w = opened(4);
  playing(w, "stand");
  Object.assign(w.hero, { x: TIPPING.x, y: TIPPING.y, z: TIPPING.z, lucidity: 4 });
  const edge = bring(w, { who: "teeth", x: TIPPING.x + 3, z: TIPPING.z, y: TIPPING.y }, "stand");
  const sheet = bring(w, { who: "washing", x: TIPPING.x, z: TIPPING.z + 3.2, y: TIPPING.y }, "stand");
  const near = bring(w, { who: "teeth", x: TIPPING.x - 1.2, z: TIPPING.z, y: TIPPING.y }, "stand");
  for (const foe of [edge, sheet, near]) Object.assign(foe, { mood: "chase", health: 400, y: footing(w, { x: foe.x, y: TIPPING.y + 1, z: foe.z }, 1)!.y });
  advance(w, STAND);
  cast(w, "stand", STAND);
  steps(w, 0.6);
  expect(edge.on === null || !w.foes.includes(edge)).toBe(true);
  expect(w.foes.includes(sheet)).toBe(false);
  expect(near.on).not.toBeNull();
});

test("after a quarter of a minute the slab is rid of whoever is left", () => {
  const w = opened(4);
  Object.assign(w.beats.stand!, { begun: w.time });
  Object.assign(w.hero, { x: TIPPING.x, y: TIPPING.y, z: TIPPING.z });
  steps(w, 14.5, () => void (w.hero.health = 100));
  expect(w.foes.length).toBeGreaterThan(0);
  steps(w, 1);
  expect(w.beats.stand!.done).not.toBeNull();
  expect(w.foes.filter(({ beat }) => beat === "stand")).toEqual([]);
  expect(w.off.has("plank-4")).toBe(false);
});

test("nothing that the last roof takes along lies beyond it, and shots meet its floor as it leans", () => {
  const { w, still } = crumbling({ x: 8, z: 168 });
  steps(w, 22, still);
  const struck = castRay(w, [9, 8, 180], [0, -1, 0], 20);
  expect(8 - struck.far).toBeCloseTo(TOWER.y - LEAN.steep * (180 - LEAN.about), 2);
  expect(FOES.cistern.tune.health).toBe(2750);
});
