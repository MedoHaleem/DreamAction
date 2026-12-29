import { gapTo, hover, plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, floorAt, hurt, PLAIN, sees } from "../world";
import { shapes } from "./mourner-shapes";
import { cracks, dangerOf, doingOf, isBroken, strikesAt, type Terror, whole } from "./night-terror";

/** The Bell-Shroud walks on no feet and is heard by its toll. Its dirge goes as far as one sees it, and silences his cards; whatever hides him, hides him from it. */
export const MOURNER = { rings: 0.1, reach: 14, up: 1.7, binds: 2.5, hangs: 0.3, broken: 2.4 } as const;

export const mourner: FoeKind = {
  says: "Take cover before its dirge silences your Cards — shatter the bell as it gathers to toll.",
  tune: {
    ...PLAIN, flies: true, ranged: true, tall: 2.6, radius: 0.5, weakRadius: 0.17, faces: 0, health: 125, speed: 2.7, rise: 1.3,
    near: 12, ring: 7.5, windup: 0.95, lunge: 0.5, lungeSpeed: 0, reach: 0, stops: 0, damage: 14, rest: 1.65, flinch: 0.2, stagger: 0.8, kick: 1.3,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, one) {
    cracks(foe, one);
    return one.points;
  },
  danger: dangerOf(0.95, MOURNER.rings),
  think(w, foe: Foe<Terror>, dt) {
    const down = isBroken(w, foe, dt, { lasts: MOURNER.broken });
    if (down) return hover(w, foe, 0, dt, floorAt(w, { ...foe, y: foe.y + 0.4 }, 1.2));
    hover(w, foe, MOURNER.hangs + 0.06 * Math.sin(w.dream * 1.6 + foe.id), dt);
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, MOURNER.rings)) return;
    blow(w, foe, ahead(foe, 0.2, 0, 0.8));
    if (gapTo(w, foe) < MOURNER.reach && sees(w, foe, w.hero, MOURNER.up) && hurt(w, mourner.tune.damage, foe, 3) && !w.blanket) w.hero.bound = Math.max(w.hero.bound, MOURNER.binds);
  },
  doing: (foe) => doingOf(foe, "drift", "dirge"),
};
