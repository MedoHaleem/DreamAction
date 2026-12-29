import { kindOf } from "../bars";
import { isAloft } from "../hits";
import { gapTo, plainMind } from "../minds";
import { ahead, blow, type Foe, type FoeKind, flatGap, headingTo, hurt, PLAIN, type World } from "../world";
import { shapes } from "./locket-shapes";
import { cracks, dangerOf, doingOf, haul, isBefore, isBroken, strikesAt, type Terror, whole } from "./night-terror";

/** The Hair-Locket keeps what is dear to it: it draws hurt nightmares behind itself, and its open lid covers its left side. */
export const LOCKET = { lashes: 0.13, reach: 5, half: 0.34, drags: 2.6, lid: 0.3, broken: 2.4, saves: { near: 8, below: 0.5, speed: 1.9 } } as const;
interface Keeper extends Terror {
  /** Whom it has on its hair now. */
  holds: number | null;
}

/** Whoever is badly hurt nearby comes behind its back. */
function save(w: World, foe: Foe<Keeper>): void {
  const { near, below, speed } = LOCKET.saves;
  foe.own.holds = null;
  if (foe.mood !== "chase") return;
  const back = ahead(foe, -1.6);
  const one = w.foes.find((other) => {
    const { tune, boss } = kindOf(other);
    return other !== foe && other.who !== "locket" && !boss && !tune.rooted && !isAloft(other) && other.mood !== "held" && other.mood !== "lunge"
      && other.health < tune.health * below && flatGap(other, foe) < near && flatGap(other, w.hero) < gapTo(w, foe) + 0.5 && Math.abs(other.y - foe.y) < 1;
  });
  if (!one) return;
  foe.own.holds = one.id;
  if (Math.hypot(one.kx, one.kz) > speed) return;
  const way = headingTo(one, back);
  [one.kx, one.kz] = [Math.sin(way) * speed, Math.cos(way) * speed];
}

export const locket: FoeKind = {
  says: "It shields its left behind brass and drags wounded kin to safety — crack it as it lashes.",
  tune: {
    ...PLAIN, heavy: true, tall: 2.2, radius: 0.65, weakRadius: 0.17, faces: 1, health: 165, speed: 2.3, rise: 1.3,
    near: 4.6, ring: 4.6, windup: 0.85, lunge: 0.5, lungeSpeed: 0, reach: LOCKET.reach, stops: 0, damage: 13, rest: 1.45, flinch: 0.18, stagger: 0.9, kick: 0.4,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { ...whole(), holds: null } satisfies Keeper),
  takes(_, foe: Foe<Keeper>, one, way) {
    cracks(foe, one);
    // Its left is +x of its own: a shot from there flies the other way.
    const fromLeft = way[0] * Math.cos(foe.heading) - way[2] * Math.sin(foe.heading) < -0.6;
    return one.points * (fromLeft && !one.weak && !one.bypasses && one.by === "shot" && foe.own.down === null ? LOCKET.lid : 1);
  },
  danger: dangerOf(0.85, LOCKET.lashes),
  think(w, foe: Foe<Keeper>, dt) {
    if (isBroken(w, foe, dt, { lasts: LOCKET.broken, breaks: () => void (foe.own.holds = null) })) return;
    save(w, foe);
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, LOCKET.lashes)) return;
    blow(w, foe, ahead(foe, 2.5, 0, 0.5));
    if (isBefore(w, foe, LOCKET.reach, LOCKET.half) && hurt(w, locket.tune.damage, foe)) haul(w, foe, Math.max(LOCKET.drags, gapTo(w, foe) - 1.6));
  },
  doing: (foe) => doingOf(foe, "crawl", "lash"),
};
