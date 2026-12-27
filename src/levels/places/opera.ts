import { kindOf } from "../bars";
import { type BossOwn, press } from "../boss";
import { FOES } from "../foes";
import { deal } from "../blows";
import { meeting } from "../meets/opera";
import { clamp, flatGap, type Gift, inZone, layZone, type Level, passes, smooth, type World } from "../world";
import { type Above, openAbove, playAbove } from "./opera-above-play";
import { type Below, openBelow, playBelow } from "./opera-below-play";
import { type Beyond, openBeyond, playBeyond } from "./opera-beyond-play";
import {
  CHAMBER, CROWN, DANCE, DEG, FLOORS, FORESTS, GATES, HOUSE, HUNG, LEAPS, LIFT, MOUTHS, MOVERS, OFF, PATH, PIT, RIDES, round, S, SACKS, STAGE, TERRACES, THUNDER, TROUGHS, VEILS, WALLS, WEIGHTS, WHEEL,
} from "./opera-plan";
import { type Goals, goals, GROANS, playGoals } from "./opera-goals";
import { goesFor } from "./opera-pilot";
import { beats, PARTS, STANDS } from "./opera-programme";
import { ballAt, sackAt } from "./opera-thunder";
import { fallOf, hangOver, isDone, isOn, type Knot, type Opera, say, strikeAll, tie, watch, type Weight } from "./opera-tools";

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
  hung: Knot[];
  /** How far he is with what ends a number: see `opera-goals.ts`. */
  goals: Goals;
  /** What the last stage does: see `Finale`. */
  finale: Finale;
  /** What the three detours do: see `opera-below-play.ts` and its neighbours. */
  below: Below;
  beyond: Beyond;
  above: Above;
  /** When a sack or a ball last struck a nightmare, by its number. */
  struck: Map<number, number>;
}
export interface Finale {
  /** Seconds since she could be met; null before. */
  set: number | null;
  /** Of each counterweight: the bolt of its lit knot, or null; and the seconds since it was let go. */
  weights: Weight[];
  /** Seconds since the curtain began to fall, and for which the lift has been going down. */
  curtain: number | null;
  sinks: number;
  /** Seconds until the next ball, how many there have been, and when one last pressed her. */
  ball: number;
  balls: number;
  pressed: number;
}
// ---------- What the house does ----------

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
      if ((zone.kind === "ivory" && kindOf(foe).tune.flies) || foe.mood === "rise" || foe.mood === "held" || !inZone({ ...zone, tall: 3 }, foe)) continue;
      deal(w, foe, "scald", { points: zone.kind === "ivory" ? KEY.points : BREATH.points });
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

const thunders = (w: Opera): boolean => isOn(w, "countertime");
function roll(w: Opera, dt: number): void {
  if (w.s < S.caught || w.s > S.wardrobe) return;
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
      if ((thing.beat === "tempo" && (plays < 5 || (queue.length && w.foes.length && plays < 14))) || (thing.beat === "fortissimo" && (plays < 12 || (queue.length && plays < 30)))) return;
      w.own.hung[i] = { bolt: tie(w, at) };
    } else if ("bolt" in state) watch(w, w.own.hung, i, at, dt);
    else {
      const before = state.fell;
      state.fell += dt;
      if (!passes(before, dt, fallOf(thing.up))) return;
      say(w, "crash", { x: thing.x, y: thing.y, z: thing.z });
      for (const foe of [...w.foes]) {
        if (flatGap(foe, thing) > thing.r + kindOf(foe).tune.radius || Math.abs(foe.y - thing.y) > 2.5 || foe.mood === "rise" || foe.mood === "held") continue;
        deal(w, foe, "mass", { points: thing.points });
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
  hangOver(w, WEIGHTS.map((weight) => ({ ...weight, y: 0 })), finale.weights, she, finale.set > 1.2, dt, ({ presses }) => press(w, she as World<BossOwn>["foes"][number], presses));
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
    w.flags.add("gap");
    say(w, "chandelier", { x: CROWN.x, y: CROWN.y, z: CROWN.z });
  }
}

const GIFTS: Gift[] = [
  { what: "star", x: -12, y: 0, z: 230.5 }, { what: "heart", x: 8, y: 3, z: 272.6 },
  // Behind him as he comes on to the balcony: the royal box.
  { what: "heart", ...round(HOUSE, 26.5, 159, 6) }, { what: "heart", x: -65.6, y: 3, z: 319.6 },
  { what: "star", x: -64.4, y: 3, z: 278 },
  { what: "heart", x: -56 + Math.sin(3.6) * 8.8, y: -1.4, z: 248.5 + Math.cos(3.6) * 8.8 }, { what: "star", x: -12.6, y: -9, z: 253.2 },
  { what: "heart", x: 5.6, y: -9, z: 314.4 }, { what: "heart", ...round(HOUSE, 20.6, 186, -2.2) }, { what: "star", ...round(HOUSE, 20.6, 212, -2.2) },
  { what: "star", ...round(HOUSE, 29.4, 241, 6) },
  { what: "heart", x: -35.4, y: 6, z: 349.6 }, { what: "star", x: -19.4, y: -5, z: 383.6 },
  { what: "heart", x: 0, y: 0, z: 391.6 },
  { what: "heart", x: 1.4, y: 0, z: 427 }, { what: "heart", x: -10.6, y: 0, z: 455 },
  { what: "star", x: -57, y: 0, z: 409 }, { what: "heart", x: -44.2, y: 0, z: 399 },
  { what: "heart", x: -15.6, y: 0, z: 368.6 }, { what: "star", x: -8, y: 0, z: 387 }, { what: "heart", x: 1.4, y: 9, z: 382 },
  { what: "heart", ...round(DANCE, 14.4, 100, 9) }, { what: "heart", ...round(DANCE, 19.5, 82, 0) },
  { what: "star", x: 25.6, y: 0, z: 394 }, { what: "heart", x: 40.2, y: 2.5, z: 382 }, { what: "heart", x: 40.4, y: 5, z: 343 },
  { what: "heart", x: 27, y: 17, z: 322.4 }, { what: "star", ...round(HOUSE, 24.8, 168, 17) }, { what: "heart", ...round(HOUSE, 24.6, 250, 17) }, { what: "heart", x: -22.4, y: 17, z: 331 },
  { what: "heart", x: 27.4, y: 0, z: 324.2 }, { what: "heart", x: 16, y: 0, z: 324.4 }, { what: "heart", x: -11, y: 0, z: 347 }, { what: "star", x: 11, y: 0, z: 347 },
  // On the lift once it has come down: until then nobody can see or take them.
  { what: "heart", x: -1.6, y: PIT.foot, z: 340.6 }, { what: "star", x: 1.6, y: PIT.foot, z: 340.6 },
];
const LAST_GIFTS = [GIFTS.length - 2, GIFTS.length - 1];

/** The later the hour, the shorter its players rest between two attacks, and the more they stand: his own weapons have grown as well. */
export const HOUR = { rests: [0.2, 1.8], stands: [0.94, 0.76], singer: 0.75 } as const;
function hurry(w: Opera, dt: number): void {
  const late = w.part / (PARTS.length - 1);
  const between = ([from, to]: readonly [number, number]): number => from + (to - from) * late;
  for (const foe of w.foes) {
    if (kindOf(foe).boss) {
      foe.guard ??= HOUR.singer;
      continue;
    }
    foe.guard ??= between(HOUR.stands);
    if (foe.mood === "rest") foe.t += dt * between(HOUR.rests);
  }
}
/** Nobody plays from behind the curtain of his own number: whoever was pushed through it comes back. */
function holdBack(w: Opera): void {
  for (const { id, x, y, z, hw, turn } of GATES) {
    if (w.off.has(id)) continue;
    const [nx, nz] = [Math.sin(turn), Math.cos(turn)];
    const out = (one: { x: number; z: number }): number => (one.x - x) * nx + (one.z - z) * nz;
    const his = Math.sign(out(w.hero)) || 1;
    for (const foe of w.foes) {
      const far = out(foe) * his;
      if (far > 0 || far < -4 || Math.abs(foe.y - y) > 4 || Math.abs((foe.x - x) * nz - (foe.z - z) * nx) > hw + 0.6) continue;
      foe.x += nx * his * (0.9 - far);
      foe.z += nz * his * (0.9 - far);
    }
  }
}

export const opera: Level<House> = {
  name: "opera", title: "The Hushed Opera",
  about: "Once around a silent stage: up the horseshoe stair, down through the machinery, over a floor that turns and past the breathing organ, to face Silent Scream.",
  parts: PARTS,
  floors: FLOORS, walls: WALLS, movers: MOVERS, off: OFF, beats, meeting, path: PATH, leaps: LEAPS,
  gifts: GIFTS,
  rides: RIDES,
  pilot: goesFor,
  rules: {
    create(w) {
      const down = isDone(w, "crossbeat");
      if (down) w.movers.lift!.now.y = LIFT.foot;
      for (const i of LAST_GIFTS) w.taken.add(i);
      return {
        goals: goals(),
        finale: { set: null, weights: WEIGHTS.map(() => ({ bolt: null, fell: null })), curtain: null, sinks: 0, ball: 5, balls: 0, pressed: 99 },
        wait: 2, count: 0, lift: down ? LIFT.seconds : null, chandelier: isDone(w, "gap") ? 99 : null, turning: 0, hung: HUNG.map(({ beat }) => (isDone(w, beat) ? { fell: 99 } : null)), struck: new Map(),
        below: openBelow(w), beyond: openBeyond(w), above: openAbove(w),
      };
    },
    step(w, dt) {
      if (!isDone(w, "wings")) clearEntrances(w);
      moveHouse(w, dt);
      hurry(w, dt);
      holdBack(w);
      strikeFoes(w, dt);
      playHouse(w, dt);
      roll(w, dt);
      hang(w, dt);
      playBelow(w, dt);
      playBeyond(w, dt);
      playAbove(w, dt);
      playGoals(w, dt);
      setStage(w, dt);
      dropCurtain(w, dt);
      playPit(w, dt);
    },
  },
};
