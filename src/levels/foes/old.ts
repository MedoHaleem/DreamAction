import { KINDS, PURSUER, RING } from "../../arena/kinds";
import { SHAPES } from "../../arena/shapes";
import { firstShotMissOffset } from "../ai";
import { isMoving, plainMind } from "../minds";
import { ahead, aimAt, blow, type Foe, type FoeKind, flatGap, headingTo, hurt, moodOf, tell, throwBolt } from "../world";

/** The arena's four nightmares on a ground with heights. Their numbers and models are the arena's own. */

export const intruder: FoeKind = {
  says: "A pale shape slipping through the threshold — strike its face before the blade swings.",
  tune: { ...KINDS.intruder, tall: 2 },
  shapes: SHAPES.intruder,
  think: plainMind,
  doing: (foe) => {
    const { mood, t } = foe;
    if (mood === "chase" || mood === "held") return { act: mood === "chase" && isMoving(foe) ? "glide" : "idle", t: null };
    return { act: mood === "lunge" ? "slash" : mood, t };
  },
};

export const teeth: FoeKind = {
  says: "Small jaws scuttling in packs — drop them fast before they leap at your ankles.",
  tune: { ...KINDS.teeth, tall: 0.8 },
  shapes: SHAPES.teeth,
  think: plainMind,
  doing: (foe) => {
    const { mood, t } = foe;
    if (mood === "chase" || mood === "held") return { act: mood === "chase" && isMoving(foe) ? "scuttle" : "idle", t: null };
    if (mood === "rest") return t < 0.3 ? { act: "bite", t } : { act: "rest", t: t - 0.3 };
    return { act: mood === "lunge" ? "leap" : mood, t };
  },
};

export const phone: FoeKind = {
  says: "It lingers out of reach and hurls rings of sound — answer straight down the receiver.",
  tune: { ...KINDS.phone, tall: 1.9, ranged: true },
  shapes: SHAPES.phone,
  think: (w, foe, dt) => plainMind(w, foe, dt, {
    strikes: () => {
      const from = ahead(foe, 0.4, 0, RING.up);
      const way = aimAt(from, { x: w.hero.x, y: w.hero.y + 1.2, z: w.hero.z }, RING.speed);
      const offset = firstShotMissOffset(w, foe);
      if (offset !== 0) {
        const c = Math.cos(offset);
        const s = Math.sin(offset);
        const [vx, vz] = [way.vx, way.vz];
        way.vx = vx * c + vz * s;
        way.vz = -vx * s + vz * c;
      }
      throwBolt(w, foe, from, way, { kind: "ring", damage: KINDS.phone.damage, r: RING.radius, lasts: RING.lasts });
    },
  }),
  doing: (foe) => {
    const { mood, t } = foe;
    if (mood === "chase" || mood === "held" || mood === "rest") return { act: mood === "chase" && isMoving(foe) ? "drift" : "idle", t: null };
    return { act: mood === "lunge" ? "ring" : mood, t };
  },
};

interface Giant {
  slams: boolean;
}
/** Seconds of the kneel after which he only gets up again: that also serves after a slam. */
const GETS_UP = 1.6;
export const pursuer: FoeKind = {
  says: "Iron plating blunts your shots from the front — slip past its charge and strike its back.",
  tune: { ...KINDS.pursuer, tall: 2.6, heavy: true },
  shapes: SHAPES.pursuer,
  starts: (_, foe) => void (foe.own = { slams: false } satisfies Giant),
  takes: (_, foe, { points, weak, by, bypasses }, way) => (weak || bypasses || by !== "shot" || way[0] * Math.sin(foe.heading) + way[2] * Math.cos(foe.heading) > -0.2 ? points : points * PURSUER.front),
  danger: (foe) => (foe.mood === "windup" ? (foe.own.slams ? PURSUER.raise : KINDS.pursuer.windup) - foe.t : null),
  think(w, foe: Foe<Giant>, dt) {
    const { tune } = pursuer;
    const { hero } = w;
    const { slams } = foe.own;
    const gap = flatGap(foe, hero);
    if (foe.mood === "chase" && gap < PURSUER.close) foe.own.slams = true;
    else if (foe.mood === "chase") foe.own.slams = false;
    if (foe.mood === "windup" && slams && foe.t >= PURSUER.raise) {
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      return;
    }
    if (foe.mood !== "lunge") {
      plainMind(w, foe, dt, { ready: () => foe.t > 0.8 });
      return;
    }
    [foe.vx, foe.vz] = [0, 0];
    if (slams) {
      const fists = ahead(foe, PURSUER.slamAhead);
      if (!foe.struck && foe.t >= PURSUER.hurts[0]) {
        foe.struck = true;
        blow(w, foe, fists);
        if (flatGap(fists, hero) < PURSUER.slamReach && Math.abs(hero.y - foe.y) < 1.4) hurt(w, tune.damage, foe, 5);
      }
      if (foe.t < PURSUER.slam) return;
      moodOf(foe, "rest");
      foe.rests = tune.rest;
      return;
    }
    [foe.vx, foe.vz] = [Math.sin(foe.heading) * tune.lungeSpeed, Math.cos(foe.heading) * tune.lungeSpeed];
    if (!foe.struck && gap < tune.reach && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, tune.damage, foe, 7);
    // A charge ends where a wall or an edge holds him: he runs himself to a stop.
    const held = foe.t > 0.2 && foe.pace.ahead < tune.lungeSpeed * 0.35;
    if (foe.t < tune.lunge && !foe.struck && !held) return;
    const missed = !foe.struck;
    moodOf(foe, "rest");
    foe.rests = missed ? PURSUER.kneel : tune.rest;
  },
  doing(foe: Foe<Giant>) {
    const { mood, t, rests } = foe;
    const { slams } = foe.own;
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": return { act: isMoving(foe) ? "walk" : "idle", t: null };
      case "windup": return { act: slams ? "raise" : "windup", t };
      case "lunge": return slams ? { act: "slam", t } : { act: "charge", t: null };
      case "rest": return rests > 2 ? { act: "kneel", t } : slams ? { act: "kneel", t: t + GETS_UP } : { act: "idle", t: null };
      default: return { act: mood, t };
    }
  },
};
export { headingTo };
