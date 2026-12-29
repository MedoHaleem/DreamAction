import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { flatGap, moodOf, sees, STAND, STEP } from "../world";
import { type House, opera } from "./opera";
import { BRIDGE, CLOTHS, PLANK, PLATE, plankId, RIM, SCALE, stairAt, TOP, TRUMPETS, TURRET } from "./opera-above";
import { BARGES, BOLTS, CLAPS, LEAP, PIVOTS, QUARTERS, RISE, STALLS, SWEEPS } from "./opera-below";
import { glassTurns } from "./opera-below-play";
import { BEAM, LOADS, SHIP, STACKS, WAVES } from "./opera-beyond";
import { ARIA, beamAt, CHAMPION, crestsAt, playBeyond } from "./opera-beyond-play";
import { round, S } from "./opera-plan";

/** What the rooms of the three detours do. */

type Opera = ReturnType<typeof createWorld> & { own: House };
const steps = (w: Opera, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) advance(w, STAND);
};
/** As if this number had just begun, with everything before it behind him. Its last player never comes, so it does not end by itself. */
function playing(beat: string, at: { x: number; y: number; z: number }, s: number): Opera {
  const w = createWorld(opera, { part: opera.beats.find(({ id }) => id === beat)!.part }) as Opera;
  for (const { id } of opera.beats) {
    if (id === beat) break;
    Object.assign(w.beats[id]!, { begun: 0, done: 0, queue: [] });
  }
  Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "drum", x: 0, z: 0, after: 9999 }] });
  Object.assign(w.hero, at);
  w.s = s;
  return w;
}
const shoot = (w: Opera, bolt: number): void => void w.bolts.splice(w.bolts.findIndex(({ id }) => id === bolt), 1);

test("on every third tick each mirror turns by a quarter, so that there is always a way through both rows", () => {
  const w = playing("quarter-turns", { x: -64, y: 3, z: 270 }, S.mirrors + 5);
  const open = (id: string): boolean => Math.abs(Math.sin(w.movers[id]!.now.turn)) > 0.99;
  const before = PIVOTS.map(({ id }) => open(id));
  for (const z of [275, 265]) expect(PIVOTS.some((one, i) => one.z === z && before[i])).toBe(true);
  steps(w, QUARTERS.every + QUARTERS.takes + 0.2);
  expect(PIVOTS.map(({ id }) => open(id))).toEqual(before.map((was) => !was));
  for (const z of [275, 265]) expect(PIVOTS.some((one) => one.z === z && open(one.id))).toBe(true);
});

test("a mirror that turns takes whoever leans on it off his feet, him and them", () => {
  const { x, z, open } = PIVOTS[4]!;
  expect(open).toBe(false);
  const w = playing("on-three", { x: x + 1.2, y: 3, z: z + 0.5 }, S.mirrors + 10);
  const foe = bring(w, { who: "drum", x: x - 1.1, y: 3, z: z - 0.7 }, "on-three");
  moodOf(foe, "stagger");
  const [his, its] = [w.hero.health, foe.health];
  w.own.below.ticks = QUARTERS.every - STEP;
  for (let i = 0; i < 12; i++) advance(w, STAND);
  expect(w.hero.health).toBe(his - QUARTERS.damage);
  expect(foe.health).toBe(its - QUARTERS.points);
});

test("the Lustre never stays behind the glass: it climbs over it into his aisle within a few seconds", () => {
  const w = playing("on-three", { x: -56, y: 3, z: 262 }, S.mirrors + 18);
  const lustre = bring(w, { who: "lustre", x: -56, y: 3, z: 278 }, "on-three");
  moodOf(lustre, "chase");
  let [hidden, longest, seen] = [0, 0, 0];
  for (let i = 0; i < 20 / STEP; i++) {
    w.hero.health = 100;
    advance(w, STAND);
    hidden = sees(w, lustre, w.hero) ? 0 : hidden + STEP;
    longest = Math.max(longest, hidden);
    if (!hidden) seen += STEP;
  }
  expect(longest).toBeLessThan(6);
  expect(seen).toBeGreaterThan(10);
  expect(Math.abs(lustre.z - w.hero.z)).toBeLessThan(6);
});

test("once the players are gone the mirrors stop with a way through the row before him", () => {
  const w = playing("on-three", { x: -56, y: 3, z: 280 }, S.mirrors + 2);
  steps(w, QUARTERS.every + QUARTERS.takes + 0.2);
  Object.assign(w.beats["on-three"]!, { done: w.time, queue: [] });
  steps(w, 2 * QUARTERS.every + QUARTERS.takes + 0.2);
  expect(glassTurns(w as Parameters<typeof glassTurns>[0])).toBe(false);
  const open = PIVOTS.filter(({ id, z }) => z === 275 && Math.abs(Math.sin(w.movers[id]!.now.turn)) > 0.99);
  expect(open.length).toBeGreaterThan(0);
});

test("the barge leaves with him alone, and there is a dry half of its deck beside every red candelabrum", () => {
  const { from, to, seconds, hd } = BARGES.barge;
  const w = playing("candelabra", { ...from, x: from.x - 9 }, S.dock + 1);
  steps(w, 1);
  expect(w.movers.barge!.now.x).toBe(from.x);
  Object.assign(w.hero, from);
  const struck = new Set<number>();
  for (let i = 0; i < (seconds + 0.5) / STEP; i++) {
    // He changes sides as soon as one bows.
    const zone = w.zones.find(({ kind }) => kind === "sweep");
    if (zone) w.hero.z = from.z - Math.sign(zone.z - from.z) * hd * 0.5;
    if (zone) struck.add(zone.id);
    advance(w, STAND);
  }
  expect(struck.size).toBe(SWEEPS.length);
  expect(w.hero.health).toBe(100);
  expect(w.hero.x).toBeCloseTo(to.x, 0);
  expect(w.beats.candelabra!.done).not.toBeNull();
});

test("the ferry waits for its chain, and a lock hurts only when its knot was left", () => {
  const { from, to, seconds } = BARGES.ferry;
  for (const shoots of [true, false]) {
    const w = playing("locks", from, S.ferry + 1);
    steps(w, 1);
    expect(w.movers.ferry!.now.z).toBe(from.z);
    shoot(w, (w.own.below.winch[0] as { bolt: number }).bolt);
    for (let i = 0; i < (seconds + 0.5) / STEP; i++) {
      const lit = w.own.below.locks.find((lock) => lock && "bolt" in lock) as { bolt: number } | undefined;
      if (lit && shoots) shoot(w, lit.bolt);
      advance(w, STAND);
    }
    expect(w.movers.ferry!.now.z).toBeCloseTo(to.z, 3);
    expect(w.hero.health === 100, String(shoots)).toBe(shoots);
  }
});

test("the wave of hands strikes him and the players, and a step through it is enough", () => {
  const w = playing("applause", { x: -9, y: STALLS, z: 312 }, S.stalls + 3);
  const foe = bring(w, { who: "drum", x: -14, y: STALLS, z: 311 }, "applause");
  moodOf(foe, "stagger");
  const before = foe.health;
  w.own.below.claps = 0;
  steps(w, CLAPS.warn + 0.3);
  expect(w.hero.health).toBe(100);
  steps(w, 1);
  expect(w.hero.health).toBe(100 - CLAPS.damage);
  expect(foe.health).toBe(before - CLAPS.points);
});

test("free of its four bolts the wreck rises with him, and then he can leap", () => {
  const w = playing("crown", { x: RISE.x - 1, y: RISE.low, z: RISE.z }, S.crown);
  steps(w, 1);
  const bolts = w.own.below.bolts.map((bolt) => (bolt as { bolt: number }).bolt);
  expect(bolts).toHaveLength(BOLTS.length);
  bolts.slice(1).forEach((bolt) => shoot(w, bolt));
  steps(w, 1);
  expect(w.own.below.rises).toBeNull();
  shoot(w, bolts[0]!);
  steps(w, RISE.seconds + 0.5);
  expect(w.hero.y).toBeCloseTo(RISE.high, 1);
  expect(w.off.has(LEAP.id)).toBe(false);
});

test("a stack runs over whoever stands in its alley, once its brake is shot", () => {
  const w = playing("staves", { x: -10.8, y: 0, z: 454 }, S.library + 12);
  const { id, x, to, z, points, seconds } = STACKS[0]!;
  const foe = bring(w, { who: "drum", x: 0, y: 0, z }, "staves");
  moodOf(foe, "stagger");
  foe.guard = 1;
  const before = foe.health;
  steps(w, 0.1);
  shoot(w, (w.own.beyond.brakes[0] as { bolt: number }).bolt);
  for (let i = 0; i < (seconds + 0.2) / STEP; i++) {
    moodOf(foe, "stagger");
    advance(w, STAND);
  }
  expect(Math.sign(to - x)).toBe(-1);
  expect(w.movers[id]!.now.x).toBeCloseTo(to, 3);
  expect(foe.health).toBe(Math.max(0, before - points));
});

test("between two rows of waves there is room to stand, and between two crests room to pass", () => {
  for (const [i, { z, r, apart, speed }] of WAVES.entries()) {
    const next = WAVES[i + 1];
    if (next && Math.abs(next.z - z) < 6) expect(Math.abs(next.z - z) - r - next.r).toBeGreaterThan(1.4);
    // As long as he needs to step over a row, a gap between two crests stays wide enough.
    expect((apart - 2 * (r + 0.32)) / speed).toBeGreaterThan((2 * (r + 0.32)) / 4.8);
    for (let t = 0; t < 12; t += 0.25) expect(crestsAt(i, t)).toHaveLength(2);
  }
});

test("the deck tips from end to end under him, and he slides", () => {
  const w = playing("shipwreck", { x: -48, y: SHIP.y, z: SHIP.z }, S.ship + 3);
  bring(w, { who: "metronome", x: -52, y: SHIP.y, z: SHIP.z + 5 }, "shipwreck");
  const heights = new Set<number>();
  for (let i = 0; i < SHIP.period / STEP; i++) {
    w.hero.health = 100;
    advance(w, STAND);
    heights.add(Math.round(w.own.beyond.deck.y * 10));
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThanOrEqual(7);
  expect(createWorld(opera).floors.find(({ tag }) => tag === "ship")!.y, "another night has a deck of its own").toBe(SHIP.y);
});

test("the listener is stronger than its kind, and a weight whose knot lights up above it strikes it hard", () => {
  const w = playing("listener", { x: -14.8, y: 0, z: 377 }, S.store + 5);
  const load = LOADS[0]!;
  const horn = bring(w, { who: "earhorn", x: load.x, y: 1, z: load.z }, "listener");
  const hold = (): void => void Object.assign(horn, { x: load.x, z: load.z });
  moodOf(horn, "chase");
  hold();
  steps(w, 0.1);
  expect(horn.guard).toBe(CHAMPION);
  expect(1 / CHAMPION).toBeLessThanOrEqual(1.6);
  const before = horn.health;
  shoot(w, w.own.beyond.loads[0]!.bolt!);
  for (let i = 0; i < 1.2 / STEP; i++) {
    hold();
    advance(w, STAND);
  }
  expect(horn.health).toBe(before - load.points);
});

test("only in the beam do players feel a shot fully", () => {
  const w = playing("limelight", { x: 0, y: 9, z: 418 }, S.overhead + 10);
  const [near, far] = [0, 1].map(() => bring(w, { who: "warder", x: 0, y: 9, z: 405 }, "limelight"));
  for (const foe of [near!, far!]) moodOf(foe, "rest");
  Object.assign(near!, beamAt(w.dream));
  advance(w, STAND);
  expect([near!.guard, far!.guard]).toEqual([1, BEAM.beside]);
});

test("a rib keeps the breath of a trumpet off, and whoever flies is blown away", () => {
  const deg = TRUMPETS[1];
  const w = playing("trumpets", round(RIM, 21, 176 + 1.4, TOP), S.dome + 45);
  const horn = bring(w, { who: "horn", ...round(RIM, 22, deg, TOP + 1.8) }, "trumpets");
  moodOf(horn, "stagger");
  const before = horn.health;
  w.own.above.wait = 0;
  w.own.above.blows = 1;
  Object.assign(w.hero, round(RIM, 21, deg + 1, TOP));
  steps(w, 1.6);
  expect(horn.health).toBeLessThan(before);
  expect(w.hero.health).toBeLessThan(100);
});

test("one of the backcloths is always up and one always down", () => {
  const w = playing("scene-change", { x: -22, y: TOP, z: 330.6 }, S.flies + 6);
  const down = (): boolean[] => CLOTHS.map(({ id }) => !w.off.has(id));
  const first = down();
  expect(first).toContain(true);
  expect(first).toContain(false);
  steps(w, 5.2);
  expect(down()).toEqual(first.map((was) => !was));
});

test("planks tip away behind him as long as the Lustre hangs there, and are whole again for whoever has to begin anew", () => {
  const w = playing("ropes", { x: BRIDGE.planks[0], y: TOP, z: BRIDGE.z }, S.bridge + 3);
  const lustre = bring(w, { who: "lustre", x: 4, y: TOP + 2.5, z: BRIDGE.z }, "ropes");
  steps(w, 0.2);
  Object.assign(w.hero, { x: BRIDGE.planks[1] });
  steps(w, PLANK.holds + 0.2);
  expect(w.off.has(plankId(0))).toBe(true);
  expect(w.off.has(plankId(1))).toBe(false);
  // Its crystal has struck the rope of the plank he stands on.
  expect(lustre.own.cuts).toMatchObject({ x: BRIDGE.planks[1] });
  lustre.own.cuts = null;
  steps(w, 0.1);
  expect(w.off.has(plankId(1))).toBe(true);
  Object.assign(w.hero, { x: -18, y: TOP, z: 340, vy: 0, on: null });
  steps(w, 0.1);
  for (const i of [0, 1]) expect(w.off.has(plankId(i))).toBe(false);
});

test("the counterweight takes him down to the wings", () => {
  const w = playing("counterweight", { x: PLATE.x, y: TOP, z: PLATE.z }, S.weight);
  steps(w, PLATE.seconds + 0.5);
  expect(w.hero.y).toBeCloseTo(PLATE.foot, 1);
  expect(w.beats.counterweight!.done).not.toBeNull();
});

test("whoever is pushed through the curtain of his own number comes back", () => {
  const w = playing("loose-leaves", { x: -9.6, y: -3.5, z: 323 }, S.pit0 + 1);
  w.off.delete("silk-loose-leaves");
  const foe = bring(w, { who: "harp", x: -9.6, y: -3, z: 319 }, "loose-leaves");
  advance(w, STAND);
  expect(foe.z).toBeGreaterThan(320.1);
  expect(flatGap(foe, w.hero)).toBeLessThan(4);
});

test("from every mark in the pit the musicians can come to him: nothing of the canal below stands up through its floor", () => {
  for (const { who, x, z } of [...opera.beats.find(({ id }) => id === "loose-leaves")!.comes!]) {
    const w = playing("loose-leaves", { x: -9.6, y: -3.5, z: 322.5 }, S.pit0 + 1);
    const foe = bring(w, { who, x, y: -3.5, z }, "loose-leaves");
    let near = Infinity;
    for (let i = 0; i < 10 / STEP; i++) {
      w.hero.health = 100;
      advance(w, STAND);
      near = Math.min(near, flatGap(foe, w.hero));
    }
    expect(near, `${who} from ${x}`).toBeLessThan(5.6);
  }
});

test("the golden stair sings a note for every step of the way and swallows the last one", () => {
  const w = playing("encore", { x: 13.5, y: 5.2, z: 374 }, ARIA.from);
  const heard: string[] = [];
  for (let i = 0; i <= ARIA.notes * 4; i++) {
    // Only the way that he has come counts, however he got there.
    w.s = ARIA.from + (i * ARIA.each) / 4;
    w.events.length = 0;
    playBeyond(w as Parameters<typeof playBeyond>[0], STEP);
    for (const event of w.events) if (event.kind === "own" && /note$/.test(event.what)) heard.push(event.what);
  }
  expect(heard).toEqual([...Array.from({ length: ARIA.notes - 1 }, () => "note"), "no-note"]);
});

test("before the way out of the organ all its mouths sing one chord, and between two of them he is safe", () => {
  const mouths = (w: Opera): number => w.zones.filter(({ kind }) => kind === "scale").length;
  const { degs } = SCALE;
  const chord = (deg: number): { most: number; health: number } => {
    const w = playing("all-stops", round(TURRET, 7, deg, stairAt(deg)), S.turret + 34);
    let most = 0;
    for (let i = 0; i < 4.4 / STEP; i++) {
      advance(w, STAND);
      most = Math.max(most, mouths(w));
    }
    return { most, health: w.hero.health };
  };
  expect(chord(degs[4]!).most).toBe(degs.length);
  expect(chord(degs[4]!).health).toBeLessThan(100);
  expect(chord(degs[4]! + 14).health).toBe(100);
});

test("nobody walks in under the deck of the ship or under its gangways, from whatever side he comes", () => {
  for (const end of [-1, 1]) for (const side of [-1, 1]) for (const out of [1.75, 1.2]) {
    // Beside the high end of the gangway, walking at it; and right before the deck, walking at that.
    const w = playing("shipwreck", { x: SHIP.x + side * out, y: 0, z: SHIP.z + end * (SHIP.hd + (out > 1.5 ? 0.6 : 2.4)) }, S.ship + 6);
    w.own.beyond.tilt = end;
    for (let i = 0; i < 1.5 / STEP; i++) {
      // That end as high as it goes.
      w.own.beyond.tips = SHIP.period * (end > 0 ? 0.25 : 0.75);
      advance(w, { ...STAND, yaw: out > 1.5 ? (-side * Math.PI) / 2 : end > 0 ? Math.PI : 0, ahead: 1 });
      const under = w.hero.y < 0.3 && Math.abs(w.hero.x - SHIP.x) < 1.4 && Math.abs(w.hero.z - SHIP.z) < SHIP.hd + 1;
      expect(under, `${end} ${side} ${out}`).toBe(false);
    }
  }
});

test("whoever goes on up to the stalls is followed there: nobody stays behind on the landing", () => {
  const w = playing("undertow", { x: -9, y: STALLS, z: 311 }, S.stalls + 2);
  const foe = bring(w, { who: "wellwalker", x: -5.1, y: -9, z: 306 }, "undertow");
  moodOf(foe, "chase");
  for (let i = 0; i < 8 / STEP && foe.y < -5; i++) advance(w, STAND);
  expect(foe.y).toBeGreaterThan(-5);
  expect(foe.on).not.toBeNull();
  expect(flatGap(foe, w.hero)).toBeGreaterThan(3);
});
