import { describe, expect, it } from "vitest";
import { cornersOf, type Moment, Rig, strike } from "../../arena/creatures/rig";
import { FOES } from "../../../src/levels/foes";
import { type Line, WASHING, washing } from "../../../src/levels/foes/washing";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, type Level, type Orders, STAND, type World } from "../../../src/levels/world";
import { creature } from "./washing";

/** What only Washing does: its lines, its wait among real sheets, its arms around him, its heap. */

const LINES: readonly Line[] = [
  [{ x: -5.8, y: 2.3, z: -5 }, { x: 5.8, y: 2.3, z: 5.6 }], [{ x: 5.8, y: 2.3, z: -5 }, { x: -5.8, y: 2.3, z: 5.6 }],
  [{ x: 5.8, y: 2.3, z: 5.6 }, { x: -5.8, y: 2.3, z: 5.6 }], [{ x: -5.8, y: 2.3, z: -5 }, { x: -5.8, y: 2.3, z: 5.6 }],
];
const place = (own: Record<string, unknown>, at = { x: 0, z: 4 }, count = 1): Level => {
  const level = trialOf({ who: "washing", count });
  return { ...level, walls: [], beats: level.beats.map((beat) => ({ ...beat, comes: beat.comes!.map((one, i) => ({ ...one, x: at.x + i * 2, z: at.z, y: 0.15, own })) })) };
};
const play = (w: World, seconds: number, orders: (w: World) => Orders, seen: (foe: Foe | undefined) => boolean | void = () => {}): void => {
  for (const until = w.time + seconds; w.time < until && !w.over; ) {
    advance(w, orders(w));
    if (seen(w.foes[0])) return;
    w.events.length = 0;
  }
};
const still = (): Orders => STAND;

describe("washing", () => {
  it("hangs still until he is near, and then lets go", () => {
    const w = createWorld(place({ hangs: true }));
    play(w, 3, still);
    const [foe] = w.foes;
    expect(foe!.own.hangs).toBe(true);
    expect(washing.doing(foe!, w).act).toBe("hang");
    expect(foe!.y + WASHING.hold).toBeCloseTo(2.3, 2);
    play(w, 3, () => ({ ...STAND, ahead: 1 }), (one) => !one!.own.hangs);
    expect(foe!.own.hangs).toBeUndefined();
    expect(Math.hypot(foe!.x - w.hero.x, foe!.z - w.hero.z)).toBeGreaterThan(4);
  });

  it("keeps to its lines while it is on them, and is faster there than anywhere else", () => {
    const w = createWorld(place({ lines: LINES }));
    w.hero.z = -2;
    let [fast, off, lined] = [0, 0, 0];
    play(w, 20, still, (foe) => {
      w.hero.health = 100;
      if (!foe?.own.road || foe.mood === "rise") return;
      lined++;
      fast = Math.max(fast, Math.hypot(foe.vx, foe.vz));
      const { line, at } = foe.own.road;
      const [a, b] = LINES[line]!;
      const k = at / Math.hypot(b.x - a.x, b.z - a.z);
      off = Math.max(off, Math.hypot(foe.x - a.x - (b.x - a.x) * k, foe.z - a.z - (b.z - a.z) * k));
    });
    console.info({ fast, off, share: lined / 1200 });
    expect(fast).toBeGreaterThan(4.5);
    expect(off).toBeLessThan(0.6);
  });

  it("holds him for its time, and a dodge tears it", () => {
    const held = (orders: (w: World) => Orders): number => {
      const w = createWorld(place({}), { seed: 3 });
      let steps = 0;
      play(w, 40, (v) => (v.hero.snared > 0 ? orders(v) : STAND), (foe) => {
        w.hero.health = 100;
        if (foe?.own.hugs != null) steps++;
        else if (steps) return true;
        return false;
      });
      return steps / 60;
    };
    expect(held(still)).toBeCloseTo(1.2, 1);
    expect(held((w) => ({ ...STAND, dodge: w.hero.snared < 0.8 }))).toBeLessThan(0.5);
  });

  it("fights the machine on its lines and off them", () => {
    for (const own of [{}, { lines: LINES }]) for (const seed of [1, 2, 3, 4]) {
      const w = createWorld(place(own, { x: 0, z: 4 }, 2), { seed });
      const pilot = createPilot(w, SKILLS.fair, seed);
      const acts = new Map<string, number>();
      let hugs = 0;
      while (!w.over && w.won === null && w.time < 90) {
        advance(w, steer(w, pilot));
        for (const event of w.events) if (event.kind === "own" && /wraps|hits/.test(event.what)) hugs++;
        w.events.length = 0;
        for (const foe of w.foes) {
          const { act } = FOES[foe.who].doing(foe, w);
          acts.set(act, (acts.get(act) ?? 0) + 1 / 60);
        }
      }
      console.info(`${"lines" in own ? "lines" : "free"} ${seed}: ${w.time.toFixed(0)} s, won ${w.won !== null}, lost ${w.lostHealth}, caught ${hugs};`, [...acts].map(([act, s]) => `${act} ${s.toFixed(1)}`).join(", "));
      expect(w.won !== null || w.over).toBe(true);
    }
  });

  /** He goes on in one direction as seen from it, and dodges in time or never. */
  const meets = (only: "wrap" | "lash", orders: Partial<Orders>, dodge: Partial<Orders> | null): { tried: number; hit: number } => {
    const w = createWorld(place({ only }), { seed: 2 });
    let [tried, hit] = [0, 0];
    while (w.time < 25 && !w.over) {
      const [foe] = w.foes;
      w.hero.health = 100;
      const danger = foe ? (washing.danger!(foe) ?? null) : null;
      const now = dodge !== null && danger !== null && danger < (only === "lash" ? 0.22 : 0.2) && w.hero.dodging === null && w.hero.dodgeWait === 0;
      advance(w, { ...STAND, yaw: foe ? Math.atan2(foe.x - w.hero.x, foe.z - w.hero.z) : 0, ...orders, ...(now && { dodge: true, ...dodge }) });
      for (const event of w.events) {
        if (event.kind === "windup") tried++;
        if (event.kind === "own" && /wraps|hits/.test(event.what)) hit++;
      }
      w.events.length = 0;
    }
    return { tried, hit };
  };
  it("catches who only runs, and never who dodges in time", () => {
    for (const only of ["wrap", "lash"] as const) for (const orders of [{}, { right: 1 }, { right: -1 }, { right: 1, sprint: true }]) {
      const ran = meets(only, orders, null);
      expect(ran.tried).toBeGreaterThan(4);
      expect(ran.hit).toBeGreaterThan(ran.tried * 0.3);
      for (const dodge of [{ right: 1, ahead: 0 }, { right: -1, ahead: 0 }, { right: 0, ahead: -1 }]) expect({ only, orders, dodge, ...meets(only, orders, dodge) }).toMatchObject({ hit: 0 });
    }
  });

  it("falls away from an edge", () => {
    const w = createWorld(place({}));
    play(w, 2, still);
    const foe = w.foes[0]!;
    // The floor is round, 14 m from its middle to its edge.
    const free = (): number => 14 - Math.hypot(foe.x, foe.z);
    [foe.x, foe.z] = [13.7, 0];
    foe.own.drops = true;
    foe.own.lies = 0;
    [foe.mood, foe.t] = ["stagger", 0];
    expect(free()).toBeLessThan(0.4);
    play(w, 1, still);
    expect(free()).toBeGreaterThan(0.8);
  });

  const rig = new Rig(creature.bones);
  const posed = (act: string, t: number, more: Partial<Moment> = {}): Rig => {
    strike(creature, rig, { act, t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...more });
    return rig;
  };
  it("lies on the floor, and not in it", () => {
    const deep: Record<string, number> = {};
    // From 0.4 s on, its rules lift it while it climbs.
    for (const [act, from, to] of [["crawl", 0, 1.4], ["wince", 0, 0.24], ["climb", 0, 0.4], ["stagger", 0.2, 1.95]] as const) for (let t = from; t <= to; t += 0.05) {
      for (const { part, points } of cornersOf(creature, posed(act, t, { way: t * WASHING.hauls * 0.55 }))) {
        const key = `${act} ${part.bone}${part.lit ?? ""}`;
        for (const [, y] of points) if (y < (deep[key] ?? -0.02)) deep[key] = Math.round(y * 1000) / 1000;
      }
    }
    expect(Object.fromEntries(Object.entries(deep).filter(([, y]) => y < -0.035))).toEqual({});
  });

  it("does not drag the cuff that carries it", () => {
    for (const side of ["armL8", "armR8"]) {
      const spots: number[] = [];
      let far = 0;
      for (let way = 0; way < 3; way += 0.01) {
        const t = way / (WASHING.hauls * 0.55);
        const cuff = posed("crawl", t, { way }).moves[rig.at(side)]!;
        const [, up, z] = rig.bones[rig.at(side)]!.at;
        const on = cuff.z + z + way;
        if (cuff.y + up < 0.1) {
          if (spots.length && Math.abs(on - spots.at(-1)!) < 0.05) far = Math.max(far, Math.abs(on - spots.at(-1)!));
          spots.push(on);
        }
      }
      expect(spots.length).toBeGreaterThan(100);
      expect(far).toBeLessThan(0.02);
    }
  });
});
