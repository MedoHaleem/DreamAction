import { gapTo, plainMind } from "../minds";
import { ahead, aimAt, type Foe, type FoeKind, flatGap, moodOf, PLAIN, throwBolt } from "../world";
import { shapes } from "./earhorn-shapes";
import { cracks, dangerOf, doingOf, isBroken, rupture, stun, type Terror, whole } from "./night-terror";

/** The Eavesdropper records his shots and plays them back: the more he fires, the faster its rings come. */
export const EARHORN = {
  plays: [0.08, 0.26], ring: "earhorn-ring", speed: 8.5, hastens: 5, hears: { far: 20, each: 0.09, fades: 0.09 },
  broken: 2.3, feedback: { r: 4.5, seconds: 1.8, points: 10, push: 3 },
} as const;
interface Horn extends Terror {
  /** 0 to 1: how much it has heard. */
  heard: number;
  /** His shots as it last counted them. */
  shots: number;
  played: number;
}

export const earhorn: FoeKind = {
  says: "Every wasted shot speeds up its rings — make your aim count and crack it mid-cast to stun the room.",
  tune: {
    ...PLAIN, ranged: true, tall: 2, radius: 0.45, weakRadius: 0.18, faces: 1, health: 115, speed: 2.5, rise: 1.2,
    near: 12.5, ring: 7.5, windup: 0.92, lunge: 0.55, lungeSpeed: 0, reach: 0, stops: 0, damage: 13, rest: 1.5, flinch: 0.2, stagger: 0.8, kick: 1.4,
  },
  shapes,
  starts: (w, foe) => void (foe.own = { ...whole(), heard: 0, shots: w.fired, played: 0 } satisfies Horn),
  takes(_, foe: Foe<Horn>, blow) {
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.92, EARHORN.plays[0] + 0.4),
  think(w, foe: Foe<Horn>, dt) {
    const { own } = foe;
    const { hears, feedback, plays } = EARHORN;
    if (gapTo(w, foe) < hears.far) own.heard = Math.min(1, own.heard + (w.fired - own.shots) * hears.each);
    own.shots = w.fired;
    own.heard = Math.max(0, own.heard - hears.fades * dt);
    const broken = isBroken(w, foe, dt, {
      lasts: EARHORN.broken,
      breaks() {
        const near = w.foes.filter((other) => other !== foe && flatGap(other, foe) < feedback.r && Math.abs(other.y - foe.y) < 2.5);
        rupture(w, foe, foe, feedback.r, feedback.points, feedback.push);
        for (const other of near) if (w.foes.includes(other)) stun(other, feedback.seconds);
        own.heard = 0;
      },
    });
    if (broken) return;
    if (foe.mood !== "lunge") {
      own.played = 0;
      return plainMind(w, foe, dt);
    }
    [foe.vx, foe.vz] = [0, 0];
    if (own.played < plays.length && foe.t >= plays[own.played]!) {
      own.played++;
      foe.struck = true;
      const from = ahead(foe, 0.75, 0, 1.55);
      throwBolt(w, foe, from, aimAt(from, { x: w.hero.x, y: w.hero.y + 1.1, z: w.hero.z }, EARHORN.speed + own.heard * EARHORN.hastens), { kind: EARHORN.ring, damage: earhorn.tune.damage, r: 0.42, lasts: 2.2, push: 2 });
    }
    if (foe.t < earhorn.tune.lunge) return;
    foe.rests = earhorn.tune.rest;
    own.heard *= 0.4;
    moodOf(foe, "rest");
  },
  doing: (foe) => doingOf(foe, "walk", "play"),
};
