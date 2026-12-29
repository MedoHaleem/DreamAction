import { gapTo, go, isMoving, plainMind } from "../minds";
import { ahead, blow, type FoeKind, hurt, moodOf, sees } from "../world";
import { shapes } from "./harp-shapes";

/** The blades sweep inwards from both sides of the marked lane, then cross and stick. */
export const SHEAR = { shuts: 0.36, halfWidth: 0.78 } as const;

export const harp: FoeKind = {
  says: "Twin blades sweep inward from both sides — slip past the marked lane before the strings cross.",
  tune: {
    tall: 2.2, radius: 0.46, weakRadius: 0.215, faces: 0, health: 105, speed: 3.25,
    rise: 1, near: 4.55, ring: 5.5, windup: 0.94, lunge: 0.58, lungeSpeed: 10.85,
    stops: 1.04, reach: 1.25, damage: 14, rest: 1.54, flinch: 0.21, stagger: 0.96, kick: 1.15,
  },
  shapes,
  danger(foe) {
    if (foe.mood === "windup") return harp.tune.windup + SHEAR.shuts - foe.t;
    return foe.mood === "lunge" && !foe.struck ? SHEAR.shuts - foe.t : null;
  },
  think(w, foe, dt) {
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    const { tune } = harp;
    const rush = foe.t < SHEAR.shuts && gapTo(w, foe) > tune.stops;
    go(foe, foe.heading, rush ? 1 : 0, 0, tune.lungeSpeed);
    if (foe.t >= SHEAR.shuts && !foe.struck) {
      foe.struck = true;
      blow(w, foe, ahead(foe, 0.86, 0, 0.68));
      const dx = w.hero.x - foe.x, dz = w.hero.z - foe.z;
      const c = Math.cos(foe.heading), s = Math.sin(foe.heading);
      const front = dx * s + dz * c;
      if (front > 0 && front < tune.reach && Math.abs(dx * c - dz * s) < SHEAR.halfWidth && Math.abs(w.hero.y - foe.y) < 0.9 && sees(w, foe, w.hero, 0.68)) {
        hurt(w, tune.damage, foe, 4.5);
      }
    }
    if (foe.t >= tune.lunge) {
      foe.rests = tune.rest;
      moodOf(foe, "rest");
    }
  },
  doing({ mood, pace, t }) {
    if (mood === "held" || mood === "chase") return { act: mood === "chase" && isMoving({ pace }) ? "stride" : "idle", t: null };
    return { act: mood === "lunge" ? "shear" : mood, t };
  },
};
