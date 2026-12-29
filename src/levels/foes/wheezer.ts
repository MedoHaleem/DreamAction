import { deal } from "../blows";
import { gapTo, plainMind } from "../minds";
import { ahead, blow, drawIn, type Foe, type FoeKind, hurt, PLAIN, sees } from "../world";
import { cracks, dangerOf, doingOf, isBefore, isBroken, rupture, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./wheezer-shapes";

/** Mouth-Bellows draws all air towards itself, and him with it, before it coughs ash. A shot into the valve meanwhile sets the furnace off. */
export const WHEEZER = { inhales: 0.7, draws: 2.2, far: 9.5, coughs: 0.08, reach: 6.4, half: 0.48, broken: 2, backfires: { points: 30, own: 20, r: 3.8, push: 8 } } as const;

export const wheezer: FoeKind = {
  says: "When it draws breath to pull you close, shoot the open valve to backfire its furnace.",
  tune: {
    ...PLAIN, heavy: true, ranged: true, tall: 2.1, radius: 0.55, weakRadius: 0.17, faces: 1, health: 150, speed: 2.2, rise: 1.3,
    near: 6, ring: 4.6, windup: 1.05, lunge: 0.46, lungeSpeed: 0, reach: 0, stops: 0, damage: 14, rest: 1.6, flinch: 0.2, stagger: 0.9, kick: 0.5,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, one) {
    cracks(foe, one);
    return one.points;
  },
  danger: dangerOf(1.05, WHEEZER.coughs),
  think(w, foe: Foe<Terror>, dt) {
    const { backfires } = WHEEZER;
    const broken = isBroken(w, foe, dt, {
      lasts: WHEEZER.broken,
      breaks() {
        rupture(w, foe, ahead(foe, 0.3), backfires.r, backfires.points, backfires.push);
        deal(w, foe, "rupture", { points: backfires.own });
      },
    });
    if (broken || foe.health <= 0) return;
    if (foe.mood === "windup" && foe.t < WHEEZER.inhales && gapTo(w, foe) > 1.6 && gapTo(w, foe) < WHEEZER.far && sees(w, foe, w.hero)) drawIn(w, foe, WHEEZER.draws);
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, WHEEZER.coughs)) return;
    blow(w, foe, ahead(foe, 0.7, 0, 1.4));
    if (isBefore(w, foe, WHEEZER.reach, WHEEZER.half)) hurt(w, wheezer.tune.damage, foe, 5);
  },
  doing: (foe) => doingOf(foe, "walk", "cough"),
};
