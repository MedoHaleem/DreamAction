import { gapTo, plainMind } from "../minds";
import { ahead, type Foe, type FoeKind, inZone, layZone, moodOf, PLAIN, sees } from "../world";
import { cracks, dangerOf, doingOf, isBroken, leapsOn, rupture, type Terror, whole } from "./night-terror";
import { shapes } from "./sootling-shapes";

/** The Flue-Crawler is a chimney pot until he comes near. The soot it coughs hides whoever stands in it, and burns when its throat is hit inside it. */
export const SOOTLING = { wakes: 9, coughs: 0.05, soot: { kind: "sootling-soot", r: 3.2, lasts: 4.5 }, broken: 1.6, burns: { points: 24, push: 5 } } as const;
interface Pot extends Terror {
  hides: boolean;
  coughed: boolean;
}

export const sootling: FoeKind = {
  says: "Count the chimneys before you cross — crack its throat inside its own soot to ignite the cloud.",
  tune: {
    ...PLAIN, tall: 1.5, radius: 0.5, weakRadius: 0.16, faces: 1, health: 125, speed: 4.5, rise: 0.9,
    near: 4.3, ring: 5, windup: 0.72, lunge: 0.42, lungeSpeed: 9.5, reach: 1.45, stops: 1.1, damage: 12, rest: 1.15, flinch: 0.17, stagger: 0.7, kick: 1.5,
  },
  shapes,
  veils: (foe: Foe<Pot>) => foe.own.hides,
  starts: (_, foe, { hides = false }) => void (foe.own = { ...whole(), hides: hides === true, coughed: false } satisfies Pot),
  takes(_, foe: Foe<Pot>, blow) {
    foe.own.hides = false;
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.72, 0.12),
  think(w, foe: Foe<Pot>, dt) {
    const { own } = foe;
    const { soot, burns } = SOOTLING;
    const broken = isBroken(w, foe, dt, {
      lasts: SOOTLING.broken,
      breaks() {
        const clouds = w.zones.filter((zone) => zone.kind === soot.kind && inZone(zone, foe, 0.3));
        for (const cloud of clouds) {
          w.events.push({ kind: "own", what: "sootling burns", x: cloud.x, y: cloud.y + 0.8, z: cloud.z });
          rupture(w, foe, cloud, soot.r, burns.points, burns.push);
        }
        w.zones = w.zones.filter((zone) => !clouds.includes(zone));
      },
    });
    if (broken) return;
    if (own.hides && foe.mood !== "rise") {
      [foe.vx, foe.vz, foe.lost] = [0, 0, 0];
      if (gapTo(w, foe) > SOOTLING.wakes || !sees(w, foe, w.hero)) return;
      own.hides = false;
      moodOf(foe, "chase");
    }
    if (foe.mood !== "lunge") {
      own.coughed = false;
      return plainMind(w, foe, dt);
    }
    if (!own.coughed && foe.t >= SOOTLING.coughs) {
      own.coughed = true;
      layZone(w, foe, ahead(foe, 1.6), { kind: soot.kind, r: soot.r, warn: 0, lasts: soot.lasts, damage: 0 });
    }
    leapsOn(w, foe, 3);
  },
  doing: (foe: Foe<Pot>) => (foe.own.hides && foe.mood === "chase" ? { act: "hide", t: null } : doingOf(foe, "scuttle", "sweep")),
};
