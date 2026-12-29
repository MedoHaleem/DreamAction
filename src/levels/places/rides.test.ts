import { expect, test } from "vitest";
import { footing, isSteady } from "../ground";
import { LEVELS } from "../index";
import { advance, createWorld } from "../play";
import { headingTo, type LevelName, type Spot, STAND, STEP, type World } from "../world";
import { BOLTS, LEAP } from "./opera-below";
import { HALTS_AT, TRAIN_RIDES, trainAt } from "./midnight-west-plan";

/** Whatever carries him to a place that he cannot walk to waits for him: whoever steps off again as it sets off is fetched, and gets there after all. */

interface Ride {
  level: LevelName;
  beat: string;
  mover: string;
  /** What has to be done before it sets off with him. */
  ready?: (w: World) => void;
}
const shootAll = (kinds: string) => (w: World): void => void (w.bolts = w.bolts.filter(({ kind }) => kind !== kinds));
const RIDES: readonly Ride[] = [
  { level: "midnight", beat: "b-hand", mover: "hand" },
  { level: "midnight", beat: "b-trap", mover: "trap" },
  { level: "midnight", beat: "b-cloud", mover: "cloud" },
  { level: "midnight", beat: "b-last-string", mover: "bar" },
  { level: "stairwell", beat: "rises", mover: "sand-b" },
  { level: "stairwell", beat: "weights", mover: "lead-0", ready: shootAll("sack") },
  { level: "stairwell", beat: "weights", mover: "lead-1", ready: shootAll("sack") },
  { level: "stairwell", beat: "lift", mover: "lift" },
  { level: "pharmacy", beat: "the last one sinks", mover: "shelf left 6" },
  { level: "opera", beat: "counterweight", mover: "plate" },
  { level: "opera", beat: "candelabra", mover: "barge" },
  { level: "opera", beat: "crown", mover: "crown", ready: (w) => void (w.bolts = w.bolts.filter(({ x, y, z }) => !BOLTS.some((at) => Math.hypot(at.x - x, at.y - y, at.z - z) < 0.3))) },
];

const run = (w: World, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    w.hero.health = 100;
    advance(w, STAND);
  }
};
const put = (w: World, at: Spot): void => {
  const { x, y, z } = at;
  Object.assign(w.hero, { x, y, z, was: { x, y, z }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, on: footing(w, { x, y: y + 0.1, z }, 0.3)?.floor ?? null, fellFrom: y, aired: 0, dodging: null, diving: null, leap: null });
};
/** As if this beat had just begun, with everything before it behind him, and nobody there. Its last player never comes, so it does not end by itself. */
function playing({ level, beat }: Ride): World {
  const plan = LEVELS[level];
  const at = plan.beats.findIndex(({ id }) => id === beat);
  const w = createWorld(plan, { part: plan.beats[at]!.part, skipUpgradeOffer: true }) as World;
  for (const [i, { id }] of plan.beats.entries()) Object.assign(w.beats[id]!, i < at ? { begun: 0, done: 0, queue: [] } : { queue: [] });
  Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 9999 }] });
  for (const id of plan.beats[at]!.first?.adds ?? []) w.off.delete(id);
  w.s = Math.max(w.s, plan.beats[at]!.at ?? w.s);
  return w;
}
/** The nearest firm floor beside a mover from which he can step on to it. */
function beside(w: World, mover: string, { x, y, z }: Spot): Spot {
  for (let r = 1; r < 12; r += 0.2) for (let i = 0; i < 48; i++) {
    const at = { x: x + Math.sin((i * Math.PI) / 24) * r, y, z: z + Math.cos((i * Math.PI) / 24) * r };
    const under = footing(w, at, 0.3);
    if (under && under.floor.mover !== mover && Math.abs(under.y - y) < 0.5 && (under.floor.mover === "spool" || isSteady(w, { ...at, y: under.y }, 0.4))) return { ...at, y: under.y };
  }
  throw new Error(`nothing beside ${mover}`);
}
const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** The middle of a pair of shelves lies between them. */
const middle = (w: World, mover: string): Spot => {
  const { x, y, z } = w.movers[mover]!.now;
  return mover.startsWith("shelf") ? { x: 0.9, y: y + 5, z } : { x, y, z };
};

test.each(RIDES)("$level: $mover comes back for whoever has stepped off", (ride) => {
  const w = playing(ride);
  const { mover, ready } = ride;
  if (mover === "cloud") run(w, 4, () => put(w, beside(w, mover, w.level.rides!.cloud![0]!)));
  const start = { ...middle(w, mover) };
  const side = beside(w, mover, start);
  const setsOff = (): void => {
    for (let i = 0; i < 12 / STEP && gap(middle(w, mover), start) < 0.02; i++) {
      put(w, middle(w, mover));
      run(w, STEP);
      ready?.(w);
    }
    expect(gap(middle(w, mover), start), "it sets off with him").toBeGreaterThan(0.01);
  };
  if (mover === "lead-1") {
    // The first of the two is up, and has brought him here.
    const { leads } = (w.own as { works: { leads: { up: number; hung: boolean }[] } }).works;
    Object.assign(leads[0]!, { up: 1, hung: true });
  }
  setsOff();
  put(w, side);
  run(w, 30, () => gap(w.hero, side) > 0.6 && put(w, side));
  expect(gap(middle(w, mover), start), "it waits where he can step on").toBeLessThan(0.05);
  // And now he stays on it.
  setsOff();
  run(w, 30);
  const [from, to] = [w.level.rides?.[mover]?.[0], w.level.rides?.[mover]?.at(-1)];
  const far = from && to ? gap(from, to) : 5;
  expect(gap(w.hero, start), "it takes him there").toBeGreaterThan(far * 0.8);
});

test("the sand does not lift him into the lintel of the door that he stands in", () => {
  for (const z of [-20.1, -19.8, -19.4, -18.6, -17.4]) {
    const w = playing({ level: "stairwell", beat: "rises", mover: "sand-b" });
    const sand = w.movers["sand-b"]!;
    const low = sand.now.y;
    const { x: midX, z: midZ } = sand.now;
    put(w, { x: 37.5, y: low, z: -18.6 });
    run(w, 1.5, () => (w.foes = []));
    // Back to the door, as far as he gets, and there he stays for a while.
    const walk = (to: { x: number; z: number }, seconds: number): void => {
      for (let i = 0; i < seconds / STEP; i++) {
        const yaw = headingTo(w.hero, to);
        w.foes = [];
        w.hero.health = 100;
        advance(w, { ...STAND, yaw, ahead: Math.hypot(w.hero.x - to.x, w.hero.z - to.z) > 0.1 ? 1 : 0 });
      }
    };
    walk({ x: 39.8, z }, 20);
    walk({ x: midX, z: midZ }, 6);
    expect(Math.hypot(w.hero.x - midX, w.hero.z - midZ), `from ${z}`).toBeLessThan(0.5);
    run(w, 30, () => (w.foes = []));
    expect(w.hero.y).toBeGreaterThan(low + 3.5);
  }
});

test("the wreck cannot be left by its leap before it is up again", () => {
  const ride = RIDES.find(({ mover }) => mover === "crown")!;
  const w = playing(ride);
  const start = middle(w, "crown");
  const side = beside(w, "crown", start);
  run(w, 14, () => ride.ready!(w));
  put(w, start);
  run(w, 14, () => ride.ready!(w));
  expect(w.off.has(LEAP.id)).toBe(false);
  Object.assign(w.beats.crown!, { done: null });
  put(w, side);
  run(w, 1);
  expect(w.off.has(LEAP.id)).toBe(true);
});

test("the toy train stands level with a halt for whoever has stepped off, at whatever moment", () => {
  for (const [i, at] of HALTS_AT.slice(0, -1).entries()) for (const early of [0.9, 0.6, 0.3, 0.1, -1, -2.3, -2.6]) {
    const w = playing({ level: "midnight", beat: "b-train", mover: "train" });
    const train = w.movers.train!;
    while ((w.own as { west: { ride: number | null } }).west.ride === null || (w.own as { west: { ride: number } }).west.ride < at - early) {
      const { x, y, z } = train.now;
      put(w, { x, y, z });
      run(w, STEP);
      w.foes = [];
    }
    const halt = beside(w, "train", trainAt(at));
    put(w, halt);
    run(w, 5, () => (w.foes = []));
    expect(gap(train.now, trainAt(at)), `halt ${i + 1}, ${early} s before it stands there`).toBeLessThan(0.01);
    // Aboard again it goes on to the end.
    run(w, TRAIN_RIDES + 1, () => (w.foes = [], put(w, train.now)));
    expect(gap(train.now, trainAt(TRAIN_RIDES))).toBeLessThan(0.3);
  }
});
