import { clamp, smooth, type Spot } from "../world";
import { along, type Key, keyed, type Knots, lerp, lerpVec, shaken, type Spine, spineThrough, type Stance, type Vec } from "./leviathan-curve";

/**
 * The Leviathan on dry ground: how all of its seventeen metres follow its head. Its front rears up from the chest, which is where
 * the rules have it; behind the chest the body lies on the way that the chest has come. It winds from side to side about that way,
 * and every bend stays where it is on the ground while the body runs through it, as with a real snake: nothing of it ever slides
 * sideways. Rules and picture both read it from here.
 */

/** What each movement takes, in seconds. */
export const CRAWLS = {
  lies: { seconds: 6, loops: true },
  slithers: { seconds: 1.6, loops: true },
  /** Over the sill of the dock, between its two forms. */
  pours: { seconds: 3.4, loops: false },
  shows: { seconds: 1.4, loops: false },
  thrash: { seconds: 5.5, loops: false },
  flood: { seconds: 3.7, loops: false },
  snaps: { seconds: 3.4, loops: false },
  stunned: { seconds: 3.2, loops: false },
  dies: { seconds: 5.4, loops: false },
} as const;
export type CrawlName = keyof typeof CRAWLS;
export const isCrawl = (act: string): act is CrawlName => act in CRAWLS;

export const CRAWL_WHEN = {
  /** It bunches up, rushes, skids; then its tail comes round. */
  thrash: { locks: 0.32, goes: 1.1, stops: 1.75, turns: 2.2, whips: 3.5, whipped: 3.95 },
  flood: { slams: 1.35, spent: 1.75 },
  snaps: { locks: 0.3, hits: 1 },
  shows: { roars: 0.5 },
  dies: { falls: 2.2 },
} as const;

/** When its throat is bare. The lanterns on its back always are. */
export const CRAWL_OPENS: Readonly<Record<CrawlName, readonly (readonly [from: number, to: number])[]>> = {
  lies: [], slithers: [], pours: [], shows: [[0.4, 1.2]], thrash: [[0.5, 1], [1.95, 3], [4.05, 5.2]], flood: [[0.5, 1.1], [1.8, 3.35]], snaps: [[0.4, 0.88], [1.35, 2.9]], stunned: [[0.08, 2.9]], dies: [[0.2, 0.9]],
};

export interface Crawl extends Stance {
  /** How far it is bunched up into tight bends, 0 to 1. */
  squeeze: number;
  /** Radians by which its hind part has swung round its chest. */
  swing: number;
  /** Metres that the end of its tail is off the ground. */
  lift: number;
}
type More = Pick<Crawl, "squeeze" | "swing" | "lift">;
type MoreKey = Partial<More> & { t: number; by?: Key["by"] };

/** Reared up, looking down at him. The first knot only says how the chest lies; behind it the ground takes over. */
const CHEST: Vec = [0, 0.7, 0];
const BEHIND: Vec = [0, 0.7, -0.7];
const front = (...knots: [Vec, Vec, Vec, Vec, Vec]): Knots => [BEHIND, CHEST, ...knots];
const CALM: Stance = {
  knots: front([0, 1.2, 0.68], [0, 2.02, 0.62], [0, 2.72, 0.28], [0, 3.12, 0.86], [0, 2.9, 1.8]), head: [0.16, 0, 0], jaw: 0.35, frill: 0.6, pouch: 0.55, ember: 0.14, weak: 0.5, run: 0,
};
/** Low and long, as it goes along. */
const GOING: Stance = { ...CALM, knots: front([0, 0.8, 0.96], [0, 1.18, 1.84], [0, 1.68, 2.52], [0, 1.98, 3.26], [0, 1.82, 4.08]), head: [0.06, 0, 0], jaw: 0.2, frill: 0.25 };

const LOW = (t: number, by: Key["by"], high: number, more: Partial<Stance> = {}): Key => ({ t, by, knots: front([0, 0.7, 0.98], [0, 0.78, 1.98], [0, 0.86, 2.95], [0, high, 3.85], [0, high, 4.75]), ...more });
const SPENT = (t: number, side: number, high: number, more: Partial<Stance> = {}): Key => ({
  t, knots: front([0, 0.95, 0.88], [side * 0.15, 1.5, 1.55], [side * 0.45, 1.85, 2.1], [side * 0.75, 1.65, 2.8], [side * 0.95, high, 3.55]), ...more,
});
const THRASH: readonly Key[] = [
  { t: 0.3, by: "out", knots: front([0, 1.2, 0.35], [0, 2, 0], [0, 2.7, -0.45], [0, 3.1, 0], [0, 2.85, 0.9]), head: [0.2, 0, 0], jaw: 0.1, frill: 0.9, ember: 1 },
  { t: 0.72, knots: front([0, 1.05, 0.05], [0, 1.75, -0.55], [0, 2.3, -1.15], [0, 2.55, -0.55], [0, 2.2, 0.32]), head: [0.1, 0, 0], jaw: 0.9, frill: 1.35, ember: 1.7, pouch: 1.1 },
  { t: 1.02, by: "out", knots: front([0, 1, -0.1], [0, 1.65, -0.8], [0, 2.15, -1.5], [0, 2.4, -0.95], [0, 2.05, -0.1]), head: [0.06, 0, 0], jaw: 1.3, frill: 1.4, ember: 2 },
  LOW(1.2, "in", 0.95, { head: [0.06, 0, 0], jaw: 1.4, frill: 0, ember: 2 }), LOW(CRAWL_WHEN.thrash.stops, "even", 0.9, { jaw: 1.3, ember: 1.6 }),
  LOW(1.92, "out", 0.8, { head: [0.1, 0, 0.35], jaw: 0.1, ember: 0.5 }),
  // It has gone past him and looks round for him.
  SPENT(2.4, 0.8, 1.5, { head: [-0.1, 0.5, 0.3], jaw: 0.7, pouch: 1.2, ember: 0.3, frill: 0.3 }), SPENT(3, 1, 1.35, { head: [0.05, 0.7, 0.2], jaw: 0.4, pouch: 1.1, ember: 1.2, frill: 0.8 }),
  { t: 3.36, by: "out", knots: front([0, 0.9, 0.9], [0.3, 1.2, 1.7], [0.9, 1.35, 2.3], [1.65, 1.3, 2.7], [2.5, 1.2, 2.8]), head: [0.1, 1.2, 0.2], jaw: 0.9, frill: 1.2, ember: 2 },
  { t: 3.7, by: "in", knots: front([0, 0.9, 0.9], [-0.25, 1.15, 1.75], [-0.75, 1.25, 2.45], [-1.45, 1.2, 2.95], [-2.25, 1.15, 3.15]), head: [0.05, -0.9, -0.3], jaw: 1.2, frill: 0.2, ember: 1.6 },
  SPENT(4.2, -0.6, 1.25, { head: [0, -0.2, -0.45], jaw: 0.6, pouch: 1.25, ember: 0.2, frill: 0.1 }), SPENT(4.65, -0.4, 1.4, { head: [-0.12, -0.1, -0.35], jaw: 0.9, pouch: 1.1, frill: 0.3 }), SPENT(5.05, -0.2, 1.5, { head: [0, 0, -0.2], jaw: 0.5, pouch: 1 }),
  { t: 5.5, ...CALM },
];
const FLOOD: readonly Key[] = [
  { t: 0.4, knots: front([0, 1.25, 0.55], [0, 2.15, 0.4], [0, 3, 0], [0, 3.55, 0.45], [0, 3.6, 1.35]), head: [-0.2, 0, 0], jaw: 0.4, frill: 1, ember: 1 },
  { t: 1.1, by: "out", knots: front([0, 1.3, 0.4], [0, 2.3, 0.1], [0, 3.2, -0.4], [0, 3.95, -0.1], [0, 4.3, 0.7]), head: [-0.7, 0, 0.1], jaw: 1.3, frill: 1.45, ember: 2, pouch: 1.2 },
  { t: CRAWL_WHEN.flood.slams, by: "in", knots: front([0, 1.05, 0.8], [0, 1.65, 1.45], [0, 2.05, 2.15], [0, 1.95, 3], [0, 1.6, 3.8]), head: [0.35, 0, 0], jaw: 1.1, frill: 0.2, ember: 1.8 },
  SPENT(1.8, 0.4, 1.35, { head: [0, 0.1, 0.3], jaw: 0.4, frill: 0.1, ember: 0.3, pouch: 1.15 }), SPENT(2.35, 0.6, 1.55, { head: [-0.2, 0.1, 0.4], jaw: 0.95, frill: 0.4, pouch: 1.3 }), SPENT(2.9, 0.4, 1.4, { head: [-0.02, 0.1, 0.25], jaw: 0.6, frill: 0.2, pouch: 1.1 }),
  { t: 3.7, ...CALM },
];
/** Metres from its chest at which its jaws come down at most, and at least. */
export const SNAP = { far: 6.4, near: 3.2 } as const;
const SNAPS = (reach: number): readonly Key[] => {
  const down = (high: number, sag: number, far = reach): Knots => front([0, 0.95 - sag * 0.1, far * 0.16], [0, 1.3 - sag * 0.5, far * 0.32], [0, 1.4 - sag * 0.6, far * 0.5], [0, 1.2 - sag * 0.3, far * 0.67], [0, high, far - 1.15]);
  return [
    { t: 0.24, knots: front([0, 1.2, 0.6], [0, 2.05, 0.5], [0, 2.75, 0.05], [0, 3.2, 0.5], [0, 3.1, 1.4]), head: [0.2, 0, 0], jaw: 0.1, frill: 0.3, ember: 0.4 },
    { t: 0.66, knots: front([0, 1.2, 0.35], [0, 2.1, -0.05], [0, 2.95, -0.7], [0, 3.55, -0.3], [0, 3.6, 0.6]), head: [0.25, 0, 0.06], jaw: 1.25, frill: 1.3, ember: 1.6 },
    { t: 0.87, by: "out", knots: front([0, 1.2, 0.25], [0, 2.1, -0.25], [0, 2.95, -0.95], [0, 3.6, -0.6], [0, 3.7, 0.3]), head: [0.16, 0, 0], jaw: 1.4, frill: 1.4, ember: 2 },
    { t: CRAWL_WHEN.snaps.hits, by: "in", knots: down(0.92, 0), head: [0.24, 0, 0], jaw: 1.35, frill: 0.1, ember: 2 },
    { t: 1.1, by: "out", knots: down(0.8, 0.7), head: [0.02, 0, 0.12], jaw: 0, frill: 0.05, ember: 0.8, pouch: 1.12 },
    { t: 1.45, knots: down(0.95, 0.4), head: [-0.05, 0.05, 0.45], jaw: 0.3, frill: 0.3, ember: 0.15, pouch: 1.2 }, { t: 1.95, knots: down(1.02, 0.3), head: [-0.1, 0.1, 0.5], jaw: 0.65, frill: 0.4, pouch: 1.1 }, { t: 2.5, knots: down(0.95, 0.5, reach - 0.15), head: [0, 0.05, 0.4], jaw: 0.4, frill: 0.3, pouch: 1.2 },
    { t: 3.4, ...CALM },
  ];
};
const SHOWS: readonly Key[] = [
  { t: 0.3, by: "out", knots: front([0, 1.15, 0.5], [0, 1.95, 0.2], [0, 2.6, -0.3], [0, 2.85, 0.25], [0, 2.5, 1.1]), head: [0.35, 0, 0], jaw: 0, frill: 0.2, ember: 1, pouch: 1.25 },
  { t: CRAWL_WHEN.shows.roars, by: "in", knots: front([0, 1.25, 0.6], [0, 2.15, 0.55], [0, 3.05, 0.4], [0, 3.6, 0.95], [0, 3.55, 1.85]), head: [-0.3, 0, 0], jaw: 1.4, frill: 1.5, ember: 2, pouch: 1.15 },
  { t: 1.15, by: "even", knots: front([0, 1.25, 0.6], [0, 2.15, 0.5], [0, 3, 0.25], [0, 3.55, 0.8], [0, 3.6, 1.7]), head: [-0.35, 0, 0], jaw: 1.35, frill: 1.4, ember: 1.6 },
  { t: 1.4, ...CALM },
];
const STUNNED: readonly Key[] = (() => {
  const lies = (t: number, high: number, roll: number, more: Partial<Stance> = {}, by: Key["by"] = "smooth"): Key => ({
    t, by, knots: front([0.05, 0.72, 0.95], [0.3, 0.74, 1.82], [0.85, 0.72, 2.55], [1.6, 0.7, 3.05], [2.45, high, 3.3]), head: [0.02, 0.9, roll], ...more,
  });
  return [
    { t: 0.12, by: "out", knots: front([0, 1.1, 0.5], [0, 1.9, 0.1], [-0.1, 2.6, -0.5], [-0.3, 3, -0.3], [-0.5, 3.1, 0.5]), head: [-0.6, -0.4, -0.5], jaw: 1.4, frill: 1.4, ember: 0.9 },
    { t: 0.42, knots: front([0, 1.15, 0.6], [0.2, 1.95, 0.6], [0.6, 2.55, 0.6], [1.1, 2.75, 1.1], [1.5, 2.5, 1.85]), head: [0, 0.4, 0.4], jaw: 0.6, frill: 0.4, ember: 0.2 },
    lies(0.78, 0.78, 0.5, { jaw: 0.8, frill: 0 }, "in"), lies(0.92, 0.95, 0.4, { jaw: 0.3, pouch: 1.3 }, "out"), lies(1.1, 0.8, 0.6, { jaw: 0.6 }), lies(1.7, 0.9, 0.52, { jaw: 0.85, frill: 0.25, pouch: 1.28 }), lies(2.2, 0.82, 0.58, { jaw: 0.5, frill: 0.05, pouch: 1.12 }), lies(2.5, 0.95, 0.4, { jaw: 0.4, frill: 0.3 }),
    { t: 3.2, ...CALM },
  ];
})();
const DIES: readonly Key[] = (() => {
  const lies = (t: number, high: number, by: Key["by"], more: Partial<Stance> = {}): Key => ({ t, by, knots: front([0.05, 0.72, 0.98], [-0.2, 0.72, 1.92], [-0.75, 0.7, 2.7], [-1.5, 0.68, 3.25], [-2.35, high, 3.45]), head: [0.04, -0.95, -0.6], ...more });
  return [
    { t: 0.24, by: "out", knots: front([0, 1.1, 0.55], [0.1, 1.9, 0.25], [0.2, 2.6, -0.2], [0.25, 2.95, 0.25], [0.3, 2.7, 1.1]), head: [0.35, 0.2, 0.4], jaw: 0.2, frill: 1.2, ember: 1.6, pouch: 1.5 },
    { t: 0.75, knots: front([0, 1.3, 0.4], [0, 2.3, 0.2], [0, 3.3, 0], [0, 4.2, 0], [0, 5, 0.35]), head: [-1.1, 0, 0.1], jaw: 1.4, frill: 1.45, ember: 2, pouch: 1.8 },
    { t: 0.95, by: "out", knots: front([0, 1.3, 0.35], [0, 2.3, 0.05], [0.05, 3.3, -0.3], [0.1, 4.15, -0.3], [0.1, 4.8, 0.2]), head: [-0.8, 0.1, 0.3], jaw: 1.1, frill: 1.5, pouch: 0.42, ember: 1.4 },
    { t: 1.6, knots: front([0, 1.3, 0.45], [0.1, 2.25, 0.4], [0.2, 3.2, 0.5], [0.1, 3.95, 0.9], [-0.1, 4.3, 1.7]), head: [-0.6, -0.4, -0.3], jaw: 0.7, frill: 0.6, ember: 0.7 },
    lies(CRAWL_WHEN.dies.falls, 0.78, "in", { jaw: 0.6, frill: 0.2, ember: 0.4 }), lies(2.36, 0.98, "out", { jaw: 0.2 }), lies(2.62, 0.76, "in", { jaw: 0.5, frill: 0 }), lies(3.2, 0.84, "smooth", { jaw: 0.95, frill: -0.1, ember: 0 }), lies(3.8, 0.72, "smooth", { jaw: 0.7 }),
  ];
})();
/** With what its hind part answers. */
const MORE: Partial<Record<CrawlName, readonly MoreKey[]>> = {
  thrash: [
    { t: 0.2, squeeze: 0, swing: 0 }, { t: 1.02, squeeze: 1 }, { t: 1.7, squeeze: 0.12 }, { t: 2.3, squeeze: 0.2, swing: 0 }, { t: 3.4, squeeze: 0.9, swing: -0.45 }, { t: CRAWL_WHEN.thrash.whipped, squeeze: 0.8, swing: 2.9, by: "in" }, { t: 5.5, squeeze: 0, swing: 2.9 },
  ],
  flood: [{ t: 0.15, lift: 0 }, { t: 1.08, lift: 4.2 }, { t: CRAWL_WHEN.flood.slams, lift: 0, by: "in" }, { t: 1.5, lift: 0.5 }, { t: 1.65, lift: 0 }],
  shows: [{ t: 0.5, squeeze: 0.45 }, { t: 1.4, squeeze: 0 }],
  stunned: [{ t: 0.3, squeeze: 0.9 }, { t: 2.2, squeeze: 0.7 }, { t: 3.2, squeeze: 0 }],
  dies: [{ t: 0.8, squeeze: 0.7, lift: 1.4 }, { t: 1.5, squeeze: 0.2 }, { t: 2, lift: 0 }, { t: 2.6, squeeze: 0.35 }],
};

const TAU = Math.PI * 2;
/** Metres from bend to bend, and how far they reach to either side: more when it is bunched up. */
const BENDS = { long: 5.4, wide: 0.74, tight: 0.72 } as const;
const bend = (way: number): number => Math.sin((way / BENDS.long) * TAU);

const mirrored = (s: Crawl): Crawl => ({ ...s, knots: s.knots.map(([x, y, z]): Vec => [-x, y, z]) as unknown as Knots, head: [s.head[0], -s.head[1], -s.head[2]], swing: -s.swing });

/**
 * Its stance `t` seconds into an act, without the ground. `aim` is how far it snaps in metres; below 0 all others are mirrored.
 * `look` is how far to its left it turns to him, and `way` the metres that it has come.
 */
export function crawlAt(act: CrawlName, t: number, aim = 1, look = 0, way = 0): Crawl {
  const { seconds, loops } = CRAWLS[act];
  const at = loops ? ((t % seconds) + seconds) % seconds : Math.min(t, seconds);
  const s = moving(act, at, aim, way);
  const more: More = { squeeze: 0, swing: 0, lift: 0 };
  for (const one of ["squeeze", "swing", "lift"] as const) more[one] = along<number, MoreKey>(MORE[act] ?? [], at, (key) => key[one], 0, lerp);
  const bare = Math.max(0, ...CRAWL_OPENS[act].map(([from, to]) => smooth(from - 0.07, from + 0.07, at) * (1 - smooth(to - 0.07, to + 0.07, at))));
  const own: Crawl = { ...s, ...more, weak: lerp(0.5, 1.8, bare), pouch: lerp(Math.min(s.pouch, 0.55 + (s.pouch - 0.55) * 0.5), s.pouch, bare) };
  return turnedTo(act !== "snaps" && aim < 0 ? mirrored(own) : own, look);
}
function moving(act: CrawlName, t: number, aim: number, way: number): Stance {
  switch (act) {
    case "lies": {
      const round = (t / CRAWLS.lies.seconds) * TAU;
      const breath = 0.5 - 0.5 * Math.cos(round * 2);
      const looks = smooth(3.1, 3.5, t) * (1 - smooth(4.9, 5.5, t));
      return {
        ...CALM, knots: CALM.knots.map(([x, y, z], i): Vec => (i < 2 ? [x, y, z] : [x + Math.sin(round) * 0.05 * (i - 1), y + breath * 0.03 * (i - 1), z + Math.sin(round * 2) * 0.02 * (i - 1)])) as unknown as Knots,
        head: [0.16 - breath * 0.05, looks * 0.14, Math.sin(round) * 0.06 + looks * 0.38], jaw: 0.35 - breath * 0.12, frill: 0.6 + breath * 0.18 + looks * 0.3, pouch: CALM.pouch + breath * 0.07,
      };
    }
    case "slithers": case "pours": {
      // The bend that runs through its body begins in its neck.
      const swings = GOING.knots.map(([x, y, z], i): Vec => (i < 2 ? [x, y, z] : [x + (bend(way + z) - bend(way)) * 0.13 * (i - 1) ** 0.7, y + (act === "pours" ? 0.35 * smooth(0, 4, z) : 0), z])) as unknown as Knots;
      return { ...GOING, knots: swings, head: [0.06, Math.cos(((way + 4) / BENDS.long) * TAU) * -0.16, bend(way + 3) * 0.1], ...(act === "pours" && { jaw: 1.1, ember: 1.4, frill: 0.7 }) };
    }
    case "thrash": return keyed(THRASH, t, CALM);
    case "flood": return shaken(keyed(FLOOD, t, CALM), 0.7, 1.15, 0.04, t);
    case "snaps": return shaken(keyed(SNAPS(clamp(aim, SNAP.near, SNAP.far)), t, CALM), 0.72, 0.9, 0.03, t);
    case "shows": return shaken(keyed(SHOWS, t, CALM), CRAWL_WHEN.shows.roars, 1.15, 0.05, t);
    case "stunned": return keyed(STUNNED, t, CALM);
    case "dies": return shaken(keyed(DIES, t, CALM), 0.55, 0.9, 0.07, t);
  }
}
/** Its neck bends round towards him, most of all below the head. */
function turnedTo(s: Crawl, look: number): Crawl {
  if (Math.abs(look) < 1e-4) return s;
  const shares = [0, 0, 0.12, 0.35, 0.62, 0.85, 1];
  const knots = s.knots.map(([x, y, z], i): Vec => {
    const a = look * shares[i]!;
    return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
  }) as unknown as Knots;
  return { ...s, knots, head: [s.head[0], s.head[1] + look, s.head[2]] };
}
/** From one stance to another, while one act leads over to the next. */
export const crawlBetween = (a: Crawl, b: Crawl, k: number): Crawl => ({
  knots: b.knots.map((v, i) => lerpVec(a.knots[i]!, v, k)) as unknown as Knots, head: lerpVec(a.head, b.head, k), jaw: lerp(a.jaw, b.jaw, k), frill: lerp(a.frill, b.frill, k), pouch: lerp(a.pouch, b.pouch, k), ember: lerp(a.ember, b.ember, k),
  weak: lerp(a.weak, b.weak, k), run: 0, squeeze: lerp(a.squeeze, b.squeeze, k), swing: lerp(a.swing, b.swing, k), lift: lerp(a.lift, b.lift, k),
});

// ---------- Its body on the ground ----------

/** Metres from the joint of its head to the end of its tail. */
export const LONG = 16.9;
/** How much of its full girth it has so many metres down: it thins towards its tail. */
export const thinAt = (down: number): number => lerp(1, 0.17, smooth(8.6, LONG + 0.4, down));
/** Half of its height there, scales and all. */
export const deepAt = (down: number): number => (0.46 + 0.24 * clamp((down - 1) / 4.2, 0, 1)) * thinAt(down);
/** Where its lanterns stand, in metres down from the joint of its head, the biggest in the middle. */
export const LANTERNS = [{ down: 6.05, wide: 0.86 }, { down: 7.2, wide: 1 }, { down: 8.35, wide: 0.9 }] as const;
/** How high the middle of a lantern stands above the middle of its body, in shares of its half height, and metres. */
export const LANTERN = { off: 0.95, up: 0.2, r: 0.36 } as const;

/** Where it is, and the way it has come: the latest place first, `STEP_WAY` metres apart. */
export interface Lying extends Spot {
  heading: number;
  way: readonly Spot[];
  /** Metres that it has come in all. */
  come: number;
  /** What keeps it in: its body is pressed along the walls, not through them. */
  basin: Basin | null;
}
export interface Basin { x0: number; x1: number; z0: number; z1: number; y: number }
export const STEP_WAY = 0.22;
/** It remembers a little more of its way than it is long. */
export const WAY_POINTS = Math.ceil(20 / STEP_WAY);
/** A way for whoever has none: a wide bend behind it. */
export function wayBehind({ x, y, z, heading }: Spot & { heading: number }, round = 7.5): Spot[] {
  return Array.from({ length: WAY_POINTS }, (_, i) => {
    const a = ((i + 1) * STEP_WAY) / round;
    const [front, left] = [-Math.sin(a) * round, (1 - Math.cos(a)) * round];
    return { x: x + Math.sin(heading) * front + Math.cos(heading) * left, y, z: z + Math.cos(heading) * front - Math.sin(heading) * left };
  });
}

/** Metres between the places at which its body is worked out. */
const GRAIN = 0.55;
/** Its way, every `GRAIN` metres, smoothed: corners that its chest has turned on the spot are rounded off. */
function wayOnGround({ way, ...from }: Lying): Spot[] {
  const line: Spot[] = [from];
  let [last, left]: [Spot, number] = [from, GRAIN];
  for (const next of way) {
    let far = Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z);
    while (far >= left && far > 1e-6) {
      const k = left / far;
      last = { x: last.x + (next.x - last.x) * k, y: last.y + (next.y - last.y) * k, z: last.z + (next.z - last.z) * k };
      line.push(last);
      far -= left;
      left = GRAIN;
    }
    left -= far;
    last = next;
  }
  // Shorter than it is long: it goes straight on.
  const [a, b] = [line[line.length - 2] ?? { ...from, x: from.x + Math.sin(from.heading) * GRAIN, z: from.z + Math.cos(from.heading) * GRAIN }, line[line.length - 1]!];
  while (line.length < 32) {
    const end = line[line.length - 1]!;
    line.push({ x: end.x + b.x - a.x, y: end.y, z: end.z + b.z - a.z });
  }
  let smoothed = line;
  for (let pass = 0; pass < 3; pass++) smoothed = smoothed.map((p, i) => (i === 0 || i === smoothed.length - 1 ? p : { x: (smoothed[i - 1]!.x + p.x * 2 + smoothed[i + 1]!.x) / 4, y: (smoothed[i - 1]!.y + p.y * 2 + smoothed[i + 1]!.y) / 4, z: (smoothed[i - 1]!.z + p.z * 2 + smoothed[i + 1]!.z) / 4 }));
  return smoothed;
}
/** How much of a swing a place so many metres behind its chest takes part in: the body curls round. */
const swings = (behind: number): number => smooth(0.7, 6.2, behind);
/** Turns its way as its hind part swings. */
export function swung(lying: Lying, swing: number): Spot[] {
  const list = [lying as Spot, ...lying.way];
  let behind = 0;
  return lying.way.map((p, i) => {
    const before = list[i]!;
    behind += Math.hypot(p.x - before.x, p.z - before.z);
    return aboutChest(lying, p, swing * swings(behind));
  });
}
function aboutChest(chest: Spot, p: Spot, a: number): Spot {
  const [dx, dz, c, s] = [p.x - chest.x, p.z - chest.z, Math.cos(a), Math.sin(a)];
  return { x: chest.x + dx * c + dz * s, y: p.y, z: chest.z + dz * c - dx * s };
}

/** All of it as one curve, in its own metres: the end of its tail is the lowest knot, the joint of its head the last one. */
export function bodyOf(lying: Lying, s: Crawl): Spine {
  const neck = s.knots.slice(1);
  let down = 0;
  neck.forEach((p, i) => (down += i ? Math.hypot(p[0] - neck[i - 1]![0], p[1] - neck[i - 1]![1], p[2] - neck[i - 1]![2]) : 0));
  const [sin, cos] = [Math.sin(lying.heading), Math.cos(lying.heading)];
  const ground = wayOnGround(lying);
  const wide = BENDS.wide * (1 + s.squeeze * BENDS.tight);
  const body: Vec[] = [];
  let last: Vec = neck[0]!;
  for (let i = 1; i < ground.length - 1 && down < LONG; i++) {
    const behind = i * GRAIN;
    const [p, near, far] = [ground[i]!, ground[i - 1]!, ground[i + 1]!];
    const long = Math.hypot(near.x - far.x, near.z - far.z) || 1;
    // It winds about its way; at its chest it is on it.
    const off = bend(lying.come - behind) * wide * smooth(0.4, 3.6, behind) * (1 - 0.35 * smooth(9, 14, behind));
    let at: Spot = { x: p.x + ((near.z - far.z) / long) * off, y: p.y, z: p.z - ((near.x - far.x) / long) * off };
    if (s.swing) at = aboutChest(lying, at, s.swing * swings(behind));
    const { basin } = lying;
    const deep = deepAt(down + GRAIN);
    // Only what has come over the sill is kept in by the walls.
    if (basin && at.y < basin.y + 0.7) [at.x, at.z] = [clamp(at.x, basin.x0 + deep, basin.x1 - deep), clamp(at.z, basin.z0 + deep, basin.z1 - deep)];
    const [dx, dz] = [at.x - lying.x, at.z - lying.z];
    const next: Vec = [dx * cos - dz * sin, at.y - lying.y + deep * 1.05, dx * sin + dz * cos];
    down += Math.hypot(next[0] - last[0], next[1] - last[1], next[2] - last[2]);
    const tail = smooth(LONG - 6.5, LONG, down);
    body.push(tail && s.lift ? [next[0], next[1] + s.lift * tail ** 1.6, next[2]] : next);
    last = next;
  }
  const knots = [...body.reverse(), ...neck];
  const chest = body.length;
  // On the ground its belly is below, and in front as soon as its neck stands up.
  return spineThrough(knots, (i) => [0, -1, 2.4 * smooth(chest - 0.2, chest + 1.4, i)]);
}
