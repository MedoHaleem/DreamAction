import { kindOf } from "../bars";
import { deal } from "../blows";
import { isAloft } from "../hits";
import { plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, flatGap, hurt, moodOf, PLAIN, type World } from "../world";
import { cracks, dangerOf, doingOf, haul, isBefore, isBroken, strikesAt, type Terror, whole } from "./night-terror";
import { shapes } from "./wellwalker-shapes";

/** The Well-Crawler is a pit that walks. Whichever nightmare is thrown against its rim goes in, and it does not ask whose side that one is on. */
export const WELL = { lashes: 0.13, reach: 3.6, half: 1.05, drags: 1.7, holds: 0.35, broken: 2.3, open: 1.5, swallows: { points: 35, fast: 1.1, again: 3 } } as const;
interface Pit extends Terror {
  /** Whom it had, and seconds until it may have them again. */
  had: Map<number, number>;
}

function swallow(w: World, foe: Foe<Pit>, dt: number): void {
  const { had } = foe.own;
  const { swallows } = WELL;
  for (const [id, left] of had) left > dt ? had.set(id, left - dt) : had.delete(id);
  for (const other of [...w.foes]) {
    const { tune, boss } = kindOf(other);
    if (other === foe || boss || tune.flies || tune.rooted || had.has(other.id) || isAloft(other) || other.mood === "held" || Math.abs(other.y - foe.y) > 0.8) continue;
    if (flatGap(other, foe) > wellwalker.tune.radius + tune.radius + 0.35 || Math.hypot(other.kx, other.kz) < swallows.fast) continue;
    had.set(other.id, swallows.again);
    w.events.push({ kind: "own", what: "wellwalker swallows", x: foe.x, y: foe.y + 0.6, z: foe.z });
    if (!deal(w, other, "rupture", { points: swallows.points }).ended) moodOf(other, "stagger");
  }
}

export const wellwalker: FoeKind = {
  says: "Keep clear of its dragging ropes — or knock other nightmares straight into its hungry rim.",
  tune: {
    ...PLAIN, heavy: true, tall: 0.9, radius: 1.05, weakRadius: 0.2, faces: 0, health: 170, speed: 2.5, rise: 1.4,
    near: 3.3, ring: 4.2, windup: 0.9, lunge: 0.5, lungeSpeed: 0, reach: WELL.reach, stops: 0, damage: 12, rest: 1.45, flinch: 0.18, stagger: 0.9, kick: 0.3,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { ...whole(), had: new Map() } satisfies Pit),
  takes(_, foe: Foe<Pit>, one) {
    cracks(foe, one);
    return one.points * (foe.own.down !== null ? WELL.open : 1);
  },
  danger: dangerOf(0.9, WELL.lashes),
  think(w, foe: Foe<Pit>, dt) {
    if (foe.mood !== "rise") swallow(w, foe, dt);
    if (isBroken(w, foe, dt, { lasts: WELL.broken })) return;
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, WELL.lashes)) return;
    blow(w, foe, ahead(foe, 2.2, 0, 0.4));
    if (!isBefore(w, foe, WELL.reach, WELL.half) || !hurt(w, wellwalker.tune.damage, foe)) return;
    // The ropes bring him as far as the rim.
    haul(w, foe, WELL.drags);
    w.hero.snared = Math.max(w.hero.snared, WELL.holds);
  },
  doing: (foe) => doingOf(foe, "slide", "lash"),
};
