import { plainMind } from "../minds";
import { type Foe, type FoeKind, PLAIN } from "../world";
import { shapes } from "./latchjaw-shapes";
import { cracks, dangerOf, doingOf, isBroken, isOpen, leapsOn, type Terror, whole } from "./night-terror";

/** Latch-Jaw is a door, and stops what a door stops, shots at its key as well, until it opens to grab. The key jams only while it stands open. */
export const LATCHJAW = { parts: 0.5, shield: 0.25, holds: 0.7, jams: 2.4 } as const;

export const latchjaw: FoeKind = {
  says: "It wears a locked door like a shield — wait until it opens to lunge, then shoot the key.",
  tune: {
    ...PLAIN, heavy: true, tall: 2.2, radius: 0.55, weakRadius: 0.16, faces: 1, health: 160, speed: 2.4, rise: 1.3,
    near: 3.9, ring: 4, windup: 0.85, lunge: 0.42, lungeSpeed: 8.2, reach: 1.5, stops: 1.1, damage: 13, rest: 1.4, flinch: 0.18, stagger: 0.9, kick: 0.4,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, blow, way) {
    const open = foe.own.down !== null || isOpen(foe, LATCHJAW.parts);
    cracks(foe, blow, LATCHJAW.parts);
    const fromFront = way[0] * Math.sin(foe.heading) + way[2] * Math.cos(foe.heading) < -0.2;
    return blow.points * (blow.bypasses || open || blow.by !== "shot" || !fromFront ? 1 : LATCHJAW.shield);
  },
  danger: dangerOf(0.85, 0.12),
  think(w, foe: Foe<Terror>, dt) {
    if (isBroken(w, foe, dt, { lasts: LATCHJAW.jams })) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (leapsOn(w, foe)) w.hero.snared = LATCHJAW.holds;
  },
  doing: (foe) => doingOf(foe, "walk", "grab"),
};
