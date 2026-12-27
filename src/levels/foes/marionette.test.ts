import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { midnight } from "../places/midnight";
import { type Foe, moodOf, STAND, STEP, type World } from "../world";
import { hasPiece } from "../boss";
import { marionette, type MarionetteOwn, TUNING } from "./marionette";
import { barAt, type Spool, SPOOLS, spoolAt } from "./marionette-bar";

type Puppet = Foe<MarionetteOwn>;
/** The arena after the scene, with nothing in it but him and the puppet. */
function met(own: Record<string, unknown> = {}): { w: World; foe: Puppet } {
  const w = createWorld(midnight, { part: midnight.parts.length - 1 });
  w.own.phase = "boss";
  for (const beat of Object.values(w.beats)) Object.assign(beat, { begun: 0, queue: [] });
  const foe = bring(w, { who: "marionette", x: 0, z: 6, heading: Math.PI, own }, "b-midnight") as Puppet;
  moodOf(foe, "chase");
  Object.assign(w.hero, { x: 0, y: 0, z: -6 });
  return { w, foe };
}
function cut(w: World, foe: Puppet, spool: Spool): void {
  const pieces = { [spool]: TUNING.spool + 5 };
  foe.health -= marionette.takes!(w, foe, { points: 0, weak: true, by: "shot", pieces }, [0, 0, 1]);
}
const steps = (w: World, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    w.hero.health = 100;
    advance(w, STAND);
    each?.();
    w.events.length = 0;
  }
};

test("four spools hang on the bar above it, further apart than they are thick", () => {
  const { w, foe } = met();
  const spools = marionette.volumes!(foe, w).filter(({ piece }) => piece !== undefined);
  expect(spools.map(({ piece }) => piece).sort()).toEqual(Object.keys(SPOOLS).sort());
  for (const [i, one] of spools.entries()) for (const other of spools.slice(i + 1)) expect(Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z)).toBeGreaterThan(one.r + other.r);
  expect(spoolAt(foe, barAt("idle", null), "armL").y).toBeGreaterThan(foe.y + 3);
});

test("with both arm spools cut it has no hand to throw, and with one it throws the other", () => {
  const { w, foe } = met();
  const thrown = new Set<boolean>();
  cut(w, foe, "armL");
  expect(hasPiece(foe, "armL")).toBe(false);
  steps(w, 40, () => void (foe.attack === "hand" && foe.at > 0.1 && thrown.add(foe.own.left), (foe.health = 1600)));
  expect([...thrown]).toEqual([false]);
  cut(w, foe, "armR");
  let hands = 0;
  steps(w, 30, () => void (foe.attack === "hand" && foe.at > 0.1 && hands++, (foe.health = 1600)));
  expect(hands).toBe(0);
});

test("without a leg spool it slips after its sweep, and its lantern comes down to his chest", () => {
  const { w, foe } = met({ only: "sweep" });
  cut(w, foe, "legR");
  let lowest = Infinity;
  steps(w, 16, () => {
    foe.health = 1600;
    if (foe.own.down === "slip" && foe.mood === "stagger") lowest = Math.min(lowest, ...marionette.volumes!(foe, w).filter(({ weak, piece }) => weak && piece === undefined).map(({ y }) => y - foe.y));
  });
  expect(lowest).toBeLessThan(1.6);
  expect(lowest).toBeGreaterThan(0.8);
});

test("the fourth spool brings the bar down, and it goes on on all fours", () => {
  const { w, foe } = met();
  for (const spool of ["armL", "legL", "armR"] as const) cut(w, foe, spool);
  steps(w, 0.1);
  expect(foe.own.crawls).toBe(false);
  cut(w, foe, "legR");
  steps(w, 0.1);
  expect(foe.own.phase).toBe(2);
  const attacks = new Set<string>();
  steps(w, 30, () => void (foe.attack && attacks.add(foe.attack), (foe.health = 500)));
  expect(foe.own.crawls).toBe(true);
  expect([...attacks].sort()).toEqual(["flail", "pluck", "pounce"]);
});
