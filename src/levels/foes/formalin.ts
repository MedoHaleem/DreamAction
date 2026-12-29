import { deal } from "../blows";
import { gapTo, plainMind } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, floorAt, layZone, leadOn, lob, PLAIN, throwBolt } from "../world";
import { shapes } from "./formalin-shapes";
import { cracks, dangerOf, doingOf, isBroken, rupture, strikesAt, type Terror, whole } from "./night-terror";

/** The Formalin-Totem gets lighter with each jar that breaks, and quicker. Its flame below boils all three at once. */
export const FORMALIN = {
  pours: 0.1, jars: { most: 2, points: 26, hastens: 0.29 }, fluid: { kind: "formalin-fluid", r: 1.2, lasts: 3.5, slows: 0.65 },
  ampoule: { kind: "formalin-ampoule", weight: 17, apart: 1.5 }, puddle: { kind: "formalin-puddle", r: 1, warn: 0.5, lasts: 2.8, damage: 5, every: 1.1 },
  broken: 1.8, boils: { points: 28, own: 26, r: 3, push: 7 },
} as const;
interface Totem extends Terror {
  /** Jars that are broken, and what the next has taken. */
  jars: number;
  dented: number;
  spills: boolean;
}

export const formalin: FoeKind = {
  says: "Shattering its jars only makes it faster — shoot the flame below mid-pour to boil all three at once.",
  tune: {
    ...PLAIN, ranged: true, tall: 2.6, radius: 0.5, weakRadius: 0.17, faces: 0, health: 140, speed: 2.6, rise: 1.3,
    near: 11.5, ring: 7.2, windup: 0.86, lunge: 0.44, lungeSpeed: 0, reach: 0, stops: 0, damage: 11, rest: 1.35, flinch: 0.18, stagger: 0.8, kick: 1.2,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { ...whole(), jars: 0, dented: 0, spills: false } satisfies Totem),
  takes(_, foe: Foe<Totem>, blow) {
    cracks(foe, blow);
    const { own } = foe;
    if (!blow.weak && blow.by === "shot" && own.jars < FORMALIN.jars.most && (own.dented += blow.points) >= FORMALIN.jars.points) [own.jars, own.dented, own.spills] = [own.jars + 1, 0, true];
    return blow.points;
  },
  danger: dangerOf(0.86, FORMALIN.pours + 0.6),
  think(w, foe: Foe<Totem>, dt) {
    const { own } = foe;
    const { fluid, ampoule, puddle, boils, jars } = FORMALIN;
    if (own.spills) {
      own.spills = false;
      w.events.push({ kind: "own", what: "formalin cracks", x: foe.x, y: foe.y + 2.6 - own.jars * 0.55, z: foe.z });
      layZone(w, foe, foe, { kind: fluid.kind, r: fluid.r, warn: 0.3, lasts: fluid.lasts, damage: 0, slows: fluid.slows });
    }
    const broken = isBroken(w, foe, dt, {
      lasts: FORMALIN.broken,
      breaks() {
        rupture(w, foe, foe, boils.r, boils.points, boils.push);
        deal(w, foe, "rupture", { points: boils.own });
      },
    });
    if (broken || foe.health <= 0) return;
    if (foe.mood !== "lunge") {
      plainMind(w, foe, dt);
      const fast = 1 + own.jars * jars.hastens;
      [foe.vx, foe.vz] = [foe.vx * fast, foe.vz * fast];
      return;
    }
    if (!strikesAt(foe, FORMALIN.pours)) return;
    const seconds = clamp(0.5 + gapTo(w, foe) * 0.035, 0.6, 0.95);
    const to = leadOn(w, seconds, 0.6);
    to.y = floorAt(w, to) + 0.15;
    for (const side of [-1, 1]) {
      const from = ahead(foe, 0.3, side * 0.35, 1.9);
      throwBolt(w, foe, from, lob(from, ahead({ ...to, heading: foe.heading }, 0, side * ampoule.apart * 0.5), seconds, ampoule.weight), {
        kind: ampoule.kind, damage: formalin.tune.damage, r: 0.2, weight: ampoule.weight, lasts: seconds + 0.4, leaves: { by: foe.id, ...puddle },
      });
    }
  },
  doing: (foe) => doingOf(foe, "scuttle", "pour"),
};
