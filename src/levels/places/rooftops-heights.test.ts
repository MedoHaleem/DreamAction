import { expect, test } from "vitest";
import { footing } from "../ground";
import { deal } from "../blows";
import { advance, bring, createWorld } from "../play";
import { type Foe, STAND, STEP, type World } from "../world";
import { rooftops, type RoofsOwn } from "./rooftops";
import { BITES, BULBS, burns, CATWALK, EYES, GARDEN, RIDGE } from "./rooftops-heights";
import { LOFT } from "./rooftops-kit";
import { DOVECOTE, NICHES } from "./rooftops-way";
import { AIRS, WIND } from "./rooftops-wind";

type Roofs = World<RoofsOwn>;
const opened = (part: number): Roofs => createWorld(rooftops, { part, met: true }) as Roofs;
const steps = (w: Roofs, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    advance(w, STAND);
  }
};
const playing = (w: Roofs, beat: string): void => void Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 99999 }] });
const put = (w: Roofs, x: number, y: number, z: number): void => void Object.assign(w.hero, { x, y, z, health: 100, vx: 0, vz: 0, kx: 0, kz: 0 });

test("the wind blows from where the beat says: over the loft it turns round when the champion comes", () => {
  const drift = (part: number, x: number): number => {
    const w = opened(part);
    playing(w, part === 2 ? "wind" : "champion");
    put(w, x, LOFT.y, 58.4);
    steps(w, WIND.every + 0.5, () => void (w.foes = []));
    return w.hero.x - x;
  };
  expect(drift(2, 28)).toBeLessThan(-0.8);
  expect(drift(6, 24)).toBeGreaterThan(0.8);
});

test("every air gives its sign long before it blows, and says so", () => {
  for (const [part, x, y, z, name] of [[4, -13.4, RIDGE.y, 88, "ridge"], [6, 24, LOFT.y, 58.4, "back"]] as const) {
    const w = opened(part);
    playing(w, name === "ridge" ? "cock" : "champion");
    let [sign, blows] = [NaN, NaN];
    steps(w, WIND.every * 2, () => {
      put(w, x, y, z);
      w.foes = [];
      if (Number.isNaN(sign) && w.own.wind.sign > 0.5) sign = w.time;
      if (Number.isNaN(blows) && !Number.isNaN(sign) && w.own.wind.force > 0.5) blows = w.time;
    });
    expect(w.own.wind.place).toBe(name);
    expect(blows - sign, name).toBeGreaterThan(0.6);
  }
  expect(Object.keys(AIRS)).toHaveLength(7);
});

test("in each niche of the dovecote the wind does not find him, and between two of them it does", () => {
  const sheltered = (angle: number): boolean => {
    const w = opened(3);
    for (const id of ["mast", "garden"]) Object.assign(w.beats[id]!, { begun: 0, done: 0, queue: [] });
    const [x, z] = [DOVECOTE.x + Math.sin(angle) * (DOVECOTE.r0 + 0.5), DOVECOTE.z + Math.cos(angle) * (DOVECOTE.r0 + 0.5)];
    const y = footing(w, { x, y: 9, z }, 0)!.y;
    steps(w, 0.5, () => {
      w.foes = [];
      put(w, x, y, z);
    });
    expect(w.own.wind.place).toBe("aloft");
    expect(w.hero.on?.tag).toBe("stair");
    return w.own.wind.sheltered;
  };
  for (const niche of NICHES) expect(sheltered(niche)).toBe(true);
  expect(sheltered((NICHES[1]! + NICHES[2]!) / 2)).toBe(false);
});

test("the third gust lays the aerial down as a bridge", () => {
  const w = opened(2);
  expect(w.off.has("aerial")).toBe(true);
  Object.assign(w.beats.wind!, { begun: 0, done: null, queue: [] });
  steps(w, WIND.every * 4, () => {
    put(w, 26, LOFT.y, 58.4);
    w.foes = [];
  });
  expect(w.beats.wind!.done).not.toBeNull();
  expect(w.off.has("aerial")).toBe(false);
  expect(footing(w, { x: 15.8, y: 3, z: 58.6 }, 1.5)?.floor.tag).toBe("aerial");
});

test("the eyes behind the poster cannot stare while the bulbs are out", () => {
  const w = opened(5);
  playing(w, "poster");
  const eye = bring(w, { who: "eyewall", ...EYES[0], y: CATWALK.y + 0.4, heading: Math.PI, own: { hangs: true } }, "poster");
  let [dark, bright] = [0, 0];
  steps(w, BULBS.every * 2.5, () => {
    put(w, EYES[0].x, CATWALK.y, 107.9);
    Object.assign(w.hero, { yaw: 0, pitch: 0 });
    const { seen } = eye.own as { seen: number };
    if (burns(w.own)) bright = Math.max(bright, seen);
    else if (w.own.heights.bulbs > BULBS.burns + 0.1) dark = Math.max(dark, seen);
  });
  expect(bright).toBeGreaterThan(0);
  expect(dark).toBe(0);
});

/** The champion on the brink of one piece of the loft's rim. */
function onBrink(i: number): { w: Roofs; cock: Foe; stays: (how: string | null) => void } {
  const w = opened(6);
  playing(w, "champion");
  put(w, 22, LOFT.y, 58);
  const { x0, x1, z0, z1 } = BITES[i]!.edges;
  const cock = bring(w, { who: "weathercock", x: 28, z: (z0 + z1) / 2, y: LOFT.y, own: { holds: true } }, "champion");
  return { w, cock, stays: (how) => void Object.assign(cock, { x: how ? (x0 + x1) / 2 : 27, z: (z0 + z1) / 2, y: LOFT.y, mood: "chase", attack: null, t: 0, own: { ...(cock.own as object), how } }) };
}

test("the rim breaks where the champion stopped, but never under it, and he is warned", () => {
  const { w, stays } = onBrink(1);
  let [cracks, breaks] = [NaN, NaN];
  const each = (how: string | null) => () => {
    stays(how);
    put(w, 22, LOFT.y, 58);
    for (const event of w.events) if (event.kind === "own") {
      if (event.what === "crack" && Number.isNaN(cracks)) cracks = w.time;
      if (event.what === "breaks") breaks = w.time;
    }
    w.events.length = 0;
  };
  steps(w, 3, each("brink"));
  expect(cracks).toBeGreaterThan(0);
  expect(w.off.has("loft-2")).toBe(false);
  steps(w, 0.5, each(null));
  expect(breaks - cracks).toBeGreaterThan(1.8);
  expect(w.off.has("loft-2")).toBe(true);
  for (const id of ["loft-1", "loft-3", "loft-4"]) expect(w.off.has(id)).toBe(false);
});

test("the champion feels some two thirds of a shot", () => {
  const { w, cock } = onBrink(0);
  steps(w, 0.1);
  expect(cock.guard).toBe(0.65);
  const before = cock.health;
  deal(w, cock, "shot", { points: 20, weak: true });
  expect(before - cock.health).toBeCloseTo(13, 5);
});

test("the champion's beat ends even if it falls from more than half its health in one go", () => {
  const w = opened(6);
  put(w, 22, LOFT.y, 58);
  for (let i = 0; i < 20 / STEP && !w.foes.some(({ who }) => who === "weathercock"); i++) {
    w.hero.health = 100;
    advance(w, STAND);
  }
  const cock = w.foes.find(({ who }) => who === "weathercock")!;
  deal(w, cock, "shot", { points: 9999, weak: true });
  steps(w, 3, () => (w.hero.health = 100));
  expect(w.beats.champion!.done).not.toBeNull();
});

test("whoever hides where he cannot see it comes back to him, and not nearer than four metres", () => {
  const w = opened(3);
  playing(w, "garden");
  put(w, 9, GARDEN.y, 59.6);
  const jaws = bring(w, { who: "swaddler", x: 9, z: 59.6, y: GARDEN.y - 9 }, "garden");
  let nearest = Infinity;
  for (let i = 0; i < 9 / STEP; i++) {
    put(w, 9, GARDEN.y, 59.6);
    const { y } = jaws;
    if (y < 0) Object.assign(jaws, { x: 9, y: GARDEN.y - 9, z: 59.6, vy: 0, mood: "chase" });
    advance(w, STAND);
    if (y < 0 && jaws.y > 0) nearest = Math.hypot(jaws.x - w.hero.x, jaws.z - w.hero.z);
  }
  expect(nearest).toBeGreaterThan(4);
  expect(nearest).toBeLessThan(6);
});
