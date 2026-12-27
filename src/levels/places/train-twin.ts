import { clamp, type Floor, hurt, layZone, moodOf, type Spot, type Wall } from "../world";
import { across, amber, batter, batterIn, door, DOORWAY, floor, goneFor, own, roof, RUN, running, sideDoor, sides, type Slide, type Train, wall } from "./train-kit";
import { BUNKS, COFFINS, CORD, MAIL, MASTS, REAR, TWIN, VENTILATORS } from "./train-line";
import { CEILING, HALF, ROOF, VAN_DOOR } from "./train-plan";

/** The rear half of the dark train: his own carriages once more, backwards and without a lamp. */

const X = TWIN.x;
const is = { id: "rear" } as const;
const { roof: ROOFS, stairs, mail, sleeper, mourning } = REAR;
/** One side wall, whole. */
const side = (x: number, [z0, z1]: readonly [number, number]): Wall => wall(x, (z0 + z1) / 2, 0.1, (z1 - z0) / 2, CEILING, is);
const [RIGHT, LEFT] = [X - HALF - 0.1, X + HALF + 0.1];

export const TWIN_FLOORS: readonly Floor[] = [
  floor(X, ...ROOFS, HALF, { ...is, y: ROOF, tag: "roof" }), floor(X, ...stairs, 1.5, { ...is, rise: ROOF, tag: "stairs" }), floor(X, ...mail, HALF, { ...is, tag: "mail" }),
  floor(X, sleeper[1], mail[0], DOORWAY, { ...is, tag: "gangway" }), floor(X, ...sleeper, HALF, { ...is, tag: "sleeper" }), floor(X, mourning[1], sleeper[0], DOORWAY, { ...is, tag: "gangway" }), floor(X, ...mourning, HALF, { ...is, tag: "mourning" }),
];
export const TWIN_WALLS: readonly Wall[] = [
  ...VENTILATORS.at.map(([x, z]): Wall => ({ shape: "post", x, z, r: VENTILATORS.r, low: ROOF, high: ROOF + VENTILATORS.high, ...is, tag: "ventilator" })),
  // The mail car: a rack down its middle, both side doors open, a cage for parcels in the corner.
  ...sideDoor(RIGHT, mail, MAIL.doors, is), ...sideDoor(LEFT, mail, MAIL.doors, is), roof(mail, is, X), ...across(mail[1], is, X), ...across(mail[0], is, X), door("dark door", mail[1], {}, X), door("mail door", mail[0], {}, X),
  wall(X, (MAIL.rack.z[0] + MAIL.rack.z[1]) / 2, MAIL.rack.half, (MAIL.rack.z[1] - MAIL.rack.z[0]) / 2, MAIL.rack.high, { ...is, tag: "letters" }),
  wall(MAIL.cage.x, (MAIL.cage.z[0] + MAIL.cage.z[1]) / 2, 0.05, (MAIL.cage.z[1] - MAIL.cage.z[0]) / 2, MAIL.cage.high, { ...is, see: true, tag: "cage" }), wall((MAIL.cage.x - 16) / 2, MAIL.cage.z[1], (16 + MAIL.cage.x) / 2, 0.05, MAIL.cage.high, { ...is, see: true, tag: "cage" }),
  ...MAIL.sacks.map(([x, z]): Wall => ({ shape: "post", x, z, r: 0.55, low: 0, high: 0.9, ...is, tag: "sacks" })),
  // The night sleeper: beds, and berths behind curtains.
  ...sides(sleeper, is, X), ...across(sleeper[0], is, X), ...across(sleeper[1], is, X), door("sleeper door", sleeper[0], {}, X),
  ...[-1, 1].flatMap((s) => [
    ...BUNKS.blocks.map((z) => wall(X + s * ((HALF + BUNKS.from) / 2), z, (HALF - BUNKS.from) / 2, BUNKS.hd, BUNKS.high, { ...is, tag: "bunk" })),
    ...BUNKS.berths.map((z, i) => wall(X + s * BUNKS.from, z, 0.04, BUNKS.half, BUNKS.high, { id: `curtain ${s < 0 ? i : i + 4}`, tag: "curtain" })),
  ]),
  // The mourning van, and the door across from the one he came in by.
  side(RIGHT, mourning), ...sideDoor(LEFT, mourning, VAN_DOOR, is), roof(mourning, is, X), ...across(mourning[1], is, X), wall(X, mourning[0], HALF, 0.1, CEILING, is),
  ...COFFINS.rows.map((_, i) => wall(0, 0, COFFINS.hw, COFFINS.hd, COFFINS.high, { ...is, mover: `coffin ${i}`, tag: "coffin" })),
];
export const CURTAINS = BUNKS.berths.length * 2;
export const curtainAt = (i: number): Spot => ({ x: X + (i < 4 ? -1 : 1) * BUNKS.from, y: 0, z: BUNKS.berths[i % 4]! });
export const coffinAt = (i: number, way: 1 | -1): Spot => ({ x: X + (i % 2 ? -way : way) * COFFINS.out, y: 0, z: COFFINS.rows[i]! });

/** Seconds until a mast stands between the trains at `z`. */
export const mastAt = (w: Train, z: number): number => {
  const past = (((w.own.rolled + z) % MASTS.every) + MASTS.every) % MASTS.every;
  return (MASTS.every - past) / Math.max(1, w.own.speed);
};
/** The leaps from train to train: only while no mast is near, which a gold lamp shows. */
export function crossings(w: Train): void {
  const { own: o } = w;
  const ways = [
    { id: "over", z: 100, may: (running(w, "robbed") ?? 0) > RUN.robbed.may },
    { id: "back", z: VAN_DOOR.z, may: running(w, "samedoor") !== null },
    { id: "fire", z: 186, may: (running(w, "firetrain") ?? 0) > RUN.robbed.comes },
  ];
  const now = ways.find(({ may }) => may);
  o.mast = mastAt(w, now?.z ?? w.hero.z);
  for (const { id, z, may } of ways) {
    const gold = may && mastAt(w, z) > MASTS.clear;
    if (gold && w.off.has(id)) own(w, "lined up", { x: 0, y: w.hero.y, z });
    if (gold) w.off.delete(id);
    else w.off.add(id);
  }
}

/** The hook of the line reaches in at one door and out at the other. */
export function mailHook(w: Train): void {
  const t = running(w, "mailhook");
  const { hook, doors } = MAIL;
  if (t === null) return;
  const { own: o } = w;
  const was = o.hook;
  o.hook = t < hook.first ? 0 : ((t - hook.first) % hook.every) + 1e-6;
  if (o.hook > 0 && (was === 0 || o.hook < was)) {
    layZone(w, null, { x: X, y: 0, z: doors.z }, { kind: "hook", warn: hook.warns, lasts: hook.lasts, damage: hook.damage, hw: HALF, hd: hook.half, tall: 2, push: 5 });
    own(w, "signal", { x: X - 3, y: 2, z: doors.z });
  }
  if (was < hook.warns && o.hook >= hook.warns && was > 0) {
    own(w, "hook", { x: X, y: 1.5, z: doors.z });
    batterIn(w, { x: X, z: doors.z, hw: HALF, hd: hook.half, low: 0, high: 2.4 }, hook.hits, [1, 0, 0]);
  }
}

/** All curtains swing with the train, and show for a moment who lies behind them; and each as he comes near it. */
export function curtains(w: Train, dt: number): void {
  const { own: o, hero } = w;
  if (w.off.has("rear")) return;
  const { first, every, lasts, near } = BUNKS.swings;
  const t = running(w, "curtains");
  const swings = t !== null && t > first && (t - first) % every < lasts;
  if (swings && t - dt <= first) own(w, "curtains", { x: X, y: 1.5, z: 44 }, 1.3);
  for (let i = 0; i < CURTAINS; i++) {
    const at = curtainAt(i);
    const close = Math.hypot(hero.x - at.x, hero.z - at.z) < near && hero.y < 1;
    // Whoever has come out of a berth, or is on his way out, holds his curtain open.
    const held = w.foes.some((foe) => foe.mood !== "rise" && Math.abs(foe.z - at.z) < BUNKS.half + 0.3 && Math.abs(foe.x - at.x) < 0.9);
    o.curtains[i] = clamp(o.curtains[i]! + (swings || close || held ? dt / 0.25 : -dt / 0.5), 0, 1);
    if (o.curtains[i]! > 0.5) w.off.add(`curtain ${i}`);
    else w.off.delete(`curtain ${i}`);
  }
}

/** Three handles on a cord. Each brakes the train: whoever stands is thrown forward. */
export function cord(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const on = running(w, "cord") !== null;
  CORD.at.forEach(([x, z], i) => {
    const name = `cord ${i}`;
    if (!amber(w, name, on && goneFor(w, name) > CORD.back && !(o.ambers[name]?.bolt === null && o.brake !== null) ? { x, y: CORD.y, z } : null, dt)) return;
    o.brake = 0;
    own(w, "brakes", { x, y: CORD.y, z }, 1.6);
    if (hero.on && hero.dodging === null && !hero.diving) {
      hero.kz = CORD.throws;
      hero.shaken = Math.max(hero.shaken, 0.6);
    }
    for (const foe of w.foes.filter(({ beat }) => beat === "cord")) {
      batter(w, foe, CORD.hits, [0, 0, 1]);
      if (!w.foes.includes(foe)) continue;
      foe.kz = CORD.throws * 1.3;
      if (foe.mood !== "rise") moodOf(foe, "stagger");
    }
  });
  if (o.brake === null) return;
  o.brake += dt;
  o.speed = Math.max(CORD.slows, o.speed - 30 * dt);
  if (o.brake > 1.3) o.brake = null;
}

/** Rows that slide across, by turns to one side and to the other. The answer is how far they are, 0 to 1, or null while they rest. */
export function slides(row: Slide, dt: number, { warns, slides: lasts, every }: { warns: number; slides: number; every: number }, begins: () => void, ends: () => void): number | null {
  const was = row.t;
  row.t += dt;
  if (was < 0 && row.t >= 0) begins();
  if (row.t < warns) return null;
  if (was < warns) row.hit = [];
  const k = clamp((row.t - warns) / lasts, 0, 1);
  if (k >= 1 && was < warns + lasts) {
    row.side = row.side === 1 ? -1 : 1;
    ends();
  }
  if (row.t >= every) row.t = -dt;
  return was < warns + lasts ? k : null;
}
export function coffins(w: Train, dt: number): void {
  const { coffins: row } = w.own;
  const to = -row.side as 1 | -1;
  const place = (way: 1 | -1): void => COFFINS.rows.forEach((_, i) => void Object.assign(w.movers[`coffin ${i}`]!.now, coffinAt(i, way)));
  if (running(w, "mourning") === null) {
    if (row.t > 0) {
      row.t = -COFFINS.first;
      place(row.side);
    }
    return;
  }
  const k = slides(row, dt, COFFINS, () => {
    own(w, "curve", { x: X, y: 0, z: w.hero.z });
    COFFINS.rows.forEach((z) => layZone(w, null, { x: X, y: 0, z }, { kind: "slide", warn: COFFINS.warns, lasts: COFFINS.slides, damage: 0, hw: COFFINS.out + COFFINS.hw, hd: COFFINS.hd }));
  }, () => own(w, "tables stop", { x: X, y: 0, z: w.hero.z }, 0.6));
  if (k === null) return;
  const smoothly = k * k * (3 - 2 * k);
  COFFINS.rows.forEach((z, i) => {
    const [from, end] = [coffinAt(i, -to as 1 | -1), coffinAt(i, to)];
    const x = from.x + (end.x - from.x) * smoothly;
    const way = Math.sign(end.x - from.x);
    Object.assign(w.movers[`coffin ${i}`]!.now, { x, z });
    if (k > 0.94) return;
    pushedBy(w, row, { x, z, hw: COFFINS.hw, hd: COFFINS.hd, low: 0, high: COFFINS.high }, way, COFFINS.damage, COFFINS.hits);
  });
}
/** What slides hits him once in a swing, and each nightmare once. -1 stands for him. */
export function pushedBy(w: Train, row: Slide, box: { x: number; z: number; hw: number; hd: number; low: number; high: number }, way: number, damage: number, hits: number): void {
  const { hero } = w;
  if (!row.hit.includes(-1) && hero.y < box.high && hero.y + 1.7 > box.low && Math.abs(hero.x - box.x) < box.hw + 0.38 && Math.abs(hero.z - box.z) < box.hd + 0.3 && hurt(w, damage, { x: box.x, y: hero.y + 0.8, z: box.z })) {
    row.hit.push(-1);
    hero.kx = way * 5;
    own(w, "crushed", hero);
  }
  const before = row.hit.length;
  batterIn(w, { ...box, hw: box.hw + 0.1 }, hits, [way, 0, 0], row.hit);
  if (row.hit.length > before) own(w, "crushed", { x: box.x, y: box.low, z: box.z }, 1.2);
}
