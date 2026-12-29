import { plainMind } from "../minds";
import { type Foe, type FoeKind, PLAIN } from "../world";
import { shapes } from "./clacker-shapes";
import { cracks, dangerOf, doingOf, isBroken, leapsOn, type Terror, thrash, whole } from "./night-terror";

/** The Clack-Dummy laughs behind him and comes from in front: only its picture tells the truth. Without the dummy the coat knows no friend. */
export const CLACKER = { broken: 2.2, flails: { every: 0.44, until: 1.9, reach: 1, points: 12, push: 5, speed: 3.8 } } as const;

export const clacker: FoeKind = {
  says: "Ignore the laughter at your back — crack the wooden jaw in front to send its coat flailing.",
  tune: {
    ...PLAIN, tall: 2.3, radius: 0.5, weakRadius: 0.15, faces: 1, health: 110, speed: 3.9, rise: 1.1,
    near: 4.2, ring: 4.8, windup: 0.78, lunge: 0.42, lungeSpeed: 9, reach: 1.5, stops: 1.1, damage: 12, rest: 1.2, flinch: 0.17, stagger: 0.7, kick: 1.5,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.78, 0.12),
  think(w, foe: Foe<Terror>, dt) {
    if (isBroken(w, foe, dt, { lasts: CLACKER.broken, writhes: (_, __, step, t) => thrash(w, foe, step, t, CLACKER.flails) })) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    leapsOn(w, foe, 4);
  },
  doing: (foe) => doingOf(foe, "walk", "slap"),
};
