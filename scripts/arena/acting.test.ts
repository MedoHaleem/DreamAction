import { describe, expect, it } from "vitest";
import type { Hero } from "../../src/arena/banisher";
import { createFight } from "../../src/arena/fight";
import { WEAPONS, type WeaponName } from "../../src/arena/weapons";
import { createActor, type Acting } from "./acting";
import { reloading } from "./handling";
import { Spring } from "./spring";

const DT = 1 / 60;
const NAMES = Object.keys(WEAPONS) as WeaponName[];

function act(hero: Hero, seconds: number, from = 0, actor = createActor(), kick = 0): Acting[] {
  return Array.from({ length: Math.round(seconds / DT) }, (_, i) =>
    actor.update(hero, { yaw: 0, time: from + i * DT, dt: DT, kick: i === 1 ? kick : 0, kickLeft: 0, sprint: 0, stride: 0, reload: null, loading: 0, still: 1, weight: 1, heavy: hero.weapon }));
}

describe("a spring", () => {
  it("comes to rest at its target whatever the frame rate, and never blows up", () => {
    for (const dt of [1 / 240, 1 / 60, 0.25, 2]) {
      const one = new Spring(4, 0.3);
      for (let t = 0; t < 12; t += dt) expect(Math.abs(one.step(1, dt))).toBeLessThan(2);
      expect(one.x).toBeCloseTo(1, 3);
    }
  });
});

describe("the banisher", () => {
  it("lowers his gun when nothing happens, and has it up at once when he aims", () => {
    const [hero, actor] = [createFight(1).hero, createActor()];
    expect(act(hero, 6, 0, actor).at(-1)!.calm).toBeGreaterThan(0.95);
    hero.aiming = true;
    expect(act(hero, 0.2, 6, actor).at(-1)!.calm).toBeLessThan(0.02);
  });

  it("is thrown away from a blow and comes back", () => {
    for (const [x, sign] of [[2, 1], [-2, -1]] as const) {
      const [hero, actor] = [createFight(1).hero, createActor()];
      hero.aiming = true;
      const before = act(hero, 1, 0, actor).at(-1)!.body.chest[2];
      hero.health -= 15;
      // From his left, +x, he goes over onto his right side.
      actor.struck({ x: hero.x + x, z: hero.z });
      const after = act(hero, 3, 1, actor).map(({ body }) => (body.chest[2] - before) * sign);
      expect(Math.max(...after.slice(0, 20))).toBeGreaterThan(0.2);
      expect(Math.abs(after.at(-1)!)).toBeLessThan(0.05);
    }
  });

  it.each([[6, 30], [6, 60], [13, 60], [13, 240]])("stays upright while something drains him of %i a second, at %i pictures a second", (rate, fps) => {
    const [hero, actor] = [createFight(1).hero, createActor()];
    hero.aiming = true;
    let [over, last] = [0, 0];
    const show = (i: number): Acting => actor.update(hero, { yaw: 0, time: i / fps, dt: 1 / fps, kick: 0, kickLeft: 0, sprint: 0, stride: 0, reload: null, loading: 0, still: 1, weight: 1, heavy: hero.weapon });
    for (let i = 0; i < fps; i++) show(i);
    const before = show(fps).body;
    // The game takes it in whole steps of a sixtieth, whatever the frame rate.
    for (let i = fps + 1; i < fps * 4; i++) {
      for (over += 1 / fps; over >= 1 / 60 - 1e-9; over -= 1 / 60) hero.health -= rate / 60;
      const { body, face } = show(i);
      last = Math.max(last, Math.abs(body.chest[0] - before.chest[0]), Math.abs(body.head[0] - before.head[0]), Math.abs(body.at[1] - before.at[1]));
      if (i > fps + 5) expect(face.mouth).toBeGreaterThan(0.2);
    }
    expect(last).toBeLessThan(0.15);
  });

  it("still takes a small blow for one, when he is told where it came from", () => {
    const [hero, actor] = [createFight(1).hero, createActor()];
    hero.aiming = true;
    const before = act(hero, 1, 0, actor).at(-1)!.body.chest[2];
    hero.health -= 0.5;
    actor.struck({ x: hero.x + 2, z: hero.z });
    expect(Math.max(...act(hero, 0.4, 1, actor).map(({ body }) => body.chest[2] - before))).toBeGreaterThan(0.1);
  });

  it.each(NAMES)("feels a shot of the %s and has his aim back within half a second", (weapon) => {
    const [hero, actor] = [createFight(1).hero, createActor()];
    [hero.weapon, hero.aiming] = [weapon, true];
    act(hero, 1, 0, actor);
    const shot = act(hero, 0.6, 1, actor, 1).map(({ gun }) => gun[0]);
    expect(Math.max(...shot)).toBeGreaterThan(0.01);
    expect(Math.abs(shot.at(-1)!)).toBeLessThan(0.02);
  });

  // One hand holds the small ones.
  const gripOf = (weapon: WeaponName): readonly [number, number, number] | null => (weapon === "lamplighter" || weapon === "mirror" ? null : [0.006, 0.2, -0.012]);

  it.each(NAMES)("loads the %s with hands that never jump and never leave his reach", (weapon) => {
    const length = 1.6;
    let last = reloading(weapon, 0, gripOf(weapon));
    for (let t = 0.005; t < length; t += 0.005) {
      const now = reloading(weapon, t, gripOf(weapon));
      for (const side of [1, -1] as const) {
        const [a, b] = [now[side].at, last[side].at];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.005).toBeLessThan(9);
        expect(Math.hypot(a[0] - 0.185 * side, a[1] - 1.42, a[2])).toBeLessThan(0.6);
      }
      last = now;
    }
  });
});
