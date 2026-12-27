import { kindOf } from "../bars";
import { deal } from "../blows";
import { BREATH, breathOf, draughtAt, isInhale } from "../breath";
import { letIn } from "../foes/doorway";
import { footing } from "../ground";
import { isAloft } from "../hits";
import { alongPath, clamp, drawIn, flatGap, type Foe, hurt, inZone, isClear, layZone, moodOf, type Orders, passes, pathAt, smooth, STEP, tell, type World, type Zone } from "../world";
import { ATTIC, BALE, BEAMS, ROPES } from "./shuttered-attic";
import { Y } from "./shuttered-base";
import { BUNDLE, CHUTE, COCKS, COPPER, MANGLE, sheetName, STEAM, WASH } from "./shuttered-laundry";
import { HANDLES, NUMBERED, SLAM, SLAMS } from "./shuttered-letting";
import { aimed, hangs, isDone, isOn, isPressed, type Mark, mark, own, stands, takesDown, tug, walks } from "./shuttered-marks";
import { GATES } from "./shuttered-plan";
import { S } from "./shuttered-way";

/** What only the first night does: in it the breath of the house moves things. */

export interface NightOne {
  /** Three ropes, and how far the weight on them has come down, 0 to 3. */
  ropes: Mark[];
  weight: number;
  /** Where the bale is just now. */
  bale: number;
  /** Metres along the way as far as which the lamps of the back stair have gone out, or null. */
  dark: number | null;
  /** Bundles on their way down the chute: seconds until they land, below 0 since then. */
  bundles: { x: number; z: number; left: number }[];
  fallen: number;
  cocks: Mark[];
  steam: (Zone | null)[];
  scalds: number;
  /** Whom the mangle has already had in this inhale. */
  had: Set<number>;
  /** How far each door of the landing is open, and which of them slam next. */
  doors: number[];
  slams: { door: number; zone: Zone }[];
  /** How many bells have rung, and handles turned. */
  rang: number;
  turned: number;
  /** How hot the fire gate is, 0 to 1. */
  heat: number;
}

/** In the held second, and a little around it, a rope hangs still. */
export const STILL = { from: BREATH.inhale - 0.25, to: BREATH.inhale + BREATH.hold + 0.2 } as const;
const ROPE = { stands: 10, r: 0.32 } as const;
const COCK = { stands: 10, r: 0.34 } as const;
/** Metres a second at which the lamps of the back stair go out behind him, and how much faster what is in the dark comes. */
const STAIR = { goes: 2.1, quicker: 1.6 } as const;
/** The seconds in which the gate cools once the fire behind it is out. */
export const COOLS = 10;

export function create(w: World): NightOne {
  const since = (beat: string): number | null => (isDone(w, beat) ? 99 : null);
  const [cut, shut] = [since("counterweight"), since("boiler-cocks")];
  return {
    ropes: ROPES.map(() => ({ ...mark(), gone: cut })), weight: cut === null ? 0 : 3, bale: BALE.z, dark: null, bundles: [], fallen: 0,
    cocks: COCKS.map(() => ({ ...mark(), gone: shut })), steam: COCKS.map(() => null), scalds: 0, had: new Set(),
    doors: SLAMS.map(() => 0), slams: [], rang: NUMBERED.filter((_, i) => bellAt(i) < w.s).length, turned: HANDLES.filter((_, i) => handleAt(i) < w.s).length, heat: isDone(w, "table-for-one") ? 0 : 1,
  };
}

export function step(w: World, one: NightOne, dt: number): void {
  // Nothing of this is there for whoever is already deeper in the house.
  if (w.s > S.ramp2 + 6) return;
  const t = breathOf(w);
  one.bale = baleAt(t);
  if (w.s > S.beams - 12 && w.s < S.winding + 6) bale(w, one, t);
  ropes(w, one, t, dt);
  backStair(w, one, dt);
  chute(w, one, t, dt);
  wash(w, t);
  mangle(w, one, t);
  cocks(w, one, dt);
  bells(w, one);
  doors(w, one, t, dt);
  gate(w, one, dt);
}

// ---------- Under the roof ----------

/** The bale hangs over the middle strip: across it on the inhale, and back on the exhale. */
export const baleAt = (t: number): number => BALE.z + BALE.swings * glideAt(t);
export const glideAt = (t: number): number => (t < BREATH.inhale ? smooth(0.2, BREATH.inhale - 0.2, t) : 1 - smooth(BREATH.inhale + BREATH.hold + 0.1, BREATH.every - 0.1, t)) * 2 - 1;
function bale(w: World, one: NightOne, t: number): void {
  const { hero } = w;
  const goes = baleAt((t + 0.05) % BREATH.every) - one.bale;
  if (Math.abs(goes) < 0.01 || Math.abs(hero.y - ATTIC) > 1 || Math.hypot(hero.x - BALE.x, hero.z - one.bale) > BALE.r + 0.32) return;
  if (hurt(w, BALE.damage, { x: BALE.x, z: one.bale })) {
    hero.kx = 0;
    hero.kz = Math.sign(goes) * BALE.push;
    own(w, "bale-hits", hero);
  }
}

function ropes(w: World, one: NightOne, t: number, dt: number): void {
  const cut = one.ropes.filter(({ gone }) => gone !== null).length;
  one.weight += clamp(cut - one.weight, -dt * 1.6, dt * 1.6);
  for (const rope of one.ropes) if (rope.gone !== null) rope.gone += dt;
  if (!isOn(w, "counterweight")) return;
  const still = t >= STILL.from && t < STILL.to;
  let now = cut;
  one.ropes.forEach((rope, i) => {
    if (rope.gone !== null || (!still && rope.bolt === null)) return;
    if (hangs(w, rope, ROPES[i]!, "house-rope", ROPE.stands, ROPE.r, dt)) now++;
  });
  if (!still) takesDown(w, one.ropes);
  const beat = w.beats["counterweight"]!;
  if (now > cut) {
    own(w, "weight-drops", { x: 22, y: ATTIC, z: 4.5 });
    // The noise calls whoever waits for it.
    beat.queue = beat.queue.map((guest) => (typeof guest.own?.cut === "number" && guest.own.cut <= now && guest.after === Infinity ? { ...guest, own: {}, after: w.time - beat.begun! + 0.7 } : guest));
  }
  if (now === ROPES.length && !beat.queue.length && !w.foes.some((foe) => foe.beat === "counterweight")) w.flags.add("gate-1-up");
}

/** The lamps go out behind him, at a walking pace, and what comes with the dark is quicker in it than in the light. */
function backStair(w: World, one: NightOne, dt: number): void {
  if (!isOn(w, "lamps-behind")) {
    if (isDone(w, "lamps-behind")) one.dark = null;
    return;
  }
  const before = one.dark ?? S.backstair - 6;
  one.dark = Math.min(S.coats, before + STAIR.goes * dt);
  if (Math.floor(before / 4.5) !== Math.floor(one.dark / 4.5)) own(w, "gutters", w.hero, 0.7);
  for (const foe of w.foes) {
    if (foe.beat !== "lamps-behind" || foe.mood !== "chase" || foe.pace.ahead < 0.5) continue;
    if (alongPath(w.level, foe, w.s, 40) < one.dark) tug(foe, foe.heading, STAIR.quicker);
  }
}

// ---------- Where the house does its washing ----------

function chute(w: World, one: NightOne, t: number, dt: number): void {
  one.bundles = one.bundles.filter((bundle) => (bundle.left -= dt) > -1.6);
  if (!isOn(w, "red-hot-gate") || !passes(t - dt, dt, BREATH.inhale + BREATH.hold - BUNDLE.warns)) return;
  for (let i = 0; i < 2; i++) {
    const at = CHUTE[(one.fallen++ * 2 + i) % CHUTE.length]!;
    layZone(w, null, { ...at, y: Y.paper }, { kind: "house-bundle", r: BUNDLE.r, warn: BUNDLE.warns, lasts: 0.2, damage: BUNDLE.damage, tall: 2 });
    one.bundles.push({ ...at, left: BUNDLE.warns });
  }
}

function wash(w: World, t: number): void {
  WASH.rows.forEach((_, row) => WASH.at.forEach((x, k) => void (w.movers[sheetName(row, k)]!.now.x = x + WASH.glide * glideAt(t) * (row % 2 ? -1 : 1))));
}

const onCarpet = ({ x, y, z }: { x: number; y: number; z: number }): boolean => x > MANGLE.x0 - 0.2 && x < MANGLE.x1 + 0.2 && z > MANGLE.rollers && z < MANGLE.end && Math.abs(y - Y.paper) < 0.6;
/** He himself among those whom the mangle has had. */
const HIM = -1;
/** The carpet goes into the rollers with the inhale, and whoever stands on it goes with it. */
function mangle(w: World, one: NightOne, t: number): void {
  if (!isInhale(w)) return void one.had.clear();
  const pull = draughtAt(t);
  if (pull < 0.1 || w.s < S.sheets || w.s > S.boiler + 12) return;
  const { hero } = w;
  if (onCarpet(hero)) {
    drawIn(w, { x: hero.x, z: MANGLE.rollers - 1 }, MANGLE.draws * pull);
    if (hero.z < MANGLE.rollers + MANGLE.bites && pull > 0.3 && !one.had.has(HIM) && hurt(w, MANGLE.damage, { x: hero.x, z: MANGLE.rollers - 1 }, MANGLE.push)) {
      one.had.add(HIM);
      own(w, "mangle-bites", hero);
    }
  }
  for (const foe of [...w.foes]) {
    if (isAloft(foe) || !onCarpet(foe) || one.had.has(foe.id)) continue;
    if (foe.z > MANGLE.rollers + MANGLE.bites + 0.4) tug(foe, Math.PI, MANGLE.foes * pull);
    else {
      one.had.add(foe.id);
      own(w, "mangle-bites", foe);
      deal(w, foe, "ram", { points: MANGLE.them, way: [0, 0, 1], push: 1.6, breaks: true });
    }
  }
}

function cocks(w: World, one: NightOne, dt: number): void {
  one.steam = one.steam.map((zone) => (zone && w.zones.includes(zone) ? zone : null));
  if (!isOn(w, "boiler-cocks")) {
    for (const cock of one.cocks) if (cock.gone !== null) cock.gone += dt;
    return;
  }
  one.cocks.forEach((cock, i) => {
    const { at, wall } = COCKS[i]!;
    if (hangs(w, cock, at, "steam-cock", COCK.stands, COCK.r, dt)) one.steam[i] = layZone(w, null, { x: wall.x, y: Y.paper, z: wall.z }, { kind: "house-steam", hw: wall.hw, hd: wall.hd, warn: STEAM.warns, lasts: STEAM.lasts, damage: STEAM.damage, every: STEAM.every, tall: 2.6 });
  });
  const before = one.scalds;
  one.scalds = (before + dt) % 0.8;
  if (one.scalds < before) for (const zone of one.steam) {
    if (zone && zone.t > zone.warn) for (const foe of [...w.foes]) if (!isAloft(foe) && inZone(zone, foe, 0.2)) deal(w, foe, "trap", { points: STEAM.them });
  }
  if (one.cocks.every(({ gone }) => gone !== null && gone > 1) && !w.foes.length && !w.beats["boiler-cocks"]!.queue.length) w.flags.add("fire-out");
}

// ---------- The rooms to let ----------

/** At which metre of the way a bell of the board rings: always that of the door which he is about to pass. */
export const bellAt = (i: number): number => S.board + 14 + NUMBERED[i]!.z + 15;
export const handleAt = (i: number): number => S.handles + HANDLES[i]!.z - 31;
function bells(w: World, one: NightOne): void {
  if (one.rang < NUMBERED.length && w.s > S.board && w.s >= bellAt(one.rang) - 3.5) own(w, "bell-rings", NUMBERED[one.rang++]!, 0.8);
  if (one.turned < HANDLES.length && w.s > S.handles && w.s >= handleAt(one.turned) - 0.4) own(w, "handle-turns", HANDLES[one.turned++]!, 0.6);
}

/** The place before a door that its leaf sweeps as it slams. */
const sweeps = (i: number): { x: number; y: number; z: number; hw: number; hd: number; turn: number } => {
  const { x, y, z, heading } = SLAMS[i]!;
  return { x: x + (Math.sin(heading) * SLAM.deep) / 2, y, z: z + (Math.cos(heading) * SLAM.deep) / 2, hw: SLAM.hw, hd: SLAM.deep / 2, turn: heading };
};
/** On the inhale all doors are pulled open; as it is let go three of them slam, one after another round the landing. */
function doors(w: World, one: NightOne, t: number, dt: number): void {
  const on = isOn(w, "let-in");
  const wide = on && (t < BREATH.inhale + BREATH.hold) ? smooth(0.4, 3, t) : 0;
  one.doors = one.doors.map((was, i) => (one.slams.some(({ door }) => door === i) && wide === 0 ? 0 : was + clamp(wide - was, -dt * 1.3, dt * 2)));
  if (!on) return void (one.slams = []);
  // The eighth opens with the others.
  if (passes(t - dt, dt, 0.4)) for (const foe of w.foes) if (foe.who === "doorway" && foe.beat === "let-in") letIn(foe);
  if (passes(t - dt, dt, BREATH.inhale + BREATH.hold - SLAM.warns)) {
    const round = Math.floor(w.dream / BREATH.every);
    one.slams = [0, 1, 2].map((k) => {
      const door = (round * 3 + k * 2) % SLAMS.length;
      const { x, y, z, ...more } = sweeps(door);
      return { door, zone: layZone(w, null, { x, y, z }, { kind: "house-slam", ...more, warn: SLAM.warns, lasts: 0.2, damage: SLAM.damage, push: SLAM.push, tall: 2.2 }) };
    });
  }
  if (!passes(t - dt, dt, BREATH.inhale + BREATH.hold)) return;
  // Once nobody else is left the house slams the eighth as hard as the others, and it does not stand that for long.
  const eighth = w.foes.find((foe) => foe.who === "doorway" && foe.beat === "let-in");
  if (eighth && !isAloft(eighth) && w.foes.length === 1 && !w.beats["let-in"]!.queue.length) {
    own(w, "door-slams", eighth, 0.9);
    deal(w, eighth, "ram", { points: SLAM.eighth, way: [Math.sin(eighth.heading), 0, Math.cos(eighth.heading)], push: 0 });
  }
  for (const { door, zone } of one.slams) {
    const { heading } = SLAMS[door]!;
    own(w, "door-slams", SLAMS[door]!, 0.9);
    for (const foe of [...w.foes]) if (!isAloft(foe) && inZone(zone, foe, 0.3)) deal(w, foe, "ram", { points: SLAM.them, way: [Math.sin(heading), 0, Math.cos(heading)], push: 1.6, breaks: true });
  }
}

/** The fire gate glows until the fire behind it is out, and burns whoever leans on it. */
function gate(w: World, one: NightOne, dt: number): void {
  if (isOn(w, "table-for-one")) one.heat = Math.max(0, one.heat - dt / COOLS);
  const { x, z, hw } = GATES["fire-gate"];
  if (one.heat > 0.4 && Math.abs(w.hero.y - Y.paper) < 1 && Math.abs(w.hero.x - x) < hw && Math.abs(w.hero.z - z) < 0.7) hurt(w, 6, { x: w.hero.x, z }, 4);
}

// ---------- Whoever has lost him ----------

/**
 * What has not seen him for `after` seconds comes up again near him; if its beat is over, it is gone.
 * With a shut gate before him it is `shut` seconds: the general rule for the lost (9 s) may put it behind that gate, again and again.
 */
const STRAYS = { looks: 0.25, after: 11, shut: 4, far: 27 } as const;
export function strays(w: World, list: Map<number, number>): void {
  if (Math.floor(w.time / STRAYS.looks) === Math.floor((w.time - STEP) / STRAYS.looks)) return;
  for (const foe of [...w.foes]) {
    const eye: [number, number, number] = [foe.x, foe.y + 1.2, foe.z];
    const lost = foe.mood === "chase" && !kindOf(foe).boss && !isAloft(foe) && (!waits(foe) || alongPath(w.level, foe, w.s, 60) < w.s - 10) && (flatGap(foe, w.hero) > STRAYS.far || !isClear(w, eye, [w.hero.x, w.hero.y + 1.4, w.hero.z]));
    const for_ = lost ? (list.get(foe.id) ?? 0) + STRAYS.looks : 0;
    list.set(foe.id, for_);
    if (for_ < (for_ >= STRAYS.shut && isShut(w) ? STRAYS.shut : STRAYS.after)) continue;
    list.set(foe.id, 0);
    if (w.beats[foe.beat] && isDone(w, foe.beat)) w.foes = w.foes.filter((other) => other !== foe);
    else comesAgain(w, foe);
  }
}

/** Whoever hangs, hides or stands in a row waits for him to come, until he has gone past. */
const waits = ({ who, own: has }: Foe): boolean => who === "queuer" || Boolean((has as { hides?: boolean } | undefined)?.hides) || Boolean((has as { hangs?: boolean } | undefined)?.hangs);
/** A gate stands shut in the next five metres of the way. */
function isShut(w: World): boolean {
  const eye = (s: number): [number, number, number] => {
    const { x, y, z } = pathAt(w.level, s);
    return [x, y + 1.2, z];
  };
  return [0, 1, 2, 3, 4].some((k) => !isClear(w, eye(w.s + k), eye(w.s + k + 1)));
}
function comesAgain(w: World, foe: Foe): void {
  // Before him; or behind, where a gate is shut between them.
  const { heading: _, ...on } = pathAt(w.level, w.s + (isShut(w) ? -5 : 5));
  if (kindOf(foe).tune.flies) on.y += 1.2;
  const has = foe.own as { hides?: boolean; hangs?: boolean } | undefined;
  if (has && "hides" in has) has.hides = false;
  if (has && "hangs" in has) has.hangs = false;
  Object.assign(foe, { ...on, was: { ...on }, home: { ...on }, vy: 0, lost: 0 });
  foe.on = footing(w, foe, 1)?.floor ?? null;
  moodOf(foe, "rise");
  tell(w, "rise", foe);
}

// ---------- How the machine goes about it ----------

export function pilot(w: World, one: NightOne, draft: Orders): Orders | null {
  const { hero } = w;
  const t = breathOf(w);
  if (isOn(w, "swinging-bale") && hero.on?.tag === "beam" && hero.x < BALE.x - 2.1) {
    // A person looks where it swings, and runs once it is past.
    for (let ahead = 0; ahead < 1.3; ahead += 0.1) if (Math.abs(baleAt((t + ahead) % BREATH.every) - BALE.z) < 3) return hero.x > BEAMS.from + 0.9 ? stands(draft) : draft;
  }
  if (isPressed(w)) return null;
  // Nobody leans on a gate that glows.
  if (one.heat > 0.35 && w.s > S.table && hero.z < GATES["fire-gate"].z + 2.2 && Math.abs(hero.x - GATES["fire-gate"].x) < 5) return stands(draft);
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  if (isOn(w, "counterweight") && w.foes.length < 2) {
    const i = one.ropes.findIndex(({ gone }) => gone === null);
    if (i >= 0) {
      const at = ROPES[i]!;
      if (flatGap(at, hero) > 8 || !isClear(w, breast, [at.x, at.y, at.z])) return walks(w, draft, { x: 24.5, z: clamp(at.z, 0, 12) });
      const orders = stands(aimed(w, draft, at));
      return { ...orders, fire: orders.fire && one.ropes[i]!.bolt !== null };
    }
  }
  if (isOn(w, "the-mangle") && !w.foes.length && hero.x > MANGLE.x1 + 0.3 && hero.x < MANGLE.x1 + 2 && t < BREATH.inhale) return stands(draft);
  // Whoever has fled into the rooms to let, with cocks still shut behind him, goes back for them.
  if (isOn(w, "boiler-cocks") && w.s > S.hats + 8 && !w.foes.length) return walks(w, draft, pathAt(w.level, w.s - 1.4));
  if (isOn(w, "boiler-cocks") && hero.z < 2.4 && w.foes.length < 3) {
    const i = COCKS.findIndex((_, k) => one.cocks[k]!.bolt !== null);
    if (i >= 0) {
      // Whoever has run out by the east door comes back through it, not through the wall.
      if (hero.x > 13.4) return walks(w, draft, { x: Math.abs(hero.z + 22) > 1.2 ? 16 : 11, z: -22 });
      const { at, heading } = COCKS[i]!;
      // Round the copper, the shorter way, until it stands before the cock; and never with its back to the brick.
      const mine = Math.atan2(hero.x - COPPER.x, hero.z - COPPER.z);
      const off = Math.atan2(Math.sin(heading - mine), Math.cos(heading - mine));
      const turn = clamp(off, -0.6, 0.6);
      const orders = walks(w, draft, { x: COPPER.x + Math.sin(mine + turn) * (COPPER.r + 3), z: COPPER.z + Math.cos(mine + turn) * (COPPER.r + 3) });
      return Math.abs(off) < 0.7 && flatGap(at, hero) > 1.4 ? aimed(w, orders, at) : orders;
    }
  }
  return null;
}
