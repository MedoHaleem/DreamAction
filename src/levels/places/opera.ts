import { FOES } from "../foes";
import { fell } from "../hits";
import { meeting } from "../meets/opera";
import { type Arrival, type Beat, clamp, type FoeName, flatGap, hurt, inZone, layZone, type Level, moodOf, passes, smooth, type Spot, type World } from "../world";
import { CROWN, DANCE, DEG, FLATS, FLOORS, GATES, HOUSE, HUNG, LEAPS, LIFT, LIFT_GATE, MOUTHS, MOVERS, OFF, PATH, round, S, SACKS, TERRACES, THUNDER, WALLS } from "./opera-plan";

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
  /** When a sack or a ball last struck a nightmare, by its number. */
  struck: Map<number, number>;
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
function concert(id: string, part: number, at: number, idea: string, says: string, stands: readonly Spot[], lines: readonly (readonly (readonly [who: FoeName, mark: number])[])[], more: { first?: string[]; then?: string[] } = {}): void {
  STANDS[id] = stands;
  const comes = lines.flatMap((line, row) => line.map(([who, mark]): Arrival => {
    const { x, y, z } = stands[mark]!;
    return { who, x, z, ...(id !== "crossbeat" && { y: y + (FOES[who].tune.flies ? 1.8 : 0) }), ...(row && { after: row * 6, left: 2 }) };
  }));
  beats.push({ id, part, at, ...(last && { after: last }), idea, says, comes, most: 5, first: { adds: [`silk-${id}`, ...(more.first ?? [])] }, then: { removes: [`silk-${id}`, ...(more.then ?? [])] } });
  last = id;
}

concert("tempo", 0, S.foyer + 1, "A metronome keeps time around the box office, and a second one answers it, under a chandelier on an amber knot", "Shoot the amber weight. Shoot the amber knot above it, too.",
  spots(0, [-5, 243], [-9, 235], [5, 247.5]), [[["metronome", 0]], [["metronome", 1]]]);
concert("breath", 0, S.stair + 5, "Horns blow across the horseshoe stair while he climbs it, and metronomes come down to meet him", "Horns over the stair. Climb between their notes.",
  spots(3, [0, 274], [-6, 276], [6, 276], [0, 278]), [[["horn", 0]], [["metronome", 1], ["metronome", 2]]]);
concert("duet", 0, S.landing + 1, "Two arms of the stair meet: a soloist behind a row of metronomes", "Keep a clear line to the soloist.",
  spots(3, [-6.5, 279], [0, 279.6], [6.5, 279], [-7, 273.5], [7, 273.5]), [[["metronome", 0], ["horn", 1], ["metronome", 2]], [["horn", 3], ["horn", 4]]]);

concert("strings", 1, S.ring + 3, "Harps cut the curved balcony from wall to rail", "The harps cut across the balcony. Step out of their reach.",
  gallery([207, 26.5], [213, 24], [214, 29], [189, 29]), [[["harp", 0]], [["harp", 1], ["metronome", 2]]]);
beats.push({ id: "gap", part: 1, at: S.caught - 9, after: "strings", idea: "The great chandelier falls and takes a piece of the balcony with it", says: "Run at the golden edge.", first: { adds: ["gap"], removes: ["piece"] }, until: { reach: S.caught + 1 } });
last = "gap";
concert("downbeat", 1, S.caught + 1.5, "The balcony is a keyboard: red keys strike on the downbeat", "Red keys strike on the downbeat. Lead the harps across them.",
  gallery([245, 24], [246, 29], [249.5, 26.5], [236, 23.2]), [[["harp", 0], ["harp", 1]], [["horn", 2], ["harp", 3]]]);
concert("fugue", 1, S.bend + 1, "Around the last bend, two keys at once with one open interval", "Break the strings while the brass takes a breath.",
  [...gallery([264, 24], [265, 29]), ...spots(6, [-26.5, 327], [-23.4, 324], [-29.6, 324])], [[["horn", 3], ["harp", 2], ["horn", 4]], [["metronome", 0], ["harp", 2], ["metronome", 1]]]);

concert("roll", 2, S.deck + 1, "Drums charge across the rope deck between swinging sacks of sand", "Let the drum commit, then let the sacks have it.",
  spots(6, [-29, 347], [-34, 343], [-23.5, 347]), [[["drum", 0]], [["drum", 1], ["horn", 2]]]);
concert("crossbeat", 2, S.ride - 0.8, "The floor of the fight is a lift on its way down under the stage", "Going down. Hold the platform.",
  spots(6, [-26, 362], [-34, 362], [-30, 362.6], [-34.4, 354], [-25.6, 354]), [[["metronome", 0], ["harp", 1]], [["horn", 2], ["metronome", 3], ["metronome", 4]]], { first: [LIFT_GATE] });
concert("countertime", 2, S.trap + 2, "Iron thunder rolls through two troughs in the floor, and bowls over whoever stands in them", "Thunder in the troughs. Draw the drums into its way.",
  spots(-5, [-34.5, 380], [-28.5, 381.6], [-22, 373.5], [-35.6, 373.4], [-20.6, 367]), [[["drum", 0], ["metronome", 1], ["drum", 2]], [["harp", 3], ["horn", 4]]]);

concert("mask", 3, S.wardrobe + 1.5, "A mask among the costumes: the rails hide him from it, and it from him", "Leave the mask’s circle before it steals your cards. It cannot see through costumes.",
  spots(0, [-24, 409], [-24.5, 401.4], [-36.4, 409.8]), [[["masque", 0]], [["masque", 1], ["harp", 2]]]);
concert("unmasked", 3, S.dance + 4, "The dancing floor turns under everybody", "The floor turns. Let it carry you out of a circle.",
  spots(0, [9, 409], [9, 401], [12.6, 405], [2, 417.6], [2, 392.4]), [[["masque", 0], ["drum", 2], ["masque", 1]], [["metronome", 3], ["harp", 4]]]);
concert("canon", 3, S.dance + 4, "Scenery rises out of the floor, which now turns the other way", "Scenery! Keep a painted forest between you and the horns.",
  spots(0, [11, 412], [11, 398], [13, 405], [-3, 418], [-3, 392]), [[["horn", 0], ["masque", 2], ["horn", 1]], [["drum", 3], ["harp", 2], ["drum", 4]]], { first: FLATS.map(({ id }) => id), then: FLATS.map(({ id }) => id) });

concert("pipes", 4, S.terrace + 5, "The first terrace: the organ breathes across it, and its child throws notes over his head", "The great pipes breathe out in rows. Stand between them.",
  spots(0, [38, 396], [27, 395], [39, 408], [27, 408.6]), [[["organ", 0]], [["organ", 1], ["metronome", 2], ["horn", 3]]]);
concert("fortissimo", 4, S.second + 1, "The second terrace: a counterweight over the back row", "Silence the back row. The weight above it hangs by a knot.",
  spots(2.5, [27, 378], [31, 370], [38, 371], [24.5, 372], [36, 381.5], [30, 382]), [[["drum", 0], ["organ", 1], ["drum", 2]], [["masque", 3], ["organ", 1], ["harp", 5]]]);
concert("tutti", 4, S.third + 1, "The third terrace: the whole orchestra, in three lines", "The whole orchestra. Save a candle for the final chord.",
  spots(5, [35, 344], [30, 345.5], [38.5, 349], [24.5, 346], [39.5, 356], [32, 343.4]), [[["horn", 0], ["drum", 1], ["harp", 2]], [["metronome", 3], ["organ", 5], ["masque", 4]], [["harp", 3], ["drum", 2], ["organ", 5]]]);

const backdrop = `silk-${meeting.beat}`;
beats.push({ id: "wings", part: 5, at: S.down + 0.5, idea: "Quiet in the wings: a dressing table, a call light, and through the gap the empty stage", says: "The house is full. Breathe, and go on.", until: { reach: S.stage } });
beats.push({ id: meeting.beat, part: 5, at: S.stage + 5, after: "wings", idea: "The soprano takes back her voice", first: { adds: [backdrop] }, comes: [{ who: "scream", x: 0, y: 0, z: 350, heading: Math.PI }] });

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
  const rows = [...MOUTHS[terrace]!].sort((a, b) => Math.abs(a - hero.z) - Math.abs(b - hero.z));
  const chosen = own.count++ % 2 ? [rows[0]!, rows[2]!] : [rows[0]!];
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
function strikeAll(w: Opera, at: Spot, r: number, damage: number, points: number, push: { x: number; z: number }): void {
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
    foe.health -= points;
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
    if (ball.at) strikeAll(w, ball.at, THUNDER.r, THUNDER.damage, THUNDER.foes, { x: lane % 2 ? -7 : 7, z: 0 });
    else if (passes(-ball.in, dt, -THUNDER.warn)) say(w, "thunder-warn", { x: lane % 2 ? THUNDER.to : THUNDER.from, y: -5, z: THUNDER.lanes[lane]! });
  });
}

function hang(w: Opera, dt: number): void {
  HUNG.forEach((thing, i) => {
    const state = w.own.hung[i]!;
    const at = { x: thing.x, y: thing.y + thing.up + thing.knot, z: thing.z };
    if (state === null) {
      if (!isOn(w, thing.beat)) return;
      const bolt = w.ids++;
      w.bolts.push({ id: bolt, kind: "knot", by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r: 0.3, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health: 1, leaves: null, ghost: true, push: 0 });
      w.own.hung[i] = { bolt };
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
  else if (w.beats.gap!.begun !== null) {
    own.chandelier = 0;
    say(w, "chandelier", { x: CROWN.x, y: CROWN.y, z: CROWN.z });
  }
}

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
  gifts: [
    { what: "star", x: -12, y: 0, z: 230.5 }, { what: "heart", x: 8, y: 3, z: 272.6 },
    // Behind him as he comes on to the balcony: the royal box.
    { what: "heart", ...round(HOUSE, 26.5, 159, 6) }, { what: "star", ...round(HOUSE, 29.4, 241, 6) },
    { what: "heart", x: -35.4, y: 6, z: 349.6 }, { what: "star", x: -19.4, y: -5, z: 383.6 },
    { what: "heart", x: -36.6, y: 0, z: 400.4 }, { what: "star", x: 0, y: 0, z: 418.4 }, { what: "heart", x: 0, y: 0, z: 391.6 },
    { what: "star", x: 25.6, y: 0, z: 394 }, { what: "heart", x: 40.2, y: 2.5, z: 382 }, { what: "heart", x: 40.4, y: 5, z: 343 },
    { what: "heart", x: 26.6, y: 0, z: 324.4 }, { what: "heart", x: -11, y: 0, z: 347 }, { what: "star", x: 11, y: 0, z: 347 },
  ],
  rules: {
    create(w) {
      if (w.part > 2) w.movers.lift!.now.y = LIFT.foot;
      return { wait: 2, count: 0, lift: w.part > 2 ? LIFT.seconds : null, chandelier: w.part > 1 ? 99 : null, turning: 0, hung: HUNG.map(({ beat }) => (isDone(w, beat) ? { fell: 99 } : null)), struck: new Map() };
    },
    step(w, dt) {
      if (w.part < 5) clearEntrances(w);
      moveHouse(w, dt);
      strikeFoes(w, dt);
      playHouse(w, dt);
      roll(w, dt);
      hang(w, dt);
    },
  },
};
export { DANCE, GATES };
