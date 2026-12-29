import type { Doing } from "../../arena/shape";
import { deal } from "../blows";
import { face, gapTo, go, isMoving, plainMind } from "../minds";
import { ahead, blow, clamp, type Foe, type FoeKind, flatGap, floorAt, headingTo, hurt, inZone, layZone, moodOf, PLAIN, sees, smooth, type Spot, tell, type World, type Zone } from "../world";
import { cracks, isBroken, rupture, type Terror, whole } from "./night-terror";
import { shapes } from "./pestle-shapes";

/**
 * The Pestle: a marble mortar on three lion feet, heavier than any shot can move. It stamps, and a ring runs out along the floor;
 * it grinds, and where he stands a cloud of powder lies for a while in which he is slow and loads slowly. As it grinds its eye
 * stands wide open, and whoever hits it there makes it spill the powder over itself and sneeze. Its marble halves whatever is
 * shot at the bowl; bursts, the Telescope and the cards go through. An arrival's `own` may say:
 * - `first: "grind"` or `"stamp"`: which of the two it shows first, wherever he stands. After that the distance decides.
 * - `puffs: 3`: how many clouds one grinding makes, 0.6 s apart, each where he stands then; 1 to 3, and 1 when left out.
 * - `stands: true`: stays where it is, as on a counter or at the end of an aisle; from afar it grinds, close by it stamps.
 */
export const PESTLE = {
  /** `at` is where the pestle strikes, in its own metres; `lasts` is the whole blow, `hits` the second in it. */
  stamp: { near: 4.6, warn: 1, hits: 0.12, lasts: 0.5, rest: 1.35, at: { forth: 1.04, left: 0.3 } },
  ring: { kind: "pestle-ring", from: 0.4, wide: 0.55, fast: 7, reach: 6.4, tall: 0.5, push: 3.5 },
  /** Its eye opens at `opens`. A cloud is marked at `marks` and is there `warn` seconds later. From afar it does so `again` after so many seconds. */
  grind: { far: 9.5, warn: 1.2, opens: 0.35, marks: 0.5, every: 0.6, lasts: 0.45, rest: 1.1, again: 2.2 },
  cloud: { kind: "pestle-cloud", r: 1.1, warn: 0.8, lasts: 5, slows: 0.6, lulls: 0.45, costs: 2, every: 0.8 },
  spill: { kind: "pestle-spill", r: 2.2, lasts: 4.5, points: 9, push: 1.5, burns: 4, every: 0.8, back: 7 },
  broken: 2.5, sneezes: 0.95, blast: { r: 2.9, points: 14, push: 6 },
  /** Its marble: the share of a shot that the bowl feels. */
  bowl: 0.5,
} as const;
/** It goes in hops: metres of one, and the share of them for which its feet stand while it heaves itself over them. */
export const HOP = { long: 1.1, stands: 0.38 } as const;
/** How fast it is at a place in its hop, as a share of its speed. */
const heaves = (k: number): number => 0.6 + 0.9 * smooth(HOP.stands - 0.08, HOP.stands + 0.06, k) * (1 - smooth(0.9, 1, k));

type Does = "stamp" | "grind";
export interface Mortar extends Terror {
  does: Does;
  /** The attack before. */
  last: Does | null;
  first: Does | null;
  puffs: number;
  stands: boolean;
  /** Clouds marked in this grinding. */
  marked: number;
  /** Metres it has hopped, and how many of them in the last step. */
  trod: number;
  step: number;
  /** Seconds since it spilled its powder, a lot at first. */
  spilt: number;
  /** Whom that powder has met. */
  met: number[];
  /** Seconds until its ring is at him, or null. */
  comes: number | null;
  /** Seconds until a cloud costs him health again, and until the spilled powder burns again. */
  stings: number;
  burns: number;
}
type Bowl = Foe<Mortar>;

const its = (foe: Foe, kind: string) => (zone: Zone): boolean => zone.by === foe.id && zone.kind === kind;
export const strikesOn = (foe: Foe): Spot => ahead(foe, PESTLE.stamp.at.forth, PESTLE.stamp.at.left);
/** Seconds since it began to grind, also after its warning. */
const ground = (foe: Bowl): number => (foe.mood === "lunge" ? PESTLE.grind.warn : 0) + foe.t;
/** Seconds that the second half of its grinding lasts. */
const puffing = ({ own }: Bowl): number => (own.puffs - 1) * PESTLE.grind.every + PESTLE.grind.lasts;
const grinds = (foe: Bowl): boolean => foe.own.does === "grind" && (foe.mood === "windup" || foe.mood === "lunge");
/** Its eye is wide open, and a hit there makes it sneeze. */
export const stares = (foe: Bowl): boolean => grinds(foe) && ground(foe) >= PESTLE.grind.opens && !(foe.mood === "lunge" && foe.t > puffing(foe) - 0.3);

/** Close by it stamps, unless it has just done so; from afar it grinds, and comes on for a while before it does so again. */
function chooses(w: World, foe: Bowl): boolean {
  const { own } = foe;
  const near = gapTo(w, foe) < PESTLE.stamp.near;
  // It never attacks out of the air.
  if ((own.trod / HOP.long) % 1 > HOP.stands) return false;
  // Whoever stays in the powder is stamped on.
  const dusty = w.zones.some((zone) => its(foe, PESTLE.cloud.kind)(zone) && zone.t >= zone.warn && inZone(zone, w.hero));
  const does = own.first ?? (near && (own.last !== "stamp" || dusty) ? "stamp" : "grind");
  if (does === "stamp" && !near) return false;
  if (does === "grind" && own.last === "grind" && !near && !own.stands && foe.t < PESTLE.grind.again) return false;
  [own.does, own.last, own.first, own.marked] = [does, does, null, 0];
  return true;
}

/** Its clouds dull him, and its ring stops at walls. Both are looked after in every step, whatever it does meanwhile. */
function tends(w: World, foe: Bowl, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { cloud, ring, spill } = PESTLE;
  own.stings = Math.max(0, own.stings - dt);
  own.spilt += dt;
  if (w.zones.some((zone) => its(foe, cloud.kind)(zone) && zone.t >= zone.warn && inZone(zone, hero, 0.15))) {
    hero.lulled = Math.min(hero.lulled, cloud.lulls);
    // It burns on, and so saves him from nothing else.
    if (own.stings === 0 && hurt(w, cloud.costs, foe, 0, 0.05)) own.stings = cloud.every;
  }
  own.comes = null;
  for (const zone of w.zones.filter(its(foe, ring.kind))) {
    zone.damage = sees(w, zone, hero, 0.5) ? pestle.tune.damage : 0;
    const left = (flatGap(zone, hero) - zone.r! - 0.15) / ring.fast;
    if (zone.damage > 0 && left > -0.05 && left < ring.reach / ring.fast) own.comes = Math.max(0, left);
  }
  const spilled = w.zones.find(its(foe, spill.kind));
  if (!spilled) return;
  rupture(w, foe, spilled, spill.r, spill.points, spill.push, own.met);
  if ((own.burns -= dt) > 0) return;
  own.burns = spill.every;
  for (const other of [...w.foes]) if (other !== foe && own.met.includes(other.id) && inZone(spilled, other, 0.3)) deal(w, other, "scald", { points: spill.burns });
}
function rests(foe: Bowl, seconds: number): void {
  foe.rests = seconds;
  moodOf(foe, "rest");
}

export const pestle: FoeKind = {
  says: "Marble dulls your shots — shoot its open eye as it grinds to spill the powder over its kin.",
  tune: {
    ...PLAIN, heavy: true, tall: 2, radius: 0.75, weakRadius: 0.19, faces: 1, health: 240, speed: 2.2, rise: 1.2,
    near: PESTLE.grind.far, ring: 4.2, windup: PESTLE.stamp.warn, lunge: PESTLE.stamp.lasts, lungeSpeed: 0, reach: PESTLE.ring.reach, stops: 1.2, damage: 13, rest: PESTLE.stamp.rest, flinch: 0.3, stagger: 0.95, kick: 0.5,
  },
  shapes,
  starts: (_, foe, { first = null, puffs = 1, stands = false }) => void (foe.own = {
    ...whole(), does: "stamp", last: null, first: first === "grind" || first === "stamp" ? first : null, puffs: typeof puffs === "number" ? clamp(Math.round(puffs), 1, 3) : 1, stands: stands === true,
    marked: 0, trod: 0, step: 0, spilt: 99, met: [], comes: null, stings: 0, burns: 0,
  } satisfies Mortar),
  takes(w, foe: Bowl, blow) {
    if (stares(foe)) cracks(foe, blow);
    if (blow.weak || blow.bypasses || blow.by !== "shot" || foe.own.down !== null) return blow.points;
    w.events.push({ kind: "own", what: "pestle clinks", x: foe.x, y: foe.y + 0.9, z: foe.z });
    return blow.points * PESTLE.bowl;
  },
  danger(foe: Bowl) {
    const { stamp, ring } = PESTLE;
    if (foe.own.comes !== null) return foe.own.comes;
    if (foe.own.does !== "stamp" || (foe.mood !== "windup" && foe.mood !== "lunge") || foe.struck) return null;
    return (foe.mood === "windup" ? stamp.warn : 0) + stamp.hits + ring.from / ring.fast - foe.t;
  },
  think(w, foe: Bowl, dt) {
    const { own } = foe;
    const { stamp, ring, grind, cloud, spill, blast } = PESTLE;
    const { hero } = w;
    tends(w, foe, dt);
    own.step = foe.mood === "chase" ? Math.hypot(foe.pace.ahead, foe.pace.left) * dt : 0;
    own.trod += own.step;
    // What it had marked comes to nothing when it is held up.
    if (!grinds(foe) || own.cracked) w.zones = w.zones.filter((zone) => !its(foe, cloud.kind)(zone) || zone.t >= zone.warn);
    const broken = isBroken(w, foe, dt, {
      lasts: PESTLE.broken,
      breaks() {
        [own.spilt, own.met, own.burns] = [0, [], spill.every];
        layZone(w, foe, foe, { kind: spill.kind, r: spill.r, warn: 0, lasts: spill.lasts, damage: 0 });
      },
      writhes(_, __, step, t) {
        if (t >= PESTLE.sneezes && t - step < PESTLE.sneezes) {
          w.events.push({ kind: "own", what: "pestle sneezes", ...ahead(foe, 0.7, 0, 1.2) });
          rupture(w, foe, foe, blast.r, blast.points, blast.push);
        }
        // It throws itself back.
        if (t > PESTLE.sneezes && t < PESTLE.sneezes + 0.3) go(foe, foe.heading, -1, 0, 1.7);
      },
    });
    if (broken) return;
    [foe.vx, foe.vz] = [0, 0];
    if (foe.mood === "windup") {
      const warn = own.does === "stamp" ? stamp.warn : grind.warn;
      if (foe.t < warn * 0.75) face(foe, headingTo(foe, hero), dt, 0.09);
      if (foe.t >= warn) {
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
      }
    } else if (foe.mood === "lunge" && own.does === "stamp") {
      if (!foe.struck && foe.t >= stamp.hits) {
        foe.struck = true;
        const at = strikesOn(foe);
        blow(w, foe, at);
        layZone(w, foe, { ...at, y: floorAt(w, at) }, { kind: ring.kind, r: ring.from, inner: ring.from - ring.wide, grows: ring.fast, warn: 0, lasts: (ring.reach - ring.from) / ring.fast, damage: pestle.tune.damage, push: ring.push, tall: ring.tall });
      }
      if (foe.t >= stamp.lasts) rests(foe, stamp.rest);
    } else if (foe.mood === "lunge") {
      if (foe.t >= puffing(foe)) rests(foe, grind.rest);
    } else {
      plainMind(w, foe, dt, { ready: () => chooses(w, foe) });
      if (own.stands) [foe.vx, foe.vz, foe.lost] = [0, 0, 0];
      const pace = heaves((own.trod / HOP.long) % 1);
      [foe.vx, foe.vz] = [foe.vx * pace, foe.vz * pace];
    }
    if (grinds(foe) && own.marked < own.puffs && ground(foe) >= grind.marks + own.marked * grind.every) {
      own.marked++;
      layZone(w, foe, { x: hero.x, y: floorAt(w, hero), z: hero.z }, { kind: cloud.kind, r: cloud.r, warn: cloud.warn, lasts: cloud.lasts, damage: 0, slows: cloud.slows, tall: 1.6 });
    }
  },
  /** With it its ring stops, and its powder settles. */
  falls(w, foe) {
    w.zones = w.zones.filter((zone) => !its(foe, PESTLE.ring.kind)(zone) && !(its(foe, PESTLE.cloud.kind)(zone) && zone.t < zone.warn));
    for (const zone of w.zones) if (its(foe, PESTLE.cloud.kind)(zone)) [zone.lasts, zone.slows] = [Math.min(zone.lasts, zone.t - zone.warn + 0.7), 1];
  },
  doing(foe: Bowl): Doing {
    const { mood, t, own } = foe;
    if (own.down !== null) return { act: "broken", t: own.down };
    if (mood === "held") return { act: "idle", t: null };
    if (mood === "chase") return { act: isMoving(foe) ? "hop" : "idle", t: null };
    if (mood === "rise" || mood === "flinch" || mood === "stagger") return { act: mood, t };
    if (own.does === "stamp") return { act: mood === "lunge" ? "stamp" : mood, t };
    if (mood === "windup") return { act: "grind", t };
    if (mood === "rest") return { act: "settle", t };
    // For every cloud more it goes round once more.
    const { every, warn } = PESTLE.grind;
    const more = (own.puffs - 1) * every - t;
    return more > 0 ? { act: "grind", t: warn - (more % every || every) } : { act: "puff", t: -more };
  },
};
