import { describe, expect, test } from "vitest";
import { footing } from "../ground";
import { advance, bring, createWorld } from "../play";
import { type Foe, moodOf, STAND } from "../world";
import { street } from "./street";
import type { Street } from "./street-common";
import { isPale } from "./street-pale";
import { put, YARD } from "./street-plan";
import { forgetOf, spongeAt } from "./street-school";
import { HIGH, PENCIL, PROVINCES, RIVER, SCHOOL_FLOORS, school } from "./street-school-plan";
import { SWEEPER } from "./street-square";
import { CANS, DEEP, DISSOLVES, FALLS, FRONTS, HOISTS, HOUSE_PAILS, SECOND, VATS, west } from "./street-west-plan";
import { DIP } from "./street-west";
import { chalkAt, leadNow, SOLES } from "./street-yard";

/** What the long night adds to the street, rule by rule. */

/** The level with one beat running, those before it over, and nobody there. */
function into(beat: string): Street {
  const ids = street.beats.map(({ id }) => id);
  const w = createWorld(street, { part: street.beats.find(({ id }) => id === beat)!.part }) as Street;
  ids.forEach((id, i) => {
    const it = w.beats[id]!;
    if (i < ids.indexOf(beat)) Object.assign(it, { begun: 0, done: 0, queue: [] });
    if (id === beat) Object.assign(it, { begun: 0, done: null, queue: [] });
  });
  w.foes.length = 0;
  return w;
}
const stand = (w: Street, { x, y, z }: { x: number; y: number; z: number }): void => void Object.assign(w.hero, { x, y, z, health: 100 });
/** So many seconds, and all that was told in them. */
function runs(w: Street, seconds: number, each?: () => void): string[] {
  const told: string[] = [];
  for (let i = Math.round(seconds * 60); i > 0; i--) {
    each?.();
    advance(w, STAND);
    for (const event of w.events) if (event.kind === "own") told.push(event.what);
  }
  return told;
}
const shootDown = (w: Street, id: number | null | undefined): void => void (w.bolts = w.bolts.filter((one) => one.id !== id));

describe("behind the houses", () => {
  test("a front that falls spares him who stands where its window lies, and nobody else under it", () => {
    for (const [off, spared] of [[0, true], [1.7, false]] as const) {
      const w = into("fronts");
      const { hole, forth } = FRONTS[1]!;
      const at = west(6 + hole, forth + off);
      const told = runs(w, FALLS.seconds + 0.4, () => stand(w, at));
      expect(told).toContain("front-falls");
      expect(told.includes("front-misses"), `${off}`).toBe(spared);
    }
  });
  test("a hook over a vat drops on a cloth that has come near it", () => {
    const w = into("vat");
    stand(w, west(-12, 47, DEEP));
    const vat = VATS[HOISTS[0]!.vat]!;
    const foe = bring(w, { who: "washing", ...west(vat.side, vat.forth + 2, DEEP) }, "vat") as Foe;
    moodOf(foe, "chase");
    runs(w, 0.2);
    const was = foe.health;
    Object.assign(foe, west(vat.side, vat.forth + 2, DEEP));
    shootDown(w, w.own.west.hooks[0]!.id);
    expect(runs(w, 0.05)).toContain("dipped");
    expect(was - foe.health).toBeGreaterThan(DIP.points * 0.3);
    expect(foe.mood).toBe("stagger");
  });
  test("each pail over the plan gives a piece of the house back", () => {
    const w = into("house");
    stand(w, west(-31, 52));
    runs(w, 0.1);
    for (const i of [0, 1] as const) {
      expect(HOUSE_PAILS[i].gives.every((id) => w.off.has(id))).toBe(true);
      shootDown(w, w.own.west.pails[i]);
      runs(w, 0.05);
      expect(HOUSE_PAILS[i].gives.some((id) => w.off.has(id))).toBe(false);
    }
  });
  test("turpentine takes the wet floor away, and it stays away", () => {
    const w = into("turpentine");
    // Somebody has to be there, or the beat is over at once.
    bring(w, { who: "teeth", ...west(-35, 21, SECOND) }, "turpentine");
    stand(w, west(-30, 24, SECOND));
    runs(w, 0.1);
    const can = CANS[0]!;
    const at = west(can.side, can.forth, SECOND);
    expect(footing(w, at)?.y).toBeCloseTo(SECOND, 1);
    shootDown(w, w.own.west.cans[0]!.id);
    expect(runs(w, 0.3)).toContain("turpentine");
    expect(footing(w, at)?.y).toBeCloseTo(SECOND, 1);
    runs(w, DISSOLVES + 1);
    expect(footing(w, at)?.y ?? -9).toBeLessThan(SECOND - 1);
  });
});

describe("the white square", () => {
  test("the sweeper is painted by the pail above it, and a stroke is told a full second before", () => {
    const w = into("sweeper");
    const pail = SWEEPER.pails[0]!;
    stand(w, { ...pail, y: 0, x: pail.x + 1.7 });
    const foe = bring(w, { who: "blank", x: pail.x, z: pail.z, own: { clear: () => 9 } }, "sweeper") as Foe;
    moodOf(foe, "chase");
    let [warned, strikes, clock] = [-1, -1, 0];
    runs(w, 9, () => {
      w.hero.health = 100;
      clock += 1 / 60;
      if (warned < 0 && w.events.some((one) => one.kind === "own" && one.what === "sweeper-warns")) warned = clock;
      if (warned >= 0 && strikes < 0 && foe.mood === "lunge") strikes = clock;
    });
    expect(warned).toBeGreaterThan(0);
    expect(strikes - warned).toBeGreaterThanOrEqual(1);
    Object.assign(foe, { x: pail.x, z: pail.z });
    moodOf(foe, "rest");
    expect(foe.guard).toBe(SWEEPER.bare);
    shootDown(w, w.own.square.pails[0]!.id);
    expect(runs(w, 0.05)).toContain("sweeper-painted");
    expect(foe.guard).toBe(SWEEPER.painted);
  });
});

describe("the school", () => {
  test("the sponge takes his colour", () => {
    const w = into("sponge");
    runs(w, 0.2, () => stand(w, { ...spongeAt(w.dream), y: 0 }));
    expect(isPale(w.own.pale)).toBe(true);
  });
  test("the map warns before a province goes, and never forgets the river", () => {
    for (let i = 0; i < PROVINCES.length; i++) {
      let pales = 0;
      for (let t = 0; t < 60; t += 1 / 60) {
        const { pale, gone } = forgetOf(i, t);
        if (gone && pales > 0) {
          expect(pales).toBeGreaterThanOrEqual(1);
          pales = 0;
        } else if (!gone) pales = pale > 0 ? pales + 1 / 60 : 0;
      }
    }
    const w = into("map");
    for (const { id } of PROVINCES) w.off.add(id);
    for (let leg = 1; leg < RIVER.length; leg++) for (let k = 0; k <= 1; k += 0.05) {
      const [a, b] = [RIVER[leg - 1]!, RIVER[leg]!];
      const at = school(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, HIGH);
      expect(footing(w, at)?.y, `${leg} ${k}`).toBeCloseTo(HIGH, 1);
    }
  });
  test("the drawn stair is there before him and gone behind him", () => {
    const w = into("pencil");
    expect(PENCIL.every(({ id }) => w.off.has(id))).toBe(true);
    const first = SCHOOL_FLOORS.find(({ id }) => id === PENCIL[0]!.id)!;
    const near = { x: PENCIL[0]!.x, z: PENCIL[0]!.z };
    expect(first).toBeDefined();
    const told = runs(w, 1, () => stand(w, { ...near, y: HIGH }));
    expect(told).toContain("pencil-draws");
    expect(w.off.has(PENCIL[0]!.id)).toBe(false);
    expect(runs(w, 9, () => stand(w, { ...near, y: HIGH - 0.2 }))).toContain("rubbed");
  });
});

describe("only the chalk", () => {
  test("the leads carry him, the white between them bites, and the soles lead to the gate", () => {
    const w = into("leads");
    for (const i of [0, 1, 2]) {
      const { from, to } = leadNow(i, w.dream);
      for (const k of [0.1, 0.5, 0.9]) expect(chalkAt(w, { x: from.x + (to.x - from.x) * k, y: 0, z: from.z + (to.z - from.z) * k })).toBeGreaterThan(0.5);
    }
    for (const one of SOLES) expect(chalkAt(w, one)).toBeGreaterThan(0.5);
    const off = { ...put(YARD, -9, 5), y: 0 };
    expect(chalkAt(w, off)).toBeLessThan(0);
    stand(w, off);
    for (let i = 0; i < 60; i++) { Object.assign(w.hero, { x: off.x, z: off.z }); advance(w, STAND); }
    expect(w.hero.health).toBeLessThan(95);
  });
  test("each lead comes near enough to the next to be stepped over", () => {
    for (const i of [0, 1]) {
      let least = Infinity;
      for (let t = 0; t < 8; t += 0.1) for (let k = 0; k <= 1; k += 0.02) for (let m = 0; m <= 1; m += 0.02) {
        const [a, b] = [leadNow(i, t), leadNow(i + 1, t)];
        least = Math.min(least, Math.hypot(a.from.x + (a.to.x - a.from.x) * k - b.from.x - (b.to.x - b.from.x) * m, a.from.z + (a.to.z - a.from.z) * k - b.from.z - (b.to.z - b.from.z) * m));
      }
      expect(least).toBeLessThan(2.6);
    }
  });
});
