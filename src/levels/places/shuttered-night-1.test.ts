import { expect, test } from "vitest";
import { BREATH, breathOf } from "../breath";
import { footing } from "../ground";
import { advance, bring, createWorld } from "../play";
import { flatGap, pathAt, STAND, STEP, type World } from "../world";
import { shuttered } from "./shuttered";
import { ATTIC, BALE, BEAMS, ROPES } from "./shuttered-attic";
import { MANGLE, STEAM } from "./shuttered-laundry";
import { EIGHTH, SLAM, SLAMS } from "./shuttered-letting";
import { baleAt, STILL } from "./shuttered-night-1-rules";
import { furniture } from "./shuttered-furniture";
import { LONG, S, Y } from "./shuttered-plan";
import type { House } from "./shuttered-rules";

/** What the first night adds to the rules of the house. */

type Shut = World<House>;
/** Stands him somewhere, with that beat begun, all before it done and nobody there. */
function during(beat: string, spot: { x: number; y: number; z: number }): Shut {
  const list = shuttered.beats;
  const i = list.findIndex(({ id }) => id === beat);
  const w = createWorld(shuttered, { part: list[i]!.part, skipUpgradeOffer: true, met: true });
  for (const { id, first, then } of list.slice(0, i)) {
    Object.assign(w.beats[id]!, { begun: 0, done: 0 });
    for (const change of [first, then]) {
      for (const one of change?.adds ?? []) w.off.delete(one);
      for (const one of change?.removes ?? []) w.off.add(one);
    }
  }
  Object.assign(w.beats[beat]!, { begun: 0, queue: [] });
  Object.assign(w.hero, spot, { was: { ...spot }, health: 100 });
  w.hero.on = footing(w, w.hero, 1)?.floor ?? null;
  w.s = list[i]!.at! + 0.5;
  return w;
}
const run = (w: Shut, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    advance(w, { ...STAND, yaw: w.hero.yaw });
    each?.();
  }
};
/** Waits for a moment of the breath. */
const until = (w: Shut, t: number): void => void (w.dream = Math.ceil(w.dream / BREATH.every) * BREATH.every + t);

test("both visits to the cloister, the gallery and the pantry are told apart by metres", () => {
  for (const [first, again] of [[S.rope, S.coats + 14], [S.chute - 8, S.table + 12]] as const) {
    expect(flatGap(pathAt(shuttered, first), pathAt(shuttered, again))).toBeLessThan(14);
    expect(again - first).toBeGreaterThan(200);
  }
});
test("the bale crosses the beam and leaves it free for long enough to pass", () => {
  let free = 0;
  for (let t = 0; t < BREATH.every; t += STEP) if (Math.abs(baleAt(t) - BALE.z) > BALE.r + 0.35) free += STEP;
  expect(free).toBeGreaterThan(5);
  // Past it he needs this long, and the nearest gap is longer.
  expect((BEAMS.to - BEAMS.from) / 4.8).toBeLessThan(2.4);
  expect(Math.max(baleAt(4.5), BEAMS.z1)).toBeGreaterThan(BEAMS.z1 + 1);
});
test("a rope is a target only while the house holds its breath, and each cut calls more", () => {
  const w = during("counterweight", { x: 24, y: ATTIC, z: 9 });
  w.beats["counterweight"]!.queue = shuttered.beats.find(({ id }) => id === "counterweight")!.comes!.filter(({ after }) => after === Infinity).map((one) => ({ ...one }));
  const hanging = (): number => w.bolts.filter(({ kind }) => kind === "house-rope").length;
  until(w, 1);
  run(w, 0.5);
  expect(hanging()).toBe(0);
  until(w, STILL.from + 0.1);
  run(w, 0.1);
  expect(hanging()).toBe(ROPES.length);
  w.bolts.splice(w.bolts.findIndex(({ kind }) => kind === "house-rope"), 1);
  run(w, 2);
  expect(w.own.one.ropes.filter(({ gone }) => gone !== null)).toHaveLength(1);
  expect(hanging()).toBe(0);
  expect(w.foes.filter(({ beat }) => beat === "counterweight")).toHaveLength(1);
  expect(w.beats["counterweight"]!.queue).toHaveLength(5);
});
test("the mangle takes in whoever stands on the carpet, him and them, and only on the inhale", () => {
  const w = during("the-mangle", { x: 3, y: Y.paper, z: 9 });
  until(w, BREATH.inhale + 0.05);
  // Its beat has nobody in it, but the carpet runs all the same.
  run(w, 3.8);
  expect(w.lostHealth).toBe(0);
  expect(w.hero.z).toBeCloseTo(9, 0);
  run(w, 4);
  expect(w.lostHealth).toBe(MANGLE.damage);
  const other = during("the-mangle", { x: 14, y: Y.paper, z: 12 });
  const foe = bring(other, { who: "latchjaw", x: 3, y: Y.paper, z: 5.9 }, "the-mangle");
  foe.mood = "chase";
  const whole = foe.health;
  until(other, 0.1);
  run(other, 0.8);
  expect(whole - foe.health).toBeGreaterThan(MANGLE.them / 2);
});
test("steam from an opened cock scalds him, and the four together put the fire out", () => {
  const w = during("boiler-cocks", { x: -3.5, y: Y.paper, z: -5 });
  run(w, 0.1);
  expect(w.bolts.filter(({ kind }) => kind === "steam-cock")).toHaveLength(4);
  w.bolts = w.bolts.filter(({ kind }) => kind !== "steam-cock");
  run(w, STEAM.warns - 0.2);
  expect(w.lostHealth).toBe(0);
  run(w, 1.2);
  expect(w.lostHealth).toBeGreaterThanOrEqual(STEAM.damage);
  expect(w.flags.has("fire-out")).toBe(true);
});
test("three doors slam with every breath, and warn for longer than a second", () => {
  const w = during("let-in", { x: 53.5, y: Y.paper, z: 22 });
  bring(w, { who: "warder", x: 60.5, y: Y.paper, z: 30 }, "let-in").mood = "held";
  until(w, 1);
  let warned = 0;
  run(w, 5, () => void (warned = Math.max(warned, w.zones.filter(({ kind, t, warn }) => kind === "house-slam" && t < warn).length)));
  expect(warned).toBe(3);
  expect(SLAM.warns).toBeGreaterThanOrEqual(1);
  expect(SLAMS).toHaveLength(7);
  expect(breathOf(w)).toBeGreaterThan(5);
});
test("the eighth door falls to the house itself once nobody else is left", () => {
  const w = during("let-in", { x: 53.5, y: Y.paper, z: 22 });
  bring(w, { who: "doorway", ...EIGHTH, own: { stays: true, waits: true, brings: 0 } }, "let-in");
  run(w, 6 * BREATH.every);
  expect(w.foes).toHaveLength(0);
  expect(w.beats["let-in"]!.done).not.toBeNull();
});
test("whoever runs back round a corner is found again on the way", () => {
  const w = during("the-mangle", { x: 33, y: Y.paper, z: 27 });
  w.s = S.mangle - 2;
  bring(w, { who: "warder", x: 3, y: Y.paper, z: 12 }, "the-mangle").mood = "held";
  run(w, 1);
  expect(w.s).toBeLessThan(S.sheets);
});
test("nothing that stands in the rooms stands in the way", () => {
  for (let s = 0; s < LONG; s += 0.4) {
    const on = pathAt(shuttered, s);
    for (const piece of furniture) {
      if (Math.abs(piece.low - on.y) > 1.5) continue;
      const [c, k] = [Math.cos(piece.shape === "box" ? (piece.turn ?? 0) : 0), Math.sin(piece.shape === "box" ? (piece.turn ?? 0) : 0)];
      const [dx, dz] = [on.x - piece.x, on.z - piece.z];
      const gap = piece.shape === "post" ? Math.hypot(dx, dz) - piece.r : Math.hypot(Math.max(0, Math.abs(dx * c - dz * k) - piece.hw), Math.max(0, Math.abs(dx * k + dz * c) - piece.hd));
      expect(gap, `${piece.tag} at ${piece.x}, ${piece.z}, metre ${s.toFixed(0)}`).toBeGreaterThan(0.6);
    }
  }
});
