import * as THREE from "three";
import { HERO, type V3 } from "../../../src/arena/banisher";
import { SPELLS, UPGRADED_SPELLS } from "../../../src/arena/cards";
import { kindOf } from "../../../src/levels/bars";
import type { CardHappening } from "../../../src/levels/new-cards";
import { type Crane } from "../../../src/levels/third-cards-state";
import { castRay } from "../../../src/levels/ground";
import type { Foe, Spot, World } from "../../../src/levels/world";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import type { MoverHandle } from "../../arena/vfx/pool";
import type { Kit, Scene } from "../things";
import type { GoldenDouble } from "./doubles";
import { anyway, burstsGold, type CardLight, lot, spread } from "./light";
import { alarmClock, clockHand, craneBody, craneWing, CUP, cup, dancer, diamondKite, dragonHead, dragonRound, KITE_KNOT, musicBox, STAGE, wishStar } from "./third-models";

/** What one sees of the third cards. All that happens is in the rules (`src/levels/third-cards.ts`); as with the others, their light is `three.quarks`. */

const GOLD = hex("#ffc64d");
const PALE = hex("#ffedb0");
const ROSE = hex("#ffb09a");
const TEAL = hex("#62d6d2");
const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const pops = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
const lerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

export interface ThirdShown {
  show(scene: Scene, palm: V3): void;
  happen(event: CardHappening, w: World, palm: V3): boolean;
}

export function createThird(kit: Kit, light: CardLight, doubles: readonly GoldenDouble[]): ThirdShown {
  const { quick } = kit;
  const [milk, honey] = [kit.thing(cup(false)), kit.thing(cup(true))];
  const [body, left, right] = [kit.thing(craneBody(), 10), kit.thing(craneWing(1), 10), kit.thing(craneWing(-1), 10)];
  const [gilt, giltLeft, giltRight] = [kit.thing(craneBody(true), 5), kit.thing(craneWing(1, true), 5), kit.thing(craneWing(-1, true), 5)];
  const [kite, dragon, round] = [kit.thing(diamondKite()), kit.thing(dragonHead()), kit.thing(dragonRound(), 9)];
  const [clock, hour, minute] = [kit.thing(alarmClock()), kit.thing(clockHand(0.3)), kit.thing(clockHand(0.47))];
  const [box, alone, pair] = [kit.thing(musicBox()), kit.thing(dancer(false)), kit.thing(dancer(true))];
  const star = kit.thing(wishStar(), 3);
  const things = [milk, honey, body, left, right, gilt, giltLeft, giltRight, kite, dragon, round, clock, hour, minute, box, alone, pair, star];
  const [place, part, size, turn, lean] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, "YXZ")];
  const set = (at: V3, yaw: number, pitch: number, roll: number, grown: number): THREE.Matrix4 =>
    place.compose(new THREE.Vector3(...at), turn.setFromEuler(lean.set(pitch, yaw, roll)), size.set(grown, grown, grown));
  /** What each crane did in the last picture, to see it fold up. */
  let flock: Crane["does"][] = [];
  /** The kite after it has let go, or that only struck a boss: from where to where, and for how long. */
  let loose: { at: V3; t: number; grown: number; awake: boolean } | null = null;
  let swoop: { from: V3; to: V3; t: number; awake: boolean } | null = null;
  const falling = new Map<number, MoverHandle>();
  /** The tune of the music box that stands: how long it has played, of how long, and how to break it off. */
  let tune: { t: number; lasts: number; stop: (() => void) | undefined } | null = null;
  let ghosts = false;
  /** How high the clock can hang where he has just been. */
  let under = 9;
  /** Where stars have struck: the floor keeps their mark for a moment. */
  let marks: { at: Spot; radius: number; t: number; seed: number }[] = [];

  const foeAt = (foe: Foe, k: number): V3 => [mix(foe.was.x, foe.x, k), mix(foe.was.y, foe.y, k), mix(foe.was.z, foe.z, k)];
  /** Broken strokes on the floor that go slowly round, and show how far something reaches. */
  const rim = (at: Spot, r: number, clockwise: number, color: Rgb, much = 1): void => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + clockwise;
      quick.hoop([at.x, at.y + 0.05, at.z], r - 0.06 * (i % 2), 0.075 * much, i % 2 ? PALE : color, 0.85, 3, a, a + 0.5 * much);
    }
  };

  /** Strokes that run out along the floor as far as a blow has reached. */
  const sweeps = ({ x, y, z }: Spot, radius: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      const [a, fast] = [(i / count) * TAU + spread(0.07), radius * (2 + Math.random() * 0.8)];
      (i % 5 ? light.stroke : light.splash).add([x + Math.sin(a) * 0.4, y + 0.1 + Math.random() * 0.15, z + Math.cos(a) * 0.4], [Math.sin(a) * fast, 0, Math.cos(a) * fast], 0.42, 0.24 + Math.random() * 0.18);
    }
  };
  /** The string: taut, with only a little belly. */
  const string = (a: V3, b: V3, time: number): void => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const at = (u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u) - Math.sin(Math.PI * u) * long * 0.035 + Math.sin(time * 14 + u * 12) * 0.012, mix(a[2], b[2], u)];
    for (let i = 0; i < 12; i++) quick.beam(at(i / 12), at((i + 1) / 12), 0.03, i % 4 ? GOLD : PALE, 1.25);
  };

  // ---------- Five More Minutes ----------

  const showMinutes = ({ w, eye, dt, clock: time }: Scene): void => {
    const { minutes } = w;
    const stays = 1.7;
    if (!minutes || minutes.t > stays) {
      if (ghosts) for (const one of doubles) one.hide();
      ghosts = false;
      return;
    }
    const { t, path, upgraded } = minutes;
    // The clock hangs over the place he has left, and its hands race backwards.
    if (t < 0.05) under = castRay(w, [minutes.x, minutes.y + 1.6, minutes.z], [0, 1, 0], 3).far + 1.6;
    const large = Math.max(0.55, Math.min(1.15, (under - 1.8) / 1.7));
    const grown = pops(Math.min(1, t / 0.22)) * smooth(stays, stays - 0.3, t) * large;
    const at: V3 = [minutes.x, minutes.y + Math.min(2.75, under - 0.85 * large) + 0.05 * Math.sin(time * 3), minutes.z];
    // Another Hour leaves a blow behind: the floor shows how far it went.
    if (upgraded && t < 0.9) rim(minutes, UPGRADED_SPELLS.minutes.radius * smooth(0, 0.18, t), time, GOLD, 1.3 * smooth(0.9, 0.5, t));
    const yaw = Math.atan2(eye[0] - at[0], eye[2] - at[2]);
    const rings = t < 0.9 ? Math.sin(time * 70) * 0.05 : 0;
    if (grown > 0.02) {
      clock.put(set(at, yaw, 0.12, rings, grown));
      const back = 9 * smooth(0, 1.1, t) * 1.6;
      for (const [hand, much] of [[hour, 0.35], [minute, 1]] as const) {
        const m = set(at, yaw, 0.12, rings, grown).clone();
        hand.put(m.multiply(part.makeRotationZ(0.7 + back * much)));
      }
      // Strokes that whirl round it the wrong way.
      for (let n = lot(upgraded ? 230 : 170, dt); n > 0; n--) {
        const [a, r] = [Math.random() * TAU, (0.95 + Math.random() * 0.75) * grown];
        const [c, s] = [Math.cos(yaw), -Math.sin(yaw)];
        const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
        const fast = 3.4;
        light.ribbon.add([at[0] + x * c, at[1] + y, at[2] + x * s], [-Math.sin(a) * fast * c, Math.cos(a) * fast, -Math.sin(a) * fast * s], 0.3, 0.13 + Math.random() * 0.1, 0, 0.9 * smooth(stays, 0.8, t));
      }
    }
    // Gold runs back along the way he came, and himself in it, twice.
    const run = Math.min(1, t / 0.3);
    for (let n = lot(150 * smooth(1.2, 0.5, t), dt); n > 0; n--) {
      const i = Math.floor(Math.random() * (path.length - 1) * run);
      const [a, b] = [path[i]!, path[Math.min(path.length - 1, i + 1)]!];
      const far = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      light.ribbon.add([a.x + spread(0.4), a.y + 0.15 + Math.random() * 1.5, a.z + spread(0.4)], [((b.x - a.x) / far) * 5, spread(0.3), ((b.z - a.z) / far) * 5], 0.32, 0.14 + Math.random() * 0.12, 0, 0.85);
    }
    ghosts = true;
    doubles.forEach((one, i) => {
      const spot = path[Math.floor((path.length - 1) * (i ? 0.62 : 0.28))]!;
      const next = path[Math.min(path.length - 1, Math.floor((path.length - 1) * (i ? 0.62 : 0.28)) + 1)]!;
      // Only for a moment: they stand where he aims.
      const [from, until] = [0.12 + i * 0.12, 0.42 + i * 0.14];
      const away = Math.min(Math.hypot(spot.x - minutes.x, spot.z - minutes.z), Math.hypot(spot.x - w.hero.x, spot.z - w.hero.z));
      if (t < from || t > until || away < 1.1 || Math.hypot(spot.x - eye[0], spot.z - eye[2]) < 4.2) {
        one.hide();
        return;
      }
      const yawBack = Math.atan2(spot.x - next.x, spot.z - next.z);
      one.show({ ...w.hero, vx: 0, vz: 0, yaw: Number.isFinite(yawBack) ? yawBack : minutes.heading }, spot, dt, time, 0);
      for (let n = lot(110, dt); n > 0; n--) light.dust.add([spot.x + spread(0.4), spot.y + Math.random() * 1.8, spot.z + spread(0.4)], [spread(0.4), 0.5, spread(0.4)], 0.6, 0.18);
    });
  };

  // ---------- Paper Cranes ----------

  const showCranes = ({ w, k, eye, clock: time, dt }: Scene): void => {
    const { cranes } = w;
    if (!cranes) {
      flock = [];
      return;
    }
    const opens = pops(Math.min(1, cranes.t / 0.35));
    cranes.flock.forEach((crane, i) => {
      const { x, y, z, was, does } = crane;
      if (does === "gone") {
        if (flock[i] && flock[i] !== "gone") for (let n = 0; n < 10; n++) light.dust.add([x, y, z], anyway(1.4, 0.4), 0.6 + Math.random() * 0.4, 0.2);
        flock[i] = does;
        return;
      }
      flock[i] = does;
      const at = lerp([was.x, was.y, was.z], [x, y, z], k);
      const [vx, vy, vz] = [x - was.x, y - was.y, z - was.z];
      const [flat, dives] = [Math.hypot(vx, vz), does === "dives"];
      const yaw = flat > 1e-4 ? Math.atan2(vx, vz) : cranes.heading;
      const pitch = -Math.atan2(vy, Math.max(flat, 1e-4)) * (dives ? 1 : 0.4);
      const flap = dives ? 0.75 : Math.sin(time * 9 + i * 2.1) * 0.55 + 0.12;
      // One that passes close to the eye would cover him.
      const near = Math.min(1, 0.35 + 0.65 * smooth(0.8, 3, Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2])));
      const base = set(at, yaw, pitch, dives ? Math.sin(time * 20 + i) * 0.4 : -0.22, 0.8 * opens * near).clone();
      const golden = cranes.upgraded === true && i % 2 === 1;
      (golden ? gilt : body).put(base);
      for (const [wing, s] of golden ? [[giltLeft, 1], [giltRight, -1]] as const : [[left, 1], [right, -1]] as const) wing.put(part.makeRotationZ(flap * s).setPosition(0, 0.04, 0.01).premultiply(base));
      // Gold follows each of them, much of it when it dives.
      const long = Math.hypot(vx, vy, vz) || 1;
      for (let n = lot(dives ? 130 : 26, dt); n > 0; n--) light.ribbon.add([at[0] - (vx / long) * 0.25 + spread(0.05), at[1] + spread(0.05), at[2] - (vz / long) * 0.25 + spread(0.05)], [(vx / long) * 2.4, (vy / long) * 2.4, (vz / long) * 2.4], dives ? 0.26 : 0.5, dives ? 0.17 : 0.09, 0, dives ? 1 : 0.8);
      for (let n = lot(dives ? 30 : 3, dt); n > 0; n--) light.star.add(at, [spread(0.3), spread(0.3), spread(0.3)], 0.4, 0.2 + Math.random() * 0.12, Math.random());
    });
  };

  // ---------- Make a Wish ----------

  /** Where a star is that comes down at `to`, `u` of the way: steeply, from high up and beyond. */
  const falls = (to: Spot, heading: number, u: number, side: number): V3 => {
    const left_ = (1 - u) * 19;
    const [ahead, aside] = [0.85, 0.42 * side];
    return [to.x + (Math.sin(heading) * ahead + Math.cos(heading) * aside) * left_, to.y + 0.5 + left_ * 0.62, to.z + (Math.cos(heading) * ahead - Math.sin(heading) * aside) * left_];
  };
  const comet = (id: number, to: Spot, heading: number, t: number, lasts: number, side: number, large: number, time: number, dt: number, starts = 0): void => {
    const u = starts + (1 - starts) * Math.min(1, t / lasts) ** 1.6;
    if (t <= 0 || t >= lasts) return;
    const [at, before] = [falls(to, heading, u, side), falls(to, heading, Math.max(0, u - 0.05), side)];
    const way: V3 = [at[0] - before[0], at[1] - before[1], at[2] - before[2]];
    const far = Math.hypot(...way) || 1;
    star.put(set(at, heading + Math.PI, 0.2, time * 5, large * (0.75 + 0.25 * u)));
    const tail = falling.get(id);
    if (tail) tail.move(at);
    else falling.set(id, light.tails.acquire(at));
    light.glow.add(at, [0, 0, 0], 0.09, large * 3.2);
    const fast = 11;
    for (let n = lot(large > 0.8 ? 460 : 220, dt); n > 0; n--) {
      const back = Math.random() ** 1.6 * 5.5 * large;
      const wide = 0.42 * large * (1 - back / (7 * large));
      light.stroke.add([at[0] - (way[0] / far) * back + spread(wide), at[1] - (way[1] / far) * back + spread(wide), at[2] - (way[2] / far) * back + spread(wide)], [(way[0] / far) * fast, (way[1] / far) * fast, (way[2] / far) * fast], 0.3, (0.44 - 0.035 * back) * large, 0, 0.95);
    }
    for (let n = lot(60 * large, dt); n > 0; n--) light.star.add([at[0] + spread(0.4), at[1] + spread(0.4), at[2] + spread(0.4)], [-(way[0] / far) * 2 + spread(1.2), 1.5 + spread(1), -(way[2] / far) * 2 + spread(1.2)], 0.7, 0.3 * large, Math.random());
  };
  /** Where the two small stars wait, as a share of their way. */
  const WAITS = 0.3;
  const showMarks = (dt: number): void => {
    marks = marks.filter((one) => (one.t += dt) < 0.95);
    for (const { at, radius, t, seed } of marks) {
      const [grown, thin] = [radius * smooth(0, 0.2, t), smooth(0.95, 0.4, t)];
      quick.hoop([at.x, at.y + 0.06, at.z], grown, 0.13 * thin, PALE, 1.2, 40);
      // Cracks of gold that run out from the middle.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + seed;
        const far = grown * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.3 + seed)));
        const on = (u: number, bend: number): V3 => [at.x + Math.sin(a + bend) * far * u, at.y + 0.055, at.z + Math.cos(a + bend) * far * u];
        const bend = 0.16 * (i % 2 ? 1 : -1);
        quick.beam(on(0.08, 0), on(0.5, bend), 0.13 * thin, GOLD, 1.25);
        quick.beam(on(0.5, bend), on(1, -bend * 0.4), 0.08 * thin, GOLD, 1.1);
      }
    }
  };
  const showWish = ({ w, clock: time, dt }: Scene): void => {
    showMarks(dt);
    const { wish } = w;
    const flies = new Set<number>();
    if (wish) {
      const { falls: lasts, radius } = SPELLS.wish;
      if (!wish.landed) {
        flies.add(0);
        comet(0, wish, wish.heading, wish.t, lasts, 1, wish.upgraded ? 1.95 : 1.45, time, dt);
        // The two that come after it wait in the sky.
        if (wish.upgraded) for (const side of [2, -1]) {
          const at = falls(wish, wish.heading, WAITS, side);
          star.put(set(at, wish.heading + Math.PI, 0.2, time * 2, 0.75 * pops(Math.min(1, (wish.t - 0.25) / 0.3))));
          for (let n = lot(9, dt); n > 0; n--) light.glow.add(at, [0, 0, 0], 0.3, 1.8, 0, 0.6);
        }
        // Where it will come down: a ring that closes, so that everybody can see how long there is.
        const [grown, closes] = [pops(Math.min(1, wish.t / 0.2)), wish.t / lasts];
        rim(wish, radius * grown, time * 0.5, GOLD, 0.8);
        quick.hoop([wish.x, wish.y + 0.06, wish.z], mix(radius, 0.35, closes) * grown, 0.06, PALE, 1.1, 26);
        for (let n = lot(24, dt); n > 0; n--) light.pool.add([wish.x + spread(0.5), wish.y + 0.05, wish.z + spread(0.5)], [0, 0, 0], 0.3, 0.8 + 2.4 * closes);
        for (let n = lot(16, dt); n > 0; n--) light.star.add([wish.x + spread(radius), wish.y + 0.1, wish.z + spread(radius)], [0, 1.4, 0], 0.7, 0.2, Math.random());
      }
      wish.small.forEach((one, i) => {
        const from = one.at - 0.42;
        if (wish.t >= one.at) return;
        if (wish.t < from) {
          star.put(set(falls(one, wish.heading, WAITS, i ? -1 : 2), wish.heading + Math.PI, 0.2, time * 2, 0.75));
          return;
        }
        flies.add(i + 1);
        comet(i + 1, one, wish.heading, wish.t - from, 0.42, i ? -1 : 2, 0.75, time, dt, WAITS);
      });
    }
    for (const [id, tail] of falling) if (!flies.has(id)) {
      tail.release();
      falling.delete(id);
    }
  };

  // ---------- The Kite ----------

  /** The kite at a place, looking down at who holds its string. Its knot is the answer. */
  const flown = (at: V3, to: V3, time: number, grown: number, awake: boolean): V3 => {
    const [dx, dy, dz] = [to[0] - at[0], to[1] - at[1], to[2] - at[2]];
    // The dragon flies past, so that its whole length is seen.
    const yaw = Math.atan2(dx, dz) + Math.sin(time * 1.7) * 0.12 + (awake ? 1.15 : 0);
    const pitch = Math.max(-0.5, Math.min(0.75, -Math.atan2(dy, Math.hypot(dx, dz)) * 0.6));
    const m = set(at, yaw, pitch, Math.sin(time * 2.3) * 0.13, grown);
    if (!awake) {
      kite.put(m);
      const knot = new THREE.Vector3(...KITE_KNOT).applyMatrix4(m);
      return [knot.x, knot.y, knot.z];
    }
    dragon.put(m);
    const chin = new THREE.Vector3(0, -0.2, 0.1).applyMatrix4(m);
    // Its body follows behind it in waves.
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    let [x, y, z]: V3 = [...at];
    for (let i = 0; i < 9; i++) {
      const last: V3 = [x, y, z];
      const u = i / 9;
      const wave = time * 3 - i * 0.75;
      const [aside, up] = [Math.cos(wave) * 0.2, Math.sin(wave) * 0.13 + 0.05];
      [x, y, z] = [x - (sin * 0.3 - cos * aside) * grown, y + up * grown, z - (cos * 0.3 + sin * aside) * grown];
      round.put(set([x, y, z], yaw + Math.sin(wave) * 0.5, 0, wave * 0.2, grown * (1 - 0.6 * u)));
      // Silk holds the rounds together.
      quick.beam(last, [x, y, z], 0.2 * grown * (1 - 0.65 * u), i % 2 ? GOLD : TEAL, 0.8);
    }
    return [chin.x, chin.y, chin.z];
  };
  /** A ribbon from the kite's foot that winds round one of them. */
  const ribbon = (from: V3, [x, y, z]: V3, tall: number, wide: number, time: number, seed: number, grown: number): void => {
    const n = 26;
    const at = (i: number): V3 => {
      const u = i / n;
      if (u < 0.4) {
        const v = u / 0.4;
        const wave = Math.sin(v * 7 + time * 4 + seed) * 0.13 * Math.sin(v * Math.PI);
        return [mix(from[0], x + wide, v) + wave, mix(from[1], y + tall * 0.95, v) + Math.sin(v * Math.PI) * 0.12, mix(from[2], z, v) + wave];
      }
      const v = (u - 0.4) / 0.6;
      const [a, r] = [v * TAU * 1.9 + seed, wide * (1 + 0.25 * v)];
      return [x + Math.cos(a) * r, y + tall * (0.95 - 0.62 * v), z + Math.sin(a) * r];
    };
    for (let i = 0; i < n * grown; i++) quick.beam(at(i), at(i + 1), 0.085 * (1 - 0.4 * (i / n)), i % 5 === 4 ? PALE : (seed * 3) % 2 < 1 === i % 5 < 2 ? TEAL : GOLD, 0.95);
  };
  const showKite = ({ w, k, eye, clock: time, dt }: Scene, palm: V3): void => {
    if (swoop && (swoop.t += dt) < 0.65) {
      const u = smooth(0, 0.28, swoop.t);
      const at = lerp(swoop.from, swoop.to, u);
      const knot = flown([at[0], at[1] + 1.1 * (1 - u) + Math.max(0, swoop.t - 0.28) * 4, at[2]], palm, time, pops(Math.min(1, swoop.t / 0.15)) * smooth(0.65, 0.45, swoop.t), swoop.awake);
      string(palm, knot, time);
    } else swoop = null;
    const held = w.kite?.held.flatMap(({ id }) => w.foes.find((foe) => foe.id === id) ?? []) ?? [];
    if (!w.kite || !held[0]) {
      if (!loose) return;
      // It flies off and up once it has nothing more to carry.
      loose.t += dt;
      if (loose.t > 0.7) {
        loose = null;
        return;
      }
      flown([loose.at[0], loose.at[1] + loose.t * loose.t * 7, loose.at[2]], palm, time, loose.grown * smooth(0.7, 0.35, loose.t), loose.awake);
      return;
    }
    const awake = w.kite.upgraded === true;
    const all = held.map((foe) => ({ foe, at: foeAt(foe, k), tall: kindOf(foe).tune.tall, wide: kindOf(foe).tune.radius + 0.12 }));
    const [first] = all;
    const [dx, dz] = [first!.at[0] - palm[0], first!.at[2] - palm[2]];
    const far = Math.hypot(dx, dz) || 1;
    const over: V3 = [first!.at[0] + (dx / far) * 0.45, first!.at[1] + first!.tall + 1.25, first!.at[2] + (dz / far) * 0.45];
    const comes = smooth(0, 0.3, w.kite.t);
    const at = lerp([palm[0], palm[1] + 0.3, palm[2]], over, comes);
    const grown = pops(Math.min(1, w.kite.t / 0.25)) * (awake ? 1.6 : 1.45);
    const knot = flown([at[0], at[1] + Math.sin(time * 2.6) * 0.06, at[2]], palm, time, grown, awake);
    loose = { at, t: 0, grown, awake };
    string(palm, knot, time);
    const foot: V3 = [at[0], at[1] - (awake ? 0.3 : 0.8) * grown, at[2]];
    all.forEach(({ foe, at: [x, y, z], tall, wide }, i) => {
      ribbon(foot, [x, y, z], tall, wide, time, i * 1.7, smooth(0.12, 0.4, w.kite!.t));
      // Its weak spot shines, and dust falls from under it.
      for (let n = lot(9, dt); n > 0; n--) light.star.add([x, y + tall * 0.62, z], [spread(0.5), spread(0.5), spread(0.5)], 0.4, 0.3 + Math.random() * 0.2, Math.random());
      for (let n = lot(16, dt); n > 0; n--) light.dust.add([x + spread(0.3), y + 0.1, z + spread(0.3)], [0, -1.2, 0], 0.7, 0.14);
      const base = w.kite!.held.find(({ id }) => id === foe.id)!.base;
      if (awake && i === 0) rim(base, UPGRADED_SPELLS.kite.radius, time * 0.4, GOLD, 0.8 * smooth(2.4, 3, w.kite!.t) + 0.2);
      // Its shadow's place, so that one knows where it comes down.
      quick.hoop([base.x, base.y + 0.05, base.z], wide + 0.2, 0.045, PALE, 0.8, 18);
    });
    // Wind that draws long strokes past the kite.
    const side = Math.atan2(eye[0] - at[0], eye[2] - at[2]) + Math.PI / 2;
    for (let n = lot(26, dt); n > 0; n--) light.splash.add([at[0] - Math.sin(side) * 1.4 + spread(0.6), at[1] + spread(0.8), at[2] - Math.cos(side) * 1.4 + spread(0.6)], [Math.sin(side) * 4.5, spread(0.4), Math.cos(side) * 4.5], 0.55, 0.07, 0, 0.5);
  };

  // ---------- Warm Milk ----------

  const showMilk = ({ w, hero, clock: time, dt }: Scene): void => {
    const shield = w.hero.shield ?? 0;
    if (shield > 0.5) {
      // Honey lies about him like a second coat, thinner as it is used up.
      const much = shield / UPGRADED_SPELLS.milk.shield;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) {
        const a = time * (0.9 + 0.3 * i) * (i ? -1 : 1) + (j / 7) * TAU;
        const up = hero.y + 0.45 + i * 0.75 + 0.07 * Math.sin(time * 2 + j);
        quick.hoop([hero.x, up, hero.z], 0.52 - 0.05 * i, 0.035 * (0.3 + 0.7 * much), j % 2 ? PALE : GOLD, 1, 3, a, a + 0.55 * much);
      }
      for (let n = lot(8 * much, dt); n > 0; n--) light.dust.add([hero.x + spread(0.45), hero.y + 0.2 + Math.random() * 1.5, hero.z + spread(0.45)], [0, 0.25, 0], 0.8, 0.13);
    }
    const { milk: one } = w;
    if (!one) return;
    const awake = one.upgraded === true;
    const large = awake ? 1.3 : 1;
    const grown = pops(Math.min(1, one.t / 0.3)) * smooth(one.lasts, one.lasts - 0.4, one.t);
    if (grown <= 0.02) return;
    (awake ? honey : milk).put(set([one.x, one.y, one.z], one.heading + Math.PI + 0.35, 0, 0, grown * large), Math.max(0, 0.4 - one.t));
    const warm = one.still > 0 ? 0.25 : 1;
    const brim = one.y + CUP.high * large;
    const { radius } = one;
    for (let n = lot(8, dt); n > 0; n--) light.glow.add([one.x, brim, one.z], [0, 0, 0], 0.45, 1.3 * large, 0, 0.55 * warm);
    // Steam curls out of the cup, bends outwards and comes down as a ring.
    for (let n = lot(20 * warm + 5, dt); n > 0; n--) {
      const a = time * 0.8 + Math.random() * 0.7 + (n % 3) * (TAU / 3);
      light.steam.add([one.x + spread(0.12), brim + 0.05, one.z + spread(0.12)], [Math.sin(a) * 0.45, 0.6 + Math.random() * 0.25, Math.cos(a) * 0.45], 1.1, 0.42, Math.random() * 6, 0.42);
    }
    for (let n = lot(190 * warm + 14, dt); n > 0; n--) {
      const a = Math.random() * TAU;
      const [high, r] = [Math.random() ** 2.2 * (awake ? 1.1 : 0.7), radius * (0.95 + spread(0.04))];
      const fast = 1.1;
      light.steam.add([one.x + Math.sin(a) * r, one.y + 0.12 + high, one.z + Math.cos(a) * r], [Math.cos(a) * fast - Math.sin(a) * high * 0.5, 0.35, -Math.sin(a) * fast - Math.cos(a) * high * 0.5], 1.3, 0.95 - 0.3 * high, Math.random() * 6, 0.42);
    }
    for (let n = lot(46 * warm, dt); n > 0; n--) {
      const a = Math.random() * TAU;
      light.ribbon.add([one.x + Math.sin(a) * radius, one.y + 0.1 + Math.random() * 0.7, one.z + Math.cos(a) * radius], [Math.cos(a) * 1.9, 0.15, -Math.sin(a) * 1.9], 0.7, 0.12, 0, 0.8);
    }
    rim(one, radius, time * 0.25, GOLD, warm);
    for (let n = lot(18 * warm, dt); n > 0; n--) {
      const [a, r] = [Math.random() * TAU, radius * Math.sqrt(Math.random())];
      light.pool.add([one.x + Math.sin(a) * r, one.y + 0.045, one.z + Math.cos(a) * r], [0, 0, 0], 0.7, 1.5, 0, 0.55);
    }
    // Warmth that goes into him.
    if (warm === 1 && Math.hypot(hero.x - one.x, hero.z - one.z) <= radius && (w.hero.health < HERO.health || awake)) {
      for (let n = lot(20, dt); n > 0; n--) light.star.add([hero.x + spread(0.4), hero.y + 0.2 + Math.random() * 1.1, hero.z + spread(0.4)], [0, 0.9, 0], 0.7, 0.2 + Math.random() * 0.1, Math.random());
      for (let n = lot(9, dt); n > 0; n--) light.dust.add([one.x, brim, one.z], [(hero.x - one.x) * 1.4, 0.5, (hero.z - one.z) * 1.4], 0.7, 0.2);
    }
  };

  // ---------- Music Box ----------

  /** A note that hovers: a head, a stem and a flag, turned to the eye. */
  const sign = ([x, y, z]: V3, eye: V3, s: number, color: Rgb): void => {
    const facing = Math.atan2(eye[0] - x, eye[2] - z);
    const [rx, rz] = [Math.cos(facing), -Math.sin(facing)];
    const at = (px: number, py: number): V3 => [x + rx * px * s, y + py * s, z + rz * px * s];
    quick.beam(at(-0.34, -0.08), at(0.3, 0.1), s * 0.42, color, 1.1);
    quick.beam(at(0.3, 0), at(0.3, 1.5), s * 0.11, color, 1.1);
    quick.beam(at(0.3, 1.5), at(0.85, 1.05), s * 0.15, color, 1.1);
  };
  const showMusic = ({ w, k, eye, clock: time, dt }: Scene): void => {
    const { musicbox: one } = w;
    // Its last chord rings on when the time is up. A box that is gone before, or stands anew, breaks it off.
    if (tune && (!one || one.t < tune.t)) {
      if (tune.t < tune.lasts - 0.3) tune.stop?.();
      tune = null;
    }
    if (!one) return;
    if (tune) tune.t = one.t;
    else tune = { t: one.t, lasts: one.lasts, stop: kit.tune?.(one.upgraded ? "music-box-waltz" : "music-box", { x: one.x, y: one.y + 1, z: one.z }, 1.6) };
    const awake = one.upgraded === true;
    const large = awake ? 2 : 1.75;
    const grown = pops(Math.min(1, one.t / 0.35)) * smooth(one.lasts, one.lasts - 0.25, one.t);
    if (grown <= 0.02) return;
    const facing = one.heading + Math.PI;
    box.put(set([one.x, one.y, one.z], facing, 0, 0, grown * large));
    const turned = facing + one.t * 2.6;
    (awake ? pair : alone).put(set([one.x, one.y + (STAGE + 0.03 * Math.abs(Math.sin(one.t * 5.2))) * large * grown, one.z], turned, 0, 0, grown * large * 1.6));
    const top: V3 = [one.x, one.y + 0.95 * large, one.z];
    for (let n = lot(8, dt); n > 0; n--) light.glow.add([one.x, one.y + 0.6 * large, one.z], [0, 0, 0], 0.5, 1.9 * large, 0, 0.5);
    for (let n = lot(14, dt); n > 0; n--) light.dawn.add([top[0] + spread(0.35), top[1] + spread(0.4), top[2] + spread(0.35)], [spread(0.3), 0.4, spread(0.3)], 0.8, 0.2, Math.random());
    // Three ribbons of music that wind outwards over the floor, in waves.
    const reach = one.radius * smooth(0.1, 0.9, one.t);
    const wind = (u: number, arm: number): { at: V3; a: number } => {
      const a = (arm / 3) * TAU + u * 3.6 - one.t * 1.3;
      const r = 0.55 + u * Math.max(0, reach - 0.55);
      return { a, at: [one.x + Math.sin(a) * r, one.y + 0.5 * (1 - u) ** 2 + 0.16 + 0.12 * Math.sin(u * 13 - one.t * 5), one.z + Math.cos(a) * r] };
    };
    for (let n = lot(awake ? 700 : 480, dt); n > 0; n--) {
      const [u, arm] = [Math.sqrt(Math.random()), n % 3];
      const [{ at }, { at: next }] = [wind(u, arm), wind(Math.min(1.02, u + 0.03), arm)];
      const far = Math.hypot(next[0] - at[0], next[1] - at[1], next[2] - at[2]) || 1;
      light.ribbon.add([at[0] + spread(0.08), at[1] + spread(0.05), at[2] + spread(0.08)], [((next[0] - at[0]) / far) * 3, ((next[1] - at[1]) / far) * 3, ((next[2] - at[2]) / far) * 3], 0.5, 0.26 + 0.12 * u, 0, 1);
    }
    rim(one, one.radius * smooth(0, 0.5, one.t), -time * 0.5, GOLD);
    for (let i = 0; i < 6; i++) {
      const u = (one.t * 0.28 + i / 6) % 1;
      const a = i * 2.4 + one.t * 0.7;
      const r = 0.5 + 2.1 * u;
      sign([one.x + Math.sin(a) * r, one.y + 0.9 + 1.2 * u + 0.12 * Math.sin(time * 3 + i), one.z + Math.cos(a) * r], eye, 0.26 * smooth(0, 0.15, u) * smooth(1, 0.75, u) * grown, i % 2 ? PALE : ROSE);
    }
    for (const id in one.dancers) {
      const foe = w.foes.find((each) => each.id === Number(id));
      if (!foe) continue;
      const [x, y, z] = foeAt(foe, k);
      // Light that holds it by the feet and goes round with it.
      for (let i = 0; i < 2; i++) quick.hoop([x, y + 0.07, z], kindOf(foe).tune.radius + 0.18, 0.06, i ? PALE : GOLD, 1, 6, foe.heading + i * Math.PI, foe.heading + i * Math.PI + 2);
      for (let n = lot(10, dt); n > 0; n--) {
        const a = Math.random() * TAU;
        light.dawn.add([x + Math.sin(a) * 0.5, y + 0.15, z + Math.cos(a) * 0.5], [Math.cos(a) * 1.2, 0.9, -Math.sin(a) * 1.2], 0.7, 0.18, Math.random());
      }
    }
  };

  return {
    show(scene, palm) {
      for (const thing of things) thing.clear();
      showMinutes(scene);
      showCranes(scene);
      showWish(scene);
      showKite(scene, palm);
      showMilk(scene);
      showMusic(scene);
      for (const thing of things) thing.show();
    },
    happen({ spell, what, x, y, z, radius, id }, w, palm) {
      const at: V3 = [x, y, z];
      const here = { x, y, z };
      switch (`${spell} ${what}`) {
        case "minutes land":
          for (let i = 0; i < 18; i++) light.dust.add([x + spread(0.4), y + Math.random() * 1.7, z + spread(0.4)], anyway(1.6), 0.7, 0.2);
          sweeps(here, 1.2, 20);
          kit.sound("clock-bell", here, 0.8, 1.35);
          return true;
        case "minutes burst":
          burstsGold(light, [x, y + 1, z], radius ?? 3, null, 34);
          sweeps(here, radius ?? 3, 40);
          kit.sound("embrace-burst", here, 1.1, 1.15);
          kit.shake(0.8);
          return true;
        case "cranes hit":
          for (let i = 0; i < 12; i++) light.spark.add(at, anyway(5), 0.2, 0.12);
          for (let i = 0; i < 4; i++) light.star.add(at, anyway(3), 0.25, 0.26, Math.random());
          light.glow.add(at, [0, 0, 0], 0.14, 1.1);
          kit.sound("hit", here, 0.9, 1.35);
          return true;
        case "wish land":
          burstsGold(light, [x, y + 0.5, z], (radius ?? 2.5) * 1.35, null, 64);
          light.glow.add([x, y + 0.9, z], [0, 0, 0], 0.13, 5.5);
          marks.push({ at: here, radius: radius ?? 2.5, t: 0, seed: Math.random() * 6 });
          for (let i = 0; i < 46; i++) {
            const [a, fast] = [(i / 46) * TAU + spread(0.08), 6.5 + Math.random() * 4];
            (i % 4 ? light.stroke : light.splash).add([x + Math.sin(a) * 0.4, y + 0.1 + Math.random() * 0.25, z + Math.cos(a) * 0.4], [Math.sin(a) * fast, Math.random() * 1.2, Math.cos(a) * fast], 0.42, 0.26 + Math.random() * 0.2);
          }
          kit.sound("angel-land", here, 1.5, 0.8);
          kit.sound("collapse-burst", here, 0.9, 1.2);
          kit.shake(2.4);
          return true;
        case "wish burst":
          burstsGold(light, [x, y + 0.5, z], radius ?? 1.8, null, 24);
          sweeps(here, radius ?? 1.8, 26);
          marks.push({ at: here, radius: radius ?? 1.8, t: 0, seed: Math.random() * 6 });
          kit.sound("angel-land", here, 0.8, 1.3);
          kit.shake(1);
          return true;
        case "kite land": {
          const foe = w.foes.find((one) => one.id === id);
          if (foe && kindOf(foe).boss) swoop = { from: palm, to: [x, y + Math.min(3, kindOf(foe).tune.tall * 0.7), z], t: 0, awake: w.upgrades.has("kite") };
          burstsGold(light, [x, y + 0.4, z], (radius ?? 1.8) * 0.8, null, radius ? 26 : 14);
          sweeps(here, radius ?? 1.4, radius ? 34 : 20);
          kit.sound("pursuer-slam", here, 0.9, 1.35);
          kit.shake(radius ? 1.2 : 0.7);
          return true;
        }
        case "milk ends":
          for (let i = 0; i < 12; i++) light.steam.add([x + spread(0.4), y + 0.4 + Math.random() * 0.4, z + spread(0.4)], anyway(0.8, 0.8), 0.9, 0.6, Math.random() * 6);
          return true;
        case "musicbox caught":
          for (let i = 0; i < 8; i++) light.dawn.add(at, anyway(2), 0.6, 0.26, Math.random());
          return true;
        case "musicbox away":
          for (let i = 0; i < 12; i++) light.spark.add(at, anyway(3), 0.3, 0.1);
          kit.sound("mirror-bounce", here, 0.7, 0.5);
          return true;
        case "musicbox hit":
          for (let i = 0; i < 10; i++) light.spark.add(at, anyway(4.2), 0.32, 0.12);
          for (let i = 0; i < 6; i++) light.dawn.add(at, anyway(2.6), 0.6, 0.3, Math.random());
          return true;
        case "musicbox ends":
          if (!radius) {
            for (let i = 0; i < 16; i++) light.dawn.add([x + spread(0.5), y + 0.5 + Math.random() * 0.6, z + spread(0.5)], anyway(1.4, 0.6), 0.8, 0.24, Math.random());
            return true;
          }
          burstsGold(light, [x, y + 0.8, z], radius * 0.7, null, 40);
          sweeps(here, radius, 50);
          for (let i = 0; i < 44; i++) {
            const [a, fast] = [(i / 44) * TAU, radius * (1.7 + Math.random() * 0.6)];
            light.stroke.add([x + Math.sin(a) * 0.7, y + 0.2, z + Math.cos(a) * 0.7], [Math.sin(a) * fast, 0, Math.cos(a) * fast], 0.5, 0.26);
          }
          kit.sound("constellation-arc", here, 0.8, 0.8);
          kit.shake(1.2);
          return true;
        default:
          return true;
      }
    },
  };
}
