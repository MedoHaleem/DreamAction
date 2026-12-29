import { plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, hurt, layZone, PLAIN, type Spot } from "../world";
import { cracks, dangerOf, doingOf, isBefore, isBroken, rupture, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./swaddler-shapes";

/** The Attic-Swaddler swings what it carries. With the rope burnt through, the bundle lies smouldering in the way, and nightmares fall over it. */
export const SWADDLER = {
  swings: 0.16, reach: 3.5, half: 0.55, dust: { kind: "swaddler-dust", r: 1.1, lasts: 3.5, slows: 0.55 },
  broken: 3, bundle: { ahead: 0.5, reach: 0.7, points: 14, push: 4 },
} as const;
interface Tripod extends Terror {
  dropped: Spot | null;
  tripped: number[];
}

export const swaddler: FoeKind = {
  says: "Burn through its rope mid-swing to drop the smouldering bundle right in the path of its kin.",
  tune: {
    ...PLAIN, heavy: true, tall: 2.7, radius: 0.75, weakRadius: 0.19, faces: 0, health: 160, speed: 2.4, rise: 1.4,
    near: 3.3, ring: 4.4, windup: 0.95, lunge: 0.55, lungeSpeed: 0, reach: SWADDLER.reach, stops: 0, damage: 14, rest: 1.6, flinch: 0.2, stagger: 0.9, kick: 0.4,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { ...whole(), dropped: null, tripped: [] } satisfies Tripod),
  takes(_, foe: Foe<Tripod>, one) {
    cracks(foe, one);
    return one.points;
  },
  danger: dangerOf(0.95, SWADDLER.swings),
  think(w, foe: Foe<Tripod>, dt) {
    const { bundle, dust } = SWADDLER;
    const broken = isBroken(w, foe, dt, {
      lasts: SWADDLER.broken,
      breaks: () => void Object.assign(foe.own, { dropped: ahead(foe, bundle.ahead), tripped: [] }),
      writhes: (_, __, ___, t) => void (t > 0.3 && rupture(w, foe, foe.own.dropped ?? foe, bundle.reach, bundle.points, bundle.push, foe.own.tripped)),
    });
    if (broken) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, SWADDLER.swings)) return;
    const at = ahead(foe, 2);
    blow(w, foe, { ...at, y: at.y + 0.8 });
    if (isBefore(w, foe, SWADDLER.reach, SWADDLER.half)) hurt(w, swaddler.tune.damage, foe, 8);
    layZone(w, foe, at, { kind: dust.kind, r: dust.r, warn: 0.2, lasts: dust.lasts, damage: 0, slows: dust.slows });
  },
  doing: (foe) => doingOf(foe, "walk", "swing"),
};
