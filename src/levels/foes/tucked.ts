import { gapTo, plainMind } from "../minds";
import { type Foe, type FoeKind, PLAIN } from "../world";
import { cracks, dangerOf, doingOf, isBroken, leapsOn, type Terror, thrash, whole } from "./night-terror";
import { shapes } from "./tucked-shapes";

/** The Tucked-In hums: whoever is near loads slowly. Its pounce leaves the sheet on his arms until he dives out from under it. */
export const TUCKED = { hums: 5.5, lulls: 0.6, drapes: 4, broken: 2.3, bucks: { every: 0.5, until: 1.8, reach: 1.1, points: 14, push: 6, speed: 4.6 } } as const;

export const tucked: FoeKind = {
  says: "Its hum slows your reload and its sheet binds your arms — strike the gap as it pounces.",
  tune: {
    ...PLAIN, heavy: true, tall: 1.9, radius: 0.72, weakRadius: 0.21, faces: 1, health: 145, speed: 3.5, rise: 1.2,
    near: 4.7, ring: 4.8, windup: 0.8, lunge: 0.42, lungeSpeed: 10, reach: 1.45, stops: 1.15, damage: 13, rest: 1.3, flinch: 0.18, stagger: 0.9, kick: 0.5,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.8, 0.12),
  think(w, foe: Foe<Terror>, dt) {
    // Blind under its own torn sheet, it runs about and kicks whoever is there.
    if (isBroken(w, foe, dt, { lasts: TUCKED.broken, writhes: (_, __, step, t) => thrash(w, foe, step, t, TUCKED.bucks) })) return;
    if (foe.mood !== "rise" && gapTo(w, foe) < TUCKED.hums) w.hero.lulled = Math.min(w.hero.lulled, TUCKED.lulls);
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (leapsOn(w, foe)) w.hero.draped = TUCKED.drapes;
  },
  doing: (foe) => doingOf(foe, "crawl", "pounce"),
};
