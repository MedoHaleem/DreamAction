import { gapTo, go, plainMind, type Plain } from "../minds";
import { ahead, clamp, floorAt, type FoeKind, leadOn, lob, PLAIN, throwBolt } from "../world";
import { shapes } from "./organ-shapes";

export const SHELL = "organ-shell";
export const ECHO = "organ-echo";

/** Five pipes rake a line across his path. Running towards or away from it beats the whole chord. */
const volley: Plain = {
  strikes(w, foe) {
    const flight = clamp(0.61 + gapTo(w, foe) * 0.034, 0.84, 1.28);
    const target = leadOn(w, flight, 0.65);
    target.y = floorAt(w, target);
    for (let pipe = -2; pipe <= 2; pipe++) {
      const from = ahead(foe, 0.31, pipe * 0.37, 2.68 - Math.abs(pipe) * 0.2);
      const to = ahead({ ...target, heading: foe.heading }, 0, pipe * 1.86);
      throwBolt(w, foe, from, lob(from, to, flight, 19), {
        kind: SHELL, r: 0.19, weight: 19, damage: organ.tune.damage, lasts: flight + 0.16, push: 3,
        leaves: { by: foe.id, kind: ECHO, r: 1.07, warn: 0.72, lasts: 0.28, every: null, damage: 10, push: 2 },
      });
    }
  },
};

export const organ: FoeKind = {
  says: "Five pipes rake across your path — dash forward or back through the chord, then strike its rose.",
  tune: {
    ...PLAIN, heavy: true, ranged: true, tall: 2.8, radius: 0.65, weakRadius: 0.195, health: 180, speed: 1.35,
    rise: 1.22, near: 19, ring: 11, windup: 1.24, lunge: 0.5, lungeSpeed: 0, stops: 0, damage: 13, rest: 2.3, kick: 0.28,
  },
  shapes,
  // The rose is backed by armour until the bellows have emptied.
  takes: (_, foe, { points, weak }) => weak && foe.mood === "rest" ? points * 1.5 : points,
  think(w, foe, dt) {
    plainMind(w, foe, dt, volley);
    // No strafing on the short piston legs: it marches to range and sets its feet.
    if (foe.mood === "chase") {
      const forward = foe.vx * Math.sin(foe.heading) + foe.vz * Math.cos(foe.heading);
      go(foe, foe.heading, 1, 0, forward);
    }
  },
  doing({ mood, t, pace }) {
    if (mood === "held" || mood === "chase") return { act: mood === "chase" && Math.abs(pace.ahead) > 0.2 ? "walk" : "idle", t: null };
    return { act: mood === "lunge" ? "volley" : mood, t };
  },
};
