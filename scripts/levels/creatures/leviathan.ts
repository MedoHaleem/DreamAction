import { Quaternion, Vector3 } from "three";
import { crawlers, lyingOf } from "../../../src/levels/foes/leviathan-beached";
import { bodyOf, type Crawl, crawlAt, crawlBetween, type CrawlName, CRAWLS, CRAWL_WHEN, deepAt, isCrawl, LANTERN, LANTERNS, type Lying, thinAt, wayBehind } from "../../../src/levels/foes/leviathan-crawl";
import { ACTS, aimOf, BARE, sagOf, type Spine, spineOf, type Stance, stanceAt, type Vec, wayOf, WHEN, wornOf } from "../../../src/levels/foes/leviathan";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { paceOf } from "../../../src/arena/spells";
import { STEP, type World } from "../../../src/levels/world";
import { type Bone, type Creature, lerp, type Moment, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { fin, girth, type Lay, layNeck, LINE, NECK, plate, row, tube } from "./leviathan-body";
import { FOLDED, WOUNDS, wound } from "./leviathan-wounds";
import { straight, turnOf } from "./leviathan-coil";
import { fallAt } from "./leviathan-fall";
import { flukeParts, lanternParts } from "./leviathan-back";
import { BREAK, headParts, JOINT, LID } from "./leviathan-head";

export { effects } from "./leviathan-effects";
/** Head and frills stand off; it is met by balls of its own anyway. */
export const loose = /frill|fan|horn|wound/;

/**
 * The Leviathan's body on its bones. The neck's bones sit on the curve that `src/levels/foes/leviathan.ts` works out, so
 * that rules and picture never part. What comes up out of the water behind the neck is modelled small and hidden in the
 * neck's foot, one piece inside the other; in every act the pieces take their places on the curve in their true size.
 *
 * In its second form it lies on the ground with all of these pieces. Its curve then follows the way that it has come
 * (`leviathan-crawl.ts`), and is told from the same place of its chest at which the page draws it.
 */

const RIBS = 12;
const RIB = NECK / RIBS;
/** So many that there is enough of it below the water for all that runs through its hoop. */
const DEEP = 19;
const LINK = 0.62;
/** How small the hidden pieces are modelled, and where. */
const SMALL = 0.5;
const FOOT: Vec3 = [-0.02, 0.14, 0.06];
/** The first of them begins inside the neck, so that no seam opens between the two. */
const START = NECK - 0.3;

const bones: Bone[] = [
  ...Array.from({ length: RIBS + 1 }, (_, i): Bone => ({ name: `n${i}`, at: LINE.at(i * RIB).p as Vec3 })),
  ...Array.from({ length: DEEP }, (_, i): Bone[] => [{ name: `d${i} top`, at: [FOOT[0], FOOT[1] + LINK * SMALL, FOOT[2]] }, { name: `d${i} end`, at: FOOT }]).flat(),
  // What only its second form shows: the end of its tail, and the lanterns on its back.
  { name: "fluke", at: FOOT }, ...LANTERNS.map((_, i): Bone => ({ name: `lantern ${i}`, at: FOOT })),
  // The crest has bones of its own on the same places: it bristles.
  ...Array.from({ length: RIBS + 1 }, (_, i): Bone => ({ name: `f${i}`, at: LINE.at(i * RIB).p as Vec3 })),
  ...WOUNDS.flatMap(({ rib, at }, i): Bone[] => [{ name: `wound ${i}`, parent: `n${rib}`, at }]),
  { name: "head", at: JOINT.head }, { name: "horn left", parent: "head", at: BREAK.left }, { name: "horn right", parent: "head", at: BREAK.right }, { name: "jaw", parent: "head", at: JOINT.jaw }, { name: "tongue", parent: "jaw", at: JOINT.tongue }, { name: "pouch", parent: "head", at: JOINT.pouch },
  ...([["left", 1], ["right", -1]] as const).flatMap(([side, k]): Bone[] => [{ name: `lid ${side}`, parent: "pouch", at: [JOINT.lid[0] * k, JOINT.lid[1], JOINT.lid[2]] }, { name: `eye ${side}`, parent: "head", at: [JOINT.eye[0] * k, JOINT.eye[1], JOINT.eye[2]] }]),
  ...([["left", 1], ["right", -1]] as const).flatMap(([side, k]): Bone[] => [
    { name: `frill ${side}`, parent: "head", at: [JOINT.frill[0] * k, JOINT.frill[1], JOINT.frill[2]] }, { name: `fan ${side}`, parent: "head", at: [JOINT.fan[0] * k, JOINT.fan[1], JOINT.fan[2]] },
  ]),
];
/** What each neck bone's turn is measured from. */
const HOME = Array.from({ length: RIBS + 1 }, (_, i) => turnOf(LINE.at(i * RIB)).invert());

/** The points of the crest, as read off the side view: front of the middle and up, in metres. */
const CREST: readonly (readonly [front: number, up: number])[] = [
  [-0.57, 5.02], [-0.85, 4.83], [-0.82, 4.62], [-1.05, 4.32], [-1.13, 4.1], [-1.16, 3.68], [-1.07, 3.25], [-1, 2.95], [-0.8, 2.47], [-0.65, 2.23], [-0.58, 1.96], [-0.5, 1.53], [-0.48, 1.34], [-0.63, 1.02], [-0.85, 0.63], [-0.93, 0.38],
];
/** Side crests, from the front and back views: metres up, and how far they stand off on its left and on its right. */
const FLANKS: readonly (readonly [up: number, left: number, right: number])[] = [
  [4.3, 0.26, 0.36], [4.08, 0.38, 0.42], [3.67, 0.46, 0.42], [3.25, 0.34, 0.28], [2.99, 0.34, 0.26], [1.87, 0.28, 0.36], [1.58, 0.3, 0.38], [1.38, 0.34, 0.41], [1.08, 0.42, 0.38], [0.8, 0.34, 0.54], [0.59, 0.28, 0.55], [0.3, 0.4, 0.55],
];
const downAt = (up: number): number => {
  let down = 0;
  while (LINE.at(down).p[1] > up && down < NECK) down += 0.01;
  return down;
};
/** The belly's joints, as read off the side view, in metres up. */
const PLATES = [4.52, 4.28, 4.02, 3.75, 3.53, 3.36, 3.15, 2.97, 2.78, 2.56, 2.31, 2.02, 1.51, 0.89, 0.33, -0.2].map((up) => (up < 0 ? NECK : downAt(up)));

function neckParts(): Part[] {
  const [skin, fins] = [Array.from({ length: RIBS }, () => new PaintMesh()), Array.from({ length: RIBS }, () => new PaintMesh())];
  const ribAt = (down: number): number => Math.max(0, Math.min(RIBS - 1, Math.floor(down / RIB)));
  skin.forEach((mesh, i) => tube(mesh, layNeck, i * RIB, (i + 1) * RIB, 1, i === 0 ? "high" : i === RIBS - 1 ? "low" : "none"));
  PLATES.slice(0, -1).forEach((from, i) => plate(skin[ribAt((from + PLATES[i + 1]!) / 2)]!, layNeck, from, PLATES[i + 1]!, i));
  // Scales grow towards the water.
  for (let [down, n] = [0.42, 0]; down < NECK - 0.1; n++) {
    const long = lerp(0.36, 0.54, down / NECK);
    row(skin[ribAt(down)]!, layNeck, down, long, 8, n % 2 === 0, n + 40);
    down += long * 0.8;
  }
  let last = 0.16;
  CREST.forEach(([front, up], i) => {
    // The place on the line this point lies behind.
    let [best, least] = [0, Infinity];
    for (let down = 0.1; down < NECK; down += 0.02) {
      const { p, belly } = LINE.at(down);
      const [dy, dz] = [up - p[1], front - p[2]];
      const off = Math.abs(dy * belly[2] - dz * belly[1]);
      if (dy * belly[1] + dz * belly[2] < 0 && off < least) [best, least] = [down, off];
    }
    const { p } = LINE.at(best);
    const out = Math.hypot(up - p[1], front - p[2]) - girth(best)[1] * 0.95;
    fin(fins[ribAt((last + best) / 2)]!, layNeck, last, best + 0.05, 0, Math.max(0.08, out), (best - last) / (best + 0.05 - last), i);
    last = best;
  });
  fin(fins[RIBS - 1]!, layNeck, last, NECK, 0, 0.3, 0.95, 40);
  for (const side of [1, -1]) FLANKS.forEach(([up, left, right], i) => {
    const down = downAt(up);
    fin(fins[ribAt(down - 0.15)]!, layNeck, Math.max(0.3, down - 0.36), Math.min(NECK, down + 0.05), side * 0.36, side > 0 ? left : right, 0.92, i + 20, 0.05);
  });
  return skin.flatMap((mesh, i): Part[] => {
    const [a, b] = [LINE.at(i * RIB), LINE.at((i + 1) * RIB)];
    const past = (p: Vec3, { p: o, up }: typeof a): number => (o[0] - p[0]) * up[0] + (o[1] - p[1]) * up[1] + (o[2] - p[2]) * up[2];
    const bend = (p: Vec3): { bone: string; share: number } => {
      const [below, above] = [past(p, a), -past(p, b)];
      return { bone: `n${i + 1}`, share: below <= 0 ? 0 : above <= 0 ? 1 : below / (below + above) };
    };
    return [{ bone: `n${i}`, mesh, bend }, { bone: `f${i}`, lit: "threat", mesh: fins[i]!, bend: (p) => ({ ...bend(p), bone: `f${i + 1}` }) }];
  });
}
function deepParts(): Part[] {
  return Array.from({ length: DEEP }, (_, i): Part[] => {
    const [skin, fins] = [new PaintMesh(), new PaintMesh()];
    const from = START + i * LINK;
    const lay: Lay = straight(FOOT, SMALL, from + LINK);
    tube(skin, lay, from, from + LINK, 1, i === DEEP - 1 ? "low" : "none");
    plate(skin, lay, from + 0.02, from + LINK, i + 60);
    row(skin, lay, from + LINK * 0.3, LINK * 0.72, 8, i % 2 === 0, i * 2 + 90, 1.1);
    row(skin, lay, from + LINK * 0.8, LINK * 0.72, 8, i % 2 !== 0, i * 2 + 91, 1.1);
    fin(fins, lay, from, from + LINK * 0.52, 0, 0.52 + (i % 2) * 0.09, 0.9, i * 2 + 70);
    fin(fins, lay, from + LINK * 0.5, from + LINK * 1.02, 0, 0.44 + (i % 3) * 0.07, 0.9, i * 2 + 71);
    const bend = ([, high]: Vec3): { bone: string; share: number } => ({ bone: `d${i} end`, share: Math.max(0, Math.min(1, 1 - (high - FOOT[1]) / (LINK * SMALL))) });
    return [{ bone: `d${i} top`, mesh: skin, bend }, { bone: `d${i} top`, lit: "threat", mesh: fins, bend }];
  }).flat();
}

/** Seconds in which one act leads over from the one before. */
const LEAD = 0.3;
const mixed = (a: Stance, b: Stance, k: number): Stance => ({
  knots: b.knots.map((v, i) => v.map((n, x) => lerp(a.knots[i]![x]!, n, k))) as unknown as Stance["knots"],
  head: b.head.map((n, x) => lerp(a.head[x]!, n, k)) as unknown as Vec, jaw: lerp(a.jaw, b.jaw, k), frill: lerp(a.frill, b.frill, k), pouch: lerp(a.pouch, b.pouch, k), ember: lerp(a.ember, b.ember, k), weak: lerp(a.weak, b.weak, k), run: lerp(a.run, b.run, k),
});
/** Its way tells how worn it is, and the page which part of the fight this is. While it rages, it only becomes so. */
const wayNow = (act: string, { way, phase = 0 }: Moment): number => (act === "rage" ? way : wayOf(aimOf(way), Math.max(phase, wornOf(way))));
/** Its stance now, `ago` seconds back. Out of a stagger or into it, it goes over more quickly. */
function stanceNow(act: string, t: number, moment: Moment, ago = 0): Stance {
  const { before } = moment;
  const way = wayNow(act, moment);
  const now = Math.max(0, t - ago);
  const own = stanceAt(act, now, way);
  // What begins below the water, or ends there, has nothing to lead over from.
  if (!before || now >= LEAD || act === "rise" || act === "surface" || act === "arrive" || before.act === act) return own;
  return mixed(stanceAt(before.act, before.t + now, way), own, smooth(0, act === "stagger" ? 0.14 : LEAD, now));
}

const quaternion = ([nod, yaw, tip]: Vec): Quaternion => {
  const about = (x: number, y: number, z: number, a: number): Quaternion => new Quaternion().setFromAxisAngle(new Vector3(x, y, z), a);
  return about(0, 1, 0, yaw).multiply(about(1, 0, 0, nod)).multiply(about(0, 0, 1, tip));
};
const FRONT = new Vector3(0, 0, 1);

/** Two swellings go with the body through its hoop, so many metres down from its head. */
const SWELLS = [8.5, 10.95] as const;
/** Where the head was drawn last, by whose it is: what it breathes begins there, and not where it is worked out a second time. */
export const drawn = new Map<number, { joint: Vector3; turn: Quaternion }>();
let latest: Rig | null = null;

// ---------- On the ground ----------

/**
 * How far the page is between two steps of the rules. It draws its nightmares before it tells anybody, so this goes by the clock
 * of the dream, and is set right in every frame by the effects.
 */
const clock: { w: World | null; ahead: number } = { w: null, ahead: 0 };
const between = (time: number): number => (clock.w ? Math.max(0, Math.min(1, (time - clock.ahead - clock.w.dream) / (STEP * paceOf(clock.w)))) : 1);
export function setClock(w: World, dream: number, k: number): void {
  Object.assign(clock, { w, ahead: dream - w.dream - k * STEP * paceOf(w) });
}
/** Which of the acts of its second form this is, if any. It falls in the form that it had. */
const crawlOf = (act: string, seed: number): CrawlName | null => (isCrawl(act) ? act : act === "death" && crawlers.has(seed) ? "dies" : null);
/** In the workshop it lies in a bend of its own, and goes along it. */
const PACE = 4.1;
function lyingNow(act: CrawlName, t: number, { seed, time, way }: Moment, dead: boolean): Lying {
  const foe = crawlers.get(seed);
  if (!foe) {
    const come = act === "slithers" ? t * PACE + way : way;
    const at = { x: 0, y: 0, z: 0, heading: 0 };
    return { ...at, way: wayBehind(at), come, basin: null };
  }
  const k = dead ? 1 : between(time);
  return lyingOf(foe, { x: lerp(foe.was.x, foe.x, k), y: lerp(foe.was.y, foe.y, k), z: lerp(foe.was.z, foe.z, k) });
}
function crawlNow(act: CrawlName, t: number, moment: Moment, come: number, ago = 0): Crawl {
  const { before, seed } = moment;
  const own = crawlers.get(seed)?.own;
  const now = Math.max(0, t - ago);
  const at = (name: CrawlName, when: number): Crawl => {
    const foe = crawlers.get(seed);
    const s = foe && name === "dies" ? fallAt(foe, when, come) : crawlAt(name, when, own?.aim ?? (name === "snaps" ? 5 : 1), own?.look ?? 0, come);
    // Once the rules have turned its way, its body has not swung any more.
    return own && own.swing === 0 ? { ...s, swing: 0 } : s;
  };
  const last = before && now < LEAD && before.act !== act ? crawlOf(before.act, seed) : null;
  return last && last !== act ? crawlBetween(at(last, before!.t + now), at(act, now), smooth(0, LEAD, now)) : at(act, now);
}

/** All that both forms are drawn from: its stance now and a moment ago, the curve of its body, and what it has on it. */
interface Now {
  s: Stance;
  ago(seconds: number): Stance;
  spine: Spine;
  worn: number;
  /** Null in the water. */
  crawls: CrawlName | null;
}
function nowOf(act: string, t: number, moment: Moment): Now {
  const crawls = crawlOf(act, moment.seed);
  if (!crawls) {
    const s = stanceNow(act, t, moment);
    return { s, ago: (seconds) => stanceNow(act, t, moment, seconds), spine: spineOf(s), worn: wornOf(wayNow(act, moment)), crawls };
  }
  const lying = lyingNow(crawls, t, moment, act === "death");
  const s = crawlNow(crawls, t, moment, lying.come);
  return { s, ago: (seconds) => crawlNow(crawls, t, moment, lying.come, seconds), spine: bodyOf(lying, s), worn: 1 + Math.min(1, moment.phase ?? 0), crawls };
}

function settle(rig: Rig, act: string, t: number, moment: Moment): void {
  latest = rig;
  const { s, ago, spine, worn, crawls } = nowOf(act, t, moment);
  /** It thins out only where all of it can be seen. */
  const thin = (down: number): number => (crawls ? thinAt(down) : 1);
  const swells = act === "coil" ? smooth(1.4, 1.62, t) * (1 - smooth(3.2, 3.45, t)) : 0;
  const thick = (down: number): number => 1 + 0.15 * swells * SWELLS.reduce((sum, at) => sum + Math.exp(-(((down - at) / 0.62) ** 2)), 0);
  for (let i = 0; i <= RIBS; i++) {
    const place = spine.at(i * RIB - s.run);
    const { at } = bones[i]!;
    rig.move(`n${i}`, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]).size(`n${i}`, thick(i * RIB));
    const turn = turnOf(place).multiply(HOME[i]!);
    rig.turns[i]!.copy(turn);
    // It bristles from the water upwards, and lies flat again in the same order.
    const angry = Math.min(1.4, ago((1 - i / RIBS) * 0.2).ember);
    const stands = 0.95 + 0.07 * worn + 0.17 * angry + 0.03 * Math.sin(moment.time * 3.3 - i * 0.8);
    rig.move(`f${i}`, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]).size(`f${i}`, 1 + (stands - 1) * 0.5, 1, stands * thick(i * RIB));
    rig.turns[rig.at(`f${i}`)]!.copy(turn);
  }
  for (let i = 0; i < DEEP; i++) for (const [end, down] of [["top", START + i * LINK], ["end", START + (i + 1) * LINK]] as const) {
    const name = `d${i} ${end}`;
    const place = spine.at(down - s.run);
    const n = rig.at(name);
    const { at } = bones[n]!;
    rig.move(name, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]).size(name, (thick(down) * thin(down)) / SMALL, 1 / SMALL, (thick(down) * thin(down)) / SMALL);
    rig.turns[n]!.copy(turnOf(place));
  }
  settleBack(rig, spine, crawls, t, moment);

  // The head, and what hangs on it: that answers a little later to where the head was.
  const joint = s.run ? spine.at(-s.run).p : s.knots[6];
  const turn = quaternion(s.head);
  rig.move("head", joint[0] - JOINT.head[0], joint[1] - JOINT.head[1], joint[2] - JOINT.head[2]);
  rig.turns[rig.at("head")]!.copy(turn);
  rig.turn("jaw", (s.jaw - 1) * 0.4 + 0.012 * Math.sin(moment.time * 3.1));
  rig.turn("tongue", Math.max(-0.12, (s.jaw - 0.9) * -0.35) + 0.05 * Math.sin(moment.time * 2.3), 0.05 * Math.sin(moment.time * 1.7));
  const back = turn.clone().invert();
  const [soon, late] = [ago(0.07), ago(0.14)];
  const speed = (a: Stance, b: Stance, by: number): Vector3 => new Vector3(...a.knots[6]).sub(new Vector3(...b.knots[6])).divideScalar(by);
  const [fast, was] = [speed(s, soon, 0.07), speed(soon, late, 0.07)];
  const flat = joint[1] < 1.35 && (joint[1] > 0 || crawls) ? smooth(0.6, 1.35, joint[1]) * 0.28 + 0.72 : 1;
  // A bag of oil: it hangs down, lags behind, and is thrown forward when the head stops.
  const pull = was.clone().sub(fast).multiplyScalar(0.05).add(new Vector3(0, -1, 0)).clampLength(0.6, 1.6).applyQuaternion(back);
  // Under a head that lies on the planks there is no room to swing forwards: it would come through the jaw.
  rig.turn("pouch", Math.max(flat < 1 ? -0.04 : -0.34, Math.min(0.8, -pull.z * 0.8)), 0, Math.max(-0.38, Math.min(0.38, pull.x * 0.55)));
  const throb = 1 + 0.025 * Math.sin(moment.time * 5.2);
  // It swells downwards more than to its sides, so that the jaw stays free of it.
  const round = throb * (s.pouch > 1 ? 1 + (s.pouch - 1) * 0.72 : s.pouch);
  rig.move("pouch", ...sagOf(s));
  rig.size("pouch", round * lerp(1.12, 1, flat), s.pouch * throb * flat, round);
  // Two lids of hide are shut over it as long as it is hard, and snap open like a locket when it is bare.
  const bare = smooth(BARE - 0.09, BARE + 0.09, s.weak);
  const lid = lerp(LID, 1, bare);
  for (const [side, k] of [["left", 1], ["right", -1]] as const) {
    rig.turn(`lid ${side}`, 0, Math.sin(bare * Math.PI) * 0.8 * k, 0).size(`lid ${side}`, lid);
    // Shut, there is only the dark hollow. The one beside the broken horn goes first.
    const beat = act === "idle" || act === "lies" ? (t + 0.4) % 3 : 1;
    const shut = act === "death" || crawls === "dies" ? smooth(0, 0.25, t - (crawls ? CRAWL_WHEN.dies : WHEN.death).falls - (side === "left" ? 0.35 : 0.75)) : 1 - smooth(0.05, 0.1, Math.abs(beat - 0.1));
    const wide = 0.92 + 0.2 * Math.min(1, s.ember);
    rig.size(`eye ${side}`, wide, wide * (1 - 0.97 * shut), wide);
  }
  // What it has lost: a horn at each mark, and under torn scales it glows.
  for (const [n, side, k] of [[0, "left", 1], [1, "right", -1]] as const) {
    const gone = act === "rage" && worn < n + 1 && worn > n ? Math.max(0, t - WHEN.rage.breaks) : worn > n + 0.5 ? 9 : 0;
    const fly = back.clone();
    if (gone > 0) {
      const off = new Vector3(2.4 * gone * k, 2.2 * gone - 4.9 * gone ** 2, -1.4 * gone).applyQuaternion(fly);
      rig.move(`horn ${side}`, off.x, off.y, off.z).turn(`horn ${side}`, gone * 9, 0, gone * 6 * k).size(`horn ${side}`, Math.max(0.001, 1 - smooth(0.55, 0.8, gone)));
    }
  }
  WOUNDS.forEach(({ from }, i) => rig.size(`wound ${i}`, Math.max(0.05, smooth(from + 0.1 + (i % 3) * 0.2, from + 0.5 + (i % 3) * 0.2, worn)) / FOLDED));
  // Wind folds the frills, and a stop throws them open.
  const wind = fast.clone().applyQuaternion(back).dot(FRONT) * 0.045 - was.clone().sub(fast).applyQuaternion(back).dot(FRONT) * 0.02;
  const open = Math.max(-0.35, Math.min(1.5, lerp(soon.frill, s.frill, 0.4) - Math.max(-0.5, Math.min(0.7, wind)) + 0.05 * Math.sin(moment.time * 4.1)));
  for (const [side, k] of [["left", 1], ["right", -1]] as const) {
    // The one beside the broken horn hangs, torn.
    const own = open * (side === "right" ? 1 - 0.3 * Math.max(0, worn - 1) : 1 - 0.18 * Math.min(1, worn)) + 0.05 * k * Math.sin(moment.time * 2.7);
    rig.turn(`frill ${side}`, (own - 1) * 0.12, (1 - own) * 0.62 * k, (own - 1) * 0.3 * k);
    rig.turn(`fan ${side}`, (own - 1) * -0.1, (1 - own) * 0.62 * k, (own - 1) * -0.28 * k);
  }
}

/** The end of its tail, and its lanterns: they stand up out of its back, and swing a little behind it. */
function settleBack(rig: Rig, spine: Spine, crawls: CrawlName | null, t: number, { time }: Moment): void {
  const put = (name: string, [x, y, z]: Vec, turn: Quaternion, size: number): void => {
    rig.move(name, x - FOOT[0], y - FOOT[1], z - FOOT[2]).size(name, size);
    rig.turns[rig.at(name)]!.copy(turn);
  };
  const end = START + DEEP * LINK;
  const tail = spine.at(end - 0.1);
  put("fluke", tail.p, turnOf(tail), crawls ? 1 / SMALL : 0.001);
  LANTERNS.forEach(({ down, wide }, i) => {
    const place = spine.at(down);
    const high = deepAt(down) * LANTERN.off;
    const p = place.p.map((v, n) => v - place.belly[n]! * high) as unknown as Vec;
    // It has them only on the ground: as it shows itself they burst out of its back one after another.
    const out = crawls === "shows" ? smooth(0.12 + i * 0.13, 0.3 + i * 0.13, t) : crawls === "pours" ? 0.55 : 1;
    const sways = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.sin(time * 2.6 + i * 1.9) * 0.05);
    put(`lantern ${i}`, p, turnOf(place).multiply(sways), crawls ? Math.max(0.55, out + 0.25 * Math.sin(out * Math.PI)) * (wide / SMALL) : 0.001);
  });
}

export const creature: Creature = {
  name: "leviathan", height: 6, shadow: 1.1, bones,
  parts: () => [...neckParts(), ...deepParts(), ...headParts(), ...flukeParts("fluke", FOOT, SMALL), ...LANTERNS.flatMap((_, i) => lanternParts(`lantern ${i}`, FOOT, SMALL)), ...WOUNDS.flatMap(wound)],
  acts: { ...ACTS, ...CRAWLS },
  pose: settle,
  glow(act, t, moment) {
    const crawls = crawlOf(act, moment.seed);
    const { ember, weak } = crawls ? crawlNow(crawls, t, moment, 0) : stanceNow(act, t, moment);
    if (act === "breath" && latest) {
      const n = latest.at("head");
      drawn.set(moment.seed, { joint: new Vector3(...JOINT.head).add(latest.moves[n]!), turn: latest.turns[n]!.clone() });
    }
    const bare = smooth(BARE - 0.09, BARE + 0.09, weak) * (0.85 + 0.3 * weak);
    // Its lanterns never go out before it does; they flare up as its throat opens.
    const lit = crawls === "dies" ? lerp(bare, 0.25 * (1 - smooth(3, 4.2, t)), smooth(1, 2.4, t)) : crawls ? Math.max(0.62, bare) : bare;
    return { weak: lit * (0.94 + 0.06 * Math.sin(moment.time * 5.2)), threat: ember, gone: crawls === "dies" ? smooth(3.6, 5.3, t) : act === "death" ? smooth(WHEN.death.drags + 1.25, WHEN.death.under + 0.1, t) : 0 };
  },
  // From the horns down to the water.
  burns: [6, 0],
};
