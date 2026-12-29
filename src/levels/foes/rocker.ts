import { gapTo, go, plainMind } from "../minds";
import { ahead, aimAt, type Foe, type FoeKind, headingTo, PLAIN, throwBolt } from "../world";
import { cracks, dangerOf, doingOf, isBroken, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./rocker-shapes";

/** The Cradle-Spider rattles, and then casts a hook on a line of hair: whom it catches is pulled 2.5 m towards it. */
export const ROCKER = { casts: 0.08, hook: "rocker-hook", speed: 15, pulls: 19, skitters: 0.75, flipped: 2.5 } as const;

export const rocker: FoeKind = {
  says: "Nothing in that cradle has slept for years — break its eye as it casts to flip it over.",
  tune: {
    ...PLAIN, ranged: true, tall: 1.5, radius: 0.55, weakRadius: 0.17, faces: 1, health: 75, speed: 5.1, rise: 0.9,
    near: 9.5, ring: 6.6, windup: 0.7, lunge: 0.34, lungeSpeed: 0, reach: 0, stops: 0, damage: 9, rest: 1, flinch: 0.16, stagger: 0.7, kick: 2,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.7, ROCKER.casts + 0.3),
  think(w, foe: Foe<Terror>, dt) {
    if (isBroken(w, foe, dt, { lasts: ROCKER.flipped })) return;
    if (foe.mood !== "lunge") {
      plainMind(w, foe, dt);
      // It never stays where it cast from.
      if (foe.mood === "rest" && foe.t > 0.15) go(foe, headingTo(foe, w.hero), gapTo(w, foe) < 4 ? -0.5 : 0, foe.side * ROCKER.skitters);
      return;
    }
    if (!strikesAt(foe, ROCKER.casts)) return;
    const from = ahead(foe, 0.55, 0, 1);
    throwBolt(w, foe, from, aimAt(from, { x: w.hero.x, y: w.hero.y + 1, z: w.hero.z }, ROCKER.speed), { kind: ROCKER.hook, damage: rocker.tune.damage, r: 0.2, lasts: 0.8, push: -ROCKER.pulls });
    foe.side = foe.side === 1 ? -1 : 1;
  },
  doing: (foe) => (foe.mood === "rest" && foe.own.down === null ? { act: "skitter", t: null } : doingOf(foe, "skitter", "cast")),
};
