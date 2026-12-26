import { describe, expect, it } from "vitest";
import { FOES } from "../../../src/levels/foes";
import { brakeWay, grabStep, isWatched, type Queuer, QUEUER, reeled } from "../../../src/levels/foes/queuer";
import { strike as strikeWith } from "../../../src/levels/hits";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, type Orders, STAND, type World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, type Moment, Rig, strike } from "../../arena/creatures/rig";
import { creature, STRIDE } from "./queuer";
import { ANKLE } from "./queuer-shape";

const { speed } = FOES.queuer.tune;
const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 0, way: 0, speed: { ahead: act === "run" ? speed : 0, left: 0 }, ...more });

type Drawn = ReturnType<typeof cornersOf>;
/** How far a trouser above the hem's edge stands out through the cloth of the skirt, as seen from the middle of the skirt at its height. */
function throughCoat(drawn: Drawn): number {
  const skirt = drawn.filter(({ part }) => part.bone.startsWith("coat")).flatMap(({ points }) => points);
  let worst = 0;
  for (const p of drawn.filter(({ part }) => part.bone.startsWith("thigh")).flatMap(({ points }) => points)) {
    if (p[1] < 0.45 || p[1] > 0.98) continue;
    const cuts: (readonly [number, number])[][] = [];
    for (let i = 0; i < skirt.length; i += 3) {
      const cut = [0, 1, 2].flatMap((n) => {
        const [a, b] = [skirt[i + n]!, skirt[i + ((n + 1) % 3)]!] as const;
        const k = (p[1] - a[1]) / (b[1] - a[1]);
        return a[1] < p[1] !== b[1] < p[1] ? [[a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k] as const] : [];
      });
      if (cut.length === 2) cuts.push(cut);
    }
    const ends = cuts.flat();
    const [mx, mz] = [0, 1].map((axis) => ends.reduce((sum, end) => sum + end[axis]!, 0) / Math.max(1, ends.length)) as [number, number];
    const [dx, dz] = [p[0] - mx, p[2] - mz];
    for (const [a, b] of cuts) {
      const [ex, ez, fx, fz] = [b![0] - a![0], b![1] - a![1], a![0] - mx, a![1] - mz];
      const across = dx * ez - dz * ex;
      const [on, along] = [(fx * ez - fz * ex) / across, (fx * dz - fz * dx) / across];
      if (on > 0.3 && on < 1 && along >= 0 && along <= 1) worst = Math.max(worst, (1 - on) * Math.hypot(dx, dz));
    }
  }
  return worst;
}

describe("the Queuer's movements", () => {
  it("keep its knees under the coat, in every phase of its run and in every act", () => {
    const rig = new Rig(creature.bones);
    const parts = creature.parts();
    const out = (one: Moment): number => {
      strike(creature, rig, one);
      return throughCoat(cornersOf(creature, rig, parts));
    };
    for (let i = 0; i < 24; i++) expect(out(moment("run", 0, { way: (STRIDE * i) / 24 })), `run, phase ${i}`).toBeLessThan(0.004);
    for (const [act, { seconds }] of Object.entries(creature.acts)) if (act !== "run") for (let i = 0; i <= 12; i++) expect(out(moment(act, (seconds * i) / 12)), `${act}, ${i}`).toBeLessThan(0.004);
  });
  it("plant its feet for the blow and as it reels back: whatever is down stays where it is", () => {
    const rig = new Rig(creature.bones);
    const { reels } = QUEUER;
    const placesOf = (act: string, side: "L" | "R", from: number, to: number, on: (t: number) => Vec3): number => {
      const at = [from, (from + to) / 2, to].map((t) => {
        strike(creature, rig, moment(act, t));
        const [x, y, z] = rig.point(`foot${side}`, [side === "L" ? ANKLE[0] : -ANKLE[0], 0, ANKLE[2]]);
        const [mx, , mz] = on(t);
        expect(y, `${side} is down in ${act} at ${t}`).toBeLessThan(0.2);
        return [x + mx, z + mz] as const;
      });
      return Math.max(...at.map(([x, z]) => Math.hypot(x - at[0]![0], z - at[0]![1])));
    };
    const blow = (t: number): Vec3 => [0, 0, grabStep(t)];
    expect(placesOf("grab", "L", 0.17, 0.44, blow)).toBeLessThan(0.02);
    expect(placesOf("grab", "R", 0.28, 0.44, blow)).toBeLessThan(0.02);
    const back = (t: number): Vec3 => [reels.aside * reeled(t), 0, -reels.way * reeled(t)];
    expect(placesOf("reel", "L", 0.04, 0.19, back)).toBeLessThan(0.02);
    expect(placesOf("reel", "R", 0.22, 0.85, back)).toBeLessThan(0.02);
  });
  it("stop for a grab out of its run without standing up first", () => {
    const rig = new Rig(creature.bones);
    for (const way of [0, 0.5, 1, 1.5]) for (const t of [0.02, 0.06, 0.1, 0.14, 0.18]) {
      strike(creature, rig, moment("windup", t, { way, before: { act: "run", t: 1 } }));
      expect(rig.point("head", [0, 1.8, 0.05])[1], `its crown ${t} s into the windup`).toBeLessThan(1.68);
    }
  });
  it("keep its feet on the floor", () => {
    const rig = new Rig(creature.bones);
    const parts = creature.parts();
    for (const [act, { seconds }] of Object.entries(creature.acts)) {
      for (let i = 0; i <= 30; i++) {
        const t = (seconds * i) / 30;
        strike(creature, rig, moment(act, t, { way: act === "run" ? speed * t : 0 }));
        if (creature.glow(act, t, moment(act, t)).gone > 0.6) continue;
        for (const { part, points } of cornersOf(creature, rig, parts)) {
          const low = Math.min(...points.map((p) => p[1]));
          expect(low, `${part.bone} in ${act} at ${t.toFixed(2)}`).toBeGreaterThan(-0.03);
        }
      }
    }
  });
  it("do not let a standing foot slide while it runs", () => {
    const rig = new Rig(creature.bones);
    const sole = (way: number): readonly number[] => {
      strike(creature, rig, moment("run", 0.5, { way }));
      const [x, y, z] = rig.point("footL", [ANKLE[0], 0, ANKLE[2]]);
      return [x, y, z + way];
    };
    const [first, last] = [sole(STRIDE * 0.14), sole(STRIDE * 0.24)];
    expect(Math.hypot(first[0]! - last[0]!, first[2]! - last[2]!)).toBeLessThan(0.02);
  });
  it("stop in the middle of a step, and then nothing of it moves but the paper's light", () => {
    const [a, b] = [new Rig(creature.bones), new Rig(creature.bones)];
    strike(creature, a, moment("run", 0.7, { way: 3.3, time: 1, speed: { ahead: 0, left: 0 } }));
    strike(creature, b, moment("run", 0.7, { way: 3.3, time: 4.2, speed: { ahead: 0, left: 0 } }));
    expect(a.turns.map((q) => q.toArray())).toEqual(b.turns.map((q) => q.toArray()));
  });
  it("bring its hands to where he stands when the blow lands", () => {
    const rig = new Rig(creature.bones);
    strike(creature, rig, moment("grab", QUEUER.grab.hits));
    const [x, y, z] = rig.point("tip1L", [0.305, 0.358, 0.068]);
    expect(Math.abs(x)).toBeLessThan(0.3);
    expect(y).toBeGreaterThan(0.95);
    expect(y).toBeLessThan(1.5);
    // As far as its hands go, and the half of him.
    expect(z + 0.32).toBeGreaterThan(QUEUER.grab.reach - 0.12);
    expect(z + 0.32).toBeLessThan(QUEUER.grab.reach + 0.2);
  });
});

describe("the Queuer's rules", () => {
  /** He stands at one place and looks one way; it stands before him, `gap` metres off. */
  const scene = (gap: number): { w: World; foe: Foe<Queuer>; go: (seconds: number, orders?: Partial<Orders>) => void } => {
    const w = createWorld(trialOf({ who: "queuer" }));
    const go = (seconds: number, orders: Partial<Orders> = {}): void => {
      for (let i = 0; i < Math.round(seconds * 60); i++) advance(w, { ...STAND, yaw: 0, ...orders });
    };
    go(0.1);
    const foe = w.foes[0] as Foe<Queuer>;
    go(QUEUER.rise);
    Object.assign(foe, { x: w.hero.x, z: w.hero.z + gap });
    return { w, foe, go };
  };
  const AWAY = { yaw: Math.PI };

  it("is stone while he looks, and stays where it is", () => {
    const { w, foe, go } = scene(8);
    go(12);
    expect(isWatched(w, foe)).toBe(true);
    expect(Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z)).toBeCloseTo(8, 1);
    expect(foe.mood).toBe("chase");
  });
  it("comes when he looks away, creaks once, and stops as soon as he looks back", () => {
    const { w, foe, go } = scene(8);
    w.events.length = 0;
    go(0.9, AWAY);
    const come = 8 - Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z);
    expect(come).toBeGreaterThan(3.2);
    expect(w.events.filter((event) => event.kind === "own" && event.what === "queuer creaks")).toHaveLength(1);
    const { x, z } = foe;
    go(1);
    expect(Math.hypot(foe.x - x, foe.z - z)).toBeLessThan(0.1);
    expect(FOES.queuer.doing(foe, w).act).toBe("run");
  });
  it("comes in the dark, whatever he looks at", () => {
    const { w, foe, go } = scene(8);
    w.flags.add("dark");
    go(0.5);
    expect(w.hero.z + 8 - foe.z).toBeGreaterThan(1.8);
  });
  it("grabs whoever is near even when he looks, holds him, and a dodge tears him loose", () => {
    const { w, foe, go } = scene(1.4);
    go(0.16);
    expect(foe.mood).toBe("windup");
    go(QUEUER.grab.raise + QUEUER.grab.hits + 0.05);
    expect(w.hero.health).toBe(100 - QUEUER.grab.damage);
    expect(w.hero.snared).toBeGreaterThan(0.5);
    go(0.25);
    expect(FOES.queuer.doing(foe, w).act).toBe("hold");
    go(1 / 60, { dodge: true });
    go(1 / 30);
    expect(w.hero.snared).toBe(0);
    expect(FOES.queuer.doing(foe, w).act).toBe("reel");
  });
  it("misses whoever steps aside in time", () => {
    const { w, go } = scene(1.4);
    go(0.55);
    go(0.7, { dodge: true });
    expect(w.hero.health).toBe(100);
  });
  it("feels three tenths of a shot while it is stone, and all of one at its ticket", () => {
    const { w, foe } = scene(8);
    const blow = { points: 10, weak: false, by: "shot" as const };
    expect(FOES.queuer.takes!(w, foe, blow, [0, 0, 1])).toBeCloseTo(3);
    expect(FOES.queuer.takes!(w, foe, { ...blow, points: 20, weak: true }, [0, 0, 1])).toBe(20);
    foe.own.still = false;
    expect(FOES.queuer.takes!(w, foe, blow, [0, 0, 1])).toBe(10);
  });
  it("is stone as it wakes, and its ticket is worth no more than the rest of it would be until it is lit", () => {
    const { w, foe } = scene(8);
    const blow = { points: 10, weak: false, by: "shot" as const };
    Object.assign(foe, { mood: "rise", t: 0.3 });
    expect(FOES.queuer.takes!(w, foe, blow, [0, 0, 1])).toBeCloseTo(3);
    expect(FOES.queuer.takes!(w, foe, { ...blow, points: 20, weak: true }, [0, 0, 1])).toBe(10);
    foe.t = 0.8;
    expect(FOES.queuer.takes!(w, foe, blow, [0, 0, 1])).toBeCloseTo(3);
    expect(FOES.queuer.takes!(w, foe, { ...blow, points: 20, weak: true }, [0, 0, 1])).toBe(20);
  });
  it("staggers once, however often it is hit meanwhile", () => {
    const { w, foe, go } = scene(8);
    Object.assign(foe, { health: 1000 });
    const hit = (): void => void strikeWith(w, foe, { points: 20, weak: true, by: "shot" }, [0, 0, 1]);
    // The first hit only wakes the statue, and nothing stops it until it raises its hands.
    hit();
    go(0.5);
    hit();
    go(1 / 60);
    expect(foe.mood).toBe("chase");
    expect(foe.own.still).toBe(false);
    Object.assign(foe, { mood: "windup", t: 0.1 });
    hit();
    go(1 / 60);
    expect(foe.mood).toBe("stagger");
    for (let i = 0; i < 4; i++) {
      go(0.2);
      hit();
    }
    go(1 / 60);
    expect(foe.t).toBeGreaterThan(0.75);
    go(0.3);
    expect(foe.mood).toBe("chase");
  });
  it("reels back after it has held him, so that its ticket stands free", () => {
    const { w, foe, go } = scene(1.4);
    go(0.16 + QUEUER.grab.raise + QUEUER.hold.lasts + 0.1);
    expect(w.hero.health).toBe(100 - QUEUER.grab.damage);
    const { x } = foe;
    go(0.5);
    expect(FOES.queuer.doing(foe, w).act).toBe("reel");
    expect(Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z)).toBeGreaterThan(1.7);
    expect(Math.abs(foe.x - x)).toBeGreaterThan(0.3);
  });
  it("runs on a little as it stops for a grab", () => {
    const { w, foe, go } = scene(4);
    while (foe.mood !== "windup") go(1 / 60, AWAY);
    const gap = Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z);
    go(QUEUER.brakes.lasts, AWAY);
    expect(gap - Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z)).toBeGreaterThan(brakeWay(1) * 0.7);
  });
  it("comes a step with its blow, and reaches whoever was near enough to begin with", () => {
    expect(grabStep(QUEUER.grab.lasts)).toBeCloseTo(QUEUER.grab.step);
    expect(QUEUER.near - grabStep(QUEUER.grab.hits)).toBeLessThan(QUEUER.grab.reach);
  });
});
