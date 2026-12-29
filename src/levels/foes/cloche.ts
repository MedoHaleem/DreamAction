import { gapTo, plainMind } from "../minds";
import { ahead, type Foe, type FoeKind, floorAt, leadOn, lob, PLAIN, throwBolt } from "../world";
import { shapes } from "./cloche-shapes";
import { cracks, dangerOf, doingOf, isBroken, isOpen, leapsOn, strikesAt, type Terror, thrash, whole } from "./night-terror";

/** The Silver-Cloche is all lid until it lifts it: to spit from afar, to snap from near. */
export const CLOCHE = {
  lifts: 0.36, lid: 0.35, spits: 0.08, from: 3.4, glob: { kind: "cloche-glob", count: 3, wide: 0.95, seconds: 0.62, weight: 18 },
  broken: 2.2, spins: { every: 0.4, until: 1.7, reach: 0.85, points: 11, push: 6, speed: 5.5 },
} as const;
interface Dish extends Terror {
  spits: boolean;
}
const isLifted = (foe: Foe<Dish>): boolean => foe.own.down !== null || isOpen(foe, CLOCHE.lifts) || foe.mood === "lunge" || (foe.mood === "rest" && foe.t < 0.35);

export const cloche: FoeKind = {
  says: "Silver stops your shots while the lid sits shut — strike beneath it the instant it lifts to spit.",
  tune: {
    ...PLAIN, tall: 0.95, radius: 0.55, weakRadius: 0.17, faces: 1, health: 120, speed: 4.9, rise: 0.9,
    near: 7.2, ring: 5, windup: 0.68, lunge: 0.36, lungeSpeed: 9.5, reach: 1.2, stops: 0.95, damage: 10, rest: 1.05, flinch: 0.16, stagger: 0.7, kick: 1.4,
  },
  shapes,
  veils: (foe: Foe<Dish>) => !isLifted(foe),
  starts: (_, foe) => void (foe.own = { ...whole(), spits: false } satisfies Dish),
  takes(_, foe: Foe<Dish>, blow) {
    cracks(foe, blow);
    return blow.points * (blow.weak || blow.bypasses || blow.by !== "shot" || isLifted(foe) ? 1 : CLOCHE.lid);
  },
  danger: dangerOf(0.68, 0.12),
  think(w, foe: Foe<Dish>, dt) {
    if (isBroken(w, foe, dt, { lasts: CLOCHE.broken, writhes: (_, __, step, t) => thrash(w, foe, step, t, CLOCHE.spins) })) return;
    if (foe.mood === "chase") foe.own.spits = gapTo(w, foe) > CLOCHE.from;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!foe.own.spits) return void leapsOn(w, foe, 1.5);
    if (!strikesAt(foe, CLOCHE.spits)) return;
    const { glob } = CLOCHE;
    const to = leadOn(w, glob.seconds, 0.6);
    to.y = floorAt(w, to) + 0.5;
    const from = ahead(foe, 0.45, 0, 0.6);
    for (let i = 0; i < glob.count; i++) {
      const aim = ahead({ ...to, heading: foe.heading }, 0, (i - (glob.count - 1) / 2) * glob.wide);
      throwBolt(w, foe, from, lob(from, aim, glob.seconds, glob.weight), { kind: glob.kind, damage: cloche.tune.damage, r: 0.17, weight: glob.weight, lasts: glob.seconds + 0.3 });
    }
  },
  doing: (foe: Foe<Dish>) => (foe.mood === "lunge" && foe.own.spits && foe.own.down === null ? { act: "spit", t: foe.t } : doingOf(foe, "scuttle", "snap")),
};
