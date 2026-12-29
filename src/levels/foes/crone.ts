import { footing } from "../ground";
import { plainMind } from "../minds";
import { ahead, type Foe, type FoeKind, inZone, isSafe, layZone, PLAIN, type World } from "../world";
import { shapes } from "./crone-shapes";
import { cracks, dangerOf, doingOf, isBroken, leapsOn, type Terror, whole } from "./night-terror";

/** The Needle-Crone comes on in lurches, as her chair rocks, and strings yarn behind him before she leaps. At the end of her backward swing it takes little to tip her over. */
export const CRONE = { rocks: 0.95, yarn: { kind: "crone-yarn", hw: 1.4, hd: 0.16, warn: 0.5, lasts: 6, beyond: 1.9, most: 3, holds: 0.45 }, broken: 2.3 } as const;
interface Rocker extends Terror {
  /** Seconds of her rocking. */
  rocked: number;
}

function strings(w: World, foe: Foe<Rocker>): void {
  const { yarn } = CRONE;
  const { hero } = w;
  const at = ahead({ x: hero.x, y: hero.y, z: hero.z, heading: foe.heading }, yarn.beyond);
  const under = footing(w, at, 0.6);
  const own = w.zones.filter((zone) => zone.kind === yarn.kind && zone.by === foe.id);
  if (!under || own.length >= yarn.most) return;
  layZone(w, foe, { ...at, y: under.y }, { kind: yarn.kind, hw: yarn.hw, hd: yarn.hd, turn: foe.heading, warn: yarn.warn, lasts: yarn.lasts, damage: 0, slows: 0.6, tall: 0.5 });
}
/** Whoever walks into a thread is held by it once, and it is gone. */
function snag(w: World, foe: Foe): void {
  for (const zone of w.zones) {
    if (zone.kind !== CRONE.yarn.kind || zone.by !== foe.id || zone.t < zone.warn || isSafe(w.hero) || !inZone(zone, w.hero, 0.12)) continue;
    zone.t = zone.warn + zone.lasts;
    w.hero.snared = Math.max(w.hero.snared, CRONE.yarn.holds);
    w.events.push({ kind: "own", what: "crone snags", x: zone.x, y: zone.y + 0.2, z: zone.z });
  }
}

export const crone: FoeKind = {
  says: "Watch for the yarn she strings behind your boots — strike her as she rocks back to leap.",
  tune: {
    ...PLAIN, tall: 2.1, radius: 0.55, weakRadius: 0.17, faces: 1, health: 130, speed: 3.6, rise: 1.2,
    near: 4.4, ring: 4.9, windup: 0.8, lunge: 0.44, lungeSpeed: 9.4, reach: 1.7, stops: 1.2, damage: 14, rest: 1.3, flinch: 0.17, stagger: 0.8, kick: 1.1,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { ...whole(), rocked: 0 } satisfies Rocker),
  takes(_, foe: Foe<Rocker>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.8, 0.12),
  think(w, foe: Foe<Rocker>, dt) {
    snag(w, foe);
    if (isBroken(w, foe, dt, { lasts: CRONE.broken })) return;
    if (foe.mood === "lunge") return void leapsOn(w, foe, 4);
    const was = foe.mood;
    plainMind(w, foe, dt);
    if (was === "chase" && (foe.mood as string) === "windup") strings(w, foe);
    if (foe.mood !== "chase") return;
    // Two halves of a rock: a lurch forward, and a pause as she swings back.
    foe.own.rocked += dt;
    const lurch = Math.max(0, Math.sin((foe.own.rocked / CRONE.rocks) * Math.PI * 2)) * Math.PI * 0.95;
    [foe.vx, foe.vz] = [foe.vx * lurch, foe.vz * lurch];
  },
  falls: (w, foe) => void (w.zones = w.zones.filter((zone) => zone.kind !== CRONE.yarn.kind || zone.by !== foe.id)),
  doing: (foe) => doingOf(foe, "rock", "skewer"),
};
