import { go, isMoving, plainMind } from "../minds";
import { ahead, blow, type FoeKind, hurt, moodOf, sees } from "../world";
import { shapes } from "./metronome-shapes";

/** The escapement releases once. Nothing in the spring forward hurts until the teeth meet. */
export const SNAP = 0.24;

export const metronome: FoeKind = {
  says: "It ticks toward you in sudden jerks — sidestep the snap and strike while the spring resets.",
  tune: {
    tall: 1.5, radius: 0.38, weakRadius: 0.185, faces: 1, health: 66, speed: 4.55,
    rise: 0.75, near: 3.15, ring: 3.85, windup: 0.67, lunge: 0.4, lungeSpeed: 11.5,
    stops: 0.82, reach: 0.97, damage: 11, rest: 1.46, flinch: 0.18, stagger: 0.81, kick: 1.75,
  },
  shapes,
  danger(foe) {
    if (foe.mood === "windup") return metronome.tune.windup + SNAP - foe.t;
    return foe.mood === "lunge" && !foe.struck ? SNAP - foe.t : null;
  },
  think(w, foe, dt) {
    if (foe.mood !== "lunge") {
      plainMind(w, foe, dt);
      // Each tick advances the escapement; it almost catches, then springs past its usual pace.
      if (foe.mood === "chase") {
        const pace = 1 + 0.32 * Math.cos(2 * (w.dream * 15 + foe.id));
        foe.vx *= pace;
        foe.vz *= pace;
      }
      return;
    }
    const { tune } = metronome;
    const dx = w.hero.x - foe.x, dz = w.hero.z - foe.z;
    const c = Math.cos(foe.heading), s = Math.sin(foe.heading);
    const front = dx * s + dz * c;
    const running = foe.t < SNAP && Math.hypot(dx, dz) > tune.stops;
    go(foe, foe.heading, running ? 1 : 0, 0, tune.lungeSpeed);
    if (foe.t >= SNAP && !foe.struck) {
      foe.struck = true;
      blow(w, foe, ahead(foe, 0.6, 0, 0.52));
      if (front > 0 && front < tune.reach && Math.abs(dx * c - dz * s) < 0.64 && Math.abs(foe.y - w.hero.y) < 0.74 && sees(w, foe, w.hero, 0.52)) {
        hurt(w, tune.damage, foe, 2.8);
      }
    }
    if (foe.t >= tune.lunge) {
      foe.rests = tune.rest;
      moodOf(foe, "rest");
    }
  },
  doing({ mood, pace, t }) {
    if (mood === "held" || mood === "chase") return { act: mood === "chase" && isMoving({ pace }) ? "skitter" : "idle", t: null };
    return { act: mood === "lunge" ? "snap" : mood, t };
  },
};
