import { HERO } from "../../arena/banisher";
import { SOOTLING } from "../foes/sootling";
import { chance, clamp, type Floor, layZone, passes, type Spot, type Wall } from "../world";
import { across, amber, batterIn, door, DOORWAY, floor, own, roof, running, sideDoor, type Train, wall } from "./train-kit";
import { DECK, FIRE_DOOR, FRONT, HOLES, LAST, LEANS, SALOON, TWIN, WHEELS } from "./train-line";
import { pushedBy, slides } from "./train-twin";
import { CEILING, HALF, ROOF } from "./train-plan";

/** The front half of the dark train, on fire: the smoking saloon, the crane's deck, the leaning car and the last deck. */

const X = TWIN.x;
const is = { id: "front" } as const;
const { saloon, deck, leaning, last, house } = FRONT;
const STAIRS = LAST.stairs;
const [holeFrom, holeTo] = HOLES.x;
/** The low half of the leaning car's roof, along the train: roof, hole, roof … */
const EDGES = [leaning[0], ...[...HOLES.z].reverse().flatMap((z) => [z - HOLES.half, z + HOLES.half]), leaning[1]];
const roofs = Array.from({ length: EDGES.length / 2 }, (_, i): [number, number] => [EDGES[i * 2]!, EDGES[i * 2 + 1]!]);
const [holeX, holeHalf] = [(holeFrom + holeTo) / 2, (holeTo - holeFrom) / 2];
const ceiling = (x: number, hw: number, z0: number, z1: number, low = CEILING): Wall => wall(x, (z0 + z1) / 2, hw, (z1 - z0) / 2, low + 0.1, { ...is, low, tag: "ceiling" });

export const FIRE_FLOORS: readonly Floor[] = [
  floor(X, ...saloon, HALF, { ...is, tag: "saloon" }), floor(X, saloon[1], deck[0], DOORWAY, { ...is, tag: "gangway" }), floor(X, ...deck, HALF, { ...is, tag: "deck" }), floor(X, deck[1], leaning[0], DOORWAY, { ...is, tag: "gangway" }),
  // It rises towards +x: a floor's own +z is turned that way.
  { shape: "box", x: X, z: (leaning[0] + leaning[1]) / 2, hw: (leaning[1] - leaning[0]) / 2, hd: HALF, turn: Math.PI / 2, y: -LEANS.low, rise: LEANS.low * 2, ...is, tag: "leaning" },
  floor(X, ...last, HALF, { ...is, tag: "deck" }), floor(STAIRS.x, ...STAIRS.z, STAIRS.half, { ...is, y: ROOF, rise: -ROOF, tag: "stairs" }),
  // Its roof, with holes (`train-crane.ts`).
  floor((holeTo + X + HALF) / 2, ...leaning, (X + HALF - holeTo) / 2, { ...is, y: ROOF, tag: "burnt roof" }), ...roofs.map(([a, b]) => floor(holeX, a, b, holeHalf, { ...is, y: ROOF, tag: "burnt roof" })),
  floor(X, ...house, 3.6, { ...is, y: ROOF, tag: "engine house" }),
];
export const FIRE_WALLS: readonly Wall[] = [
  // The smoking saloon: a side door, chairs, and small tables.
  wall(X - HALF - 0.1, (saloon[0] + saloon[1]) / 2, 0.1, (saloon[1] - saloon[0]) / 2, CEILING, is), ...sideDoor(X + HALF + 0.1, saloon, FIRE_DOOR, is), roof(saloon, is, X), wall(X, saloon[0], HALF, 0.1, CEILING, is), ...across(saloon[1], is, X), door("saloon door", saloon[1], {}, X),
  ...SALOON.chairs.map(([x, z]) => wall(x, z, 0.5, 0.5, 1.05, { ...is, tag: "armchair" })), ...SALOON.tables.map(([x, z]): Wall => ({ shape: "post", x, z, r: 0.45, low: 0, high: 0.75, ...is, tag: "table" })),
  // The deck of the crane: crates, and the engine house, with a passage through it.
  ...DECK.crates.map(([x, z]) => wall(x, z, 0.6, 0.6, 1.2, { ...is, tag: "crate" })), ...[-1, 1].map((s) => wall(X + s * 2.85, (house[0] + deck[1]) / 2, 1.25, (deck[1] - house[0]) / 2, ROOF - 0.1, { ...is, tag: "engine house" })),
  wall(X, (house[0] + deck[1]) / 2, 1.6, (deck[1] - house[0]) / 2, ROOF - 0.1, { ...is, low: 2.7, tag: "ceiling" }),
  // The leaning car.
  ...[-1, 1].map((s) => wall(X + s * (HALF + 0.1), (leaning[0] + leaning[1]) / 2, 0.1, (leaning[1] - leaning[0]) / 2, s > 0 ? CEILING : 0.5, { ...is, low: -1, tag: s > 0 ? "side" : "sill" })),
  ...across(leaning[0], is, X), ...across(leaning[1], is, X), door("deck door", leaning[0], {}, X), door("leaning door", leaning[1], {}, X),
  ceiling((holeTo + X + HALF + 0.2) / 2, (X + HALF + 0.2 - holeTo) / 2, ...leaning), ...roofs.map(([a, b]) => ceiling(holeX, holeHalf, a, b)), ...HOLES.z.map((z) => ceiling(holeX, holeHalf, z - HOLES.half, z + HOLES.half, ROOF - HOLES.deep - 0.35)),
  ...LEANS.tables.map(([x, z]) => wall(x, z, 0.45, 0.7, x > X ? 1.3 : 0.4, { ...is, low: -1, tag: "fixed table" })),
  ...LEANS.lanes.map((_, i) => wall(0, 0, LEANS.hw, LEANS.hd, 0.9, { ...is, see: true, mover: `cask ${i}`, tag: "cask" })),
  // Under the stair to its roof.
  wall(STAIRS.x, 244.6, STAIRS.half, 1.6, 1.4, { ...is, tag: "stair foot" }),
];

// ---------- The smoking saloon ----------

/** Smoke drifts through the saloon. Whoever coughs fire in it sets it alight (`sootling.ts`), and after a while more comes up. */
export function smoke(w: Train, dt: number): void {
  const { own: o } = w;
  if (running(w, "saloon") === null) {
    if (o.smoke.length) w.zones = w.zones.filter(({ id }) => !o.smoke.some((one) => one.id === id));
    o.smoke = [];
    return;
  }
  if (!o.smoke.length) o.smoke = [{ id: -1, back: 0 }, { id: -1, back: 1.5 }];
  const { r, back } = SALOON.smoke;
  o.smoke.forEach((one, i) => {
    const zone = w.zones.find(({ id }) => id === one.id);
    const [x, z] = [X + (i ? -1.6 : 1.4) + 1.2 * Math.sin(w.dream * 0.31 + i * 2), 187.5 + (i ? 4.6 : -1.5) + 4 * Math.sin(w.dream * 0.23 + i * 1.7)];
    if (zone) return void Object.assign(zone, { x, z, t: Math.min(zone.t, 1) });
    if (one.id >= 0) [one.id, one.back] = [-1, back];
    if ((one.back -= dt) > 0) return;
    one.id = layZone(w, null, { x, y: 0, z }, { kind: SOOTLING.soot.kind, r, warn: 0, lasts: 1e6, damage: 0 }).id;
  });
}

// ---------- Under the hook ----------

export const pinOf = (x: number, y: number): Spot => ({ x: X + x, y: y + 1.75, z: WHEELS.z });
/** A pair of wheels swings on the hook. Shoot the pin, and they fall. */
export function wheels(w: Train, dt: number): void {
  const { wheels: o } = w.own;
  const { y: high, wide, swings, falls, lies, hoists, damage, hits, r, z, health } = WHEELS;
  const on = running(w, "underhook") !== null;
  if (o.since === null) {
    o.x = wide * Math.sin(w.dream * swings);
    o.y = high;
    if (amber(w, "pin", on ? pinOf(o.x, o.y) : null, dt, { health })) {
      o.since = 0;
      own(w, "pin breaks", pinOf(o.x, o.y), 1.4);
      layZone(w, null, { x: X + o.x, y: 0, z }, { kind: "wheels", warn: falls, lasts: 0.12, damage, r, push: 6, tall: 1.6 });
    }
    return;
  }
  const was = o.since;
  o.since += dt;
  if (o.since < falls) o.y = high * (1 - (o.since / falls) ** 2);
  else if (o.since < falls + lies) o.y = 0;
  else o.y = high * clamp((o.since - falls - lies) / hoists, 0, 1);
  if (passes(was, dt, falls)) {
    own(w, "wheels land", { x: X + o.x, y: 0, z }, 1.6);
    batterIn(w, { x: X + o.x, z, hw: r - 0.2, hd: r - 0.2, low: 0, high: 2.6 }, hits, [0, 0, 1]);
  }
  if (o.since > falls + lies + hoists) o.since = null;
}

// ---------- The leaning car ----------

export const leanAt = (x: number): number => ((x - X) / HALF) * LEANS.low;
/** Everything that is loose rolls down to the low side, in one lane after another; and he slides a little himself. */
export function rolls(w: Train, dt: number): void {
  const { casks: o } = w.own;
  const { hero } = w;
  const { lanes, first, every, warns, rolls: lasts, hw, hd, damage, hits, low } = LEANS;
  const place = (i: number, k: number): void => {
    const x = X + (HALF - hw - 0.1) * (1 - 2 * k * k);
    Object.assign(w.movers[`cask ${i}`]!.now, { x, y: leanAt(x) - 0.06, z: lanes[i]! });
  };
  // A cask comes to rest against the sill. Whoever it has swept along there would be shut in between the two for good: he slips out at its nearer end.
  const frees = (i: number): void => {
    const { x, y } = w.movers[`cask ${i}`]!.now;
    const aside = hero.z - lanes[i]!;
    const wide = hd + HERO.radius;
    if (hero.y < y + 0.9 && hero.x < x + hw && Math.abs(aside) < wide) hero.z = lanes[i]! + (aside < 0 ? -wide : wide);
  };
  if (running(w, "leaning") === null) {
    // Whatever was still on its way as the fight ended comes to rest below, and not in the way.
    if (o.t > warns) for (const i of o.lanes) {
      place(i, 1);
      frees(i);
    }
    o.t = -first;
    return;
  }
  const k = slides(o, dt, { warns, slides: lasts, every }, () => {
    const his = lanes.reduce<number>((best, z, i) => (Math.abs(z - hero.z) < Math.abs(lanes[best]! - hero.z) ? i : best), 0);
    o.lanes = [his, (his + 1 + Math.floor(chance(w) * (lanes.length - 1))) % lanes.length];
    for (const i of o.lanes) {
      place(i, 0);
      layZone(w, null, { x: X, y: -low, z: lanes[i]! }, { kind: "roll", warn: warns, lasts, damage: 0, hw: HALF, hd, tall: 2.4 });
    }
    own(w, "curve", { x: X, y: 0, z: hero.z });
  }, () => own(w, "tables stop", { x: X - 3, y: -low, z: hero.z }, 0.5));
  if (k !== null) for (const i of o.lanes) {
    place(i, k);
    const { x, y } = w.movers[`cask ${i}`]!.now;
    if (k < 0.97) pushedBy(w, o, { x, z: lanes[i]!, hw, hd, low: y, high: y + 0.9 }, -1, damage, hits);
    if (k >= 0.97) frees(i);
  }
  if (hero.on && hero.dodging === null && Math.abs(hero.kx) < 0.5) hero.kx = -0.5;
  for (const foe of w.foes) if (foe.who === "trunk" && foe.mood !== "rise" && Math.abs(foe.kx) < 1.4) foe.kx = -1.4;
}
