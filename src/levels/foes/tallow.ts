import { gapTo, plainMind } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, flatGap, floorAt, leadOn, lob, PLAIN, throwBolt } from "../world";
import { cracks, dangerOf, doingOf, isBroken, rupture, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./tallow-shapes";

/** Weeping Tallow lives on the warmth of whoever falls near it. With its wick shot out it is cold wax, and the next blow shatters it. */
export const TALLOW = {
  heaves: 0.12, wax: "tallow-wax", crust: "tallow-crust", r: 1.3, cools: 1.2, lasts: 5, slows: 0.42,
  feeds: { near: 7, most: 3, grows: 0.09, hastens: 0.13 }, brittle: 2.6, shatters: { points: 26, r: 3.2, push: 7 },
} as const;
interface Wax extends Terror {
  fed: number;
  /** Who was near a step ago. */
  about: number[];
}

export const tallow: FoeKind = {
  says: "It feeds on every nightmare that falls nearby — snuff its wick mid-cast, then shatter the cold wax.",
  tune: {
    ...PLAIN, ranged: true, tall: 1.4, radius: 0.5, weakRadius: 0.17, faces: 1, health: 130, speed: 2.6, rise: 1.2,
    near: 11.5, ring: 6.8, windup: 0.85, lunge: 0.42, lungeSpeed: 0, reach: 0, stops: 0, damage: 11, rest: 1.25, flinch: 0.2, stagger: 0.8, kick: 1.1,
  },
  shapes,
  swells: (foe: Foe<Wax>) => 1 + foe.own.fed * TALLOW.feeds.grows,
  starts: (_, foe) => void (foe.own = { ...whole(), fed: 0, about: [] } satisfies Wax),
  takes(_, foe: Foe<Wax>, blow) {
    cracks(foe, blow);
    return foe.own.down !== null ? foe.health : blow.points;
  },
  danger: dangerOf(0.85, TALLOW.heaves + 0.7),
  think(w, foe: Foe<Wax>, dt) {
    const { own } = foe;
    const { feeds } = TALLOW;
    if (own.about.some((id) => !w.foes.some((other) => other.id === id)) && own.fed < feeds.most) {
      own.fed++;
      w.events.push({ kind: "own", what: "tallow feeds", x: foe.x, y: foe.y + 0.8, z: foe.z });
    }
    own.about = w.foes.filter((other) => other !== foe && flatGap(other, foe) < feeds.near).map(({ id }) => id);
    if (isBroken(w, foe, dt, { lasts: TALLOW.brittle })) return;
    if (foe.mood !== "lunge") {
      plainMind(w, foe, dt);
      const fast = 1 + own.fed * feeds.hastens;
      [foe.vx, foe.vz] = [foe.vx * fast, foe.vz * fast];
      return;
    }
    if (!strikesAt(foe, TALLOW.heaves)) return;
    const seconds = clamp(0.5 + gapTo(w, foe) * 0.035, 0.6, 0.95);
    const to = leadOn(w, seconds, 0.6);
    to.y = floorAt(w, to);
    const from = ahead(foe, 0.75, 0, 0.8);
    throwBolt(w, foe, from, lob(from, { ...to, y: to.y + 0.2 }, seconds, 17), {
      kind: TALLOW.wax, damage: tallow.tune.damage, r: 0.26, weight: 17, lasts: seconds + 0.4,
      leaves: { by: foe.id, kind: TALLOW.crust, r: TALLOW.r + own.fed * 0.2, warn: TALLOW.cools, lasts: TALLOW.lasts, damage: 0, every: null, slows: TALLOW.slows },
    });
  },
  falls(w, foe: Foe<Wax>) {
    if (foe.own.down === null) return;
    const { points, r, push } = TALLOW.shatters;
    w.events.push({ kind: "own", what: "tallow shatters", x: foe.x, y: foe.y + 0.7, z: foe.z });
    rupture(w, foe, foe, r, points, push);
  },
  doing: (foe) => doingOf(foe, "crawl", "heave"),
};
