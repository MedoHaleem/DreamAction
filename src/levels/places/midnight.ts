import { SPELLS } from "../../arena/spells";
import { FIRST_HOUR, MIDNIGHT } from "../../arena/waves";
import { WEAPONS } from "../../arena/weapons";
import { FOES } from "../foes";
import { footing } from "../ground";
import { fell } from "../hits";
import { bring } from "../play";
import { flatGap, headingTo, hurt, inZone, layZone, type Level, moodOf, near, type Orders, passes, type Spot, type World } from "../world";
import {
  DOMINO, DOMINOES, FLOORS, GIFTS, HAND, handAt, HORSES, horseAt, JACK, JACKS, LEAPS, LIMELIGHTS, limelightAt, LIT, MOVERS, OFF, PAPER, PAPERS, PART_AT, PATH,
  PENDULUMS, pendulumAt, RIDE, S, STONE, underPendulum, WALLS, Y,
} from "./midnight-plan";

/**
 * The Puppet Causeway (`midnight`): a great S through a toy theatre that hangs in the night, always in sight of the Great
 * Clock, and into the full 12.5 s midnight scene and the three phases of the Marionette. Every toy on the way plays with
 * whoever comes near, with him and with the nightmares alike. The plan is `midnight-plan.ts`.
 */

export interface MidnightOwn {
  /** Which phase of the arena finale we are in. */
  phase: "before" | "midnight" | "boss" | "won";
  /** Seconds elapsed in the Midnight cutscene (`0..MIDNIGHT.ends`). */
  sceneT: number;
  /** Number of midnight bell strokes already sounded (0..12). */
  struck: number;
  /** Last integer hour struck while approaching (8..11). */
  hour: number;
  /** True once `MIDNIGHT.staged` placed the banisher at `MIDNIGHT.hero`. */
  stagedHero: boolean;
  /** True once the Marionette has been summoned. */
  summoned: boolean;
  /** True after a skip request from the page (Space/Enter). */
  skipAsked: boolean;
  /** When a toy last struck a nightmare, by its number. */
  knocked: Map<number, number>;
  /** Seconds for which the boxes on the bench have been cranked. */
  jacks: number;
  /** Volleys that each paper screen has taken. */
  torn: Record<string, number>;
  /** Shots he had fired when the screens last looked. */
  fired: number;
  /** How far the carousel has turned, and how fast it does, in radians. */
  turned: number;
  gallop: number;
  /** Seconds for which he has stood on the hand, and since it set off; null before. */
  boards: number;
  ride: number | null;
  /** Seconds since the first domino was pushed; null before. */
  falling: number | null;
}
type Midnight = World<MidnightOwn>;

/** Smooth clock hour from 8 at start up to 11.92 at the arena gate, then 12 from midnight on. */
export function midnightHour(w: World<MidnightOwn>): number {
  const own = w.own;
  if (own.phase !== "before") return 12;
  return Math.min(FIRST_HOUR + 4 - 1 / 12, FIRST_HOUR + (Math.max(0, w.s) / PART_AT[5]) * 4);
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

const isDone = (w: Midnight, beat: string): boolean => w.beats[beat]!.done !== null;
const isOn = (w: Midnight, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
const say = (w: Midnight, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });

/** What a toy does to a nightmare in its way, at most once in `each` seconds. */
function strikeFoes(w: Midnight, meets: (foe: World["foes"][number]) => boolean, points: number, push: { x: number; z: number }, what: string, each = 0.9): void {
  for (const foe of [...w.foes]) {
    if (FOES[foe.who].boss || foe.mood === "rise" || foe.mood === "held" || !meets(foe) || w.dream - (w.own.knocked.get(foe.id) ?? -9) < each) continue;
    w.own.knocked.set(foe.id, w.dream);
    foe.health -= points;
    [foe.kx, foe.kz] = [push.x, push.z];
    say(w, what, { x: foe.x, y: foe.y + 1, z: foe.z });
    if (foe.health <= 0) fell(w, foe, false, "away");
    else moodOf(foe, "stagger");
  }
}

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
    strikeFoes(w, (foe) => !FOES[foe.who].tune.flies && meets(foe, 0.45), 18, push, "pendulum-hit", 0.7);
  }
}

/** Whoever of them stands in the limelight feels every shot twice. */
function stepLimelight(w: Midnight): void {
  LIMELIGHTS.forEach(({ beats, r }, i) => {
    if (!beats.some((beat) => isOn(w, beat))) return;
    const at = limelightAt(i, w.dream);
    for (const foe of w.foes) {
      if (FOES[foe.who].boss) continue;
      const lit = flatGap(foe, at) < r + FOES[foe.who].tune.radius * 0.5;
      if (lit && foe.guard === undefined) say(w, "limelit", foe);
      if (lit) foe.guard = LIT;
      else delete foe.guard;
    }
  });
}

/** Seconds that a box has been in its round: it warns, strikes, and winds itself back in. Null before its first. */
export function jackAt(i: number, jacks: number): number | null {
  const since = jacks - JACKS[i]!.at;
  return since < 0 ? null : since % JACK.period;
}
function stepJacks(w: Midnight, dt: number): void {
  const { own, hero } = w;
  if (!isOn(w, "b-jacks") && !isOn(w, "b-rehearsal")) return;
  const before = own.jacks;
  own.jacks += dt;
  JACKS.forEach(({ x, z, turn, reach, at }, i) => {
    const t = jackAt(i, own.jacks);
    if (t === null) return;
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
  const shot = w.events.filter((event) => event.kind === "shot").at(-1);
  if (shot?.kind !== "shot") return;
  for (const { id, x, z, hw } of PAPERS) {
    if (w.off.has(id)) continue;
    if (![shot, ...shot.more].some(({ to }) => Math.abs(to[0] - x) < 0.25 && Math.abs(to[2] - z) < hw + 0.1 && to[1] > Y.bench && to[1] < Y.bench + PAPER.high + 0.1)) continue;
    own.torn[id] = (own.torn[id] ?? 0) + 1;
    const gone = own.torn[id]! >= PAPER.stands;
    if (gone) w.off.add(id);
    say(w, gone ? "paper-tears" : "paper-hit", { x, y: Y.bench + 1.6, z });
  }
}

function stepCarousel(w: Midnight, dt: number): void {
  const { own, hero } = w;
  const wish = isOn(w, "b-gallop") ? HORSES.pace : 0;
  own.gallop += Math.max(-0.25 * dt, Math.min((HORSES.pace / HORSES.warn) * dt, wish - own.gallop));
  own.turned += own.gallop * dt;
  if (own.gallop < HORSES.pace * 0.6) return;
  for (let i = 0; i < HORSES.count; i++) {
    const horse = horseAt(i, own.turned);
    const push = { x: Math.sin(horse.turn) * 6, z: Math.cos(horse.turn) * 6 };
    if (Math.abs(hero.y - Y.carousel) < 1.2 && flatGap(hero, horse) < HORSES.reach + 0.3 && hurt(w, HORSES.damage, horse)) {
      [hero.kx, hero.kz] = [push.x, push.z];
      say(w, "horse-hit", { ...horse, y: hero.y + 1 });
    }
    strikeFoes(w, (foe) => !FOES[foe.who].tune.flies && flatGap(foe, horse) < HORSES.reach + 0.4, HORSES.foes, push, "horse-hit");
  }
}

function stepHand(w: Midnight, dt: number): void {
  const { own, hero, movers } = w;
  if (own.ride === null) {
    own.boards = hero.on?.mover === "hand" && isOn(w, "b-hand") ? own.boards + dt : 0;
    if (own.boards < 0.7) return;
    own.ride = 0;
    say(w, "hand-lifts", HAND.from);
  }
  if (own.ride > HAND.seconds) return;
  if (passes(own.ride, dt, HAND.seconds)) say(w, "hand-lands", HAND.to);
  if (passes(own.ride, dt, HAND.seconds / 2)) say(w, "hour-strike", { x: 0, y: 12, z: 78 });
  own.ride += dt;
  Object.assign(movers.hand!.now, handAt(own.ride));
}

/** Seconds after the first push at which a domino lies. */
export const liesAt = (i: number): number => DOMINO.first + i * DOMINO.beat;
function stepDominoes(w: Midnight, dt: number): void {
  const { own } = w;
  if (own.falling === null) {
    if (w.beats["b-dominoes"]!.begun === null) return;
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
  own.falling += dt;
}

const ROW = DOMINOES.map(({ x, z }) => ({ x, z }));
export const midnight: Level<MidnightOwn> = {
  name: "midnight",
  title: "The Puppet Causeway",
  about: "Wind through a toy theatre that hangs in the night: under pendulums, past boxes that punch and horses that gallop, over the void on a wooden hand. At midnight the dial opens and the Marionette drops.",
  parts: [
    { name: "The Toy Theatre", at: PART_AT[0], line: "Somebody has hung the puppets away. Not all of them sleep." },
    { name: "The Pendulum Walk", at: PART_AT[1], line: "There is the Great Clock. The way to it bends." },
    { name: "The Toymaker’s Bench", at: PART_AT[2], line: "You are as small as his toys. Mind the boxes." },
    { name: "The Midnight Carousel", at: PART_AT[3], line: "Nobody rides at this hour." },
    { name: "The Domino Fall", at: PART_AT[4], line: "One push, and there is a way." },
    { name: "Midnight", at: PART_AT[5], line: "Twelve strokes. The Marionette descends." },
  ],
  path: PATH, floors: FLOORS, walls: WALLS, off: OFF, leaps: LEAPS, movers: MOVERS, gifts: GIFTS, rides: { hand: RIDE },
  beats: [
    { id: "b-wake", part: 0, at: 0, idea: "Rows of puppets hang in the dark wings, and turn their heads after him.", says: "They are only puppets.", until: { reach: S.stage + 1 } },
    {
      id: "b-limelight", part: 0, at: S.stage + 3, after: "b-wake", idea: "A limelight wanders over the stage: every shot at whoever stands in it counts twice.", says: "Shoot them in the limelight: every shot counts twice.",
      then: { removes: ["curtain"] },
      comes: [{ who: "cuckoo", x: 6, y: 3.4, z: -125 }, { who: "cuckoo", x: 12, y: 3.4, z: -134, after: 3 }, { who: "teeth", x: 4.6, z: -132, after: 6, left: 1 }, { who: "teeth", x: 9, z: -122, after: 7, left: 1 }],
    },
    { id: "b-reveal", part: 0, after: "b-limelight", idea: "The great curtain rises, and beyond everything stands the Great Clock.", says: "The curtain is up.", until: { reach: S.curtain } },
    { id: "b-pendulums", part: 1, at: S.walk, idea: "Three pendulums cross a bridge that climbs and bends, each a beat behind the last.", says: "Wait for the swing, then go.", until: { reach: S.terrace - 6 } },
    {
      id: "b-lured", part: 1, at: S.walk + 5, idea: "Teeth come down the bridge at him, straight through the pendulums.", says: "Let the pendulums have them.",
      comes: [{ who: "teeth", x: -4, z: -88.4 }, { who: "teeth", x: -7, z: -86.6, after: 1 }, { who: "teeth", x: -8, z: -89, after: 2 }],
    },
    {
      id: "b-duel", part: 1, at: S.terrace + 1, after: "b-lured", idea: "A Winder duels on the terrace while the doors of two tall cuckoo houses fly open.", says: "Hit the key in his back when he winds himself up.",
      first: { adds: ["gate-duel"] }, then: { removes: ["gate-duel"] },
      comes: [{ who: "winder", x: -22, z: -88 }, { who: "cuckoo", x: -21, y: 8.6, z: -82.4, after: 4 }, { who: "cuckoo", x: -17, y: 8.6, z: -91.8, after: 9 }],
    },
    {
      id: "b-jacks", part: 2, at: S.bench + 3, after: "b-duel", idea: "Three jack-in-the-boxes crank themselves up and strike along red lanes over the bench.", says: "Red lanes: a box is about to strike. Draw them in.",
      first: { adds: ["gate-bench"] },
      comes: [{ who: "intruder", x: -41.5, z: -78 }, { who: "intruder", x: -33.6, z: -74.6 }, { who: "phone", x: -40, z: -70.6, after: 1 }, { who: "intruder", x: -43.4, z: -83, after: 5, left: 2 }],
    },
    {
      id: "b-rehearsal", part: 2, after: "b-jacks", idea: "Two Winders fight from behind the mask flats, between the same boxes.",
      then: { removes: ["gate-bench"] },
      comes: [{ who: "winder", x: -42.6, z: -73.6 }, { who: "winder", x: -28.4, z: -80.8, after: 4 }, { who: "cuckoo", x: -37, y: 6.4, z: -72, after: 2 }],
    },
    {
      id: "b-paper", part: 2, at: S.gallery + 1, after: "b-rehearsal", idea: "Paper screens cross the gallery: a shadow tells who waits behind, and three shots tear them.", says: "Shadows on the paper. Three shots tear a screen.",
      first: { adds: ["gate-paper"] }, then: { removes: ["gate-paper"] },
      comes: [{ who: "intruder", x: -16.6, z: -73.4 }, { who: "winder", x: -9.6, z: -69 }, { who: "phone", x: -2.6, z: -73, after: 1 }, { who: "intruder", x: -0.6, z: -69, after: 5, left: 2 }],
    },
    { id: "b-still", part: 3, at: S.steps, after: "b-paper", idea: "The carousel stands still in the moonlight, with a heart and a star inside its ring.", says: "It stands still. For now.", until: { reach: S.ring + 11 } },
    {
      id: "b-gallop", part: 3, after: "b-still", idea: "The carousel wakes: its horses gallop round, and ride down whoever stands on their track.", says: "Off the track! Stay inside the ring, or outside it.",
      first: { adds: ["gate-gallop"] }, then: { removes: ["gate-gallop"] },
      comes: [{ who: "pursuer", x: 31, z: -68 }, { who: "teeth", x: 24, z: -77.4, after: 1 }, { who: "teeth", x: 30, z: -56, after: 2 }, { who: "winder", x: 34.6, z: -62, after: 6, left: 2 }],
    },
    { id: "b-hand", part: 3, at: S.pier - 1, after: "b-gallop", idea: "An open wooden hand carries him through the night, past the face of the clock.", says: "Step on to the hand.", until: { reach: S.quay } },
    {
      id: "b-quay", part: 4, at: S.quay + 1.5, after: "b-hand", idea: "On the quay beyond, nightmares guard the first of ten dominoes that stand over the void.",
      comes: [{ who: "phone", x: -38.6, z: -47.4 }, { who: "teeth", x: -33, z: -47.2 }, { who: "teeth", x: -38.8, z: -56.2, after: 1 }],
    },
    { id: "b-dominoes", part: 4, after: "b-quay", idea: "The dominoes fall, one after another, and lie as a bridge.", says: "One push.", until: { seconds: liesAt(DOMINOES.length - 1) + 0.4 } },
    {
      id: "b-file", part: 4, at: S.dominoes + 5, after: "b-dominoes", idea: "On the fallen dominoes Teeth come in single file, and a Cuckoo circles over the void.",
      comes: [{ who: "teeth", ...ROW[6]! }, { who: "teeth", ...ROW[7]!, after: 0.8 }, { who: "teeth", ...ROW[8]!, after: 1.6 }, { who: "cuckoo", x: -20, y: 5, z: -44, after: 2 }],
    },
    {
      id: "b-bell-hall", part: 4, at: S.hall + 1, after: "b-file", idea: "Winders and Cuckoos fight under the bells, across the widest pendulum of all.",
      first: { adds: ["arena-gate"] },
      comes: [{ who: "winder", x: -4, z: -22 }, { who: "winder", x: 4, z: -22, after: 2 }, { who: "cuckoo", x: 5, y: 3.5, z: -27 }],
    },
    {
      id: "b-curtain-call", part: 4, after: "b-bell-hall", idea: "The last call: Teeth, a Phone and a Winder before the portcullis, in the limelight.", says: "The limelight again. Use it.",
      then: { removes: ["arena-gate"] },
      comes: [{ who: "teeth", x: -3, z: -20 }, { who: "teeth", x: 3, z: -20 }, { who: "phone", x: 2.6, z: -16.5, after: 1 }, { who: "winder", x: -3.6, z: -18, after: 4, left: 2 }],
    },
    {
      id: "b-midnight", part: 5, at: PART_AT[5] + 0.2, idea: "The portcullis seals, the clock strikes twelve, and the Marionette descends into the arena.",
      first: { adds: ["arena-gate"] },
      until: { flag: "marionette-fell" },
      // `rules.step` / `finishMidnight` spawns the boss at `MIDNIGHT.rises` so it never doubles up.
      comes: [{ who: "marionette", x: MIDNIGHT.boss.x, z: MIDNIGHT.boss.z, heading: Math.PI, after: 9999 }],
    },
  ],
  rules: {
    create(w) {
      const over = w.part >= 4;
      if (over) Object.assign(w.movers.hand!.now, handAt(HAND.seconds));
      if (w.part > 4) {
        for (const { id } of DOMINOES) w.off.delete(id);
        w.off.add(STONE);
      }
      return {
        phase: "before",
        sceneT: 0,
        struck: 0,
        hour: Math.floor(FIRST_HOUR + (Math.max(0, w.s) / PART_AT[5]) * 4),
        stagedHero: false,
        summoned: false,
        skipAsked: false,
        knocked: new Map(),
        jacks: 0, torn: {}, fired: 0, turned: 0.3, gallop: 0, boards: 0,
        ride: over ? HAND.seconds + 1 : null, falling: w.part > 4 ? 99 : null,
      };
    },
    step(w, dt) {
      const own = w.own;
      if (own.phase === "before") {
        stepPendulums(w);
        stepLimelight(w);
        stepJacks(w, dt);
        stepPapers(w);
        stepCarousel(w, dt);
        stepHand(w, dt);
        stepDominoes(w, dt);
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
    // On the hand it goes to the middle of the palm, and waits there until the quay.
    if (hero.on?.mover === "hand" && (own.ride ?? 0) < HAND.seconds) return { ...draft, ...still, ...(flatGap(hero, w.movers.hand!.now) > 1 && to(w.movers.hand!.now)) };
    // Off the horses' track, to the nearer side.
    if (own.gallop > 0.1 && w.part === 3) {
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
