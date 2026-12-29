import { gain } from "../hits";
import { plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, hurt, PLAIN } from "../world";
import { shapes } from "./confessor-shapes";
import { cracks, dangerOf, doingOf, isBefore, isBroken, isOpen, strikesAt, type Terror, whole } from "./night-terror";

/** The Whisper-Grille takes light out of him with its beam and keeps it in its lamp. Whoever breaks the lamp has it back, and a little more. */
export const CONFESSOR = { parts: 0.6, speaks: 0.08, reach: 13, half: 0.04, lattice: 0.5, siphons: 0.5, more: 0.35, broken: 2.2 } as const;
interface Box extends Terror {
  /** Stars it has taken. */
  holds: number;
}
const isParted = (foe: Foe<Box>): boolean => foe.own.down !== null || isOpen(foe, CONFESSOR.parts) || foe.mood === "lunge";

export const confessor: FoeKind = {
  says: "Its lattice softens lead until it parts to drain your light — break the lamp to reclaim your Candles.",
  tune: {
    ...PLAIN, heavy: true, ranged: true, tall: 2, radius: 0.62, weakRadius: 0.18, faces: 1, health: 155, speed: 2.7, rise: 1.3,
    near: 11, ring: 6.8, windup: 1, lunge: 0.45, lungeSpeed: 0, reach: 0, stops: 0, damage: 11, rest: 1.55, flinch: 0.2, stagger: 0.9, kick: 0.4,
  },
  shapes,
  veils: (foe: Foe<Box>) => !isParted(foe),
  starts: (_, foe) => void (foe.own = { ...whole(), holds: 0 } satisfies Box),
  takes(_, foe: Foe<Box>, one) {
    cracks(foe, one);
    return one.points * (one.weak || one.bypasses || one.by !== "shot" || foe.own.down !== null ? 1 : CONFESSOR.lattice);
  },
  danger: dangerOf(1, CONFESSOR.speaks),
  think(w, foe: Foe<Box>, dt) {
    const { own } = foe;
    const broken = isBroken(w, foe, dt, {
      lasts: CONFESSOR.broken,
      breaks() {
        gain(w, own.holds + CONFESSOR.more);
        own.holds = 0;
      },
    });
    if (broken) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, CONFESSOR.speaks)) return;
    blow(w, foe, ahead(foe, 0.6, 0, 1.2));
    if (!isBefore(w, foe, CONFESSOR.reach, CONFESSOR.half) || !hurt(w, confessor.tune.damage, foe)) return;
    const taken = Math.min(w.hero.lucidity, CONFESSOR.siphons);
    w.hero.lucidity -= taken;
    own.holds += taken;
  },
  doing: (foe) => doingOf(foe, "crawl", "penance"),
};
