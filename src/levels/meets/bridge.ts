import { bossOf, type Meeting } from "../meet";

/**
 * How the river gets up: the seconds that rules, pictures and music (`scripts/levels/meets/sound/leviathan.py`) share.
 * The wind drops and the rain hangs; the dark comes along the landing, lamp by lamp, and stops at the one beside him; the river
 * draws back; what lay under it opens an eye before his feet; then all of it comes back at once.
 */
export const RIVER = {
  /** The storm has dropped to nothing. */
  hush: 0.75,
  /** Shots, one after the other. The last one stays with him until the fight. */
  lamps: 1.4, ebb: 2.75, face: 4.4, below: 5.75, breath: 7.7, wave: 9.3, head: 10.8, whole: 11.7, eyes: 13.05,
  /** The lamps of the landing, the farthest first. The one beside him only ducks, for as long as the eye is there. */
  out: [1.6, 1.88, 2.14, 2.36], ducks: 5.25, wakes: 7.62,
  /** The eye opens; the wave strikes; its body comes over, three times; the head breaks out; lightning, as long as `dims`; it draws breath, and roars. */
  opens: 6.5, strikes: 9.72, coils: [9.95, 10.22, 10.48], breaks: 10.88, flash: 11.95, dims: 12.95, gasps: 13.4, roars: 13.76,
  /** Its name; it draws back into its stance; from here on it is the one that he fights. */
  name: 14.2, yields: 14.95, stands: 15.45,
  ends: 15.8,
} as const;
/** Which second of its `arrive` the Leviathan is in: it comes up, towers, bends down to him, and roars for as long as he hears it. */
export function arrivesAt(t: number): number {
  const keys = [[RIVER.head, 0.9], [RIVER.breaks, 0.98], [RIVER.whole - 0.15, 1.75], [RIVER.whole - 0.01, 1.8], [RIVER.whole, 2.24], [RIVER.eyes - 0.01, 2.36], [RIVER.eyes, 2.98], [RIVER.gasps, 3.3], [RIVER.roars, 3.66], [RIVER.yields, 4.3], [RIVER.ends, 4.78]] as const;
  const i = Math.max(1, keys.findIndex(([at]) => at >= t));
  const [[from, a], [to, b]] = t >= RIVER.ends ? [keys[keys.length - 2]!, keys[keys.length - 1]!] : [keys[i - 1]!, keys[i]!];
  return a + (b - a) * Math.max(0, Math.min(1, (t - from) / (to - from)));
}

const [HERO, BOSS] = [{ x: 91.6, y: -1, z: 120.2 }, { x: 95.2, y: -1, z: 110.5 }];
const HEADING = Math.atan2(BOSS.x - HERO.x, BOSS.z - HERO.z);
export const meeting: Meeting = {
  beat: "leviathan", lasts: RIVER.ends, stages: RIVER.lamps, rises: RIVER.stands, again: RIVER.wave,
  hero: { ...HERO, heading: HEADING },
  doing: (t) => ({ act: "arrive", t: arrivesAt(t) }),
  place: () => ({ ...BOSS, heading: HEADING + Math.PI }),
  ends(w) {
    // It has shown itself: it does not arrive a second time.
    const boss = bossOf(w);
    if (boss) boss.own.shown = true;
  },
};
