import { gapTo, go, hover, plainMind } from "../minds";
import { type Foe, type FoeKind, headingTo, hurt, moodOf, PLAIN, sees, turnTo, type World } from "../world";
import { shapes } from "./eyewall-shapes";
import { cracks, dangerOf, doingOf, isBefore, isBroken, rupture, strikesAt, type Terror, whole } from "./night-terror";

/** The Stare-Wall lives on being looked at: whoever keeps his aim on it loses his steady hand. Until he comes near, it is wallpaper. */
export const EYEWALL = {
  stares: 0.1, reach: 11.5, half: 0.4, looks: { seconds: 0.9, far: 14, wide: 0.75, shakes: 0.3 }, shakes: 1.8, hangs: 8.5, flutters: 0.28,
  broken: 1.9, rolls: { seconds: 0.75, speed: 7, reach: 0.7, points: 14, push: 9 },
} as const;
interface Wall extends Terror {
  /** Still flat on its wall. */
  hangs: boolean;
  /** Seconds he has kept his aim on it. */
  seen: number;
  bowled: number[];
}
/** Whether he aims at it. */
function isLookedAt(w: World, foe: Foe): boolean {
  const { looks } = EYEWALL;
  const gap = gapTo(w, foe);
  return gap < looks.far && Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, foe))) < Math.atan(looks.wide / gap) && sees(w, foe, w.hero);
}

export const eyewall: FoeKind = {
  says: "Don't linger in your sights on the wallpaper — break its staring eye as it gathers to glare.",
  tune: {
    ...PLAIN, flies: true, ranged: true, tall: 2.3, radius: 0.55, weakRadius: 0.17, faces: 1, health: 85, speed: 3.1, rise: 1,
    near: 10.5, ring: 7, windup: 0.9, lunge: 0.36, lungeSpeed: 0, reach: 0, stops: 0, damage: 10, rest: 1.5, flinch: 0.18, stagger: 0.7, kick: 1.8,
  },
  shapes,
  starts: (_, foe, { hangs = false }) => void (foe.own = { ...whole(), hangs: hangs === true, seen: 0, bowled: [] } satisfies Wall),
  takes(_, foe: Foe<Wall>, blow) {
    foe.own.hangs = false;
    cracks(foe, blow);
    return blow.points;
  },
  danger: dangerOf(0.9, EYEWALL.stares),
  think(w, foe: Foe<Wall>, dt) {
    const { own } = foe;
    const { looks, rolls } = EYEWALL;
    hover(w, foe, own.down !== null ? 0.02 : EYEWALL.flutters + 0.07 * Math.sin(w.dream * 1.9 + foe.id), dt);
    const broken = isBroken(w, foe, dt, {
      lasts: EYEWALL.broken,
      breaks: () => void (own.bowled = []),
      writhes(_, __, ___, t) {
        if (t > rolls.seconds) return;
        go(foe, foe.heading, -1, 0, rolls.speed * (1 - t / rolls.seconds));
        rupture(w, foe, foe, rolls.reach, rolls.points, rolls.push, own.bowled);
      },
    });
    if (broken) return;
    if (own.hangs && foe.mood !== "rise") {
      [foe.vx, foe.vz, foe.vy] = [0, 0, 0];
      // It keeps the look of a wall, and nobody is lost who only waits.
      foe.lost = 0;
      if (gapTo(w, foe) > EYEWALL.hangs || !sees(w, foe, w.hero)) return;
      own.hangs = false;
      moodOf(foe, "chase");
    }
    own.seen = foe.mood !== "rise" && isLookedAt(w, foe) ? own.seen + dt : Math.max(0, own.seen - dt * 2);
    if (own.seen > looks.seconds) w.hero.shaken = Math.max(w.hero.shaken, looks.shakes);
    if (foe.mood !== "lunge") return plainMind(w, foe, dt);
    if (!strikesAt(foe, EYEWALL.stares) || !isBefore(w, foe, EYEWALL.reach, EYEWALL.half)) return;
    if (hurt(w, eyewall.tune.damage, foe, 2) && isLookedAt(w, foe)) w.hero.shaken = EYEWALL.shakes;
  },
  doing: (foe: Foe<Wall>) => (foe.own.hangs && foe.mood === "chase" ? { act: "hang", t: null } : doingOf(foe, "drift", "stare")),
};
