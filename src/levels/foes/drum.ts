import { face, go, isMoving, plainMind } from "../minds";
import { type FoeKind, headingTo, hurt, moodOf, PLAIN, sees } from "../world";
import { shapes } from "./drum-shapes";

/** Once the mallets clap shut the axle locks straight, even if he steps aside. */
export const drum: FoeKind = {
  says: "Once its mallets lock, it cannot turn — dodge the charge and shred its drumhead as it skids.",
  tune: {
    ...PLAIN, tall: 1.8, radius: 0.7, weakRadius: 0.2, health: 140, speed: 2.9, heavy: true,
    near: 9.2, ring: 5, windup: 0.95, lunge: 0.9, lungeSpeed: 11.6, reach: 1.08, stops: 0,
    damage: 14, rest: 1.85, kick: 0.45,
  },
  shapes,
  takes: (_, foe, { points, weak }) => weak && foe.mood === "rest" ? points * 1.25 : points,
  think(w, foe, dt) {
    const { tune } = drum;
    const { hero } = w;
    if (foe.mood !== "lunge") {
      // The winding handle slowly rights it after a skid, presenting the skin again.
      if (foe.mood === "rest" && foe.t > 0.36) face(foe, headingTo(foe, hero), dt, 0.09);
      plainMind(w, foe, dt);
      return;
    }
    const dx = hero.x - foe.x, dz = hero.z - foe.z;
    const front = dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading);
    const side = dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading);
    const contact = front > 0 && front < tune.reach && Math.abs(side) < tune.radius + 0.26 && Math.abs(hero.y - foe.y) < 1.25;
    const stopped = foe.t > 0.14 && foe.pace.ahead < tune.lungeSpeed * 0.3;
    if (stopped || foe.t >= tune.lunge || (contact && sees(w, foe, hero) && hurt(w, tune.damage, foe, 6))) {
      foe.vx = foe.vz = 0;
      foe.rests = tune.rest;
      moodOf(foe, "rest");
    } else go(foe, foe.heading, 1, 0, tune.lungeSpeed);
  },
  doing({ mood, t, pace }) {
    if (mood === "held" || mood === "chase") return { act: mood === "chase" && isMoving({ pace }) ? "roll" : "idle", t: null };
    return { act: mood === "lunge" ? "charge" : mood, t };
  },
};
