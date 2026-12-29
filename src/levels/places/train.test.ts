import { describe, expect, test } from "vitest";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, bring, createWorld } from "../play";
import { footing } from "../ground";
import { lengthOf, pathAt, type Spot, STAND } from "../world";
import { train } from "./train";
import { GIFTS } from "./train-beats";
import { RUN, type Train } from "./train-kit";
import { BRIDGES, CRANE, FIRST, HOLES, LEANS, MAIL, MASTS, PATH, S, TANKS, VALVES, WHEELS } from "./train-line";
import { pinOf } from "./train-fire";
import { curtainAt, mastAt } from "./train-twin";
import { HATCHES, ROOF, SLIDES } from "./train-plan";

/** What the night train does by itself, beat by beat: each test begins at a part and lets the machine play up to the beat. */

const PART = { dark: 3, sleeper: 4, burnt: 5, first: 6, dining: 7, open: 9, leaning: 10, over: 11 } as const;

/** Plays from a part on until something holds. Nobody dies of it: the rules are looked at here, not the fight. */
function until(part: number, holds: (w: Train) => boolean, { seed = 1, most = 200 } = {}): Train {
  const w = createWorld(train, { part, seed }) as Train;
  const pilot = createPilot(w, SKILLS.good, seed);
  for (let i = 0; i < most * 60 && !holds(w); i++) {
    w.hero.health = Math.max(70, w.hero.health);
    advance(w, steer(w, pilot));
  }
  expect(holds(w)).toBe(true);
  return w;
}
const begun = (id: string) => (w: Train): boolean => w.beats[id]!.begun !== null;
/** Stands still somewhere for some seconds, alone; says how much health it cost. Somebody is always still to come, so no fight ends of it. */
function stands(w: Train, at: Spot, seconds: number, each: () => void = () => {}): number {
  let lost = 0;
  for (const beat of Object.values(w.beats)) if (beat.begun !== null && beat.done === null) beat.queue.splice(0, Infinity, { who: "teeth", ...at, after: 1e6 });
  for (let i = 0; i < seconds * 60; i++) {
    w.foes = [];
    Object.assign(w.hero, { ...at, vx: 0, vz: 0, kx: 0, kz: 0, health: 100 });
    advance(w, STAND);
    lost += 100 - w.hero.health;
    each();
  }
  return lost;
}
/** Breaks an amber thing as a shot would. */
const breaks = (w: Train, name: string): void => {
  const { bolt } = w.own.ambers[name]!;
  expect(bolt).not.toBeNull();
  w.bolts = w.bolts.filter(({ id }) => id !== bolt);
};

describe("the night train", () => {
  test("he can begin at every part, on a floor, and it goes on from there", () => {
    train.parts.forEach((_, part) => {
      const w = createWorld(train, { part, seed: 1 }) as Train;
      const pilot = createPilot(w, SKILLS.good, 1);
      expect(footing(w, { x: w.hero.x, y: w.hero.y + 0.3, z: w.hero.z }, 0.8), `part ${part}`).not.toBeNull();
      const { s } = w;
      for (let i = 0; i < 4 * 60; i++) advance(w, steer(w, pilot));
      expect(w.s > s || w.foes.length > 0, `part ${part}`).toBe(true);
    });
  });

  test("the lamp over a leap between the trains is gold only while no mast is near", () => {
    const w = until(PART.sleeper, begun("samedoor"));
    let [gold, red] = [0, 0];
    stands(w, { x: -12, y: 0, z: 17.5 }, 9, () => {
      const isOpen = !w.off.has("back");
      expect(isOpen).toBe(mastAt(w, 17.5) > MASTS.clear);
      if (isOpen) gold++;
      else red++;
    });
    // Long enough to leap at leisure, and never so long that nobody sees what it waits for.
    expect(gold / 60).toBeGreaterThan(4);
    expect(red / 60).toBeGreaterThan(1);
  });

  test("the mail hook takes whatever stands between the doors, with a warning, and nobody beside them", () => {
    const { doors, hook } = MAIL;
    const w = until(PART.dark, (now) => begun("mailhook")(now) && now.own.hook > 0);
    expect(stands(w, { x: -12, y: 0, z: doors.z + 3.4 }, hook.every * 2)).toBe(0);
    let warned = 0;
    const lost = stands(w, { x: -12, y: 0, z: doors.z }, hook.every * 2, () => {
      warned = Math.max(warned, ...w.zones.filter(({ kind }) => kind === "hook").map(({ warn }) => warn));
    });
    expect(lost).toBeGreaterThanOrEqual(hook.damage);
    expect(warned).toBeGreaterThanOrEqual(1);
  });

  test("a curtain opens as he comes near, and shuts after him", () => {
    const w = until(PART.sleeper, begun("curtains"));
    const { x, z } = curtainAt(3);
    stands(w, { x: x + 1.2, y: 0, z }, 0.6);
    expect(w.off.has("curtain 3")).toBe(true);
    let shut = false;
    stands(w, { x: -12, y: 0, z: 33 }, 5, () => (shut ||= !w.off.has("curtain 3")));
    expect(shut).toBe(true);
  });

  test("the cord brakes the train, throws whoever stands, and spares whoever rolls", () => {
    const thrown = (rolls: boolean): number => {
      const w = until(PART.sleeper, (now) => begun("cord")(now) && Object.values(now.own.ambers).some(({ bolt }) => bolt !== null));
      // The machine may be in the middle of a dive just then, and would be spared as it is.
      Object.assign(w.hero, { x: -12, y: 0, z: 42, vx: 0, vz: 0, kx: 0, kz: 0, dodging: null, diving: null, leap: null });
      if (rolls) w.hero.dodging = 0.1;
      const { z } = w.hero;
      breaks(w, "cord 0");
      advance(w, STAND);
      expect(w.own.brake).not.toBeNull();
      const pushed = w.hero.kz;
      for (let i = 0; i < 30; i++) advance(w, STAND);
      expect(w.own.speed).toBeLessThan(RUN.full);
      return pushed > 0 ? w.hero.z - z : 0;
    };
    expect(thrown(false)).toBeGreaterThan(0.5);
    expect(thrown(true)).toBe(0);
  });

  test("his own carriage has burnt out when he comes back, and its stairs are gone", () => {
    for (const w of [until(PART.dark, begun("porter")), createWorld(train, { part: PART.burnt, seed: 1 }) as Train]) {
      expect(["cabin", "stairs", "stair wall"].every((id) => w.off.has(id))).toBe(true);
      expect(["burnt", "landing"].some((id) => w.off.has(id))).toBe(false);
    }
    const before = createWorld(train, { part: 1, seed: 1 }) as Train;
    expect(before.off.has("burnt") && before.off.has("landing") && !before.off.has("stairs")).toBe(true);
  });

  test("the ramp out of first class comes down only when nobody else does, and not onto him", () => {
    const w = until(PART.first, begun("frombelow"));
    expect(w.off.has("roof ramp")).toBe(true);
    let shown = 0;
    const ends = until(PART.first, (now) => {
      shown = Math.max(shown, now.own.shafts.filter((one) => one !== null).length);
      return !now.off.has("roof ramp");
    });
    expect(shown).toBe(HATCHES.length);
    expect(ends.beats.frombelow!.done).not.toBeNull();
    expect(ends.off.has("roof piece")).toBe(true);
    const { hero } = ends;
    expect(hero.y < 1 && Math.abs(hero.x) < FIRST.ramp.half && hero.z > FIRST.ramp.z[0]).toBe(false);
  });

  test("whoever stands behind a table as the curve ends gets out again", () => {
    for (const { name, z } of SLIDES.rows) {
      const w = until(PART.dining, begun("curve"));
      w.foes = [];
      w.beats.curve!.queue = [];
      w.beats.curve!.done = w.time;
      const { now } = w.movers[name]!;
      Object.assign(now, { x: w.own.side * SLIDES.out });
      Object.assign(w.hero, { x: w.own.side * 3.6, y: 0, z, vx: 0, vz: 0, kx: 0, kz: 0, yaw: 0 });
      for (let i = 0; i < 90; i++) advance(w, STAND);
      // On his other side stands the wall: he walks over to the middle of the carriage, round the table.
      for (let i = 0; i < 240 && Math.abs(w.hero.x) > 0.6; i++) advance(w, { ...STAND, yaw: 0, right: w.hero.x > 0 ? 1 : -1, ahead: i % 80 < 40 ? 0.5 : -0.5 });
      expect(Math.abs(w.hero.x), name).toBeLessThan(2.6);
    }
  });

  test("the wheels fall on whoever stands below, and are hoisted again", () => {
    const w = until(PART.open, (now) => begun("underhook")(now) && now.own.ambers.pin?.bolt !== null && now.foes.length > 0);
    const foe = bring(w, { who: "cloche", x: -12 + w.own.wheels.x, y: 0, z: WHEELS.z }, "underhook");
    foe.mood = "chase";
    expect(pinOf(w.own.wheels.x, w.own.wheels.y).z).toBe(WHEELS.z);
    w.foes = [foe];
    w.hero.z = WHEELS.z - 3.4;
    const { health } = foe;
    breaks(w, "pin");
    for (let i = 0; i < 40; i++) {
      Object.assign(foe, { x: -12 + w.own.wheels.x, z: WHEELS.z });
      advance(w, STAND);
    }
    expect(!w.foes.includes(foe) || foe.health < health).toBe(true);
    for (let i = 0; i < (WHEELS.lies + WHEELS.hoists + 0.5) * 60; i++) advance(w, STAND);
    expect(w.own.wheels.since).toBeNull();
  });

  test("casks cross the leaning car only in their lanes", () => {
    const w = until(PART.leaning, begun("leaning"));
    const between = (LEANS.lanes[1] + LEANS.lanes[2]) / 2;
    expect(stands(w, { x: -11, y: 0.2, z: between }, LEANS.every * 3 + LEANS.first)).toBe(0);
    // One of the two lanes is always his.
    expect(stands(w, { x: -12, y: 0, z: LEANS.lanes[1] }, LEANS.every * 3 + LEANS.first)).toBeGreaterThanOrEqual(LEANS.damage);
  });

  test("a cask that has swept him down to the sill does not shut him in there", () => {
    const { lanes, first, warns, rolls, hw, hd } = LEANS;
    for (const aside of [-hd, 0, 0.25, hd]) {
      const w = until(PART.leaning, begun("leaning"));
      w.beats.leaning!.queue.splice(0, Infinity, { who: "teeth", x: 0, z: 0, after: 1e6 });
      // He stands right in its way, and it comes over him.
      const at = { x: -15.65, y: -0.64, z: lanes[1] + aside };
      w.own.casks.t = -first;
      for (let i = 0; i < (first + warns + rolls + 0.2) * 60; i++) {
        w.foes = [];
        if (w.own.casks.t < warns + rolls * 0.9) Object.assign(w.hero, { ...at, vx: 0, vz: 0, kx: 0, kz: 0, dodging: null, diving: null, leap: null });
        w.hero.health = 100;
        advance(w, STAND);
      }
      const cask = w.movers["cask 1"]!.now;
      expect(cask.x).toBeLessThan(-15.4);
      expect(Math.abs(w.hero.x - cask.x) < hw && Math.abs(w.hero.z - cask.z) < hd, `${aside} beside its middle`).toBe(false);
      // From there he simply walks away.
      const from = { x: w.hero.x, z: w.hero.z };
      w.hero.yaw = Math.PI / 2;
      for (let i = 0; i < 30; i++) {
        w.foes = [];
        advance(w, { ...STAND, yaw: Math.PI / 2, ahead: 1 });
      }
      expect(Math.hypot(w.hero.x - from.x, w.hero.z - from.z), `${aside} beside its middle`).toBeGreaterThan(1);
    }
  });

  test("a low bridge misses whoever stands in a hole, and nobody else on that roof", () => {
    const passes = BRIDGES.first + BRIDGES.warns + BRIDGES.every;
    const w = until(PART.over, begun("bridges"));
    expect(stands(w, { x: -14.2, y: ROOF - HOLES.deep, z: HOLES.z[0] }, passes)).toBe(0);
    expect(stands(w, { x: -9.5, y: ROOF, z: HOLES.z[1] }, BRIDGES.every + 1)).toBeGreaterThanOrEqual(BRIDGES.damage);
  });

  test("the crane comes round by jerks, and its jib then leads to the tanks", () => {
    const w = until(PART.over, begun("turntable"));
    expect(w.off.has("jib")).toBe(true);
    let last = w.movers.crane!.now.turn;
    let [moving, still] = [0, 0];
    const at = { x: CRANE.x, y: CRANE.y, z: CRANE.z };
    // In the middle of it nothing hits him.
    expect(stands(w, at, CRANE.holds + 0.5, () => {
      const { turn } = w.movers.crane!.now;
      if (Math.abs(turn - last) > 1e-6) moving++;
      else still++;
      last = turn;
    })).toBe(0);
    expect(still).toBeGreaterThan(moving);
    expect(last).toBeCloseTo(CRANE.ends, 5);
    expect(w.off.has("jib")).toBe(false);
    const end = footing(w, { x: CRANE.x + CRANE.jib.to - 0.4, y: ROOF + 0.4, z: CRANE.z }, 0.8);
    expect(end).not.toBeNull();
    expect(footing(w, { x: -TANKS.half + 0.5, y: ROOF + 0.3, z: CRANE.z }, 0.8)).not.toBeNull();
  });

  test("a valve blows steam right across the tanks, and may be opened again after a while", () => {
    const w = until(PART.over, (now) => begun("valves")(now) && now.own.ambers["valve 0"]?.bolt !== null);
    breaks(w, "valve 0");
    const z = VALVES.at[0]![1];
    expect(stands(w, { x: 0, y: ROOF, z: z + 2.2 }, 1)).toBe(0);
    expect(stands(w, { x: 0, y: ROOF, z }, 1.5)).toBeGreaterThanOrEqual(VALVES.damage);
    stands(w, { x: 0, y: ROOF, z: z + 2.2 }, VALVES.back);
    expect(w.own.ambers["valve 0"]!.bolt).not.toBeNull();
  });

  test("in the last third a heart is never further than 48 m away", () => {
    // Where each lies along the way: at the last place of it that is close enough, for some places are walked twice.
    const along = GIFTS.filter(({ what }) => what === "heart").map((gift) => {
      let best = 0;
      for (let s = 0; s < lengthOf(train); s += 0.5) {
        const at = pathAt(train, s);
        if (Math.abs(at.y - gift.y) < 1 && Math.hypot(at.x - gift.x, at.z - gift.z) < 4) best = s;
      }
      return best;
    });
    const last = [...along.filter((s) => s > (lengthOf(train) * 2) / 3 - 24), S.crew + 20].sort((a, b) => a - b);
    last.slice(1).forEach((s, i) => expect(s - last[i]!, `after ${last[i]} m`).toBeLessThanOrEqual(48));
  });

  test("back in the van he is told by the metres of the way, not by the place", () => {
    expect(S.van2 - S.van).toBeGreaterThan(150);
    expect(PATH.filter(({ x, y, z }) => x === 0 && y === 0 && z === 19.9)).toHaveLength(2);
  });
});
