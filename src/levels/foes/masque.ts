import { hover, plainMind, type Plain } from "../minds";
import { floorAt, type FoeKind, layZone, leadOn, PLAIN, sees } from "../world";
import { shapes } from "./masque-shapes";

export const HUSH = "masque-hush";

const trap: Plain = {
  strikes(w, foe) {
    if (!sees(w, foe, w.hero, 0.8)) return;
    const at = leadOn(w, 0.45);
    at.y = floorAt(w, at);
    layZone(w, foe, at, { kind: HUSH, r: 1.78, warn: 0.92, lasts: 2, damage: masque.tune.damage });
  },
};

/** A seal catches only once. Breaking the mask lifts any seal still on the floor. */
export const masque: FoeKind = {
  says: "Its seals silence your Cards if they snap shut — shatter the mask to lift them all.",
  tune: {
    ...PLAIN, flies: true, ranged: true, tall: 1.4, radius: 0.42, weakRadius: 0.155, health: 75, speed: 2.55,
    near: 15, ring: 8.5, windup: 0.8, lunge: 0.38, lungeSpeed: 0, stops: 0, damage: 9, rest: 1.7, kick: 1.6,
  },
  shapes,
  think(w, foe, dt) {
    // Zones resolve after all minds. A zero hit clock means this seal actually hurt him last step,
    // not just that he crossed it during the safe part of a dive.
    for (const seal of w.zones) {
      if (seal.by !== foe.id || seal.kind !== HUSH || seal.hit !== 0) continue;
      if (!w.blanket) w.hero.bound = Math.max(w.hero.bound, 2.5);
      seal.t = seal.warn + seal.lasts;
    }
    plainMind(w, foe, dt, trap);
    const lift = foe.mood === "stagger" || foe.mood === "rest" ? 0.25 : 0.7;
    hover(w, foe, lift + 0.09 * Math.sin(w.dream * 2.8 + foe.id), dt);
  },
  falls(w, foe) {
    w.zones = w.zones.filter((zone) => zone.by !== foe.id || zone.kind !== HUSH);
  },
  doing({ mood, t }) {
    if (mood === "held" || mood === "chase") return { act: mood === "chase" ? "drift" : "idle", t: null };
    return { act: mood === "lunge" ? "seal" : mood, t };
  },
};
