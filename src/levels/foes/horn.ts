import { gapTo, hover, type Plain, plainMind } from "../minds";
import { ahead, type FoeKind, throwBolt } from "../world";
import { shapes } from "./horn-shapes";

export const FAN = { kind: "horn-peal", speed: 10.5, spread: 0.18, radius: 0.175, up: 0.55, front: 0.44 } as const;

const volley: Plain = {
  strikes(w, foe) {
    // The bell, not the player's new position, sets the centreline after the last part of the warning.
    const from = ahead(foe, FAN.front, 0, FAN.up);
    const slope = (w.hero.y + 1.05 - from.y) / Math.max(1, gapTo(w, foe) - FAN.front);
    const flat = FAN.speed / Math.sqrt(1 + slope * slope);
    for (let i = -2; i <= 2; i++) {
      const heading = foe.heading + i * FAN.spread;
      throwBolt(w, foe, from, { vx: Math.sin(heading) * flat, vz: Math.cos(heading) * flat, vy: slope * flat }, {
        kind: FAN.kind, damage: horn.tune.damage, health: 6, r: FAN.radius, lasts: 2.3, push: 2,
      });
    }
    foe.side = foe.side === 1 ? -1 : 1;
  },
};

export const horn: FoeKind = {
  says: "A brass horn drifting overhead — weave between its five peals or shoot the notes from the air.",
  tune: {
    tall: 1.2, radius: 0.43, weakRadius: 0.19, faces: 1, flies: true, ranged: true, health: 78, speed: 2.8,
    rise: 0.92, near: 13.5, ring: 8.6, windup: 0.94, lunge: 0.43, lungeSpeed: 0,
    stops: 0, reach: 0, damage: 10, rest: 1.64, flinch: 0.22, stagger: 1.05, kick: 2.1,
  },
  shapes,
  think(w, foe, dt) {
    plainMind(w, foe, dt, volley);
    const tired = foe.mood === "rest" || foe.mood === "stagger";
    const height = tired ? 0.42 : foe.mood === "chase" ? 1.25 + 0.3 * Math.sin(w.dream * 2.7 + foe.id) : 1.05;
    hover(w, foe, height, dt);
  },
  doing({ mood, t }) {
    if (mood === "held" || mood === "chase") return { act: mood === "held" ? "idle" : "fly", t: null };
    return { act: mood === "lunge" ? "peal" : mood, t };
  },
};
