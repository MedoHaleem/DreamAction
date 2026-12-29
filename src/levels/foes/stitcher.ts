import { plainMind } from "../minds";
import { type Foe, type FoeKind, PLAIN } from "../world";
import { cracks, dangerOf, doingOf, isBroken, leapsOn, rupture, type Terror, whole } from "./night-terror";
import { shapes } from "./stitcher-shapes";

/** The Shadow-Stitcher pins his shadow to the floor: for a while he comes no further from the pin than its thread is long. */
export const STITCHER = { pins: 1.8, broken: 2.2, scissors: { every: 0.45, reach: 1.6, points: 12, push: 5 } } as const;

export const stitcher: FoeKind = {
  says: "Don't let her pin your shadow to the floor — break her lamp as she lunges to spin her shears.",
  tune: {
    ...PLAIN, tall: 2.2, radius: 0.42, weakRadius: 0.16, faces: 0, health: 110, speed: 4.3, rise: 1.1,
    near: 3.6, ring: 4.8, windup: 0.72, lunge: 0.42, lungeSpeed: 8, reach: 1.45, stops: 1.05, damage: 12, rest: 1.15, flinch: 0.17, stagger: 0.7, kick: 1.7,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.72, 0.12),
  think(w, foe: Foe<Terror>, dt) {
    const { scissors } = STITCHER;
    const broken = isBroken(w, foe, dt, {
      lasts: STITCHER.broken,
      writhes(_, __, step, t) {
        if (t < STITCHER.broken - 0.6 && Math.floor(t / scissors.every) !== Math.floor((t - step) / scissors.every)) rupture(w, foe, foe, scissors.reach, scissors.points, scissors.push);
      },
    });
    if (broken) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!leapsOn(w, foe, 2)) return;
    const { x, y, z } = w.hero;
    w.hero.pinned = { x, y, z, t: STITCHER.pins };
  },
  doing: (foe) => doingOf(foe, "stalk", "snip"),
};
