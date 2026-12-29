import { plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, hurt, layZone, PLAIN } from "../world";
import { cracks, dangerOf, doingOf, isBefore, isBroken, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./warder-shapes";

/** The Night-Nurse glides as evenly as any other; only what is drawn of her moves in jerks. Her glass breaks, and the quicksilver out of it is slippery. */
export const WARDER = { cuts: 0.12, half: 1.15, broken: 2.2, open: 1.5, mercury: { kind: "warder-mercury", r: 1.15, lasts: 3, slows: 0.55 } } as const;

export const warder: FoeKind = {
  says: "Don't step in her spilled quicksilver — shatter her glass as she winds up to cleave.",
  tune: {
    ...PLAIN, tall: 2.5, radius: 0.42, weakRadius: 0.17, faces: 1, health: 120, speed: 3.9, rise: 1.1,
    near: 2.7, ring: 4.4, windup: 0.75, lunge: 0.36, lungeSpeed: 6, reach: 2.05, stops: 1.15, damage: 14, rest: 1.1, flinch: 0.17, stagger: 0.7, kick: 1.6,
  },
  shapes,
  starts: (_, foe) => void (foe.own = whole()),
  takes(_, foe: Foe<Terror>, one) {
    cracks(foe, one);
    return one.points * (foe.own.down !== null ? WARDER.open : 1);
  },
  danger: dangerOf(0.75, WARDER.cuts),
  think(w, foe: Foe<Terror>, dt) {
    if (isBroken(w, foe, dt, { lasts: WARDER.broken })) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    const { tune } = warder;
    const { mercury } = WARDER;
    const was = foe.t;
    if (strikesAt(foe, WARDER.cuts)) {
      const at = ahead(foe, 1.3, 0, 0);
      blow(w, foe, at);
      if (isBefore(w, foe, tune.reach, WARDER.half)) hurt(w, tune.damage, foe, 4);
      layZone(w, foe, at, { kind: mercury.kind, r: mercury.r, warn: 0.25, lasts: mercury.lasts, damage: 0, slows: mercury.slows });
    } else if (was < WARDER.cuts) [foe.vx, foe.vz] = [Math.sin(foe.heading) * tune.lungeSpeed, Math.cos(foe.heading) * tune.lungeSpeed];
  },
  doing: (foe) => doingOf(foe, "walk", "cleave"),
};
