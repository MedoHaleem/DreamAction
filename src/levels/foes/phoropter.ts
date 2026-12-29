import { gapTo, plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, flatGap, hurt, PLAIN } from "../world";
import { cracks, dangerOf, doingOf, isBefore, isBroken, rupture, strikesAt, stun, type Terror, whole } from "./night-terror";
import { shapes } from "./phoropter-shapes";

/** The Oculist's Rig holds its aim for the last moment before the beam, so that a step aside is enough. Its prism, once broken, dazes whoever stands near. */
export const PHOROPTER = { shines: 0.06, reach: 15, half: 0.035, blurs: 1.8, broken: 1.8, flash: { r: 4.5, seconds: 2, points: 6 } } as const;

export const phoropter: FoeKind = {
  says: "Sidestep its blurring beam at the last second — crack the prism mid-aim to blind its neighbours.",
  tune: {
    ...PLAIN, ranged: true, tall: 2.1, radius: 0.5, weakRadius: 0.14, faces: 1, health: 105, speed: 3, rise: 1.1,
    near: 13, ring: 8, windup: 0.88, lunge: 0.4, lungeSpeed: 0, reach: 0, stops: 0, damage: 11, rest: 1.4, flinch: 0.18, stagger: 0.8, kick: 1.3,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, one) {
    cracks(foe, one);
    return one.points;
  },
  danger: dangerOf(0.88, PHOROPTER.shines),
  think(w, foe: Foe<Terror>, dt) {
    const { flash } = PHOROPTER;
    const broken = isBroken(w, foe, dt, {
      lasts: PHOROPTER.broken,
      breaks() {
        const near = w.foes.filter((other) => other !== foe && flatGap(other, foe) < flash.r && Math.abs(other.y - foe.y) < 2.5);
        rupture(w, foe, foe, flash.r, flash.points, 1.5);
        for (const other of near) if (w.foes.includes(other)) stun(other, flash.seconds);
      },
    });
    if (broken) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, PHOROPTER.shines)) return;
    blow(w, foe, ahead(foe, 0.5, 0, 1.4));
    if (gapTo(w, foe) < PHOROPTER.reach && isBefore(w, foe, PHOROPTER.reach, PHOROPTER.half) && hurt(w, phoropter.tune.damage, foe)) w.hero.blurred = PHOROPTER.blurs;
  },
  doing: (foe) => doingOf(foe, "walk", "beam"),
};
