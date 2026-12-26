import { describe, expect, it } from "vitest";
import "../../../src/levels/foes";
import { ACTS, doing, type Eel, LAMPEEL, lampeel, lampOf, spineOf, stanceAt, WHEN, wayOf } from "../../../src/levels/foes/lampeel";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { flatGap, type Happening, type Orders, type Spot, STAND, type World } from "../../../src/levels/world";
import { cornersOf, type Moment, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./lampeel";

const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, ...more });

/** He stands before one eel, `gap` metres off, and never dies of it. */
function duel(gap: number, own: Record<string, unknown> = {}, seed = 1): { w: World; eel: Eel; events: Happening[]; go(seconds: number, orders?: () => Orders): void } {
  const w = createWorld(trialOf({ who: "lampeel" }), { seed });
  const events: Happening[] = [];
  const go = (seconds: number, orders: () => Orders = () => STAND): void => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      w.hero.health = 100;
      w.events.length = 0;
      advance(w, orders());
      events.push(...w.events);
    }
  };
  while (!w.foes.length) go(1 / 60);
  const eel = w.foes[0] as Eel;
  Object.assign(eel.own, own);
  Object.assign(w.hero, { x: eel.x, z: eel.z - gap, was: { ...w.hero.was, x: eel.x, z: eel.z - gap } });
  return { w, eel, events, go };
}
/** Goes on until something is so, at most so many seconds. */
function until(go: (s: number, orders?: () => Orders) => void, is: () => boolean, most = 12, orders?: () => Orders): number {
  let t = 0;
  while (!is() && t < most) {
    go(1 / 60, orders);
    t += 1 / 60;
  }
  expect(is(), `within ${most} s`).toBe(true);
  return t;
}
const shotAt = ({ hero }: World, at: Spot): Orders => {
  const [dx, dy, dz] = [at.x - hero.x, at.y - (hero.y + 1.5), at.z - hero.z];
  return { ...STAND, eye: [hero.x, hero.y + 1.5, hero.z], fire: true, reload: hero.shots === 0, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) };
};
const own = (events: readonly Happening[], what: string): Happening[] => events.filter((event) => event.kind === "own" && event.what === what);

describe("the Lamp Eel's rules", () => {
  it("spit three embers after 0.7 s, which are slow, turn after him and can be shot", () => {
    const { w, eel, events, go } = duel(8);
    until(go, () => eel.mood === "windup");
    expect(until(go, () => eel.mood === "lunge")).toBeCloseTo(0.7, 1);
    until(go, () => eel.mood === "rest");
    const thrown = events.filter((event) => event.kind === "bolt" && event.what === "thrown");
    expect(thrown).toHaveLength(3);
    expect(LAMPEEL.spits.speed).toBeLessThan(4.8);
    expect(w.bolts.every(({ homes, health }) => homes > 0 && health !== null && health <= 10)).toBe(true);
  });
  it("lie dazed for 2 s when the lamp is shot out while it spits", () => {
    const { w, eel, events, go } = duel(8, { cold: false });
    until(go, () => eel.mood === "windup" && eel.t > 0.4);
    until(go, () => eel.own.daze !== null, 1, () => shotAt(w, lampOf(eel)));
    expect(own(events, "lampeel-out")).toHaveLength(1);
    const before = events.filter((event) => event.kind === "bolt" && event.what === "thrown").length;
    const lies = until(go, () => own(events, "lampeel-wakes").length > 0);
    expect(lies).toBeGreaterThan(1.9);
    expect(lies).toBeLessThan(2.2);
    expect(events.filter((event) => event.kind === "bolt" && event.what === "thrown")).toHaveLength(before);
    until(go, () => eel.own.phase === "sink", 2);
  });
  it("strike down with the lamp within 3.5 m, and hurt whoever stands in the mark", () => {
    const { eel, events, go } = duel(3);
    until(go, () => eel.mood === "windup");
    expect(doing(eel).act).toBe("raise");
    until(go, () => own(events, "lampeel-blow").length > 0, 2);
    go(0.1);
    expect(events.filter((event) => event.kind === "hurt")).toHaveLength(1);
  });
  it("attack as soon as they have risen, and end their first attack whatever hits them", () => {
    for (const gap of [2.5, 8]) for (const seed of [1, 2, 3, 4]) {
      const { w, eel, events, go } = duel(gap, {}, seed);
      const weak = (): Spot => eel.own.phase === "up" ? lampeel.volumes!(eel, w).find((one) => one.weak) ?? lampOf(eel) : lampOf(eel);
      until(go, () => eel.mood === "windup", ACTS.rise.seconds + 0.1, () => shotAt(w, weak()));
      until(go, () => eel.own.finished > 0, 3, () => shotAt(w, weak()));
      expect(eel.own.daze ?? eel.own.reel).toBeNull();
      expect(events.some((event) => event.kind === "shot" && event.hit === "weak"), "though he hit it well").toBe(true);
      expect(eel.own.cold).toBe(false);
    }
  });
  it("throw whom they hit away from their hole, and not aside", () => {
    for (const gap of [1, 2.2, 3.2]) {
      const { w, eel, events, go } = duel(gap);
      until(go, () => events.some((event) => event.kind === "hurt"), 5);
      const [x, before] = [w.hero.x, flatGap(w.hero, eel)];
      go(0.6);
      expect(flatGap(w.hero, eel) - before, `from ${gap} m`).toBeGreaterThan(0.4);
      expect(Math.abs(w.hero.x - x), `from ${gap} m`).toBeLessThan(0.1);
    }
  });
  it("miss whoever walks out of the mark once it stands", () => {
    const { w, eel, events, go } = duel(3);
    until(go, () => eel.mood === "windup" && eel.t >= WHEN.raise.locks);
    const started = w.hero.x;
    until(go, () => own(events, "lampeel-blow").length > 0, 2, () => ({ ...STAND, dodge: w.hero.x === started, right: 1 }));
    go(0.1);
    expect(events.filter((event) => event.kind === "hurt")).toHaveLength(0);
  });
  it("sink after two attacks or 5 to 7 s, and come up at another of the places it was given", () => {
    const spots = [{ x: 0, y: 0, z: 3 }, { x: 5, y: 0, z: 2 }, { x: -5, y: 0, z: 1 }, { x: 2, y: 0, z: 8 }];
    const { w, eel, events, go } = duel(9, { spots });
    let last = { x: eel.x, z: eel.z };
    for (let i = 0; i < 5; i++) {
      const [begun, attacks] = [w.dream, eel.own.attacks];
      until(go, () => eel.own.phase === "sink", 14);
      expect(eel.own.attacks >= LAMPEEL.attacks || w.dream - begun >= LAMPEEL.stays[0], `after ${attacks}`).toBe(true);
      until(go, () => eel.own.phase === "up", 4);
      expect(spots.some((at) => flatGap(at, eel) < 0.01)).toBe(true);
      expect(flatGap(last, eel)).toBeGreaterThan(1);
      expect(flatGap(w.hero, eel)).toBeGreaterThan(LAMPEEL.apart - 0.01);
      last = { x: eel.x, z: eel.z };
    }
    expect(own(events, "lampeel-sinks")).toHaveLength(5);
  });
  it("never spit while the level keeps its lamp dark", () => {
    const { eel, events, go } = duel(8);
    for (let i = 0; i < 40 * 60; i++) {
      eel.own.dark = true;
      go(1 / 60);
    }
    expect(events.filter((event) => event.kind === "bolt")).toHaveLength(0);
    expect(own(events, "lampeel-blow").length).toBeGreaterThan(0);
  });
  it("cannot be hit below the deck", () => {
    const { eel, go } = duel(8);
    until(go, () => eel.own.phase === "under", 20);
    expect(eel.own.phase).toBe("under");
  });
});

describe("the Lamp Eel's movements", () => {
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  it("bring the lamp down on its mark, near and far", () => {
    for (const reach of LAMPEEL.reach) {
      strike(creature, rig, moment("hammer", WHEN.hammer.hits, { way: wayOf(reach, 0) }));
      const [x, y, z] = rig.point("lamp", [0, 2.43, 0.565]);
      expect(Math.hypot(x, z - reach), `at ${reach}`).toBeLessThan(0.45);
      expect(y).toBeLessThan(0.55);
    }
  });
  it("leave nothing above the deck while it is below", () => {
    strike(creature, rig, moment("under", 0.5));
    const high = Math.max(...cornersOf(creature, rig, parts).flatMap(({ points }) => points.map(([, y]) => y)));
    expect(high).toBeLessThan(0);
  });
  it("never stretch or fold its neck beyond what the body can do", () => {
    for (const [act, { seconds }] of Object.entries(ACTS)) for (let i = 0; i <= 40; i++) {
      const s = stanceAt(act, (seconds * i) / 40, wayOf(2.4, 0));
      const { long } = spineOf(s);
      expect(long, `${act} ${i}/40`).toBeGreaterThan(1.7);
      expect(long, `${act} ${i}/40`).toBeLessThan(4.4);
    }
  });
});
