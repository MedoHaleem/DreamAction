import { kindOf } from "../bars";
import { FOES } from "../foes";
import type { Blank } from "../foes/blank";
import { type ChairOwn, SPILL, splash } from "../foes/chair";
import { muzzleOf } from "../hits";
import { bring } from "../play";
import { type Arrival, clamp, flatGap, type Foe, headingTo, layZone, moodOf, sees, type Spot, turnTo } from "../world";
import { call, getUp, guardOf, isPast, isQuiet, isWhite, placeFor, ROOM, rope, running, say, type Street, swings, wipe } from "./street-common";
import { ALLEY, BUCKETS, CANVAS, DOGS, type Frame, inFrame, ISLAND, LAMP, LAMP_AT, leadEnd, PAILS, PAVING, put, ROUND, SHEETS, STAIR, STEPS, STREET, STROKES, TABLES, TERRACE, TERRACE_LONG, WIPED, YARD } from "./street-plan";
import { alongSpine, onSpine, WHITE, wideOf } from "./street-white";

/** What happens in the street itself: it is drawn, wiped, painted, hung with washing and chalked, from the bare canvas to the round square. */

/** Behind which piece of a car each Blank of the parked cars gets up. The first thing it does is to wipe that away. */
export const HIDES = [{ piece: "car-2-front", side: -2.3, forth: 17.2 }, { piece: "car-3-front", side: 3, forth: 21.6 }] as const;
const HEALS = { rate: 10, most: 12, times: 3 } as const;
export const spineOf = (frame: Frame, forth: number, side = 0): number => alongSpine(put(frame, side, forth));
/** Where a hound comes out again that has run itself fast behind a table or in a corner: rather where nothing stands between it and him. */
const KENNELS: Readonly<Record<string, readonly Spot[]>> = {
  dogs: ([[8.5, 66], [-9.5, 71], [-8, 60.5], [7.5, 57], [0, 74]] as const).map(([side, forth]) => put(STREET, side, forth)),
  paint: ([[8.5, 66], [-9.5, 71], [-8, 60.5], [7.5, 57]] as const).map(([side, forth]) => put(STREET, side, forth)),
  chalk: ([[0, 20], [-8, 24], [8, 26], [-6, 9], [0, 5]] as const).map(([side, forth]) => put(YARD, side, forth)),
  terrace: ([[-0.2, 10.5], [-3, 4.5], [0, 3.5], [3, 15.5], [-3, 15.5]] as const).map(([side, forth]) => put(TERRACE, side, forth)),
};
/** Whoever only walks straight ahead does not find the foot of the laundry stair by himself. */
const FOOT = [put(ALLEY, 6.5, 9.5)];
export function stray(w: Street, dt: number): void {
  const { strays } = w.own;
  for (const foe of w.foes) {
    const places = foe.beat === "sheets" ? FOOT : KENNELS[foe.beat];
    if (!places || (foe.beat === "sheets" ? w.hero.y < 0.9 : foe.who !== "hound")) continue;
    const mind = strays.get(foe.id);
    if (!mind || foe.mood !== "chase" || flatGap(mind, foe) > 1.2) {
      strays.set(foe.id, { x: foe.x, z: foe.z, t: 0 });
      continue;
    }
    if ((mind.t += dt) < 3.5) continue;
    const table = TABLES.find((one) => !w.off.has(one.id!) && flatGap(one, foe) < 2.2);
    if (table) {
      // The white takes what is in its way.
      wipe(w, table.id!, { x: table.x, y: 0, z: table.z });
      mind.t = 0;
      continue;
    }
    const open = places.filter((at) => sees(w, at, w.hero, 0.6));
    const at = placeFor(w, open).at ?? placeFor(w, places).at;
    if (!at) continue;
    strays.delete(foe.id);
    getUp(w, foe, at);
  }
}

/** Seconds from one stroke of the brush to the next, and before the first of them. */
const STROKE = 0.95;
export const WAITS = 1.4;
/** Seconds in which the chalk goes round the stoop on the ground, and from then on from one piece of it to the next. */
export const CHALKS = { outline: 4.4, each: 0.85 } as const;
/** The first strokes are laid just ahead of his feet, and then the street itself. */
export function draw(w: Street, dt: number): void {
  const { own, hero, off } = w;
  const { forth } = inFrame(CANVAS, hero);
  // The brush takes its time: he can keep up with it, but not hurry it.
  const show = (id: string, at: Spot): void => {
    if (w.time < own.ready || !off.delete(id)) return;
    own.ready = w.time + STROKE;
    say(w, "stroke", at);
  };
  const next = STROKES.find(({ id }) => off.has(id));
  if (next && forth > next.forth - 5.4) show(next.id, put(CANVAS, next.side, next.forth));
  if (!next && forth > 13) show("street-1", put(CANVAS, 0, 20));
  // Nobody comes before there is ground for him to stand on.
  if (!off.has("street-1")) w.flags.add("street");
  const to = off.has("street-1") ? forth + 7 : off.has("street-2") ? 41 : Infinity;
  if (own.drawn < 200) own.drawn = Math.min(to, own.drawn + (off.has("street-1") ? 8 : 16) * dt);
  // In the yard it is chalk, and what it draws can be walked on.
  const step = STEPS.find(({ id }) => off.has(id));
  const begun = w.beats.quiet!.begun;
  if (!step || begun === null || w.time < begun + CHALKS.outline) return;
  const at = put(YARD, (step.a + step.b) / 2, (step.from + step.to) / 2);
  if (w.time < own.ready || (step !== STEPS[0] && flatGap(at, hero) > 5)) return;
  own.ready = w.time + CHALKS.each;
  off.delete(step.id);
  say(w, "chalked", { ...at, y: step.y + step.rise / 2 });
}

/** What of the cover stands between a brush and him, the nearest to him first. */
function coverOf(w: Street, from: Spot): (typeof WIPED)[number] | null {
  const { hero } = w;
  const [dx, dz] = [hero.x - from.x, hero.z - from.z];
  const long = Math.hypot(dx, dz) || 1;
  let [best, least]: [(typeof WIPED)[number] | null, number] = [null, 3.4];
  for (const wall of WIPED) {
    if (w.off.has(wall.id!) || (wall.tag !== "car" && wall.tag !== "table")) continue;
    const k = clamp(((wall.x - from.x) * dx + (wall.z - from.z) * dz) / (long * long), 0, 1);
    const aside = Math.hypot(wall.x - from.x - dx * k, wall.z - from.z - dz * k);
    // What stands right before the brush goes too, even if he has stepped aside.
    const far = flatGap(wall, from) < 2.2 ? Math.min(3, flatGap(wall, hero)) : flatGap(wall, hero);
    if ((aside < 1.4 || flatGap(wall, from) < 2.2) && far < least) [best, least] = [wall, far];
  }
  return best;
}
/** Every stroke of a brush takes a piece of what he hides behind; flicked paint does so where it lands. */
export function brush(w: Street, dt: number): void {
  const { own } = w;
  for (const foe of w.foes) {
    if (foe.who !== "blank") continue;
    if (!own.brushes.has(foe.id)) own.brushes.set(foe.id, { lunges: false, aims: null, inside: false, times: 0, got: 0, sank: false });
    const mind = own.brushes.get(foe.id)!;
    const lunges = foe.mood === "lunge";
    if (lunges && !mind.lunges) {
      const cover = coverOf(w, foe);
      if (cover && flatGap(cover, foe) < 3) wipe(w, cover.id!, { x: cover.x, y: 0.8, z: cover.z });
      mind.aims = cover?.id ?? null;
    }
    mind.lunges = lunges;
    fill(w, foe, mind, dt);
    sink(w, foe, mind);
  }
  const flies = new Set(w.bolts.map(({ id }) => id));
  for (const [id, bolt] of own.flying) {
    if (flies.has(id) || !own.brushes.has(bolt.by)) continue;
    const hit = WIPED.find((wall) => (wall.tag === "car" || wall.tag === "table") && !w.off.has(wall.id!) && flatGap(wall, bolt) < 1.5);
    if (hit) wipe(w, hit.id!, { x: hit.x, y: 0.8, z: hit.z });
  }
  own.flying = new Map(w.bolts.map(({ id, by, x, y, z }) => [id, { by, x, y, z }]));
}
/** What the first Blanks do as they get up, whoever looks on: the lamp goes, and what they stood behind. */
export function show(w: Street): void {
  for (const foe of w.foes) {
    if (foe.who !== "blank") continue;
    if (foe.beat === "faceless" && (foe.mood !== "rise" || foe.t > 0.6)) wipe(w, LAMP, { ...put(CANVAS, LAMP_AT.side, LAMP_AT.forth), y: 1.5 });
    if (foe.beat !== "cover" || foe.mood === "rise") continue;
    const hides = HIDES.find(({ side, forth }) => flatGap(put(STREET, side, forth), foe.home) < 0.5);
    const piece = WIPED.find(({ id }) => id === hides?.piece);
    if (piece) wipe(w, piece.id!, { x: piece.x, y: 0.8, z: piece.z });
  }
}
/** Where bare canvas is near, a Blank that has been hurt badly goes into it once, and comes out of it elsewhere. */
const SINKS: Readonly<Record<string, readonly Spot[]>> = {
  sweeper: ([[-7.6, 58.6], [8, 57], [8.4, 68], [-3, 74], [3.6, 73]] as const).map(([side, forth]) => put(STREET, side, forth)),
  faceless: ([[-2.4, 39.8], [2.4, 39.8], [-2.6, 31]] as const).map(([side, forth]) => put(CANVAS, side, forth)),
  terrace: ([[5, 11], [-5, 11], [5, 15.6], [-5, 15.6], [5, 5], [-5, 5]] as const).map(([side, forth]) => put(TERRACE, side, forth)),
};
function sink(w: Street, foe: Foe, mind: { sank: boolean }): void {
  const places = SINKS[foe.beat];
  if (!places || mind.sank || foe.health > FOES.blank.tune.health * 0.5) return;
  // The very first one shows all it can: a stroke, the way back into the canvas, and then its paint from far off.
  const first = foe.beat === "faceless";
  const { own } = foe as Foe<Blank>;
  if (first) foe.guard = 0.35;
  if (first ? own.fresh || foe.mood === "lunge" || foe.mood === "rise" : (foe.mood !== "stagger" && foe.mood !== "flinch") || foe.t < 0.25) return;
  const far = (at: Spot): number => flatGap(at, foe);
  // On the terrace it comes back from the other side.
  const free = places.filter((one) => flatGap(one, w.hero) > ROOM).sort((a, b) => far(b) - far(a));
  const at = free.find((one) => Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, one))) < 0.9) ?? (first ? free[0] : undefined);
  if (!at) return;
  mind.sank = true;
  if (first) [foe.guard, own.waits] = [guardOf(w, foe), 0];
  say(w, "blank-sinks", foe);
  layZone(w, foe, foe, { kind: "blank-patch", r: 0.9, warn: 0, lasts: 5, damage: 0, slows: 0.5 });
  getUp(w, foe, at);
}
function fill(w: Street, foe: Foe, mind: { inside: boolean; times: number; got: number }, dt: number): void {
  // In the white square it is always in white, but for the time that paint lies on it.
  const inside = foe.mood !== "rise" && (isWhite(w, foe) || (foe.beat === "sweeper" && !w.own.square.worn));
  if (inside && !mind.inside) [mind.times, mind.got] = [mind.times + 1, 0];
  mind.inside = inside;
  const most = FOES.blank.tune.health;
  if (!inside || mind.times > HEALS.times || mind.got >= HEALS.most || foe.health >= most) return;
  if (mind.got === 0) say(w, "blank-fills", foe);
  mind.got += HEALS.rate * dt;
  foe.health = Math.min(most, foe.health + HEALS.rate * dt);
}

/** Four buckets, and a slab of the bridge for each that is shot. The paint falls on whoever stands below. */
export function paint(w: Street): void {
  const { own } = w;
  const letDown = (from: number): void => {
    for (const at of BUCKETS.slice(from, from + 2)) own.buckets.push(rope(w, at));
    say(w, "buckets-hang", BUCKETS[from]!);
  };
  if (running(w, "paint") && !own.hung) {
    own.hung = true;
    call(w, "blank", "paint", STREET, [[2, 74.5], [-6, 73], [6, 60]], 1);
    letDown(0);
  }
  if (!own.hung) return;
  // The other two come down once these are empty.
  if (own.buckets[2] === undefined && own.buckets[0] === null && own.buckets[1] === null) {
    letDown(2);
    call(w, "hound", "paint", STREET, [[-10, 62], [9, 60], [9, 69]], 0.6);
  }
  own.buckets.forEach((id, i) => {
    if (id === null) return;
    const at = BUCKETS[i]!;
    if (swings(w, id, at, i)) return;
    own.buckets[i] = null;
    say(w, "splash", { ...at, y: 0 });
    for (const foe of w.foes) {
      if (flatGap(foe, at) > 3 || foe.mood === "rise" || foe.mood === "held") continue;
      foe.health = Math.max(1, foe.health - 20);
      moodOf(foe, "stagger");
    }
    // From the far end on: nobody can cross before all of it is there.
    const slab = [...PAVING].reverse().find((one) => w.off.has(one.id));
    if (!slab || slab === PAVING[0]) return;
    w.off.delete(slab.id);
    say(w, "paved", put(STREET, slab.side, slab.forth));
  });
  if (own.buckets.length === BUCKETS.length && own.buckets.every((id) => id === null) && isQuiet(w, "paint")) w.flags.add("paved");
}
/** Whether somebody has got up behind a sheet, so that his shadow has been seen on it before it can be shot down. */
function isTold(w: Street, id: string): boolean {
  const i = SHEETS.findIndex((sheet) => sheet.id === id);
  if (i === 0) return true;
  return (i === 1 || w.flags.has(`behind ${SHEETS[i - 1]!.id}`)) && !w.own.due.some(({ beat }) => beat === "sheets") && !w.foes.some(({ beat, mood }) => beat === "sheets" && mood === "rise");
}
/** The first sheet comes down with one shot, the others with the second; or when somebody walks into them. And they catch what is thrown at him. */
export function tear(w: Street): void {
  const { own, hero, off } = w;
  const shot = w.fired > own.fired;
  own.fired = w.fired;
  const was = inFrame(ALLEY, own.was);
  const now = inFrame(ALLEY, hero);
  own.was = { x: hero.x, y: hero.y, z: hero.z };
  if (now.forth < -14 || now.forth > 34) return;
  const from = muzzleOf(hero);
  const muzzle = inFrame(ALLEY, { x: from[0], z: from[2] });
  const way = hero.yaw - ALLEY.turn;
  // A shot goes through the first sheet it meets, and no further than whom it hits: the others keep hiding who stands there.
  let through = false;
  const met = shot ? Math.min(...w.foes.filter((foe) => foe.mood !== "rise").map((foe) => inFrame(ALLEY, foe)).filter(({ side, forth }) => forth > muzzle.forth && Math.abs(muzzle.side + Math.tan(way) * (forth - muzzle.forth) - side) < 0.6).map(({ forth }) => forth)) : 0;
  for (const { id, forth, hw } of SHEETS) {
    if (off.has(id)) continue;
    const down = (what: string, side: number, high = 1.5): void => {
      off.add(id);
      say(w, what, { ...put(ALLEY, side, forth), y: high });
    };
    const far = (forth - muzzle.forth) / Math.cos(way);
    if (shot && !through && far > 0 && far < 30 && forth < met) {
      const [side, high] = [muzzle.side + Math.sin(way) * far, from[1] - Math.tan(hero.pitch) * far];
      if (Math.abs(side) < hw && high > 0.4 && high < 2.6) {
        through = true;
        const holes = (own.holes[id] ??= []);
        holes.push([side, high]);
        if ((holes.length > 1 && isTold(w, id)) || id === SHEETS[0]!.id) down("sheet-shot", side, high);
        else say(w, "sheet-holed", { ...put(ALLEY, side, forth), y: high });
        continue;
      }
    }
    // Whoever goes by on the stair does not touch it.
    if (Math.abs(now.side) < STAIR.drop && (Math.abs(now.forth - forth) < 0.6 || (was.forth - forth) * (now.forth - forth) < 0)) {
      down("sheet-pulled", now.side);
      continue;
    }
    const foe = w.foes.find((one) => one.mood !== "rise" && Math.abs(inFrame(ALLEY, one).forth - forth) < kindOf(one).tune.radius + 0.25 && Math.abs(inFrame(ALLEY, one).side) < hw);
    if (foe) {
      down("sheet-pulled", inFrame(ALLEY, foe).side);
      continue;
    }
    for (const bolt of w.bolts) {
      const [before, after] = [inFrame(ALLEY, bolt.was), inFrame(ALLEY, bolt)];
      if (bolt.t >= bolt.lasts || (before.forth - forth) * (after.forth - forth) > 0 || Math.abs(after.side) > hw || bolt.y < 0.5 || bolt.y > 2.5) continue;
      bolt.lasts = bolt.t;
      down("sheet-caught", after.side, bolt.y);
      break;
    }
  }
}
/** Behind each sheet but the first somebody stands, and comes as soon as the one before it is down. */
export function hang(w: Street): void {
  if (!running(w, "sheets")) return;
  const once = (sheet: string, who: Arrival["who"], places: readonly (readonly [number, number])[]): void => {
    if (!w.off.has(sheet) || w.flags.has(`behind ${sheet}`)) return;
    w.flags.add(`behind ${sheet}`);
    call(w, who, "sheets", ALLEY, places, 0.3);
  };
  // Always between the same two sheets: from further back it would pull down the one that is to show who comes last.
  once("sheet-2", "blank", [[-2.2, 15.3], [2.4, 15.3], [0.2, 15.4]]);
  if (w.off.has("sheet-3") && isQuiet(w, "sheets")) w.flags.add("hung");
}
/** Where the string of the last Kite is tied: to the foot of the last table. */
export const TIED: Spot = put(TERRACE, -2.9, 13.4);
/** The dog of the coffee house comes when one of the two others is gone, or grows tired of waiting. */
export function dusk(w: Street): void {
  if (!running(w, "terrace")) return;
  const { queue } = w.beats.terrace!;
  // The gate of the yard falls shut behind him: there is nothing left there to go back to.
  if (w.off.has("far-gate") && inFrame(TERRACE, w.hero).forth > 1.4) {
    w.off.delete("far-gate");
    say(w, "gate-shuts", put(TERRACE, 0, 0));
  }
  if (!w.flags.has("barks") && queue.length === 0 && w.foes.filter(({ beat }) => beat === "terrace").length < 2) {
    w.flags.add("barks");
    call(w, "hound", "terrace", TERRACE, [[3, 15.5], [-3, 15.5], [-3, 4], [3, 3]]);
  }
  // The last Kite is tied to a table: its string goes when a brush takes that.
  if (w.off.has("table-4") && !w.flags.has("untied") && w.foes.some(({ who }) => who === "kite")) {
    w.flags.add("untied");
    w.events.push({ kind: "splash", ...TIED, radius: 1 });
  }
  if (w.flags.has("barks") && isQuiet(w, "terrace")) w.flags.add("dusk");
}
/** As the white gathers itself, the cars he has just passed go, one piece after another. */
export function shred(w: Street, dt: number): void {
  if (!running(w, "run")) return;
  const since = w.time - w.beats.run!.begun!;
  if (since > 1.6 || Math.floor(since / 0.09) === Math.floor((since - dt) / 0.09)) return;
  const s = alongSpine(w.hero);
  const next = WIPED.filter(({ id, tag, ...at }) => tag === "car" && id!.startsWith("car-") && !w.off.has(id!) && alongSpine(at) < s - 1.2).sort((a, b) => alongSpine(a) - alongSpine(b))[0];
  if (next) wipe(w, next.id!, { x: next.x, y: 0.8, z: next.z }, "torn");
}
/** Whoever steps over the lead of a drawn dog wakes it. Behind them all the Phone rings, and drives him about among them. */
export function wake(w: Street, before: Spot): void {
  const { own, hero } = w;
  if (w.beats.chalk!.done !== null) {
    own.chalk = own.chalk.map((chalk) => (chalk === "drawn" ? "smudged" : chalk));
    return;
  }
  if (!running(w, "chalk")) return;
  const [was, now] = [inFrame(YARD, before), inFrame(YARD, hero)];
  DOGS.forEach((dog, i) => {
    if (own.chalk[i] !== "drawn") return;
    const lead = ({ side, forth }: { side: number; forth: number }): number => forth - dog.forth - dog.slope * (side - dog.side);
    const beyond = (now.side - leadEnd(i, w.dream).side) * -Math.sign(dog.side) > 0.1;
    if (beyond || lead(was) * lead(now) > 0) return;
    own.chalk[i] = "awake";
    // It gets up from its drawing, or behind him when he stands on that.
    const at = flatGap(dog.at, hero) > ROOM ? dog.at : put(YARD, now.side - Math.sign(dog.side) * 6, dog.forth);
    say(w, "chalk-wakes", at);
    bring(w, { who: "hound", x: at.x, z: at.z }, "chalk");
  });
  if (now.forth > DOGS.at(-1)!.forth + 1.2 && isQuiet(w, "chalk")) w.flags.add("yard");
}
/** The white to both sides of the terrace, and around the round square. */
export function close(w: Street, dt: number): void {
  const { white } = w.own;
  const chair = w.foes.find((foe) => foe.who === "chair");
  if (running(w, "terrace") && white.sides > WHITE.sides[1]) {
    if (white.sides === WHITE.sides[0]) say(w, "white-closes", put(TERRACE, 0, 6));
    white.sides = Math.max(WHITE.sides[1], white.sides - 0.75 * dt);
  }
  if (!chair || chair.mood === "rise" || (chair as Foe<ChairOwn>).own.phase < FOES.chair.boss!.marks.length) return;
  if (white.ring > WHITE.ring[1]) {
    if (white.ring === WHITE.ring[0]) say(w, "white-closes", ROUND);
    white.ring = Math.max(WHITE.ring[1], white.ring - 0.45 * dt);
  }
  repaint(w, chair as Foe<ChairOwn>, dt);
}
/** Whoever sits in the Chair is seen once paint has fallen on him: so near to a bucket it has to stand. */
const SPLASHED = 5;
/** Seconds that turpentine takes from fresh paint. */
const DISSOLVES = 4;
/** Three buckets over the round square: each gives a piece of ground back to him, and paints the sitter if the Chair stands near. */
function repaint(w: Street, chair: Foe<ChairOwn>, dt: number): void {
  const { own } = w;
  const { white } = own;
  if (own.pails.length === 0) {
    own.pails = PAILS.map((at) => rope(w, at));
    say(w, "buckets-hang", ROUND);
  }
  own.pails.forEach((id, i) => {
    if (id === null || swings(w, id, PAILS[i]!, i)) return;
    own.pails[i] = null;
    const { x, z } = PAILS[i]!;
    white.islands.push({ x, z, from: i, t: 0, left: ISLAND.lasts });
    say(w, "island", { x, z });
    if (flatGap(chair, PAILS[i]!) < SPLASHED) splash(w, chair);
  });
  for (const zone of w.zones) if (zone.kind === "chair-spill") {
    // On fresh paint it only takes the paint; it has none left to spare for him.
    const [on, lands] = [white.islands.some((one) => flatGap(one, w.hero) < wideOf(one)), zone.t < zone.warn && zone.t + dt >= zone.warn];
    zone.damage = on ? 0 : SPILL.damage;
    if (lands) for (const one of white.islands) if (Math.abs(flatGap(one, zone) - (SPILL.r + SPILL.inner) / 2) < (SPILL.r - SPILL.inner) / 2 + ISLAND.r) one.left = Math.max(ISLAND.dries, one.left - DISSOLVES);
  }
  for (const one of white.islands) [one.t, one.left] = [one.t + dt, one.left - dt];
  white.islands = white.islands.filter(({ left }) => left > 0);
}

/** What the white has passed is gone. */
export function fade(w: Street): void {
  const { front, line = "town" } = w.own.white;
  if (line !== "town") return;
  for (const wall of WIPED) if (!w.off.has(wall.id!) && alongSpine(wall) < front - 0.4) wipe(w, wall.id!, { x: wall.x, y: 0.8, z: wall.z }, "faded");
  const beyond = alongSpine(w.hero);
  for (const { id, side, forth } of PAVING) {
    const s = spineOf(STREET, forth, side);
    if (isPast(w, "own") && !w.off.has(id) && s < front - 1.2 && beyond > front + 3) wipe(w, id, put(STREET, side, forth), "faded");
  }
}

export function pose(w: Street): void {
  const { front, sides, line } = w.own.white;
  Object.assign(w.movers.white!.now, onSpine(front, line));
  for (const [name, hand] of [["white-left", 1], ["white-right", -1]] as const) Object.assign(w.movers[name]!.now, put(TERRACE, hand * sides, TERRACE_LONG / 2));
}
