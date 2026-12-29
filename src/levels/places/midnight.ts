import { SPELLS } from "../../arena/cards";
import { FIRST_HOUR, MIDNIGHT } from "../../arena/waves";
import { WEAPONS } from "../../arena/weapons";
import { kindOf } from "../bars";
import { castRay, footing, type Pose } from "../ground";
import { fell } from "../blows";
import { eyeOf } from "../pilot";
import { bring } from "../play";
import { clamp, FETCHES, flatGap, headingTo, hurt, inZone, isClear, isLeftBy, layZone, type Level, moodOf, near, type Orders, passes, pathAt, type Spot, STEP, turnTo, type World } from "../world";
import { ABOVE, BAR, barAt, CLOUD, cloudAt } from "./midnight-above-plan";
import { aboveOwn, abovePilot, stepAbove } from "./midnight-above";
import { BEATS } from "./midnight-beats";
import { harden, isDone, isOn, type Midnight, type MidnightOwn, say, shine, stepTarget, strikeFoes } from "./midnight-own";
import {
  CRANK, CURTAIN, DOMINO, DOMINOES, HAND, handAt, HORSES, horseAt, JACK, JACKS, LIMELIGHTS, limelightAt, LATCHES, PAPER, PAPERS, PENDULUMS, pendulumAt, round, STONE, underPendulum, WAITS, WALK, Y,
} from "./midnight-plan";
import { stepUnder, underOwn, underPilot } from "./midnight-under";
import { TRAP, trapAt, UNDER } from "./midnight-under-plan";
import { ALL_FLOORS, ALL_GIFTS, ALL_LEAPS, ALL_MOVERS, ALL_OFF, ALL_WALLS, P, PART_AT, PATH, RIDE, S } from "./midnight-way";
import { rideDown, stepWest, westOwn, westPilot } from "./midnight-west";
import { BACKWARDS, TRAIN_RIDES, trainAt, WEST } from "./midnight-west-plan";

/**
 * The Puppet Causeway (`midnight`): a great S through a toy theatre that hangs in the night, always in sight of the Great
 * Clock, and into the full 12.5 s midnight scene and the three phases of the Marionette. Every toy on the way plays with
 * whoever comes near, with him and with the nightmares alike. First they play with him; then he goes inside them and winds
 * them up; then he walks under, behind and above the show. The plan of the first turn is `midnight-plan.ts`; this file has
 * its rules, the two places that are walked twice, and midnight. The others have files of their own.
 */

export type { MidnightOwn };

/** Smooth clock hour from 8 at start up to 11.92 at the arena gate, then 12 from midnight on. */
export function midnightHour(w: World<MidnightOwn>): number {
  const own = w.own;
  if (own.phase !== "before") return 12;
  return Math.min(FIRST_HOUR + 4 - 1 / 12, FIRST_HOUR + (Math.max(0, w.s) / S.gate) * 4);
}

/** Skips straight to the end of the Midnight cutscene (matches `skipMidnight` in `src/arena/fight.ts`). */
export function skipMidnightScene(w: World<MidnightOwn>): void {
  const own = w.own;
  if (own.phase !== "midnight" || own.sceneT < 0.6) return;
  own.skipAsked = true;
}

function finishMidnight(w: World<MidnightOwn>): void {
  const own = w.own;
  own.phase = "boss";
  own.sceneT = MIDNIGHT.ends;
  w.flags.delete("midnight-scene");
  const { hero } = w;
  Object.assign(hero, {
    x: MIDNIGHT.hero.x, z: MIDNIGHT.hero.z, y: 0, was: { x: MIDNIGHT.hero.x, y: 0, z: MIDNIGHT.hero.z },
    vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: 0, pitch: -0.08, safe: 1, health: 100,
    lucidity: Math.max(hero.lucidity, 2), reloading: 0, shots: WEAPONS[hero.weapon].shots,
    dodging: null, diving: null, snared: 0, tangled: 0, bound: 0,
  });
  hero.on = footing(w, hero, 1)?.floor ?? null;
  let boss = w.foes.find(({ who }) => who === "marionette");
  if (!boss) {
    const state = w.beats["b-midnight"];
    if (state) state.queue = [];
    boss = bring(w, { who: "marionette", x: MIDNIGHT.boss.x, z: MIDNIGHT.boss.z, heading: Math.PI }, "b-midnight");
    own.summoned = true;
  }
  if (boss.mood === "rise") moodOf(boss, "chase");
  Object.assign(boss, { x: MIDNIGHT.boss.x, z: MIDNIGHT.boss.z, y: 0, heading: Math.PI, t: 0 });
  w.events.push({ kind: "own", what: "midnight-end", x: 0, y: 0, z: 0 });
}

/** For the machine that plays: from where each crank is seen, beside the lane of its box. */
const SEES = [{ x: -35, z: -84.4 }, { x: -33.4, z: -74.4 }, { x: -36.6, z: -73.6 }] as const;

function stepPendulums(w: Midnight): void {
  const { hero } = w;
  for (const plan of PENDULUMS) {
    if (Math.hypot(hero.x - plan.x, hero.z - plan.z) > 40) continue;
    const bob = pendulumAt(plan, w.dream);
    const way = Math.sign(bob.aside - pendulumAt(plan, w.dream - 1 / 60).aside) || 1;
    const push = { x: Math.cos(plan.turn) * way * 7, z: -Math.sin(plan.turn) * way * 7 };
    const meets = (at: Spot, r: number): boolean => {
      const { across, along } = underPendulum(plan, at);
      return Math.abs(at.y - plan.y) < 1.8 && Math.abs(along) < plan.hd + r && Math.abs(across - bob.aside) < plan.hw + r;
    };
    if (meets(hero, 0.32) && hurt(w, plan.damage, bob)) {
      [hero.kx, hero.kz] = [push.x, push.z];
      say(w, "pendulum-hit", { ...bob, y: hero.y + 1 });
    }
    if (strikeFoes(w, (foe) => !kindOf(foe).tune.flies && meets(foe, 0.45), 18, push, "pendulum-hit", 0.7) .length > 0 && isOn(w, "b-lured")) spring(w, { ...bob, y: plan.y + 1 });
  }
}
/** A blow of a pendulum runs on to the gate and springs a latch. */
function spring(w: Midnight, from: Spot): void {
  const { own } = w;
  if (own.latches >= LATCHES.length) return;
  own.sprung = { from, at: w.time };
  say(w, "latch-springs", LATCHES[own.latches++]!);
  if (own.latches === LATCHES.length) w.flags.add("pendulum-latches");
}
/** As long as a latch holds, there is always somebody left to lure. */
function stepLured(w: Midnight, dt: number): void {
  const { own, hero } = w;
  if (!isOn(w, "b-lured") || w.beats["b-lured"]!.queue.length > 0) return;
  const here = w.foes.filter(({ beat }) => beat === "b-lured");
  own.lures = here.length < 2 ? own.lures + dt : 0;
  if (own.lures < 1.2) return;
  own.lures = 0;
  const [head, foot] = [8, 84].map((deg) => round(WALK, WALK.mid, deg, Y.bench * (1 - deg / 90)));
  bring(w, { who: here.some(({ who }) => who === "tin_hussar") ? "teeth" : "tin_hussar", ...(flatGap(hero, head!) > 8 ? head! : foot!) }, "b-lured");
}

/** The way on opens by itself: the shutter before the stage, and the great curtain. The first of his soldiers stands where the lamp falls as it goes on. */
function stepTheatre(w: Midnight): void {
  const since = (beat: string): number => (isOn(w, beat) ? w.time - w.beats[beat]!.begun! : -1);
  if (since("b-wake") >= WAITS.shutter && !w.off.has("gate-wings")) {
    w.off.add("gate-wings");
    say(w, "shutter-up", { x: 26.4, y: 3, z: -130 });
  }
  if (since("b-reveal") >= WAITS.curtain && !w.off.has(CURTAIN.id)) w.off.add(CURTAIN.id);
  const { queue, begun } = w.beats["b-limelight"]!;
  const first = queue[0];
  if (begun !== null || !first?.own?.lit) return;
  const { x, z } = limelightAt(0, w.dream);
  queue[0] = { ...first, x: Math.min(x, 15.5), z, heading: Math.PI / 2 };
}
/** Marks to step out on. Whoever would come too near to him takes another one, the furthest from him. */
const MARKS: Readonly<Record<string, readonly (readonly [x: number, z: number])[]>> = {
  "b-jacks": [[-41.5, -80], [-33.6, -74.6], [-31, -86], [-40, -71.4]], "b-rehearsal": [[-34, -76], [-39.6, -72.8], [-29, -81], [-40, -89]],
  "b-varnish": [[93, -112], [82, -112.6], [94.4, -125.4], [81, -126.6]], "b-mouseholes": [[97.6, -61], [104, -66], [100, -69], [98, -79]], "b-wind": [[55, -45], [69, -45], [68.6, -35.4], [62, -47.8]],
  "b-major": [[17, -74], [31, -74], [14, -60], [31, -58]], "b-quay": [[-38.8, -48], [-32.2, -56.6], [-38.8, -56.6]], "b-pits": [[-1, -78], [11.4, -77.6], [11, -84], [-1, -84.6]],
  "b-cannon": [[-3.8, -98.2], [2.8, -101.6], [-3.6, -90.4], [2.8, -90.4]], "b-thunder": [[6, -126], [22, -126], [22, -130.4], [6, -130.8]], "b-scene": [[8, -149.6], [20, -149.6], [31, -149.6], [2, -148]],
  "b-benefit": [[5, -122], [22, -133], [5, -134], [22, -121]], "b-knots": [[-11.4, -87], [-1.4, -87], [-6, -83.6], [-10, -94]], "b-spool": [[-7, -64], [-17, -64], [-12, -58.6], [-12, -69.4]],
  "b-bell-hall": [[-4, -24], [4, -38], [4, -20]], "b-curtain-call": [[-3, -20], [2.6, -16.5], [4, -37], [-4, -37]],
};
function keepsAway(w: Midnight): void {
  for (const [beat, marks] of Object.entries(MARKS)) {
    const { queue, done } = w.beats[beat]!;
    if (done !== null) continue;
    queue.forEach((one, i) => {
      if (one.y !== undefined || flatGap(one, w.hero) > 4.6) return;
      const [x, z] = [...marks].sort((a, b) => flatGap({ x: b[0], z: b[1] }, w.hero) - flatGap({ x: a[0], z: a[1] }, w.hero)).find(([a, b]) => !queue.some((other) => other.x === a && other.z === b)) ?? marks[0]!;
      queue[i] = { ...one, x, z };
    });
  }
}
/** What a flag or a metre ends takes its nightmares with it. */
const SWEPT = ["b-lured", "b-jacks", "b-file", "b-train", "b-folding-stair", "b-wind"] as const;
function sweep(w: Midnight): void {
  for (const foe of [...w.foes]) if (SWEPT.some((beat) => foe.beat === beat && isDone(w, beat))) fell(w, foe, false, "away");
}

function stepLimelight(w: Midnight): void {
  const i = LIMELIGHTS.findIndex(({ beats }) => beats.some((beat) => isOn(w, beat)));
  if (i >= 0) shine(w, limelightAt(i, w.dream), LIMELIGHTS[i]!.r);
}

/** Seconds that a box has been in its round: it warns, strikes, and winds itself back in. Null before its first. */
export function jackAt(i: number, jacks: number): number | null {
  const since = jacks - JACKS[i]!.at;
  return since < 0 ? null : since % JACK.period;
}
export const crankAt = (i: number): Spot => ({ x: JACKS[i]!.x, y: Y.bench + CRANK.up, z: JACKS[i]!.z });
/** Whether a shot would jam it now: from its first turn until the glove is back in its box. */
export function cranks(own: MidnightOwn, i: number): boolean {
  const t = jackAt(i, own.jacks);
  return !own.jammed[i] && t !== null && t < JACK.warn + JACK.lasts + JACK.back;
}
/** While a crank turns it can be shot like something that flies: gone from the air, it has jammed. */
function jam(w: Midnight): void {
  const { own } = w;
  const on = isOn(w, "b-jacks");
  JACKS.forEach(({ x, z, reach }, i) => {
    const { target, shot } = stepTarget(w, own.cranks[i]!, on && cranks(own, i), crankAt(i), { kind: "crank", r: CRANK.r, health: CRANK.health });
    own.cranks[i] = target;
    if (!shot) return;
    own.jammed[i] = true;
    w.zones = w.zones.filter((zone) => zone.kind !== "jack" || Math.hypot(zone.x - x, zone.z - z) > JACK.r + reach / 2 + 0.1);
    say(w, "jack-jams", crankAt(i));
    if (own.jammed.every(Boolean)) w.flags.add("boxes-jammed");
  });
}
function stepJacks(w: Midnight, dt: number): void {
  const { own, hero } = w;
  jam(w);
  if (!isOn(w, "b-jacks")) return;
  const before = own.jacks;
  own.jacks += dt;
  JACKS.forEach(({ x, z, turn, reach, at }, i) => {
    const t = jackAt(i, own.jacks);
    if (t === null || own.jammed[i]) return;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const far = JACK.r + reach / 2;
    const lane = { x: x + s * far, y: Y.bench, z: z + c * far };
    const was = before <= at ? -1 : jackAt(i, before)!;
    if (was < 0 || t < was) {
      layZone(w, null, lane, { kind: "jack", warn: JACK.warn, lasts: JACK.lasts, damage: JACK.damage, hw: JACK.hw, hd: reach / 2, turn, tall: 2 });
      say(w, "jack-crank", { x, y: Y.bench + 1, z });
      return;
    }
    if (!passes(was, dt, JACK.warn)) return;
    say(w, "jack-strike", { x: x + s * 2, y: Y.bench + 1.4, z: z + c * 2 });
    const hits = (body: Spot, r: number): boolean => inZone({ id: 0, by: -1, kind: "", warn: 0, lasts: 0, damage: 0, every: null, t: 0, hit: null, ...lane, hw: JACK.hw, hd: reach / 2, turn, tall: 2 }, body, r);
    if (hits(hero, 0.15) && hurt(w, JACK.damage, { x, z })) [hero.kx, hero.kz] = [s * JACK.push, c * JACK.push];
    strikeFoes(w, (foe) => hits(foe, 0.35), JACK.foes, { x: s * JACK.push, z: c * JACK.push }, "jack-hit");
  });
}

/** Three volleys tear a paper screen, whoever stands behind it. */
function stepPapers(w: Midnight): void {
  const { own } = w;
  if (w.fired === own.fired) return;
  own.fired = w.fired;
  // What the shot did is told only after the rules have had their turn, so they look along it themselves.
  const { hero } = w;
  const [yaw, pitch] = [hero.yaw, hero.pitch];
  const way = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)] as const;
  const { what } = castRay(w, [hero.x, hero.y + 1.65, hero.z], [...way], 40);
  for (const { id, x, z } of PAPERS) {
    if (!what || !("id" in what) || what.id !== id || w.off.has(id)) continue;
    own.torn[id] = (own.torn[id] ?? 0) + 1;
    const gone = own.torn[id]! >= PAPER.stands;
    if (gone) w.off.add(id);
    say(w, gone ? "paper-tears" : "paper-hit", { x, y: Y.bench + 1.6, z });
  }
}

function stepCarousel(w: Midnight, dt: number): void {
  const { own, hero } = w;
  // Wound up, it begins the wrong way round, slowly, while he is still far away.
  const wish = isOn(w, "b-gallop") ? HORSES.pace : isOn(w, "b-major") ? BACKWARDS.pace : isOn(w, "b-tune") ? -0.12 : 0;
  const most = (Math.abs(wish) > Math.abs(own.gallop) ? HORSES.pace / HORSES.warn : 0.25) * dt;
  own.gallop += clamp(wish - own.gallop, -most, most);
  own.turned += own.gallop * dt;
  if (Math.abs(own.gallop) < HORSES.pace * 0.6) return;
  const way = Math.sign(own.gallop);
  for (let i = 0; i < HORSES.count; i++) {
    const horse = horseAt(i, own.turned);
    const push = { x: Math.sin(horse.turn) * 6 * way, z: Math.cos(horse.turn) * 6 * way };
    if (Math.abs(hero.y - Y.carousel) < 1.2 && flatGap(hero, horse) < HORSES.reach + 0.3 && hurt(w, HORSES.damage, horse)) {
      [hero.kx, hero.kz] = [push.x, push.z];
      say(w, "horse-hit", { ...horse, y: hero.y + 1 });
    }
    rideDown(w, strikeFoes(w, (foe) => !kindOf(foe).tune.flies && flatGap(foe, horse) < HORSES.reach + 0.4, HORSES.foes, push, "horse-hit"));
  }
}

/** Seconds for which the hand stops halfway, as the clock strikes. */
export const HALTS = 1.8;
function stepHand(w: Midnight, dt: number): void {
  const { own, hero, movers } = w;
  if (own.ride === null) {
    own.boards = hero.on?.mover === "hand" && isOn(w, "b-hand") ? own.boards + dt : 0;
    if (own.boards < 0.7) return;
    own.ride = 0;
    say(w, "hand-lifts", HAND.from);
  }
  const left = isLeftBy(w, ["hand"], HAND.from, HAND.to);
  if (own.ride > HAND.seconds && !(left && isOn(w, "b-hand"))) return;
  if (left) {
    // It has gone without him: it comes back, and waits.
    own.ride = Math.min(own.ride, HAND.seconds) - dt * FETCHES;
    Object.assign(movers.hand!.now, handAt(Math.max(0, own.ride)));
    own.halt = 0;
    if (own.ride <= 0) [own.ride, own.boards] = [null, 0];
    return;
  }
  if (passes(own.ride, dt, HAND.seconds)) say(w, "hand-lands", HAND.to);
  if ((own.halt = Math.max(0, own.halt - dt)) > 0) return;
  if (passes(own.ride, dt, HAND.seconds / 2)) {
    say(w, "hour-strike", { x: 0, y: 12, z: 78 });
    say(w, "hand-stops", movers.hand!.now);
    own.halt = HALTS;
  }
  own.ride += dt;
  Object.assign(movers.hand!.now, handAt(own.ride));
}

/** Where he leans on the first of them. */
export const STONE_AT: Spot = { x: DOMINOES[0]!.x - Math.sin(DOMINOES[0]!.turn) * (DOMINO.long / 2), y: Y.quay, z: DOMINOES[0]!.z - Math.cos(DOMINOES[0]!.turn) * (DOMINO.long / 2) };
/** Seconds after the first push at which a domino lies. */
export const liesAt = (i: number): number => DOMINO.first + i * DOMINO.beat;
function stepDominoes(w: Midnight, dt: number): void {
  const { own } = w;
  if (own.falling === null) {
    // He leans on it until it gives way.
    if (!isOn(w, "b-dominoes") || !w.hero.on || flatGap(w.hero, STONE_AT) > 2.1) return;
    if (own.leans % 0.7 < dt) say(w, "domino-leans", STONE_AT);
    if ((own.leans += dt) < WAITS.push) return;
    own.falling = 0;
    say(w, "domino-push", DOMINOES[0]!);
  }
  if (own.falling > 9) return;
  // It tips once it is pushed, and he can follow.
  if (passes(own.falling, dt, DOMINO.first - DOMINO.falls)) w.off.add(STONE);
  DOMINOES.forEach((one, i) => {
    if (!passes(own.falling!, dt, liesAt(i))) return;
    w.off.delete(one.id);
    say(w, `domino-${i}`, one);
  });
  // The way is there: the rest falls before him as he crosses.
  if (passes(own.falling, dt, liesAt(4))) w.flags.add("dominoes-lie");
  own.falling += dt;
}

/** What has carried him already is where it brought him, for whoever begins behind it. */
function settled(part: number): Record<string, Pose> {
  return {
    ...(part > P.carousel && { train: trainAt(TRAIN_RIDES) }), ...(part > P.dominoes && { trap: trapAt(TRAP.seconds) }), ...(part > P.wings && { cloud: cloudAt(CLOUD.seconds) }), ...(part > P.crosses && { bar: barAt(BAR.seconds) }),
  };
}
const PARTS: readonly { name: string; line: string; plain?: boolean }[] = [
  { name: "The Toy Theatre", line: "Someone hung the puppets away for the night—not all of them sleep." },
  { name: "The Pendulum Walk", line: "The Great Clock looms ahead, and the bridge bends beneath swinging brass." },
  { name: "The Toymaker's Bench", line: "Everything here is built to toy scale—mind the jack-in-the-boxes.", plain: true },
  { name: "The Midnight Carousel", line: "Nobody rides at this hour—yet the painted horses still wake." },
  { name: "Unfinished Faces", line: "Blank wooden dolls glide down the line, waking as their eyes are painted.", plain: true },
  { name: "The Doll's House", line: "At last, a table and chair built to your size—and that's the trap." },
  { name: "The Works", line: "Every mechanism needs a hand to wind its key.", plain: true },
  { name: "The Wrong Way Round", line: "You wound the works—now the carousel spins backward." },
  { name: "The Domino Fall", line: "Topple the first stone, and the rest lay down a bridge.", plain: true },
  { name: "The Paper Sea", line: "Cardboard waves roll on wooden spindles beneath the stage." },
  { name: "Under the Stage", line: "Down in the cellar where stage thunder is rolled by hand.", plain: true },
  { name: "The Empty Wings", line: "You've stood in these wings before—only one hook remains empty." },
  { name: "The Crosses", line: "Look down over the stage—nobody is holding the strings.", plain: true },
  { name: "Midnight", line: "Twelve strokes ring out, and the Marionette drops from the dial." },
];
export const midnight: Level<MidnightOwn> = {
  name: "midnight",
  title: "The Puppet Causeway",
  about: "Cross a suspended toy theatre under the Great Clock's stare. Dodge pendulums, rogue horses, and punching jacks before midnight drops the Marionette.",
  parts: PARTS.map((part, i) => ({ ...part, at: PART_AT[i]! })),
  path: PATH, floors: ALL_FLOORS, walls: ALL_WALLS, off: ALL_OFF, leaps: ALL_LEAPS, movers: ALL_MOVERS, gifts: ALL_GIFTS,
  rides: { hand: RIDE, ...WEST.rides, ...UNDER.rides, ...ABOVE.rides }, beats: BEATS,
  rules: {
    create(w) {
      const over = w.part >= P.dominoes;
      for (const [name, pose] of Object.entries(settled(w.part))) Object.assign(w.movers[name]!.now, pose);
      if (over) Object.assign(w.movers.hand!.now, handAt(HAND.seconds));
      if (w.part > P.dominoes) {
        for (const { id } of DOMINOES) w.off.delete(id);
        w.off.add(STONE);
      }
      return {
        phase: "before",
        sceneT: 0,
        struck: 0,
        hour: Math.floor(FIRST_HOUR + (Math.max(0, w.s) / S.gate) * 4),
        stagedHero: false,
        summoned: false,
        skipAsked: false,
        knocked: new Map(), lit: new Set(),
        jacks: 0, jammed: JACKS.map(() => w.part > P.bench), cranks: JACKS.map(() => null), latches: w.part > P.walk ? LATCHES.length : 0, sprung: null, lures: 0, leans: 0, torn: {}, fired: 0, turned: 0.3, gallop: 0, boards: 0, halt: 0,
        ride: over ? HAND.seconds + 1 : null, falling: w.part > P.dominoes ? 99 : null, west: westOwn(w.part), under: underOwn(w.part), above: aboveOwn(w.part),
      };
    },
    step(w, dt) {
      const own = w.own;
      if (own.phase === "before") {
        // The way goes back through the doll's house one floor higher: as long as he fights below, he is below.
        if (w.part === P.house && !isDone(w, "b-mouseholes")) w.s = Math.min(w.s, S.house + 24);
        stepTheatre(w);
        keepsAway(w);
        stepPendulums(w);
        stepLured(w, dt);
        stepLimelight(w);
        harden(w);
        stepJacks(w, dt);
        stepPapers(w);
        stepCarousel(w, dt);
        stepHand(w, dt);
        stepDominoes(w, dt);
        stepWest(w, dt);
        stepUnder(w, dt);
        stepAbove(w, dt);
        sweep(w);
      }
      const boss = w.foes.find((f) => f.who === "marionette");
      if (boss?.own.snare?.caught && w.hero.tangled > 0) w.hero.slowed = 0;
      if (w.flags.has("marionette-fell") && own.phase !== "won") {
        own.phase = "won";
        w.events.push({ kind: "own", what: "midnight-won", x: 0, y: 0, z: 0 });
      }
      if (own.phase === "before") {
        const whole = Math.floor(midnightHour(w));
        if (whole > own.hour && whole < 12) {
          own.hour = whole;
          w.events.push({ kind: "own", what: "hour-strike", x: 0, y: 12, z: 78 });
        }
        const beat = w.beats["b-midnight"];
        if (beat && beat.begun !== null) {
          own.phase = "midnight";
          own.sceneT = 0;
          own.struck = 0;
          own.stagedHero = false;
          own.summoned = false;
          own.skipAsked = false;
          w.flags.add("midnight-scene");
          w.events.push({ kind: "own", what: "midnight-start", x: 0, y: 0, z: 0 });
        }
        return;
      }
      if (own.phase !== "midnight") return;
      if (own.skipAsked) {
        finishMidnight(w);
        return;
      }
      // Advance on real step time (never slowed by Lucid Sight).
      const prev = own.sceneT;
      own.sceneT += 1 / 60;
      const { hero } = w;
      hero.safe = 0.5;
      if (own.sceneT >= MIDNIGHT.stages && !own.stagedHero) {
        own.stagedHero = true;
        Object.assign(hero, {
          x: MIDNIGHT.hero.x, z: MIDNIGHT.hero.z, y: 0, was: { x: MIDNIGHT.hero.x, y: 0, z: MIDNIGHT.hero.z },
          vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: 0, pitch: -0.08, aiming: false, sprinting: false,
          dodging: null, diving: null, snared: 0, tangled: 0, bound: 0, reloading: 0,
          health: 100, shots: WEAPONS[hero.weapon].shots, lucidity: Math.max(hero.lucidity, Math.min(SPELLS.stars, 2)),
        });
        hero.on = footing(w, hero, 1)?.floor ?? null;
        w.events.push({ kind: "own", what: "midnight-staged", x: hero.x, y: 0, z: hero.z });
      } else if (own.stagedHero) {
        hero.x = near(hero.x, MIDNIGHT.hero.x, 0.04, dt);
        hero.z = near(hero.z, MIDNIGHT.hero.z, 0.04, dt);
        [hero.vx, hero.vz] = [0, 0];
      }
      for (let i = own.struck; i < MIDNIGHT.strikes.length; i++) {
        if (own.sceneT >= MIDNIGHT.strikes[i]!) {
          own.struck = i + 1;
          w.events.push({ kind: "own", what: `midnight-strike-${own.struck}`, x: 0, y: 17, z: 78 });
        }
      }
      if (prev < MIDNIGHT.rises && own.sceneT >= MIDNIGHT.rises && !own.summoned) {
        const state = w.beats["b-midnight"];
        if (state) state.queue = [];
        const boss = bring(w, { who: "marionette", x: MIDNIGHT.boss.x, z: MIDNIGHT.boss.z, heading: Math.PI }, "b-midnight");
        boss.mood = "rise";
        own.summoned = true;
      }
      if (own.sceneT >= MIDNIGHT.ends) finishMidnight(w);
    },
  },
  pilot(w, draft) {
    const { own, hero } = w;
    const still = { ahead: 0, right: 0, dodge: false };
    if (own.phase === "midnight") return { ...draft, ...still, fire: false, reload: false, cast: null };
    const to = (at: { x: number; z: number }): Partial<Orders> => {
      const d = headingTo(hero, at) - draft.yaw;
      return { ahead: Math.cos(d), right: -Math.sin(d), dodge: false };
    };
    // It turns to a crank that is winding, if it can see it, and shoots as soon as it looks there.
    const wound = JACKS.findIndex((_, i) => isOn(w, "b-jacks") && cranks(own, i) && isClear(w, [hero.x, hero.y + 1.5, hero.z], [crankAt(i).x, crankAt(i).y, crankAt(i).z]));
    if (wound >= 0) {
      const at = crankAt(wound);
      const [dy, dp] = [turnTo(hero.yaw, headingTo(hero, at)), Math.atan2(hero.y + 1.65 - at.y, flatGap(at, hero)) - hero.pitch];
      const [yaw, pitch] = [hero.yaw + clamp(dy, -5 * STEP, 5 * STEP), hero.pitch + clamp(dp, -3 * STEP, 3 * STEP)];
      // Its feet go where they were going.
      const turned = yaw - draft.yaw;
      return {
        ...draft, yaw, pitch, eye: eyeOf(w, yaw, pitch), aim: false, fire: Math.hypot(dy, dp) < 0.03,
        ahead: draft.ahead * Math.cos(turned) - draft.right * Math.sin(turned), right: draft.right * Math.cos(turned) + draft.ahead * Math.sin(turned),
      };
    }
    // It goes to where it can see a crank that still turns.
    const next = JACKS.findIndex((_, i) => isOn(w, "b-jacks") && !own.jammed[i]);
    if (next >= 0 && !draft.fire && !w.foes.some((foe) => foe.mood !== "rise" && flatGap(foe, hero) < 9)) {
      const spot = SEES[next]!;
      return { ...draft, ...(flatGap(hero, spot) > 1 ? to(spot) : still), dodge: draft.dodge };
    }
    // It crosses the dominoes shooting, and does not stay on them.
    if (isOn(w, "b-file") && hero.on) return { ...draft, ...to(pathAt(midnight, w.s + 2.5)), dodge: draft.dodge };
    // Whoever has a pendulum yet to pass is left to it.
    if (isOn(w, "b-lured") && draft.fire && !w.foes.some((foe) => flatGap(foe, hero) < 5.5)) return { ...draft, fire: false };
    const helped = westPilot(w, draft, to) ?? underPilot(w, draft, to) ?? abovePilot(w, draft, to);
    if (helped) return helped;
    // On the hand it goes to the middle of the palm, and waits there until the quay.
    if (hero.on?.mover === "hand" && (own.ride ?? 0) < HAND.seconds) return { ...draft, ...still, ...(flatGap(hero, w.movers.hand!.now) > 1 && to(w.movers.hand!.now)) };
    // Off the horses' track, to the nearer side.
    if (Math.abs(own.gallop) > 0.1 && Math.abs(hero.y - Y.carousel) < 1) {
      const out = Math.hypot(hero.x - 24, hero.z + 66);
      if (Math.abs(out - HORSES.r) < 1.5 && out > 0.1) {
        const k = (out < HORSES.r ? 5.5 : 12) / out;
        return { ...draft, ...to({ x: 24 + (hero.x - 24) * k, z: -66 + (hero.z + 66) * k }) };
      }
    }
    // It waits for a pendulum that is about to pass where it would walk.
    for (const plan of PENDULUMS) {
      const { across, along } = underPendulum(plan, hero);
      if (Math.abs(along) > 2.2 || Math.abs(hero.y - plan.y) > 2) continue;
      const crosses = [0.2, 0.4].some((soon) => Math.abs(pendulumAt(plan, w.dream + soon).aside - across) < plan.hw + 0.8);
      if (crosses && along < -0.5 && along > -1.8) return { ...draft, ...still };
    }
    return draft;
  },
};
