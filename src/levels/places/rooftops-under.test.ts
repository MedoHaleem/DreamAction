import { expect, test } from "vitest";
import { footing } from "../ground";
import { advance, bring, chooseUpgrade, createWorld } from "../play";
import { STAND, STEP, type World } from "../world";
import { rooftops, type RoofsOwn, TIPPING } from "./rooftops";
import { BRAKE, DOORS, HANGING, HOOKED, HUT, JETS, KNOCKS, mainAt, RIDE, SCALES, TURNS, YARD } from "./rooftops-under";
import { HOOK, onHook, path } from "./rooftops-way";

type Roofs = World<RoofsOwn>;
const opened = (part: number): Roofs => createWorld(rooftops, { part, met: true }) as Roofs;
const steps = (w: Roofs, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    advance(w, STAND);
  }
};
const finished = (w: Roofs, ...beats: string[]): void => beats.forEach((id) => Object.assign(w.beats[id]!, { begun: 0, done: 0, queue: [] }));
const playing = (w: Roofs, beat: string): void => void Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 9999 }] });
const put = (w: Roofs, x: number, y: number, z: number): void => void Object.assign(w.hero, { x, y, z, health: 100, vx: 0, vz: 0, kx: 0, kz: 0 });

test("the house turns over only once he stands in its hut: the door shuts, and the other one opens on the hanging side", () => {
  const w = opened(8);
  finished(w, "missing", "breath");
  Object.assign(w.beats["turns-over"]!, { begun: 0, done: null });
  put(w, 43, 3, 146);
  steps(w, 1);
  expect(w.own.under.turns).toBeNull();
  put(w, (HUT.x0 + HUT.x1) / 2, 3, (HUT.z0 + HUT.z1) / 2);
  steps(w, 0.1);
  expect(w.off.has("hut-north")).toBe(false);
  expect(w.off.has("low")).toBe(true);
  steps(w, TURNS.opens + 0.3);
  expect(w.beats["turns-over"]!.done).not.toBeNull();
  expect(w.off.has("low")).toBe(false);
  expect(w.off.has("top")).toBe(true);
  // It shakes him, and hurts him nowhere.
  expect(w.hero.health).toBe(100);
  expect(w.hero.on).not.toBeNull();
});

test("each jet of the main leaves two seconds to pass, and is seen before it hurts", () => {
  const w = opened(8);
  finished(w, "missing", "breath", "turns-over", "pit");
  const { x } = JETS.at[0]!;
  let [free, least, warn] = [0, 0, Infinity];
  steps(w, JETS.every * 3, () => {
    put(w, 51, mainAt(51), 141.4);
    const jet = w.zones.find((zone) => zone.kind === "jet" && Math.abs(zone.x - x) < 0.1);
    if (jet) warn = Math.min(warn, jet.warn);
    free = jet ? 0 : free + STEP;
    least = Math.max(least, free);
  });
  expect(least).toBeGreaterThan(1.9);
  expect(warn).toBeGreaterThan(0.3);
});

test("a hanging house swings under him as he lands, comes to rest, and can always be left", () => {
  const w = opened(9);
  finished(w, "pantry");
  const { x, y, z } = HANGING["house-1"];
  put(w, x, y + 0.1, z);
  let [far, late, open] = [0, 0, 0];
  const began = w.time;
  steps(w, 16, () => {
    const off = Math.hypot(w.movers["house-1"]!.now.x - x, w.movers["house-1"]!.now.z - z);
    far = Math.max(far, off);
    if (w.time - began > 14) late = Math.max(late, off);
    if (!w.off.has("leap-house-2")) open += STEP;
  });
  expect(far).toBeGreaterThan(0.6);
  expect(late).toBeLessThan(0.3);
  expect(open).toBeGreaterThan(8);
  expect(w.hero.on?.mover).toBe("house-1");
});

test("in the last third there are never more than fifty metres from one heart to the next", () => {
  /** Metres along the way to the place on it that is nearest to a gift, and how far that is. */
  const metres = (at: { x: number; y: number; z: number }): { s: number; far: number } => {
    let [s, best] = [0, { s: 0, far: Infinity }];
    path.slice(1).forEach((b, i) => {
      const a = path[i]!;
      const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
      const long = Math.hypot(dx, dy, dz);
      const k = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy + (at.z - a.z) * dz) / (long * long)));
      const far = Math.hypot(at.x - a.x - dx * k, at.y - a.y - dy * k, at.z - a.z - dz * k);
      if (far < best.far) best = { s: s + long * k, far };
      s += long;
    });
    return best;
  };
  const end = metres(path.at(-1)!).s;
  const hearts = rooftops.gifts!.filter(({ what }) => what === "heart").map(metres).sort((a, b) => a.s - b.s);
  const stops = [...hearts.map(({ s }) => s), end];
  const gaps = stops.slice(1).map((s, i) => ({ to: s, long: s - stops[i]! })).filter(({ to }) => to > (end * 2) / 3);
  expect(gaps.length).toBeGreaterThan(4);
  for (const { long } of gaps) expect(long).toBeLessThan(51);
});

test("before the doors walk he has seconds to himself: four knocks at doors, and a fifth where none stands", () => {
  const w = opened(10);
  put(w, 101, -4, 158.4);
  const heard: string[] = [];
  let alone = 0;
  steps(w, 9, () => {
    for (const event of w.events.splice(0)) if (event.kind === "own" && event.what.endsWith("knock")) heard.push(event.what);
    if (w.foes.length === 0) alone += STEP;
  });
  expect(heard).toEqual([...DOORS.map(() => "knock"), "fifth-knock"]);
  expect(alone).toBeGreaterThan(6);
  expect(w.foes.some(({ who, home }) => who === "latchjaw" && Math.hypot(home.x - KNOCKS.fifth.x, home.z - KNOCKS.fifth.z) < 0.5)).toBe(true);
});

test("each sack that falls lifts his pan by five metres, and lets the other one down as far", () => {
  const w = opened(10);
  finished(w, "doors");
  Object.assign(w.beats.scales!, { begun: 0, done: null });
  put(w, SCALES.x, SCALES.low, SCALES.z);
  steps(w, 0.2);
  for (let cut = 1; cut <= 3; cut++) {
    const id = w.own.under.sacks!.find((one) => one !== null)!;
    w.bolts = w.bolts.filter((bolt) => bolt.id !== id);
    steps(w, 6);
    expect(w.movers["pan-a"]!.now.y).toBeCloseTo(SCALES.low + cut * SCALES.each, 1);
    expect(w.movers["pan-a"]!.now.y + w.movers["pan-b"]!.now.y).toBeCloseTo(SCALES.low + SCALES.high, 1);
    expect(w.hero.y).toBeCloseTo(w.movers["pan-a"]!.now.y, 1);
  }
  expect(w.beats.scales!.done).not.toBeNull();
});

test("the brake drops the bricks on whoever stands below, a good while after it was shot", () => {
  const w = opened(11);
  playing(w, "yard");
  put(w, 71, YARD.y, 173);
  steps(w, 0.1);
  const under = bring(w, { who: "wheezer", x: BRAKE.x + 1, z: BRAKE.z, y: YARD.y }, "yard");
  const beside = bring(w, { who: "wheezer", x: BRAKE.x - 6, z: BRAKE.z, y: YARD.y }, "yard");
  const still = (): void => {
    Object.assign(under, { mood: "chase", attack: null, x: BRAKE.x + 1, z: BRAKE.z });
    Object.assign(beside, { mood: "chase", attack: null, x: BRAKE.x - 6, z: BRAKE.z });
    put(w, 71, YARD.y, 173);
  };
  const [a, b] = [under.health, beside.health];
  const { brake } = w.own.under;
  w.bolts = w.bolts.filter(({ id }) => id !== (brake as { bolt: number }).bolt);
  steps(w, BRAKE.warns - 0.15, still);
  expect(under.health).toBe(a);
  expect(w.zones.some(({ kind }) => kind === "bricks")).toBe(true);
  steps(w, 0.4, still);
  expect(a - under.health).toBeGreaterThan(30);
  expect(beside.health).toBe(b);
});

test("the hook takes him along, does not set him down before his fellow passengers are gone, and lays the slab where he makes his stand", () => {
  const w = opened(11);
  finished(w, "yard");
  Object.assign(w.beats.hook!, { begun: 0, done: null });
  playing(w, "overhead");
  const from = onHook(HOOK.from);
  put(w, from.x, HOOKED.y, from.z);
  steps(w, RIDE.waits + RIDE.turns + 6, () => void (w.foes = []));
  expect(w.hero.on?.mover).toBe("hook");
  expect(w.own.under.lowers).toBeNull();
  expect(w.pendingChoices, "no gift is offered in the middle of the fight").toBeNull();
  finished(w, "overhead");
  // The gift of three comes just before he is down; all waits until he has chosen.
  steps(w, RIDE.lowers);
  expect(w.pendingChoices).toHaveLength(3);
  expect(w.foes).toHaveLength(0);
  expect(chooseUpgrade(w, w.pendingChoices![0]!)).toBe(true);
  steps(w, RIDE.lowers - w.own.under.lowers! + 0.5);
  expect(w.flags.has("landed")).toBe(true);
  expect(w.beats.hook!.done).not.toBeNull();
  expect(footing(w, { x: TIPPING.x, y: TIPPING.y + 0.5, z: TIPPING.z }, 1)?.y).toBeCloseTo(TIPPING.y, 1);
  expect(Math.hypot(w.hero.x - TIPPING.x, w.hero.z - TIPPING.z)).toBeLessThan(TIPPING.half);
  expect(w.hero.health).toBe(100);
});
