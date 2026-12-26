import { BROKEN } from "../bars";
import { type BossOwn, press } from "../boss";
import { FOES } from "../foes";
import { fell } from "../hits";
import { meeting } from "../meets/opera";
import { type Arrival, type Beat, clamp, type FoeName, flatGap, type Gift, hurt, inZone, layZone, type Level, moodOf, passes, smooth, type Spot, type World } from "../world";
import {
  CHAMBER, CROWN, DANCE, DEG, FLATS, FLOORS, FORESTS, GATES, HOUSE, HUNG, LEAPS, LIFT, LIFT_GATE, MOUTHS, MOVERS, OFF, PATH, PIT, round, S, SACKS, STAGE, TERRACES, THUNDER, TROUGHS, VEILS, WALLS, WEIGHTS, WHEEL,
} from "./opera-plan";
import { type Goals, goals, goesFor, GROANS, playGoals, tie } from "./opera-goals";

/**
 * The Hushed Opera: once around a stage on which nobody sings. Every part of the house is an instrument of its own, and
 * whatever it does to him it does to the nightmares as well: keys, sacks, thunder, a turning floor, the organ's breath.
 */
export interface House {
  /** Seconds until the next key or breath, and how many there have been. */
  wait: number;
  count: number;
  /** Seconds for which the lift has been going down, and since the great chandelier fell; null before. */
  lift: number | null;
  chandelier: number | null;
  /** Radians a second at which the dancing floor turns now. */
  turning: number;
  /** For each thing that hangs: the bolt that stands for its knot, or the seconds since it was shot; null before its beat. */
  hung: ({ bolt: number } | { fell: number } | null)[];
  /** How far he is with what ends a number: see `opera-goals.ts`. */
  goals: Goals;
  /** What the last stage does: see `Finale`. */
  finale: Finale;
  /** When a sack or a ball last struck a nightmare, by its number. */
  struck: Map<number, number>;
}
export interface Finale {
  /** Seconds since she could be met; null before. */
  set: number | null;
  /** Of each counterweight: the bolt of its lit knot, or null; and the seconds since it was let go. */
  weights: { bolt: number | null; fell: number | null }[];
  /** Seconds since the curtain began to fall, and for which the lift has been going down. */
  curtain: number | null;
  sinks: number;
  /** Seconds until the next ball, how many there have been, and when one last pressed her. */
  ball: number;
  balls: number;
  pressed: number;
}
type Opera = World<House>;

// ---------- The programme ----------

const beats: Beat[] = [];
/** Marks on the floor for the numbers of the programme, where late players may come in as well. */
const STANDS: Record<string, readonly Spot[]> = {};
let last: string | undefined;
const spots = (y: number, ...all: readonly (readonly [number, number])[]): Spot[] => all.map(([x, z]) => ({ x, y, z }));
const gallery = (...all: readonly (readonly [deg: number, r: number])[]): Spot[] => all.map(([deg, r]) => round(HOUSE, r, deg, 6));

/** One number: who plays, line by line, and on which marks. The next line joins when at most two are left of the one before. */
function concert(id: string, part: number, at: number, idea: string, says: string, stands: readonly Spot[], lines: readonly (readonly (readonly [who: FoeName, mark: number])[])[], more: { first?: string[]; then?: string[]; until?: Beat["until"]; keeps?: boolean } = {}): void {
  STANDS[id] = stands;
  const comes = lines.flatMap((line, row) => line.map(([who, mark]): Arrival => {
    const { x, y, z } = stands[mark]!;
    return { who, x, z, ...(id !== "crossbeat" && { y: y + (FOES[who].tune.flies ? 1.8 : 0) }), ...(row && { after: row * 6, left: 2 }) };
  }));
  beats.push({ id, part, at, ...(last && { after: last }), idea, says, comes, most: 5, ...(more.until && { until: more.until }), first: { adds: [`silk-${id}`, ...(more.first ?? [])] }, then: { removes: [...(more.keeps ? [] : [`silk-${id}`]), ...(more.then ?? [])] } });
  last = id;
}

concert("tempo", 0, S.foyer + 1, "A metronome keeps time around the box office, and a second one answers it, under a chandelier on an amber knot", "Bring the chandelier down on their beat: shoot its amber knot.",
  spots(0, [-5, 243], [-9, 235], [5, 247.5]), [[["metronome", 0]], [["metronome", 1]]], { until: { flag: "tempo" } });
concert("breath", 0, S.stair + 5, "Horns blow across the horseshoe stair while he climbs it, and metronomes come down to meet him", "Horns over the stair. Climb between their notes.",
  spots(3, [0, 274], [-6, 276], [6, 276], [0, 278]), [[["horn", 0]], [["metronome", 1], ["metronome", 2]]]);
concert("duet", 0, S.landing + 1, "Two arms of the stair meet: a soloist behind a row of metronomes", "Keep a clear line to the soloist.",
  spots(3, [-6.5, 279], [0, 279.6], [6.5, 279], [-7, 273.5], [7, 273.5]), [[["metronome", 0], ["horn", 1], ["metronome", 2]], [["horn", 3], ["horn", 4]]]);

concert("strings", 1, S.ring + 3, "Harps cut the curved balcony from wall to rail, and he has to come past them", "Do not stay among the harps. Get past them, to the curtain.",
  gallery([207, 26.5], [213, 24], [214, 29], [189, 29]), [[["harp", 0], ["harp", 1], ["metronome", 2]], [["metronome", 3]]], { until: { flag: "strings" }, keeps: true });
beats.push({ id: "gap", part: 1, at: S.caught - 9, after: "strings", idea: "The great chandelier falls and takes a piece of the balcony with it", says: "The great chandelier is coming down! Then leap from the golden edge.", then: { adds: ["gap"], removes: ["piece", "silk-strings"] }, until: { reach: S.caught + 1 } });
last = "gap";
concert("downbeat", 1, S.caught + 1.5, "The balcony is a keyboard: red keys strike on the downbeat", "Red keys strike on the downbeat. Lead the harps across them.",
  gallery([245, 24], [246, 29], [249.5, 26.5], [236, 23.2]), [[["harp", 0], ["harp", 1]], [["horn", 2], ["harp", 3]]]);
concert("fugue", 1, S.bend + 1, "Around the last bend, two keys at once with one open interval", "Break the strings while the brass takes a breath.",
  [...gallery([264, 24], [265, 29]), ...spots(6, [-26.5, 327], [-23.4, 324], [-29.6, 324])], [[["horn", 3], ["harp", 2], ["horn", 4]], [["metronome", 0], ["harp", 2], ["metronome", 1]]]);

concert("roll", 2, S.deck + 1, "Drums charge across the rope deck between swinging sacks of sand", "Let the drum commit, then let the sacks have it.",
  spots(6, [-29, 347], [-34, 343], [-23.5, 347]), [[["drum", 0]], [["drum", 1], ["horn", 2]]]);
concert("crossbeat", 2, S.ride - 0.8, "The floor of the fight is a lift on its way down under the stage", "Going down. Hold out until it stops.",
  spots(6, [-26, 362], [-34, 362], [-30, 362.6], [-34.4, 354], [-25.6, 354]), [[["metronome", 0], ["harp", 1]], [["horn", 2], ["metronome", 3], ["metronome", 4]], [["horn", 0]]], { first: [LIFT_GATE], until: { flag: "crossbeat" } });
concert("countertime", 2, S.trap + 2, "Iron thunder rolls through two troughs in the floor, and bowls over whoever stands in them", "Thunder in the troughs. Lure two drums into its way.",
  spots(-5, [-34.5, 380], [-28.5, 381.6], [-22, 373.5], [-35.6, 373.4], [-20.6, 367]), [[["drum", 0], ["metronome", 1], ["drum", 2]], [["horn", 4], ["drum", 0]], [["harp", 3]]], { until: { flag: "countertime" } });

concert("mask", 3, S.wardrobe + 1.5, "Masks look out of three mirrors among the costumes: the rails hide him from them, and them from him", "Break the three mirrors. No mask can see you through costumes.",
  spots(0, [-24, 409], [-24.5, 401.4]), [[["masque", 0]], [["masque", 1]]], { until: { flag: "mask" } });
concert("unmasked", 3, S.dance + 4, "The dancing floor turns under everybody", "The floor turns. Stay on it until the waltz is over.",
  spots(0, [9, 409], [9, 401], [12.6, 405], [2, 417.6], [2, 392.4]), [[["masque", 0], ["drum", 2], ["masque", 1]], [["metronome", 3], ["harp", 4]]], { until: { flag: "unmasked" } });
concert("canon", 3, S.dance + 4, "Scenery rises out of the floor, which now turns the other way", "Scenery! Keep a painted forest between you and the horns.",
  spots(0, [11, 412], [11, 398], [13, 405], [-3, 418], [-3, 392]), [[["horn", 0], ["masque", 2], ["horn", 1]], [["drum", 3], ["harp", 2]]], { first: FLATS.map(({ id }) => id), then: FLATS.map(({ id }) => id) });

concert("pipes", 4, S.terrace + 5, "The first terrace: the organ breathes across it, and its child throws notes over his head", "The great pipes breathe out in rows. Shoot the three bellows between them.",
  spots(0, [38, 396], [27, 395], [39, 408], [27, 408.6]), [[["organ", 0]], [["organ", 1], ["metronome", 2], ["horn", 3]]], { until: { flag: "pipes" } });
concert("fortissimo", 4, S.second + 1, "The second terrace: a counterweight over the back row", "A counterweight hangs over the back row. Shoot it down as soon as its knot lights up.",
  spots(2.5, [27, 378], [31, 370], [38, 371], [24.5, 372], [36, 381.5], [30, 382]), [[["drum", 0], ["organ", 1], ["drum", 2]], [["masque", 3], ["organ", 1], ["harp", 5]]], { until: { flag: "fortissimo" } });
concert("tutti", 4, S.third + 1, "The third terrace: the whole orchestra, in three lines", "The whole orchestra. Save a candle for the final chord.",
  spots(5, [35, 344], [30, 345.5], [38.5, 349], [24.5, 346], [39.5, 356], [32, 343.4]), [[["horn", 0], ["drum", 1], ["harp", 2]], [["metronome", 3], ["organ", 5], ["masque", 4]], [["harp", 3], ["drum", 2]]]);

const backdrop = `silk-${meeting.beat}`;
beats.push({ id: "wings", part: 5, at: S.down + 0.5, idea: "Quiet in the wings: a dressing table, and a call light that turns gold when the curtain rises", says: "The house is full. Wait for your call.", first: { adds: ["silk-wings"] }, then: { removes: ["silk-wings"] }, until: { flag: "wings" } });
beats.push({ id: meeting.beat, part: 5, at: S.stage + 5, after: "wings", idea: "The soprano takes back her voice, between painted forests and under two counterweights", first: { adds: [backdrop] }, comes: [{ who: "scream", x: 0, y: 0, z: 350, heading: Math.PI }], until: { flag: BROKEN } });
beats.push({
  id: "curtain-drop", part: 5, after: meeting.beat, idea: "The curtain falls around them both, and the middle of the stage goes down to the musicians", says: "The orchestra has waited all night.",
  first: { removes: FORESTS.map(({ id }) => id) }, until: { flag: "pit" },
});
beats.push({ id: "last-cadenza", part: 5, after: "curtain-drop", idea: "The Final Cadenza: two harps for wings, thunder in the floor, and the whole orchestra", turns: { x: PIT.x, y: PIT.foot, z: PIT.z, heading: Math.PI } });

// ---------- What the house does ----------

const isDone = (w: Opera, beat: string): boolean => w.beats[beat]!.done !== null;
const isOn = (w: Opera, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
const say = (w: Opera, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });

/** Late entrances may be standing right where he has moved. Then they take another mark of the same number. The score itself never changes. */
function clearEntrances(w: Opera): void {
  for (const [id, stands] of Object.entries(STANDS)) {
    const state = w.beats[id]!;
    if (!isOn(w, id) || !state.queue.length) continue;
    const lift = id === "crossbeat" ? w.movers.lift!.now.y : null;
    state.queue.forEach((next, i) => {
      const { flies } = FOES[next.who].tune;
      if (lift !== null) state.queue[i] = next = { ...next, y: lift + (flies ? 1.8 : 0) };
      if (w.time - state.begun! < (next.after ?? 0)) return;
      const wide = flies ? 7 : 4.65;
      if (flatGap(next, w.hero) >= wide) return;
      let [best, mark] = [-Infinity, next as { x: number; z: number }];
      for (const stand of stands) {
        // An unoccupied mark, as far from him as may be, up to where it no longer matters.
        const room = Math.min(4, ...w.foes.map((foe) => flatGap(foe, stand)), ...state.queue.filter((_, j) => j !== i).map((other) => flatGap(other, stand)));
        const score = Math.min(wide, flatGap(stand, w.hero)) * 3 + room;
        if (score > best) [best, mark] = [score, stand];
      }
      state.queue[i] = { ...next, x: mark.x, z: mark.z };
    });
  }
}

const KEY = { points: 38, damage: 12, lasts: 0.32, long: 6 } as const;
const BREATH = { points: 30, damage: 11, warn: 1.3, lasts: 0.55, hd: 0.95, push: 7 } as const;
/** One blow per key, even when he dives through it. What flies escapes the hammers, though not the organ's breath. */
function strikeFoes(w: Opera, dt: number): void {
  for (const zone of w.zones) {
    if ((zone.kind !== "ivory" && zone.kind !== "breath") || !passes(zone.t, dt, zone.warn)) continue;
    for (const foe of [...w.foes]) {
      if ((zone.kind === "ivory" && FOES[foe.who].tune.flies) || foe.mood === "rise" || foe.mood === "held" || !inZone({ ...zone, tall: 3 }, foe)) continue;
      foe.health -= zone.kind === "ivory" ? KEY.points : BREATH.points;
      if (foe.health <= 0) fell(w, foe, false, "away");
    }
  }
}
/** Keys lie across the balcony, or along it, wherever he is on its bend. */
function layKeys(w: Opera): void {
  const { hero, own } = w;
  const n = own.count++;
  const bend = hero.z < HOUSE.z;
  const deg = bend ? ((Math.atan2(hero.x - HOUSE.x, hero.z - HOUSE.z) / DEG) + 360) % 360 : 270;
  const r = clamp(bend ? Math.hypot(hero.x - HOUSE.x, hero.z - HOUSE.z) : -hero.x, HOUSE.r0 + 1.05, HOUSE.r1 - 1.05);
  const along = n % 2 === 0;
  const lay = (at: number, forth: number): void => {
    const turned = bend ? deg + forth / HOUSE.mid / DEG : 270;
    const spot = bend ? round(HOUSE, at, turned, 6) : { x: -at, y: 6, z: hero.z + forth };
    layZone(w, null, spot, { kind: "ivory", warn: 1.45, lasts: KEY.lasts, damage: KEY.damage, hw: along ? 1.05 : 4.5, hd: along ? KEY.long : 1.05, turn: turned * DEG - Math.PI / 2 });
  };
  lay(along ? r : HOUSE.mid, 0);
  // A second key beside the first, never a cross, which could close every way out.
  if (isOn(w, "fugue")) lay(along ? (r > HOUSE.mid ? r - 4.6 : r + 4.6) : HOUSE.mid, along ? 0 : hero.vz < 0 ? -4 : 4);
  own.wait = isOn(w, "fugue") ? 4 : 4.8;
  say(w, "ivory-warn", hero);
}
/** The row that he stands nearest to, and every other time one more. */
function breathe(w: Opera, terrace: number): void {
  const { hero, own } = w;
  const { x, hw, y } = TERRACES[terrace]!;
  // A sealed bellows takes the breath of the row beside it.
  const sealed = (own.goals.targets.pipes ?? []).map((state) => "gone" in state);
  const rows = MOUTHS[terrace]!.filter((_, i) => terrace || !sealed[i]).sort((a, b) => Math.abs(a - hero.z) - Math.abs(b - hero.z));
  const chosen = own.count++ % 2 && rows.length > 2 ? [rows[0]!, rows[2]!] : [rows[0]!];
  for (const z of chosen) layZone(w, null, { x, y, z }, { kind: "breath", warn: BREATH.warn, lasts: BREATH.lasts, damage: BREATH.damage, hw, hd: BREATH.hd, tall: 2.4 });
  own.wait = 4.6 - terrace * 0.5;
  say(w, "breath-warn", { x: 41, y, z: chosen[0]! });
}
function playHouse(w: Opera, dt: number): void {
  const { own } = w;
  const terrace = ["pipes", "fortissimo", "tutti"].findIndex((id) => isOn(w, id));
  const keys = isOn(w, "downbeat") || isOn(w, "fugue");
  if ((!keys && terrace < 0) || !w.foes.length) {
    own.wait = 2.2;
    return;
  }
  if ((own.wait -= dt) > 0) return;
  if (keys) layKeys(w);
  else breathe(w, terrace);
}

/** Something heavy on its way through the room: it hurts whoever is in it, him or them. */
function strikeAll(w: Opera, at: Spot, r: number, damage: number, points: number, push: { x: number; z: number }, bowls = false): void {
  const { hero, own } = w;
  if (Math.hypot(hero.x - at.x, hero.z - at.z) < r + 0.32 && at.y - r < hero.y + 1.7 && at.y + r > hero.y && hurt(w, damage, at)) {
    [hero.kx, hero.kz] = [push.x, push.z];
    say(w, "mass-hit", at);
  }
  for (const foe of [...w.foes]) {
    const { tune } = FOES[foe.who];
    if (foe.mood === "rise" || foe.mood === "held" || Math.hypot(foe.x - at.x, foe.z - at.z) > r + tune.radius || at.y - r > foe.y + tune.tall || at.y + r < foe.y) continue;
    if (w.dream - (own.struck.get(foe.id) ?? -9) < 1) continue;
    own.struck.set(foe.id, w.dream);
    // Nothing stops a drum that has begun to roll, except something that rolls faster.
    const over = bowls && foe.who === "drum";
    if (over) own.goals.bowled++;
    foe.health -= over ? tune.health : points;
    [foe.kx, foe.kz] = [push.x, push.z];
    say(w, "mass-hit", { x: foe.x, y: foe.y + 1, z: foe.z });
    if (foe.health <= 0) fell(w, foe, false, "away");
    else moodOf(foe, "stagger");
  }
}
export function sackAt(i: number, dream: number): Spot & { angle: number } {
  const { x, z, pivot, long, swing, period, phase } = SACKS[i]!;
  const angle = Math.sin((dream / period) * Math.PI * 2 + phase) * swing;
  return { x: x + Math.sin(angle) * long, y: pivot - Math.cos(angle) * long, z, angle };
}
/** Where the ball of a lane is, the seconds until it comes, and how far it has rolled; its place is null while it is behind the wall. */
export function ballAt(lane: number, dream: number): { at: Spot | null; in: number; way: number } {
  const { lanes, from, to, speed, period, r } = THUNDER;
  const t = (dream + (lane * period) / 2) % period;
  const rolls = (to - from) / speed;
  const starts = period - rolls;
  if (t < starts) return { at: null, in: starts - t, way: 0 };
  const way = (t - starts) * speed;
  return { at: { x: lane % 2 ? to - way : from + way, y: -5 + r, z: lanes[lane]! }, in: 0, way };
}
const thunders = (w: Opera): boolean => isOn(w, "countertime");
function roll(w: Opera, dt: number): void {
  if (w.part !== 2) return;
  if (!isDone(w, "roll")) SACKS.forEach(({ r, damage, foes, period }, i) => {
    const sack = sackAt(i, w.dream);
    const way = Math.sign(sack.x - sackAt(i, w.dream - dt).x);
    if (Math.abs(sack.angle) < 0.5 && period) strikeAll(w, sack, r, damage, foes, { x: way * 7, z: 0 });
  });
  if (thunders(w)) THUNDER.lanes.forEach((_, lane) => {
    const ball = ballAt(lane, w.dream);
    if (ball.at) strikeAll(w, ball.at, THUNDER.r, THUNDER.damage, THUNDER.foes, { x: lane % 2 ? -7 : 7, z: 0 }, true);
    else if (passes(-ball.in, dt, -THUNDER.warn)) say(w, "thunder-warn", { x: lane % 2 ? THUNDER.to : THUNDER.from, y: -5, z: THUNDER.lanes[lane]! });
  });
}

function hang(w: Opera, dt: number): void {
  HUNG.forEach((thing, i) => {
    const state = w.own.hung[i]!;
    const at = { x: thing.x, y: thing.y + thing.up + thing.knot, z: thing.z };
    if (state === null) {
      if (!isOn(w, thing.beat)) return;
      // Where the fall ends the number, the knot lights up once everybody has come.
      const { queue, begun } = w.beats[thing.beat]!;
      const plays = w.time - begun!;
      if ((thing.beat === "tempo" || thing.beat === "fortissimo") && (plays < 5 || (queue.length && w.foes.length && plays < 14))) return;
      w.own.hung[i] = { bolt: tie(w, at) };
    } else if ("bolt" in state) {
      if (w.bolts.some(({ id }) => id === state.bolt)) return;
      w.own.hung[i] = { fell: 0 };
      say(w, "knot", at);
    } else {
      const before = state.fell;
      state.fell += dt;
      if (!passes(before, dt, fallOf(thing.up))) return;
      say(w, "crash", { x: thing.x, y: thing.y, z: thing.z });
      for (const foe of [...w.foes]) {
        if (flatGap(foe, thing) > thing.r + FOES[foe.who].tune.radius || Math.abs(foe.y - thing.y) > 2.5 || foe.mood === "rise" || foe.mood === "held") continue;
        foe.health -= thing.points;
        if (foe.health <= 0) fell(w, foe, false, "away");
        else moodOf(foe, "stagger");
      }
    }
  });
}
// ---------- The last stage ----------

const singer = (w: Opera): World["foes"][number] | undefined => w.foes.find(({ who }) => who === "scream");
/** The scene is set once she has a name: forests come down for cover, and weights hang over the boards. */
function setStage(w: Opera, dt: number): void {
  const { finale } = w.own;
  const she = singer(w);
  if (!isOn(w, meeting.beat) || w.meet || !she || she.mood === "rise") return;
  if (finale.set === null) {
    finale.set = 0;
    for (const { id } of FORESTS) w.off.delete(id);
    say(w, "scene-set", { x: 0, y: 4, z: 344 });
  }
  finale.set += dt;
  WEIGHTS.forEach((weight, i) => {
    const state = finale.weights[i]!;
    const at = { x: weight.x, y: weight.up + weight.knot, z: weight.z };
    const under = flatGap(she, weight) < weight.r + FOES.scream.tune.radius;
    if (state.fell !== null) {
      const before = state.fell;
      state.fell += dt;
      if (!passes(before, dt, fallOf(weight.up))) return;
      say(w, "crash", { x: weight.x, y: 0, z: weight.z });
      if (under) press(w, she as World<BossOwn>["foes"][number], weight.presses);
      return;
    }
    if (state.bolt !== null && !w.bolts.some(({ id }) => id === state.bolt)) {
      [state.bolt, state.fell] = [null, 0];
      say(w, "knot", at);
    } else if (state.bolt !== null && !under) {
      w.bolts = w.bolts.filter(({ id }) => id !== state.bolt);
      state.bolt = null;
    } else if (state.bolt === null && under && finale.set! > 1.2) {
      state.bolt = tie(w, at);
      say(w, "knot-lit", at);
    }
  });
}
/** The curtain falls, sweeps him on to the lift if he stands beside it, and the lift goes down with both of them. */
function dropCurtain(w: Opera, dt: number): void {
  const { hero, movers, own: { finale } } = w;
  if (w.beats["curtain-drop"]!.begun === null || w.flags.has("pit")) return;
  if (finale.curtain === null) {
    finale.curtain = 0;
    for (const weight of finale.weights) weight.bolt = null;
    say(w, "curtain", { x: 0, y: 6, z: STAGE.z });
  }
  const [dx, dz] = [hero.x - PIT.x, hero.z - PIT.z];
  const in_ = 0.9;
  const beside = Math.abs(dx) > PIT.hw - in_ || Math.abs(dz) > PIT.hd - in_;
  // It hangs over his head until he is through, and holds the camera on his side of it as it comes down.
  if (!beside || finale.curtain < 0.8) finale.curtain += dt;
  if (!beside && finale.curtain > 0.9) for (const { id } of VEILS) w.off.delete(id);
  if (finale.sinks === 0 && beside) {
    if (Math.abs(dx) > PIT.hw - in_) hero.kx = -Math.sign(dx) * 7;
    if (Math.abs(dz) > PIT.hd - in_) hero.kz = -Math.sign(dz) * 7;
  }
  if (finale.sinks === 0 && (finale.curtain < 1.2 || beside || hero.on?.mover !== "pit")) return;
  if (finale.sinks === 0) {
    say(w, "pit-sinks", { x: 0, y: 0, z: PIT.z });
  }
  finale.sinks += dt;
  const k = clamp(finale.sinks / PIT.seconds, 0, 1);
  movers.pit!.now.y = PIT.foot * (k * 0.6 + smooth(0, 1, k) * 0.4);
  if (k < 1) return;
  w.flags.add("pit");
  w.off.delete("wheel");
  LAST_GIFTS.forEach((i) => w.taken.delete(i));
  say(w, "pit-lands", { x: 0, y: PIT.foot, z: PIT.z });
}
/** The ring in the floor turns with whoever stands on it, and thunder rolls through the troughs beside it, one after the other. */
function playPit(w: Opera, dt: number): void {
  const { finale } = w.own;
  const she = singer(w);
  if (!isOn(w, "last-cadenza") || !she) return;
  w.movers.wheel!.now.turn += WHEEL.speed * dt;
  finale.ball -= dt;
  const { lanes, from, to, speed, period, warn, r, damage, presses, again } = TROUGHS;
  if (finale.ball <= 0) {
    finale.ball = period;
    // It comes through the trough that lies nearer to her, from the side where he is not.
    const lane = Math.abs(lanes[0] - she.z) < Math.abs(lanes[1] - she.z) ? 0 : 1;
    const way = w.hero.x > 0 ? 1 : -1;
    finale.balls++;
    layZone(w, null, { x: way > 0 ? from : to, y: CHAMBER.y, z: lanes[lane]! }, { kind: "thunder", r, vx: way * speed, warn, lasts: (to - from) / speed, damage, push: 7 });
    say(w, "thunder-warn", { x: way > 0 ? from : to, y: CHAMBER.y, z: lanes[lane]! });
  }
  finale.pressed += dt;
  for (const ball of w.zones) {
    if (ball.kind !== "thunder" || ball.t < ball.warn || finale.pressed < again || flatGap(ball, she) > r + 1.58) continue;
    finale.pressed = 0;
    press(w, she as World<BossOwn>["foes"][number], presses);
    say(w, "mass-hit", { x: she.x, y: she.y + 1, z: she.z });
  }
}
/** Seconds that something takes to fall so far. */
export const fallOf = (high: number): number => Math.sqrt((2 * high) / 18);

function moveHouse(w: Opera, dt: number): void {
  const { own, movers } = w;
  if (own.lift === null && w.beats.crossbeat!.begun !== null) {
    own.lift = 0;
    say(w, "lift", { ...LIFT, y: LIFT.top });
  }
  if (own.lift !== null) {
    const { seconds, top, foot } = LIFT;
    if (passes(own.lift, dt, seconds)) say(w, "lift-stops", { ...LIFT, y: foot });
    own.lift += dt;
    // It starts and stops softly, and runs evenly in between.
    const k = clamp(own.lift / seconds, 0, 1);
    movers.lift!.now.y = top + (foot - top) * (k * 0.7 + smooth(0, 1, k) * 0.3);
  }
  // It turns one way, then the other, and rests when the number is over.
  const wish = isOn(w, "unmasked") ? 0.17 : isOn(w, "canon") ? -0.23 : 0;
  own.turning += clamp(wish - own.turning, -0.12 * dt, 0.12 * dt);
  movers.revolve!.now.turn += own.turning * dt;
  if (own.chandelier !== null) own.chandelier += dt;
  else if (w.beats.gap!.begun !== null && w.time - w.beats.gap!.begun >= GROANS) {
    own.chandelier = 0;
    for (const id of ["piece", "silk-strings"]) w.off.add(id);
    w.off.delete("gap");
    say(w, "chandelier", { x: CROWN.x, y: CROWN.y, z: CROWN.z });
  }
}

const GIFTS: Gift[] = [
  { what: "star", x: -12, y: 0, z: 230.5 }, { what: "heart", x: 8, y: 3, z: 272.6 },
  // Behind him as he comes on to the balcony: the royal box.
  { what: "heart", ...round(HOUSE, 26.5, 159, 6) }, { what: "star", ...round(HOUSE, 29.4, 241, 6) },
  { what: "heart", x: -35.4, y: 6, z: 349.6 }, { what: "star", x: -19.4, y: -5, z: 383.6 },
  { what: "heart", x: -36.6, y: 0, z: 400.4 }, { what: "star", x: 0, y: 0, z: 418.4 }, { what: "heart", x: 0, y: 0, z: 391.6 },
  { what: "star", x: 25.6, y: 0, z: 394 }, { what: "heart", x: 40.2, y: 2.5, z: 382 }, { what: "heart", x: 40.4, y: 5, z: 343 },
  { what: "heart", x: 26.6, y: 0, z: 324.4 }, { what: "heart", x: -11, y: 0, z: 347 }, { what: "star", x: 11, y: 0, z: 347 },
  // On the lift once it has come down: until then nobody can see or take them.
  { what: "heart", x: -1.6, y: PIT.foot, z: 340.6 }, { what: "star", x: 1.6, y: PIT.foot, z: 340.6 },
];
const LAST_GIFTS = [GIFTS.length - 2, GIFTS.length - 1];

export const opera: Level<House> = {
  name: "opera", title: "The Hushed Opera",
  about: "Final challenge · Once around a silent stage: up the horseshoe stair, down through the machinery, over a floor that turns and past the breathing organ, to face Silent Scream.",
  parts: [
    { name: "Overture", at: 0, line: "Somewhere beyond these doors, a singer has lost her voice." },
    { name: "The String Gallery", at: S.balcony, line: "There is the stage. The way to it goes all around the house." },
    { name: "Under the Stage", at: S.deck, line: "Ropes, sacks and thunder. This is how miracles are made." },
    { name: "The Masquerade", at: S.wardrobe, line: "Behind every mask, another stolen voice." },
    { name: "The Great Organ", at: S.terrace, line: "All the stolen voices, in one breath." },
    { name: "The Last Aria", at: S.down, line: "The hall holds its breath." },
  ],
  floors: FLOORS, walls: WALLS, movers: MOVERS, off: OFF, beats, meeting, path: PATH, leaps: LEAPS,
  gifts: GIFTS,
  rides: { pit: [{ x: PIT.x, y: 0, z: PIT.z }, { x: PIT.x, y: PIT.foot, z: PIT.z }] },
  pilot: goesFor,
  rules: {
    create(w) {
      if (w.part > 2) w.movers.lift!.now.y = LIFT.foot;
      for (const i of LAST_GIFTS) w.taken.add(i);
      return {
        goals: goals(),
        finale: { set: null, weights: WEIGHTS.map(() => ({ bolt: null, fell: null })), curtain: null, sinks: 0, ball: 5, balls: 0, pressed: 99 },
        wait: 2, count: 0, lift: w.part > 2 ? LIFT.seconds : null, chandelier: w.part > 1 ? 99 : null, turning: 0, hung: HUNG.map(({ beat }) => (isDone(w, beat) ? { fell: 99 } : null)), struck: new Map(),
      };
    },
    step(w, dt) {
      if (w.part < 5) clearEntrances(w);
      moveHouse(w, dt);
      strikeFoes(w, dt);
      playHouse(w, dt);
      roll(w, dt);
      hang(w, dt);
      playGoals(w, dt);
      setStage(w, dt);
      dropCurtain(w, dt);
      playPit(w, dt);
    },
  },
};
export { DANCE, GATES };
